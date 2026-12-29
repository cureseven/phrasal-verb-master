import { blogDateKey } from '@/lib/blog';

/** グラフは直近1年（週の初めから52週）なので、少し余裕を持って読む */
const HISTORY_DAYS = 372;
const DAY_MS = 24 * 60 * 60 * 1000;

/** 日本時間の日付を、date 型の列に入れる値（その日の UTC 0時）にする */
export const toViewDay = (now: Date) => new Date(`${blogDateKey(now)}T00:00:00Z`);

/** 分析ページで読む期間の最初の日 */
export const viewHistoryStart = (now: Date) => new Date(toViewDay(now).getTime() - HISTORY_DAYS * DAY_MS);

export type Visitor = 'person' | 'bot';

/** その日の行を作るとき・足すときの値。人と巡回は別の列に数える */
export function viewIncrement(visitor: Visitor) {
  const count = visitor === 'person' ? 1 : 0;
  const botCount = visitor === 'bot' ? 1 : 0;
  return {
    create: { count, botCount },
    update: { count: { increment: count }, botCount: { increment: botCount } },
  };
}
