-- Uakasha APK Hub: initial Supabase schema and access policies
create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'admin' check (role in ('admin'))
);
create table if not exists public.apks (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  developer text not null default '',
  description text not null,
  short_description text not null default '',
  category text not null,
  tags text[] not null default '{}',
  icon_url text,
  icon_storage_path text,
  latest_version_id uuid,
  total_downloads integer not null default 0 check (total_downloads >= 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.apk_versions (
  id uuid primary key default gen_random_uuid(),
  apk_id uuid not null references public.apks(id) on delete cascade,
  version_number text not null,
  file_url text,
  storage_path text,
  file_name text,
  drive_url text,
  download_type text not null default 'supabase' check (download_type in ('supabase','drive','both')),
  file_size_mb numeric(8,2) check (file_size_mb is null or file_size_mb >= 0),
  changelog text,
  download_count integer not null default 0 check (download_count >= 0),
  is_latest boolean not null default false,
  is_published boolean not null default true,
  release_date date not null default current_date,
  created_at timestamptz not null default now(),
  constraint apk_versions_has_download_source check (file_url is not null or drive_url is not null)
);
alter table public.apks drop constraint if exists apks_latest_version_id_fkey;
alter table public.apks add constraint apks_latest_version_id_fkey
  foreign key (latest_version_id) references public.apk_versions(id) on delete set null deferrable initially deferred;
create table if not exists public.apk_requests (
  id uuid primary key default gen_random_uuid(),
  app_name text not null check (char_length(btrim(app_name)) between 1 and 120),
  category text,
  store_link text,
  notes text check (notes is null or char_length(notes) <= 300),
  status text not null default 'new' check (status in ('new','reviewed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_apks_is_published on public.apks(is_published);
create index if not exists idx_apks_created_at on public.apks(created_at desc);
create index if not exists idx_apks_name on public.apks(name);
create index if not exists idx_apk_versions_apk_id on public.apk_versions(apk_id);
create index if not exists idx_apk_versions_is_latest on public.apk_versions(apk_id,is_latest);
create unique index if not exists idx_apk_versions_one_latest on public.apk_versions(apk_id) where is_latest;
create index if not exists idx_apk_versions_release_date on public.apk_versions(release_date desc);
create index if not exists idx_apk_requests_status on public.apk_requests(status);
create index if not exists idx_apk_requests_created_at on public.apk_requests(created_at desc);

create or replace function public.set_apks_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end; $$;
create or replace function public.ensure_single_latest_version() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.is_latest then
    update public.apk_versions set is_latest=false where apk_id=new.apk_id and id<>new.id and is_latest=true;
  end if;
  return new;
end; $$;
create or replace function public.force_download_count_increment() returns trigger
language plpgsql set search_path = '' as $$
begin new.download_count := old.download_count + 1; return new; end; $$;
create or replace function public.sync_apk_total_downloads() returns trigger
language plpgsql security definer set search_path = '' as $$
declare target_apk_id uuid;
begin
  if tg_op='DELETE' then target_apk_id:=old.apk_id; else target_apk_id:=new.apk_id; end if;
  update public.apks set total_downloads=(
    select coalesce(sum(v.download_count),0)::integer from public.apk_versions v where v.apk_id=target_apk_id
  ) where id=target_apk_id;
  return null;
end; $$;

drop trigger if exists trg_apks_updated_at on public.apks;
create trigger trg_apks_updated_at before update on public.apks for each row execute function public.set_apks_updated_at();
drop trigger if exists trg_single_latest on public.apk_versions;
create trigger trg_single_latest before insert or update of is_latest,apk_id on public.apk_versions for each row execute function public.ensure_single_latest_version();
drop trigger if exists trg_force_download_count_increment on public.apk_versions;
create trigger trg_force_download_count_increment before update of download_count on public.apk_versions for each row execute function public.force_download_count_increment();
drop trigger if exists trg_sync_downloads_insert on public.apk_versions;
create trigger trg_sync_downloads_insert after insert on public.apk_versions for each row execute function public.sync_apk_total_downloads();
drop trigger if exists trg_sync_downloads_update on public.apk_versions;
create trigger trg_sync_downloads_update after update of download_count on public.apk_versions for each row execute function public.sync_apk_total_downloads();
drop trigger if exists trg_sync_downloads_delete on public.apk_versions;
create trigger trg_sync_downloads_delete after delete on public.apk_versions for each row execute function public.sync_apk_total_downloads();

revoke all on function public.set_apks_updated_at() from public,anon,authenticated;
revoke all on function public.ensure_single_latest_version() from public,anon,authenticated;
revoke all on function public.force_download_count_increment() from public,anon,authenticated;
revoke all on function public.sync_apk_total_downloads() from public,anon,authenticated;

alter table public.admin_users enable row level security;
alter table public.apks enable row level security;
alter table public.apk_versions enable row level security;
alter table public.apk_requests enable row level security;

drop policy if exists "Admin can read own admin record" on public.admin_users;
create policy "Admin can read own admin record" on public.admin_users for select to authenticated using(user_id=(select auth.uid()));

drop policy if exists "Public read published apks" on public.apks;
create policy "Public read published apks" on public.apks for select to anon,authenticated using(is_published=true);
drop policy if exists "Admin full access on apks" on public.apks;
create policy "Admin full access on apks" on public.apks for all to authenticated
using(exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'))
with check(exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'));

drop policy if exists "Public read published versions" on public.apk_versions;
create policy "Public read published versions" on public.apk_versions for select to anon,authenticated
using(is_published=true and exists(select 1 from public.apks a where a.id=apk_versions.apk_id and a.is_published=true));
drop policy if exists "Public increment published download count" on public.apk_versions;
create policy "Public increment published download count" on public.apk_versions for update to anon
using(is_published=true and exists(select 1 from public.apks a where a.id=apk_versions.apk_id and a.is_published=true))
with check(is_published=true and exists(select 1 from public.apks a where a.id=apk_versions.apk_id and a.is_published=true));
drop policy if exists "Admin full access on apk_versions" on public.apk_versions;
create policy "Admin full access on apk_versions" on public.apk_versions for all to authenticated
using(exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'))
with check(exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'));

drop policy if exists "Public can submit apk requests" on public.apk_requests;
create policy "Public can submit apk requests" on public.apk_requests for insert to anon,authenticated with check(true);
drop policy if exists "Admin full access on apk_requests" on public.apk_requests;
create policy "Admin full access on apk_requests" on public.apk_requests for all to authenticated
using(exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'))
with check(exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'));

grant usage on schema public to anon,authenticated;
revoke all on public.admin_users,public.apks,public.apk_versions,public.apk_requests from anon,authenticated;
grant select on public.admin_users to authenticated;
grant select on public.apks,public.apk_versions to anon,authenticated;
grant insert on public.apk_requests to anon,authenticated;
grant select,insert,update,delete on public.apks,public.apk_versions,public.apk_requests to authenticated;
grant update(download_count) on public.apk_versions to anon;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('apk-files','apk-files',true,524288000,array['application/vnd.android.package-archive','application/octet-stream','image/png','image/jpeg','image/webp'])
on conflict(id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "Admin upload apk-files" on storage.objects;
create policy "Admin upload apk-files" on storage.objects for insert to authenticated
with check(bucket_id='apk-files' and (name like 'apks/%' or name like 'icons/%')
and exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'));
drop policy if exists "Admin update apk-files" on storage.objects;
create policy "Admin update apk-files" on storage.objects for update to authenticated
using(bucket_id='apk-files' and exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'))
with check(bucket_id='apk-files' and exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'));
drop policy if exists "Admin delete apk-files" on storage.objects;
create policy "Admin delete apk-files" on storage.objects for delete to authenticated
using(bucket_id='apk-files' and exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'));
