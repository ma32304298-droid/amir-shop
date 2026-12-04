-- Add newly requested game brands as inactive placeholders only.
-- Admin must review image, SKU availability, fulfillment and pricing before activation.
insert into public.games (name, image, active)
select seed.name, null, false
from (values
  ('Mobile Legends: Bang Bang'),
  ('Roblox'),
  ('Clash of Clans'),
  ('Brawl Stars'),
  ('Clash Royale')
) as seed(name)
where not exists (
  select 1 from public.games existing where lower(existing.name) = lower(seed.name)
);
