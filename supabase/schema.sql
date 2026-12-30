-- AUTO;KENYA initial production schema. Run once in Supabase SQL Editor.
create extension if not exists pgcrypto;
create type public.app_role as enum ('buyer','dealer','operator');
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text,
 role public.app_role not null default 'buyer',
 created_at timestamptz not null default now()
);
create table public.categories (
 id uuid primary key default gen_random_uuid(), name text not null unique,
 description text, is_active boolean not null default true, sort_order int not null default 0,
 created_at timestamptz not null default now()
);
create table public.dealers (
 id uuid primary key references public.profiles(id) on delete cascade,
 shop_name text not null, town text not null, phone text not null,
 approval_status text not null default 'pending' check (approval_status in ('pending','approved','suspended','rejected')),
 membership_tier text not null default 'basic', membership_status text not null default 'pending',
 created_at timestamptz not null default now()
);
create table public.dealer_applications (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
 shop_name text not null, town text not null, phone text not null,
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 reviewed_by uuid references public.profiles(id), reviewed_at timestamptz,
 created_at timestamptz not null default now()
);
create table public.products (
 id uuid primary key default gen_random_uuid(), dealer_id uuid not null references public.dealers(id) on delete cascade,
 category_id uuid references public.categories(id), name text not null, part_number text,
 condition text not null default 'New', quality text, price numeric(12,2) not null check(price>=0),
 fits text, image_url text, quantity_available integer not null default 0 check(quantity_available>=0),
 is_active boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.orders (
 id uuid primary key default gen_random_uuid(), buyer_id uuid not null references public.profiles(id),
 dealer_id uuid not null references public.dealers(id), order_number text not null unique,
 status text not null default 'pending' check(status in ('pending','accepted','processing','ready','completed','cancelled')),
 subtotal numeric(12,2) not null default 0, currency text not null default 'KES',
 buyer_name text not null, buyer_phone text not null, delivery_note text,
 created_at timestamptz not null default now()
);
create table public.order_items (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade,
 product_id uuid references public.products(id), product_name text not null, quantity integer not null check(quantity>0),
 unit_price numeric(12,2) not null check(unit_price>=0)
);
create index products_active_idx on public.products(is_active,created_at desc);
create index products_dealer_idx on public.products(dealer_id);
create index orders_buyer_idx on public.orders(buyer_id,created_at desc);
create index orders_dealer_idx on public.orders(dealer_id,created_at desc);

-- Create buyer profile automatically. Users cannot self-assign privileged roles.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into public.profiles(id,full_name,role) values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''), 'buyer'); return new; end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

create or replace function public.current_app_role() returns public.app_role language sql stable security definer set search_path=public as $$ select role from public.profiles where id=auth.uid() $$;
create or replace function public.is_approved_dealer(uid uuid) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.dealers where id=uid and approval_status='approved') $$;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.dealers enable row level security;
alter table public.dealer_applications enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
create policy "profiles read own or operator" on public.profiles for select using(id=auth.uid() or public.current_app_role()='operator');
create policy "profiles update own name only" on public.profiles for update using(id=auth.uid()) with check(id=auth.uid() and role=(select p.role from public.profiles p where p.id=auth.uid()));
create policy "categories public read active" on public.categories for select using(is_active or public.current_app_role()='operator');
create policy "categories operator manage" on public.categories for all using(public.current_app_role()='operator') with check(public.current_app_role()='operator');
create policy "dealers public approved or own" on public.dealers for select using(approval_status='approved' or id=auth.uid() or public.current_app_role()='operator');
create policy "dealer operator manage" on public.dealers for all using(public.current_app_role()='operator') with check(public.current_app_role()='operator');
create policy "applications create own" on public.dealer_applications for insert with check(user_id=auth.uid());
create policy "applications own or operator read" on public.dealer_applications for select using(user_id=auth.uid() or public.current_app_role()='operator');
create policy "applications operator update" on public.dealer_applications for update using(public.current_app_role()='operator') with check(public.current_app_role()='operator');
create policy "products public active" on public.products for select using(is_active or dealer_id=auth.uid() or public.current_app_role()='operator');
create policy "dealer create own product" on public.products for insert with check(dealer_id=auth.uid() and public.is_approved_dealer(auth.uid()));
create policy "dealer update own product" on public.products for update using(dealer_id=auth.uid() and public.is_approved_dealer(auth.uid())) with check(dealer_id=auth.uid() and public.is_approved_dealer(auth.uid()));
create policy "dealer delete own product" on public.products for delete using(dealer_id=auth.uid() and public.is_approved_dealer(auth.uid()));
create policy "operator manage products" on public.products for all using(public.current_app_role()='operator') with check(public.current_app_role()='operator');
create policy "buyer own or dealer orders" on public.orders for select using(buyer_id=auth.uid() or dealer_id=auth.uid() or public.current_app_role()='operator');
create policy "buyer create own order" on public.orders for insert with check(buyer_id=auth.uid());
create policy "dealer update own order" on public.orders for update using(dealer_id=auth.uid() and public.is_approved_dealer(auth.uid())) with check(dealer_id=auth.uid() and public.is_approved_dealer(auth.uid()));
create policy "operator manage orders" on public.orders for all using(public.current_app_role()='operator') with check(public.current_app_role()='operator');
create policy "order items visible to order parties" on public.order_items for select using(exists(select 1 from public.orders o where o.id=order_id and (o.buyer_id=auth.uid() or o.dealer_id=auth.uid() or public.current_app_role()='operator')));
create policy "buyer add own order items" on public.order_items for insert with check(exists(select 1 from public.orders o where o.id=order_id and o.buyer_id=auth.uid()));
create policy "operator manage order items" on public.order_items for all using(public.current_app_role()='operator') with check(public.current_app_role()='operator');

insert into public.categories(name,sort_order) values ('Electrical',1),('Engine parts',2),('Suspension',3),('Braking',4),('Fuel system',5),('Cooling',6) on conflict(name) do nothing;
-- IMPORTANT: promote your own account to operator manually after signing up:
-- update public.profiles set role='operator' where id=(select id from auth.users where email='YOUR_EMAIL');
