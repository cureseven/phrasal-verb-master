import { setTimeout as sleep } from 'node:timers/promises';
import { HttpError } from '@/server/http';

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
// 左から順に使う。混み合っているときは、次の軽いモデルに切り替える
const TEXT_MODELS = ['gemini-3.6-flash', 'gemini-3.1-flash-lite'];
const SPEECH_MODELS = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'];
const SPEECH_VOICE = 'Leda';
const TIMEOUT_MS = 45_000;
const SPEECH_TIMEOUT_MS = 120_000;
const RETRY_WAIT_MS = 1_500;
/** 時間をおくか、別のモデルなら通ることがある失敗（上限・混雑） */
const RETRYABLE_STATUSES = new Set([429, 500, 503]);

interface GeminiRequest {
  path: string;
  body: unknown;
}

// 画面の apiFetch は 502・503・504 の理由を出さず「起動中」と案内するので、AI の失敗は 500 で返す
/** models を順に試し、ひと通り混んでいたら、rounds 周まで試し直す */
async function requestGemini(
  models: string[],
  toRequest: (model: string) => GeminiRequest,
  { timeoutMs = TIMEOUT_MS, rounds = 2 }: { timeoutMs?: number; rounds?: number } = {}
): Promise<unknown> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new HttpError("AI isn't set up yet (GEMINI_API_KEY is missing).", 500);
  }
  // 1日の上限に達したモデルは、待っても通らないので、もう試さない
  const usedUp = new Set<string>();
  const attempt = async ([model, ...rest]: string[]): Promise<unknown> => {
    if (usedUp.has(model)) {
      if (rest.length > 0) return attempt(rest);
      throw usedUp.size === new Set(models).size
        ? new HttpError("Today's free AI limit is used up. Try again tomorrow.", 429)
        : new HttpError('The AI service is busy right now (429). Try again in a minute.', 500);
    }
    const { path, body } = toRequest(model);
    const response = await fetch(`${API_BASE}/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    }).catch((error: unknown) => {
      console.error(`Gemini request failed (${model}):`, error);
      return null;
    });
    // 時間切れや通信の失敗も、次のモデルなら通ることがある
    if (!response) {
      if (rest.length > 0) return attempt(rest);
      throw new HttpError("Couldn't reach the AI service. Try again.", 500);
    }
    if (response.ok) return response.json();

    const detail = await response.text();
    console.error(`Gemini returned an error (${model}):`, response.status, detail.slice(0, 500));
    const retryable = RETRYABLE_STATUSES.has(response.status);
    if (response.status === 429 && /per ?day/i.test(detail)) {
      usedUp.add(model);
      if (usedUp.size === new Set(models).size) {
        throw new HttpError("Today's free AI limit is used up. Try again tomorrow.", 429);
      }
    }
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
  return attempt(Array.from({ length: rounds }, () => models).flat());
}

interface TextResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
}

/** 文章を書いてもらう。schema を渡すと、その形の JSON の文字列が返る */
export async function geminiText(instruction: string, prompt: string, schema?: object): Promise<string> {
  const override = process.env.GEMINI_MODEL;
  const data = (await requestGemini(override ? [override, ...TEXT_MODELS] : TEXT_MODELS, (model) => ({
    path: `models/${model}:generateContent`,
    body: {
      systemInstruction: { parts: [{ text: instruction }] },
      contents: [{ parts: [{ text: prompt }] }],
      ...(schema && { generationConfig: { responseMimeType: 'application/json', responseSchema: schema } }),
    },
  }))) as TextResponse;
  const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('').trim();
  if (!text) {
    throw new HttpError('The AI service returned no text. Try again.', 500);
  }
  return text;
}

interface SpeechResponse {
  steps?: { type?: string; content?: { type?: string; data?: string }[] }[];
}

/**
 * 文をまとめて1回で読み上げてもらい、WAV の base64 で返す。
 * 無料枠は長さではなく回数で数えるので、1文ずつ頼まない。文の間には長い間を入れてもらい、画面で切り分ける
 */
export async function geminiSpeech(lines: { text: string; style: string }[]): Promise<string> {
  const content = lines.map(({ text, style }, i) => ({
    type: 'text',
    text: i < lines.length - 1 ? `${text} <long pause>` : text,
    annotations: [{ type: 'speech_metadata', style }],
  }));
  const data = (await requestGemini(
    SPEECH_MODELS,
    (model) => ({
      path: 'interactions',
      body: {
        model,
        input: [{ type: 'user_input', content }],
        response_format: { type: 'audio' },
        generation_config: { speech_config: [{ voice: SPEECH_VOICE }] },
      },
    }),
    // 長いので待ち時間を延ばし、処理の上限を超えないよう1周だけにする
    { timeoutMs: SPEECH_TIMEOUT_MS, rounds: 1 }
  )) as SpeechResponse;
  const audio = data.steps
    ?.filter((step) => step.type === 'model_output')
    .flatMap((step) => step.content ?? [])
    .findLast((content) => content.type === 'audio')?.data;
  if (!audio) {
    throw new HttpError('The AI service returned no audio. Try again.', 500);
  }
  return audio;
}
