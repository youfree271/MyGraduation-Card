-- MyGraduation Card database schema
-- Run this entire file in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  slug text not null unique,
  graduate_name text not null,
  university text,
  faculty text,
  ceremony_date date,
  message text,
  theme text not null default 'black-gold'
    check (theme in ('black-gold','white-gold','pastel','modern-blue','floral','classic')),
  photo_url text,
  qr_url text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.cards(id) on delete cascade,
  sender_name text not null check (char_length(sender_name) between 1 and 80),
  message text not null check (char_length(message) between 1 and 1000),
  intended_amount numeric(12,2) check (intended_amount is null or intended_amount >= 0),
  created_at timestamptz not null default now()
);

create index if not exists cards_owner_id_idx on public.cards(owner_id);
create index if not exists cards_slug_idx on public.cards(slug);
create index if not exists wishes_card_id_created_at_idx on public.wishes(card_id, created_at desc);

alter table public.cards enable row level security;
alter table public.wishes enable row level security;

-- Owners can fully manage only their own cards. Published cards are publicly readable.
drop policy if exists "Owners manage own cards" on public.cards;
create policy "Owners manage own cards" on public.cards
for all to authenticated
using (auth.uid() = owner_id)
with check (auth.uid() = owner_id);

drop policy if exists "Anyone can read published cards" on public.cards;
create policy "Anyone can read published cards" on public.cards
for select to anon, authenticated
using (is_published = true);

-- Anyone can submit a wish only to a currently published card.
drop policy if exists "Anyone can submit wishes to published cards" on public.wishes;
create policy "Anyone can submit wishes to published cards" on public.wishes
for insert to anon, authenticated
with check (
  exists (
    select 1 from public.cards c
    where c.id = card_id and c.is_published = true
  )
  and char_length(trim(sender_name)) between 1 and 80
  and char_length(trim(message)) between 1 and 1000
  and (intended_amount is null or intended_amount >= 0)
);

-- Public can read wishes displayed on published cards.
drop policy if exists "Anyone can read wishes for published cards" on public.wishes;
create policy "Anyone can read wishes for published cards" on public.wishes
for select to anon, authenticated
using (
  exists (select 1 from public.cards c where c.id = card_id and c.is_published = true)
);

-- Owners can read and delete wishes belonging to their own cards.
drop policy if exists "Owners manage wishes on own cards" on public.wishes;
create policy "Owners manage wishes on own cards" on public.wishes
for all to authenticated
using (
  exists (select 1 from public.cards c where c.id = card_id and c.owner_id = auth.uid())
)
with check (
  exists (select 1 from public.cards c where c.id = card_id and c.owner_id = auth.uid())
);

-- Storage bucket for graduate photos and PromptPay QR images.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('graduation-assets', 'graduation-assets', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "Public can view graduation assets" on storage.objects;
create policy "Public can view graduation assets" on storage.objects
for select to anon, authenticated
using (bucket_id = 'graduation-assets');

drop policy if exists "Members upload to own folder" on storage.objects;
create policy "Members upload to own folder" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'graduation-assets'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Members update own assets" on storage.objects;
create policy "Members update own assets" on storage.objects
for update to authenticated
using (bucket_id = 'graduation-assets' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'graduation-assets' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Members delete own assets" on storage.objects;
create policy "Members delete own assets" on storage.objects
for delete to authenticated
using (bucket_id = 'graduation-assets' and (storage.foldername(name))[1] = auth.uid()::text);
