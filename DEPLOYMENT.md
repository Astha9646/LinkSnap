# 🚀 Deployment Guide - LinkSnap Pro

## 🌟 **AUTOMATIC IP DETECTION - DEPLOY ANYWHERE!**

This project **automatically detects your network IP** - no hardcoded addresses!  
Works on **any machine, any network, any cloud platform**.

## ✨ **Key Features**

✅ **No hardcoded IPs** - Auto-detects on startup  
✅ **Cloud-ready** - Supports Vercel, Railway, Render, Heroku  
✅ **Docker support** - One command deployment  
✅ **Environment variables** - Fully configurable  
✅ **Works locally** - Auto-detects your WiFi IP  
✅ **Open source** - Anyone can deploy it

---

## 📋 **Table of Contents**

1. [Local Development](#local-development)
2. [Network Deployment (WiFi)](#network-deployment-wifi)
3. [Cloud Deployment](#cloud-deployment)
   - [Railway (Recommended)](#railway-recommended)
   - [Render](#render)
   - [Heroku](#heroku)
   - [Vercel + Railway](#vercel--railway)
4. [Docker Deployment](#docker-deployment)
5. [Custom Domain](#custom-domain-setup)
6. [Environment Variables](#environment-variables)

---

## 🏠 **Local Development**

The app **automatically detects** your local IP. Just run it!

### Backend:
```bash
cd backend-mock
npm install
npm start
```

**Output will show:**
```
🌐 Network Configuration:
   Auto-detected IP: 192.168.1.45
   Local Access:     http://localhost:18080
   Network Access:   http://192.168.1.45:18080
   📱 Phone/Tablet:  http://192.168.1.45:18080
```

### Frontend:
```bash
cd frontend
npm install
npm run dev
```

**Access from:**
- Your computer: http://localhost:3000
- Your phone: http://[YOUR-IP]:3000

---

## 📡 **Network Deployment (WiFi)**

### Windows Firewall (Required for network access):
```powershell
# Run as Administrator
New-NetFirewallRule -DisplayName "LinkSnap Backend" -Direction Inbound -LocalPort 18080 -Protocol TCP -Action Allow
New-NetFirewallRule -DisplayName "LinkSnap Frontend" -Direction Inbound -LocalPort 3000 -Protocol TCP -Action Allow
```

### Linux/Mac Firewall:
```bash
# Ubuntu/Debian
sudo ufw allow 18080
sudo ufw allow 3000

# macOS
# System Preferences → Security & Privacy → Firewall → Firewall Options
# Add Node.js to allowed apps
```

### Access from other devices:
- Get your IP: The backend shows it on startup
- Share: `http://[YOUR-IP]:3000` with others on your WiFi
- Short links will automatically use the correct IP

---

## ☁️ **Cloud Deployment**

### **Railway (Recommended)** ⭐

**Why Railway?**
- Free tier with generous limits
- Auto HTTPS
- Easy database
- Perfect for Node.js

**Steps:**

1. **Install Railway CLI:**
```bash
npm install -g @railway/cli
railway login
```

2. **Deploy Backend:**
```bash
cd backend-mock
railway init
railway up
```

3. **Set Environment (if needed):**
```bash
railway variables set PUBLIC_URL=https://your-app.railway.app
```

4. **Deploy Frontend:**
```bash
cd ../frontend
# Add NEXT_PUBLIC_API_BASE to Railway dashboard
railway up
```

**That's it!** Railway auto-detects everything.

### **Render**

1. Create new Web Service on [Render](https://render.com)
2. Connect your GitHub repo
3. **Build Command:** `cd backend-mock && npm install`
4. **Start Command:** `cd backend-mock && npm start`
5. Environment variables (optional):
   - `PUBLIC_URL`: Auto-set by Render
   - No manual configuration needed!

### **Heroku**

```bash
# Install Heroku CLI
heroku create your-app-name
cd backend-mock
git init
heroku git:remote -a your-app-name

# Deploy
git add .
git commit -m "Deploy LinkSnap"
git push heroku main
```

**Environment variables:** Auto-detected via `HEROKU_APP_NAME`

### **Vercel + Railway**

**Frontend on Vercel:**
```bash
cd frontend
vercel
```

**Backend on Railway:**
```bash
cd backend-mock
railway up
```

**Connect them:**
```bash
# In Vercel dashboard, set:
NEXT_PUBLIC_API_BASE=https://your-backend.railway.app
```

---

## 🐳 **Docker Deployment**

### Create Dockerfile (Backend):

```dockerfile
# backend-mock/Dockerfile
FROM node:20-slim

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy app files
COPY . .

# Expose port
EXPOSE 18080

# Start server
CMD ["npm", "start"]
```

### Create Dockerfile (Frontend):

```dockerfile
# frontend/Dockerfile
FROM node:20-slim

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci

# Copy app files
COPY . .

# Build
RUN npm run build

# Expose port
EXPOSE 3000

# Start
CMD ["npm", "start"]
```

### Docker Compose:

```yaml
# docker-compose.yml
version: '3.8'

services:
  backend:
    build: ./backend-mock
    ports:
      - "18080:18080"
    environment:
      - PORT=18080
      - PUBLIC_URL=http://localhost:18080
    volumes:
      - ./data:/app/data
    restart: unless-stopped

  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_BASE=http://localhost:18080
    depends_on:
      - backend
    restart: unless-stopped
```

### Run with Docker:
```bash
# Build and start
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down
```

---

## 🌐 **Custom Domain Setup**

### Step 1: Get a domain
- Namecheap, GoDaddy, Google Domains, etc.
- Example: `linksnap.com`

### Step 2: Point to your server

**A Record:**
```
Type: A
Host: @
Value: [YOUR-SERVER-IP]
TTL: 3600
```

**For subdomain (api.linksnap.com):**
```
Type: A
Host: api
Value: [YOUR-SERVER-IP]
TTL: 3600
```

### Step 3: Set environment variable
```bash
# Backend
export PUBLIC_URL=https://api.linksnap.com
npm start
```

### Step 4: Setup SSL (Let's Encrypt)
```bash
# Using certbot
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d api.linksnap.com
```

---

## ⚙️ **Environment Variables**

### Backend (`backend-mock/.env`):

```bash
# Required for custom URL
PUBLIC_URL=https://yourdomain.com

# Optional
PORT=18080
USE_HTTPS=true
CACHE_SIZE=2048
```

### Frontend (`frontend/.env.local`):

```bash
# Point to your backend
NEXT_PUBLIC_API_BASE=https://yourdomain.com
```

### Auto-Detection Priority:

1. ✅ `PUBLIC_URL` (if set)
2. ✅ Cloud platform variables (Vercel, Railway, etc.)
3. ✅ Auto-detected local network IP
4. ✅ Falls back to localhost

---

## 🎯 **Quick Deploy Commands**

### Deploy to Railway (Easiest):
```bash
npm install -g @railway/cli
cd backend-mock
railway login
railway up
```

### Deploy with Docker:
```bash
docker-compose up -d
```

### Deploy to your VPS:
```bash
# SSH to server
ssh user@your-server.com

# Clone repo
git clone https://github.com/yourusername/linksnap-pro
cd linksnap-pro

# Install PM2 (process manager)
npm install -g pm2

# Start backend
cd backend-mock
npm install
pm2 start npm --name linksnap-backend -- start

# Start frontend
cd ../frontend
npm install
npm run build
pm2 start npm --name linksnap-frontend -- start

# Save PM2 config
pm2 save
pm2 startup
```

---

## 📊 **Deployment Comparison**

| Platform | Cost | Ease | HTTPS | Database | Best For |
|----------|------|------|-------|----------|----------|
| **Railway** | Free tier | ⭐⭐⭐⭐⭐ | Auto | Included | Everything |
| **Render** | Free tier | ⭐⭐⭐⭐ | Auto | Add-on | Backend |
| **Vercel** | Free | ⭐⭐⭐⭐⭐ | Auto | - | Frontend |
| **Heroku** | $7/month | ⭐⭐⭐ | Auto | Add-on | Full stack |
| **Docker** | VPS cost | ⭐⭐⭐ | Manual | Included | Control |
| **Local** | Free | ⭐⭐⭐⭐⭐ | No | Local | Development |

---

## 🔒 **Production Checklist**

### Security:
- [ ] Set `USE_HTTPS=true`
- [ ] Use environment variables (not hardcoded values)
- [ ] Enable firewall on server
- [ ] Regular backups of database
- [ ] Rate limiting (can add middleware)
- [ ] CORS configuration for production domains

### Performance:
- [ ] Increase cache size for production (`CACHE_SIZE=10000`)
- [ ] Use PostgreSQL instead of SQLite for high traffic
- [ ] Add Redis for distributed caching
- [ ] CDN for frontend assets
- [ ] Load balancer for multiple instances

### Monitoring:
- [ ] Setup error logging (Sentry, LogRocket)
- [ ] Analytics (Google Analytics, Plausible)
- [ ] Uptime monitoring (UptimeRobot)
- [ ] Performance monitoring (New Relic, DataDog)

---

## 🐛 **Troubleshooting**

### Links show "localhost" instead of network IP:
**Solution:** Backend auto-detects on startup. Restart it.

### Can't access from phone:
**Solution:** Check firewall, ensure both devices on same WiFi.

### IP changed after router restart:
**Solution:** The app auto-detects the new IP. Just restart the backend.

### Want fixed IP:
**Solution:** Set `PUBLIC_URL` environment variable:
```bash
export PUBLIC_URL=http://192.168.1.100:18080
npm start
```

### Deploy to internet:
**Solution:** Use Railway, Render, or setup ngrok:
```bash
ngrok http 18080
# Copy the ngrok URL and set as PUBLIC_URL
```

---

## 📚 **Additional Resources**

- [Railway Docs](https://docs.railway.app)
- [Vercel Docs](https://vercel.com/docs)
- [Docker Docs](https://docs.docker.com)
- [Let's Encrypt](https://letsencrypt.org)
- [PM2 Docs](https://pm2.keymetrics.io)

---

## 🎉 **Success!**

Your LinkSnap Pro is now deployed and accessible!

**What you achieved:**
✅ No hardcoded IPs - works anywhere  
✅ Auto-detects network configuration  
✅ Can be deployed by anyone  
✅ Truly open source and portable  
✅ Production-ready with minimal config

**Share your deployment:**
- GitHub: Star and fork the repo
- Submit issues and PRs
- Share with the community

**Made with ❤️ for the open source community**

