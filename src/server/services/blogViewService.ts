import type { Locale } from '@/i18n/config';
import { prisma } from '@/server/lib/prisma';
import { toViewDay, viewHistoryStart, viewIncrement, type Visitor } from '@/server/viewDay';
import type { AdminViewAnalytics } from '@/types/admin';

export class BlogViewService {
  /** 公開中の記事が読まれた回数を1増やす。該当する記事がなければ false */
  async record(locale: Locale, slug: string, visitor: Visitor): Promise<boolean> {
    const post = await prisma.blogPost.findFirst({
      where: { locale, slug, isPublished: true },
      select: { id: true },
    });
    if (!post) {
      return false;
    }
    const day = toViewDay(new Date());
    const { create, update } = viewIncrement(visitor);
    await prisma.blogViewCount.upsert({
      where: { postId_day: { postId: post.id, day } },
      create: { postId: post.id, day, ...create },
      update,
    });
    return true;
  }

  async getAnalytics(): Promise<Pick<AdminViewAnalytics, 'posts' | 'views'>> {
    const since = viewHistoryStart(new Date());
    const [posts, views] = await Promise.all([
      prisma.blogPost.findMany({
        where: { OR: [{ isPublished: true }, { views: { some: { day: { gte: since } } } }] },
        select: { id: true, title: true },
        orderBy: { publishedAt: 'desc' },
      }),
      prisma.blogViewCount.findMany({ where: { day: { gte: since } } }),
    ]);
    return {
      posts,
      views: views.map((v) => ({ postId: v.postId, day: v.day.toISOString().slice(0, 10), count: v.count, bots: v.botCount })),
    };
  }
}
