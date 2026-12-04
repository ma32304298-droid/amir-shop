-- Add newly requested game brands as inactive placeholders only.
-- Admin must review image, SKU availability, fulfillment and pricing before activation.
insert into public.games (name, image, active)
values
  ('Mobile Legends: Bang Bang', null, false),
  ('Roblox', null, false),
  ('Clash of Clans', null, false),
  ('Brawl Stars', null, false),
  ('Clash Royale', null, false)
on conflict (name) do nothing;
