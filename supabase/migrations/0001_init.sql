-- AutoLog — initial schema
-- Run with: supabase db push   (or paste into the SQL editor)
--
-- IDs are text (the app generates them), user_id references auth.users.
-- Every table has Row-Level Security enabled; users can only see their own rows.

-- ============ vehicles ============
create table if not exists public.vehicles (
  id                  text primary key,
  user_id             uuid not null references auth.users (id) on delete cascade,
  nickname            text not null default '',
  make                text not null default '',
  model               text not null default '',
  year                integer not null default 2024,
  trim                text not null default '',
  license_plate       text not null default '',
  vin                 text not null default '',
  color               text not null default '',
  fuel_type           text not null default 'petrol',
  engine_size         text not null default '',
  horsepower          numeric not null default 0,
  transmission        text not null default 'automatic',
  purchase_date       date,
  purchase_price      numeric not null default 0,
  mileage_at_purchase numeric not null default 0,
  current_mileage     numeric not null default 0,
  photo_url           text,
  notes               text not null default '',
  archived            boolean not null default false,
  archived_at         timestamptz,
  created_at          timestamptz not null default now()
);

-- ============ workshops ============
create table if not exists public.workshops (
  id          text primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  name        text not null default '',
  address     text not null default '',
  phone       text not null default '',
  email       text not null default '',
  created_at  timestamptz not null default now()
);

-- ============ service_records ============
create table if not exists public.service_records (
  id            text primary key,
  user_id       uuid not null references auth.users (id) on delete cascade,
  vehicle_id    text not null references public.vehicles (id) on delete cascade,
  date          date not null,
  mileage       numeric not null default 0,
  types         text[] not null default '{}',
  workshop      text not null default '',
  workshop_id   text,
  labor_cost    numeric not null default 0,
  parts_cost    numeric not null default 0,
  total         numeric not null default 0,
  notes         text not null default '',
  diy           boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ============ service_record_items (parts) ============
create table if not exists public.service_record_items (
  id              text primary key,
  user_id         uuid not null references auth.users (id) on delete cascade,
  service_record_id text not null references public.service_records (id) on delete cascade,
  name            text not null default '',
  brand           text not null default '',
  part_number     text not null default '',
  qty             numeric not null default 1,
  unit_price      numeric not null default 0,
  sort            integer not null default 0
);

-- ============ attachments ============
create table if not exists public.attachments (
  id              text primary key,
  user_id         uuid not null references auth.users (id) on delete cascade,
  service_record_id text not null references public.service_records (id) on delete cascade,
  name            text not null default '',
  type            text not null default '',
  size            integer not null default 0,
  file_path       text,
  created_at      timestamptz not null default now()
);

-- ============ reminders ============
create table if not exists public.reminders (
  id              text primary key,
  user_id         uuid not null references auth.users (id) on delete cascade,
  vehicle_id      text not null references public.vehicles (id) on delete cascade,
  title           text not null default '',
  service_type    text,
  interval_km     numeric,
  interval_months integer,
  last_date       date not null default current_date,
  last_mileage    numeric not null default 0,
  one_off         boolean not null default false,
  due_date        date,
  lead_time_days  integer not null default 30,
  lead_time_km    numeric not null default 1000,
  document_id     text,
  created_at      timestamptz not null default now()
);

-- ============ documents ============
create table if not exists public.documents (
  id           text primary key,
  user_id      uuid not null references auth.users (id) on delete cascade,
  vehicle_id   text not null references public.vehicles (id) on delete cascade,
  type         text not null default 'other',
  title        text not null default '',
  issue_date   date not null default current_date,
  expiry_date  date,
  file_name    text,
  file_size    integer,
  file_path    text,
  notes        text not null default '',
  created_at   timestamptz not null default now()
);

-- ============ fuel_logs ============
create table if not exists public.fuel_logs (
  id            text primary key,
  user_id       uuid not null references auth.users (id) on delete cascade,
  vehicle_id    text not null references public.vehicles (id) on delete cascade,
  date          date not null,
  mileage       numeric not null default 0,
  liters        numeric not null default 0,
  price_per_unit numeric not null default 0,
  total         numeric not null default 0,
  full_tank     boolean not null default true,
  station       text not null default '',
  notes         text not null default '',
  created_at    timestamptz not null default now()
);

-- ============ expenses ============
create table if not exists public.expenses (
  id          text primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  vehicle_id  text not null references public.vehicles (id) on delete cascade,
  date        date not null,
  type        text not null default 'other',
  amount      numeric not null default 0,
  note        text not null default '',
  created_at  timestamptz not null default now()
);

-- ============ odometer_readings ============
create table if not exists public.odometer_readings (
  id          text primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  vehicle_id  text not null references public.vehicles (id) on delete cascade,
  date        date not null,
  mileage     numeric not null default 0,
  note        text not null default '',
  created_at  timestamptz not null default now()
);

-- ============ share_links ============
create table if not exists public.share_links (
  id          text primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  vehicle_id  text not null references public.vehicles (id) on delete cascade,
  token       text not null unique,
  created_at  timestamptz not null default now(),
  revoked_at  timestamptz
);

-- ============ indexes ============
create index if not exists idx_vehicles_user        on public.vehicles (user_id);
create index if not exists idx_workshops_user       on public.workshops (user_id);
create index if not exists idx_service_records_user on public.service_records (user_id);
create index if not exists idx_service_records_vehicle on public.service_records (vehicle_id);
create index if not exists idx_service_items_record on public.service_record_items (service_record_id);
create index if not exists idx_attachments_record   on public.attachments (service_record_id);
create index if not exists idx_reminders_vehicle    on public.reminders (vehicle_id);
create index if not exists idx_documents_vehicle    on public.documents (vehicle_id);
create index if not exists idx_fuel_logs_vehicle    on public.fuel_logs (vehicle_id);
create index if not exists idx_expenses_vehicle     on public.expenses (vehicle_id);
create index if not exists idx_odometer_readings_vehicle on public.odometer_readings (vehicle_id);
create index if not exists idx_share_links_vehicle  on public.share_links (vehicle_id);
create index if not exists idx_share_links_token    on public.share_links (token);

-- ============ Row Level Security ============
alter table public.vehicles              enable row level security;
alter table public.workshops             enable row level security;
alter table public.service_records       enable row level security;
alter table public.service_record_items  enable row level security;
alter table public.attachments           enable row level security;
alter table public.reminders             enable row level security;
alter table public.documents             enable row level security;
alter table public.fuel_logs             enable row level security;
alter table public.expenses              enable row level security;
alter table public.odometer_readings     enable row level security;
alter table public.share_links           enable row level security;

-- One policy per operation per table: owner only
drop policy if exists "own vehicles" on public.vehicles;
create policy "own vehicles" on public.vehicles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own workshops" on public.workshops;
create policy "own workshops" on public.workshops
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own service_records" on public.service_records;
create policy "own service_records" on public.service_records
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own service_record_items" on public.service_record_items;
create policy "own service_record_items" on public.service_record_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own attachments" on public.attachments;
create policy "own attachments" on public.attachments
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own reminders" on public.reminders;
create policy "own reminders" on public.reminders
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own documents" on public.documents;
create policy "own documents" on public.documents
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own fuel_logs" on public.fuel_logs;
create policy "own fuel_logs" on public.fuel_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own expenses" on public.expenses;
create policy "own expenses" on public.expenses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own odometer_readings" on public.odometer_readings;
create policy "own odometer_readings" on public.odometer_readings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own share_links" on public.share_links;
create policy "own share_links" on public.share_links
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============ storage buckets ============
insert into storage.buckets (id, name, public)
values ('vehicle-photos', 'vehicle-photos', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('attachments', 'attachments', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('documents', 'documents', true)
on conflict (id) do nothing;

-- Storage policies: users can read/write only their own folder
-- (files are stored under {user_id}/...)
drop policy if exists "own photos" on storage.objects;
create policy "own photos" on storage.objects
  for all using (bucket_id = 'vehicle-photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'vehicle-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "own attachments" on storage.objects;
create policy "own attachments" on storage.objects
  for all using (bucket_id = 'attachments' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'attachments' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "own documents" on storage.objects;
create policy "own documents" on storage.objects
  for all using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);

-- ============ updated_at trigger ============
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_service_records_updated_at on public.service_records;
create trigger trg_service_records_updated_at
  before update on public.service_records
  for each row execute function public.set_updated_at();

-- ============ public share link RPC ============
-- Public visitors (no auth) can read a shared vehicle through this function.
-- The function is SECURITY DEFINER so it bypasses RLS, but it only ever
-- exposes data for a valid, non-revoked share token.
create or replace function public.get_shared_vehicle(p_token text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_link share_links%rowtype;
  v_vehicle vehicles%rowtype;
begin
  select * into v_link from share_links where token = p_token and revoked_at is null;
  if not found then return null; end if;

  select * into v_vehicle from vehicles where id = v_link.vehicle_id;
  if not found then return null; end if;

  return json_build_object(
    'vehicle', to_jsonb(v_vehicle),
    'records', (select coalesce(json_agg(to_jsonb(r)), '[]'::json) from service_records r where r.vehicle_id = v_vehicle.id order by r.date desc),
    'reminders', (select coalesce(json_agg(to_jsonb(r)), '[]'::json) from reminders r where r.vehicle_id = v_vehicle.id),
    'documents', (select coalesce(json_agg(to_jsonb(d)), '[]'::json) from documents d where d.vehicle_id = v_vehicle.id)
  );
end;
$$;

-- The function is callable by anyone (public), but only returns data for a
-- valid, un-revoked token.
revoke all on function public.get_shared_vehicle(text) from public;
grant execute on function public.get_shared_vehicle(text) to anon, authenticated;
