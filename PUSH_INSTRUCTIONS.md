# 🚀 How to Push to GitHub

Your code is ready to push! Here are your options:

## ✅ **Option 1: Use Personal Access Token (Recommended)**

### Step 1: Create Personal Access Token
1. Go to: https://github.com/settings/tokens
2. Click **"Generate new token"** → **"Generate new token (classic)"**
3. Token name: `LinkSnap Push`
4. Select scope: ✅ **repo** (all checkboxes)
5. Click **"Generate token"**
6. **COPY THE TOKEN** (you'll only see it once!)

### Step 2: Push to GitHub
```powershell
cd "f:\Harshit 1"
git push -u origin main
```

When prompted:
- **Username:** Your GitHub username (Astha9646)
- **Password:** Paste the Personal Access Token (not your GitHub password!)

---

## ✅ **Option 2: Use SSH (More Secure)**

### Step 1: Generate SSH Key
```powershell
ssh-keygen -t ed25519 -C "your_email@example.com"
# Press Enter to accept default location
# Press Enter twice to skip passphrase (or set one)
```

### Step 2: Copy Public Key
```powershell
Get-Content $env:USERPROFILE\.ssh\id_ed25519.pub | clip
```

### Step 3: Add to GitHub
1. Go to: https://github.com/settings/keys
2. Click **"New SSH key"**
3. Title: `LinkSnap PC`
4. Key: Paste from clipboard (Ctrl+V)
5. Click **"Add SSH key"**

### Step 4: Change Remote to SSH
```powershell
cd "f:\Harshit 1"
git remote set-url origin git@github.com:Astha9646/LinkSnap.git
git push -u origin main
```

---

## ✅ **Option 3: Install GitHub CLI**

### Step 1: Install
```powershell
winget install --id GitHub.cli
```

### Step 2: Login
```powershell
gh auth login
# Select: GitHub.com
# Select: HTTPS
# Select: Login with a web browser
# Follow the prompts
```

### Step 3: Push
```powershell
cd "f:\Harshit 1"
git push -u origin main
```

---

## 📊 What's Being Pushed

```
📦 LinkSnap Pro
├── 📄 README.md (Comprehensive with architecture diagrams)
├── 📄 TECHNICAL_DOCUMENTATION.md (In-depth technical details)
├── 📄 DEPLOYMENT.md
├── 📄 OPEN_SOURCE_SUMMARY.md
├── 🔧 .gitignore
├── 🐳 Dockerfile.backend
├── 🐳 Dockerfile.frontend
├── 🐳 docker-compose.yml
├── ⚙️ CMakeLists.txt
├── 📁 backend-mock/
│   ├── server.js
│   ├── server-enhanced.js
│   ├── get-local-ip.js
│   └── package.json
├── 📁 frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx
│   │   │   ├── layout.tsx
│   │   │   └── globals.css
│   │   └── components/
│   │       ├── Button.tsx
│   │       └── Input.tsx
│   ├── package.json
│   ├── tailwind.config.ts
│   └── next.config.ts
└── 📁 src/ (C++ backend)
    ├── base62/
    ├── cache/
    ├── db/
    ├── models/
    └── repository/

Total: 52 files, 8,430+ lines of code
```

---

## 🎯 After Pushing Successfully

1. **Visit your repo:** https://github.com/Astha9646/LinkSnap
2. **Add a description:** Click "Edit" next to About
3. **Add topics:** `url-shortener`, `nextjs`, `nodejs`, `typescript`, `react`
4. **Create a release:** Go to Releases → Create new release
5. **Enable GitHub Pages** (optional) for documentation

---

## ⚠️ Troubleshooting

### "Authentication failed"
- Make sure you're using the **Personal Access Token** as password, not your GitHub password
- Token must have **`repo`** scope enabled

### "Repository not found"
- Make sure the repository exists: https://github.com/Astha9646/LinkSnap
- Check repository name is exactly: `LinkSnap` (case-sensitive)

### "Permission denied"
- If using SSH, make sure your SSH key is added to GitHub
- If using HTTPS, use Personal Access Token

---

## ✨ Quick Command (After Authentication is Set Up)

```powershell
cd "f:\Harshit 1"
git push -u origin main
```

That's it! 🎉

