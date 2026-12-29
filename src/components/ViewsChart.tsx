'use client';

import { useState } from 'react';
import type { Bucket } from '@/lib/blogAnalytics';
import { formatViewCount } from '@/lib/viewAnalytics';

/** 横軸に出す名前の数の目安 */
const LABEL_COUNT = 7;
/** これより区切りが多いときは、点を省いて線だけにする */
const MAX_DOTS = 31;

/** 読まれた回数の折れ線グラフ */
export function ViewsChart({ buckets, caption }: { buckets: Bucket[]; caption: string }) {
  const [active, setActive] = useState<number | null>(null);
  // 回数は整数なので、目盛りが整数になるように上端を偶数にする
  const top = Math.max(2, Math.ceil(Math.max(...buckets.map((b) => b.count)) / 2) * 2);
  const x = (index: number) => ((index + 0.5) / buckets.length) * 100;
  const y = (count: number) => (1 - count / top) * 100;
  const selected = active === null ? undefined : buckets[active];
  const every = Math.ceil(buckets.length / LABEL_COUNT);

  return (
    <>
      <div className="mt-4 flex gap-2" aria-hidden="true">
        <div className="relative h-56 w-8 text-right text-[10px] text-gray-400">
          {[top, top / 2, 0].map((tick) => (
            <span key={tick} className="absolute right-0 -translate-y-1/2" style={{ top: `${y(tick)}%` }}>
              {tick}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-56" onPointerLeave={() => setActive(null)}>
            {[top, top / 2, 0].map((tick) => (
              <div key={tick} className="absolute inset-x-0 border-t border-gray-100" style={{ top: `${y(tick)}%` }} />
            ))}
            {selected && active !== null && (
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
            {buckets.map((b, i) =>
              buckets.length <= MAX_DOTS || i === active ? (
                <span
                  key={b.key}
                  className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-600 ring-2 ring-white"
                  style={{ left: `${x(i)}%`, top: `${y(b.count)}%` }}
                />
              ) : null,
            )}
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
                {selected.name}: {formatViewCount(selected.count)}
              </div>
            )}
          </div>
          <div className="relative mt-1 h-4 text-[10px] text-gray-400">
            {buckets.map((b, i) =>
              // 重ならないように間引いて出す（いちばん新しい区切りは必ず出す）
              (buckets.length - 1 - i) % every === 0 ? (
                <span key={b.key} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${x(i)}%` }}>
                  {b.label}
                </span>
              ) : null,
            )}
          </div>
        </div>
      </div>

      <table className="sr-only">
        <caption>{caption}</caption>
        <tbody>
          {buckets.map((b) => (
            <tr key={b.key}>
              <th scope="row">{b.name}</th>
              <td>{formatViewCount(b.count)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
