import { requireAdmin } from '@/server/auth';
import { geminiSpeech } from '@/server/gemini';
import { apiError, handle, json, readJson } from '@/server/http';

export const maxDuration = 120;

/** 動画の読み上げを1文ずつ作る（まとめて作ると、時間の上限を超えることがある） */
export const POST = handle<{ id: string }>(async (req) => {
  const adminId = await requireAdmin(req);
  if (typeof adminId !== 'string') return adminId;

  const { text, style } = await readJson(req);
  if (typeof text !== 'string' || typeof style !== 'string' || !text || text.length > 300 || style.length > 200) {
    return apiError(400, 'Nothing to read aloud.');
  }
  return json({ audio: await geminiSpeech(text, style) });
});
