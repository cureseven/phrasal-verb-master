'use client';

import { useState } from 'react';
import { formatPostCount } from '@/lib/blogAnalytics';
import { particleHead } from '@/lib/verbSlug';
import { AdminBlogAnalytics } from '@/types/admin';

type Verb = AdminBlogAnalytics['verbs'][number];

const GROUPINGS = ['verb', 'particle'] as const;

type Grouping = (typeof GROUPINGS)[number];

/** 見出しと、その中に並べるボタンの文字。3語の形（put up with）は、公開ページと同じく up の下に入れる */
function headingAndLabel({ verb, particle }: Verb, grouping: Grouping): [string, string] {
  if (grouping === 'verb') return [verb, particle];
  const head = particleHead(particle);
  return [head, particle === head ? verb : `${verb} ${particle}`];
}

function groupVerbs(verbs: Verb[], grouping: Grouping) {
  const groups = verbs.reduce((map, v) => {
    const [heading, label] = headingAndLabel(v, grouping);
    return map.set(heading, [...(map.get(heading) ?? []), { ...v, label }]);
  }, new Map<string, (Verb & { label: string })[]>());
  return [...groups].sort(([a], [b]) => a.localeCompare(b));
}

/** 取り上げた記事の数ごとの色。添字が本数で、最後は「それ以上」 */
const LEVELS = [
  'border-gray-200 bg-white text-gray-500',
  'border-emerald-200 bg-emerald-200 text-emerald-950',
  'border-emerald-400 bg-emerald-400 text-emerald-950',
  'border-emerald-600 bg-emerald-600 text-white',
  'border-emerald-800 bg-emerald-800 text-white',
];

/** まだ公開した記事にはなく、下書きにだけあるもの */
const DRAFT_ONLY = 'border-amber-300 bg-amber-200 text-amber-950';

const isDraftOnly = (v: Verb) => v.postCount === 0 && v.draftCount > 0;

const colorOf = (v: Verb) => (isDraftOnly(v) ? DRAFT_ONLY : LEVELS[Math.min(v.postCount, LEVELS.length - 1)]);

const describe = (v: Verb) =>
  `${formatPostCount(v.postCount)}, ${v.draftCount} ${v.draftCount === 1 ? 'draft' : 'drafts'}`;

/** 登録している句動詞を verb か particle ごとに並べ、公開した記事が多いほど濃くする。下書きにだけあるものは別の色 */
export function VerbUsageMap({ verbs }: { verbs: AdminBlogAnalytics['verbs'] }) {
  const used = verbs.filter((v) => v.postCount > 0).length;
  const draftOnly = verbs.filter(isDraftOnly).length;
  const [grouping, setGrouping] = useState<Grouping>('verb');
  // APIは動詞、副詞/前置詞の順に並べて返すので、見出しの中の順番はそのまま使う
  const groups = groupVerbs(verbs, grouping);

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-sm font-semibold text-gray-900">
            Phrasal verbs used in the blog
            <span className="ml-2 font-normal text-gray-500">
              {used} / {verbs.length} · {draftOnly} only in drafts
            </span>
          </h2>
          <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
            {GROUPINGS.map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={grouping === key}
                onClick={() => setGrouping(key)}
                className={`rounded-md px-3 py-1 text-xs transition ${
                  grouping === key ? 'bg-white font-semibold text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {key}
              </button>
            ))}
          </div>
        </div>
        <ul className="flex items-center gap-1 text-[10px]" aria-label="Colour by number of posts">
          {LEVELS.map((level, count) => (
            <li key={level} className={`rounded border px-1.5 py-0.5 ${level}`}>
              {count === LEVELS.length - 1 ? `${count}+ posts` : formatPostCount(count)}
            </li>
          ))}
          <li className={`rounded border px-1.5 py-0.5 ${DRAFT_ONLY}`}>Draft only</li>
        </ul>
      </div>
      <ul className="columns-[16rem] gap-x-6">
        {groups.map(([heading, items]) => (
          <li key={heading} className="flex break-inside-avoid items-start gap-2 border-t border-gray-100 py-1">
            <span className="w-16 shrink-0 py-0.5 text-xs font-semibold text-gray-900">{heading}</span>
            <ul className="flex min-w-0 flex-wrap gap-1">
              {items.map((v) => (
                <li
                  key={`${v.verb} ${v.particle}`}
                  title={`${v.verb} ${v.particle}: ${describe(v)}`}
                  className={`rounded border px-1.5 py-0.5 text-xs ${colorOf(v)}`}
                >
                  {v.label}
                  <span className="sr-only"> {describe(v)}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
