import { requireAdmin } from '@/server/auth';
import { geminiSpeech } from '@/server/gemini';
import { apiError, handle, json, readJson } from '@/server/http';

export const maxDuration = 300;

const isLine = (value: unknown): value is { text: string; style: string } =>
  typeof value === 'object' &&
  value !== null &&
  'text' in value &&
  'style' in value &&
  typeof value.text === 'string' &&
  typeof value.style === 'string' &&
  value.text.length > 0 &&
  value.text.length <= 300 &&
  value.style.length <= 200;

/** 動画の読み上げを、全部の文まとめて1回で作る */
export const POST = handle<{ id: string }>(async (req) => {
  const adminId = await requireAdmin(req);
  if (typeof adminId !== 'string') return adminId;

  const { lines } = await readJson(req);
  if (!Array.isArray(lines) || lines.length < 2 || lines.length > 12 || !lines.every(isLine)) {
    return apiError(400, 'Nothing to read aloud.');
  }
  return json({ audio: await geminiSpeech(lines) });
});
