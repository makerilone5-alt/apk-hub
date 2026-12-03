interface R2ObjectBody {
  body: ReadableStream;
  httpEtag: string;
  httpMetadata?: { contentType?: string; cacheControl?: string };
  customMetadata?: Record<string, string>;
  writeHttpMetadata(headers: Headers): void;
}
interface R2ObjectBucket {
  get(key: string): Promise<R2ObjectBody | null>;
}
interface Env { APK_BUCKET?: R2ObjectBucket; }

function validKey(value: string | null): value is string {
  return Boolean(value && /^apks\/[a-zA-Z0-9_-]{8,80}\/current\.apk$/.test(value));
}

export async function onRequestGet({ request, env }: { request: Request; env: Env }): Promise<Response> {
  if (!env.APK_BUCKET) return new Response('R2 storage is not configured.', { status: 503 });
  const key = new URL(request.url).searchParams.get('key');
  if (!validKey(key)) return new Response('Invalid APK key.', { status: 400 });
  const object = await env.APK_BUCKET.get(key);
  if (!object) return new Response('APK file not found.', { status: 404 });
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  headers.set('cache-control', 'public, max-age=3600');
  const fileName = object.customMetadata?.fileName || 'download.apk';
  headers.set('content-disposition', "attachment; filename*=UTF-8''" + encodeURIComponent(fileName));
  headers.set('x-content-type-options', 'nosniff');
  return new Response(object.body, { headers });
}
