# Grocify — Technical Architecture & Workflow Documentation

## 1. API Reference

### Auth & Account (`/api/user`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| POST | `/api/user/register` | Public | Register customer, issue JWT cookie, send verification & welcome emails |
| POST | `/api/user/login` | Public | Authenticate user (`isActive` checked) |
| POST | `/api/user/verify-email` | Public | Verify email token |
| POST | `/api/user/forgot-password` | Public | Generate 30-min reset token & send email |
| POST | `/api/user/reset-password` | Public | Reset password with valid token |
| GET | `/api/user/is-auth` | Cookie | Validate active session |
| GET | `/api/user/logout` | User | Clear JWT cookie |
| PUT | `/api/user/profile` | User | Update name and phone |
| POST | `/api/user/cart/sync` | User | Sync basket items to MongoDB |
| GET / POST | `/api/user/wishlist` & `/toggle` | User | Get or toggle wishlist items |

### Products & Reviews (`/api/product`, `/api/review`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| GET | `/api/product/list` | Public | List products with optional `category` and `search` |
| GET | `/api/product/trending` | Optional | Best sellers + personalized category recommendations |
| GET | `/api/product/recommendations/:id` | Public | Related items & Frequently Bought Together |
| GET | `/api/product/:id` | Public | Product details |
| POST | `/api/product/add` | Seller | Create product + upload up to 4 images to Cloudinary |
| PUT | `/api/product/update/:id` | Seller | Update product details, stock, or images |
| PATCH | `/api/product/stock/:id` | Seller | Toggle `inStock` status |
| DELETE | `/api/product/:id` | Seller | Delete product |
| GET / POST | `/api/review/product/:id`, `/add` | Public / User | List reviews; submit/update verified-purchase review |

### Orders, Payments & After-Sales (`/api/order`, `/api/payment`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| POST | `/api/payment/create-order` | Public | Create Razorpay order (or sandbox order) |
| POST | `/api/payment/verify` | Public | Verify HMAC-SHA256 Razorpay signature |
| POST | `/api/order/create` | Optional | Place COD/Online order, prevent duplicate `transactionId`, decrement stock |
| GET | `/api/order/user` | User | Strictly scoped customer order history |
| POST | `/api/order/cancel/:id` | User | Cancel `Order Placed` / `Processing` order, restore stock, auto-refund prepaid |
| POST | `/api/order/return/:id` | User | Request return within 7 days of delivery (+ evidence images) |
| POST | `/api/order/replace/:id` | User | Request replacement within 7 days of delivery (+ evidence images) |
| GET | `/api/order/seller/list` | Seller | List all orders |
| PATCH | `/api/order/status/:id` | Seller | Update fulfillment stage & email customer |
| PATCH | `/api/order/seller/return-review/:id` | Seller | Approve/reject return & process Razorpay/COD refund |
| PATCH | `/api/order/seller/replace-review/:id` | Seller | Approve/reject replacement & dispatch child order |

### Support, AI & Admin (`/api/ticket`, `/api/ai`, `/api/seller`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| POST | `/api/ticket/create` | Optional | Create support ticket & email confirmation |
| GET | `/api/ticket/my-tickets` | Optional | Authenticated user tickets or guest lookup (`ticketId` + `email`) |
| GET / PATCH | `/api/ticket/seller/list`, `/reply/:id` | Seller | Admin support desk & email replies |
| POST | `/api/ai/chat` | Optional | Grocify AI assistant scoped to authenticated user's own orders |
| GET | `/api/seller/analytics` | Seller | Revenue, order metrics, low-stock alerts |
| GET / PATCH | `/api/seller/customers`, `/:id/orders`, `/:id/status` | Seller | Customer list, history, and account suspension/activation |

---

## 2. Razorpay Payment Workflow
1. Customer chooses **Razorpay Online** in Cart and clicks **Place Order**.
2. Frontend calls `POST /api/payment/create-order` -> backend generates Razorpay Order (`amount * 100` paise) using `RAZORPAY_KEY_SECRET` (never exposed to client).
3. Customer completes checkout in Razorpay modal; Razorpay returns `razorpay_order_id`, `razorpay_payment_id`, and `razorpay_signature`.
4. Frontend calls `POST /api/payment/verify`; backend validates `HMAC-SHA256(order_id + "|" + payment_id, secret)`.
5. Frontend calls `POST /api/order/create` with `transactionId`; backend checks for duplicate `transactionId`, persists order with `paymentStatus: "Paid"`, decrements stock, clears cart, and sends Order & Payment confirmation emails.

---

## 3. Order, Cancellation, Return, Refund & Replacement Lifecycle
- **Standard Flow**: `Order Placed` -> `Processing` -> `Shipped` -> `Delivered` (`deliveredAt` recorded).
- **Cancellation**: Allowed only in `Order Placed` or `Processing`. Restores product `stock` (`+qty`), sets `status: "Cancelled"`, records `cancellationReason`, and calls `processOrderRefund` for prepaid orders.
- **Return & Refund**: Allowed within 7 days of `Delivered` if no active return exists. Admin reviews evidence; on approval, `processOrderRefund` calls Razorpay Refund API (or requires verified COD transfer reference) before marking `paymentStatus: "Refunded"` and `refundDetails.status: "Processed"`.
- **Replacement**: Allowed within 7 days of `Delivered` on non-replacement orders. On admin approval, creates a `₹0` child order (`isReplacement: true`, `parentOrderId`) and adjusts inventory.