import { FavoriteService } from '@/server/services/favoriteService';
import { handle, json } from '@/server/http';
import { requireUser } from '@/server/auth';

const favoriteService = new FavoriteService();

export const GET = handle(async (req) => {
  const userId = requireUser(req);
  if (typeof userId !== 'string') return userId;
  return json({ ids: await favoriteService.listIds(userId) });
});
