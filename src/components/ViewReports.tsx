'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { blogDateKey } from '@/lib/blog';
import type { PageKind } from '@/lib/pageKind';
import {
  formatBotCount,
  formatTotals,
  formatViewCount,
  VIEW_RANGES,
  viewBuckets,
  viewTotalsByPost,
  VISITOR_FILTERS,
  withVisitor,
  type ViewRange,
  type VisitorFilter,
} from '@/lib/viewAnalytics';
import { ViewsChart } from '@/components/ViewsChart';
import { AdminViewAnalytics } from '@/types/admin';

/**
 * 記事のグラフと、動詞・副詞/前置詞・句動詞のページのグラフ。ログインしている画面で使う。
 * showArticleList を付けると、記事を検索して1本だけ見られる一覧も出す
 */
export function ViewReports({ showArticleList = false }: { showArticleList?: boolean }) {
  const [analytics, setAnalytics] = useState<AdminViewAnalytics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [visitor, setVisitor] = useState<VisitorFilter>('people');

  useEffect(() => {
    const load = async () => {
      try {
        setAnalytics(await apiFetch<AdminViewAnalytics>('/api/admin/analytics'));
      } catch {
        setError('Failed to load analytics.');
      }
    };
    load();
  }, []);

  if (error) return <p className="text-red-600">{error}</p>;
  if (!analytics) return <p className="text-gray-500">Loading...</p>;

  return (
    <>
      <div className="mb-3 flex items-center gap-2 text-xs text-gray-500">
        Visitors
        <Segmented options={VISITOR_FILTERS} value={visitor} onChange={setVisitor} />
      </div>
      {/* 広い画面では、記事とページのグラフを横に並べる */}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <ViewReport analytics={analytics} visitor={visitor} showArticleList={showArticleList} />
        <PageViewReport pageViews={analytics.pageViews} visitor={visitor} />
      </div>
    </>
  );
}

/** どれか1つを選ぶ、横並びのボタン */
function Segmented<K extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly { key: K; label: string }[];
  value: K;
  onChange: (key: K) => void;
}) {
  return (
    <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
      {options.map(({ key, label }) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={`rounded-md px-3 py-1 text-xs transition ${
            value === key ? 'bg-white font-semibold text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

const PAGE_FILTERS: readonly { key: PageKind | 'all'; label: string; title: string }[] = [
  { key: 'all', label: 'All', title: 'All pages' },
  { key: 'verb', label: 'Verbs', title: 'Verb pages' },
  { key: 'particle', label: 'Particles', title: 'Particle pages' },
  { key: 'phrasal', label: 'Phrasal verbs', title: 'Phrasal verb pages' },
];

/** 期間とページの種類を選んで、動詞・副詞/前置詞・句動詞のページが読まれた回数を見る */
function PageViewReport({ pageViews, visitor }: { pageViews: AdminViewAnalytics['pageViews']; visitor: VisitorFilter }) {
  const [range, setRange] = useState<ViewRange>('30d');
  const [kind, setKind] = useState<PageKind | 'all'>('all');
  const target = kind === 'all' ? pageViews : pageViews.filter((v) => v.kind === kind);
  const today = blogDateKey(new Date());
  const buckets = viewBuckets(withVisitor(target, visitor), range, today);
  const bots = viewBuckets(withVisitor(target, 'bots'), range, today).reduce((sum, b) => sum + b.count, 0);
  const title = PAGE_FILTERS.find((filter) => filter.key === kind)?.title ?? 'All pages';

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-gray-900">
          {title}
          <span className="ml-2 font-normal text-gray-500">
            {formatTotals(buckets.reduce((sum, b) => sum + b.count, 0), bots, visitor)}
          </span>
        </h2>
        <Segmented options={VIEW_RANGES} value={range} onChange={setRange} />
      </div>
      <div className="mt-2 flex">
        <Segmented options={PAGE_FILTERS} value={kind} onChange={setKind} />
      </div>
      <ViewsChart key={`${range}-${kind}`} buckets={buckets} caption={`Views of ${title}`} />
    </section>
  );
}

/** 期間と記事を選んで、読まれた回数を見る */
function ViewReport({
  analytics,
  visitor,
  showArticleList,
}: {
  analytics: AdminViewAnalytics;
  visitor: VisitorFilter;
  showArticleList: boolean;
}) {
  const [range, setRange] = useState<ViewRange>('30d');
  const [postId, setPostId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const today = blogDateKey(new Date());
  const target = postId === null ? analytics.views : analytics.views.filter((v) => v.postId === postId);
  const buckets = viewBuckets(withVisitor(target, visitor), range, today);
  const bots = viewBuckets(withVisitor(target, 'bots'), range, today).reduce((sum, b) => sum + b.count, 0);
  const totals = viewTotalsByPost(withVisitor(analytics.views, visitor), range, today);
  const botTotals = viewTotalsByPost(withVisitor(analytics.views, 'bots'), range, today);
  const title = analytics.posts.find((post) => post.id === postId)?.title ?? (showArticleList ? 'All articles' : 'Blog articles');
  const needle = query.trim().toLowerCase();
  const matched = analytics.posts
    .filter((post) => post.title.toLowerCase().includes(needle))
    .toSorted((a, b) => (totals.get(b.id) ?? 0) - (totals.get(a.id) ?? 0));

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="min-w-0 text-sm font-semibold text-gray-900">
            {title}
            <span className="ml-2 font-normal text-gray-500">
              {formatTotals(buckets.reduce((sum, b) => sum + b.count, 0), bots, visitor)}
            </span>
          </h2>
          <Segmented options={VIEW_RANGES} value={range} onChange={setRange} />
        </div>
        {/* 期間や記事を変えたら、指していた区切りは忘れる */}
        <ViewsChart key={`${range}-${postId}`} buckets={buckets} caption={`Views of ${title}`} />
      </section>

      {showArticleList && (
        <section className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search articles by title"
            aria-label="Search articles by title"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <ul className="mt-2 divide-y divide-gray-100">
            {[{ id: null, title: 'All articles' }, ...matched].map((post) => (
              <li key={post.id ?? 'all'}>
                <button
                  type="button"
                  aria-pressed={postId === post.id}
                  onClick={() => setPostId(post.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-md px-2 py-2 text-left text-sm transition ${
                    postId === post.id ? 'bg-emerald-50 font-semibold text-emerald-800' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span className="min-w-0 truncate">{post.title}</span>
                  {post.id !== null && (
                    <span className="shrink-0 text-gray-500">
                      {visitor === 'bots' ? (
                        formatBotCount(totals.get(post.id) ?? 0)
                      ) : (
                        <>
                          {formatViewCount(totals.get(post.id) ?? 0)}
                          {(botTotals.get(post.id) ?? 0) > 0 && (
                            <span className="ml-2 text-xs text-gray-400">{formatBotCount(botTotals.get(post.id) ?? 0)}</span>
                          )}
                        </>
                      )}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
          {matched.length === 0 && <p className="px-2 py-2 text-sm text-gray-500">No articles match.</p>}
        </section>
      )}
    </div>
  );
}
