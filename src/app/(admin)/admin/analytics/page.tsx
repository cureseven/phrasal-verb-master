'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { AdminHeader } from '@/components/AdminHeader';
import { PostCountChart } from '@/components/PostCountChart';
import { PublishCalendar } from '@/components/PublishCalendar';
import { VerbUsageMap } from '@/components/VerbUsageMap';
import { AdminBlogAnalytics } from '@/types/admin';

export default function AdminAnalyticsPage() {
  const router = useRouter();
  const { admin, loading: authLoading } = useAdminAuth();
  const [analytics, setAnalytics] = useState<AdminBlogAnalytics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !admin) router.push('/login');
  }, [authLoading, admin, router]);

  useEffect(() => {
    if (!admin) return;
    const load = async () => {
      try {
        setAnalytics(await apiFetch<AdminBlogAnalytics>('/api/admin/analytics'));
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

        {analytics && (
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <PublishCalendar posts={analytics.posts} />
              <PostCountChart publishedAt={analytics.posts.map((post) => post.publishedAt)} />
            </div>
            <VerbUsageMap verbs={analytics.verbs} />
          </div>
        )}
      </div>
    </main>
  );
}
