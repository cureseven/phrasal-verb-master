import { ProgressError, ProgressService } from '@/server/services/progressService';
import { apiError, handle, json, readJson } from '@/server/http';
import { checkWritable, requireUser } from '@/server/auth';

const progressService = new ProgressService();

export const POST = handle(async (req) => {
  const userId = requireUser(req);
  if (typeof userId !== 'string') return userId;
  const notWritable = await checkWritable(userId);
  if (notWritable) return notWritable;

  const { status } = await readJson(req);
  if (typeof status !== 'string') {
    return apiError(400, 'statusは必須です。', 'BAD_REQUEST');
  }

  try {
    return json(await progressService.reset(userId, status));
  } catch (error) {
    if (error instanceof ProgressError) {
      return apiError(error.status, error.message, error.code);
    }
    console.error('resetProgress failed:', error);
    return apiError(500, '進捗のリセットに失敗しました。', 'SERVER_ERROR');
  }
});
