# Harvesta

**Your food. Planned before harvest.**

Harvesta connects Nigerian households directly with farmers. Households browse upcoming harvests, reserve foodstuff in bulk and plan their food budget. Farmers list produce before harvest, see demand early, confirm reservations and update progress.

> Hackathon prototype. Every farm, person, price and order is **fictional demo data**. No real payments are taken: a reservation is not a payment.

## Run it locally

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open the link it prints (usually http://localhost:5173).

By default the app runs in **local demo mode**: all data is saved in your browser, so it works with no setup. Use **Switch demo account** (top bar) or the one-tap buttons on the sign-in page to move between roles.

| Demo account | Role | Phone | Password |
| --- | --- | --- | --- |
| Adaeze Okonkwo | Household | 0801 234 5678 | harvesta123 |
| Musa Okafor | Farmer (Musa Okafor Farms, Kaduna) | 0803 123 4567 | harvesta123 |
| Ruth Adeyemi | Farmer (Ruth Adeyemi Farm, Oyo) | 0805 222 3344 | harvesta123 |
| Harvesta Admin | Admin | 0800 000 0000 | harvesta123 |

To start the demo from fresh data: sign in as any household or farmer, open Profile/Farm and press **Reset demo data**.

## The 3-minute demo

1. **Landing page**: the problem, then **Shop harvests**.
2. **Marketplace**: filter by category or Upcoming / Ready now. Open **Fresh tomato crate** (Ruth Adeyemi Farm). Point out the farmer, location, price per basket, baskets left and the harvest date.
3. Sign in as **Adaeze** (household). Choose 3 baskets: the total updates to ₦67,500. Press **Reserve harvest**, and the confirmation says "reserved, not paid".
4. **Switch demo account → Ruth Adeyemi**. Her dashboard shows the new reservation. Open Reservations, **Confirm**, then **Start harvesting**.
5. **Switch back to Adaeze → Orders**. The tracker now shows Harvesting.
6. **Planner**: the Food Budget Planner shows the target, amount set aside and planned items. It is a tracker; Harvesta holds no money.
7. Optional: **Admin** approves a pending listing or farmer.

## Connect Supabase (real database)

1. Create a project at supabase.com.
2. **SQL Editor → New query**: paste and run `supabase/schema.sql` (it includes the access grants), then run `supabase/seed.sql` (demo accounts and data). If you ran an older schema.sql and see "permission denied for table …", run `supabase/grants.sql`.
3. **Authentication → Sign In / Providers → Email**: turn **off** "Confirm email". (Accounts sign in with phone + password, which the app maps to an internal email address, so no confirmation email can arrive.)
4. Copy `.env.example` to `.env` and fill in values from **Project Settings → API**:
   ```
   VITE_DATA_MODE=supabase
   VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```
   Use the **anon public** key only. Never put the `service_role` key in this app.
5. Restart `npm run dev`.

`seed.sql` is generated from the same data as local mode (`node scripts/generate-seed-sql.mjs` rebuilds it). Harvest dates are relative to the day you run it.

## Deploy to Vercel

Push the folder to GitHub, import it in Vercel (framework preset: Vite), and add the three `VITE_…` environment variables. `vercel.json` already handles page refreshes on inner routes.

## How it's built

- React + Vite, Tailwind CSS, React Router, React Hook Form + Zod, Lucide icons, Recharts.
- `src/data/index.js` picks the data engine. `localAdapter.js` (browser storage) and `supabaseAdapter.js` expose the **same functions**, so pages never change when you switch.
- Business rules are enforced in the data layer, not just by buttons:
  - A reservation can't exceed the remaining quantity. In Supabase, `create_reservation()` locks the listing row and a check constraint blocks overselling.
  - Declined and cancelled reservations give their quantity back and don't count as active.
  - Order status only moves forward: Reserved → Confirmed → Harvesting → Packed → Delivered (or Declined/Cancelled).
  - Row Level Security: households see only their own orders; farmers only orders for their own listings; admin access needs the admin role (which can only be set in SQL). Farmers can't approve their own listings or change reserved quantities.
- No real payments. Every order gets a `payments` row with status `not_collected_demo`.

```
src/
  components/   shared UI (ui.jsx), harvest/order pieces (domain.jsx), app shells
  context/      sign-in state
  data/         seed data + local and Supabase engines
  lib/          ₦ formatting, dates, constants
  pages/        public, household/, farmer/, admin/
supabase/       schema.sql (tables, rules, functions), seed.sql (demo data)
```
