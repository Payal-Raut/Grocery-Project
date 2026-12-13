# Grocify — Full-Stack Grocery E-Commerce Platform

Grocify is a modern MERN-stack grocery e-commerce platform delivering fresh produce, dairy, bakery, and pantry essentials with secure authentication, Razorpay payments, transactional emails, AI shopping support, and complete order lifecycle management.

---

## 1. Project Overview
Grocify provides a dual-experience storefront and Admin/Seller Operations Hub:
- **Customers** can browse categorized groceries, filter/sort/paginate products, save favorites to a wishlist, manage delivery addresses, pay via Razorpay or Cash on Delivery (COD), track orders live, cancel eligible orders, request returns/refunds or replacements with photo evidence, submit verified reviews, raise support tickets, and chat with the Grocify AI Assistant.
- **Admins / Sellers** can monitor store analytics, manage product catalog (create with Cloudinary multi-image uploads, edit, delete, adjust stock), fulfill orders, review cancellations/returns/replacements, manage customer accounts, and respond to support tickets.

---

## 2. Features
- **Authentication & Account Security**: JWT httpOnly cookie auth, bcrypt password hashing, email verification, forgot/reset password flow, rate limiting, NoSQL sanitization, and strict user-scoped authorization.
- **Catalog & Smart Recommendations**: Search, category aisles, price filters, sorting, pagination, out-of-stock visibility, Best Sellers, Frequently Bought Together, Personalized picks, and Recently Viewed items.
- **Cart & Wishlist**: Persistent cart synced between `localStorage` and MongoDB upon login, plus database-backed Wishlist.
- **Razorpay & COD Checkout**: Backend Razorpay order generation, HMAC-SHA256 signature verification, duplicate transaction prevention, and safe COD checkout.
- **Order Lifecycle Management**:
  - Live timeline (`Order Placed -> Processing -> Shipped -> Delivered`).
  - Self-service cancellation (eligible stages only) with automatic inventory restoration and Razorpay auto-refund.
  - 7-day Return & Refund and Replacement workflows with Cloudinary photo evidence uploads and admin review controls.
- **Transactional Emails (Nodemailer)**: Branded HTML templates for registration verification, welcome, password reset, order confirmation, payment confirmation, status updates, cancellations, returns, refunds, and replacements.
- **Customer Support & AI Chatbot**: Dedicated `/support` ticket tracker, Admin Support Desk, and floating Grocify AI Assistant backed by Gemini API with offline policy/catalog fallback.

---

## 3. Technology Stack
- **Frontend**: React 19, Vite 6, React Router DOM 7, Tailwind CSS 3, Framer Motion, React Hot Toast.
- **Backend**: Node.js (ESM), Express 5, Mongoose 8, JWT, bcryptjs, Multer, Nodemailer.
- **Database**: MongoDB.
- **Integrations**: Razorpay (Payments & Refunds), Cloudinary (Product & Evidence Images), SMTP/Nodemailer (Emails), Google Gemini API (AI Assistant).

---

## 4. System Architecture
```text
React 19 SPA (Vite + Tailwind + Framer Motion)
   │  HTTPS / JSON + httpOnly Cookies
   ▼
Express 5 REST API (/api)
   ├── Security Middleware (Headers, Rate Limiter, NoSQL Sanitizer)
   ├── Auth & Role Guards (authUser, optionalAuthUser, authSeller)
   ├── Controllers (user, seller, product, order, address, payment, review, ticket, ai)
   └── Services (email.service, refund.service, cloudinary)
   │
   ▼
MongoDB (Users, Products, Orders, Addresses, Reviews, Tickets)
```

---

## 5. Folder Structure
```text
Grocery Project/
├── backend/
│   ├── configs/          # db.js, cloudinary.js
│   ├── controllers/      # user, seller, product, order, address, payment, review, ticket, ai
│   ├── middlewares/      # auth, authSeller, security, upload (multer)
│   ├── migrations/       # index creation & seed scripts
│   ├── models/           # user, product, order, address, review, ticket
│   ├── routes/           # centralized Express routers
│   ├── services/         # email.service.js, refund.service.js
│   ├── templates/        # HTML email templates
│   ├── tests/            # Node native test runner suites
│   ├── app.js
│   └── server.js
├── docs/
│   └── ARCHITECTURE_AND_WORKFLOWS.md
├── frontend/
│   ├── public/           # favicon.svg, manifest.json
│   └── src/
│       ├── api/          # client, auth, product, order, address, support
│       ├── components/   # Navbar, Footer, ProductCard, Chatbot, Modals, seller/
│       ├── context/      # AppContext.jsx
│       └── pages/        # Home, AllProducts, ProductDetails, Cart, MyOrders, Support, seller/
└── README.md
```

---

## 6. Prerequisites & Installation
- **Node.js** v20+ and **npm**
- **MongoDB** (Local MongoDB 7+ or MongoDB Atlas)

### Backend Setup
```bash
cd backend
npm install
cp .env.example .env   # Fill in your MongoDB URI and service credentials
npm run migrate        # Optional: create indexes & seed sample catalog
npm run dev            # Runs Express server on http://localhost:5000
```

### Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env   # Configure VITE_BACKEND_URL
npm run dev            # Runs Vite dev server on http://localhost:5173
```

---

## 7. Environment Variables
See [`backend/.env.example`](backend/.env.example) and [`frontend/.env.example`](frontend/.env.example) for the complete list of variables. Never commit `.env` files or real secrets.

### Third-Party Setup Notes
- **MongoDB**: Set `MONGODB_URI` to your local instance or Atlas connection string.
- **Razorpay**: Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `backend/.env` and `VITE_RAZORPAY_KEY_ID` in `frontend/.env`. Without live keys, checkout and refunds operate in local sandbox mode.
- **Email (Nodemailer)**: Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM`. Without SMTP credentials, emails log cleanly in preview mode.
- **AI Chatbot**: Add `GEMINI_API_KEY` in `backend/.env`. Without a key, the assistant uses the built-in rule-based catalog and policy fallback.

---

## 8. API & Database Overview
Full endpoint tables, schema specifications, Razorpay signature verification, and order/return/refund/replacement state diagrams are documented in [`docs/ARCHITECTURE_AND_WORKFLOWS.md`](docs/ARCHITECTURE_AND_WORKFLOWS.md).

---

## 9. Testing
```bash
# Backend unit & API route tests
cd backend
npm test

# Frontend client & calculation tests + production build check
cd frontend
npm test
npm run build
```

---

## 10. Future Enhancements & Contributions
- Real-time delivery rider tracking via WebSockets.
- Coupon & promo code management engine in Admin Hub.
- Scheduled recurring grocery subscriptions.

Contributions are welcome via feature branches and pull requests with passing backend/frontend tests and lint checks.