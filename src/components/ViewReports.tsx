'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import type { PageKind } from '@/lib/pageKind';
import { formatViewCount, topViews, VIEW_RANGES, viewBuckets, viewTotals, type ViewRange } from '@/lib/viewAnalytics';
import { PostThumbnail } from '@/components/PostThumbnail';
import { ViewsChart } from '@/components/ViewsChart';
import { AdminViewAnalytics } from '@/types/admin';

/**
 * 記事のグラフと、動詞・副詞/前置詞・句動詞のページのグラフ。ログインしている画面で使う。
 * showArticleList を付けると、記事を検索して1本だけ見られる一覧も出す
 */
export function ViewReports({ showArticleList = false }: { showArticleList?: boolean }) {
  const [analytics, setAnalytics] = useState<AdminViewAnalytics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setAnalytics(await apiFetch<AdminViewAnalytics>('/api/admin/analytics'));
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load analytics.');
      }
    };
    load();
  }, []);

  if (error) return <p className="text-red-600">{error}</p>;
  if (!analytics) return <p className="text-gray-500">Loading...</p>;

  return (
    <>
      {/* 広い画面では、記事とページのグラフを横に並べる */}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <ViewReport analytics={analytics} showArticleList={showArticleList} />
        <PageViewReport pageViews={analytics.pageViews} today={analytics.today} />
      </div>
      <p className="mt-2 text-xs text-gray-400">From Google Analytics. Today&apos;s numbers can take a few hours to appear.</p>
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

const POPULAR_LIMIT = 5;
/** 順位の順に使う線の色。色の見え方が違っても隣どうしを区別できる並び */
const LINE_COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac'];
const KIND_LABELS: Record<PageKind, string> = { verb: 'verb', particle: 'particle', phrasal: 'phrasal verb' };

/** グラフで選んでいる期間に、よく読まれた順の一覧 */
function Popular({
  title,
  items,
}: {
  title: string;
  /** color があれば、グラフの線の色として名前の前に出す。thumbnailUrl は記事の一覧だけで渡す */
  items: { key: string; name: string; note?: string; color?: string; thumbnailUrl?: string | null; count: number }[];
}) {
  return (
    <div className="mt-3 border-t border-gray-100 pt-2">
      <h3 className="text-xs font-semibold text-gray-500">{title}</h3>
      {items.length === 0 ? (
        <p className="py-1 text-sm text-gray-500">No views in this period yet.</p>
      ) : (
        <ol className="mt-1">
          {items.map((item, i) => (
            <li key={item.key} className="flex items-baseline gap-2 py-1 text-sm text-gray-700">
              <span className="w-4 shrink-0 text-right text-gray-400">{i + 1}</span>
              {item.color && (
                <span className="h-2 w-2 shrink-0 self-center rounded-full" style={{ backgroundColor: item.color }} />
              )}
              {item.thumbnailUrl !== undefined && (
                <PostThumbnail url={item.thumbnailUrl} className="h-7 w-12 self-center rounded" />
              )}
              <span className="min-w-0 truncate">{item.name}</span>
              {item.note && <span className="shrink-0 text-xs text-gray-400">{item.note}</span>}
              <span className="ml-auto shrink-0 text-gray-500">{formatViewCount(item.count)}</span>
            </li>
          ))}
        </ol>
      )}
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
function PageViewReport({ pageViews, today }: { pageViews: AdminViewAnalytics['pageViews']; today: string }) {
  const [range, setRange] = useState<ViewRange>('30d');
  const [kind, setKind] = useState<PageKind | 'all'>('all');
  const target = kind === 'all' ? pageViews : pageViews.filter((v) => v.kind === kind);
  const buckets = viewBuckets(target, range, today);
  const title = PAGE_FILTERS.find((filter) => filter.key === kind)?.title ?? 'All pages';
  // キーは「種類/スラッグ」。スラッグの - は、句動詞の語の間の空白
  const popular = topViews(viewTotals(target, (v) => `${v.kind}/${v.slug}`, range, today), POPULAR_LIMIT).map(([key, count]) => {
    const [pageKind, slug] = key.split('/') as [PageKind, string];
    return { key, name: slug.replaceAll('-', ' '), note: kind === 'all' ? KIND_LABELS[pageKind] : undefined, count };
  }).map((item, i) => ({ ...item, color: LINE_COLORS[i] }));
  const lines = popular.map(({ key, name, note, color }) => ({
    key,
    // 動詞と副詞のように同じ名前があるので、種類を混ぜて出すときは種類も付ける
    name: note ? `${name} (${note})` : name,
    color,
    counts: viewBuckets(target.filter((v) => `${v.kind}/${v.slug}` === key), range, today).map((b) => b.count),
  }));

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-gray-900">
          {title}
          <span className="ml-2 font-normal text-gray-500">
            {formatViewCount(buckets.reduce((sum, b) => sum + b.count, 0))}
          </span>
        </h2>
        <Segmented options={VIEW_RANGES} value={range} onChange={setRange} />
      </div>
      <div className="mt-2 flex">
        <Segmented options={PAGE_FILTERS} value={kind} onChange={setKind} />
      </div>
      <ViewsChart
        key={`${range}-${kind}`}
        buckets={buckets}
        lines={lines.length > 0 ? lines : undefined}
        caption={`Views of ${title}`}
      />
      <Popular title={`Top ${POPULAR_LIMIT} pages`} items={popular} />
    </section>
  );
}

/** 期間と記事を選んで、読まれた回数を見る */
function ViewReport({ analytics, showArticleList }: { analytics: AdminViewAnalytics; showArticleList: boolean }) {
  const [range, setRange] = useState<ViewRange>('30d');
  const [postId, setPostId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const { today } = analytics;
  const target = postId === null ? analytics.views : analytics.views.filter((v) => v.postId === postId);
  const buckets = viewBuckets(target, range, today);
  const totals = viewTotals(analytics.views, (v) => v.postId, range, today);
  const byId = new Map(analytics.posts.map((post) => [post.id, post]));
  const popular = topViews(totals, POPULAR_LIMIT).map(([id, count], i) => ({
    key: id,
    name: byId.get(id)?.title ?? id,
    thumbnailUrl: byId.get(id)?.thumbnailUrl ?? null,
    color: LINE_COLORS[i],
    count,
  }));
  // 記事を1本選んでいるときは、その記事の線だけを出す
  const lines =
    postId === null
      ? popular.map(({ key, name, color }) => ({
          key,
          name,
          color,
          counts: viewBuckets(analytics.views.filter((v) => v.postId === key), range, today).map((b) => b.count),
        }))
      : [];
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
              {formatViewCount(buckets.reduce((sum, b) => sum + b.count, 0))}
            </span>
          </h2>
          <Segmented options={VIEW_RANGES} value={range} onChange={setRange} />
        </div>
        {/* 期間や記事を変えたら、指していた区切りは忘れる */}
        <ViewsChart
          key={`${range}-${postId}`}
          buckets={buckets}
          lines={lines.length > 0 ? lines : undefined}
          caption={`Views of ${title}`}
        />
        {postId === null && <Popular title={`Top ${POPULAR_LIMIT} articles`} items={popular} />}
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
            {[{ id: null, title: 'All articles', thumbnailUrl: null }, ...matched].map((post) => (
              <li key={post.id ?? 'all'}>
                <button
                  type="button"
                  aria-pressed={postId === post.id}
                  onClick={() => setPostId(post.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-md px-2 py-2 text-left text-sm transition ${
                    postId === post.id ? 'bg-emerald-50 font-semibold text-emerald-800' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <PostThumbnail url={post.thumbnailUrl} className="h-9 w-16 rounded-md" />
                  <span className="min-w-0 flex-1 truncate">{post.title}</span>
                  {post.id !== null && (
                    <span className="shrink-0 text-gray-500">{formatViewCount(totals.get(post.id) ?? 0)}</span>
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
