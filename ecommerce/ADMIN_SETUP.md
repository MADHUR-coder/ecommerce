# Aura admin panel

The admin panel uses the backend API for MongoDB products, inventory, customer orders, and sales totals. Its existing layout and theme are unchanged.

## Local development

1. Follow the backend and database setup in [the project guide](../DATABASE_GUIDE.md), including the root `.env`.
2. Run `npm install` once from the repository root.
3. Run `npm run dev` from the root and open the Vite URL.
4. Sign in at `/admin/login` with a database admin created by `npm run create:admin`, or with the existing legacy `ADMIN_EMAIL` / `ADMIN_PASSWORD` credentials.

The Vite development server proxies `/api` to the backend on port `5000` (or the configured `PORT`). The legacy admin session remains available during migration. The newer admin account uses the same HttpOnly cookie authentication as customer accounts; backend middleware authorizes all admin operations.

## Production setup

For Vercel, set `VITE_API_BASE_URL` to the Render API origin with `/api` appended, for example `https://your-api.onrender.com/api`. For Render, set the server-side secrets listed in the project guide and allow the deployed Vercel origin through `FRONTEND_URL`. Never put MongoDB credentials, JWT secrets, or admin passwords in frontend environment variables.

The admin dashboard reads products, orders, stock, and summary totals from the API. Payment status remains pending until a payment provider is integrated; the checkout form does not collect or transmit card details.
