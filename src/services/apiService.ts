import type {
  AdminUser, ApkRequest, ApkVersion, ApkWithLatest, CreateApkInput,
  CreateVersionInput, DashboardStats, SubmitRequestInput, UpdateApkInput, UpdateVersionInput,
} from '../types';
import { supabase } from './supabase';

function client() {
  if (!supabase) throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  return supabase;
}
function throwIfError(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}
function toAdminUser(user: { id: string; email?: string; user_metadata?: Record<string, unknown>; app_metadata?: Record<string, unknown> }): AdminUser {
  return {
    email: user.email || '',
    name: typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : typeof user.user_metadata?.name === 'string' ? user.user_metadata.name : user.email || 'Admin',
    provider: user.app_metadata?.provider === 'google' ? 'google' : 'credentials',
  };
}
async function requireAdmin(): Promise<void> {
  const db = client();
  const { data: sessionData, error: sessionError } = await db.auth.getSession();
  throwIfError(sessionError);
  const user = sessionData.session?.user;
  if (!user) throw new Error('Please sign in as an administrator.');
  const { data: admin, error } = await db.from('admin_users').select('role').eq('user_id', user.id).maybeSingle();
  throwIfError(error);
  if (admin?.role !== 'admin') {
    await db.auth.signOut();
    throw new Error('This account is not authorized to access the admin dashboard.');
  }
}
function resolveDownloadType(fileUrl?: string | null, driveUrl?: string | null): ApkVersion['download_type'] {
  if (fileUrl && driveUrl) return 'both';
  if (driveUrl) return 'drive';
  return 'supabase';
}
function safeFileName(name: string): string {
  return name.trim().replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '') || 'upload.apk';
}
function publicFileUrl(path: string): string {
  return client().storage.from('apk-files').getPublicUrl(path).data.publicUrl;
}

export async function getPublishedApks(): Promise<ApkWithLatest[]> {
  const { data, error } = await client().from('apks')
    .select('*, latest_version:apk_versions!apks_latest_version_id_fkey(*)')
    .eq('is_published', true).order('created_at', { ascending: false });
  throwIfError(error);
  return (data || []) as ApkWithLatest[];
}
export async function getApkById(id: string): Promise<{ apk: ApkWithLatest; versions: ApkVersion[] }> {
  const db = client();
  const { data: apk, error: apkError } = await db.from('apks')
    .select('*, latest_version:apk_versions!apks_latest_version_id_fkey(*)')
    .eq('id', id).maybeSingle();
  throwIfError(apkError);
  if (!apk) throw new Error('APK not found.');
  const { data: versions, error: versionsError } = await db.from('apk_versions').select('*')
    .eq('apk_id', id).order('release_date', { ascending: false }).order('created_at', { ascending: false });
  throwIfError(versionsError);
  return { apk: apk as ApkWithLatest, versions: (versions || []) as ApkVersion[] };
}
export interface ApkDownloadLog {
  id: string;
  visitor_name: string;
  apk_id: string;
  version_id: string;
  source: 'file' | 'drive';
  created_at: string;
  apk?: { name: string } | null;
  version?: { version_number: string } | null;
}
export async function recordApkDownload(input: { visitor_name: string; apk_id: string; version_id: string; source: 'file' | 'drive' }): Promise<void> {
  const { error } = await client().from('apk_download_logs').insert({
    visitor_name: input.visitor_name.trim(),
    apk_id: input.apk_id,
    version_id: input.version_id,
    source: input.source,
  });
  throwIfError(error);
}
export async function getApkDownloadLogs(): Promise<ApkDownloadLog[]> {
  await requireAdmin();
  const { data, error } = await client().from('apk_download_logs')
    .select('id,visitor_name,apk_id,version_id,source,created_at,apk:apks(name),version:apk_versions(version_number)')
    .order('created_at', { ascending: false }).limit(1000);
  throwIfError(error);
  return (data || []) as unknown as ApkDownloadLog[];
}
export async function incrementDownloadCount(versionId: string): Promise<{ version: ApkVersion; total_downloads: number }> {
  const db = client();
  // The database trigger always increments by exactly one, regardless of the submitted value.
  const { data: version, error } = await db.from('apk_versions')
    .update({ download_count: 0 })
    .eq('id', versionId)
    .eq('is_published', true)
    .select('*')
    .single();
  throwIfError(error);
  const { data: apk, error: apkError } = await db.from('apks')
    .select('total_downloads')
    .eq('id', version.apk_id)
    .single();
  throwIfError(apkError);
  return { version: version as ApkVersion, total_downloads: Number(apk.total_downloads || 0) };
}
export async function submitApkRequest(input: SubmitRequestInput): Promise<void> {
  // Public visitors may INSERT requests, but must not SELECT the requests table.
  // Avoid .select() here: PostgREST would require anon SELECT permission and expose private requests.
  const { error } = await client().from('apk_requests').insert({
    app_name: input.app_name.trim(), category: input.category?.trim() || null,
    store_link: input.store_link?.trim() || null, notes: input.notes?.trim() || null,
  });
  throwIfError(error);
}
export async function analyzeWithHighThinking(params: { query: string; context?: string; mode?: 'public-advisor' | 'admin-triage' }): Promise<{ answer: string; model: string; thinkingLevel: string }> {
  const { data: sessionData } = await client().auth.getSession();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (sessionData.session?.access_token) headers.Authorization = 'Bearer ' + sessionData.session.access_token;
  const response = await fetch('/api/ai/analyze', { method: 'POST', headers, body: JSON.stringify(params) });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload?.error || 'AI analysis is currently unavailable.');
  return payload as { answer: string; model: string; thinkingLevel: string };
}
export async function getAuthSession(): Promise<{ authenticated: boolean; user: AdminUser | null }> {
  const db = client();
  const { data, error } = await db.auth.getSession();
  throwIfError(error);
  const user = data.session?.user;
  if (!user) return { authenticated: false, user: null };
  const { data: admin, error: adminError } = await db.from('admin_users').select('role').eq('user_id', user.id).maybeSingle();
  throwIfError(adminError);
  if (admin?.role !== 'admin') {
    await db.auth.signOut();
    return { authenticated: false, user: null };
  }
  return { authenticated: true, user: toAdminUser(user) };
}
export async function signInWithPassword(email: string, password: string): Promise<{ authenticated: boolean; user: AdminUser }> {
  const db = client();
  const { data, error } = await db.auth.signInWithPassword({ email: email.trim(), password });
  throwIfError(error);
  if (!data.user) throw new Error('Invalid credentials. Please try again.');
  const { data: admin, error: adminError } = await db.from('admin_users').select('role').eq('user_id', data.user.id).maybeSingle();
  if (adminError) {
    await db.auth.signOut();
    throw new Error('Login succeeded, but administrator access could not be checked. Database says: ' + adminError.message);
  }
  if (admin?.role !== 'admin') {
    await db.auth.signOut();
    throw new Error('Your email and password are correct, but this account is not registered as an administrator yet. Add this user to public.admin_users in Supabase, then sign in again.');
  }
  return { authenticated: true, user: toAdminUser(data.user) };
}
export async function signOutAdmin(): Promise<void> {
  const { error } = await client().auth.signOut();
  throwIfError(error);
}
export async function getDashboardStats(): Promise<DashboardStats> {
  await requireAdmin();
  const db = client();
  const [apksResult, requestsResult, versionsResult] = await Promise.all([
    db.from('apks').select('total_downloads', { count: 'exact' }),
    db.from('apk_requests').select('status'),
    db.from('apk_versions').select('file_url,file_size_mb'),
  ]);
  throwIfError(apksResult.error); throwIfError(requestsResult.error); throwIfError(versionsResult.error);
  return {
    totalApks: apksResult.count || 0,
    totalDownloads: (apksResult.data || []).reduce((sum, row) => sum + Number(row.total_downloads || 0), 0),
    pendingRequests: (requestsResult.data || []).filter((row) => row.status === 'new').length,
    storageUsedMb: Math.round((versionsResult.data || []).reduce((sum, row) => sum + (row.file_url ? Number(row.file_size_mb || 0) : 0), 0)),
    storageLimitMb: 1024,
  };
}
export async function getAllApks(): Promise<ApkWithLatest[]> {
  await requireAdmin();
  const { data, error } = await client().from('apks')
    .select('*, latest_version:apk_versions!apks_latest_version_id_fkey(*)')
    .order('created_at', { ascending: false });
  throwIfError(error);
  return (data || []) as ApkWithLatest[];
}
export async function createApk(input: CreateApkInput): Promise<ApkWithLatest> {
  await requireAdmin();
  if (!input.file_url && !input.drive_url) throw new Error('Add an APK file or a Google Drive link before saving.');
  const db = client();
  const { data: apk, error: apkError } = await db.from('apks').insert({
    name: input.name.trim(), developer: input.developer?.trim() || 'Independent Developer',
    description: input.description.trim(), short_description: input.short_description?.trim() || '',
    category: input.category, tags: input.tags || [], icon_url: input.icon_url || null,
    icon_storage_path: input.icon_storage_path || null, is_published: input.is_published,
  }).select('*').single();
  throwIfError(apkError);
  const { data: version, error: versionError } = await db.from('apk_versions').insert({
    apk_id: apk.id, version_number: input.version_number.trim(),
    file_url: input.file_url || null, storage_path: input.storage_path || null, file_name: input.file_name || null,
    drive_url: input.drive_url || null, download_type: resolveDownloadType(input.file_url, input.drive_url),
    file_size_mb: input.file_size_mb ?? null, changelog: input.changelog || null,
    is_latest: true, is_published: true,
  }).select('*').single();
  if (versionError) {
    await db.from('apks').delete().eq('id', apk.id);
    throw new Error(versionError.message);
  }
  const { error: linkError } = await db.from('apks').update({ latest_version_id: version.id }).eq('id', apk.id);
  throwIfError(linkError);
  return (await getApkById(apk.id)).apk;
}
export async function updateApk(id: string, input: UpdateApkInput): Promise<ApkWithLatest> {
  await requireAdmin();
  const db = client();
  const { data: current, error: currentError } = await db.from('apks').select('latest_version_id').eq('id', id).single();
  throwIfError(currentError);
  const { version_number, file_url, storage_path, file_name, drive_url, file_size_mb, changelog, ...apkFields } = input;
  if (Object.keys(apkFields).length > 0) {
    const { error } = await db.from('apks').update(apkFields).eq('id', id);
    throwIfError(error);
  }
  const hasVersionChanges = version_number !== undefined || file_url !== undefined || storage_path !== undefined ||
    file_name !== undefined || drive_url !== undefined || file_size_mb !== undefined || changelog !== undefined;
  if (hasVersionChanges) {
    const versionFields: Record<string, unknown> = {};
    if (version_number !== undefined) versionFields.version_number = version_number.trim();
    if (file_url !== undefined) versionFields.file_url = file_url;
    if (storage_path !== undefined) versionFields.storage_path = storage_path;
    if (file_name !== undefined) versionFields.file_name = file_name;
    if (drive_url !== undefined) versionFields.drive_url = drive_url;
    if (file_size_mb !== undefined) versionFields.file_size_mb = file_size_mb;
    if (changelog !== undefined) versionFields.changelog = changelog;
    if (current.latest_version_id) {
      const { data: existing, error: existingError } = await db.from('apk_versions').select('file_url,drive_url').eq('id', current.latest_version_id).single();
      throwIfError(existingError);
      const { error } = await db.from('apk_versions').update({
        ...versionFields,
        download_type: resolveDownloadType(file_url === undefined ? existing.file_url : file_url, drive_url === undefined ? existing.drive_url : drive_url),
      }).eq('id', current.latest_version_id);
      throwIfError(error);
    } else {
      if (!version_number || (!file_url && !drive_url)) throw new Error('This APK has no version yet. Add a version number and a file or Drive link.');
      const { data: version, error } = await db.from('apk_versions').insert({
        apk_id: id, version_number: version_number.trim(), file_url: file_url || null,
        storage_path: storage_path || null, file_name: file_name || null, drive_url: drive_url || null,
        download_type: resolveDownloadType(file_url, drive_url), file_size_mb: file_size_mb ?? null,
        changelog: changelog || null, is_latest: true, is_published: true,
      }).select('id').single();
      throwIfError(error);
      const { error: linkError } = await db.from('apks').update({ latest_version_id: version.id }).eq('id', id);
      throwIfError(linkError);
    }
  }
  return (await getApkById(id)).apk;
}
export async function deleteApk(id: string): Promise<void> {
  await requireAdmin();
  const db = client();
  const { data: apk, error: apkError } = await db.from('apks').select('icon_storage_path').eq('id', id).single();
  throwIfError(apkError);
  const { data: versions, error: versionsError } = await db.from('apk_versions').select('storage_path').eq('apk_id', id);
  throwIfError(versionsError);
  const paths = [
    ...(versions || []).map((row) => row.storage_path).filter((path): path is string => Boolean(path)),
    ...(apk.icon_storage_path ? [apk.icon_storage_path] : []),
  ];
  const { error } = await db.from('apks').delete().eq('id', id);
  throwIfError(error);
  if (paths.length > 0) {
    const { error: storageError } = await db.storage.from('apk-files').remove(paths);
    if (storageError) console.warn('APK deleted, but some storage objects could not be removed:', storageError.message);
  }
}
export async function createVersion(apkId: string, input: Omit<CreateVersionInput, 'apk_id'>): Promise<ApkVersion> {
  await requireAdmin();
  if (!input.file_url && !input.drive_url) throw new Error('Add an APK file or a Google Drive link before saving the version.');
  const db = client();
  const { data: version, error } = await db.from('apk_versions').insert({
    apk_id: apkId, version_number: input.version_number.trim(), file_url: input.file_url || null,
    storage_path: input.storage_path || null, file_name: input.file_name || null, drive_url: input.drive_url || null,
    download_type: resolveDownloadType(input.file_url, input.drive_url), file_size_mb: input.file_size_mb ?? null,
    changelog: input.changelog || null, is_latest: input.is_latest, is_published: true,
  }).select('*').single();
  throwIfError(error);
  if (input.is_latest) {
    const { error: linkError } = await db.from('apks').update({ latest_version_id: version.id }).eq('id', apkId);
    throwIfError(linkError);
  }
  return version as ApkVersion;
}
export async function updateVersion(versionId: string, input: UpdateVersionInput): Promise<ApkVersion> {
  await requireAdmin();
  const db = client();
  const { data: current, error: currentError } = await db.from('apk_versions').select('id,apk_id,is_latest').eq('id', versionId).single();
  throwIfError(currentError);
  const updateFields: Record<string, unknown> = { ...input };
  if (input.version_number !== undefined) updateFields.version_number = input.version_number.trim();
  if (input.file_url !== undefined || input.drive_url !== undefined) {
    const { data: existingFile, error: fileError } = await db.from('apk_versions').select('file_url,drive_url').eq('id', versionId).single();
    throwIfError(fileError);
    updateFields.download_type = resolveDownloadType(
      input.file_url === undefined ? existingFile.file_url : input.file_url,
      input.drive_url === undefined ? existingFile.drive_url : input.drive_url,
    );
  }
  const { data: updated, error } = await db.from('apk_versions').update(updateFields).eq('id', versionId).select('*').single();
  throwIfError(error);
  if (input.is_latest === true) {
    const { error: linkError } = await db.from('apks').update({ latest_version_id: versionId }).eq('id', current.apk_id);
    throwIfError(linkError);
  } else if (input.is_latest === false && current.is_latest) {
    const { data: next, error: nextError } = await db.from('apk_versions').select('id').eq('apk_id', current.apk_id)
      .order('release_date', { ascending: false }).order('created_at', { ascending: false }).limit(1).maybeSingle();
    throwIfError(nextError);
    if (next) {
      const { error: latestError } = await db.from('apk_versions').update({ is_latest: true }).eq('id', next.id);
      throwIfError(latestError);
    }
    const { error: linkError } = await db.from('apks').update({ latest_version_id: next?.id || null }).eq('id', current.apk_id);
    throwIfError(linkError);
  }
  return updated as ApkVersion;
}
export async function deleteVersion(versionId: string): Promise<void> {
  await requireAdmin();
  const db = client();
  const { data: current, error: currentError } = await db.from('apk_versions').select('apk_id,is_latest,storage_path').eq('id', versionId).single();
  throwIfError(currentError);
  const { error } = await db.from('apk_versions').delete().eq('id', versionId);
  throwIfError(error);
  if (current.storage_path) {
    const { error: storageError } = await db.storage.from('apk-files').remove([current.storage_path]);
    if (storageError) console.warn('Version deleted, but its storage object could not be removed:', storageError.message);
  }
  if (current.is_latest) {
    const { data: next, error: nextError } = await db.from('apk_versions').select('id').eq('apk_id', current.apk_id)
      .order('release_date', { ascending: false }).order('created_at', { ascending: false }).limit(1).maybeSingle();
    throwIfError(nextError);
    if (next) {
      const { error: latestError } = await db.from('apk_versions').update({ is_latest: true }).eq('id', next.id);
      throwIfError(latestError);
    }
    const { error: linkError } = await db.from('apks').update({ latest_version_id: next?.id || null }).eq('id', current.apk_id);
    throwIfError(linkError);
  }
}
export async function getAllRequests(): Promise<ApkRequest[]> {
  await requireAdmin();
  const { data, error } = await client().from('apk_requests').select('*').order('created_at', { ascending: false });
  throwIfError(error);
  return (data || []) as ApkRequest[];
}
export async function updateRequestStatus(id: string, status: 'new' | 'reviewed'): Promise<ApkRequest> {
  await requireAdmin();
  const { data, error } = await client().from('apk_requests').update({ status }).eq('id', id).select('*').single();
  throwIfError(error);
  return data as ApkRequest;
}
export async function deleteRequest(id: string): Promise<void> {
  await requireAdmin();
  const { error } = await client().from('apk_requests').delete().eq('id', id);
  throwIfError(error);
}
export async function bulkDeleteRequests(ids: string[]): Promise<number> {
  await requireAdmin();
  if (ids.length === 0) return 0;
  const { data, error } = await client().from('apk_requests').delete().in('id', ids).select('id');
  throwIfError(error);
  return data?.length || 0;
}

export function uploadApkFile(file: File, onProgress: (pct: number) => void): {
  promise: Promise<{ file_url: string; storage_path: string; file_name: string; file_size_mb: number }>;
  abort: () => void;
} {
  const controller = new AbortController();
  const promise = (async () => {
    await requireAdmin();
    if (file.size > 50 * 1024 * 1024) throw new Error('This Supabase project is on the Free plan, which allows APK files up to 50 MB. This file is ' + (file.size / (1024 * 1024)).toFixed(1) + ' MB. Use an APK under 50 MB or upgrade the Supabase project to Pro for larger APK uploads.');
    const db = client();
    const { data: sessionData, error: sessionError } = await db.auth.getSession();
    throwIfError(sessionError);
    const accessToken = sessionData.session?.access_token;
    if (!accessToken) throw new Error('Please sign in before uploading an APK.');

    const storagePath = 'apks/' + crypto.randomUUID() + '/' + safeFileName(file.name);
    const projectUrl = import.meta.env.VITE_SUPABASE_URL as string;
    if (!projectUrl) throw new Error('Supabase URL is missing from the website configuration.');
    const parsedUrl = new URL(projectUrl);
    const storageOrigin = parsedUrl.hostname.endsWith('.supabase.co')
      ? 'https://' + parsedUrl.hostname.replace('.supabase.co', '.storage.supabase.co')
      : parsedUrl.origin;
    const endpoint = storageOrigin + '/storage/v1/upload/resumable';
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
    const authHeaders = {
      apikey: anonKey,
      Authorization: 'Bearer ' + accessToken,
      'Tus-Resumable': '1.0.0',
    };
    const encodeMetadata = (value: string) => {
      const bytes = new TextEncoder().encode(value);
      let binary = '';
      bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
      return btoa(binary);
    };
    const metadata = [
      ['bucketName', 'apk-files'],
      ['objectName', storagePath],
      ['contentType', 'application/vnd.android.package-archive'],
      ['cacheControl', '3600'],
    ].map(([key, value]) => key + ' ' + encodeMetadata(value)).join(',');

    onProgress(0);
    const createResponse = await fetch(endpoint, {
      method: 'POST',
      headers: {
        ...authHeaders,
        'Upload-Length': String(file.size),
        'Upload-Metadata': metadata,
        'x-upsert': 'false',
      },
      signal: controller.signal,
    });
    if (!createResponse.ok) {
      const detail = await createResponse.text().catch(() => '');
      throw new Error('Supabase could not start the resumable APK upload (' + createResponse.status + '): ' + (detail || createResponse.statusText));
    }
    const location = createResponse.headers.get('Location');
    if (!location) throw new Error('Supabase started the upload but did not return an upload URL.');
    const uploadUrl = new URL(location, endpoint).toString();
    const chunkSize = 6 * 1024 * 1024;
    let offset = 0;
    while (offset < file.size) {
      if (controller.signal.aborted) throw new Error('Upload cancelled.');
      const chunk = file.slice(offset, Math.min(offset + chunkSize, file.size));
      try {
        const response = await fetch(uploadUrl, {
          method: 'PATCH',
          headers: {
            ...authHeaders,
            'Upload-Offset': String(offset),
            'Content-Type': 'application/offset+octet-stream',
          },
          body: chunk,
          signal: controller.signal,
        });
        if (!response.ok) {
          const detail = await response.text().catch(() => '');
          throw new Error('Supabase rejected an APK upload chunk (' + response.status + '): ' + (detail || response.statusText));
        }
        const nextOffset = Number(response.headers.get('Upload-Offset'));
        offset = Number.isFinite(nextOffset) && nextOffset > offset ? nextOffset : offset + chunk.size;
      } catch (error) {
        if (controller.signal.aborted) throw new Error('Upload cancelled.');
        if (error instanceof Error && error.message.startsWith('Supabase rejected an APK upload chunk')) throw error;
        // A connection can drop after the server accepted a chunk. Ask the server
        // for its committed offset before retrying, so bytes are never duplicated.
        const head = await fetch(uploadUrl, {
          method: 'HEAD',
          headers: authHeaders,
          signal: controller.signal,
        });
        if (!head.ok) throw error;
        const committedOffset = Number(head.headers.get('Upload-Offset'));
        if (!Number.isFinite(committedOffset) || committedOffset < offset || committedOffset > file.size) throw error;
        if (committedOffset === offset) throw new Error('Network interrupted during APK upload. Please retry on a stable connection.');
        offset = committedOffset;
      }
      onProgress(Math.min(99, Math.round((offset / file.size) * 100)));
    }
    onProgress(100);
    return {
      file_url: publicFileUrl(storagePath),
      storage_path: storagePath,
      file_name: file.name,
      file_size_mb: Math.max(0.1, Number((file.size / (1024 * 1024)).toFixed(2))),
    };
  })();
  return { promise, abort: () => controller.abort() };
}
export async function uploadIconFile(file: File): Promise<{ icon_url: string; icon_storage_path: string }> {
  await requireAdmin();
  if (!file.type.startsWith('image/')) throw new Error('Choose a PNG, JPG, or WebP image.');
  if (file.size > 5 * 1024 * 1024) throw new Error('App icons must be 5 MB or smaller.');
  const storagePath = 'icons/' + crypto.randomUUID() + '/' + safeFileName(file.name);
  const { error } = await client().storage.from('apk-files').upload(storagePath, file, {
    cacheControl: '3600', contentType: file.type, upsert: false,
  });
  throwIfError(error);
  return { icon_url: publicFileUrl(storagePath), icon_storage_path: storagePath };
}
export async function deleteStorageFile(path: string): Promise<void> {
  await requireAdmin();
  const { error } = await client().storage.from('apk-files').remove([path]);
  throwIfError(error);
}

export interface SiteSettings {
  site_name: string;
  tagline: string;
  description: string;
  logo_url: string | null;
  accent_color: string;
  footer_text: string;
  show_requests: boolean;
}
const DEFAULT_SITE_SETTINGS: SiteSettings = {
  site_name: 'Uakasha APK Hub',
  tagline: 'Download Trusted APKs — Fast & Free',
  description: 'Browse our curated collection of APKs. Always updated, always safe.',
  logo_url: null,
  accent_color: '#2563eb',
  footer_text: '© 2025 Uakasha APK Hub',
  show_requests: true,
};
export async function getSiteSettings(): Promise<SiteSettings> {
  const { data, error } = await client().from('site_settings').select('site_name,tagline,description,logo_url,accent_color,footer_text,show_requests').eq('id', true).maybeSingle();
  if (error) {
    console.warn('Could not load site settings:', error.message);
    return DEFAULT_SITE_SETTINGS;
  }
  return { ...DEFAULT_SITE_SETTINGS, ...(data || {}) } as SiteSettings;
}
export async function updateSiteSettings(input: SiteSettings): Promise<SiteSettings> {
  await requireAdmin();
  const { data, error } = await client().from('site_settings')
    .update({
      site_name: input.site_name.trim(),
      tagline: input.tagline.trim(),
      description: input.description.trim(),
      logo_url: input.logo_url || null,
      accent_color: input.accent_color,
      footer_text: input.footer_text.trim(),
      show_requests: input.show_requests,
      updated_at: new Date().toISOString(),
    })
    .eq('id', true)
    .select('site_name,tagline,description,logo_url,accent_color,footer_text,show_requests')
    .single();
  throwIfError(error);
  return data as SiteSettings;
}
export async function uploadSiteLogo(file: File): Promise<string> {
  await requireAdmin();
  if (!file.type.startsWith('image/')) throw new Error('Choose a PNG, JPG, SVG, or WebP logo image.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Logo images must be 5 MB or smaller.');
  const extension = (file.name.split('.').pop() || 'png').replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'png';
  const path = 'branding/' + crypto.randomUUID() + '.' + extension;
  const { error } = await client().storage.from('apk-files').upload(path, file, {
    cacheControl: '3600', contentType: file.type, upsert: false,
  });
  throwIfError(error);
  return publicFileUrl(path);
}
