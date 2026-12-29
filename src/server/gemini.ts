import { setTimeout as sleep } from 'node:timers/promises';
import { HttpError } from '@/server/http';

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
// 左から順に使う。混み合っているときは、次の軽いモデルに切り替える
const TEXT_MODELS = ['gemini-3.6-flash', 'gemini-3.1-flash-lite'];
const TIMEOUT_MS = 45_000;
const RETRY_WAIT_MS = 1_500;
/** 時間をおくか、別のモデルなら通ることがある失敗（上限・混雑） */
const RETRYABLE_STATUSES = new Set([429, 500, 503]);

interface GeminiRequest {
  path: string;
  body: unknown;
}

// 画面の apiFetch は 502・503・504 の理由を出さず「起動中」と案内するので、AI の失敗は 500 で返す
/** models を順に試し、ひと通り混んでいたら、もう1周だけ試す */
async function requestGemini(models: string[], toRequest: (model: string) => GeminiRequest): Promise<unknown> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new HttpError("AI isn't set up yet (GEMINI_API_KEY is missing).", 500);
  }
  const attempt = async ([model, ...rest]: string[]): Promise<unknown> => {
    const { path, body } = toRequest(model);
    const response = await fetch(`${API_BASE}/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }).catch((error: unknown) => {
      console.error('Gemini request failed:', error);
      throw new HttpError("Couldn't reach the AI service. Try again.", 500);
    });
    if (response.ok) return response.json();

    console.error(`Gemini returned an error (${model}):`, response.status, (await response.text()).slice(0, 500));
    const retryable = RETRYABLE_STATUSES.has(response.status);
    if (retryable && rest.length > 0) {
      await sleep(RETRY_WAIT_MS);
      return attempt(rest);
    }
    throw new HttpError(
      retryable
        ? `The AI service is busy right now (${response.status}). Try again in a minute.`
        : `The AI service returned an error (${response.status}).`,
      500
    );
  };
  return attempt([...models, ...models]);
}

interface TextResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
}

/** 文章を書いてもらう */
export async function geminiText(instruction: string, prompt: string): Promise<string> {
  const override = process.env.GEMINI_MODEL;
  const data = (await requestGemini(override ? [override, ...TEXT_MODELS] : TEXT_MODELS, (model) => ({
    path: `models/${model}:generateContent`,
    body: {
      systemInstruction: { parts: [{ text: instruction }] },
      contents: [{ parts: [{ text: prompt }] }],
    },
  }))) as TextResponse;
  const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('').trim();
  if (!text) {
    throw new HttpError('The AI service returned no text. Try again.', 500);
  }
  return text;
}
