# 🛒 Bhomji Mart - Store Owner & Operations Manual

Welcome to the **Bhomji Mart** management guide. This document explains how to operate your online grocery store day-to-day, fulfill customer orders, manage inventory, and adjust delivery settings.

---

## 🔑 1. Logging In to the Admin Portal

- **Admin URL:** `https://admin.bhomjimart.com` (or `http://localhost:5173` for local testing)
- **Default Email:** `admin@grocerymart.com`
- **Default Password:** `Password123!`

> [!TIP]
> After logging in for the first time, visit **Settings** or contact your technical administrator to update your password to a private password known only to you.

---

## 📦 2. Processing Orders (The Fulfillment Pipeline)

When a customer places an order, it appears in your **Orders** tab with real-time status tracking.

### Order Lifecycle Stages:
1. **Pending (Yellow):** The customer just placed the order. You must accept or verify stock.
2. **Confirmed (Blue):** You have confirmed the order. Click **"Confirm Order"** to move it here.
3. **Preparing (Purple):** Your team is actively picking and packing items from store shelves into grocery bags.
4. **Out for Delivery (Indigo):** The order is handed over to your delivery boy or driver.
5. **Delivered (Emerald):** The order has reached the customer's doorstep.

### Printable Packing Slip / Invoice:
1. Click on any order to open the **Order Details Modal**.
2. Click the **"Print Delivery Slip"** button in the top right.
3. A clean, formatted invoice will print showing:
   - Order Number & Timestamp
   - Customer Name, Mobile Number & Delivery Address
   - List of items with units and quantities for warehouse pickers
   - Total amount to collect (marked clearly if **Cash on Delivery**)

---

## 💵 3. Cash on Delivery (COD) & Payment Reconciliation

- When an order is placed via **Cash on Delivery (COD)**, the payment status starts as **Pending**.
- As soon as your delivery agent collects cash and you advance the order to **Delivered**, the system **automatically reconciles the payment to "Paid"** and logs the transaction in the **Payments** audit log.
- For **Online Payments (Razorpay)**, payments are verified instantly and marked **Paid** before order confirmation.
- You can inspect all settlement logs and transaction IDs anytime in the **Payments** tab.

---

## 🥦 4. Managing Products & Inventory

### A. Quick Stock Adjustment
1. Navigate to the **Inventory** tab.
2. Search for any product by name.
3. Use the **+** or **-** buttons to instantly increment or decrement shelf stock.
4. When stock reaches `0`, the customer app will automatically badge the item as **"Out of Stock"** and prevent checkout.

### B. Adding or Editing Products
1. Navigate to **Catalog** tab.
2. Click **"+ Add New Product"** or click the **Edit (Pencil)** icon on an existing item.
3. Update details:
   - **Product Name** (e.g. *Fortune Sunlite Sunflower Oil*)
   - **Category** (e.g. *Atta, Rice & Dals*)
   - **Unit / Weight** (e.g. *1 L*, *5 kg*, *500 g*, *Pack of 6*)
   - **MRP vs Selling Price** (The app will automatically calculate and display the % Discount badge)
   - **Stock Count**
   - **Product Image URL**
4. Click **"Save Product"**.

---

## ⚙️ 5. Store Settings & Delivery Zones

Go to the **Settings** tab to control your store's policies:

### Delivery Fees & Minimum Orders:
- **Minimum Order Value:** The smallest order size a customer can checkout with (e.g., ₹149).
- **Standard Delivery Charge:** Fixed delivery fee added to orders (e.g., ₹30).
- **Free Delivery Threshold:** Orders above this amount get free delivery (e.g., ₹499).

### Serviceable Pincodes:
- Add or remove 6-digit postal codes where your delivery fleet operates (e.g., `560038`, `560001`).
- If a customer enters a pincode not in this list, the app will politely explain that delivery is not yet available in their area, preventing unfulfillable orders.

### Store Timings & Emergency Pause:
- Define daily delivery slots (e.g., `7:00 AM - 10:00 PM`).
- In case of heavy rain, stock inventory audit, or holiday, toggle **"Accepting Orders"** to **OFF** to temporarily pause new checkouts without disabling the website catalog.

---

## 👥 6. Customer Support Directory

- Navigate to the **Customers** tab to view your customer directory.
- Search by customer name or phone number.
- View total orders placed, lifetime spend, and address records to assist customers calling your store phone.

---

## 🆘 7. Quick Troubleshooting & FAQ

| Issue | Solution |
|---|---|
| **Customer says pincode is not serviceable** | Go to **Settings**, verify if their 6-digit pincode is in the serviceable list. Add it and click **Save Settings**. |
| **Product is out of stock in physical store** | Go to **Inventory**, find the product and set its stock to `0` or toggle **Active** to **OFF**. |
| **Delivery address is incomplete** | Open the order in **Orders**, find customer's phone number, and call them directly to confirm street or landmark. |
| **Customer cancelled order** | Advance status to **Cancelled**. The system will automatically restore the ordered item quantities back into available inventory! |

---

*For technical assistance, server upgrades, or payment gateway queries, contact your platform administrator.*
