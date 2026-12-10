# Bhomji Mart - Production Deployment Guide

This document provides complete instructions for deploying the **Bhomji Mart Grocery Platform** to production infrastructure.

---

## 🏗️ Architecture Overview

The system consists of three independent components:
1. **Backend API (`backend/`)**: Node.js + Express + Mongoose + TypeScript running on Port `5000`.
2. **Customer Web Frontend (`frontend/`)**: Next.js 16 + Tailwind CSS running on Port `3000`.
3. **Store Admin Panel (`admin-panel/`)**: React 19 + Vite + Tailwind CSS served as a static SPA via Nginx or Vercel.
4. **Database**: Managed MongoDB Atlas cluster with M0/M10 replica set and automated backups.

---

## ☁️ Option A: Managed Cloud Deployment (Recommended)

### 1. Database: MongoDB Atlas
1. Log in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a new Cluster (M0 Free tier or M10 Dedicated for production).
3. Under **Database Access**, create a user `bhomji_admin` with read/write privileges to `bhomji_mart`.
4. Under **Network Access**, whitelist your deployment IPs (or `0.0.0.0/0` with strong password authentication).
5. Copy your connection string:
   ```env
   mongodb+srv://bhomji_admin:<password>@cluster0.xxxx.mongodb.net/bhomji_mart?retryWrites=true&w=majority
   ```

### 2. Backend API: Render / Railway / Heroku
1. Create a new **Web Service** pointing to your repository with root directory set to `backend`.
2. **Build Command**: `npm ci && npm run build`
3. **Start Command**: `npm run start`
4. Set **Environment Variables**:
   ```env
   PORT=5000
   NODE_ENV=production
   MONGO_URI=mongodb+srv://...
   JWT_SECRET=generate_strong_64_char_secret_key
   CLIENT_URL=https://www.bhomjimart.com
   ADMIN_URL=https://admin.bhomjimart.com
   RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxx
   RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxx
   ```
5. Seed initial data via the hosted console or deploy hook:
   ```bash
   npm run seed
   ```
6. Verify service health by pinging: `https://api.bhomjimart.com/api/health`

### 3. Customer Web Frontend: Vercel
1. In [Vercel](https://vercel.com), click **Add New Project** and select the repository.
2. Set **Root Directory** to `frontend`.
3. Framework Preset: **Next.js**.
4. Set **Environment Variables**:
   ```env
   NEXT_PUBLIC_API_URL=https://api.bhomjimart.com/api
   NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxx
   ```
5. Deploy and assign your primary domain (e.g. `https://www.bhomjimart.com`).

### 4. Store Admin Panel: Vercel / Netlify
1. Create a new project pointing to `admin-panel`.
2. Framework Preset: **Vite**.
3. **Build Command**: `npm run build`
4. **Output Directory**: `dist`
5. Set **Environment Variables**:
   ```env
   VITE_API_BASE_URL=https://api.bhomjimart.com/api
   ```
6. Deploy and assign your admin subdomain (e.g. `https://admin.bhomjimart.com`).

---

## 🐳 Option B: Self-Hosted VPS Deployment (Docker Compose)

### Prerequisites on Ubuntu VPS (22.04 LTS):
```bash
sudo apt update && sudo apt install -y docker.io docker-compose git nginx certbot python3-certbot-nginx
```

### 1. Clone Repository & Prepare Environment:
```bash
git clone https://github.com/vprashant4718/bhomji-mart.git /var/www/bhomji-mart
cd /var/www/bhomji-mart

# Create root production environment file
cat <<EOF > .env
MONGO_URI=mongodb+srv://bhomji_admin:Password@cluster0.mongodb.net/bhomji_mart?retryWrites=true&w=majority
JWT_SECRET=super_secret_production_key_bhomji_grocery_mart_2026
CLIENT_URL=https://www.bhomjimart.com
ADMIN_URL=https://admin.bhomjimart.com
RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxx
NEXT_PUBLIC_API_URL=https://api.bhomjimart.com/api
VITE_API_BASE_URL=https://api.bhomjimart.com/api
EOF
```

### 2. Build & Launch Containers:
```bash
docker-compose up -d --build
```

### 3. Seed Initial Grocery Catalog:
```bash
docker exec -it bhomji-mart-backend npm run seed
```

### 4. Nginx Reverse Proxy & SSL Configuration:
Create `/etc/nginx/sites-available/bhomjimart`:
```nginx
# Customer Frontend
server {
    server_name www.bhomjimart.com bhomjimart.com;
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

# Admin Panel
server {
    server_name admin.bhomjimart.com;
    location / {
        proxy_pass http://127.0.0.1:5173;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
    }
}

# Backend API
server {
    server_name api.bhomjimart.com;
    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable site and request SSL certificate:
```bash
sudo ln -s /etc/nginx/sites-available/bhomjimart /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d bhomjimart.com -d www.bhomjimart.com -d admin.bhomjimart.com -d api.bhomjimart.com
```

---

## 💳 Razorpay Live Payment Gateway Setup

1. Log in to [Razorpay Dashboard](https://dashboard.razorpay.com/).
2. Switch from **Test Mode** to **Live Mode**.
3. Navigate to **Settings → API Keys** and click **Generate Key**.
4. Copy `Key Id` (`rzp_live_...`) and `Key Secret`.
5. Update your backend and frontend environment variables with the live keys.
6. Under **Webhooks**, add endpoint: `https://api.bhomjimart.com/api/payments/verify` with event `payment.captured`.

---

## 🛡️ Production Security Checklist

- [x] **Rate Limiting**: Configured at 10 requests / 15m for auth, 300 requests / 15m for API.
- [x] **Database Security**: Compound indices active, unique email and phone constraints enabled.
- [x] **CORS Configuration**: Restricted to explicit `CLIENT_URL` and `ADMIN_URL` domains.
- [x] **HTTP Headers**: Enforced via `helmet` (XSS, Sniffing, Frameguard).
- [x] **Cookie Security**: `httpOnly`, `sameSite: 'lax'`, `secure: true` in production mode.
