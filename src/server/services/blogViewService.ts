import type { Locale } from '@/i18n/config';
import { blogDateKey } from '@/lib/blog';
import { prisma } from '@/server/lib/prisma';
import type { AdminViewAnalytics } from '@/types/admin';

/** グラフは直近1年（週の初めから52週）なので、少し余裕を持って読む */
const HISTORY_DAYS = 372;
const DAY_MS = 24 * 60 * 60 * 1000;

/** 日本時間の日付を、date 型の列に入れる値（その日の UTC 0時）にする */
const toDay = (now: Date) => new Date(`${blogDateKey(now)}T00:00:00Z`);

export class BlogViewService {
  /** 公開中の記事が読まれた回数を1増やす。該当する記事がなければ false */
  async record(locale: Locale, slug: string): Promise<boolean> {
    const post = await prisma.blogPost.findFirst({
      where: { locale, slug, isPublished: true },
      select: { id: true },
    });
    if (!post) {
      return false;
    }
    const day = toDay(new Date());
    await prisma.blogViewCount.upsert({
      where: { postId_day: { postId: post.id, day } },
      create: { postId: post.id, day, count: 1 },
      update: { count: { increment: 1 } },
    });
    return true;
  }

  async getAnalytics(): Promise<AdminViewAnalytics> {
    const since = new Date(toDay(new Date()).getTime() - HISTORY_DAYS * DAY_MS);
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
      views: views.map((v) => ({ postId: v.postId, day: v.day.toISOString().slice(0, 10), count: v.count })),
    };
  }
}
