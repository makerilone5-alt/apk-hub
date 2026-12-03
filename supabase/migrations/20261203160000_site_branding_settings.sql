-- Site branding settings: one editable public configuration row.
create table if not exists public.site_settings (
  id boolean primary key default true check (id = true),
  site_name text not null default 'Uakasha APK Hub' check (char_length(btrim(site_name)) between 1 and 80),
  tagline text not null default 'Download Trusted APKs — Fast & Free' check (char_length(tagline) <= 180),
  description text not null default 'Browse our curated collection of APKs. Always updated, always safe.' check (char_length(description) <= 300),
  logo_url text,
  accent_color text not null default '#2563eb' check (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  footer_text text not null default '© 2025 Uakasha APK Hub' check (char_length(footer_text) <= 120),
  show_requests boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.site_settings(id) values(true) on conflict(id) do nothing;
alter table public.site_settings enable row level security;
drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings" on public.site_settings for select to anon,authenticated using(true);
drop policy if exists "Admins can update site settings" on public.site_settings;
create policy "Admins can update site settings" on public.site_settings for update to authenticated
using(exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'))
with check(exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'));
grant select on public.site_settings to anon,authenticated;
grant update on public.site_settings to authenticated;
drop policy if exists "Admin upload site branding" on storage.objects;
create policy "Admin upload site branding" on storage.objects for insert to authenticated
with check(bucket_id='apk-files' and name like 'branding/%'
and exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'));
drop policy if exists "Admin delete site branding" on storage.objects;
create policy "Admin delete site branding" on storage.objects for delete to authenticated
using(bucket_id='apk-files' and name like 'branding/%'
and exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'));
