import type { PageKind } from '@/lib/pageKind';
import { isVerbName, parseVerbSlug } from '@/lib/verbSlug';
import { prisma } from '@/server/lib/prisma';
import { toViewDay, viewHistoryStart, viewIncrement, type Visitor } from '@/server/viewDay';
import type { AdminViewAnalytics } from '@/types/admin';

/** そのページがあるかを確かめる。ない名前は数えない */
async function pageExists(kind: PageKind, slug: string): Promise<boolean> {
  if (kind === 'phrasal') {
    const parsed = parseVerbSlug(slug);
    return parsed !== null && (await prisma.phrasalVerb.count({ where: parsed })) > 0;
  }
  if (!isVerbName(slug)) {
    return false;
  }
  const where = { where: { name: slug } };
  return (await (kind === 'verb' ? prisma.verb.count(where) : prisma.particle.count(where))) > 0;
}

export class PageViewService {
  /** ページが読まれた回数を1増やす。該当するページがなければ false */
  async record(kind: PageKind, slug: string, visitor: Visitor): Promise<boolean> {
    if (!(await pageExists(kind, slug))) {
      return false;
    }
    const day = toViewDay(new Date());
    const { create, update } = viewIncrement(visitor);
    await prisma.pageViewCount.upsert({
      where: { kind_slug_day: { kind, slug, day } },
      create: { kind, slug, day, ...create },
      update,
    });
    return true;
  }

  /** 種類ごと・日ごとの合計 */
  async getDailyTotals(): Promise<AdminViewAnalytics['pageViews']> {
    const rows = await prisma.pageViewCount.groupBy({
      by: ['kind', 'day'],
      where: { day: { gte: viewHistoryStart(new Date()) } },
      _sum: { count: true, botCount: true },
    });
    return rows.map((row) => ({
      kind: row.kind as PageKind,
      day: row.day.toISOString().slice(0, 10),
      count: row._sum.count ?? 0,
      bots: row._sum.botCount ?? 0,
    }));
  }
}
