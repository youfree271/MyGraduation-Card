-- MyGraduation Card: gift selection for existing guestbook entries
-- Run once in Supabase SQL Editor. Existing wishes become bouquet gifts by default.
alter table public.wishes
  add column if not exists gift_type text not null default 'bouquet';

alter table public.wishes
  drop constraint if exists wishes_gift_type_check;

alter table public.wishes
  add constraint wishes_gift_type_check
  check (gift_type in ('bouquet', 'garland', 'teddy', 'gift-box', 'other'));
