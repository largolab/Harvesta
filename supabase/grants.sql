-- HARVESTA · access grants for the app's public (anon) and signed-in (authenticated) roles.
-- Newer Supabase projects don't grant table access automatically. Row Level Security
-- (in schema.sql) still decides exactly which rows each user can see or change.
-- Safe to run more than once.

grant usage on schema public to anon, authenticated;

-- Visitors who aren't signed in can browse farms and approved listings.
grant select on public.farmers, public.harvests to anon;

-- Signed-in users: read access (RLS limits it to their own rows).
grant select on public.profiles, public.farmers, public.harvests, public.orders, public.order_items,
  public.order_events, public.payments, public.baskets, public.basket_items, public.basket_contributions
  to authenticated;

-- Farmers add and edit their own listings; admins approve them (RLS + trigger enforce who).
grant insert, update on public.harvests to authenticated;

-- Households manage their own food plan.
grant insert, update, delete on public.baskets, public.basket_items to authenticated;
grant insert on public.basket_contributions to authenticated;

-- Orders are only created and changed through these functions (never directly).
grant execute on function public.is_admin(), public.my_role(), public.my_farmer_id() to anon, authenticated;
grant execute on function
  public.create_reservation(uuid, integer, text, text, text),
  public.update_order_status(uuid, text),
  public.cancel_order(uuid),
  public.update_my_profile(text, text),
  public.update_my_farm(text, text, text),
  public.set_farmer_verification(uuid, text)
  to authenticated;
