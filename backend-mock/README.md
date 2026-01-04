# Mock Backend (Node.js)

This is a **temporary mock backend** that implements the exact same API as the C++ backend.

## Purpose

Use this to test the full stack immediately while you:
- Install C++ build tools (CMake, compilers)
- Install dependencies (SQLite3, Crow)
- Build the actual C++ backend

## Features

✅ Same API endpoints as C++ backend
✅ Same Base62 encoding algorithm
✅ SQLite with WAL mode
✅ In-memory LRU cache
✅ Analytics tracking
✅ CORS enabled

## Quick Start

```bash
cd backend-mock
npm install
npm start
```

Server runs on **http://localhost:18080** (same port as C++ backend)

## When to Switch to C++ Backend

Once you have:
1. CMake installed
2. SQLite3 dev libraries installed
3. Crow headers available
4. Successfully built the C++ backend

Then:
1. Stop this Node.js mock server
2. Start the C++ backend: `./build/url_shortener`

The frontend will work with either backend seamlessly!

## Implementation Notes

This mock backend:
- Uses `better-sqlite3` (native SQLite bindings)
- Implements the same schema (urls + clicks tables)
- Uses the same Base62 alphabet
- Has the same idempotent behavior (UNIQUE constraint on long_url)
- Logs analytics on every redirect
- Maintains an LRU cache

Performance will be similar for testing purposes, though the C++ version will be faster under heavy load.

