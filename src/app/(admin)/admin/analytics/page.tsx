'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { AdminHeader } from '@/components/AdminHeader';
import { ViewReports } from '@/components/ViewReports';

export default function AdminAnalyticsPage() {
  const router = useRouter();
  const { admin, loading: authLoading } = useAdminAuth();

  useEffect(() => {
    if (!authLoading && !admin) router.push('/login');
  }, [authLoading, admin, router]);

  if (authLoading || !admin) {
    return <div className="flex h-screen items-center justify-center text-gray-500">Loading...</div>;
  }

  return (
    // 管理画面なので、左右の余白を取らずに横幅いっぱい使う
    <main className="min-h-screen p-4">
      <div className="w-full">
        <AdminHeader title="Analytics" showBackLink />
        <ViewReports showArticleList />
      </div>
    </main>
  );
}
