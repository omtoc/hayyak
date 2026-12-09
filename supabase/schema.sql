-- Hayyak schema. Run once in the Supabase SQL editor.
-- The app's server routes use the service role key; the public anon key is never shipped,
-- so RLS is enabled with no policies (deny all to anon/auth clients).

create table if not exists public.listings (
  id text primary key,
  kind text not null check (kind in ('local', 'mainstream')),
  category text not null check (category in ('food', 'farms', 'experiences', 'camp', 'souvenirs')),
  name_en text not null,
  name_ar text not null,
  description_en text not null default '',
  description_ar text not null default '',
  area_en text not null default '',
  area_ar text not null default '',
  offers_en text[] not null default '{}',
  offers_ar text[] not null default '{}',
  price_note_en text,
  price_note_ar text,
  hours_en text,
  hours_ar text,
  delivers_to_camps boolean not null default false,
  delivery_areas_en text,
  delivery_areas_ar text,
  whatsapp text not null,
  instagram text,
  photo_url text,
  tags text[] not null default '{}',
  lat double precision,
  lng double precision,
  active boolean not null default true,
  sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.events (
  id bigint generated always as identity primary key,
  type text not null check (type in ('whatsapp_tap', 'listing_view', 'search', 'update_request_tap', 'visit')),
  listing_id text references public.listings(id) on delete set null,
  query text,
  session_id text not null,
  lang text,
  created_at timestamptz not null default now()
);

create index if not exists events_listing_type_idx on public.events (listing_id, type);
create index if not exists events_created_idx on public.events (created_at);

alter table public.listings enable row level security;
alter table public.events enable row level security;
