'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AdminBlogEditor } from '@/components/AdminBlogEditor';
import { AdminHeader } from '@/components/AdminHeader';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

export default function AdminNewBlogPostPage() {
  const router = useRouter();
  const { admin, loading: authLoading } = useAdminAuth();

  useEffect(() => {
    if (!authLoading && !admin) {
      router.push('/login');
    }
  }, [authLoading, admin, router]);

  if (authLoading || !admin) {
    return <div className="flex h-screen items-center justify-center text-gray-500">Loading...</div>;
  }

  return (
    <main className="flex min-h-screen flex-col items-center p-8">
      <div className="w-full max-w-3xl">
        <AdminHeader title="New post" showBackLink />
        <AdminBlogEditor />
      </div>
    </main>
  );
}
