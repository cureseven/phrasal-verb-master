'use client';

import { useState } from 'react';
import type { Bucket } from '@/lib/blogAnalytics';
import { formatViewCount } from '@/lib/viewAnalytics';

/** 横軸に出す名前の数の目安 */
const LABEL_COUNT = 7;
/** これより区切りが多いときは、点を省いて線だけにする */
const MAX_DOTS = 31;
/** グラフの高さ。低い画面（13インチのPCなど）でも、管理画面のトップが1画面に収まるようにする */
const CHART_HEIGHT = 'h-[clamp(9rem,calc(100dvh-34rem),14rem)]';

/** 線を分けて出すときの1本。counts は区切りの順 */
export interface ViewLine {
  key: string;
  name: string;
  color: string;
  counts: number[];
}

/** 読まれた回数の折れ線グラフ。lines を渡すと、合計の1本の代わりに、その線を重ねて出す */
export function ViewsChart({ buckets, caption, lines }: { buckets: Bucket[]; caption: string; lines?: ViewLine[] }) {
  const [active, setActive] = useState<number | null>(null);
  const shown = lines ?? [
    { key: 'total', name: 'Views', color: 'var(--color-emerald-600, #059669)', counts: buckets.map((b) => b.count) },
  ];
  // 回数は整数なので、目盛りが整数になるように上端を偶数にする
  const top = Math.max(2, Math.ceil(Math.max(...shown.flatMap((line) => line.counts)) / 2) * 2);
  const x = (index: number) => ((index + 0.5) / buckets.length) * 100;
  const y = (count: number) => (1 - count / top) * 100;
  const selected = active === null ? undefined : buckets[active];
  const every = Math.ceil(buckets.length / LABEL_COUNT);

  return (
    <>
      <div className="mt-4 flex gap-2" aria-hidden="true">
        <div className={`relative w-8 text-right text-[10px] text-gray-400 ${CHART_HEIGHT}`}>
          {[top, top / 2, 0].map((tick) => (
            <span key={tick} className="absolute right-0 -translate-y-1/2" style={{ top: `${y(tick)}%` }}>
              {tick}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className={`relative ${CHART_HEIGHT}`} onPointerLeave={() => setActive(null)}>
            {[top, top / 2, 0].map((tick) => (
              <div key={tick} className="absolute inset-x-0 border-t border-gray-100" style={{ top: `${y(tick)}%` }} />
            ))}
            {selected && active !== null && (
              <div className="absolute inset-y-0 border-l border-gray-300" style={{ left: `${x(active)}%` }} />
            )}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
              {shown.map((line) => (
                <polyline
                  key={line.key}
                  points={line.counts.map((count, i) => `${x(i)},${y(count)}`).join(' ')}
                  fill="none"
                  stroke={line.color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>
            {/* 線が何本もあるときは点が混み合うので、指している区切りにだけ出す */}
            {shown.flatMap((line) =>
              line.counts.map((count, i) =>
                (!lines && buckets.length <= MAX_DOTS) || i === active ? (
                  <span
                    key={`${line.key}-${i}`}
                    className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white"
                    style={{ left: `${x(i)}%`, top: `${y(count)}%`, backgroundColor: line.color }}
                  />
                ) : null,
              ),
            )}
            {/* 点より広い、区切りの幅ぜんぶを当たり判定にする */}
            <div className="absolute inset-0 flex">
              {buckets.map((b, i) => (
                <div key={b.key} className="flex-1" onPointerEnter={() => setActive(i)} onClick={() => setActive(i)} />
              ))}
            </div>
            {selected && active !== null && !lines && (
              <div
                className="pointer-events-none absolute -top-3 whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-xs text-white"
                style={{ left: `${x(active)}%`, transform: `translateX(-${x(active)}%)` }}
              >
                {selected.name}: {formatViewCount(selected.count)}
              </div>
            )}
            {selected && active !== null && lines && (
              // 線を隠さないように、指している位置の反対側に出す
              <div
                className="pointer-events-none absolute -top-3 z-10 max-w-[75%] rounded-md bg-gray-900 px-2 py-1 text-xs text-white"
                style={x(active) < 50 ? { left: `calc(${x(active)}% + 8px)` } : { right: `calc(${100 - x(active)}% + 8px)` }}
              >
                <p className="text-gray-300">{selected.name}</p>
                {lines.map((line) => (
                  <p key={line.key} className="flex items-center gap-1.5 whitespace-nowrap">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: line.color }} />
                    <span className="min-w-0 truncate">{line.name}</span>
                    <span className="ml-auto pl-2">{line.counts[active]}</span>
                  </p>
                ))}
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

      {/* table は sr-only でも 1px に縮まらず、ページを右と下へ広げるので、箱で包んで隠す */}
      <div className="sr-only">
        <table>
          <caption>{caption}</caption>
          <thead>
            <tr>
              <td />
              {shown.map((line) => (
                <th key={line.key} scope="col">
                  {line.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {buckets.map((b, i) => (
              <tr key={b.key}>
                <th scope="row">{b.name}</th>
                {shown.map((line) => (
                  <td key={line.key}>{formatViewCount(line.counts[i])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
