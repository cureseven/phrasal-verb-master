import { blogDateKey } from '@/lib/blog';

export type Period = 'week' | 'month';

export interface Bucket {
  key: string;
  /** 横軸に出す短い名前 */
  label: string;
  /** ツールチップと表に出す名前 */
  name: string;
  count: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const formatPostCount = (count: number) => `${count} ${count === 1 ? 'post' : 'posts'}`;

/** YYYY-MM-DD の日が入る区切りの、最初の日（週は日曜始まり） */
function startOf(dateKey: string, period: Period): Date {
  const date = new Date(`${dateKey}T00:00:00Z`);
  if (period === 'month') {
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
  }
  return new Date(date.getTime() - date.getUTCDay() * DAY_MS);
}

function shift(start: Date, period: Period, diff: number): Date {
  if (period === 'month') {
    return new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + diff, 1));
  }
  return new Date(start.getTime() + diff * 7 * DAY_MS);
}

const toKey = (date: Date) => date.toISOString().slice(0, 10);

/** 今週・今月までの length 区切りに、公開した記事の数を入れる。記事のない区切りは 0 */
export function countByPeriod(publishedAt: string[], period: Period, now: Date, length = 12): Bucket[] {
  const current = startOf(blogDateKey(now), period);
  const keys = publishedAt.map((date) => toKey(startOf(blogDateKey(date), period)));
  return Array.from({ length }, (_, index) => {
    const start = shift(current, period, index - length + 1);
    const key = toKey(start);
    const month = start.getUTCMonth();
    const label = period === 'week' ? `${month + 1}/${start.getUTCDate()}` : MONTHS[month];
    return {
      key,
      label,
      name: period === 'week' ? `Week of ${label}` : `${label} ${start.getUTCFullYear()}`,
      count: keys.filter((k) => k === key).length,
    };
  });
}
