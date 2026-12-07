-- Never expose an active payment method without a real destination.
alter table public.payment_accounts
  drop constraint if exists payment_accounts_active_requires_destination,
  add constraint payment_accounts_active_requires_destination
    check (
      is_active is not true
      or nullif(btrim(coalesce(account_number, '')), '') is not null
      or nullif(btrim(coalesce(qr_image, '')), '') is not null
    ),
  drop constraint if exists payment_accounts_qr_image_https,
  add constraint payment_accounts_qr_image_https
    check (
      qr_image is null
      or btrim(qr_image) = ''
      or qr_image ~* '^https://'
    );

comment on constraint payment_accounts_active_requires_destination on public.payment_accounts is
  'An active receiving account must provide a non-empty account number or an HTTPS QR image URL.';
