# Bhomji Mart - Render Static Site Deployment Guide

This guide walks you through deploying the Bhomji Mart ecosystem on [Render (render.com)](https://render.com) using **Free Static Sites** for the Frontend and Admin Panel, and a **Web Service** for the Node.js Express Backend.

---

## 🏗️ Architecture Summary on Render

| Service | Render Service Type | Root Directory | Build Command | Publish / Start Directory | Cost Tier |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Frontend Store** | **Static Site** | `frontend` | `npm install && npm run build` | `out` | **Free (Fast CDN, No sleep)** |
| **Admin Panel** | **Static Site** | `admin-panel` | `npm install && npm run build` | `dist` | **Free (Fast CDN, No sleep)** |
| **Backend API** | **Web Service** (Node) | `backend` | `npm install && npm run build` | `npm start` | **Free (Node Web Service)** |

---

## 🚀 Recommended Deployment Order

Follow this sequence so that the frontend and admin static bundles are built with the correct backend API URL:

1. **Step 1:** Deploy **Backend API** first to get your backend URL (e.g., `https://bhomji-mart-backend.onrender.com`).
2. **Step 2:** Deploy **Frontend Store** and **Admin Panel** as Static Sites using your backend URL in `NEXT_PUBLIC_API_URL` and `VITE_API_URL`.
3. **Step 3:** Return to the **Backend Web Service** and update `CLIENT_URL` and `ADMIN_URL` with your frontend and admin URLs to enable CORS credentials.

---

## 🛠️ Option 1: Automatic Blueprint Deployment (1-Click)

The repository includes a configured [`render.yaml`](./render.yaml) blueprint.

1. Push your changes to your Git repository (GitHub / GitLab).
2. Log in to [dashboard.render.com](https://dashboard.render.com).
3. Click **New +** -> **Blueprint**.
4. Connect your repository.
5. Render detects all 3 services automatically:
   - `bhomji-mart-backend` (Web Service)
   - `bhomji-mart-frontend` (Static Site -> `out`)
   - `bhomji-mart-admin` (Static Site -> `dist`)
6. Enter your required environment variables (`MONGO_URI`, `CLOUDINARY_*`, `RAZORPAY_*`, `GOOGLE_MAPS_API_KEY`).
7. Click **Apply**.

---

## 📋 Option 2: Step-by-Step Manual Dashboard Deployment

---

### Project 1: Backend API (`backend`)

1. In [Render Dashboard](https://dashboard.render.com), click **New +** -> **Web Service**.
2. Select your repository.
3. Configure the service:
   - **Name**: `bhomji-mart-backend`
   - **Region**: Select closest region (e.g. *Singapore* or *Oregon*)
   - **Branch**: `main`
   - **Root Directory**: `backend`
   - **Runtime**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Instance Type**: `Free`
4. Under **Advanced**:
   - **Health Check Path**: `/api/health`
5. Under **Environment Variables**:

| Variable | Example Value | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | `production` | Production mode |
| `MONGO_URI` | `mongodb+srv://user:pass@cluster0.mongodb.net/bhomji_mart?retryWrites=true&w=majority` | MongoDB Atlas URI |
| `JWT_SECRET` | *(64-char random string)* | Access token secret |
| `JWT_REFRESH_SECRET` | *(64-char random string)* | Refresh token secret |
| `CLIENT_URL` | `https://bhomji-mart-frontend.onrender.com` | Customer frontend URL |
| `ADMIN_URL` | `https://bhomji-mart-admin.onrender.com` | Admin panel URL |
| `CLOUDINARY_CLOUD_NAME` | `dmhxmwlnq` | Cloudinary name |
| `CLOUDINARY_API_KEY` | `791921673741377` | Cloudinary API Key |
| `CLOUDINARY_API_SECRET` | `xaHZ7_C94EBkdTZ6q2kG-oz-p78` | Cloudinary Secret |
| `RAZORPAY_KEY_ID` | `rzp_test_placeholder` | Razorpay Key ID |
| `RAZORPAY_KEY_SECRET` | `razorpay_secret_placeholder` | Razorpay Secret |
| `SMS_PROVIDER` | `console` | OTP provider (`console`, `fast2sms`, etc.) |

6. Click **Create Web Service**. Verify health check at `https://your-backend.onrender.com/api/health`.
*(Optional: In the **Shell** tab, run `npm run seed` to load catalog seed data).*

---

### Project 2: Customer Frontend (`frontend`)

1. In Render Dashboard, click **New +** -> **Static Site**.
2. Select your repository.
3. Configure the service:
   - **Name**: `bhomji-mart-frontend`
   - **Branch**: `main`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `out`
4. Under **Environment Variables**:

| Variable | Value | Notes |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | `https://your-backend.onrender.com/api` | Live Express backend URL with `/api` |
| `GOOGLE_MAPS_API_KEY` | `AIzaSyBp77sSjw5pTBq3a2qQDm-OLi8R03pplVU` | Google Maps API key |

5. Under **Redirects/Rewrites** (or auto-handled by `frontend/public/_redirects`):
   - Rewrite: `/orders/*` -> `/orders/tracking.html` (Status: 200)
   - Rewrite: `/products/*` -> `/products/preview.html` (Status: 200)
6. Click **Create Static Site**.

---

### Project 3: Store Admin Panel (`admin-panel`)

1. In Render Dashboard, click **New +** -> **Static Site**.
2. Select your repository.
3. Configure the service:
   - **Name**: `bhomji-mart-admin`
   - **Branch**: `main`
   - **Root Directory**: `admin-panel`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
4. Under **Environment Variables**:

| Variable | Value | Notes |
| :--- | :--- | :--- |
| `VITE_API_URL` | `https://your-backend.onrender.com/api` | Live Express backend URL with `/api` |
| `VITE_API_BASE_URL` | `https://your-backend.onrender.com/api` | Fallback alias |

5. Under **Redirects/Rewrites** (or auto-handled by `admin-panel/public/_redirects`):
   - Rewrite: `/*` -> `/index.html` (Status: 200)
6. Click **Create Static Site**.

---

## 🔄 Final Step: Connect Backend CORS

1. Copy the Frontend live URL (e.g. `https://bhomji-mart-frontend.onrender.com`).
2. Copy the Admin live URL (e.g. `https://bhomji-mart-admin.onrender.com`).
3. Open the **Backend Web Service** in Render -> **Environment** tab.
4. Set:
   - `CLIENT_URL` = `https://bhomji-mart-frontend.onrender.com`
   - `ADMIN_URL` = `https://bhomji-mart-admin.onrender.com`
5. Save changes.

---

## 🔍 Static Hosting Verification & Feature Compatibility

- **Next.js Static Export**: Tested and verified. Outputs all 24 static and SSG routes to `frontend/out/`.
- **Dynamic Routes**: `/products/[slug]` and `/orders/[id]` support `generateStaticParams()` pre-rendering as well as client-side dynamic fetching via query params and SPA rewrites (`_redirects`).
- **Cart, Checkout, Razorpay**: All client-side React contexts interact directly with the Express backend via REST API; no Server Actions or Node.js server dependencies.
- **Images**: Configured with `images: { unoptimized: true }` in `frontend/next.config.ts` so images load directly from Cloudinary or remote hosts without requiring a Node.js image optimization server.
- **Admin Panel SPA Routing**: Configured with `/* -> /index.html 200` rewrite in `admin-panel/public/_redirects`, ensuring full client-side routing and no 404s on page reloads.
