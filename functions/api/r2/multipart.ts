interface R2ObjectBucket {
  createMultipartUpload(key: string, options?: {
    httpMetadata?: { contentType?: string; cacheControl?: string };
    customMetadata?: Record<string, string>;
  }): Promise<R2MultipartUpload>;
  resumeMultipartUpload(key: string, uploadId: string): R2MultipartUpload;
  delete(key: string): Promise<void>;
}
interface R2MultipartUpload {
  uploadId: string;
  uploadPart(partNumber: number, value: ReadableStream | ArrayBuffer | ArrayBufferView | Blob | string): Promise<{ partNumber: number; etag: string }>;
  complete(parts: Array<{ partNumber: number; etag: string }>): Promise<unknown>;
  abort(): Promise<void>;
}
interface Env {
  APK_BUCKET?: R2ObjectBucket;
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
}
type UploadedPart = { partNumber: number; etag: string };

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}
function validKey(value: unknown): value is string {
  return typeof value === 'string' &&
    /^apks\/[a-zA-Z0-9_-]{8,80}\/current\.apk$/.test(value);
}
async function isAdmin(request: Request, env: Env): Promise<boolean> {
  const authorization = request.headers.get('authorization') || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!token || !env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY) return false;
  const base = env.VITE_SUPABASE_URL.replace(/\/$/, '');
  const headers = { apikey: env.VITE_SUPABASE_ANON_KEY, authorization: 'Bearer ' + token };
  const userResponse = await fetch(base + '/auth/v1/user', { headers });
  if (!userResponse.ok) return false;
  const user = await userResponse.json() as { id?: string };
  if (!user.id) return false;
  const adminResponse = await fetch(
    base + '/rest/v1/admin_users?user_id=eq.' + encodeURIComponent(user.id) + '&select=role',
    { headers },
  );
  if (!adminResponse.ok) return false;
  const rows = await adminResponse.json() as Array<{ role?: string }>;
  return rows.some((row) => row.role === 'admin');
}

export async function onRequestPost({ request, env }: { request: Request; env: Env }): Promise<Response> {
  if (!(await isAdmin(request, env))) return json({ error: 'Administrator access is required.' }, 401);
  if (!env.APK_BUCKET) return json({ error: 'R2 storage is not configured. Enable R2 and bind APK_BUCKET to the Pages project.' }, 503);

  const url = new URL(request.url);
  const action = url.searchParams.get('action') || '';
  if (action === 'part') {
    const key = url.searchParams.get('key');
    const uploadId = url.searchParams.get('uploadId');
    const partNumber = Number(url.searchParams.get('partNumber'));
    if (!validKey(key) || !uploadId || !Number.isInteger(partNumber) || partNumber < 1 || partNumber > 10000 || !request.body) {
      return json({ error: 'Invalid multipart upload part request.' }, 400);
    }
    try {
      const upload = env.APK_BUCKET.resumeMultipartUpload(key, uploadId);
      const part = await upload.uploadPart(partNumber, request.body);
      return json({ partNumber: part.partNumber, etag: part.etag });
    } catch (error) {
      return json({ error: error instanceof Error ? error.message : 'Could not upload APK part.' }, 500);
    }
  }

  let input: { key?: unknown; uploadId?: unknown; fileName?: unknown; parts?: unknown };
  try {
    input = await request.json() as typeof input;
  } catch {
    return json({ error: 'Invalid JSON request.' }, 400);
  }
  if (!validKey(input.key)) return json({ error: 'Invalid APK storage key.' }, 400);

  try {
    if (action === 'create') {
      const fileName = typeof input.fileName === 'string' ? input.fileName.slice(0, 240) : 'download.apk';
      const upload = await env.APK_BUCKET.createMultipartUpload(input.key, {
        httpMetadata: {
          contentType: 'application/vnd.android.package-archive',
          cacheControl: 'public, max-age=3600',
        },
        customMetadata: { fileName },
      });
      return json({ uploadId: upload.uploadId, key: input.key });
    }
    if (action === 'complete') {
      if (typeof input.uploadId !== 'string' || !Array.isArray(input.parts) || input.parts.length < 1 || input.parts.length > 10000) {
        return json({ error: 'Invalid multipart completion request.' }, 400);
      }
      const parts = input.parts as UploadedPart[];
      const validParts = parts.every((part, index) =>
        Number.isInteger(part?.partNumber) && part.partNumber === index + 1 &&
        typeof part.etag === 'string' && part.etag.length > 0,
      );
      if (!validParts) return json({ error: 'Uploaded APK parts are incomplete or out of order.' }, 400);
      const upload = env.APK_BUCKET.resumeMultipartUpload(input.key, input.uploadId);
      await upload.complete(parts);
      return json({ key: input.key, complete: true });
    }
    if (action === 'abort') {
      if (typeof input.uploadId !== 'string') return json({ error: 'Missing upload ID.' }, 400);
      const upload = env.APK_BUCKET.resumeMultipartUpload(input.key, input.uploadId);
      await upload.abort();
      return json({ aborted: true });
    }
    if (action === 'delete') {
      await env.APK_BUCKET.delete(input.key);
      return json({ deleted: true });
    }
    return json({ error: 'Unknown upload action.' }, 400);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'R2 upload operation failed.' }, 500);
  }
}
