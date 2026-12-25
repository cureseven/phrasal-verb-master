'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AdminHeader } from '@/components/AdminHeader';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { apiFetch } from '@/lib/api';
import { formatBlogDate } from '@/lib/blog';
import { AdminBlogPostSummary } from '@/types/admin';

export default function AdminBlogPage() {
  const router = useRouter();
  const { admin, loading: authLoading } = useAdminAuth();
  const [posts, setPosts] = useState<AdminBlogPostSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !admin) {
      router.push('/login');
    }
  }, [authLoading, admin, router]);

  useEffect(() => {
    if (!admin) return;
    apiFetch<AdminBlogPostSummary[]>('/api/admin/blog')
      .then(setPosts)
      .catch(() => setError('記事一覧の取得に失敗しました。'));
  }, [admin]);

  if (authLoading || !admin) {
    return <div className="flex h-screen items-center justify-center text-gray-500">Loading...</div>;
  }

  return (
    <main className="flex min-h-screen flex-col items-center p-8">
      <div className="w-full max-w-3xl">
        <AdminHeader title="ブログ" showBackLink />

        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm text-gray-500">{posts && `全${posts.length}件`}</p>
          <Link
            href="/blog/new"
            className="rounded-lg bg-gray-900 px-4 py-2 text-sm text-white transition hover:bg-gray-800"
          >
            記事を書く
          </Link>
        </div>

        {error && <p className="mb-4 text-red-600">{error}</p>}
        {!posts && !error && <p className="text-gray-500">読み込み中...</p>}

        {posts && (
          <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white shadow-sm">
            {posts.map((post) => (
              <li key={post.id}>
                <Link href={`/blog/${post.id}`} className="flex items-center gap-3 p-4 hover:bg-gray-50">
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${
                      post.isPublished ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {post.isPublished ? '公開中' : '下書き'}
                  </span>
                  <span className="flex-1 font-semibold text-gray-900">{post.title}</span>
                  <span className="shrink-0 text-xs text-gray-400">
                    {formatBlogDate(post.publishedAt ?? post.updatedAt)}
                  </span>
                </Link>
              </li>
            ))}
            {posts.length === 0 && <li className="p-6 text-center text-sm text-gray-400">記事はまだありません。</li>}
          </ul>
        )}
      </div>
    </main>
  );
}
