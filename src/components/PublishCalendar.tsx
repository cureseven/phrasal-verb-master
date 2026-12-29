'use client';

import { useState } from 'react';
import Link from 'next/link';
import { blogDateKey } from '@/lib/blog';
import { formatPostCount, MONTHS } from '@/lib/blogAnalytics';
import { AdminPostsOverview } from '@/types/admin';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** month は 1〜12 */
type Month = { year: number; month: number };

function shiftMonth({ year, month }: Month, diff: number): Month {
  const date = new Date(Date.UTC(year, month - 1 + diff, 1));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}

/** 日曜始まりの日付のマス。月の前後の空きは null */
function cellsOf({ year, month }: Month): (number | null)[] {
  const lead = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells = [...Array<null>(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  return [...cells, ...Array<null>((7 - (cells.length % 7)) % 7).fill(null)];
}

/** どの日に何を公開したかを、月ごとに見る */
export function PublishCalendar({ posts }: { posts: AdminPostsOverview['posts'] }) {
  const today = blogDateKey(new Date());
  const [shown, setShown] = useState<Month>(() => ({
    year: Number(today.slice(0, 4)),
    month: Number(today.slice(5, 7)),
  }));
  const prefix = `${shown.year}-${String(shown.month).padStart(2, '0')}`;
  const inMonth = posts.flatMap((post) => {
    const key = blogDateKey(post.publishedAt);
    return key.startsWith(prefix) ? [{ post, key }] : [];
  });
  const arrowClass = 'rounded-md px-3 py-1 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900';

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-1.5 shadow-sm sm:p-3">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" aria-label="Previous month" onClick={() => setShown(shiftMonth(shown, -1))} className={arrowClass}>
          ‹
        </button>
        <h2 className="text-sm font-semibold text-gray-900">
          {MONTHS[shown.month - 1]} {shown.year}
          <span className="ml-2 font-normal text-gray-500">{formatPostCount(inMonth.length)}</span>
        </h2>
        <button type="button" aria-label="Next month" onClick={() => setShown(shiftMonth(shown, 1))} className={arrowClass}>
          ›
        </button>
      </div>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-gray-100 bg-gray-100">
        {WEEKDAYS.map((weekday) => (
          <div key={weekday} className="bg-gray-50 py-1 text-center text-xs text-gray-500">
            {weekday}
          </div>
        ))}
        {cellsOf(shown).map((day, index) => {
          const key = day === null ? null : `${prefix}-${String(day).padStart(2, '0')}`;
          return (
            <div key={index} className="min-h-16 min-w-0 bg-white p-0.5 sm:p-1">
              {day !== null && (
                <span
                  className={`inline-block rounded-full px-1 text-xs ${
                    key === today ? 'bg-gray-900 text-white' : 'text-gray-400'
                  }`}
                >
                  {day}
                </span>
              )}
              {inMonth
                .filter((entry) => entry.key === key)
                .map(({ post }) => (
                  <Link
                    key={post.id}
                    href={`/blog/${post.id}`}
                    title={post.title}
                    className="mt-1 block rounded bg-emerald-50 px-0.5 py-0.5 text-emerald-700 hover:bg-emerald-100 sm:px-1"
                  >
                    {/* 余白と行の省略を同じ要素にすると、余白に次の行がのぞく */}
                    <span className="line-clamp-3 break-all text-[10px] leading-tight sm:line-clamp-2">{post.title}</span>
                  </Link>
                ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}
