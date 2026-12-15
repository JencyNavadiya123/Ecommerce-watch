# Tiquor / WOW WATCHES — Backend (Node + Express + MongoDB)

A REST API that powers the existing React theme. The theme is **not changed** —
it simply loads its product catalogue (and, as we build them out, cart / orders /
auth) from this API instead of the bundled `src/data/products.js`.

## Stack
- Node.js + Express
- MongoDB + Mongoose
- JWT auth (HTTP-only cookie) + bcrypt password hashing
- Role-based access: `customer` vs `admin`
- Multer image upload (local `uploads/`, dev)
- helmet, CORS, rate-limiting, mongo-sanitize

## Run it

```bash
# 1. MongoDB must be running (local service already installed on this machine)
# 2. Install deps (once)
cd server
npm install

# 3. Configure
cp .env.example .env      # then edit secrets (JWT_SECRET, ADMIN_PASSWORD, ...)

# 4. Seed the database (imports the theme's 127 products + creates the admin)
npm run seed

# 5. Start the API
npm run dev               # http://localhost:5000/api   (auto-restart)
#   or: npm start
```

Keep the API terminal running. In a **second terminal**, start the frontend from the
project root (`Tiquor/`) with `npm run dev` → http://localhost:5173.
The theme reads `VITE_API_URL=http://localhost:5000/api` from the root `.env`.
If the browser reports that it cannot reach the API, check that MongoDB is running
and that the backend terminal reports `API running on http://localhost:5000/api`.
The storefront still renders bundled products while the API is down, but API-backed
features such as sign-in and contact-message submission require the backend.

### First admin login
```
email:    admin@wowwatches.local   (ADMIN_EMAIL in .env)
password: Admin@12345               (ADMIN_PASSWORD in .env — CHANGE THIS)
```
Public registration can only ever create a `customer`. Admins are made only by
`npm run seed:admin` or by an existing admin.

## API

### Auth — `/api/auth`
| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/register` | public | register customer |
| POST | `/login` | public | login (sets cookie) |
| POST | `/logout` | public | clear cookie |
| GET  | `/me` | auth | current user |
| POST | `/forgot-password` | public | issue reset token (dev: returned in body) |
| POST | `/reset-password` | public | set new password from token |

### Products — `/api/products`
| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/` | public | list; `?brand= &gender= &search= &min= &max= &featured= &newArrival= &sort= &page= &limit= &slug=` |
| GET | `/slug/:slug` | public | one product by slug |
| GET | `/:id` | public | one product by id |
| POST | `/` | admin | create |
| PUT | `/:id` | admin | update |
| DELETE | `/:id` | admin | delete |

> Without `page`/`limit`, `GET /` returns a **bare array** shaped exactly like the
> theme's product objects (`image` is a bare filename), so `src/data/products.js`
> decorates it unchanged.

### Categories — `/api/categories`  (GET public, write admin)
### Cart — `/api/cart`  (all auth)  — `GET /`, `POST /`, `PUT /:itemId`, `DELETE /:itemId`, `POST /wishlist/:productId`
### Orders — `/api/orders`  (all auth)  — `POST /`, `GET /my-orders`, `GET /:id`, `PUT /:id/cancel`
### Coupons — `/api/coupons`  — `POST /validate` (auth), CRUD (admin)
### Reviews — `/api/reviews`  — `GET /product/:id` (public), `POST /` (auth), moderation (admin)
### Contact — `/api/contact`
| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/` | public | submit a customer message (rate-limited) |
### Admin — `/api/admin`  (all admin)
`GET /dashboard`, `GET /customers`, `GET /customers/:id`, `PUT /customers/:id/status`,
`GET /products`, `GET /orders`, `PUT /orders/:id`, `GET /messages`, `PUT /messages/:id/status`,
`POST /upload` (multipart `images`)

## Notes
- **Prices & totals are always computed on the server** from live products; client
  prices are never trusted.
- **Stock** is decremented with atomic conditional updates (works on standalone
  MongoDB, no transactions needed) and rolled back if the order fails; cancelling
  an order restores stock.
- Uploaded images are served from `/uploads/...`. For production, swap Multer for
  Cloudinary and store the returned URL.
