-- Correct category semantics for the private owner-price staging catalog.
-- This migration only touches draft rows; it does not create/activate public offers.
-- UC/Robux/points/diamonds/coins are currency top-ups; game passes and memberships
-- are game subscriptions; app/platform premium memberships are app subscriptions.
update public.catalog_price_drafts
set category = 'game_topup'
where source_list_item between 21 and 26;

update public.catalog_price_drafts
set category = 'game_subscription'
where source_list_item between 17 and 20
   or source_list_item between 37 and 40
   or source_list_item between 46 and 48;

update public.catalog_price_drafts
set category = 'app_subscription'
where source_list_item between 65 and 69;

-- Keep all 88 source-list rows in draft state; supplier/region/platform/
-- fulfillment review fields remain pending and no public product is activated.
