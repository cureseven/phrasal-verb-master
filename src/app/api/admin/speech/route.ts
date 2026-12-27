import { SpeechService } from '@/server/services/speechService';
import { handle, json } from '@/server/http';
import { requireAdmin } from '@/server/auth';

const speechService = new SpeechService();

export const GET = handle(async (req) => {
  const adminId = await requireAdmin(req);
  if (typeof adminId !== 'string') return adminId;

  return json(await speechService.getRanking());
});
