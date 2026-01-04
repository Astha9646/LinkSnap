import express from 'express';
import cors from 'cors';
import sqlite3 from 'sqlite3';

const app = express();
const PORT = 18080;

// Base62 encoding
const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const BASE = ALPHABET.length;

function base62Encode(num) {
  if (num === 0) return ALPHABET[0];
  let result = '';
  while (num > 0) {
    result = ALPHABET[num % BASE] + result;
    num = Math.floor(num / BASE);
  }
  return result;
}

function base62Decode(str) {
  let result = 0;
  for (let i = 0; i < str.length; i++) {
    const digit = ALPHABET.indexOf(str[i]);
    if (digit === -1) return null;
    result = result * BASE + digit;
  }
  return result;
}

// Initialize database
const db = new sqlite3.Database('url_shortener.db', (err) => {
  if (err) {
    console.error('Error opening database:', err);
    process.exit(1);
  }
});

// Set WAL mode and create schema
db.serialize(() => {
  db.run("PRAGMA journal_mode = WAL");
  db.run("PRAGMA synchronous = NORMAL");
  db.run("PRAGMA foreign_keys = ON");
  
  db.run(`
    CREATE TABLE IF NOT EXISTS urls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      long_url TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  db.run(`
    CREATE TABLE IF NOT EXISTS clicks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      url_id INTEGER NOT NULL,
      accessed_at TEXT NOT NULL,
      user_agent TEXT,
      FOREIGN KEY(url_id) REFERENCES urls(id) ON DELETE CASCADE
    )
  `);
  
  console.log('✅ Database initialized');
});

// In-memory cache (simple Map for demo)
const cache = new Map();
const CACHE_MAX = 1024;

// Middleware
app.use(cors());
app.use(express.json());

// Logging middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// POST /shorten
app.post('/shorten', (req, res) => {
  const { long_url } = req.body;
  
  if (!long_url) {
    return res.status(400).send('Missing long_url');
  }
  
  // Try to insert (will fail if duplicate due to UNIQUE constraint)
  db.run('INSERT OR IGNORE INTO urls (long_url) VALUES (?)', [long_url], function(err) {
    if (err) {
      console.error('Error inserting URL:', err);
      return res.status(500).send('Internal server error');
    }
    
    // Get the URL record (either just inserted or existing)
    db.get('SELECT id, long_url FROM urls WHERE long_url = ?', [long_url], (err, record) => {
      if (err) {
        console.error('Error fetching URL:', err);
        return res.status(500).send('Internal server error');
      }
      
      if (!record) {
        return res.status(500).send('Failed to persist URL');
      }
      
      const shortKey = base62Encode(record.id);
      
      // Cache it
      if (cache.size >= CACHE_MAX) {
        const firstKey = cache.keys().next().value;
        cache.delete(firstKey);
      }
      cache.set(shortKey, record.long_url);
      
      res.json({ short_url: `http://localhost:${PORT}/${shortKey}` });
    });
  });
});

// GET /analytics/{short}
app.get('/analytics/:short', (req, res) => {
  const { short } = req.params;
  const urlId = base62Decode(short);
  
  if (urlId === null) {
    return res.status(400).send('Invalid short URL');
  }
  
  // Get URL and click count
  db.get(`
    SELECT 
      u.long_url,
      COUNT(c.id) as click_count
    FROM urls u
    LEFT JOIN clicks c ON c.url_id = u.id
    WHERE u.id = ?
    GROUP BY u.id, u.long_url
  `, [urlId], (err, analytics) => {
    if (err) {
      console.error('Error fetching analytics:', err);
      return res.status(500).send('Internal server error');
    }
    
    if (!analytics) {
      return res.status(404).send('Not found');
    }
    
    // Get access history
    db.all(`
      SELECT accessed_at, user_agent
      FROM clicks
      WHERE url_id = ?
      ORDER BY accessed_at DESC
    `, [urlId], (err, history) => {
      if (err) {
        console.error('Error fetching history:', err);
        return res.status(500).send('Internal server error');
      }
      
      res.json({
        short_url: short,
        long_url: analytics.long_url,
        click_count: analytics.click_count,
        access_history: history || []
      });
    });
  });
});

// GET /{short} - Redirect
app.get('/:short', (req, res) => {
  const { short } = req.params;
  
  // Skip if it's a known non-short-url path
  if (short === 'favicon.ico' || short === 'shorten' || short === 'analytics') {
    return res.status(404).send('Not found');
  }
  
  let longUrl = cache.get(short);
  const urlId = base62Decode(short);
  
  if (urlId === null) {
    return res.status(404).send('Not found');
  }
  
  if (longUrl) {
    // Cache hit - log analytics and redirect
    const userAgent = req.get('User-Agent') || 'Unknown';
    db.run(
      'INSERT INTO clicks (url_id, accessed_at, user_agent) VALUES (?, datetime("now"), ?)',
      [urlId, userAgent]
    );
    return res.redirect(302, longUrl);
  }
  
  // Cache miss - fetch from DB
  db.get('SELECT id, long_url FROM urls WHERE id = ?', [urlId], (err, record) => {
    if (err) {
      console.error('Error fetching URL:', err);
      return res.status(500).send('Internal server error');
    }
    
    if (!record) {
      return res.status(404).send('Not found');
    }
    
    longUrl = record.long_url;
    
    // Update cache
    if (cache.size >= CACHE_MAX) {
      const firstKey = cache.keys().next().value;
      cache.delete(firstKey);
    }
    cache.set(short, longUrl);
    
    // Log analytics
    const userAgent = req.get('User-Agent') || 'Unknown';
    db.run(
      'INSERT INTO clicks (url_id, accessed_at, user_agent) VALUES (?, datetime("now"), ?)',
      [urlId, userAgent]
    );
    
    // Redirect
    res.redirect(302, longUrl);
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', backend: 'Node.js Mock (equivalent to C++ implementation)' });
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🚀 Mock Backend Server Started`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  console.log(`   URL: http://localhost:${PORT}`);
  console.log(`   Database: url_shortener.db (SQLite WAL mode)`);
  console.log(`   Cache: In-memory Map (max ${CACHE_MAX} entries)`);
  console.log(`\n   📍 API Endpoints:`);
  console.log(`   • POST /shorten          - Create short URL`);
  console.log(`   • GET /{short}           - Redirect to original`);
  console.log(`   • GET /analytics/{short} - View statistics`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);
  console.log(`   ⚡ This mock implements the same API as the C++ backend`);
  console.log(`   📦 Frontend is running on http://localhost:3000\n`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n👋 Shutting down gracefully...');
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err);
    }
    process.exit(0);
  });
});
