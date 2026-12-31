'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AdminHeader } from '@/components/AdminHeader';
import { PostThumbnail } from '@/components/PostThumbnail';
import { PublishCalendar } from '@/components/PublishCalendar';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { apiFetch } from '@/lib/api';
import { formatAdminDate } from '@/lib/blog';
import { AdminBlogListItem } from '@/types/admin';

const TABS = [
  { key: 'draft', label: 'Drafts' },
  { key: 'published', label: 'Published' },
] as const;

type Tab = (typeof TABS)[number]['key'];

/** 記事の日付。公開日がない下書きは、最後に直した日 */
const dateOf = (post: AdminBlogListItem) => post.publishedAt ?? post.updatedAt;

/** タブの記事を、日付の新しい順に返す */
function postsIn(tab: Tab, posts: AdminBlogListItem[]): AdminBlogListItem[] {
  return posts
    .filter((post) => post.isPublished === (tab === 'published'))
    .sort((a, b) => Date.parse(dateOf(b)) - Date.parse(dateOf(a)));
}

export default function AdminBlogPage() {
  const router = useRouter();
  const { admin, loading: authLoading } = useAdminAuth();
  const [posts, setPosts] = useState<AdminBlogListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('draft');

  useEffect(() => {
    if (!authLoading && !admin) {
      router.push('/login');
    }
  }, [authLoading, admin, router]);

  useEffect(() => {
    if (!admin) return;
    apiFetch<AdminBlogListItem[]>('/api/admin/blog')
      .then(setPosts)
      .catch(() => setError('Failed to load posts.'));
  }, [admin]);

  if (authLoading || !admin) {
    return <div className="flex h-screen items-center justify-center text-gray-500">Loading...</div>;
  }

  const shown = posts ? postsIn(tab, posts) : null;

  return (
    <main className="flex min-h-screen flex-col items-center p-8">
      <div className="w-full max-w-3xl">
        <AdminHeader title="Blog" showBackLink />

        <div className="mb-3 flex items-center justify-between">
          <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
            {TABS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                aria-pressed={tab === key}
                onClick={() => setTab(key)}
                className={`rounded-md px-3 py-1.5 text-sm transition ${
                  tab === key ? 'bg-white font-semibold text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {label}
                {posts && ` ${postsIn(key, posts).length}`}
              </button>
            ))}
          </div>
          <Link
            href="/blog/new"
            className="rounded-lg bg-gray-900 px-4 py-2 text-sm text-white transition hover:bg-gray-800"
          >
            New post
          </Link>
        </div>

        {error && <p className="mb-4 text-red-600">{error}</p>}
        {!posts && !error && <p className="text-gray-500">Loading...</p>}

        {tab === 'published' && shown && (
          <div className="mb-4">
            <PublishCalendar
              posts={shown.map((post) => ({ id: post.id, title: post.title, publishedAt: dateOf(post) }))}
            />
          </div>
        )}
        {shown && (
          <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white shadow-sm">
            {shown.map((post) => (
              <li key={post.id}>
                <Link href={`/blog/${post.id}`} className="flex items-center gap-3 p-4 hover:bg-gray-50">
                  <PostThumbnail url={post.thumbnailUrl} className="h-[54px] w-24 rounded-lg" />
                  <span className="flex-1 font-semibold text-gray-900">
                    {post.title}
                    {post.category === 'release' && (
                      <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-normal whitespace-nowrap text-amber-800">
                        Release notes
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 text-xs text-gray-400">
                    {formatAdminDate(dateOf(post))}
                  </span>
                </Link>
              </li>
            ))}
            {shown.length === 0 && (
              <li className="p-6 text-center text-sm text-gray-400">
                {tab === 'draft' ? 'No drafts.' : 'No published posts.'}
              </li>
            )}
          </ul>
        )}
      </div>
    </main>
  );
}
