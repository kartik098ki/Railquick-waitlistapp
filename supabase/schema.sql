-- ============================================================================
-- RailQuick Complete Supabase SQL Schema (Auth, Live Config, Products, Orders)
-- Run this entire script inside your Supabase SQL Editor.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. User Profiles (synced with Google OAuth)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  phone text,
  last_pnr text,
  last_train_no text,
  last_train_name text,
  last_coach text,
  last_seat text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists phone text;
alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Trigger to auto-create profile when a user signs up via Google OAuth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture')
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
    updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Live App Config (change RailKit API key directly from Supabase Table Editor!)
create table if not exists public.app_config (
  key text primary key,
  value text not null,
  description text,
  updated_at timestamptz not null default now()
);

alter table public.app_config enable row level security;

-- Public keys are readable; keep railkit_api_key readable only by service role / backend
drop policy if exists "Public config readable" on public.app_config;
create policy "Public config readable"
  on public.app_config for select
  using (key <> 'railkit_api_key');

-- RPC so signed-in Android APK users read live-updated railkit_api_key safely without exposing table directly
create or replace function public.get_railkit_key()
returns text
language sql
security definer set search_path = public
as $$
  select value from public.app_config where key = 'railkit_api_key' limit 1;
$$;
grant execute on function public.get_railkit_key() to authenticated, anon;

insert into public.app_config (key, value, description) values
  ('railkit_api_key', 'irctc_d1cd77b2ba6f9a1c644e9558888f8674f6aa2dfec8b07078', 'RailKit Enterprise API Key (editable live in Supabase)'),
  ('instagram_url', 'https://www.instagram.com/railquick/', 'Official RailQuick Instagram URL'),
  ('support_email', 'support@railquick.in', 'RailQuick customer support email'),
  ('support_phone', '+91 8882779769', 'RailQuick customer support helpline')
on conflict (key) do nothing;

-- 3. Station Store Open/Close Status (toggle ANVT ON/OFF live from Supabase!)
create table if not exists public.store_settings (
  station_code text primary key,
  station_name text not null,
  is_open boolean not null default true,
  closed_message text not null default 'Store was closed — Temporarily paused due to high order demand',
  open_hours text not null default '06:00 AM - 11:30 PM',
  min_free_delivery integer not null default 199,
  delivery_fee integer not null default 19,
  updated_at timestamptz not null default now()
);

alter table public.store_settings enable row level security;

drop policy if exists "Anyone can read store settings" on public.store_settings;
create policy "Anyone can read store settings"
  on public.store_settings for select
  using (true);

insert into public.store_settings (station_code, station_name, is_open, closed_message, open_hours, min_free_delivery, delivery_fee) values
  ('ANVT', 'Anand Vihar Terminal', true, 'The store was closed', '06:00 AM - 11:30 PM', 199, 19)
on conflict (station_code) do nothing;

-- 4. Product Categories (Essentials + RailQuick Cafe)
create table if not exists public.categories (
  id text primary key,
  name text not null,
  icon_name text not null,
  mode text not null default 'essentials' check (mode in ('essentials', 'cafe')),
  sort_order integer not null default 0,
  is_active boolean not null default true
);

alter table public.categories add column if not exists mode text not null default 'essentials';

alter table public.categories enable row level security;

drop policy if exists "Anyone can read categories" on public.categories;
create policy "Anyone can read categories"
  on public.categories for select
  using (true);

insert into public.categories (id, name, icon_name, mode, sort_order) values
  ('water-drinks', 'Water & Drinks', 'Droplets', 'essentials', 1),
  ('snacks', 'Snacks', 'Cookie', 'essentials', 2),
  ('medicines', 'Medicines', 'Pill', 'essentials', 3),
  ('electronics', 'Electronics', 'Headphones', 'essentials', 4),
  ('hygiene-baby', 'Baby & Hygiene', 'Sparkles', 'essentials', 5),
  ('cafe-hot-bites', 'Hot & Crispy', 'Flame', 'cafe', 6),
  ('cafe-chai-coffee', 'Chai & Coffee', 'Coffee', 'cafe', 7),
  ('cafe-sandwiches', 'Sandwiches & Puffs', 'Sandwich', 'cafe', 8),
  ('cafe-desserts', 'Sweet Treats', 'CakeSlice', 'cafe', 9)
on conflict (id) do update set
  name = excluded.name,
  icon_name = excluded.icon_name,
  mode = excluded.mode,
  sort_order = excluded.sort_order;

-- 5. Products Catalog (Essentials + RailQuick Cafe)
create table if not exists public.products (
  id text primary key,
  category_id text not null references public.categories(id) on delete cascade,
  mode text not null default 'essentials' check (mode in ('essentials', 'cafe')),
  is_veg boolean not null default true,
  name text not null,
  brand text not null,
  unit text not null,
  price integer not null,
  mrp integer not null,
  discount_label text,
  rating numeric(2,1) not null default 4.8,
  rating_count integer not null default 1200,
  delivery_eta text not null default 'At ANVT halt',
  image_url text not null,
  description text,
  in_stock boolean not null default true,
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.products add column if not exists mode text not null default 'essentials';
alter table public.products add column if not exists is_veg boolean not null default true;

alter table public.products enable row level security;

drop policy if exists "Anyone can read products" on public.products;
create policy "Anyone can read products"
  on public.products for select
  using (true);

insert into public.products (id, category_id, name, brand, unit, price, mrp, discount_label, rating, rating_count, image_url, description, is_featured, sort_order) values
  ('bisleri-1l', 'water-drinks', 'Bisleri Packaged Mineral Water', 'Bisleri', '1 L', 18, 20, 'Travel Essential', 4.9, 18420, '/products/bisleri-1l.png', 'Sealed hygienic mineral water bottle chilled for your train journey.', true, 1),
  ('red-bull', 'water-drinks', 'Red Bull Energy Drink', 'Red Bull', '250 ml', 115, 125, null, 4.8, 5420, '/products/red-bull.png', 'Chilled energy drink can to stay alert on overnight routes.', true, 2),
  ('coca-cola-can', 'water-drinks', 'Diet Coke Sparkling Soft Drink Can', 'Coca-Cola', '300 ml', 38, 40, null, 4.8, 9130, '/products/coca-cola-can.png', 'Ice-cold sparkling soft drink can delivered straight to your coach.', true, 3),
  ('paper-boat-aamras', 'water-drinks', 'Paper Boat Aamras Mango Drink', 'Paper Boat', '250 ml', 30, 35, null, 4.7, 3280, '/products/paper-boat-aamras.png', 'Rich Alphonso mango drink in a travel-friendly spout pouch.', false, 4),
  ('lays-magic-masala', 'snacks', 'Lay''s India''s Magic Masala Chips', 'Lay''s', '48 g', 18, 20, 'Popular', 4.9, 14210, '/products/lays-magic-masala.png', 'Crispy spiced potato chips - India''s favourite train snack.', true, 5),
  ('kurkure-masala-munch', 'snacks', 'Kurkure Masala Munch', 'Kurkure', '75 g', 18, 20, 'Popular', 4.8, 11840, '/products/kurkure-masala-munch.png', 'Crunchy masala corn puffs sealed fresh for rail travel.', true, 6),
  ('haldiram-aloo-bhujia', 'snacks', 'Haldiram''s Aloo Bhujia', 'Haldiram''s', '150 g', 42, 50, 'Price Drop', 4.8, 6730, '/products/haldiram-aloo-bhujia.png', 'Classic crispy potato & gram flour namkeen.', false, 7),
  ('maggi-cuppa', 'snacks', 'Maggi Cuppa Masala Noodles', 'Maggi', '70 g', 45, 50, null, 4.7, 4890, '/products/maggi-cuppa.png', 'Instant masala cup noodles with foldable fork inside.', true, 8),
  ('dairy-milk', 'snacks', 'Cadbury Dairy Milk Chocolate Bar', 'Cadbury', '50 g', 42, 50, 'Price Drop', 4.9, 8950, '/products/dairy-milk.png', 'Creamy milk chocolate bar.', false, 9),
  ('dolo-650', 'medicines', 'Dolo 650mg Tablets', 'Micro Labs', '15 tabs', 29, 34, 'Essential', 4.9, 13157, '/products/dolo-650.png', 'Paracetamol 650mg fever and headache relief strip.', true, 10),
  ('saridon', 'medicines', 'New Saridon Strip of 10 Tablets', 'Bayer', '10 tabs', 48, 55, null, 4.8, 4788, '/products/saridon.png', 'Fast headache & travel fatigue relief.', false, 11),
  ('strepsils-orange', 'medicines', 'Strepsils Orange Medicated Lozenges', 'Strepsils', '8 tabs', 26, 30, null, 4.8, 3353, '/products/strepsils-orange.png', 'Soothing throat lozenges for sore throat relief.', false, 12),
  ('disprin', 'medicines', 'Disprin Regular 325mg Tablets', 'Disprin', '10 tabs', 12, 14, null, 4.7, 3214, '/products/disprin.png', 'Fast-dissolving headache relief tablets.', false, 13),
  ('electral-ors', 'medicines', 'Electral ORS Hydration Powder', 'FDC', '21.8 g', 21, 24, null, 4.9, 6140, '/products/electral-ors.png', 'WHO-formula oral rehydration salts for dehydration & motion sickness.', true, 14),
  ('nasoclear', 'medicines', 'Nasoclear 0.65% Saline Nasal Spray', 'Nasoclear', '20 ml', 62, 72, 'Price Drop', 4.8, 1861, '/products/nasoclear.png', 'Gentle nasal mist spray for AC coach dryness & congestion.', false, 15),
  ('digene', 'medicines', 'Digene Antacid Mint Tablets', 'Abbott', '15 tabs', 25, 29, null, 4.8, 4120, '/products/digene.png', 'Quick relief from acidity, gas, and indigestion during travel.', false, 16),
  ('boat-usbc', 'electronics', 'boAt Type-C Fast Charging Cable', 'boAt', '1.5 m', 149, 299, '50% OFF', 4.7, 2940, '/products/boat-usbc.png', 'Braided durable USB-C cable compatible with train socket chargers.', true, 17),
  ('powerbank', 'electronics', '10000mAh Compact Fast Power Bank', 'Portronics', '1 unit', 699, 1299, 'Price Drop', 4.8, 1890, '/products/powerbank.png', 'Dual-port 22.5W fast charging backup battery pre-charged.', false, 18),
  ('earphones', 'electronics', 'boAt BassHeads 100 Wired Earphones', 'boAt', '1 unit', 279, 499, 'Price Drop', 4.6, 5120, '/products/earphones.png', 'In-ear wired earphones with mic for movies & calls on train.', false, 19),
  ('pampers-diapers', 'hygiene-baby', 'Pampers All Round Protection Pants (M)', 'Pampers', '11 pcs', 129, 159, 'Travel Pack', 4.9, 3420, '/products/pampers-diapers.png', 'Convenient 5-count baby diaper travel pack.', true, 20),
  ('dettol-sanitizer', 'hygiene-baby', 'Dettol Original Hand Sanitizer', 'Dettol', '50 ml', 24, 28, null, 4.8, 7210, '/products/dettol-sanitizer.png', 'Pocket instant hand sanitizer kills 99.9% germs.', true, 21),
  ('wet-wipes', 'hygiene-baby', 'Refreshing Germ-Shield Wet Wipes', 'Savlon', '10 wipes', 42, 50, null, 4.7, 2190, '/products/wet-wipes.png', 'Resealable travel wet wipes for hands and face.', false, 22),
  ('colgate-travel', 'hygiene-baby', 'Colgate Travel Dental Kit', 'Colgate', '1 kit', 59, 70, null, 4.8, 1950, '/products/colgate-travel.png', 'Foldable toothbrush + toothpaste combo for overnight trains.', false, 23),
  ('whisper-pads', 'hygiene-baby', 'Whisper Ultra Clean XL+ Pads', 'Whisper', '7 pads', 89, 105, null, 4.9, 4310, '/products/whisper-pads.png', 'Travel hygiene pack delivered discreetly to your berth.', false, 24),
  ('sprite-can', 'water-drinks', 'Sprite Refreshing Lemon-Lime Can', 'Sprite', '300 ml', 38, 40, null, 4.8, 6410, '/products/sprite-can.png', 'Crisp lemon-lime sparkling drink chilled for your journey.', true, 25),
  ('tropicana-orange', 'water-drinks', 'Tropicana Orange Delight Juice', 'Tropicana', '180 ml', 19, 20, 'Travel Pack', 4.7, 3890, '/products/tropicana-orange.png', 'Refreshing orange fruit beverage tetra pack with straw.', false, 26),
  ('amul-kool', 'water-drinks', 'Amul Kool Koko Chocolate Milk', 'Amul', '180 ml', 23, 25, 'Chilled', 4.9, 5120, '/products/amul-kool.png', 'Rich sterilized flavoured milk can ready to drink chilled.', true, 27),
  ('doritos', 'snacks', 'Doritos Sweet Chilli Tortilla Chips', 'Doritos', '44 g', 19, 20, 'Crunchy', 4.8, 4920, '/products/doritos.png', 'Bold sweet-chilli crunchy corn nachos pack.', false, 28),
  ('good-day', 'snacks', 'Britannia Good Day Cashew Cookies', 'Britannia', '75 g', 18, 20, 'Chai Partner', 4.8, 7450, '/products/good-day.png', 'Buttery baked cashew cookies ideal for morning chai on train.', false, 29),
  ('bourbon', 'snacks', 'Britannia Bourbon Chocolate Biscuits', 'Britannia', '150 g', 32, 40, 'Price Drop', 4.9, 6230, '/products/bourbon.png', 'Rich chocolate cream-filled biscuits dusted with sugar crystals.', false, 30),
  ('perk', 'snacks', 'Cadbury Perk Chocolate Wafer Bar', 'Cadbury', '40 g', 18, 20, null, 4.7, 4180, '/products/perk.png', 'Light crispy wafer coated in smooth milk chocolate.', false, 31),
  ('vicks-vaporub', 'medicines', 'Vicks VapoRub Cold & Congestion Balm', 'Vicks', '25 ml', 79, 95, 'AC Coach Must', 4.9, 8340, '/products/vicks-vaporub.png', 'Soothing menthol relief for AC coach cold, cough & blocked nose.', true, 32),
  ('band-aid', 'medicines', 'Band-Aid Tru-Stay Washproof Strips', 'Band-Aid', '10 strips', 28, 35, 'First Aid', 4.8, 3560, '/products/band-aid.png', 'Flexible breathable adhesive bandages for minor cuts & blisters.', false, 33),
  ('amul-lassi', 'water-drinks', 'Amul Masti Spiced Buttermilk', 'Amul', '200 ml', 15, 18, 'City Special', 4.9, 9120, '/products/amul-lassi.png', 'Chilled North-Indian jeera spiced chaas tetra pack.', true, 34),
  ('soan-papdi', 'snacks', 'Haldiram''s Classic Cardamom Soan Papdi', 'Haldiram''s', '250 g', 59, 75, 'City Special', 4.9, 11240, '/products/soan-papdi.png', 'Flaky cardamom-pistachio Indian sweet box — iconic Delhi gift pack.', true, 35),
  ('jaljeera', 'water-drinks', 'Paper Boat Classic Jaljeera', 'Paper Boat', '250 ml', 25, 30, 'City Special', 4.8, 4510, '/products/jaljeera.png', 'Tangy roasted-cumin & mint cooler for long train rides.', false, 36),
  ('thums-up-can', 'water-drinks', 'Thunder Cola Strong Fizz Can', 'Thunder', '300 ml', 38, 40, null, 4.8, 7420, '/products/thums-up-can.jpg', 'Bold chilled fizzy cola can delivered straight to your train berth.', true, 37),
  ('eno-fruit-salt', 'medicines', 'Fizz Relief Lemon Mint Fruit Salt', 'Fizz Relief', '6 x 5 g', 54, 60, 'Travel Must', 4.9, 5380, '/products/eno-fruit-salt.jpg', 'Fast effervescent acidity, gas and stomach discomfort relief sachets.', true, 38),
  ('odomos-spray', 'medicines', 'Safe Shield Herbal Repellent Mist', 'Safe Shield', '100 ml', 99, 119, 'Night Train', 4.8, 4210, '/products/odomos-spray.jpg', 'Citronella & aloe gentle mosquito protection mist for sleeper & AC coaches.', true, 39),
  ('neck-pillow', 'hygiene-baby', 'Ergonomic Memory-Foam Travel Neck Pillow', 'RailQuick Comfort', '1 unit', 349, 599, 'Price Drop', 4.9, 3650, '/products/neck-pillow.jpg', 'Soft brushed charcoal contoured U-neck pillow with snap-lock clasp for berth sleep.', true, 40)
on conflict (id) do update set
  name = excluded.name,
  price = excluded.price,
  mrp = excluded.mrp,
  discount_label = excluded.discount_label,
  description = excluded.description,
  image_url = excluded.image_url,
  updated_at = now();

insert into public.products (id, category_id, mode, is_veg, name, brand, unit, price, mrp, discount_label, rating, rating_count, delivery_eta, image_url, description, is_featured, sort_order) values
  ('cafe-samosa', 'cafe-hot-bites', 'cafe', true, 'Crispy Punjabi Samosa (2 pcs)', 'RailQuick Cafe', '2 pcs', 35, 45, 'Top Choice', 4.9, 4280, '10 mins • Hot', '/cafe/samosa.jpg', 'Golden flaky pastry stuffed with spiced potatoes, peas & mint chutney.', true, 25),
  ('cafe-masala-chai', 'cafe-chai-coffee', 'cafe', true, 'Adrak Elaichi Masala Chai Flask', 'RailQuick Cafe', '200 ml', 39, 49, 'Fresh Brew', 4.9, 6810, '8 mins • Hot', '/cafe/masala-chai.jpg', 'Slow-brewed Assam tea infused with crushed ginger & cardamom.', true, 26),
  ('cafe-cold-coffee', 'cafe-chai-coffee', 'cafe', true, 'Iced Vietnamese Cold Coffee', 'RailQuick Cafe', '250 ml', 79, 99, 'Swish Pick', 4.8, 3190, '10 mins • Chilled', '/cafe/cold-coffee.jpg', 'Bold espresso shaken over ice with velvety condensed cream.', true, 27),
  ('cafe-grilled-sandwich', 'cafe-sandwiches', 'cafe', true, 'Bombay Grilled Cheese Sandwich', 'RailQuick Cafe', '1 jumbo', 75, 95, 'Chef Special', 4.8, 2540, '10 mins • Hot', '/cafe/grilled-sandwich.jpg', 'Toasted sourdough layered with melted cheddar, corn & green chutney.', true, 28),
  ('cafe-fries', 'cafe-hot-bites', 'cafe', true, 'Peri-Peri Crispy Fries', 'RailQuick Cafe', '130 g', 69, 89, 'Crispy', 4.7, 1980, '9 mins • Hot', '/cafe/fries.jpg', 'Crunchy golden fries tossed in tangy peri-peri spice mix.', false, 29),
  ('cafe-paneer-puff', 'cafe-sandwiches', 'cafe', true, 'Butter Masala Paneer Puff', 'RailQuick Cafe', '1 pc', 49, 59, 'Oven Fresh', 4.8, 2150, '8 mins • Hot', '/cafe/puff-pastry.jpg', 'Flaky buttery puff pastry filled with smoky tandoori paneer.', false, 30),
  ('cafe-bun-maska', 'cafe-sandwiches', 'cafe', true, 'Warm Irani Bun Maska', 'RailQuick Cafe', '1 pc', 39, 49, 'Chai Pair', 4.9, 1840, '8 mins • Hot', '/cafe/bun-maska.jpg', 'Pillow-soft sweet milk bun generously slathered with whipped butter.', false, 31),
  ('cafe-garlic-bread', 'cafe-hot-bites', 'cafe', true, 'Cheesy Chilli Garlic Toast', 'RailQuick Cafe', '2 pcs', 65, 85, null, 4.7, 1420, '10 mins • Hot', '/cafe/garlic-bread.jpg', 'Herb-butter baguette slices baked with mozzarella & chilli flakes.', false, 32),
  ('cafe-brownie', 'cafe-desserts', 'cafe', true, 'Gooey Belgian Chocolate Brownie', 'RailQuick Cafe', '80 g', 75, 95, 'Sweet Bite', 4.9, 2790, '8 mins', '/cafe/brownie.jpg', 'Rich dark chocolate fudge brownie baked fresh with walnut crunch.', false, 33),
  ('cafe-choco-shake', 'cafe-chai-coffee', 'cafe', true, 'Thick Belgian Chocolate Shake', 'RailQuick Cafe', '250 ml', 85, 105, 'Chilled', 4.8, 1650, '9 mins • Chilled', '/cafe/choco-shake.jpg', 'Creamy cold-blended Belgian cocoa shake sealed in a spill-proof bottle.', false, 34),
  ('cafe-pakora', 'cafe-hot-bites', 'cafe', true, 'Crispy Kanda Onion Pakora Plate', 'RailQuick Cafe', '150 g', 49, 60, 'Hot & Crispy', 4.8, 1940, '9 mins • Hot', '/cafe/pakora.jpg', 'Crunchy spiced gram-flour onion fritters served with green chutney.', false, 35),
  ('cafe-aloo-paratha', 'cafe-sandwiches', 'cafe', true, 'Homestyle Stuffed Aloo Paratha + Butter', 'RailQuick Cafe', '2 pcs', 79, 99, 'Cloud Kitchen', 4.9, 3420, '10 mins • Hot', '/cafe/aloo-paratha.jpg', 'Whole-wheat flatbread stuffed with spiced potatoes, butter & pickle.', true, 36),
  ('cafe-idli-sambar', 'cafe-hot-bites', 'cafe', true, 'Steamed Mini Idli & Hot Sambar', 'RailQuick Cafe', '4 pcs', 59, 75, 'Light Meal', 4.8, 2310, '8 mins • Hot', '/cafe/idli-vada.jpg', 'Soft fluffy rice idlis served with aromatic sambar & coconut chutney.', false, 37),
  ('cafe-gulab-jamun', 'cafe-desserts', 'cafe', true, 'Warm Khoya Gulab Jamun (2 pcs)', 'RailQuick Cafe', '2 pcs', 45, 55, 'Warm Sweet', 4.9, 3110, '7 mins • Warm', '/cafe/gulab-jamun.jpg', 'Melt-in-mouth cardamom saffron syrup soaked khoya dumplings.', false, 38)
on conflict (id) do update set
  mode = excluded.mode,
  is_veg = excluded.is_veg,
  name = excluded.name,
  price = excluded.price,
  mrp = excluded.mrp,
  discount_label = excluded.discount_label,
  image_url = excluded.image_url,
  updated_at = now();

-- 6. PNR & Live Train Lookups
create table if not exists public.pnr_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  lookup_type text not null check (lookup_type in ('pnr', 'live_status')),
  pnr_number text,
  train_number text,
  train_name text,
  journey_date text,
  coach text,
  seat_number text,
  is_anvt_serviceable boolean not null default false,
  raw_summary jsonb,
  created_at timestamptz not null default now()
);

alter table public.pnr_checks enable row level security;

drop policy if exists "Users can insert own pnr checks" on public.pnr_checks;
create policy "Users can insert own pnr checks"
  on public.pnr_checks for insert
  with check (auth.uid() = user_id or user_id is null);

drop policy if exists "Users can view own pnr checks" on public.pnr_checks;
create policy "Users can view own pnr checks"
  on public.pnr_checks for select
  using (auth.uid() = user_id);

-- 7. Train Seat Orders (ANVT Halt Delivery)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text unique not null,
  user_id uuid references auth.users(id) on delete set null,
  user_email text,
  user_name text,
  pnr_number text,
  journey_date text,
  train_number text not null,
  train_name text not null,
  coach text not null,
  seat_number text not null,
  station_code text not null default 'ANVT',
  station_name text not null default 'Anand Vihar Terminal',
  items jsonb not null,
  item_total integer not null,
  delivery_fee integer not null default 0,
  grand_total integer not null,
  payment_method text not null default 'UPI / Cash on Seat',
  status text not null default 'confirmed',
  created_at timestamptz not null default now()
);

alter table public.orders add column if not exists journey_date text;

alter table public.orders enable row level security;

drop policy if exists "Users can view own orders" on public.orders;
create policy "Users can view own orders"
  on public.orders for select
  using (auth.uid() = user_id);

drop policy if exists "Users can create own orders" on public.orders;
create policy "Users can create own orders"
  on public.orders for insert
  with check (auth.uid() = user_id or user_id is null);

drop policy if exists "Users can update own orders" on public.orders;
create policy "Users can update own orders"
  on public.orders for update
  using (auth.uid() = user_id);

-- 8. Coming Soon Train / Station Requests
create table if not exists public.train_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  user_email text,
  train_number text,
  train_name text,
  station_code text,
  station_name text,
  pnr_number text,
  created_at timestamptz not null default now()
);

alter table public.train_requests enable row level security;

drop policy if exists "Users can submit train requests" on public.train_requests;
create policy "Users can submit train requests"
  on public.train_requests for insert
  with check (true);

drop policy if exists "Users can read own train requests" on public.train_requests;
create policy "Users can read own train requests"
  on public.train_requests for select
  using (auth.uid() = user_id);

-- 9. Contact RailQuick Messages
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  full_name text not null,
  email text not null,
  phone text,
  topic text not null,
  pnr_number text,
  message text not null,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

alter table public.contact_messages enable row level security;

drop policy if exists "Users can submit contact messages" on public.contact_messages;
create policy "Users can submit contact messages"
  on public.contact_messages for insert
  with check (true);

drop policy if exists "Users can read own contact messages" on public.contact_messages;
create policy "Users can read own contact messages"
  on public.contact_messages for select
  using (auth.uid() = user_id);

-- 10. Search Product Suggestions ("Suggest Us" when item not found)
create table if not exists public.product_suggestions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  user_email text,
  mode text not null default 'essentials' check (mode in ('essentials', 'cafe')),
  suggestion_text text not null,
  train_number text,
  created_at timestamptz not null default now()
);

alter table public.product_suggestions enable row level security;

drop policy if exists "Anyone can insert product suggestions" on public.product_suggestions;
create policy "Anyone can insert product suggestions"
  on public.product_suggestions for insert
  with check (true);

drop policy if exists "Users can read own suggestions" on public.product_suggestions;
create policy "Users can read own suggestions"
  on public.product_suggestions for select
  using (auth.uid() = user_id);

-- 11. Enable Realtime for live admin toggles in Supabase Table Editor
do $$
begin
  alter publication supabase_realtime add table public.store_settings;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.app_config;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.categories;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.products;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.orders;
exception when duplicate_object then null;
end $$;

-- 11B. Dynamic Product Management & Optional Runner Tip Upgrades
alter table public.products
  alter column id set default ('prod-' || substr(gen_random_uuid()::text, 1, 8));
alter table public.orders
  add column if not exists runner_tip integer not null default 0;

-- Example: Add a new product directly from Supabase SQL (auto-shows in catalog & search):
-- insert into public.products (category_id, mode, is_veg, name, brand, unit, price, mrp, delivery_eta, image_url, description, sort_order)
-- values ('electronics', 'essentials', true, '20W USB-C Fast Travel Adapter', 'Portronics', '1 unit', 399, 799, 'At ANVT halt', '/products/boat-usbc.png', 'Compact 20W PD wall adapter for train sockets.', 37);

-- ============================================================================
-- 12. LIVE SUPABASE CONTROL QUERIES (Run individually in Supabase SQL Editor)
--     All updates reflect automatically inside the live RailQuick app (~5s / Realtime)
-- ============================================================================

-- A) Update any product price, MRP, or photo URL live:
-- update public.products
--   set price = 25, mrp = 30, image_url = '/products/bisleri-1l.png'
--   where id = 'bisleri-1l';

-- B) Hide or restock an item instantly:
-- update public.products set in_stock = false where id = 'red-bull';

-- C) Close or Open the ANVT store live:
--    When is_open = false: shows clean frosted "Closed right now" status pill, allows browsing &
--    adding Essentials to cart, locks final Checkout & closes RailQuick Cafe!
-- update public.store_settings set is_open = false, closed_message = 'Temporarily paused due to peak station order demand — Reopens shortly!' where station_code = 'ANVT';
-- update public.store_settings set is_open = true where station_code = 'ANVT';

-- D) Change RailKit API Key live (zero server restart required):
-- update public.app_config set value = 'YOUR_NEW_RAILKIT_KEY' where key = 'railkit_api_key';

-- E) Update WhatsApp support phone / email / Instagram URL live:
-- update public.app_config set value = '+91 9999999999' where key = 'support_phone';

-- F) Mark an order Delivered live (auto-hides "Order is Preparing • Live" on Home):
-- update public.orders set status = 'delivered' where order_code = 'RQ-123456';
