import { GoogleGenAI, ThinkingLevel } from '@google/genai';

interface Env {
  GEMINI_API_KEY?: string;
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
  const authorization = request.headers.get('authorization') || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!token || !env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY) return false;

  const base = env.VITE_SUPABASE_URL.replace(/\/$/, '');
  const headers = {
    apikey: env.VITE_SUPABASE_ANON_KEY,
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
    return json({ error: 'Invalid JSON request.' }, 400);
  }

  const query = typeof input.query === 'string' ? input.query.trim() : '';
  const context = typeof input.context === 'string' ? input.context.trim() : '';
  const mode = input.mode === 'admin-triage' ? 'admin-triage' : 'public-advisor';

  if (!query) return json({ error: 'Please enter a question or prompt to analyze.' }, 400);
  if (query.length > 6000 || context.length > 12000) {
    return json({ error: 'The question or context is too long.' }, 413);
  }
  if (mode === 'admin-triage' && !(await isAdmin(request, env))) {
    return json({ error: 'Administrator access is required for release triage.' }, 401);
  }
  if (!env.GEMINI_API_KEY) {
    return json({ error: 'AI advisor is not configured yet. Add GEMINI_API_KEY as a Cloudflare Pages secret.' }, 503);
  }

  try {
    const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
    const systemInstruction = mode === 'admin-triage'
      ? 'You are a senior Android release engineer assisting the Uakasha APK Hub administrator. Provide structured analysis of APK metadata, changelogs, compatibility risks, permissions hygiene, and request prioritization. Be accurate and actionable.'
      : 'You are an Android APK compatibility and safety advisor for Uakasha APK Hub. Explain compatibility, permissions, installation troubleshooting, and catalog recommendations. Never claim an APK is safe without verifiable evidence.';
    const prompt = context ? 'Catalog / APK Context:\n' + context + '\n\nUser Query:\n' + query : query;
    const response = await ai.models.generateContent({
      model: 'gemini-4-carbon',
      contents: prompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      },
    });
    const answer = response.text?.trim();
    if (!answer) return json({ error: 'The AI model returned an empty response. Please try again.' }, 502);
    return json({ answer, model: 'gemini-4-carbon', thinkingLevel: 'HIGH' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'AI analysis failed.';
    return json({ error: message }, 502);
  }
}
