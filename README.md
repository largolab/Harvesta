# Harvesta

**Your food. Planned before harvest.**

Harvesta is a marketplace that connects Nigerian households directly with farmers. Households reserve bulk foodstuff **before harvest**. Farmers see real demand early, then confirm reservations and update progress until delivery.

**Live demo:** https://harvesta-hackathon.vercel.app
**Built for:** Calabar Build Hackathon 2026 (sprint: Mon 14 Dec to Wed 16 Dec 2026)

> All farms, people, prices and orders in the app are **fictional demo data**. No real payments are taken: a reservation is not a payment.

<p>
  <img src="docs/screenshots/1-landing.jpg" width="190" alt="Landing page" />
  <img src="docs/screenshots/2-marketplace.jpg" width="190" alt="Marketplace" />
  <img src="docs/screenshots/3-reserve.jpg" width="190" alt="Produce details and reservation" />
  <img src="docs/screenshots/4-household-orders.jpg" width="190" alt="Household order tracking" />
  <img src="docs/screenshots/5-farmer-reservations.jpg" width="190" alt="Farmer reservations" />
  <img src="docs/screenshots/6-food-planner.jpg" width="190" alt="Food Budget Planner" />
</p>

---

## 1. Project overview

### The problem
- **Households** in Nigeria buy staples like rice, beans, yam, garri and tomatoes in bulk, but there's no simple way to plan those purchases ahead or buy directly from the farm. They buy at whatever the market price is on the day, usually through several middlemen.
- **Farmers** often don't know how much of their harvest already has buyers until the produce is ready, so they sell late, sell cheap or lose produce to spoilage.

### Our solution
Harvesta moves the sale **before harvest**:

1. **Discover**: households browse upcoming and freshly harvested produce, with the farm, location, price in ₦, quantity left and the harvest date.
2. **Reserve**: they choose a quantity, see the exact total, pick collection at a hub or home delivery, and reserve.
3. **Harvest**: the farmer confirms or declines, then moves the order through *Confirmed → Harvesting → Packed → Delivered*.
4. **Receive**: the household tracks every step, and the **Food Budget Planner** helps them plan their next bulk purchase against a budget.

What makes Harvesta different from an online foodstuff shop is **pre-harvest planning**: households plan ahead, and farmers see committed demand before harvest day.

### Who uses it

| Role | What they can do |
| --- | --- |
| Household | Browse, search and filter harvests · see farmer, location, harvest date and stock · reserve with automatic ₦ totals · cancel before confirmation · track order status · Food Budget Planner |
| Farmer | Dashboard with active listings, reserved quantity and expected sales · add and edit listings (with photos) · confirm or decline reservations · update order progress · farm profile |
| Admin | Platform overview and activity · verify farmers · approve or unpublish listings |

---

## 2. Setup instructions

You need **Node.js 20 or newer**.

```bash
git clone https://github.com/largolab/Harvesta.git
cd Harvesta
npm install
npm run dev
```

Open the link it prints (usually http://localhost:5173). With no further setup, the app runs in **local demo mode** and saves data in your browser.

### Demo accounts
Use **Switch demo account** (top bar) or the one-tap buttons on the sign-in page.

| Account | Role | Phone | Password |
| --- | --- | --- | --- |
| Adaeze Okonkwo | Household (State Housing, Calabar) | 0801 234 5678 | harvesta123 |
| Musa Okafor | Farmer, Musa Okafor Farms (Kaduna) | 0803 123 4567 | harvesta123 |
| Ruth Adeyemi | Farmer, Ruth Adeyemi Farm (Oyo) | 0805 222 3344 | harvesta123 |
| Harvesta Admin | Admin | 0800 000 0000 | harvesta123 |

### Connect Supabase (the live demo uses this)
1. Create a project at supabase.com.
2. **SQL Editor → New query**: run `supabase/schema.sql` (tables, security rules, functions and access grants), then run `supabase/seed.sql` (demo accounts and data).
3. **Authentication → Sign In / Providers → Email**: turn off **Confirm email**. Accounts sign in with phone + password, which the app maps to an internal address, so no email can arrive.
4. Copy `.env.example` to `.env` and fill it in:
   ```
   VITE_DATA_MODE=supabase
   VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
   ```
   Use the **publishable / anon** key only. Never the secret or `service_role` key.
5. Restart `npm run dev`.

To reset the live demo data, run `supabase/seed.sql` again. (`node scripts/generate-seed-sql.mjs` rebuilds it from `src/data/seed.js`.)

### Tests
```bash
npm test
```
This runs the business-rule tests in `tests/rules.test.mjs`: no overselling, totals = quantity × price, cancel and decline return stock, farmers can only act on their own orders, statuses can't skip steps, and new listings need admin approval.

### Deploy
The app is a static Vite site, deployed on Vercel. Set the three `VITE_…` variables in the Vercel project settings. `vercel.json` handles page refreshes on inner routes.

---

## 3. How it's built

**Stack:** React 18 + Vite · Tailwind CSS · React Router · React Hook Form + Zod · Lucide icons · Recharts · Supabase (PostgreSQL, Auth, Storage, Row Level Security) · Vercel.

```
src/
  pages/          public, household/, farmer/, admin/ screens
  components/     shared UI (ui.jsx), harvest and order pieces (domain.jsx), app shells
  data/           index.js picks the data engine
                  localAdapter.js  (browser storage, for offline demos)
                  supabaseAdapter.js (real database)
                  seed.js          (fictional demo data)
  lib/            ₦ formatting, dates, order statuses
supabase/
  schema.sql      tables, constraints, Row Level Security, server functions
  seed.sql        demo accounts and data (generated)
  grants.sql      access grants on their own, for projects set up before they were added to schema.sql
tests/            business-rule tests
```

**Design decisions**
- **One data layer, two engines.** Every screen calls the same functions (`api.createReservation`, `api.updateOrderStatus`, …). The local engine kept development moving before Supabase was set up, and switching to Supabase needed no page changes.
- **Rules live in the database, not just the buttons.** Reservations go through `create_reservation()`, which locks the listing row while it checks stock, so two households can't buy the same last bag. A check constraint (`quantity_reserved <= quantity_total`) is the final guard.
- **Row Level Security:**
  - households only see their own orders
  - farmers only see orders for their own listings
  - only admins can approve listings or verify farmers
  - the admin role can only be set in SQL, never from the app
  - farmers can't change a listing's approval status or reserved quantity
- **Honest money handling.** There's no wallet and no payment. Every order has a `payments` record marked `not_collected_demo`, and the UI always says "reserved, not paid". The Food Budget Planner is a tracker only; Harvesta never holds money.
- **Mobile first.** Every screen was designed for a phone first, then for desktop.

### Next steps
- Licensed payment provider (e.g. Paystack or Flutterwave) with clear terms for deposits, refunds and cancellations before any money moves.
- Farmer verification with ID and farm documents; produce quality inspection before dispatch.
- SMS/WhatsApp notifications when a farmer confirms or a harvest is ready.
- Collection hubs and delivery partners per city, starting with less perishable staples.

---

## 4. Sprint contributions

Everything in this repository was built during the hackathon sprint (14–16 December 2026). **No code existed before the sprint.**

| When | Work |
| --- | --- |
| 14–16 Dec | Problem research, product plan and architecture (Harvesta Hackathon Build Plan, in this repo) |
| 14–16 Dec | App design and mockups for 10 screens (HARVESTA App Mockups, in this repo) |
| 16 Dec | React app: landing page, sign up / sign in, marketplace with search and filters, produce details with quantity selector and ₦ totals, reservation flow and confirmation |
| 16 Dec | Household order tracking; farmer dashboard, reservations (confirm / decline / progress), listings (add / edit / photo) and farm profile |
| 16 Dec | Food Budget Planner and admin dashboard (overview, farmer verification, listing approvals) |
| 16 Dec | Supabase schema, Row Level Security, reservation functions, demo seed data; business-rule tests; Vercel deployment |

---

## 5. Team and AI disclosure

### Team
| Name | Role |
| --- | --- |
| Paschal Kisha | Product & build |
| Prince Betiang | User experience and interface design |
| _Third member: name to be added_ | _Role_ |

### AI tools used
| Tool | What we used it for |
| --- | --- |
| **Claude** (Anthropic) | Writing and testing the application code: React screens, data layer, Supabase schema and security rules, tests and this README. We directed the product, reviewed the results and tested the app ourselves. |
| **ChatGPT** (OpenAI) | Planning and architecture: the product scope, the 48-hour build plan and the database outline. |
| **Canva** | App design: the visual mockups the app was built from. |

Produce photos come from the team's design mockups. Screens without a photo use built-in illustrations.
