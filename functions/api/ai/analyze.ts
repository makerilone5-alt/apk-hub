interface WorkersAI {
  run(
    model: string,
    input: { messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>; max_tokens?: number; temperature?: number }
  ): Promise<{ response?: string }>;
}

interface Env {
  AI?: WorkersAI;
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

async function isAdmin(request: Request, env: Env): Promise<boolean> {
  const supabaseUrl = env.VITE_SUPABASE_URL || 'https://dqzjhjpgiboomosottkf.supabase.co';
  const supabaseKey = env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRxempoanBnaWJvb21vc290dGtmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyNzkxNDgsImV4cCI6MjExMTg1NTE0OH0.eMEeSRZe4iXzqF8RTJ3qBQrBYra4IH2rcuPjW5gIPVk';
  const authorization = request.headers.get('authorization') || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!token) return false;

  const base = supabaseUrl.split('/').slice(0, 3).join('/');
  const headers = {
    apikey: supabaseKey,
    authorization: 'Bearer ' + token,
  };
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
  let input: { query?: unknown; context?: unknown; mode?: unknown };
  try {
    input = await request.json() as typeof input;
  } catch {
    return json({ error: 'Darkhwast samajh nahi aayi. Dobara koshish karein.' }, 400);
  }

  const query = typeof input.query === 'string' ? input.query.trim() : '';
  const context = typeof input.context === 'string' ? input.context.trim() : '';
  const mode = input.mode === 'admin-triage' ? 'admin-triage' : 'public-advisor';

  if (!query) return json({ error: 'Barah-e-karam apna sawal likhein.' }, 400);
  if (query.length > 6000 || context.length > 12000) {
    return json({ error: 'Sawal ya tafseel bohat lambi hai. Mukhtasar karein.' }, 413);
  }
  if (mode === 'admin-triage' && !(await isAdmin(request, env))) {
    return json({ error: 'Is feature ke liye Admin access zaroori hai.' }, 401);
  }
  if (!env.AI) {
    return json({ error: 'Cloudflare AI abhi connect nahi hua. Pages Settings mein Workers AI binding ka naam AI hona chahiye.' }, 503);
  }

  try {
    const systemInstruction = mode === 'admin-triage'
      ? 'You are APK Hub ka senior Android release assistant. Hamesha Roman Urdu (Urdu written in Latin letters) mein jawab dein. APK metadata, changelog, Android compatibility, permissions aur request priority ka structured aur practical jaiza dein. Sirf diye gaye facts par bharosa karein; ghaRhi hui maloomat na dein.'
      : 'Aap APK Hub ke customer support AI assistant hain. Hamesha Roman Urdu (Urdu written in Latin letters) mein jawab dein, chahe user Urdu script mein likhe. APK descriptions, Android compatibility, installation, permissions aur troubleshooting samjhayen. Kisi APK ko verified ya safe tab tak na kahein jab tak saboot mojood na ho. Catalog mein na hone wali APK ya download link invent na karein. Jawab sada, mukhtasar aur madadgar rakhein.';
    const userPrompt = (context ? 'APK Hub ka context:\\n' + context + '\\n\\n' : '') + 'User ka sawal:\\n' + query;
    const result = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      messages: [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: userPrompt },
      ],
      max_tokens: 900,
      temperature: 0.35,
    });
    const answer = result?.response?.trim();
    if (!answer) return json({ error: 'AI se jawab nahi mila. Dobara koshish karein.' }, 502);
    return json({ answer, model: '@cf/meta/llama-3.3-70b-instruct-fp8-fast', provider: 'Cloudflare Workers AI' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Cloudflare AI request fail ho gayi.';
    return json({ error: 'Cloudflare AI ka jawab nahi aa saka: ' + message }, 502);
  }
}
