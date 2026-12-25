import { prisma } from '@/server/lib/prisma';
import { HttpError } from '@/server/http';

export class FavoriteService {
  async listIds(userId: string): Promise<string[]> {
    const favorites = await prisma.userFavorite.findMany({
      where: { userId },
      select: { phrasalVerbId: true },
    });
    return favorites.map((f) => f.phrasalVerbId);
  }

  async add(userId: string, phrasalVerbId: string): Promise<void> {
    const verb = await prisma.phrasalVerb.findUnique({ where: { id: phrasalVerbId }, select: { id: true } });
    if (!verb) {
      throw new HttpError('句動詞が見つかりません。', 404, 'NOT_FOUND');
    }
    await prisma.userFavorite.upsert({
      where: { userId_phrasalVerbId: { userId, phrasalVerbId } },
      create: { userId, phrasalVerbId },
      update: {},
    });
  }

  // すでに外れていても成功扱いにする
  async remove(userId: string, phrasalVerbId: string): Promise<void> {
    await prisma.userFavorite.deleteMany({ where: { userId, phrasalVerbId } });
  }
}
