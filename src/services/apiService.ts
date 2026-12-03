import type {
  AdminUser,
  AiAnalysisResponse,
  ApkRequest,
  ApkVersion,
  ApkWithLatest,
  CreateApkInput,
  CreateVersionInput,
  DashboardStats,
  SubmitRequestInput,
  UpdateApkInput,
  UpdateVersionInput,
} from '../types';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    ...init,
    headers: {
      ...(init?.body && !(init.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...init?.headers,
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

// Public APK operations
export async function getPublishedApks(): Promise<ApkWithLatest[]> {
  const data = await requestJson<{ apks: ApkWithLatest[] }>('/api/apks');
  return data.apks;
}

export async function getApkById(
  id: string,
): Promise<{ apk: ApkWithLatest; versions: ApkVersion[] }> {
  return requestJson<{ apk: ApkWithLatest; versions: ApkVersion[] }>(
    `/api/apks/${encodeURIComponent(id)}`,
  );
}

export async function incrementDownloadCount(
  versionId: string,
): Promise<{ version: ApkVersion; total_downloads: number }> {
  return requestJson<{ version: ApkVersion; total_downloads: number }>(
    `/api/versions/${encodeURIComponent(versionId)}/download`,
    { method: 'POST' },
  );
}

export async function submitApkRequest(input: SubmitRequestInput): Promise<ApkRequest> {
  const data = await requestJson<{ request: ApkRequest }>('/api/requests', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.request;
}

export async function analyzeWithHighThinking(params: {
  query: string;
  context?: string;
  mode?: 'public-advisor' | 'admin-triage';
}): Promise<AiAnalysisResponse> {
  return requestJson<AiAnalysisResponse>('/api/ai/analyze', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

// Auth
export async function getAuthSession(): Promise<{
  authenticated: boolean;
  user: AdminUser | null;
}> {
  return requestJson<{ authenticated: boolean; user: AdminUser | null }>('/api/auth/session');
}

export async function signInWithPassword(
  email: string,
  password: string,
): Promise<{ authenticated: boolean; user: AdminUser }> {
  return requestJson<{ authenticated: boolean; user: AdminUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function signInWithGoogleToken(
  accessToken: string,
): Promise<{ authenticated: boolean; user: AdminUser }> {
  return requestJson<{ authenticated: boolean; user: AdminUser }>('/api/auth/google-session', {
    method: 'POST',
    body: JSON.stringify({ accessToken }),
  });
}

export async function signOutAdmin(): Promise<void> {
  await requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
}

// Admin operations
export async function getDashboardStats(): Promise<DashboardStats> {
  const data = await requestJson<{ stats: DashboardStats }>('/api/admin/stats');
  return data.stats;
}

export async function getAllApks(): Promise<ApkWithLatest[]> {
  const data = await requestJson<{ apks: ApkWithLatest[] }>('/api/admin/apks');
  return data.apks;
}

export async function createApk(input: CreateApkInput): Promise<ApkWithLatest> {
  const data = await requestJson<{ apk: ApkWithLatest }>('/api/admin/apks', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.apk;
}

export async function updateApk(id: string, input: UpdateApkInput): Promise<ApkWithLatest> {
  const data = await requestJson<{ apk: ApkWithLatest }>(
    `/api/admin/apks/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    },
  );
  return data.apk;
}

export async function deleteApk(id: string): Promise<void> {
  await requestJson<{ ok: boolean }>(`/api/admin/apks/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function createVersion(
  apkId: string,
  input: Omit<CreateVersionInput, 'apk_id'>,
): Promise<ApkVersion> {
  const data = await requestJson<{ version: ApkVersion }>(
    `/api/admin/apks/${encodeURIComponent(apkId)}/versions`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
  return data.version;
}

export async function updateVersion(
  versionId: string,
  input: UpdateVersionInput,
): Promise<ApkVersion> {
  const data = await requestJson<{ version: ApkVersion }>(
    `/api/admin/versions/${encodeURIComponent(versionId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    },
  );
  return data.version;
}

export async function deleteVersion(versionId: string): Promise<void> {
  await requestJson<{ ok: boolean }>(`/api/admin/versions/${encodeURIComponent(versionId)}`, {
    method: 'DELETE',
  });
}

export function uploadApkFile(
  file: File,
  onProgress: (pct: number) => void,
): { promise: Promise<{ file_url: string; storage_path: string; file_name: string; file_size_mb: number }>; abort: () => void } {
  const xhr = new XMLHttpRequest();

  const promise = new Promise<{
    file_url: string;
    storage_path: string;
    file_name: string;
    file_size_mb: number;
  }>((resolve, reject) => {
    const formData = new FormData();
    formData.append('file', file);

    xhr.open('POST', '/api/admin/upload/apk');
    xhr.withCredentials = true;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      const parsed = (() => {
        try {
          return JSON.parse(xhr.responseText);
        } catch {
          return {};
        }
      })();
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(parsed);
      } else {
        reject(new Error(parsed?.error || `Upload failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during APK upload.'));
    xhr.onabort = () => reject(new Error('Upload cancelled.'));
    xhr.send(formData);
  });

  return {
    promise,
    abort: () => xhr.abort(),
  };
}

export async function uploadIconFile(
  file: File,
): Promise<{ icon_url: string; icon_storage_path: string }> {
  const formData = new FormData();
  formData.append('file', file);
  return requestJson<{ icon_url: string; icon_storage_path: string }>('/api/admin/upload/icon', {
    method: 'POST',
    body: formData,
  });
}

export async function getAllRequests(): Promise<ApkRequest[]> {
  const data = await requestJson<{ requests: ApkRequest[] }>('/api/admin/requests');
  return data.requests;
}

export async function updateRequestStatus(
  id: string,
  status: 'new' | 'reviewed',
): Promise<ApkRequest> {
  const data = await requestJson<{ request: ApkRequest }>(
    `/api/admin/requests/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
  );
  return data.request;
}

export async function deleteRequest(id: string): Promise<void> {
  await requestJson<{ ok: boolean }>(`/api/admin/requests/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function bulkDeleteRequests(ids: string[]): Promise<number> {
  const data = await requestJson<{ deleted: number }>('/api/admin/requests/bulk-delete', {
    method: 'POST',
    body: JSON.stringify({ ids }),
  });
  return data.deleted;
}
