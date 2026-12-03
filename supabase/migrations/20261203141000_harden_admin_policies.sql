-- Remove execution rights from the legacy helper and avoid overlapping RLS policies.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

drop policy if exists "Admin full access on apks" on public.apks;
drop policy if exists "Authenticated read published or admin apks" on public.apks;
create policy "Authenticated read published or admin apks" on public.apks for select to authenticated
using (is_published=true or exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'));
create policy "Admin insert apks" on public.apks for insert to authenticated
with check (exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'));
create policy "Admin update apks" on public.apks for update to authenticated
using (exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'))
with check (exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'));
create policy "Admin delete apks" on public.apks for delete to authenticated
using (exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'));

drop policy if exists "Admin full access on apk_versions" on public.apk_versions;
drop policy if exists "Authenticated read published or admin versions" on public.apk_versions;
create policy "Authenticated read published or admin versions" on public.apk_versions for select to authenticated
using (
  (is_published=true and exists(select 1 from public.apks a where a.id=apk_versions.apk_id and a.is_published=true))
  or exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin')
);
create policy "Admin insert apk_versions" on public.apk_versions for insert to authenticated
with check (exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'));
create policy "Admin update apk_versions" on public.apk_versions for update to authenticated
using (exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'))
with check (exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'));
create policy "Admin delete apk_versions" on public.apk_versions for delete to authenticated
using (exists(select 1 from public.admin_users au where au.user_id=(select auth.uid()) and au.role='admin'));

drop policy if exists "Public can submit apk requests" on public.apk_requests;
create policy "Public can submit apk requests" on public.apk_requests for insert to anon with check(true);

-- Public read policies apply only to anon; authenticated reads are covered by the
-- combined published-or-admin policies above.
drop policy if exists "Public read published apks" on public.apks;
create policy "Public read published apks" on public.apks for select to anon using(is_published=true);
drop policy if exists "Public read published versions" on public.apk_versions;
create policy "Public read published versions" on public.apk_versions for select to anon
using(is_published=true and exists(select 1 from public.apks a where a.id=apk_versions.apk_id and a.is_published=true));
