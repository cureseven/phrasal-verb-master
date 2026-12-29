'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { blogDateKey } from '@/lib/blog';
import { formatViewCount, VIEW_RANGES, viewBuckets, viewTotalsByPost, type ViewRange } from '@/lib/viewAnalytics';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { AdminHeader } from '@/components/AdminHeader';
import { ViewsChart } from '@/components/ViewsChart';
import { AdminViewAnalytics } from '@/types/admin';

export default function AdminAnalyticsPage() {
  const router = useRouter();
  const { admin, loading: authLoading } = useAdminAuth();
  const [analytics, setAnalytics] = useState<AdminViewAnalytics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !admin) router.push('/login');
  }, [authLoading, admin, router]);

  useEffect(() => {
    if (!admin) return;
    const load = async () => {
      try {
        setAnalytics(await apiFetch<AdminViewAnalytics>('/api/admin/analytics'));
      } catch {
        setError('Failed to load analytics.');
      }
    };
    load();
  }, [admin]);

  if (authLoading || !admin) {
    return <div className="flex h-screen items-center justify-center text-gray-500">Loading...</div>;
  }

  return (
    // 管理画面なので、左右の余白を取らずに横幅いっぱい使う
    <main className="min-h-screen p-4">
      <div className="w-full">
        <AdminHeader title="Blog analytics" showBackLink />

        {error && <p className="mb-4 text-red-600">{error}</p>}
        {!analytics && !error && <p className="text-gray-500">Loading...</p>}

        {analytics && <ViewReport analytics={analytics} />}
      </div>
    </main>
  );
}

/** 期間と記事を選んで、読まれた回数を見る */
function ViewReport({ analytics }: { analytics: AdminViewAnalytics }) {
  const [range, setRange] = useState<ViewRange>('30d');
  const [postId, setPostId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const today = blogDateKey(new Date());
  const buckets = viewBuckets(analytics.views, range, today, postId);
  const totals = viewTotalsByPost(analytics.views, range, today);
  const title = analytics.posts.find((post) => post.id === postId)?.title ?? 'All articles';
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
          <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
            {VIEW_RANGES.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                aria-pressed={range === key}
                onClick={() => setRange(key)}
                className={`rounded-md px-3 py-1 text-xs transition ${
                  range === key ? 'bg-white font-semibold text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {/* 期間や記事を変えたら、指していた区切りは忘れる */}
        <ViewsChart key={`${range}-${postId}`} buckets={buckets} caption={`Views of ${title}`} />
      </section>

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
                  <span className="shrink-0 text-gray-500">{formatViewCount(totals.get(post.id) ?? 0)}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
        {matched.length === 0 && <p className="px-2 py-2 text-sm text-gray-500">No articles match.</p>}
      </section>
    </div>
  );
}
