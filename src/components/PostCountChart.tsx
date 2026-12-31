'use client';

import { useState } from 'react';
import { countByPeriod, formatPostCount, type Period } from '@/lib/blogAnalytics';

const PERIODS = [
  { key: 'week', label: 'Weekly' },
  { key: 'month', label: 'Monthly' },
] as const;

/** 公開した記事の数の折れ線グラフ。直近12週・12か月 */
export function PostCountChart({ publishedAt }: { publishedAt: string[] }) {
  const [period, setPeriod] = useState<Period>('week');
  const [active, setActive] = useState<number | null>(null);
  const buckets = countByPeriod(publishedAt, period, new Date());
  // 本数は整数なので、目盛りが整数になるように上端を偶数にする
  const top = Math.max(2, Math.ceil(Math.max(...buckets.map((b) => b.count)) / 2) * 2);
  const x = (index: number) => ((index + 0.5) / buckets.length) * 100;
  const y = (count: number) => (1 - count / top) * 100;
  const selected = active === null ? null : buckets[active];

  return (
    <section className="flex flex-col rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-gray-900">Published posts</h2>
        <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
          {PERIODS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={period === key}
              onClick={() => {
                setPeriod(key);
                setActive(null);
              }}
              className={`rounded-md px-3 py-1 text-xs transition ${
                period === key ? 'bg-white font-semibold text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-1 gap-2" aria-hidden="true">
        <div className="flex w-4 flex-col text-right text-[10px] text-gray-400">
          <div className="relative flex-1">
            {[top, top / 2, 0].map((tick) => (
              <span key={tick} className="absolute right-0 -translate-y-1/2" style={{ top: `${y(tick)}%` }}>
                {tick}
              </span>
            ))}
          </div>
          {/* 横軸の名前の高さぶん空けて、目盛りを線にそろえる */}
          <div className="mt-1 h-4" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="relative min-h-40 flex-1" onPointerLeave={() => setActive(null)}>
            {[top, top / 2, 0].map((tick) => (
              <div key={tick} className="absolute inset-x-0 border-t border-gray-100" style={{ top: `${y(tick)}%` }} />
            ))}
            {active !== null && (
              <div className="absolute inset-y-0 border-l border-gray-300" style={{ left: `${x(active)}%` }} />
            )}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
              <polyline
                points={buckets.map((b, i) => `${x(i)},${y(b.count)}`).join(' ')}
                fill="none"
                strokeWidth={2}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                className="stroke-emerald-600"
              />
            </svg>
            {buckets.map((b, i) => (
              <span
                key={b.key}
                className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-600 ring-2 ring-white"
                style={{ left: `${x(i)}%`, top: `${y(b.count)}%` }}
              />
            ))}
            {/* 点より広い、区切りの幅ぜんぶを当たり判定にする */}
            <div className="absolute inset-0 flex">
              {buckets.map((b, i) => (
                <div key={b.key} className="flex-1" onPointerEnter={() => setActive(i)} onClick={() => setActive(i)} />
              ))}
            </div>
            {selected && active !== null && (
              <div
                className="pointer-events-none absolute -top-3 whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-xs text-white"
                style={{ left: `${x(active)}%`, transform: `translateX(-${x(active)}%)` }}
              >
                {selected.name}: {formatPostCount(selected.count)}
              </div>
            )}
          </div>
          <div className="mt-1 flex h-4 text-center text-[10px] text-gray-400">
            {buckets.map((b, i) => (
              // 重ならないように1つおきに出す（いちばん新しい区切りは必ず出す）
              <span key={b.key} className="min-w-0 flex-1 whitespace-nowrap">
                {(buckets.length - 1 - i) % 2 === 0 ? b.label : ''}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* table は sr-only でも 1px に縮まらず、ページを右と下へ広げるので、箱で包んで隠す */}
      <div className="sr-only">
        <table>
          <caption>Published posts ({period === 'week' ? 'weekly' : 'monthly'})</caption>
          <tbody>
            {buckets.map((b) => (
              <tr key={b.key}>
                <th scope="row">{b.name}</th>
                <td>{formatPostCount(b.count)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
