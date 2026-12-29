import { MONTHS, type Bucket } from '@/lib/blogAnalytics';

export const VIEW_RANGES = [
  { key: '30d', label: '30 days', length: 30, step: 1 },
  { key: '90d', label: '90 days', length: 90, step: 1 },
  // 1年は日ごとだと細かすぎるので、週ごと（日曜始まり）にまとめる
  { key: '1y', label: '1 year', length: 52, step: 7 },
] as const;

export type ViewRange = (typeof VIEW_RANGES)[number]['key'];

const DAY_MS = 24 * 60 * 60 * 1000;

export const formatViewCount = (count: number) => `${count} ${count === 1 ? 'view' : 'views'}`;

const toKey = (date: Date) => date.toISOString().slice(0, 10);
const addDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY_MS);

/** 期間の区切りの最初の日。最後の区切りに today が入る */
function bucketStarts(range: ViewRange, today: string): { starts: string[]; step: number } {
  const { length, step } = VIEW_RANGES.find((r) => r.key === range) ?? VIEW_RANGES[0];
  const date = new Date(`${today}T00:00:00Z`);
  const last = step === 7 ? addDays(date, -date.getUTCDay()) : date;
  return { starts: Array.from({ length }, (_, i) => toKey(addDays(last, (i - length + 1) * step))), step };
}

/** 期間内の回数を区切りごとに足す。数える対象は呼ぶ側で絞っておく。読まれなかった区切りは 0 */
export function viewBuckets(views: { day: string; count: number }[], range: ViewRange, today: string): Bucket[] {
  const { starts, step } = bucketStarts(range, today);
  return starts.map((start) => {
    const end = toKey(addDays(new Date(`${start}T00:00:00Z`), step));
    const label = `${Number(start.slice(5, 7))}/${Number(start.slice(8, 10))}`;
    const fullDate = `${MONTHS[Number(start.slice(5, 7)) - 1]} ${Number(start.slice(8, 10))}, ${start.slice(0, 4)}`;
    return {
      key: start,
      label,
      name: step === 7 ? `Week of ${fullDate}` : fullDate,
      count: views.filter((v) => v.day >= start && v.day < end).reduce((sum, v) => sum + v.count, 0),
    };
  });
}

/** グラフと同じ期間の、記事やページごとの合計 */
export function viewTotals<T extends { day: string; count: number }>(
  views: T[],
  keyOf: (view: T) => string,
  range: ViewRange,
  today: string,
): Map<string, number> {
  const first = bucketStarts(range, today).starts[0];
  return views
    .filter((v) => v.day >= first && v.day <= today)
    .reduce((map, v) => map.set(keyOf(v), (map.get(keyOf(v)) ?? 0) + v.count), new Map<string, number>());
}

/** よく読まれた順に、上から limit 件。同じ回数なら名前順 */
export function topViews(totals: Map<string, number>, limit: number): [string, number][] {
  return [...totals]
    .filter(([, count]) => count > 0)
    .toSorted(([a, countA], [b, countB]) => countB - countA || a.localeCompare(b))
    .slice(0, limit);
}
