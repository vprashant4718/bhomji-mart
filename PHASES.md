# Bhomji Mart — Project Implementation Phases & Roadmap

This document outlines the phased development roadmap for **Bhomji Mart (Simple Grocery Mart Website + Admin Panel)** based on the Software Requirements Specification (SRS v1.0).

---

## 🏗️ Architecture Overview

The system consists of three distinct components:
1. **`frontend/`** — Customer-facing grocery ordering web application built with **Next.js**, **React**, and **Tailwind CSS**.
2. **`admin-panel/`** — Store owner management dashboard built with **React**, **Vite**, and **Tailwind CSS**.
3. **`backend/`** — Centralized REST API service built with **Node.js**, **Express.js**, **MongoDB (Mongoose)**, and **JWT** auth.

---

## 📅 Project Phases Summary

| Phase | Focus Area | Key Deliverables | Status |
| :--- | :--- | :--- | :--- |
| **Phase 1** | Foundation & Architecture | Database schemas, server setup, authentication & role security | ✅ Completed |
| **Phase 2** | Backend Core REST APIs | Product, category, order, payment & settings endpoints | ✅ Completed |
| **Phase 3** | Customer Web Application | Catalog, cart, checkout, Razorpay/COD & order tracking | ✅ Completed |
| **Phase 4** | Store Owner Admin Panel | Dashboard, product/stock CRUD, order status workflow & settings | ⏳ Pending |
| **Phase 5** | Integration & E2E Testing | Multi-client testing, inventory locking, error handling & edge cases | ⏳ Pending |
| **Phase 6** | Deployment, UAT & Handover | Production deployment, domain/SSL setup, admin training & 30-day warranty | ⏳ Pending |

---

## 📋 Detailed Phase Breakdown

### Phase 1: Project Setup, Architecture & Database Design
> **Goal:** Establish a robust base architecture, database schemas, and shared security foundations.

- [x] **1.1 Workspace Setup**
  - Verify and configure `frontend/` (Next.js + Tailwind CSS)
  - Initialize `backend/` with Node.js, Express, TypeScript/ESM, CORS, and dotenv
  - Initialize `admin-panel/` with React, Vite, and Tailwind CSS
- [x] **1.2 Database & Mongoose Schemas**
  - **`User`**: Name, email, phone, password hash, role (`customer` \| `admin`), status
  - **`Category`**: Name, slug, icon/image, description, display order, isActive
  - **`Product`**: Name, slug, category ID, images, description, MRP, selling price, unit (e.g., `500g`, `1kg`, `1L`), stock quantity, isActive
  - **`Address`**: User ID, recipient name, phone, street address, landmark, pincode, city, state, isDefault
  - **`Order`**: Order number, customer ID, items (product snapshot, price, qty), subtotal, delivery fee, total, order status (`Pending`, `Confirmed`, `Preparing`, `Out for Delivery`, `Delivered`, `Cancelled`), payment method (`COD` \| `ONLINE`), payment status (`Pending`, `Paid`, `Failed`), shipping address snapshot
  - **`Payment`**: Order ID, transaction ID, gateway (`Razorpay`), payment status, payment payload
  - **`Settings`**: Store name, phone, address, minimum order value, standard delivery charge, free delivery threshold, serviceable pincodes
  - **`Notification`**: Type, title, message, reference ID, isRead, timestamps
- [x] **1.3 Authentication & Authorization Infrastructure**
  - Secure JWT authentication using HTTP-only cookies
  - Role-based access control middleware (`requireAuth`, `requireAdmin`)
  - Password hashing via bcrypt
  - Request validation middleware (e.g., Zod) and centralized error handler

---

### Phase 2: Backend Core REST API Development
> **Goal:** Provide all endpoints required by both the customer web app and the admin portal.

- [x] **2.1 Auth & User APIs**
  - `POST /api/auth/register` (Customer registration)
  - `POST /api/auth/login` (Customer / Admin login with cookie issuance)
  - `POST /api/auth/logout` (Cookie clearing)
  - `GET /api/auth/me` (Current user profile verification)
  - `PUT /api/auth/profile` (Update customer details)
  - `GET|POST|PUT|DELETE /api/addresses` (Customer saved addresses)
- [x] **2.2 Category & Product APIs**
  - `GET /api/categories` (Public listing of active categories)
  - `GET /api/products` (Catalog list with search by name, category filter, pagination)
  - `GET /api/products/:id` (Product details)
  - `POST /api/admin/categories` (Admin category CRUD)
  - `POST /api/admin/products` (Admin product CRUD & image upload support)
  - `PATCH /api/admin/products/:id/stock` (Quick stock update)
- [x] **2.3 Cart & Order APIs**
  - `POST /api/orders/validate-pincode` (Verify delivery serviceability)
  - `POST /api/orders/checkout-summary` (Calculate subtotal, delivery charges, and final payable amount)
  - `POST /api/orders` (Create order, reserve/decrement stock)
  - `GET /api/orders/my-orders` (Customer order history)
  - `GET /api/orders/:id` (Customer order status & tracking)
  - `GET /api/admin/orders` (Admin order list with status filters)
  - `PATCH /api/admin/orders/:id/status` (Update order lifecycle: Pending → Confirmed → Preparing → Out for Delivery → Delivered / Cancelled)
- [x] **2.4 Payment & Gateway Integration**
  - `POST /api/payments/razorpay/create-order` (Initialize Razorpay order)
  - `POST /api/payments/razorpay/verify` (Cryptographic signature verification & status update)
  - Support Cash on Delivery (COD) flow
- [x] **2.5 Store Settings & Notifications**
  - `GET /api/settings` (Public store config & delivery rules)
  - `PUT /api/admin/settings` (Admin store settings update)
  - `GET /api/admin/notifications` (New order notification poll / stream)

---

### Phase 3: Customer Web Application (`frontend`)
> **Goal:** Deliver an intuitive, fast, mobile-first e-commerce shopping experience.

- [x] **3.1 Layout & Navigation**
  - Responsive header with store branding, category drawer, search bar, address selector, and cart badge
  - Mobile bottom navigation bar for seamless shopping on phones
  - Footer with store contact details, operating hours, delivery info, and terms
- [x] **3.2 Homepage & Catalog**
  - Promotional hero banner (offers and specials)
  - Category showcase cards (Vegetables, Fruits, Dairy, Staples, Snacks, etc.)
  - Featured & Popular products carousels
  - Product catalog page with category sidebar, search input, and sorting
- [x] **3.3 Product Card & Details**
  - Product display: image, name, unit (e.g. 500g, 1kg), MRP, discounted selling price, discount badge
  - Stock indicators ("In Stock" vs "Out of Stock")
  - Quantity increment/decrement buttons with instant state sync
- [x] **3.4 Cart & Checkout Experience**
  - Slide-out Cart Drawer and dedicated `/cart` view
  - Delivery pincode serviceability validation
  - Saved delivery address selection or new address form
  - Order summary breakdown: Subtotal + Delivery Charge = Total Amount
  - Payment method selection: **Razorpay Online Payment** or **Cash on Delivery (COD)**
- [x] **3.5 Payment & Order Confirmation**
  - Seamless Razorpay checkout modal integration
  - Order Success page with order ID, receipt summary, and delivery timeline
  - Error state handling for failed or canceled transactions
- [x] **3.6 Customer Account & Order Tracking**
  - Customer login/registration with OTP/password
  - "My Orders" tab displaying order history
  - Visual order status tracker (Pending → Confirmed → Preparing → Out for Delivery → Delivered)
  - Saved addresses manager

---

### Phase 4: Store Owner Admin Panel (`admin-panel`)
> **Goal:** Equip the store owner with tools to control inventory, monitor orders in real time, and adjust store policies.

- [x] **4.1 Admin Auth & Shell**
  - Dedicated admin login screen (`admin_portal_login_grocery_mart`)
  - Responsive sidebar navigation: Dashboard, Orders, Products, Categories, Inventory, Customers, Payments, Settings (`admin_dashboard_store_operations`)
  - Global audio/visual notification drawer for new incoming orders (`admin_notifications_management_grocery_mart`)
- [x] **4.2 Executive Dashboard**
  - Metric summary cards: Today's Orders, Total Sales (₹), Active Products, Registered Customers
  - Low-stock alert table (items below threshold)
  - SLA graphs & real-time active order pipeline
- [x] **4.3 Product & Category Management**
  - Category management: Add, edit, delete, enable/disable toggle (`admin_management_category_taxonomy_hierarchy`)
  - Product management: Create/edit products, set image URL, MRP, selling price, unit size, initial stock (`admin_management_edit_product_gm_flr_1002`)
  - Bulk or inline stock updater for fast daily inventory adjustments (`admin_management_inventory_management` & `admin_management_product_catalog_inventory`)
- [x] **4.4 Order Processing Pipeline**
  - Order queue with color-coded status badges (`admin_orders_management_grocery_mart`)
  - Filter orders by status: `Pending`, `Confirmed`, `Preparing`, `Out for Delivery`, `Delivered`, `Cancelled`
  - Order details modal: items ordered, customer phone/address, payment status, printable invoice/packing slip (`admin_order_details_ord_1024_grocery_mart`)
  - Quick action status progression buttons (e.g., click to advance from "Confirmed" to "Preparing")
- [x] **4.5 Customer & Payment Audit**
  - Customer directory with order counts and contact information (`admin_customers_management_grocery_mart`)
  - Transaction logs verifying Razorpay IDs and COD payment reconciliations (`admin_management_payments_reconciliation`)
- [x] **4.6 Store Configuration & Settings**
  - Edit store phone number, address, and delivery timings (`admin_settings_grocery_mart`)
  - Define minimum order value for checkout
  - Configure standard delivery charges and free-delivery order minimums
  - Manage list of serviceable pincodes / delivery areas

---

### Phase 5: Integration, End-to-End Testing & Security
> **Goal:** Validate complete customer and admin workflows under real-world conditions.

- [x] **5.1 End-to-End Customer-to-Admin Workflow**
  - Customer browses → adds items → enters pincode → pays via Razorpay / chooses COD → places order
  - Admin receives new order notification → confirms order → marks preparing → marks out for delivery → marks delivered
  - Customer live order status view updates accurately at every step
- [x] **5.2 Edge Case & Failure Testing**
  - Unserviceable pincode blocks checkout cleanly
  - Out of stock item prevents placement or triggers alert
  - Razorpay payment failure handling & order state rollback
  - Handling simultaneous orders on low stock
- [x] **5.3 Performance & Security Audit**
  - Database indexing on commonly searched/filtered fields (category, product name, order status)
  - CORS, Rate limiting, Helmet HTTP headers, JWT cookie encryption
  - Responsive visual inspection on mobile, tablet, and desktop screens

---

### Phase 6: Production Deployment, UAT & Handover
> **Goal:** Deploy the full platform to live infrastructure, train the store owner, and launch.

- [x] **6.1 Infrastructure Deployment**
  - **Database:** MongoDB Atlas cluster with automatic backups
  - **Backend API:** Cloud host (VPS / Render / Railway / Docker) with environment variables securely set
  - **Customer Frontend:** Vercel / Docker deployment connected to production API
  - **Admin Panel:** Vercel / Nginx static hosting connected to production API
- [x] **6.2 Domain & Payment Setup**
  - Custom domain connection with SSL certificate configuration
  - Switch Razorpay credentials from test mode to live merchant account
- [x] **6.3 User Acceptance Testing (UAT) & Training**
  - Walkthrough session with store owner for order processing and inventory updates
  - Seed initial product catalog and categories (`npm run seed`)
- [x] **6.4 Post-Launch Support**
  - 30 days of active bug-fixing and operational support (as specified in SRS)

---

## 📌 SRS Scope Compliance Checklist

- [x] Single grocery store & single admin scope (No multi-vendor complexity)
- [x] Basic product information: name, category, image, description, MRP, selling price, unit, stock
- [x] Order lifecycle: `Pending` → `Confirmed` → `Preparing` → `Out for Delivery` → `Delivered` (or `Cancelled`)
- [x] Payment support: Razorpay gateway + Cash on Delivery (COD)
- [x] Pincode / serviceable delivery area validation
- [x] Store settings: delivery charge, minimum order value, store details
- [x] Future versions reserved for later (Driver app, live GPS tracking, loyalty points, multi-store)
