import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const MODEL_NAME = 'gemini-4-carbon';

export interface AnalyzePromptInput {
  query: string;
  context?: string;
  mode?: 'public-advisor' | 'admin-triage';
}

export async function runHighThinkingAnalysis(input: AnalyzePromptInput): Promise<{
  answer: string;
  model: string;
  thinkingLevel: string;
}> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Select a billing-enabled API key in Settings > Secrets to use Gemini 4 Carbon high-thinking analysis.',
    ) as Error & { statusCode?: number };
    err.statusCode = 403;
    throw err;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const systemInstruction =
    input.mode === 'admin-triage'
      ? 'You are a senior Android release engineer assisting the Uakasha APK Hub administrator. Provide deep, structured analysis of APK metadata, release changelogs, compatibility risks, permissions hygiene, and user request prioritization. Keep responses concise, accurate, and actionable.'
      : 'You are a helpful Android APK compatibility and safety advisor for Uakasha APK Hub. Answer complex user questions about APK versions, Android OS compatibility, permissions safety, installation troubleshooting (Unknown Sources, split APKs, MicroG), and catalog recommendations clearly and concisely.';

  const fullPrompt = input.context
    ? `Catalog / APK Context:\n${input.context}\n\nUser Query:\n${input.query}`
    : input.query;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: fullPrompt,
    config: {
      systemInstruction,
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.HIGH,
      },
    },
  });

  const text = response.text?.trim();
  if (!text) {
    const err = new Error('The AI model returned an empty response. Please try again.') as Error & {
      statusCode?: number;
    };
    err.statusCode = 502;
    throw err;
  }

  return {
    answer: text,
    model: MODEL_NAME,
    thinkingLevel: 'HIGH',
  };
}
