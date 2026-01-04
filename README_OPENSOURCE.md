# 🚀 LinkSnap Pro - Open Source URL Shortener

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-green)](https://nodejs.org/)
[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org/)
[![Docker](https://img.shields.io/badge/Docker-Ready-blue)](https://www.docker.com/)

## ✨ **Deploy Anywhere - No Hardcoded IPs!**

A production-ready URL shortener with **automatic IP detection** that works on **any machine, any network, any cloud platform**. Perfect for learning, interviews, and real-world use.

### 🌟 **What Makes This Special**

- **🎯 No Hardcoded IPs** - Automatically detects your network configuration
- **☁️ Cloud-Ready** - Works on Railway, Heroku, Vercel, Render out of the box
- **🐳 Docker Support** - One command deployment
- **📱 Multi-Device** - Access from phone, tablet, or any device
- **🔐 Advanced Features** - Password protection, expiration, QR codes
- **📊 Analytics** - Track clicks, devices, browsers, locations
- **🎨 Beautiful UI** - Modern Tailwind CSS design with dark mode
- **🚀 Production-Ready** - Thread-safe caching, SQL injection prevention

---

## 📸 **Screenshots**

*Coming soon: Add screenshots here*

---

## 🎯 **Features**

### Core Features
- ✅ URL Shortening with Base62 encoding
- ✅ Custom short codes (vanity URLs)
- ✅ Automatic QR code generation
- ✅ Bulk URL shortening (up to 100 URLs)
- ✅ URL preview mode
- ✅ Edit/delete functionality
- ✅ Tags and categories

### Security
- ✅ Password-protected links
- ✅ Link expiration dates
- ✅ SHA-256 password hashing
- ✅ SQL injection prevention
- ✅ Input validation

### Analytics
- ✅ Click tracking with timestamps
- ✅ Device detection (Mobile/Desktop)
- ✅ Browser analytics (Chrome, Firefox, Safari)
- ✅ Operating system tracking
- ✅ Referrer tracking
- ✅ Geographic location (IP-based)
- ✅ 30-day trend charts
- ✅ Real-time statistics

### Performance
- ✅ Thread-safe LRU cache (O(1) operations)
- ✅ SQLite with WAL mode
- ✅ Database indexes for fast queries
- ✅ Prepared statements
- ✅ CORS-enabled API

### Developer Experience
- ✅ Clean, modular code
- ✅ TypeScript frontend
- ✅ Environment-based configuration
- ✅ Docker support
- ✅ Health check endpoints
- ✅ Comprehensive documentation

---

## 🚀 **Quick Start**

### Option 1: Local Development (Fastest)

```bash
# Clone the repository
git clone https://github.com/yourusername/linksnap-pro.git
cd linksnap-pro

# Start backend (Terminal 1)
cd backend-mock
npm install
npm start

# Start frontend (Terminal 2)
cd frontend
npm install
npm run dev
```

**Access:**
- Frontend: http://localhost:3000
- Backend: http://localhost:18080
- The app will auto-detect your network IP!

### Option 2: Docker (One Command)

```bash
docker-compose up -d
```

**That's it!** Access at http://localhost:3000

### Option 3: Cloud Deployment

#### Railway (Recommended - Free):
```bash
npm install -g @railway/cli
railway login
cd backend-mock
railway up
```

#### Other platforms:
See [DEPLOYMENT.md](DEPLOYMENT.md) for Vercel, Heroku, Render guides.

---

## 📋 **Requirements**

- **Node.js** 18+ (20+ recommended)
- **npm** or **yarn**
- **Docker** (optional, for container deployment)

---

## 🛠️ **Installation**

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/linksnap-pro.git
cd linksnap-pro
```

### 2. Configure Environment (Optional)

```bash
# Backend
cp env.example backend-mock/.env
# Edit backend-mock/.env with your settings

# Frontend
echo "NEXT_PUBLIC_API_BASE=http://localhost:18080" > frontend/.env.local
```

**Note:** Environment variables are optional! The app auto-detects everything.

### 3. Install Dependencies

```bash
# Backend
cd backend-mock
npm install

# Frontend
cd ../frontend
npm install
```

### 4. Start Development Servers

```bash
# Backend (Terminal 1)
cd backend-mock
npm start

# Frontend (Terminal 2)
cd frontend
npm run dev
```

---

## 🌐 **Network Access**

The app automatically detects your IP address. To access from other devices:

### Windows Firewall:
```powershell
# Run as Administrator
New-NetFirewallRule -DisplayName "LinkSnap Backend" -Direction Inbound -LocalPort 18080 -Protocol TCP -Action Allow
New-NetFirewallRule -DisplayName "LinkSnap Frontend" -Direction Inbound -LocalPort 3000 -Protocol TCP -Action Allow
```

### Linux/Mac:
```bash
sudo ufw allow 18080
sudo ufw allow 3000
```

Then access from any device:
- Computer: http://localhost:3000
- Phone/Tablet: http://[YOUR-IP]:3000

---

## 📚 **API Documentation**

### Base URL
```
http://localhost:18080
```

### Endpoints

#### 1. Shorten URL
```http
POST /shorten
Content-Type: application/json

{
  "long_url": "https://example.com",
  "custom_code": "my-link",      // optional
  "title": "My Link",             // optional
  "tags": "marketing, campaign",  // optional
  "password": "secret123",        // optional
  "expires_in_days": 7            // optional
}
```

**Response:**
```json
{
  "short_url": "http://localhost:18080/abc123",
  "short_code": "abc123",
  "expires_at": "2025-01-11T00:00:00.000Z",
  "password_protected": true
}
```

#### 2. Redirect
```http
GET /{short_code}?password=secret123
```

Returns: 302 redirect to original URL

#### 3. Get Analytics
```http
GET /analytics/{short_code}
```

**Response:**
```json
{
  "short_url": "abc123",
  "long_url": "https://example.com",
  "title": "My Link",
  "click_count": 42,
  "device_stats": [...],
  "browser_stats": [...],
  "daily_clicks": [...],
  "access_history": [...]
}
```

#### 4. Bulk Shorten
```http
POST /bulk-shorten
Content-Type: application/json

{
  "urls": [
    "https://example.com",
    "https://google.com",
    ...
  ]
}
```

#### 5. Dashboard
```http
GET /dashboard
```

Returns: List of all URLs with statistics

#### 6. Update URL
```http
PUT /urls/{short_code}
Content-Type: application/json

{
  "long_url": "https://new-destination.com",
  "title": "Updated Title"
}
```

#### 7. Delete URL
```http
DELETE /urls/{short_code}
```

#### 8. Preview URL
```http
GET /preview/{short_code}
```

Returns: URL metadata without redirecting

#### 9. Health Check
```http
GET /health
```

---

## 🏗️ **Architecture**

```
┌─────────────────────────────────────┐
│          Frontend (Next.js)         │
│  • React + TypeScript               │
│  • Tailwind CSS                     │
│  • Recharts (Analytics)             │
│  • QR Code Generation               │
└──────────────┬──────────────────────┘
               │ REST API
               ▼
┌─────────────────────────────────────┐
│       Backend (Node.js/Express)     │
│  • Auto IP Detection                │
│  • Base62 Encoding                  │
│  • LRU Cache (O(1))                 │
│  • SQLite + WAL                     │
│  • Password Hashing                 │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│      Database (SQLite)              │
│  • urls table                       │
│  • clicks table (analytics)         │
│  • Indexes for performance          │
└─────────────────────────────────────┘
```

---

## 🐳 **Docker Deployment**

### Using Docker Compose:

```bash
# Build and start
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down
```

### Custom Configuration:

```bash
# Set environment variables
export PUBLIC_URL=https://yourdomain.com
docker-compose up -d
```

---

## 🌍 **Deployment Options**

| Platform | Difficulty | Cost | Time | Auto-HTTPS |
|----------|-----------|------|------|------------|
| **Local** | ⭐ | Free | 2 min | No |
| **Docker** | ⭐⭐ | Free | 5 min | No |
| **Railway** | ⭐ | Free tier | 10 min | Yes |
| **Vercel** | ⭐ | Free | 5 min | Yes |
| **Render** | ⭐⭐ | Free tier | 15 min | Yes |
| **Heroku** | ⭐⭐ | $7/mo | 15 min | Yes |
| **VPS** | ⭐⭐⭐ | $5/mo | 30 min | Manual |

See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed guides.

---

## ⚙️ **Configuration**

### Environment Variables

**Backend (.env):**
```bash
PORT=18080                    # Server port
PUBLIC_URL=                   # Auto-detected if empty
USE_HTTPS=false               # Set true for production
CACHE_SIZE=1024               # LRU cache size
```

**Frontend (.env.local):**
```bash
NEXT_PUBLIC_API_BASE=http://localhost:18080
```

### Auto-Detection Priority:
1. Environment variable `PUBLIC_URL`
2. Cloud platform variables (Vercel, Railway, etc.)
3. Auto-detected network IP
4. Fallback to localhost

---

## 🤝 **Contributing**

We welcome contributions! Here's how:

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feature/amazing-feature`
3. **Commit** your changes: `git commit -m 'Add amazing feature'`
4. **Push** to the branch: `git push origin feature/amazing-feature`
5. **Open** a Pull Request

### Development Guidelines:
- Follow existing code style
- Add comments for complex logic
- Update documentation
- Test your changes
- Keep commits atomic

---

## 🐛 **Troubleshooting**

### Links show "localhost" instead of network IP
**Solution:** Restart the backend - it auto-detects on startup

### Can't access from phone
**Solution:** Configure firewall (see Network Access section)

### "Failed to fetch" errors
**Solution:** Ensure backend is running and check `NEXT_PUBLIC_API_BASE`

### IP changed after router restart
**Solution:** Just restart the backend - auto-detects new IP

### Want to use custom domain
**Solution:** Set `PUBLIC_URL` environment variable

See [DEPLOYMENT.md](DEPLOYMENT.md) for more troubleshooting.

---

## 📊 **Tech Stack**

### Frontend
- **Next.js 16** - React framework
- **React 19** - UI library
- **TypeScript** - Type safety
- **Tailwind CSS v4** - Styling
- **Recharts** - Analytics charts
- **QRCode** - QR generation
- **React Hot Toast** - Notifications
- **Lucide React** - Icons

### Backend
- **Node.js 20** - Runtime
- **Express.js** - Web framework
- **SQLite3** - Database
- **Crypto** - Password hashing
- **OS module** - IP detection

### DevOps
- **Docker** - Containerization
- **Docker Compose** - Orchestration
- **PM2** - Process management (optional)

---

## 📄 **License**

MIT License - see [LICENSE](LICENSE) file for details.

This means you can:
- ✅ Use commercially
- ✅ Modify
- ✅ Distribute
- ✅ Private use

---

## 🙏 **Acknowledgments**

- Built for the open source community
- Inspired by Bitly, TinyURL, and Rebrandly
- Perfect for learning full-stack development
- Great for technical interviews

---

## 📞 **Support**

- **Issues:** [GitHub Issues](https://github.com/yourusername/linksnap-pro/issues)
- **Discussions:** [GitHub Discussions](https://github.com/yourusername/linksnap-pro/discussions)
- **Email:** your@email.com

---

## 🗺️ **Roadmap**

- [ ] User authentication
- [ ] API keys
- [ ] Webhooks
- [ ] Link rotation
- [ ] A/B testing
- [ ] Branded domains
- [ ] Link bundles
- [ ] Social media previews
- [ ] Click fraud detection
- [ ] CSV export
- [ ] Real-time dashboard (WebSocket)
- [ ] Browser extension
- [ ] Mobile app

---

## ⭐ **Star History**

If you find this project useful, please consider giving it a star! It helps others discover it.

---

## 📈 **Stats**

- Lines of Code: ~5,000
- Features: 30+
- API Endpoints: 9
- Supported Platforms: 10+
- Deploy Time: < 10 minutes

---

**Made with ❤️ for the open source community**

Deploy it. Use it. Modify it. Share it. Make it yours! 🚀


