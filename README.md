# AUTO;KENYA — TypeScript + Supabase foundation

This is the real application foundation, not the static catalogue demo. It uses React, Vite, TypeScript and Supabase.

## 1. Install and run

```bash
npm install
npm run dev
```

## 2. Connect Supabase

1. Create/open your Supabase project.
2. Open **SQL Editor**, paste all of `supabase/schema.sql`, and run it.
3. In Supabase **Project Settings → API**, copy the Project URL and publishable key (or legacy anon key). Never use the service-role/secret key in the browser.
4. In Vercel → Project → Settings → Environment Variables, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Add the same values to `.env.local` for local development.
5. Redeploy on Vercel.
6. Create your account through `/signup`, then promote your account to operator using the final SQL comment in `schema.sql` (replace the email).

## Current live foundation
- Supabase email/password authentication and buyer profile creation.
- Marketplace reads active product listings, categories and approved dealer names from Supabase.
- Dealer applications can be submitted by signed-in users.
- Role-gated buyer/dealer/operator navigation and protected workspace routes.
- RLS policies protect profiles, dealer records, applications, listings and order records.
- Responsive marketplace, product details, cart and workspace layouts.

## Build sequence still to implement
1. Dealer approval workflow in operator workspace; approved dealer provisioning.
2. Dealer product create/edit/archive, image uploads to Supabase Storage and stock management.
3. Buyer checkout, dealer-split orders, order status, receipt generation and email delivery.
4. Membership billing, advertising, analytics and notifications.

The cart is currently a browser-side selection only. No live order or payment is submitted yet. Customers will pay sellers directly as agreed; payment confirmation and receipts are part of the next workflow.
