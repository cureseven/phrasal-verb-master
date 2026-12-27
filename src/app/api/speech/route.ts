import { SpeechService } from '@/server/services/speechService';
import { apiError, handle, noContent, readJson } from '@/server/http';

const speechService = new SpeechService();

// 音声の再生回数を数える。誰が押したかは受け取らない
export const POST = handle(async (req) => {
  const { text } = await readJson(req);
  if (typeof text !== 'string' || !(await speechService.record(text))) {
    return apiError(400, '数えられない言葉です。', 'BAD_REQUEST');
  }
  return noContent();
});
