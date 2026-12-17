# Aura backend setup and database guide

## Requirements and setup

The backend uses Node.js, Express, MongoDB Atlas, Mongoose, `bcryptjs` for bcrypt password hashing, and `jsonwebtoken` for JWTs.

1. Install the project dependencies from the repository root with `npm install`.
2. Copy `.env.example` to `.env` in the repository root.
3. Set `MONGO_URI` to your MongoDB Atlas connection string and set `JWT_SECRET` to a random secret of at least 32 characters. Generate one with `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`. Keep `.env` private; Git ignores it.
4. Start the API and frontend together with `npm run dev`. The Vite server proxies `/api` requests to the backend. The backend waits for MongoDB and refuses to listen if the database URI or JWT secret is missing or invalid.

`PORT` defaults to `5000`. `FRONTEND_URL` defaults to `http://localhost:5173`; comma-separated additional origins can be listed in `FRONTEND_URLS`. `ADMIN_EMAIL` and `ADMIN_PASSWORD` are optional credentials for the existing legacy admin sign-in and are not used to create database users.

The React app reads `VITE_API_BASE_URL`. For local development, copy `ecommerce/.env.example` to `ecommerce/.env.local` and keep `/api` to use the Vite proxy. On Vercel, set this variable to your Render URL ending in `/api`. The browser communicates with the API using an HttpOnly authentication cookie; JavaScript does not store or read JWTs.

## Start the first admin account

Public registration always assigns the `customer` role. To create the first database admin, use the bootstrap script. It refuses to create another admin and stores a bcrypt hash, not the password. Provide the bootstrap credentials temporarily through environment variables rather than writing them into frontend code or committing them:

```powershell
$adminEmail = Read-Host "Admin email"
$securePassword = Read-Host "Admin password" -AsSecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
    $env:BOOTSTRAP_ADMIN_EMAIL = $adminEmail
    $env:BOOTSTRAP_ADMIN_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    npm run create:admin
} finally {
    Remove-Item Env:BOOTSTRAP_ADMIN_EMAIL,Env:BOOTSTRAP_ADMIN_PASSWORD -ErrorAction SilentlyContinue
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
}
```

The existing `/api/admin/login` session flow remains available using `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Admin-only API endpoints accept either a JWT cookie for a database admin or a valid legacy admin session cookie while the existing login is being migrated.

## API endpoints

All request and response bodies use JSON. Protected JWT routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Server liveness |
| GET | `/api/ready` | Public | Database readiness |
| POST | `/api/auth/register` | Public | Create a customer account |
| POST | `/api/auth/login` | Public | Verify a password and set an HttpOnly JWT cookie |
| GET | `/api/auth/me` | Customer or admin cookie | Return the signed-in account |
| POST | `/api/auth/logout` | Public | Clear the authentication cookie |
| GET | `/api/products` | Public | Search/list products; supports `search`, `category`, `minPrice`, `maxPrice`, `sort`, `page`, and `limit` |
| GET | `/api/products/:id` | Public | Read one product |
| POST | `/api/products` | Admin | Create a product |
| PUT | `/api/products/:id` | Admin | Replace a product's editable fields |
| DELETE | `/api/products/:id` | Admin | Delete a product |
| POST | `/api/orders` | Customer cookie | Create an order using product IDs and quantities |
| GET | `/api/orders/my-orders` | Customer cookie | List only the signed-in customer's orders |
| GET | `/api/orders` | Admin | List all orders |
| GET | `/api/orders/summary` | Admin | Return order and sales totals |
| GET | `/api/orders/:id` | Owner or admin | Read one order |
| PUT | `/api/orders/:id/status` | Admin | Update fulfilment status |
| POST | `/api/admin/login` | Public | Existing legacy admin session login |
| GET / DELETE | `/api/admin/session` | Public / legacy session | Check or clear the existing admin session |

Customer auth endpoints set and clear a secure, HttpOnly cookie. In production the cookie uses `SameSite=None; Secure` for separate Vercel and Render origins, and CORS is restricted to the configured frontend origins. Browser privacy settings can block third-party cookies on unrelated domains; for production, using a custom frontend and API domain under the same site is preferable.

Order creation accepts `items: [{ productId, quantity }]`, `shippingMethod`, and a structured `shippingAddress`. The backend reads product prices and stock from MongoDB, calculates the total, and reduces stock inside a MongoDB transaction. It ignores client-supplied prices and totals. Atlas supports the transactions this operation requires. The frontend shows the selected payment method as a demo only; no payment details are collected and payment status remains pending.

## MongoDB and Mongoose terms

- A **collection** is a group of related MongoDB records, similar to a table in a relational database. Mongoose uses collections for the `User`, `Product`, and `Order` models.
- A **document** is one record in a collection, stored in MongoDB's BSON format.
- A **Mongoose schema** describes a document's fields, types, required values, validation rules, and defaults.
- A **Mongoose model** is the JavaScript interface built from a schema. Code uses models to validate, create, query, and update documents.

## Model relationships

- `User` documents represent customers and admins. Email is unique. Passwords are stored as bcrypt hashes.
- `Product` documents store catalog information and stock.
- An `Order` references its customer with `user` and references products in each order item. Each item stores `quantity` and `priceAtPurchase`, preserving the price at order time.

These references are MongoDB ObjectIds. Order status and payment status are separate; order status does not confirm a payment.

## Optional sample product seed

With MongoDB configured, run `npm run seed:products` from the repository root. The script imports the existing storefront catalog and upserts records by unique product name. It does not clear collections or modify the frontend catalog.

## Frontend data flow

- Redux Toolkit holds the shared cart and wishlist state. They remain guest-persistent in the existing `aura_cart` and `aura_wishlist` localStorage keys; they are not duplicated on the server.
- RTK Query fetches products, authentication state, orders, and admin summaries, and invalidates cached API data after writes.
- Login and registration set an HttpOnly cookie. Protected account and checkout pages check `/api/auth/me`; admin API routes separately enforce admin authorization on the server.
- Checkout sends only product IDs, quantities, shipping method, and address. The backend calculates prices and stock, creates the order, then the frontend clears the cart.

## Deployment

### MongoDB Atlas

1. Create a MongoDB Atlas project and cluster, then create a database user with a strong password.
2. Add the Render service's outbound IP addresses to the Atlas network access list. Use a broad `0.0.0.0/0` rule only temporarily if required, and remove it when a narrower rule is available.
3. Copy the Atlas connection URI into Render's `MONGO_URI` environment variable. URL-encode special characters in the database username/password.

### Render backend

1. Create a Web Service from this repository, using the repository root as the root directory.
2. Set the build command to `npm install` and the start command to `npm run start:backend`.
3. Set `NODE_ENV=production`, `MONGO_URI`, a random `JWT_SECRET` of at least 32 characters, `FRONTEND_URL` to the production Vercel origin, and optionally `FRONTEND_URLS` to include additional approved Vercel preview/custom origins. Render supplies `PORT`.
4. Deploy and verify `https://<your-render-service>/api/health` and `/api/ready`. Health is liveness; readiness requires a connected database.
5. To create the first database admin, run `npm run create:admin` in a one-off shell with `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` set securely. The script stores a bcrypt hash.

### Vercel frontend

1. Import the repository into Vercel and keep the repository root as the project root.
2. Use `npm run build` as the build command and `ecommerce/dist` as the output directory. `vercel.json` configures the SPA history fallback.
3. Set the Vercel environment variable `VITE_API_BASE_URL=https://<your-render-service>/api`, then redeploy.
4. Add the exact Vercel production origin to Render's `FRONTEND_URL`. Add preview origins deliberately through `FRONTEND_URLS`; do not use a wildcard with credentialed CORS.

## Verification

Run `npm test` and `npm run build` from the repository root. Tests that do not require a live database validate middleware and model behavior. To verify actual registration, login cookies, product CRUD, transactional stock changes, orders, seeding, and deployment, configure valid Atlas/Render/Vercel settings and test those flows against that environment. No live database or deployed environment is available from this repository workspace, so those live workflows are not claimed as tested.
