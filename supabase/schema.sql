-- =====================================================================
-- HARVESTA · Supabase schema, security rules and business logic
-- Run this whole file once in Supabase > SQL Editor > New query.
-- Then run supabase/seed.sql to load the fictional demo data.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  phone text unique,
  role text not null default 'household' check (role in ('household', 'farmer', 'admin')),
  location text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.farmers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles (id) on delete cascade,
  farm_name text not null,
  location text not null default '',
  bio text not null default '',
  verification_status text not null default 'pending' check (verification_status in ('pending', 'verified', 'rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.harvests (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.farmers (id) on delete cascade,
  crop_name text not null check (length(trim(crop_name)) > 1),
  category text not null check (category in ('grains', 'tubers', 'legumes', 'vegetables', 'fruits')),
  unit text not null,
  unit_size text not null default '',
  quantity_total integer not null check (quantity_total > 0),
  quantity_reserved integer not null default 0 check (quantity_reserved >= 0),
  price_per_unit numeric(12, 2) not null check (price_per_unit > 0),
  harvest_date date not null,
  image_url text not null default '',
  description text not null default '',
  status text not null default 'pending_review' check (status in ('pending_review', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  constraint harvest_not_oversold check (quantity_reserved <= quantity_total)
);

create sequence if not exists public.order_code_seq start 2100;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('HV-' || nextval('public.order_code_seq')),
  household_id uuid not null references public.profiles (id) on delete cascade,
  household_name text not null default '',
  household_location text not null default '',
  farmer_id uuid not null references public.farmers (id) on delete cascade,
  total_amount numeric(12, 2) not null check (total_amount >= 0),
  status text not null default 'reserved'
    check (status in ('reserved', 'confirmed', 'harvesting', 'packed', 'delivered', 'declined', 'cancelled')),
  fulfilment text not null check (fulfilment in ('collection', 'delivery')),
  fulfilment_detail text not null,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  harvest_id uuid not null references public.harvests (id),
  quantity integer not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price > 0)
);

create table if not exists public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  status text not null,
  created_at timestamptz not null default now()
);

-- Demo only: records that NO money was collected. No real payments.
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete cascade,
  amount numeric(12, 2) not null,
  status text not null default 'not_collected_demo' check (status in ('not_collected_demo', 'test_mode_paid', 'refunded_demo')),
  provider_reference text,
  created_at timestamptz not null default now()
);

-- Food Budget Planner (a planning tracker, NOT a wallet: no money is held).
create table if not exists public.baskets (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  target_amount numeric(12, 2) not null check (target_amount >= 0),
  funded_amount numeric(12, 2) not null default 0 check (funded_amount >= 0),
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now()
);

create table if not exists public.basket_items (
  id uuid primary key default gen_random_uuid(),
  basket_id uuid not null references public.baskets (id) on delete cascade,
  harvest_id uuid references public.harvests (id) on delete set null,
  name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0)
);

create table if not exists public.basket_contributions (
  id uuid primary key default gen_random_uuid(),
  basket_id uuid not null references public.baskets (id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists harvests_farmer_idx on public.harvests (farmer_id);
create index if not exists harvests_status_idx on public.harvests (status, harvest_date);
create index if not exists orders_household_idx on public.orders (household_id, created_at desc);
create index if not exists orders_farmer_idx on public.orders (farmer_id, created_at desc);
create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists order_events_order_idx on public.order_events (order_id);

-- ---------------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.my_farmer_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.farmers where profile_id = auth.uid();
$$;

-- New sign-ups get a profile (and a farm if they chose Farmer).
-- Nobody can make themselves admin from the app.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_role text := coalesce(new.raw_user_meta_data ->> 'role', 'household');
begin
  if v_role not in ('household', 'farmer') then v_role := 'household'; end if;
  insert into public.profiles (id, full_name, phone, role, location)
  values (new.id,
          coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), 'Harvesta user'),
          nullif(new.raw_user_meta_data ->> 'phone', ''),
          v_role,
          coalesce(new.raw_user_meta_data ->> 'location', ''));
  if v_role = 'farmer' then
    insert into public.farmers (profile_id, farm_name, location)
    values (new.id,
            coalesce(nullif(new.raw_user_meta_data ->> 'farm_name', ''), (new.raw_user_meta_data ->> 'full_name') || ' Farm'),
            coalesce(new.raw_user_meta_data ->> 'location', ''));
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Farmers may edit their own listings, but only admins (or the reservation
-- functions below) may change approval status or reserved quantity.
create or replace function public.guard_harvest_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('harvesta.internal', true), '') = 'on' or public.is_admin() then
    return new;
  end if;
  new.farmer_id := old.farmer_id;
  new.quantity_reserved := old.quantity_reserved;
  new.status := case when old.status = 'rejected' then 'pending_review' else old.status end;
  if new.quantity_total < old.quantity_reserved then
    raise exception 'Households have already reserved %. Total quantity cannot go below that.', old.quantity_reserved;
  end if;
  return new;
end $$;

drop trigger if exists harvests_guard on public.harvests;
create trigger harvests_guard before update on public.harvests
  for each row execute function public.guard_harvest_update();

-- Keep funded_amount equal to the sum of recorded contributions.
create or replace function public.apply_contribution() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.baskets set funded_amount = funded_amount + new.amount where id = new.basket_id;
  return new;
end $$;

drop trigger if exists basket_contribution_added on public.basket_contributions;
create trigger basket_contribution_added after insert on public.basket_contributions
  for each row execute function public.apply_contribution();

-- ---------------------------------------------------------------------
-- Business functions (called from the app with supabase.rpc)
-- ---------------------------------------------------------------------

-- Reserve produce. Locks the listing row so two households can never
-- reserve the same remaining stock at the same time.
create or replace function public.create_reservation(
  p_harvest_id uuid, p_quantity integer, p_fulfilment text, p_detail text, p_note text default ''
) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  v_profile public.profiles;
  v_harvest public.harvests;
  v_order public.orders;
  v_left integer;
begin
  select * into v_profile from public.profiles where id = auth.uid();
  if v_profile.id is null or v_profile.role <> 'household' then
    raise exception 'Only household accounts can reserve produce.';
  end if;
  if p_quantity is null or p_quantity < 1 then raise exception 'Choose a quantity of at least 1.'; end if;
  if p_fulfilment not in ('collection', 'delivery') or coalesce(trim(p_detail), '') = '' then
    raise exception 'Choose a collection hub or delivery address.';
  end if;

  select * into v_harvest from public.harvests where id = p_harvest_id for update;
  if v_harvest.id is null or v_harvest.status <> 'approved' then
    raise exception 'This harvest is no longer available.';
  end if;
  v_left := v_harvest.quantity_total - v_harvest.quantity_reserved;
  if p_quantity > v_left then
    if v_left = 0 then raise exception 'This harvest is fully reserved.'; end if;
    raise exception 'Only % left. Lower your quantity and try again.', v_left;
  end if;

  perform set_config('harvesta.internal', 'on', true);
  update public.harvests set quantity_reserved = quantity_reserved + p_quantity where id = v_harvest.id;

  insert into public.orders (household_id, household_name, household_location, farmer_id, total_amount, fulfilment, fulfilment_detail, note)
  values (v_profile.id, v_profile.full_name, v_profile.location, v_harvest.farmer_id,
          p_quantity * v_harvest.price_per_unit, p_fulfilment, trim(p_detail), coalesce(trim(p_note), ''))
  returning * into v_order;

  insert into public.order_items (order_id, harvest_id, quantity, unit_price)
  values (v_order.id, v_harvest.id, p_quantity, v_harvest.price_per_unit);
  insert into public.order_events (order_id, status) values (v_order.id, 'reserved');
  insert into public.payments (order_id, amount) values (v_order.id, v_order.total_amount);
  perform set_config('harvesta.internal', 'off', true);
  return v_order;
end $$;

-- Internal: change status, record history, release stock if no longer active.
create or replace function public._apply_order_status(p_order public.orders, p_status text) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  v_item public.order_items;
  v_order public.orders;
begin
  if p_order.status in ('reserved', 'confirmed', 'harvesting', 'packed') and p_status in ('declined', 'cancelled') then
    select * into v_item from public.order_items where order_id = p_order.id limit 1;
    perform set_config('harvesta.internal', 'on', true);
    update public.harvests set quantity_reserved = greatest(0, quantity_reserved - v_item.quantity) where id = v_item.harvest_id;
    perform set_config('harvesta.internal', 'off', true);
  end if;
  update public.orders set status = p_status, updated_at = now() where id = p_order.id returning * into v_order;
  insert into public.order_events (order_id, status) values (p_order.id, p_status);
  return v_order;
end $$;
revoke execute on function public._apply_order_status(public.orders, text) from public, anon, authenticated;

create or replace function public.update_order_status(p_order_id uuid, p_status text) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders;
  v_allowed text[];
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if v_order.id is null or v_order.farmer_id is distinct from public.my_farmer_id() then
    raise exception 'Order not found.';
  end if;
  v_allowed := case v_order.status
    when 'reserved' then array['confirmed', 'declined']
    when 'confirmed' then array['harvesting']
    when 'harvesting' then array['packed']
    when 'packed' then array['delivered']
    else array[]::text[] end;
  if not (p_status = any (v_allowed)) then
    raise exception 'That status change is not allowed for this order.';
  end if;
  return public._apply_order_status(v_order, p_status);
end $$;

create or replace function public.cancel_order(p_order_id uuid) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where id = p_order_id and household_id = auth.uid() for update;
  if v_order.id is null then raise exception 'Order not found.'; end if;
  if v_order.status <> 'reserved' then
    raise exception 'Only reservations the farmer has not confirmed yet can be cancelled.';
  end if;
  return public._apply_order_status(v_order, 'cancelled');
end $$;

create or replace function public.update_my_profile(p_full_name text, p_location text) returns public.profiles
language plpgsql security definer set search_path = public as $$
declare v public.profiles;
begin
  update public.profiles set full_name = trim(p_full_name), location = trim(p_location)
  where id = auth.uid() returning * into v;
  return v;
end $$;

create or replace function public.update_my_farm(p_farm_name text, p_location text, p_bio text) returns public.farmers
language plpgsql security definer set search_path = public as $$
declare v public.farmers;
begin
  update public.farmers set farm_name = trim(p_farm_name), location = trim(p_location), bio = coalesce(trim(p_bio), '')
  where profile_id = auth.uid() returning * into v;
  if v.id is null then raise exception 'No farm profile found for this account.'; end if;
  return v;
end $$;

create or replace function public.set_farmer_verification(p_farmer_id uuid, p_status text) returns public.farmers
language plpgsql security definer set search_path = public as $$
declare v public.farmers;
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  update public.farmers set verification_status = p_status where id = p_farmer_id returning * into v;
  return v;
end $$;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.farmers enable row level security;
alter table public.harvests enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;
alter table public.payments enable row level security;
alter table public.baskets enable row level security;
alter table public.basket_items enable row level security;
alter table public.basket_contributions enable row level security;

-- profiles: you see yourself; admins see everyone. Edits go through update_my_profile().
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

-- farmers: farm name, location and verification are public (shown on listings).
drop policy if exists farmers_select on public.farmers;
create policy farmers_select on public.farmers for select to anon, authenticated using (true);

-- harvests: anyone sees approved listings; farmers see and manage their own; admins see all.
drop policy if exists harvests_select on public.harvests;
create policy harvests_select on public.harvests for select to anon, authenticated
  using (status = 'approved' or farmer_id = public.my_farmer_id() or public.is_admin());

drop policy if exists harvests_insert on public.harvests;
create policy harvests_insert on public.harvests for insert to authenticated
  with check (farmer_id = public.my_farmer_id() and status = 'pending_review' and quantity_reserved = 0);

drop policy if exists harvests_update on public.harvests;
create policy harvests_update on public.harvests for update to authenticated
  using (farmer_id = public.my_farmer_id() or public.is_admin())
  with check (farmer_id = public.my_farmer_id() or public.is_admin());

-- orders: households see their own, farmers see orders for their listings, admins see all.
-- No direct insert/update: only the functions above can create or change orders.
drop policy if exists orders_select on public.orders;
create policy orders_select on public.orders for select to authenticated
  using (household_id = auth.uid() or farmer_id = public.my_farmer_id() or public.is_admin());

drop policy if exists order_items_select on public.order_items;
create policy order_items_select on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));

drop policy if exists order_events_select on public.order_events;
create policy order_events_select on public.order_events for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));

drop policy if exists payments_select on public.payments;
create policy payments_select on public.payments for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));

-- Food planner: each household manages only its own plan.
drop policy if exists baskets_own on public.baskets;
create policy baskets_own on public.baskets for all to authenticated
  using (household_id = auth.uid()) with check (household_id = auth.uid());

drop policy if exists basket_items_own on public.basket_items;
create policy basket_items_own on public.basket_items for all to authenticated
  using (exists (select 1 from public.baskets b where b.id = basket_id and b.household_id = auth.uid()))
  with check (exists (select 1 from public.baskets b where b.id = basket_id and b.household_id = auth.uid()));

drop policy if exists basket_contributions_own on public.basket_contributions;
create policy basket_contributions_own on public.basket_contributions for all to authenticated
  using (exists (select 1 from public.baskets b where b.id = basket_id and b.household_id = auth.uid()))
  with check (exists (select 1 from public.baskets b where b.id = basket_id and b.household_id = auth.uid()));

-- ---------------------------------------------------------------------
-- Storage bucket for produce photos (public read, farmers upload)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('harvest-images', 'harvest-images', true)
on conflict (id) do nothing;

drop policy if exists "harvest images read" on storage.objects;
create policy "harvest images read" on storage.objects for select to anon, authenticated
  using (bucket_id = 'harvest-images');

drop policy if exists "harvest images upload" on storage.objects;
create policy "harvest images upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'harvest-images' and public.my_role() = 'farmer' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------
-- Access grants (newer Supabase projects need these explicitly)
-- ---------------------------------------------------------------------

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
