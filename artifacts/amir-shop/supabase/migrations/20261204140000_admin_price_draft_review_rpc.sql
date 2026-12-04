-- Secure admin review surface for private owner-price drafts.
-- Browser roles cannot read/write catalog_price_drafts directly; only authenticated
-- admins can use these narrowly scoped SECURITY DEFINER RPCs. Promotion creates
-- an inactive public catalog row and never activates or launches an offer.

alter table public.catalog_price_drafts
  add column if not exists source_url text,
  add column if not exists source_verified_at timestamptz,
  add column if not exists verified_region text,
  add column if not exists verified_platform text,
  add column if not exists supplier_name text,
  add column if not exists region_evidence_url text,
  add column if not exists platform_evidence_url text,
  add column if not exists supplier_evidence_url text,
  add column if not exists fulfillment_evidence_url text,
  add column if not exists fulfillment_method text,
  add column if not exists customer_input_type text not null default 'none',
  add column if not exists customer_input_label text,
  add column if not exists review_notes text;

create or replace function public.admin_list_catalog_price_drafts()
returns setof public.catalog_price_drafts
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if not private.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  return query
    select d.*
      from public.catalog_price_drafts d
     order by d.source_list_item asc;
end;
$function$;

create or replace function public.admin_review_catalog_price_draft(
  p_draft_id bigint,
  p_region_review text,
  p_platform_review text,
  p_supplier_review text,
  p_fulfillment_review text,
  p_source_url text,
  p_source_verified_at timestamptz,
  p_verified_region text,
  p_verified_platform text,
  p_supplier_name text,
  p_region_evidence_url text,
  p_platform_evidence_url text,
  p_supplier_evidence_url text,
  p_fulfillment_evidence_url text,
  p_fulfillment_method text,
  p_customer_input_type text,
  p_customer_input_label text,
  p_review_notes text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if not private.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  if p_region_review is null or p_region_review not in ('pending','verified','unavailable')
     or p_platform_review is null or p_platform_review not in ('pending','verified','unavailable')
     or p_supplier_review is null or p_supplier_review not in ('pending','verified','unavailable')
     or p_fulfillment_review is null or p_fulfillment_review not in ('pending','verified','unavailable') then
    raise exception 'Invalid review status';
  end if;

  if p_source_url is not null and p_source_url !~ '^https://[^[:space:]]+ then
    raise exception 'Source URL must use HTTPS';
  end if;

  if p_region_evidence_url is not null and p_region_evidence_url !~ '^https://'
     or p_platform_evidence_url is not null and p_platform_evidence_url !~ '^https://'
     or p_supplier_evidence_url is not null and p_supplier_evidence_url !~ '^https://'
     or p_fulfillment_evidence_url is not null and p_fulfillment_evidence_url !~ '^https://' then
    raise exception 'Review evidence URLs must use HTTPS';
  end if;

  if p_customer_input_type is null or p_customer_input_type not in ('none','player_id','email','username','phone','other')
     or p_fulfillment_method is null or p_fulfillment_method not in ('direct_topup','subscription','digital_code','manual') then
    raise exception 'Invalid fulfillment or customer input type';
  end if;

  update public.catalog_price_drafts
     set region_review = p_region_review,
         platform_review = p_platform_review,
         supplier_review = p_supplier_review,
         fulfillment_review = p_fulfillment_review,
         source_url = nullif(trim(p_source_url), ''),
         source_verified_at = p_source_verified_at,
         verified_region = nullif(trim(p_verified_region), ''),
         verified_platform = nullif(trim(p_verified_platform), ''),
         supplier_name = nullif(trim(p_supplier_name), ''),
         region_evidence_url = nullif(trim(p_region_evidence_url), ''),
         platform_evidence_url = nullif(trim(p_platform_evidence_url), ''),
         supplier_evidence_url = nullif(trim(p_supplier_evidence_url), ''),
         fulfillment_evidence_url = nullif(trim(p_fulfillment_evidence_url), ''),
         fulfillment_method = p_fulfillment_method,
         customer_input_type = p_customer_input_type,
         customer_input_label = nullif(trim(p_customer_input_label), ''),
         review_notes = nullif(trim(p_review_notes), ''),
         reviewed_at = now()
   where id = p_draft_id
     and public_product_id is null;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;
  return true;
end;
$function$;

create or replace function public.admin_promote_catalog_price_draft(
  p_draft_id bigint,
  p_slug text,
  p_image_url text default null,
  p_description text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_draft public.catalog_price_drafts%rowtype;
  v_product_id bigint;
begin
  if not private.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  select d.* into v_draft
    from public.catalog_price_drafts d
   where d.id = p_draft_id
     and d.public_product_id is null
   for update;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;

  if v_draft.region_review <> 'verified'
     or v_draft.platform_review <> 'verified'
     or v_draft.supplier_review <> 'verified'
     or v_draft.fulfillment_review <> 'verified'
     or v_draft.source_url is null
     or v_draft.source_url !~ '^https://'
     or v_draft.source_verified_at is null
     or v_draft.source_verified_at > now()
     or v_draft.source_verified_at < now() - interval '7 days'
     or v_draft.verified_region is null
     or v_draft.verified_platform is null
     or v_draft.supplier_name is null
     or v_draft.region_evidence_url is null
     or v_draft.platform_evidence_url is null
     or v_draft.supplier_evidence_url is null
     or v_draft.fulfillment_evidence_url is null
     or v_draft.fulfillment_method is null then
    raise exception 'All source, region, platform, supplier and fulfillment reviews with fresh evidence are required';
  end if;

  if p_slug is null or p_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*
    raise exception 'Slug must use lowercase letters, numbers and hyphens';
  end if;
  if p_image_url is not null and p_image_url !~ '^https://' then
    raise exception 'Image URL must use HTTPS';
  end if;

  insert into public.catalog_products (
    slug, name, category, brand, description, image_url, source_url,
    source_price_usd, region, platform, fulfillment_method,
    customer_input_type, customer_input_label, source_verified_at, active
  ) values (
    p_slug,
    v_draft.brand || ' · ' || v_draft.package_label,
    v_draft.category,
    v_draft.brand,
    nullif(trim(p_description), ''),
    nullif(trim(p_image_url), ''),
    v_draft.source_url,
    v_draft.owner_price_usd,
    v_draft.verified_region,
    v_draft.verified_platform,
    v_draft.fulfillment_method,
    v_draft.customer_input_type,
    v_draft.customer_input_label,
    v_draft.source_verified_at,
    false
  ) returning id into v_product_id;

  update public.catalog_price_drafts
     set public_product_id = v_product_id
   where id = p_draft_id;

  return v_product_id;
end;
$function$;

revoke all on function public.admin_list_catalog_price_drafts() from public, anon;
revoke all on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) from public, anon;
revoke all on function public.admin_promote_catalog_price_draft(bigint,text,text,text) from public, anon;
grant execute on function public.admin_list_catalog_price_drafts() to authenticated;
grant execute on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.admin_promote_catalog_price_draft(bigint,text,text,text) to authenticated;

comment on function public.admin_promote_catalog_price_draft(bigint,text,text,text) is
  'Admin-only promotion of a fully verified owner-price draft into an inactive public catalog product. Never activates or publishes the offer.';
 then
    raise exception 'Source URL must use HTTPS';
  end if;

  if p_region_evidence_url is not null and p_region_evidence_url !~ '^https://[^[:space:]]+
     or p_platform_evidence_url is not null and p_platform_evidence_url !~ '^https://'
     or p_supplier_evidence_url is not null and p_supplier_evidence_url !~ '^https://'
     or p_fulfillment_evidence_url is not null and p_fulfillment_evidence_url !~ '^https://' then
    raise exception 'Review evidence URLs must use HTTPS';
  end if;

  if p_customer_input_type not in ('none','player_id','email','username','phone','other')
     or p_fulfillment_method not in ('direct_topup','subscription','digital_code','manual') then
    raise exception 'Invalid fulfillment or customer input type';
  end if;

  update public.catalog_price_drafts
     set region_review = p_region_review,
         platform_review = p_platform_review,
         supplier_review = p_supplier_review,
         fulfillment_review = p_fulfillment_review,
         source_url = nullif(trim(p_source_url), ''),
         source_verified_at = p_source_verified_at,
         verified_region = nullif(trim(p_verified_region), ''),
         verified_platform = nullif(trim(p_verified_platform), ''),
         supplier_name = nullif(trim(p_supplier_name), ''),
         region_evidence_url = nullif(trim(p_region_evidence_url), ''),
         platform_evidence_url = nullif(trim(p_platform_evidence_url), ''),
         supplier_evidence_url = nullif(trim(p_supplier_evidence_url), ''),
         fulfillment_evidence_url = nullif(trim(p_fulfillment_evidence_url), ''),
         fulfillment_method = p_fulfillment_method,
         customer_input_type = p_customer_input_type,
         customer_input_label = nullif(trim(p_customer_input_label), ''),
         review_notes = nullif(trim(p_review_notes), ''),
         reviewed_at = now()
   where id = p_draft_id
     and public_product_id is null;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;
  return true;
end;
$function$;

create or replace function public.admin_promote_catalog_price_draft(
  p_draft_id bigint,
  p_slug text,
  p_image_url text default null,
  p_description text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_draft public.catalog_price_drafts%rowtype;
  v_product_id bigint;
begin
  if not private.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  select d.* into v_draft
    from public.catalog_price_drafts d
   where d.id = p_draft_id
     and d.public_product_id is null
   for update;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;

  if v_draft.region_review <> 'verified'
     or v_draft.platform_review <> 'verified'
     or v_draft.supplier_review <> 'verified'
     or v_draft.fulfillment_review <> 'verified'
     or v_draft.source_url is null
     or v_draft.source_url !~ '^https://'
     or v_draft.source_verified_at is null
     or v_draft.source_verified_at > now()
     or v_draft.source_verified_at < now() - interval '7 days'
     or v_draft.verified_region is null
     or v_draft.verified_platform is null
     or v_draft.supplier_name is null
     or v_draft.region_evidence_url is null
     or v_draft.platform_evidence_url is null
     or v_draft.supplier_evidence_url is null
     or v_draft.fulfillment_evidence_url is null
     or v_draft.fulfillment_method is null then
    raise exception 'All source, region, platform, supplier and fulfillment reviews with fresh evidence are required';
  end if;

  if p_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'Slug must use lowercase letters, numbers and hyphens';
  end if;
  if p_image_url is not null and p_image_url !~ '^https://' then
    raise exception 'Image URL must use HTTPS';
  end if;

  insert into public.catalog_products (
    slug, name, category, brand, description, image_url, source_url,
    source_price_usd, region, platform, fulfillment_method,
    customer_input_type, customer_input_label, source_verified_at, active
  ) values (
    p_slug,
    v_draft.brand || ' · ' || v_draft.package_label,
    v_draft.category,
    v_draft.brand,
    nullif(trim(p_description), ''),
    nullif(trim(p_image_url), ''),
    v_draft.source_url,
    v_draft.owner_price_usd,
    v_draft.verified_region,
    v_draft.verified_platform,
    v_draft.fulfillment_method,
    v_draft.customer_input_type,
    v_draft.customer_input_label,
    v_draft.source_verified_at,
    false
  ) returning id into v_product_id;

  update public.catalog_price_drafts
     set public_product_id = v_product_id
   where id = p_draft_id;

  return v_product_id;
end;
$function$;

revoke all on function public.admin_list_catalog_price_drafts() from public, anon;
revoke all on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) from public, anon;
revoke all on function public.admin_promote_catalog_price_draft(bigint,text,text,text) from public, anon;
grant execute on function public.admin_list_catalog_price_drafts() to authenticated;
grant execute on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.admin_promote_catalog_price_draft(bigint,text,text,text) to authenticated;

comment on function public.admin_promote_catalog_price_draft(bigint,text,text,text) is
  'Admin-only promotion of a fully verified owner-price draft into an inactive public catalog product. Never activates or publishes the offer.';

     or p_platform_evidence_url is not null and p_platform_evidence_url !~ '^https://[^[:space:]]+
     or p_supplier_evidence_url is not null and p_supplier_evidence_url !~ '^https://'
     or p_fulfillment_evidence_url is not null and p_fulfillment_evidence_url !~ '^https://' then
    raise exception 'Review evidence URLs must use HTTPS';
  end if;

  if p_customer_input_type not in ('none','player_id','email','username','phone','other')
     or p_fulfillment_method not in ('direct_topup','subscription','digital_code','manual') then
    raise exception 'Invalid fulfillment or customer input type';
  end if;

  update public.catalog_price_drafts
     set region_review = p_region_review,
         platform_review = p_platform_review,
         supplier_review = p_supplier_review,
         fulfillment_review = p_fulfillment_review,
         source_url = nullif(trim(p_source_url), ''),
         source_verified_at = p_source_verified_at,
         verified_region = nullif(trim(p_verified_region), ''),
         verified_platform = nullif(trim(p_verified_platform), ''),
         supplier_name = nullif(trim(p_supplier_name), ''),
         region_evidence_url = nullif(trim(p_region_evidence_url), ''),
         platform_evidence_url = nullif(trim(p_platform_evidence_url), ''),
         supplier_evidence_url = nullif(trim(p_supplier_evidence_url), ''),
         fulfillment_evidence_url = nullif(trim(p_fulfillment_evidence_url), ''),
         fulfillment_method = p_fulfillment_method,
         customer_input_type = p_customer_input_type,
         customer_input_label = nullif(trim(p_customer_input_label), ''),
         review_notes = nullif(trim(p_review_notes), ''),
         reviewed_at = now()
   where id = p_draft_id
     and public_product_id is null;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;
  return true;
end;
$function$;

create or replace function public.admin_promote_catalog_price_draft(
  p_draft_id bigint,
  p_slug text,
  p_image_url text default null,
  p_description text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_draft public.catalog_price_drafts%rowtype;
  v_product_id bigint;
begin
  if not private.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  select d.* into v_draft
    from public.catalog_price_drafts d
   where d.id = p_draft_id
     and d.public_product_id is null
   for update;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;

  if v_draft.region_review <> 'verified'
     or v_draft.platform_review <> 'verified'
     or v_draft.supplier_review <> 'verified'
     or v_draft.fulfillment_review <> 'verified'
     or v_draft.source_url is null
     or v_draft.source_url !~ '^https://'
     or v_draft.source_verified_at is null
     or v_draft.source_verified_at > now()
     or v_draft.source_verified_at < now() - interval '7 days'
     or v_draft.verified_region is null
     or v_draft.verified_platform is null
     or v_draft.supplier_name is null
     or v_draft.region_evidence_url is null
     or v_draft.platform_evidence_url is null
     or v_draft.supplier_evidence_url is null
     or v_draft.fulfillment_evidence_url is null
     or v_draft.fulfillment_method is null then
    raise exception 'All source, region, platform, supplier and fulfillment reviews with fresh evidence are required';
  end if;

  if p_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'Slug must use lowercase letters, numbers and hyphens';
  end if;
  if p_image_url is not null and p_image_url !~ '^https://' then
    raise exception 'Image URL must use HTTPS';
  end if;

  insert into public.catalog_products (
    slug, name, category, brand, description, image_url, source_url,
    source_price_usd, region, platform, fulfillment_method,
    customer_input_type, customer_input_label, source_verified_at, active
  ) values (
    p_slug,
    v_draft.brand || ' · ' || v_draft.package_label,
    v_draft.category,
    v_draft.brand,
    nullif(trim(p_description), ''),
    nullif(trim(p_image_url), ''),
    v_draft.source_url,
    v_draft.owner_price_usd,
    v_draft.verified_region,
    v_draft.verified_platform,
    v_draft.fulfillment_method,
    v_draft.customer_input_type,
    v_draft.customer_input_label,
    v_draft.source_verified_at,
    false
  ) returning id into v_product_id;

  update public.catalog_price_drafts
     set public_product_id = v_product_id
   where id = p_draft_id;

  return v_product_id;
end;
$function$;

revoke all on function public.admin_list_catalog_price_drafts() from public, anon;
revoke all on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) from public, anon;
revoke all on function public.admin_promote_catalog_price_draft(bigint,text,text,text) from public, anon;
grant execute on function public.admin_list_catalog_price_drafts() to authenticated;
grant execute on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.admin_promote_catalog_price_draft(bigint,text,text,text) to authenticated;

comment on function public.admin_promote_catalog_price_draft(bigint,text,text,text) is
  'Admin-only promotion of a fully verified owner-price draft into an inactive public catalog product. Never activates or publishes the offer.';

     or p_supplier_evidence_url is not null and p_supplier_evidence_url !~ '^https://[^[:space:]]+
     or p_fulfillment_evidence_url is not null and p_fulfillment_evidence_url !~ '^https://' then
    raise exception 'Review evidence URLs must use HTTPS';
  end if;

  if p_customer_input_type not in ('none','player_id','email','username','phone','other')
     or p_fulfillment_method not in ('direct_topup','subscription','digital_code','manual') then
    raise exception 'Invalid fulfillment or customer input type';
  end if;

  update public.catalog_price_drafts
     set region_review = p_region_review,
         platform_review = p_platform_review,
         supplier_review = p_supplier_review,
         fulfillment_review = p_fulfillment_review,
         source_url = nullif(trim(p_source_url), ''),
         source_verified_at = p_source_verified_at,
         verified_region = nullif(trim(p_verified_region), ''),
         verified_platform = nullif(trim(p_verified_platform), ''),
         supplier_name = nullif(trim(p_supplier_name), ''),
         region_evidence_url = nullif(trim(p_region_evidence_url), ''),
         platform_evidence_url = nullif(trim(p_platform_evidence_url), ''),
         supplier_evidence_url = nullif(trim(p_supplier_evidence_url), ''),
         fulfillment_evidence_url = nullif(trim(p_fulfillment_evidence_url), ''),
         fulfillment_method = p_fulfillment_method,
         customer_input_type = p_customer_input_type,
         customer_input_label = nullif(trim(p_customer_input_label), ''),
         review_notes = nullif(trim(p_review_notes), ''),
         reviewed_at = now()
   where id = p_draft_id
     and public_product_id is null;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;
  return true;
end;
$function$;

create or replace function public.admin_promote_catalog_price_draft(
  p_draft_id bigint,
  p_slug text,
  p_image_url text default null,
  p_description text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_draft public.catalog_price_drafts%rowtype;
  v_product_id bigint;
begin
  if not private.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  select d.* into v_draft
    from public.catalog_price_drafts d
   where d.id = p_draft_id
     and d.public_product_id is null
   for update;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;

  if v_draft.region_review <> 'verified'
     or v_draft.platform_review <> 'verified'
     or v_draft.supplier_review <> 'verified'
     or v_draft.fulfillment_review <> 'verified'
     or v_draft.source_url is null
     or v_draft.source_url !~ '^https://'
     or v_draft.source_verified_at is null
     or v_draft.source_verified_at > now()
     or v_draft.source_verified_at < now() - interval '7 days'
     or v_draft.verified_region is null
     or v_draft.verified_platform is null
     or v_draft.supplier_name is null
     or v_draft.region_evidence_url is null
     or v_draft.platform_evidence_url is null
     or v_draft.supplier_evidence_url is null
     or v_draft.fulfillment_evidence_url is null
     or v_draft.fulfillment_method is null then
    raise exception 'All source, region, platform, supplier and fulfillment reviews with fresh evidence are required';
  end if;

  if p_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'Slug must use lowercase letters, numbers and hyphens';
  end if;
  if p_image_url is not null and p_image_url !~ '^https://' then
    raise exception 'Image URL must use HTTPS';
  end if;

  insert into public.catalog_products (
    slug, name, category, brand, description, image_url, source_url,
    source_price_usd, region, platform, fulfillment_method,
    customer_input_type, customer_input_label, source_verified_at, active
  ) values (
    p_slug,
    v_draft.brand || ' · ' || v_draft.package_label,
    v_draft.category,
    v_draft.brand,
    nullif(trim(p_description), ''),
    nullif(trim(p_image_url), ''),
    v_draft.source_url,
    v_draft.owner_price_usd,
    v_draft.verified_region,
    v_draft.verified_platform,
    v_draft.fulfillment_method,
    v_draft.customer_input_type,
    v_draft.customer_input_label,
    v_draft.source_verified_at,
    false
  ) returning id into v_product_id;

  update public.catalog_price_drafts
     set public_product_id = v_product_id
   where id = p_draft_id;

  return v_product_id;
end;
$function$;

revoke all on function public.admin_list_catalog_price_drafts() from public, anon;
revoke all on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) from public, anon;
revoke all on function public.admin_promote_catalog_price_draft(bigint,text,text,text) from public, anon;
grant execute on function public.admin_list_catalog_price_drafts() to authenticated;
grant execute on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.admin_promote_catalog_price_draft(bigint,text,text,text) to authenticated;

comment on function public.admin_promote_catalog_price_draft(bigint,text,text,text) is
  'Admin-only promotion of a fully verified owner-price draft into an inactive public catalog product. Never activates or publishes the offer.';

     or p_fulfillment_evidence_url is not null and p_fulfillment_evidence_url !~ '^https://[^[:space:]]+ then
    raise exception 'Review evidence URLs must use HTTPS';
  end if;

  if p_customer_input_type not in ('none','player_id','email','username','phone','other')
     or p_fulfillment_method not in ('direct_topup','subscription','digital_code','manual') then
    raise exception 'Invalid fulfillment or customer input type';
  end if;

  update public.catalog_price_drafts
     set region_review = p_region_review,
         platform_review = p_platform_review,
         supplier_review = p_supplier_review,
         fulfillment_review = p_fulfillment_review,
         source_url = nullif(trim(p_source_url), ''),
         source_verified_at = p_source_verified_at,
         verified_region = nullif(trim(p_verified_region), ''),
         verified_platform = nullif(trim(p_verified_platform), ''),
         supplier_name = nullif(trim(p_supplier_name), ''),
         region_evidence_url = nullif(trim(p_region_evidence_url), ''),
         platform_evidence_url = nullif(trim(p_platform_evidence_url), ''),
         supplier_evidence_url = nullif(trim(p_supplier_evidence_url), ''),
         fulfillment_evidence_url = nullif(trim(p_fulfillment_evidence_url), ''),
         fulfillment_method = p_fulfillment_method,
         customer_input_type = p_customer_input_type,
         customer_input_label = nullif(trim(p_customer_input_label), ''),
         review_notes = nullif(trim(p_review_notes), ''),
         reviewed_at = now()
   where id = p_draft_id
     and public_product_id is null;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;
  return true;
end;
$function$;

create or replace function public.admin_promote_catalog_price_draft(
  p_draft_id bigint,
  p_slug text,
  p_image_url text default null,
  p_description text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_draft public.catalog_price_drafts%rowtype;
  v_product_id bigint;
begin
  if not private.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  select d.* into v_draft
    from public.catalog_price_drafts d
   where d.id = p_draft_id
     and d.public_product_id is null
   for update;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;

  if v_draft.region_review <> 'verified'
     or v_draft.platform_review <> 'verified'
     or v_draft.supplier_review <> 'verified'
     or v_draft.fulfillment_review <> 'verified'
     or v_draft.source_url is null
     or v_draft.source_url !~ '^https://'
     or v_draft.source_verified_at is null
     or v_draft.source_verified_at > now()
     or v_draft.source_verified_at < now() - interval '7 days'
     or v_draft.verified_region is null
     or v_draft.verified_platform is null
     or v_draft.supplier_name is null
     or v_draft.region_evidence_url is null
     or v_draft.platform_evidence_url is null
     or v_draft.supplier_evidence_url is null
     or v_draft.fulfillment_evidence_url is null
     or v_draft.fulfillment_method is null then
    raise exception 'All source, region, platform, supplier and fulfillment reviews with fresh evidence are required';
  end if;

  if p_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'Slug must use lowercase letters, numbers and hyphens';
  end if;
  if p_image_url is not null and p_image_url !~ '^https://' then
    raise exception 'Image URL must use HTTPS';
  end if;

  insert into public.catalog_products (
    slug, name, category, brand, description, image_url, source_url,
    source_price_usd, region, platform, fulfillment_method,
    customer_input_type, customer_input_label, source_verified_at, active
  ) values (
    p_slug,
    v_draft.brand || ' · ' || v_draft.package_label,
    v_draft.category,
    v_draft.brand,
    nullif(trim(p_description), ''),
    nullif(trim(p_image_url), ''),
    v_draft.source_url,
    v_draft.owner_price_usd,
    v_draft.verified_region,
    v_draft.verified_platform,
    v_draft.fulfillment_method,
    v_draft.customer_input_type,
    v_draft.customer_input_label,
    v_draft.source_verified_at,
    false
  ) returning id into v_product_id;

  update public.catalog_price_drafts
     set public_product_id = v_product_id
   where id = p_draft_id;

  return v_product_id;
end;
$function$;

revoke all on function public.admin_list_catalog_price_drafts() from public, anon;
revoke all on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) from public, anon;
revoke all on function public.admin_promote_catalog_price_draft(bigint,text,text,text) from public, anon;
grant execute on function public.admin_list_catalog_price_drafts() to authenticated;
grant execute on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.admin_promote_catalog_price_draft(bigint,text,text,text) to authenticated;

comment on function public.admin_promote_catalog_price_draft(bigint,text,text,text) is
  'Admin-only promotion of a fully verified owner-price draft into an inactive public catalog product. Never activates or publishes the offer.';
 then
    raise exception 'Review evidence URLs must use HTTPS';
  end if;

  if p_customer_input_type not in ('none','player_id','email','username','phone','other')
     or p_fulfillment_method not in ('direct_topup','subscription','digital_code','manual') then
    raise exception 'Invalid fulfillment or customer input type';
  end if;

  update public.catalog_price_drafts
     set region_review = p_region_review,
         platform_review = p_platform_review,
         supplier_review = p_supplier_review,
         fulfillment_review = p_fulfillment_review,
         source_url = nullif(trim(p_source_url), ''),
         source_verified_at = p_source_verified_at,
         verified_region = nullif(trim(p_verified_region), ''),
         verified_platform = nullif(trim(p_verified_platform), ''),
         supplier_name = nullif(trim(p_supplier_name), ''),
         region_evidence_url = nullif(trim(p_region_evidence_url), ''),
         platform_evidence_url = nullif(trim(p_platform_evidence_url), ''),
         supplier_evidence_url = nullif(trim(p_supplier_evidence_url), ''),
         fulfillment_evidence_url = nullif(trim(p_fulfillment_evidence_url), ''),
         fulfillment_method = p_fulfillment_method,
         customer_input_type = p_customer_input_type,
         customer_input_label = nullif(trim(p_customer_input_label), ''),
         review_notes = nullif(trim(p_review_notes), ''),
         reviewed_at = now()
   where id = p_draft_id
     and public_product_id is null;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;
  return true;
end;
$function$;

create or replace function public.admin_promote_catalog_price_draft(
  p_draft_id bigint,
  p_slug text,
  p_image_url text default null,
  p_description text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_draft public.catalog_price_drafts%rowtype;
  v_product_id bigint;
begin
  if not private.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  select d.* into v_draft
    from public.catalog_price_drafts d
   where d.id = p_draft_id
     and d.public_product_id is null
   for update;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;

  if v_draft.region_review <> 'verified'
     or v_draft.platform_review <> 'verified'
     or v_draft.supplier_review <> 'verified'
     or v_draft.fulfillment_review <> 'verified'
     or v_draft.source_url is null
     or v_draft.source_url !~ '^https://[^[:space:]]+
     or v_draft.source_verified_at is null
     or v_draft.source_verified_at > now()
     or v_draft.source_verified_at < now() - interval '7 days'
     or v_draft.verified_region is null
     or v_draft.verified_platform is null
     or v_draft.supplier_name is null
     or v_draft.region_evidence_url is null
     or v_draft.platform_evidence_url is null
     or v_draft.supplier_evidence_url is null
     or v_draft.fulfillment_evidence_url is null
     or v_draft.fulfillment_method is null then
    raise exception 'All source, region, platform, supplier and fulfillment reviews with fresh evidence are required';
  end if;

  if p_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'Slug must use lowercase letters, numbers and hyphens';
  end if;
  if p_image_url is not null and p_image_url !~ '^https://' then
    raise exception 'Image URL must use HTTPS';
  end if;

  insert into public.catalog_products (
    slug, name, category, brand, description, image_url, source_url,
    source_price_usd, region, platform, fulfillment_method,
    customer_input_type, customer_input_label, source_verified_at, active
  ) values (
    p_slug,
    v_draft.brand || ' · ' || v_draft.package_label,
    v_draft.category,
    v_draft.brand,
    nullif(trim(p_description), ''),
    nullif(trim(p_image_url), ''),
    v_draft.source_url,
    v_draft.owner_price_usd,
    v_draft.verified_region,
    v_draft.verified_platform,
    v_draft.fulfillment_method,
    v_draft.customer_input_type,
    v_draft.customer_input_label,
    v_draft.source_verified_at,
    false
  ) returning id into v_product_id;

  update public.catalog_price_drafts
     set public_product_id = v_product_id
   where id = p_draft_id;

  return v_product_id;
end;
$function$;

revoke all on function public.admin_list_catalog_price_drafts() from public, anon;
revoke all on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) from public, anon;
revoke all on function public.admin_promote_catalog_price_draft(bigint,text,text,text) from public, anon;
grant execute on function public.admin_list_catalog_price_drafts() to authenticated;
grant execute on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.admin_promote_catalog_price_draft(bigint,text,text,text) to authenticated;

comment on function public.admin_promote_catalog_price_draft(bigint,text,text,text) is
  'Admin-only promotion of a fully verified owner-price draft into an inactive public catalog product. Never activates or publishes the offer.';

     or v_draft.source_verified_at is null
     or v_draft.source_verified_at > now()
     or v_draft.source_verified_at < now() - interval '7 days'
     or v_draft.verified_region is null
     or v_draft.verified_platform is null
     or v_draft.supplier_name is null
     or v_draft.region_evidence_url is null
     or v_draft.platform_evidence_url is null
     or v_draft.supplier_evidence_url is null
     or v_draft.fulfillment_evidence_url is null
     or v_draft.fulfillment_method is null then
    raise exception 'All source, region, platform, supplier and fulfillment reviews with fresh evidence are required';
  end if;

  if p_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'Slug must use lowercase letters, numbers and hyphens';
  end if;
  if p_image_url is not null and p_image_url !~ '^https://[^[:space:]]+ then
    raise exception 'Image URL must use HTTPS';
  end if;

  insert into public.catalog_products (
    slug, name, category, brand, description, image_url, source_url,
    source_price_usd, region, platform, fulfillment_method,
    customer_input_type, customer_input_label, source_verified_at, active
  ) values (
    p_slug,
    v_draft.brand || ' · ' || v_draft.package_label,
    v_draft.category,
    v_draft.brand,
    nullif(trim(p_description), ''),
    nullif(trim(p_image_url), ''),
    v_draft.source_url,
    v_draft.owner_price_usd,
    v_draft.verified_region,
    v_draft.verified_platform,
    v_draft.fulfillment_method,
    v_draft.customer_input_type,
    v_draft.customer_input_label,
    v_draft.source_verified_at,
    false
  ) returning id into v_product_id;

  update public.catalog_price_drafts
     set public_product_id = v_product_id
   where id = p_draft_id;

  return v_product_id;
end;
$function$;

revoke all on function public.admin_list_catalog_price_drafts() from public, anon;
revoke all on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) from public, anon;
revoke all on function public.admin_promote_catalog_price_draft(bigint,text,text,text) from public, anon;
grant execute on function public.admin_list_catalog_price_drafts() to authenticated;
grant execute on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.admin_promote_catalog_price_draft(bigint,text,text,text) to authenticated;

comment on function public.admin_promote_catalog_price_draft(bigint,text,text,text) is
  'Admin-only promotion of a fully verified owner-price draft into an inactive public catalog product. Never activates or publishes the offer.';
 then
    raise exception 'Image URL must use HTTPS';
  end if;

  insert into public.catalog_products (
    slug, name, category, brand, description, image_url, source_url,
    source_price_usd, region, platform, fulfillment_method,
    customer_input_type, customer_input_label, source_verified_at, active
  ) values (
    p_slug,
    v_draft.brand || ' · ' || v_draft.package_label,
    v_draft.category,
    v_draft.brand,
    nullif(trim(p_description), ''),
    nullif(trim(p_image_url), ''),
    v_draft.source_url,
    v_draft.owner_price_usd,
    v_draft.verified_region,
    v_draft.verified_platform,
    v_draft.fulfillment_method,
    v_draft.customer_input_type,
    v_draft.customer_input_label,
    v_draft.source_verified_at,
    false
  ) returning id into v_product_id;

  update public.catalog_price_drafts
     set public_product_id = v_product_id
   where id = p_draft_id;

  return v_product_id;
end;
$function$;

revoke all on function public.admin_list_catalog_price_drafts() from public, anon;
revoke all on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) from public, anon;
revoke all on function public.admin_promote_catalog_price_draft(bigint,text,text,text) from public, anon;
grant execute on function public.admin_list_catalog_price_drafts() to authenticated;
grant execute on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.admin_promote_catalog_price_draft(bigint,text,text,text) to authenticated;

comment on function public.admin_promote_catalog_price_draft(bigint,text,text,text) is
  'Admin-only promotion of a fully verified owner-price draft into an inactive public catalog product. Never activates or publishes the offer.';
 then
    raise exception 'Slug must use lowercase letters, numbers and hyphens';
  end if;
  if p_image_url is not null and p_image_url !~ '^https://' then
    raise exception 'Image URL must use HTTPS';
  end if;

  insert into public.catalog_products (
    slug, name, category, brand, description, image_url, source_url,
    source_price_usd, region, platform, fulfillment_method,
    customer_input_type, customer_input_label, source_verified_at, active
  ) values (
    p_slug,
    v_draft.brand || ' · ' || v_draft.package_label,
    v_draft.category,
    v_draft.brand,
    nullif(trim(p_description), ''),
    nullif(trim(p_image_url), ''),
    v_draft.source_url,
    v_draft.owner_price_usd,
    v_draft.verified_region,
    v_draft.verified_platform,
    v_draft.fulfillment_method,
    v_draft.customer_input_type,
    v_draft.customer_input_label,
    v_draft.source_verified_at,
    false
  ) returning id into v_product_id;

  update public.catalog_price_drafts
     set public_product_id = v_product_id
   where id = p_draft_id;

  return v_product_id;
end;
$function$;

revoke all on function public.admin_list_catalog_price_drafts() from public, anon;
revoke all on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) from public, anon;
revoke all on function public.admin_promote_catalog_price_draft(bigint,text,text,text) from public, anon;
grant execute on function public.admin_list_catalog_price_drafts() to authenticated;
grant execute on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.admin_promote_catalog_price_draft(bigint,text,text,text) to authenticated;

comment on function public.admin_promote_catalog_price_draft(bigint,text,text,text) is
  'Admin-only promotion of a fully verified owner-price draft into an inactive public catalog product. Never activates or publishes the offer.';
 then
    raise exception 'Source URL must use HTTPS';
  end if;

  if p_region_evidence_url is not null and p_region_evidence_url !~ '^https://[^[:space:]]+
     or p_platform_evidence_url is not null and p_platform_evidence_url !~ '^https://'
     or p_supplier_evidence_url is not null and p_supplier_evidence_url !~ '^https://'
     or p_fulfillment_evidence_url is not null and p_fulfillment_evidence_url !~ '^https://' then
    raise exception 'Review evidence URLs must use HTTPS';
  end if;

  if p_customer_input_type not in ('none','player_id','email','username','phone','other')
     or p_fulfillment_method not in ('direct_topup','subscription','digital_code','manual') then
    raise exception 'Invalid fulfillment or customer input type';
  end if;

  update public.catalog_price_drafts
     set region_review = p_region_review,
         platform_review = p_platform_review,
         supplier_review = p_supplier_review,
         fulfillment_review = p_fulfillment_review,
         source_url = nullif(trim(p_source_url), ''),
         source_verified_at = p_source_verified_at,
         verified_region = nullif(trim(p_verified_region), ''),
         verified_platform = nullif(trim(p_verified_platform), ''),
         supplier_name = nullif(trim(p_supplier_name), ''),
         region_evidence_url = nullif(trim(p_region_evidence_url), ''),
         platform_evidence_url = nullif(trim(p_platform_evidence_url), ''),
         supplier_evidence_url = nullif(trim(p_supplier_evidence_url), ''),
         fulfillment_evidence_url = nullif(trim(p_fulfillment_evidence_url), ''),
         fulfillment_method = p_fulfillment_method,
         customer_input_type = p_customer_input_type,
         customer_input_label = nullif(trim(p_customer_input_label), ''),
         review_notes = nullif(trim(p_review_notes), ''),
         reviewed_at = now()
   where id = p_draft_id
     and public_product_id is null;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;
  return true;
end;
$function$;

create or replace function public.admin_promote_catalog_price_draft(
  p_draft_id bigint,
  p_slug text,
  p_image_url text default null,
  p_description text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_draft public.catalog_price_drafts%rowtype;
  v_product_id bigint;
begin
  if not private.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  select d.* into v_draft
    from public.catalog_price_drafts d
   where d.id = p_draft_id
     and d.public_product_id is null
   for update;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;

  if v_draft.region_review <> 'verified'
     or v_draft.platform_review <> 'verified'
     or v_draft.supplier_review <> 'verified'
     or v_draft.fulfillment_review <> 'verified'
     or v_draft.source_url is null
     or v_draft.source_url !~ '^https://'
     or v_draft.source_verified_at is null
     or v_draft.source_verified_at > now()
     or v_draft.source_verified_at < now() - interval '7 days'
     or v_draft.verified_region is null
     or v_draft.verified_platform is null
     or v_draft.supplier_name is null
     or v_draft.region_evidence_url is null
     or v_draft.platform_evidence_url is null
     or v_draft.supplier_evidence_url is null
     or v_draft.fulfillment_evidence_url is null
     or v_draft.fulfillment_method is null then
    raise exception 'All source, region, platform, supplier and fulfillment reviews with fresh evidence are required';
  end if;

  if p_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'Slug must use lowercase letters, numbers and hyphens';
  end if;
  if p_image_url is not null and p_image_url !~ '^https://' then
    raise exception 'Image URL must use HTTPS';
  end if;

  insert into public.catalog_products (
    slug, name, category, brand, description, image_url, source_url,
    source_price_usd, region, platform, fulfillment_method,
    customer_input_type, customer_input_label, source_verified_at, active
  ) values (
    p_slug,
    v_draft.brand || ' · ' || v_draft.package_label,
    v_draft.category,
    v_draft.brand,
    nullif(trim(p_description), ''),
    nullif(trim(p_image_url), ''),
    v_draft.source_url,
    v_draft.owner_price_usd,
    v_draft.verified_region,
    v_draft.verified_platform,
    v_draft.fulfillment_method,
    v_draft.customer_input_type,
    v_draft.customer_input_label,
    v_draft.source_verified_at,
    false
  ) returning id into v_product_id;

  update public.catalog_price_drafts
     set public_product_id = v_product_id
   where id = p_draft_id;

  return v_product_id;
end;
$function$;

revoke all on function public.admin_list_catalog_price_drafts() from public, anon;
revoke all on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) from public, anon;
revoke all on function public.admin_promote_catalog_price_draft(bigint,text,text,text) from public, anon;
grant execute on function public.admin_list_catalog_price_drafts() to authenticated;
grant execute on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.admin_promote_catalog_price_draft(bigint,text,text,text) to authenticated;

comment on function public.admin_promote_catalog_price_draft(bigint,text,text,text) is
  'Admin-only promotion of a fully verified owner-price draft into an inactive public catalog product. Never activates or publishes the offer.';

     or p_platform_evidence_url is not null and p_platform_evidence_url !~ '^https://[^[:space:]]+
     or p_supplier_evidence_url is not null and p_supplier_evidence_url !~ '^https://'
     or p_fulfillment_evidence_url is not null and p_fulfillment_evidence_url !~ '^https://' then
    raise exception 'Review evidence URLs must use HTTPS';
  end if;

  if p_customer_input_type not in ('none','player_id','email','username','phone','other')
     or p_fulfillment_method not in ('direct_topup','subscription','digital_code','manual') then
    raise exception 'Invalid fulfillment or customer input type';
  end if;

  update public.catalog_price_drafts
     set region_review = p_region_review,
         platform_review = p_platform_review,
         supplier_review = p_supplier_review,
         fulfillment_review = p_fulfillment_review,
         source_url = nullif(trim(p_source_url), ''),
         source_verified_at = p_source_verified_at,
         verified_region = nullif(trim(p_verified_region), ''),
         verified_platform = nullif(trim(p_verified_platform), ''),
         supplier_name = nullif(trim(p_supplier_name), ''),
         region_evidence_url = nullif(trim(p_region_evidence_url), ''),
         platform_evidence_url = nullif(trim(p_platform_evidence_url), ''),
         supplier_evidence_url = nullif(trim(p_supplier_evidence_url), ''),
         fulfillment_evidence_url = nullif(trim(p_fulfillment_evidence_url), ''),
         fulfillment_method = p_fulfillment_method,
         customer_input_type = p_customer_input_type,
         customer_input_label = nullif(trim(p_customer_input_label), ''),
         review_notes = nullif(trim(p_review_notes), ''),
         reviewed_at = now()
   where id = p_draft_id
     and public_product_id is null;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;
  return true;
end;
$function$;

create or replace function public.admin_promote_catalog_price_draft(
  p_draft_id bigint,
  p_slug text,
  p_image_url text default null,
  p_description text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_draft public.catalog_price_drafts%rowtype;
  v_product_id bigint;
begin
  if not private.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  select d.* into v_draft
    from public.catalog_price_drafts d
   where d.id = p_draft_id
     and d.public_product_id is null
   for update;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;

  if v_draft.region_review <> 'verified'
     or v_draft.platform_review <> 'verified'
     or v_draft.supplier_review <> 'verified'
     or v_draft.fulfillment_review <> 'verified'
     or v_draft.source_url is null
     or v_draft.source_url !~ '^https://'
     or v_draft.source_verified_at is null
     or v_draft.source_verified_at > now()
     or v_draft.source_verified_at < now() - interval '7 days'
     or v_draft.verified_region is null
     or v_draft.verified_platform is null
     or v_draft.supplier_name is null
     or v_draft.region_evidence_url is null
     or v_draft.platform_evidence_url is null
     or v_draft.supplier_evidence_url is null
     or v_draft.fulfillment_evidence_url is null
     or v_draft.fulfillment_method is null then
    raise exception 'All source, region, platform, supplier and fulfillment reviews with fresh evidence are required';
  end if;

  if p_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'Slug must use lowercase letters, numbers and hyphens';
  end if;
  if p_image_url is not null and p_image_url !~ '^https://' then
    raise exception 'Image URL must use HTTPS';
  end if;

  insert into public.catalog_products (
    slug, name, category, brand, description, image_url, source_url,
    source_price_usd, region, platform, fulfillment_method,
    customer_input_type, customer_input_label, source_verified_at, active
  ) values (
    p_slug,
    v_draft.brand || ' · ' || v_draft.package_label,
    v_draft.category,
    v_draft.brand,
    nullif(trim(p_description), ''),
    nullif(trim(p_image_url), ''),
    v_draft.source_url,
    v_draft.owner_price_usd,
    v_draft.verified_region,
    v_draft.verified_platform,
    v_draft.fulfillment_method,
    v_draft.customer_input_type,
    v_draft.customer_input_label,
    v_draft.source_verified_at,
    false
  ) returning id into v_product_id;

  update public.catalog_price_drafts
     set public_product_id = v_product_id
   where id = p_draft_id;

  return v_product_id;
end;
$function$;

revoke all on function public.admin_list_catalog_price_drafts() from public, anon;
revoke all on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) from public, anon;
revoke all on function public.admin_promote_catalog_price_draft(bigint,text,text,text) from public, anon;
grant execute on function public.admin_list_catalog_price_drafts() to authenticated;
grant execute on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.admin_promote_catalog_price_draft(bigint,text,text,text) to authenticated;

comment on function public.admin_promote_catalog_price_draft(bigint,text,text,text) is
  'Admin-only promotion of a fully verified owner-price draft into an inactive public catalog product. Never activates or publishes the offer.';

     or p_supplier_evidence_url is not null and p_supplier_evidence_url !~ '^https://[^[:space:]]+
     or p_fulfillment_evidence_url is not null and p_fulfillment_evidence_url !~ '^https://' then
    raise exception 'Review evidence URLs must use HTTPS';
  end if;

  if p_customer_input_type not in ('none','player_id','email','username','phone','other')
     or p_fulfillment_method not in ('direct_topup','subscription','digital_code','manual') then
    raise exception 'Invalid fulfillment or customer input type';
  end if;

  update public.catalog_price_drafts
     set region_review = p_region_review,
         platform_review = p_platform_review,
         supplier_review = p_supplier_review,
         fulfillment_review = p_fulfillment_review,
         source_url = nullif(trim(p_source_url), ''),
         source_verified_at = p_source_verified_at,
         verified_region = nullif(trim(p_verified_region), ''),
         verified_platform = nullif(trim(p_verified_platform), ''),
         supplier_name = nullif(trim(p_supplier_name), ''),
         region_evidence_url = nullif(trim(p_region_evidence_url), ''),
         platform_evidence_url = nullif(trim(p_platform_evidence_url), ''),
         supplier_evidence_url = nullif(trim(p_supplier_evidence_url), ''),
         fulfillment_evidence_url = nullif(trim(p_fulfillment_evidence_url), ''),
         fulfillment_method = p_fulfillment_method,
         customer_input_type = p_customer_input_type,
         customer_input_label = nullif(trim(p_customer_input_label), ''),
         review_notes = nullif(trim(p_review_notes), ''),
         reviewed_at = now()
   where id = p_draft_id
     and public_product_id is null;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;
  return true;
end;
$function$;

create or replace function public.admin_promote_catalog_price_draft(
  p_draft_id bigint,
  p_slug text,
  p_image_url text default null,
  p_description text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_draft public.catalog_price_drafts%rowtype;
  v_product_id bigint;
begin
  if not private.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  select d.* into v_draft
    from public.catalog_price_drafts d
   where d.id = p_draft_id
     and d.public_product_id is null
   for update;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;

  if v_draft.region_review <> 'verified'
     or v_draft.platform_review <> 'verified'
     or v_draft.supplier_review <> 'verified'
     or v_draft.fulfillment_review <> 'verified'
     or v_draft.source_url is null
     or v_draft.source_url !~ '^https://'
     or v_draft.source_verified_at is null
     or v_draft.source_verified_at > now()
     or v_draft.source_verified_at < now() - interval '7 days'
     or v_draft.verified_region is null
     or v_draft.verified_platform is null
     or v_draft.supplier_name is null
     or v_draft.region_evidence_url is null
     or v_draft.platform_evidence_url is null
     or v_draft.supplier_evidence_url is null
     or v_draft.fulfillment_evidence_url is null
     or v_draft.fulfillment_method is null then
    raise exception 'All source, region, platform, supplier and fulfillment reviews with fresh evidence are required';
  end if;

  if p_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'Slug must use lowercase letters, numbers and hyphens';
  end if;
  if p_image_url is not null and p_image_url !~ '^https://' then
    raise exception 'Image URL must use HTTPS';
  end if;

  insert into public.catalog_products (
    slug, name, category, brand, description, image_url, source_url,
    source_price_usd, region, platform, fulfillment_method,
    customer_input_type, customer_input_label, source_verified_at, active
  ) values (
    p_slug,
    v_draft.brand || ' · ' || v_draft.package_label,
    v_draft.category,
    v_draft.brand,
    nullif(trim(p_description), ''),
    nullif(trim(p_image_url), ''),
    v_draft.source_url,
    v_draft.owner_price_usd,
    v_draft.verified_region,
    v_draft.verified_platform,
    v_draft.fulfillment_method,
    v_draft.customer_input_type,
    v_draft.customer_input_label,
    v_draft.source_verified_at,
    false
  ) returning id into v_product_id;

  update public.catalog_price_drafts
     set public_product_id = v_product_id
   where id = p_draft_id;

  return v_product_id;
end;
$function$;

revoke all on function public.admin_list_catalog_price_drafts() from public, anon;
revoke all on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) from public, anon;
revoke all on function public.admin_promote_catalog_price_draft(bigint,text,text,text) from public, anon;
grant execute on function public.admin_list_catalog_price_drafts() to authenticated;
grant execute on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.admin_promote_catalog_price_draft(bigint,text,text,text) to authenticated;

comment on function public.admin_promote_catalog_price_draft(bigint,text,text,text) is
  'Admin-only promotion of a fully verified owner-price draft into an inactive public catalog product. Never activates or publishes the offer.';

     or p_fulfillment_evidence_url is not null and p_fulfillment_evidence_url !~ '^https://[^[:space:]]+ then
    raise exception 'Review evidence URLs must use HTTPS';
  end if;

  if p_customer_input_type not in ('none','player_id','email','username','phone','other')
     or p_fulfillment_method not in ('direct_topup','subscription','digital_code','manual') then
    raise exception 'Invalid fulfillment or customer input type';
  end if;

  update public.catalog_price_drafts
     set region_review = p_region_review,
         platform_review = p_platform_review,
         supplier_review = p_supplier_review,
         fulfillment_review = p_fulfillment_review,
         source_url = nullif(trim(p_source_url), ''),
         source_verified_at = p_source_verified_at,
         verified_region = nullif(trim(p_verified_region), ''),
         verified_platform = nullif(trim(p_verified_platform), ''),
         supplier_name = nullif(trim(p_supplier_name), ''),
         region_evidence_url = nullif(trim(p_region_evidence_url), ''),
         platform_evidence_url = nullif(trim(p_platform_evidence_url), ''),
         supplier_evidence_url = nullif(trim(p_supplier_evidence_url), ''),
         fulfillment_evidence_url = nullif(trim(p_fulfillment_evidence_url), ''),
         fulfillment_method = p_fulfillment_method,
         customer_input_type = p_customer_input_type,
         customer_input_label = nullif(trim(p_customer_input_label), ''),
         review_notes = nullif(trim(p_review_notes), ''),
         reviewed_at = now()
   where id = p_draft_id
     and public_product_id is null;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;
  return true;
end;
$function$;

create or replace function public.admin_promote_catalog_price_draft(
  p_draft_id bigint,
  p_slug text,
  p_image_url text default null,
  p_description text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_draft public.catalog_price_drafts%rowtype;
  v_product_id bigint;
begin
  if not private.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  select d.* into v_draft
    from public.catalog_price_drafts d
   where d.id = p_draft_id
     and d.public_product_id is null
   for update;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;

  if v_draft.region_review <> 'verified'
     or v_draft.platform_review <> 'verified'
     or v_draft.supplier_review <> 'verified'
     or v_draft.fulfillment_review <> 'verified'
     or v_draft.source_url is null
     or v_draft.source_url !~ '^https://'
     or v_draft.source_verified_at is null
     or v_draft.source_verified_at > now()
     or v_draft.source_verified_at < now() - interval '7 days'
     or v_draft.verified_region is null
     or v_draft.verified_platform is null
     or v_draft.supplier_name is null
     or v_draft.region_evidence_url is null
     or v_draft.platform_evidence_url is null
     or v_draft.supplier_evidence_url is null
     or v_draft.fulfillment_evidence_url is null
     or v_draft.fulfillment_method is null then
    raise exception 'All source, region, platform, supplier and fulfillment reviews with fresh evidence are required';
  end if;

  if p_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'Slug must use lowercase letters, numbers and hyphens';
  end if;
  if p_image_url is not null and p_image_url !~ '^https://' then
    raise exception 'Image URL must use HTTPS';
  end if;

  insert into public.catalog_products (
    slug, name, category, brand, description, image_url, source_url,
    source_price_usd, region, platform, fulfillment_method,
    customer_input_type, customer_input_label, source_verified_at, active
  ) values (
    p_slug,
    v_draft.brand || ' · ' || v_draft.package_label,
    v_draft.category,
    v_draft.brand,
    nullif(trim(p_description), ''),
    nullif(trim(p_image_url), ''),
    v_draft.source_url,
    v_draft.owner_price_usd,
    v_draft.verified_region,
    v_draft.verified_platform,
    v_draft.fulfillment_method,
    v_draft.customer_input_type,
    v_draft.customer_input_label,
    v_draft.source_verified_at,
    false
  ) returning id into v_product_id;

  update public.catalog_price_drafts
     set public_product_id = v_product_id
   where id = p_draft_id;

  return v_product_id;
end;
$function$;

revoke all on function public.admin_list_catalog_price_drafts() from public, anon;
revoke all on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) from public, anon;
revoke all on function public.admin_promote_catalog_price_draft(bigint,text,text,text) from public, anon;
grant execute on function public.admin_list_catalog_price_drafts() to authenticated;
grant execute on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.admin_promote_catalog_price_draft(bigint,text,text,text) to authenticated;

comment on function public.admin_promote_catalog_price_draft(bigint,text,text,text) is
  'Admin-only promotion of a fully verified owner-price draft into an inactive public catalog product. Never activates or publishes the offer.';
 then
    raise exception 'Review evidence URLs must use HTTPS';
  end if;

  if p_customer_input_type not in ('none','player_id','email','username','phone','other')
     or p_fulfillment_method not in ('direct_topup','subscription','digital_code','manual') then
    raise exception 'Invalid fulfillment or customer input type';
  end if;

  update public.catalog_price_drafts
     set region_review = p_region_review,
         platform_review = p_platform_review,
         supplier_review = p_supplier_review,
         fulfillment_review = p_fulfillment_review,
         source_url = nullif(trim(p_source_url), ''),
         source_verified_at = p_source_verified_at,
         verified_region = nullif(trim(p_verified_region), ''),
         verified_platform = nullif(trim(p_verified_platform), ''),
         supplier_name = nullif(trim(p_supplier_name), ''),
         region_evidence_url = nullif(trim(p_region_evidence_url), ''),
         platform_evidence_url = nullif(trim(p_platform_evidence_url), ''),
         supplier_evidence_url = nullif(trim(p_supplier_evidence_url), ''),
         fulfillment_evidence_url = nullif(trim(p_fulfillment_evidence_url), ''),
         fulfillment_method = p_fulfillment_method,
         customer_input_type = p_customer_input_type,
         customer_input_label = nullif(trim(p_customer_input_label), ''),
         review_notes = nullif(trim(p_review_notes), ''),
         reviewed_at = now()
   where id = p_draft_id
     and public_product_id is null;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;
  return true;
end;
$function$;

create or replace function public.admin_promote_catalog_price_draft(
  p_draft_id bigint,
  p_slug text,
  p_image_url text default null,
  p_description text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_draft public.catalog_price_drafts%rowtype;
  v_product_id bigint;
begin
  if not private.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  select d.* into v_draft
    from public.catalog_price_drafts d
   where d.id = p_draft_id
     and d.public_product_id is null
   for update;

  if not found then
    raise exception 'Draft not found or already promoted';
  end if;

  if v_draft.region_review <> 'verified'
     or v_draft.platform_review <> 'verified'
     or v_draft.supplier_review <> 'verified'
     or v_draft.fulfillment_review <> 'verified'
     or v_draft.source_url is null
     or v_draft.source_url !~ '^https://[^[:space:]]+
     or v_draft.source_verified_at is null
     or v_draft.source_verified_at > now()
     or v_draft.source_verified_at < now() - interval '7 days'
     or v_draft.verified_region is null
     or v_draft.verified_platform is null
     or v_draft.supplier_name is null
     or v_draft.region_evidence_url is null
     or v_draft.platform_evidence_url is null
     or v_draft.supplier_evidence_url is null
     or v_draft.fulfillment_evidence_url is null
     or v_draft.fulfillment_method is null then
    raise exception 'All source, region, platform, supplier and fulfillment reviews with fresh evidence are required';
  end if;

  if p_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'Slug must use lowercase letters, numbers and hyphens';
  end if;
  if p_image_url is not null and p_image_url !~ '^https://' then
    raise exception 'Image URL must use HTTPS';
  end if;

  insert into public.catalog_products (
    slug, name, category, brand, description, image_url, source_url,
    source_price_usd, region, platform, fulfillment_method,
    customer_input_type, customer_input_label, source_verified_at, active
  ) values (
    p_slug,
    v_draft.brand || ' · ' || v_draft.package_label,
    v_draft.category,
    v_draft.brand,
    nullif(trim(p_description), ''),
    nullif(trim(p_image_url), ''),
    v_draft.source_url,
    v_draft.owner_price_usd,
    v_draft.verified_region,
    v_draft.verified_platform,
    v_draft.fulfillment_method,
    v_draft.customer_input_type,
    v_draft.customer_input_label,
    v_draft.source_verified_at,
    false
  ) returning id into v_product_id;

  update public.catalog_price_drafts
     set public_product_id = v_product_id
   where id = p_draft_id;

  return v_product_id;
end;
$function$;

revoke all on function public.admin_list_catalog_price_drafts() from public, anon;
revoke all on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) from public, anon;
revoke all on function public.admin_promote_catalog_price_draft(bigint,text,text,text) from public, anon;
grant execute on function public.admin_list_catalog_price_drafts() to authenticated;
grant execute on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.admin_promote_catalog_price_draft(bigint,text,text,text) to authenticated;

comment on function public.admin_promote_catalog_price_draft(bigint,text,text,text) is
  'Admin-only promotion of a fully verified owner-price draft into an inactive public catalog product. Never activates or publishes the offer.';

     or v_draft.source_verified_at is null
     or v_draft.source_verified_at > now()
     or v_draft.source_verified_at < now() - interval '7 days'
     or v_draft.verified_region is null
     or v_draft.verified_platform is null
     or v_draft.supplier_name is null
     or v_draft.region_evidence_url is null
     or v_draft.platform_evidence_url is null
     or v_draft.supplier_evidence_url is null
     or v_draft.fulfillment_evidence_url is null
     or v_draft.fulfillment_method is null then
    raise exception 'All source, region, platform, supplier and fulfillment reviews with fresh evidence are required';
  end if;

  if p_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'Slug must use lowercase letters, numbers and hyphens';
  end if;
  if p_image_url is not null and p_image_url !~ '^https://[^[:space:]]+ then
    raise exception 'Image URL must use HTTPS';
  end if;

  insert into public.catalog_products (
    slug, name, category, brand, description, image_url, source_url,
    source_price_usd, region, platform, fulfillment_method,
    customer_input_type, customer_input_label, source_verified_at, active
  ) values (
    p_slug,
    v_draft.brand || ' · ' || v_draft.package_label,
    v_draft.category,
    v_draft.brand,
    nullif(trim(p_description), ''),
    nullif(trim(p_image_url), ''),
    v_draft.source_url,
    v_draft.owner_price_usd,
    v_draft.verified_region,
    v_draft.verified_platform,
    v_draft.fulfillment_method,
    v_draft.customer_input_type,
    v_draft.customer_input_label,
    v_draft.source_verified_at,
    false
  ) returning id into v_product_id;

  update public.catalog_price_drafts
     set public_product_id = v_product_id
   where id = p_draft_id;

  return v_product_id;
end;
$function$;

revoke all on function public.admin_list_catalog_price_drafts() from public, anon;
revoke all on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) from public, anon;
revoke all on function public.admin_promote_catalog_price_draft(bigint,text,text,text) from public, anon;
grant execute on function public.admin_list_catalog_price_drafts() to authenticated;
grant execute on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.admin_promote_catalog_price_draft(bigint,text,text,text) to authenticated;

comment on function public.admin_promote_catalog_price_draft(bigint,text,text,text) is
  'Admin-only promotion of a fully verified owner-price draft into an inactive public catalog product. Never activates or publishes the offer.';
 then
    raise exception 'Image URL must use HTTPS';
  end if;

  insert into public.catalog_products (
    slug, name, category, brand, description, image_url, source_url,
    source_price_usd, region, platform, fulfillment_method,
    customer_input_type, customer_input_label, source_verified_at, active
  ) values (
    p_slug,
    v_draft.brand || ' · ' || v_draft.package_label,
    v_draft.category,
    v_draft.brand,
    nullif(trim(p_description), ''),
    nullif(trim(p_image_url), ''),
    v_draft.source_url,
    v_draft.owner_price_usd,
    v_draft.verified_region,
    v_draft.verified_platform,
    v_draft.fulfillment_method,
    v_draft.customer_input_type,
    v_draft.customer_input_label,
    v_draft.source_verified_at,
    false
  ) returning id into v_product_id;

  update public.catalog_price_drafts
     set public_product_id = v_product_id
   where id = p_draft_id;

  return v_product_id;
end;
$function$;

revoke all on function public.admin_list_catalog_price_drafts() from public, anon;
revoke all on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) from public, anon;
revoke all on function public.admin_promote_catalog_price_draft(bigint,text,text,text) from public, anon;
grant execute on function public.admin_list_catalog_price_drafts() to authenticated;
grant execute on function public.admin_review_catalog_price_draft(bigint,text,text,text,text,text,timestamptz,text,text,text,text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.admin_promote_catalog_price_draft(bigint,text,text,text) to authenticated;

comment on function public.admin_promote_catalog_price_draft(bigint,text,text,text) is
  'Admin-only promotion of a fully verified owner-price draft into an inactive public catalog product. Never activates or publishes the offer.';
