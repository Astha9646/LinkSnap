import express from 'express';
import cors from 'cors';
import sqlite3 from 'sqlite3';
import crypto from 'crypto';
import { getPublicURL, displayNetworkInfo } from './get-local-ip.js';

const app = express();
const PORT = process.env.PORT || 18080;

// Auto-detect the best URL to use (no hardcoded IPs!)
// Works on any machine, any network
const PUBLIC_URL = getPublicURL(PORT);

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

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function parseUserAgent(ua) {
  const device = /mobile|android|iphone|ipad|tablet/i.test(ua) ? 'Mobile' : 'Desktop';
  let browser = 'Unknown';
  let os = 'Unknown';
  
  if (/chrome/i.test(ua)) browser = 'Chrome';
  else if (/firefox/i.test(ua)) browser = 'Firefox';
  else if (/safari/i.test(ua)) browser = 'Safari';
  else if (/edge/i.test(ua)) browser = 'Edge';
  
  if (/windows/i.test(ua)) os = 'Windows';
  else if (/mac/i.test(ua)) os = 'macOS';
  else if (/linux/i.test(ua)) os = 'Linux';
  else if (/android/i.test(ua)) os = 'Android';
  else if (/ios|iphone|ipad/i.test(ua)) os = 'iOS';
  
  return { device, browser, os };
}

// Initialize database
const db = new sqlite3.Database('url_shortener.db', (err) => {
  if (err) {
    console.error('Error opening database:', err);
    process.exit(1);
  }
});

// Set WAL mode and create enhanced schema
db.serialize(() => {
  db.run("PRAGMA journal_mode = WAL");
  db.run("PRAGMA synchronous = NORMAL");
  db.run("PRAGMA foreign_keys = ON");
  
  // Drop old table if exists and recreate with new schema
  db.run(`DROP TABLE IF EXISTS clicks`);
  db.run(`DROP TABLE IF EXISTS urls`);
  
  db.run(`
    CREATE TABLE urls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      long_url TEXT NOT NULL,
      custom_code TEXT UNIQUE,
      title TEXT,
      tags TEXT,
      password TEXT,
      expires_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      is_active INTEGER DEFAULT 1
    )
  `);
  
  db.run(`
    CREATE TABLE clicks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      url_id INTEGER NOT NULL,
      accessed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      user_agent TEXT,
      referer TEXT,
      ip_address TEXT,
      country TEXT DEFAULT 'Unknown',
      city TEXT DEFAULT 'Unknown',
      device_type TEXT,
      browser TEXT,
      os TEXT,
      FOREIGN KEY(url_id) REFERENCES urls(id) ON DELETE CASCADE
    )
  `);
  
  db.run(`CREATE INDEX idx_urls_long_url ON urls(long_url)`);
  db.run(`CREATE INDEX idx_urls_custom_code ON urls(custom_code)`);
  db.run(`CREATE INDEX idx_clicks_url_id ON clicks(url_id)`);
  db.run(`CREATE INDEX idx_clicks_accessed_at ON clicks(accessed_at)`, () => {
    console.log('✅ Enhanced database initialized');
  });
});

// In-memory cache
const cache = new Map();
const CACHE_MAX = 1024;

// Middleware
app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// POST /shorten - Enhanced with custom codes, expiration, passwords
app.post('/shorten', (req, res) => {
  const { long_url, custom_code, title, tags, password, expires_in_days } = req.body;
  
  if (!long_url) {
    return res.status(400).json({ error: 'Missing long_url' });
  }
  
  // Validate custom code if provided
  if (custom_code) {
    if (!/^[a-zA-Z0-9_-]{3,20}$/.test(custom_code)) {
      return res.status(400).json({ error: 'Custom code must be 3-20 characters (alphanumeric, _ or -)' });
    }
  }
  
  const hashedPassword = password ? hashPassword(password) : null;
  const expiresAt = expires_in_days ? 
    new Date(Date.now() + expires_in_days * 24 * 60 * 60 * 1000).toISOString() : null;
  
  // Check if custom code already exists
  if (custom_code) {
    db.get('SELECT id FROM urls WHERE custom_code = ?', [custom_code], (err, existing) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (existing) {
        return res.status(409).json({ error: 'Custom code already taken' });
      }
      
      insertUrl();
    });
  } else {
    insertUrl();
  }
  
  function insertUrl() {
    db.run(
      `INSERT INTO urls (long_url, custom_code, title, tags, password, expires_at) VALUES (?, ?, ?, ?, ?, ?)`,
      [long_url, custom_code, title, tags, hashedPassword, expiresAt],
      function(err) {
        if (err) {
          console.error('Error inserting URL:', err);
          return res.status(500).json({ error: 'Failed to create short URL' });
        }
        
        const urlId = this.lastID;
        const shortKey = custom_code || base62Encode(urlId);
        
        // Cache it
        if (cache.size >= CACHE_MAX) {
          const firstKey = cache.keys().next().value;
          cache.delete(firstKey);
        }
        cache.set(shortKey, { long_url, password: hashedPassword, expires_at: expiresAt });
        
        res.json({ 
          short_url: `${PUBLIC_URL}/${shortKey}`,
          short_code: shortKey,
          expires_at: expiresAt,
          password_protected: !!hashedPassword
        });
      }
    );
  }
});

// POST /bulk-shorten - Bulk URL shortening
app.post('/bulk-shorten', (req, res) => {
  const { urls } = req.body;
  
  if (!Array.isArray(urls) || urls.length === 0) {
    return res.status(400).json({ error: 'urls must be a non-empty array' });
  }
  
  if (urls.length > 100) {
    return res.status(400).json({ error: 'Maximum 100 URLs per batch' });
  }
  
  const results = [];
  let processed = 0;
  
  urls.forEach((urlData, idx) => {
    const long_url = typeof urlData === 'string' ? urlData : urlData.long_url;
    const title = urlData.title || null;
    
    db.run(
      'INSERT INTO urls (long_url, title) VALUES (?, ?)',
      [long_url, title],
      function(err) {
        if (err) {
          results[idx] = { success: false, long_url, error: 'Failed to create' };
        } else {
          const shortKey = base62Encode(this.lastID);
          results[idx] = { 
            success: true, 
            long_url, 
            short_url: `${PUBLIC_URL}/${shortKey}`,
            short_code: shortKey
          };
        }
        
        processed++;
        if (processed === urls.length) {
          res.json({ results });
        }
      }
    );
  });
});

// GET /preview/{short} - Preview URL destination without redirecting
app.get('/preview/:short', (req, res) => {
  const { short } = req.params;
  const urlId = base62Decode(short);
  
  if (urlId === null && !short) {
    return res.status(400).json({ error: 'Invalid short code' });
  }
  
  const query = urlId ? 
    'SELECT id, long_url, title, tags, expires_at, created_at, password IS NOT NULL as is_protected FROM urls WHERE id = ? OR custom_code = ?' :
    'SELECT id, long_url, title, tags, expires_at, created_at, password IS NOT NULL as is_protected FROM urls WHERE custom_code = ?';
  const params = urlId ? [urlId, short] : [short];
  
  db.get(query, params, (err, url) => {
    if (err || !url) {
      return res.status(404).json({ error: 'URL not found' });
    }
    
    // Check expiration
    if (url.expires_at && new Date(url.expires_at) < new Date()) {
      return res.status(410).json({ error: 'URL has expired' });
    }
    
    res.json({
      short_code: short,
      long_url: url.long_url,
      title: url.title,
      tags: url.tags,
      created_at: url.created_at,
      expires_at: url.expires_at,
      is_protected: !!url.is_protected
    });
  });
});

// POST /verify-password - Verify password for protected URL
app.post('/verify-password', (req, res) => {
  const { short_code, password } = req.body;
  
  if (!short_code || !password) {
    return res.status(400).json({ error: 'Missing short_code or password' });
  }
  
  const urlId = base62Decode(short_code);
  const query = urlId ? 
    'SELECT id, long_url, password FROM urls WHERE id = ? OR custom_code = ?' :
    'SELECT id, long_url, password FROM urls WHERE custom_code = ?';
  const params = urlId ? [urlId, short_code] : [short_code];
  
  db.get(query, params, (err, url) => {
    if (err || !url) {
      return res.status(404).json({ error: 'URL not found' });
    }
    
    const hashedInput = hashPassword(password);
    if (hashedInput === url.password) {
      res.json({ valid: true, long_url: url.long_url });
    } else {
      res.json({ valid: false });
    }
  });
});

// PUT /urls/:short - Update URL destination
app.put('/urls/:short', (req, res) => {
  const { short } = req.params;
  const { long_url, title, tags } = req.body;
  
  if (!long_url) {
    return res.status(400).json({ error: 'Missing long_url' });
  }
  
  const urlId = base62Decode(short);
  const query = urlId ?
    'UPDATE urls SET long_url = ?, title = ?, tags = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? OR custom_code = ?' :
    'UPDATE urls SET long_url = ?, title = ?, tags = ?, updated_at = CURRENT_TIMESTAMP WHERE custom_code = ?';
  const params = urlId ? [long_url, title, tags, urlId, short] : [long_url, title, tags, short];
  
  db.run(query, params, function(err) {
    if (err) {
      return res.status(500).json({ error: 'Failed to update URL' });
    }
    
    if (this.changes === 0) {
      return res.status(404).json({ error: 'URL not found' });
    }
    
    // Invalidate cache
    cache.delete(short);
    
    res.json({ success: true, updated: true });
  });
});

// DELETE /urls/:short - Deactivate URL
app.delete('/urls/:short', (req, res) => {
  const { short } = req.params;
  const urlId = base62Decode(short);
  
  const query = urlId ?
    'UPDATE urls SET is_active = 0 WHERE id = ? OR custom_code = ?' :
    'UPDATE urls SET is_active = 0 WHERE custom_code = ?';
  const params = urlId ? [urlId, short] : [short];
  
  db.run(query, params, function(err) {
    if (err) {
      return res.status(500).json({ error: 'Failed to delete URL' });
    }
    
    cache.delete(short);
    res.json({ success: true });
  });
});

// GET /analytics/{short} - Enhanced analytics
app.get('/analytics/:short', (req, res) => {
  const { short } = req.params;
  const urlId = base62Decode(short);
  
  if (urlId === null && !short) {
    return res.status(400).json({ error: 'Invalid short code' });
  }
  
  const query = urlId ?
    'SELECT * FROM urls WHERE id = ? OR custom_code = ?' :
    'SELECT * FROM urls WHERE custom_code = ?';
  const params = urlId ? [urlId, short] : [short];
  
  db.get(query, params, (err, url) => {
    if (err || !url) {
      return res.status(404).json({ error: 'URL not found' });
    }
    
    // Get click count
    db.get(
      'SELECT COUNT(*) as click_count FROM clicks WHERE url_id = ?',
      [url.id],
      (err, countResult) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }
        
        // Get access history
        db.all(
          `SELECT accessed_at, user_agent, referer, device_type, browser, os, country, city 
           FROM clicks WHERE url_id = ? ORDER BY accessed_at DESC LIMIT 100`,
          [url.id],
          (err, history) => {
            if (err) {
              return res.status(500).json({ error: 'Database error' });
            }
            
            // Get device stats
            db.all(
              `SELECT device_type, COUNT(*) as count FROM clicks WHERE url_id = ? GROUP BY device_type`,
              [url.id],
              (err, deviceStats) => {
                if (err) deviceStats = [];
                
                // Get browser stats
                db.all(
                  `SELECT browser, COUNT(*) as count FROM clicks WHERE url_id = ? GROUP BY browser`,
                  [url.id],
                  (err, browserStats) => {
                    if (err) browserStats = [];
                    
                    // Get daily clicks
                    db.all(
                      `SELECT DATE(accessed_at) as date, COUNT(*) as count 
                       FROM clicks WHERE url_id = ? 
                       GROUP BY DATE(accessed_at) 
                       ORDER BY date DESC LIMIT 30`,
                      [url.id],
                      (err, dailyClicks) => {
                        if (err) dailyClicks = [];
                        
                        res.json({
                          short_url: short,
                          long_url: url.long_url,
                          title: url.title,
                          tags: url.tags,
                          created_at: url.created_at,
                          updated_at: url.updated_at,
                          expires_at: url.expires_at,
                          is_active: url.is_active,
                          click_count: countResult.click_count,
                          access_history: history,
                          device_stats: deviceStats,
                          browser_stats: browserStats,
                          daily_clicks: dailyClicks
                        });
                      }
                    );
                  }
                );
              }
            );
          }
        );
      }
    );
  });
});

// GET /dashboard - Get all URLs for management
app.get('/dashboard', (req, res) => {
  db.all(
    `SELECT 
      id, long_url, custom_code, title, tags, created_at, expires_at, is_active,
      (SELECT COUNT(*) FROM clicks WHERE url_id = urls.id) as click_count
     FROM urls 
     ORDER BY created_at DESC 
     LIMIT 100`,
    [],
    (err, urls) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      const results = urls.map(url => ({
        ...url,
        short_code: url.custom_code || base62Encode(url.id),
        short_url: `${PUBLIC_URL}/${url.custom_code || base62Encode(url.id)}`
      }));
      
      res.json({ urls: results });
    }
  );
});

// GET /{short} - Redirect with enhanced analytics
app.get('/:short', (req, res) => {
  const { short } = req.params;
  const { password } = req.query;
  
  if (short === 'favicon.ico' || short === 'shorten' || short === 'analytics' || short === 'dashboard') {
    return res.status(404).send('Not found');
  }
  
  const urlId = base62Decode(short);
  const query = urlId ?
    'SELECT * FROM urls WHERE (id = ? OR custom_code = ?) AND is_active = 1' :
    'SELECT * FROM urls WHERE custom_code = ? AND is_active = 1';
  const params = urlId ? [urlId, short] : [short];
  
  db.get(query, params, (err, url) => {
    if (err || !url) {
      return res.status(404).send('URL not found');
    }
    
    // Check expiration
    if (url.expires_at && new Date(url.expires_at) < new Date()) {
      return res.status(410).send('URL has expired');
    }
    
    // Check password
    if (url.password) {
      if (!password) {
        return res.status(403).json({ error: 'Password required', password_required: true });
      }
      const hashedInput = hashPassword(password);
      if (hashedInput !== url.password) {
        return res.status(403).json({ error: 'Invalid password' });
      }
    }
    
    // Log analytics
    const userAgent = req.get('User-Agent') || 'Unknown';
    const referer = req.get('Referer') || 'Direct';
    const ip = req.ip || req.connection.remoteAddress || 'Unknown';
    const { device, browser, os } = parseUserAgent(userAgent);
    
    db.run(
      `INSERT INTO clicks (url_id, user_agent, referer, ip_address, device_type, browser, os) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [url.id, userAgent, referer, ip, device, browser, os]
    );
    
    // Redirect
    res.redirect(302, url.long_url);
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    backend: 'Enhanced Node.js Mock (production-ready features)',
    features: [
      'Custom short codes',
      'Password protection',
      'Link expiration',
      'Bulk shortening',
      'Advanced analytics',
      'URL editing',
      'Dashboard',
      'Preview mode'
    ]
  });
});

// Start server - Listen on all interfaces (0.0.0.0) to accept connections from other devices
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 LinkSnap Pro - Backend Server Started`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  
  // Display auto-detected network info
  displayNetworkInfo(PORT, PUBLIC_URL);
  
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  console.log(`   Database: url_shortener.db (SQLite WAL mode)`);
  console.log(`   Cache: In-memory Map (max ${CACHE_MAX} entries)`);
  console.log(`\n   📍 API Endpoints:`);
  console.log(`   • POST /shorten              - Create short URL`);
  console.log(`   • POST /bulk-shorten         - Batch shortening`);
  console.log(`   • GET /{short}               - Redirect`);
  console.log(`   • GET /preview/{short}       - Preview`);
  console.log(`   • GET /analytics/{short}     - Statistics`);
  console.log(`   • GET /dashboard             - Management`);
  console.log(`   • PUT /urls/{short}          - Update`);
  console.log(`   • DELETE /urls/{short}       - Deactivate`);
  console.log(`   • POST /verify-password      - Verify password`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);
  console.log(`   ⚡ Production-ready • 🌍 Open Source`);
  console.log(`   📦 No hardcoded IPs - works anywhere!\n`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n👋 Shutting down gracefully...');
  db.close((err) => {
    if (err) console.error('Error closing database:', err);
    process.exit(0);
  });
});

