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
      const { data: existing, error: existingError } = await db.from('apk_versions').select('file_url,drive_url,storage_path').eq('id', current.latest_version_id).single();
      throwIfError(existingError);
      const { error } = await db.from('apk_versions').update({
        ...versionFields,
        download_type: resolveDownloadType(file_url === undefined ? existing.file_url : file_url, drive_url === undefined ? existing.drive_url : drive_url),
      }).eq('id', current.latest_version_id);
      throwIfError(error);
      if (storage_path !== undefined && existing.storage_path && existing.storage_path !== storage_path) {
        try { await deleteApkStorageObject(existing.storage_path); }
        catch (storageError) { console.warn('APK metadata updated, but the previous file could not be removed:', storageError); }
      }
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
  const apkPaths = (versions || []).map((row) => row.storage_path).filter((path): path is string => Boolean(path));
  const r2Paths = apkPaths.filter((path) => path.startsWith('r2:'));
  const supabasePaths = [
    ...apkPaths.filter((path) => !path.startsWith('r2:')),
    ...(apk.icon_storage_path ? [apk.icon_storage_path] : []),
  ];
  const { error } = await db.from('apks').delete().eq('id', id);
  throwIfError(error);
  for (const path of r2Paths) {
    try { await deleteApkStorageObject(path); }
    catch (storageError) { console.warn('APK deleted, but an R2 object could not be removed:', storageError); }
  }
  if (supabasePaths.length > 0) {
    const { error: storageError } = await db.storage.from('apk-files').remove(supabasePaths);
    if (storageError) console.warn('APK deleted, but some Supabase storage objects could not be removed:', storageError.message);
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
  const { data: current, error: currentError } = await db.from('apk_versions').select('id,apk_id,is_latest,storage_path').eq('id', versionId).single();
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
  if (input.storage_path !== undefined && current.storage_path && current.storage_path !== input.storage_path) {
    const { count: references, error: referencesError } = await db.from('apk_versions')
      .select('id', { count: 'exact', head: true }).eq('storage_path', current.storage_path);
    throwIfError(referencesError);
    if (!references) {
      try { await deleteApkStorageObject(current.storage_path); }
      catch (storageError) { console.warn('Version updated, but the previous file could not be removed:', storageError); }
    }
  }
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
    const { count: references, error: referencesError } = await db.from('apk_versions')
      .select('id', { count: 'exact', head: true }).eq('storage_path', current.storage_path);
    throwIfError(referencesError);
    if (!references) {
      try { await deleteApkStorageObject(current.storage_path); }
      catch (storageError) { console.warn('Version deleted, but its storage object could not be removed:', storageError); }
    }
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

export function uploadApkFile(file: File, onProgress: (pct: number) => void, existingStoragePath?: string | null): {
  promise: Promise<{ file_url: string; storage_path: string; file_name: string; file_size_mb: number }>;
  abort: () => void;
} {
  const controller = new AbortController();
  const promise = (async () => {
    await requireAdmin();
    const maxSize = 500 * 1024 * 1024 * 1024;
    if (file.size > maxSize) throw new Error('APK files can be up to 500 GB. This file is ' + (file.size / (1024 * 1024 * 1024)).toFixed(2) + ' GB.');
    const db = client();
    const { data: sessionData, error: sessionError } = await db.auth.getSession();
    throwIfError(sessionError);
    const accessToken = sessionData.session?.access_token;
    if (!accessToken) throw new Error('Please sign in before uploading an APK.');

    // Reuse the same per-app R2 key when replacing an existing R2-hosted APK.
    // R2 atomically replaces the previous object when multipart completion succeeds.
    const existingKey = existingStoragePath?.startsWith('r2:') ? existingStoragePath.slice(3) : null;
    const key = existingKey || 'apks/' + crypto.randomUUID() + '/current.apk';
    const endpoint = '/api/r2/multipart';
    const authHeaders = { Authorization: 'Bearer ' + accessToken };
    const jsonRequest = async (action: string, payload: Record<string, unknown>) => {
      const response = await fetch(endpoint + '?action=' + encodeURIComponent(action), {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const result = await response.json().catch(() => ({})) as { error?: string; uploadId?: string; etag?: string; partNumber?: number };
      if (!response.ok) throw new Error(result.error || 'R2 ' + action + ' failed (' + response.status + ').');
      return result;
    };

    const chunkSize = 64 * 1024 * 1024;
    const totalParts = Math.ceil(file.size / chunkSize);
    if (totalParts > 10000) throw new Error('This APK is too large for the configured multipart upload limit.');
    onProgress(0);
    let uploadId: string | null = null;
    try {
      const created = await jsonRequest('create', { key, fileName: file.name });
      uploadId = created.uploadId || null;
      if (!uploadId) throw new Error('R2 did not return a multipart upload ID.');

      const parts: Array<{ partNumber: number; etag: string }> = [];
      for (let partNumber = 1; partNumber <= totalParts; partNumber += 1) {
        if (controller.signal.aborted) throw new Error('Upload cancelled.');
        const start = (partNumber - 1) * chunkSize;
        const chunk = file.slice(start, Math.min(start + chunkSize, file.size));
        const partUrl = endpoint + '?action=part&key=' + encodeURIComponent(key) +
          '&uploadId=' + encodeURIComponent(uploadId) + '&partNumber=' + partNumber;
        let uploaded: { etag?: string; partNumber?: number } | null = null;
        let lastError: unknown = null;
        for (let attempt = 1; attempt <= 3 && !uploaded; attempt += 1) {
          try {
            const response = await fetch(partUrl, {
              method: 'POST',
              headers: { ...authHeaders, 'Content-Type': 'application/octet-stream' },
              body: chunk,
              signal: controller.signal,
            });
            const result = await response.json().catch(() => ({})) as { error?: string; etag?: string; partNumber?: number };
            if (!response.ok) throw new Error(result.error || 'R2 rejected upload part ' + partNumber + ' (' + response.status + ').');
            if (!result.etag) throw new Error('R2 did not confirm upload part ' + partNumber + '.');
            uploaded = result;
          } catch (error) {
            lastError = error;
            if (controller.signal.aborted) throw new Error('Upload cancelled.');
            if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 700 * attempt));
          }
        }
        if (!uploaded?.etag) throw lastError instanceof Error ? lastError : new Error('Could not upload APK part ' + partNumber + '.');
        parts.push({ partNumber, etag: uploaded.etag });
        onProgress(Math.min(99, Math.round((partNumber / totalParts) * 100)));
      }

      await jsonRequest('complete', { key, uploadId, parts });
      onProgress(100);
      return {
        file_url: '/api/r2/file?key=' + encodeURIComponent(key),
        storage_path: 'r2:' + key,
        file_name: file.name,
        file_size_mb: Math.max(0.1, Number((file.size / (1024 * 1024)).toFixed(2))),
      };
    } catch (error) {
      if (uploadId) {
        try {
          const abortResponse = await fetch(endpoint + '?action=abort', {
            method: 'POST',
            headers: { ...authHeaders, 'Content-Type': 'application/json' },
            body: JSON.stringify({ key, uploadId }),
          });
          if (!abortResponse.ok) console.warn('R2 multipart upload cleanup did not complete.');
        } catch {
          console.warn('R2 multipart upload cleanup could not reach the server.');
        }
      }
      throw error;
    }
  })();
  return { promise, abort: () => controller.abort() };
}
async function deleteApkStorageObject(storagePath: string): Promise<void> {
  if (storagePath.startsWith('r2:')) {
    const { data: sessionData, error: sessionError } = await client().auth.getSession();
    throwIfError(sessionError);
    const accessToken = sessionData.session?.access_token;
    if (!accessToken) throw new Error('Please sign in before deleting an APK file.');
    const response = await fetch('/api/r2/multipart?action=delete', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + accessToken, 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: storagePath.slice(3) }),
    });
    const result = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) throw new Error(result.error || 'Could not delete the APK from R2.');
    return;
  }
  const { error } = await client().storage.from('apk-files').remove([storagePath]);
  throwIfError(error);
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
