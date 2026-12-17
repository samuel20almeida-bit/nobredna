-- Existing singleton already has separate read and admin-only write policies.
alter table public.editorial_support_settings
  add column if not exists public_faq jsonb,
  add column if not exists faq_version uuid not null default gen_random_uuid();
grant select (public_faq) on public.editorial_support_settings to anon;
grant select (public_faq,faq_version), update (public_faq,faq_version)
  on public.editorial_support_settings to authenticated;
