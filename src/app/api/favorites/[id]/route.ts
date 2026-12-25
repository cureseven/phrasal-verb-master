import { FavoriteService } from '@/server/services/favoriteService';
import { handle, noContent } from '@/server/http';
import { checkWritable, requireUser } from '@/server/auth';

const favoriteService = new FavoriteService();

export const PUT = handle<{ id: string }>(async (req, { params }) => {
  const userId = requireUser(req);
  if (typeof userId !== 'string') return userId;
  const notWritable = await checkWritable(userId);
  if (notWritable) return notWritable;

  await favoriteService.add(userId, (await params).id);
  return noContent();
});

export const DELETE = handle<{ id: string }>(async (req, { params }) => {
  const userId = requireUser(req);
  if (typeof userId !== 'string') return userId;
  const notWritable = await checkWritable(userId);
  if (notWritable) return notWritable;

  await favoriteService.remove(userId, (await params).id);
  return noContent();
});
