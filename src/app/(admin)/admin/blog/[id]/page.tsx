'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AdminBlogEditor } from '@/components/AdminBlogEditor';
import { AdminHeader } from '@/components/AdminHeader';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { apiFetch, ApiError } from '@/lib/api';
import { AdminBlogPost } from '@/types/admin';

export default function AdminEditBlogPostPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { admin, loading: authLoading } = useAdminAuth();
  const [post, setPost] = useState<AdminBlogPost | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !admin) {
      router.push('/login');
    }
  }, [authLoading, admin, router]);

  useEffect(() => {
    if (!admin) return;
    apiFetch<AdminBlogPost>(`/api/admin/blog/${id}`)
      .then(setPost)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load the post.'));
  }, [admin, id]);

  if (authLoading || !admin || (!post && !error)) {
    return <div className="flex h-screen items-center justify-center text-gray-500">Loading...</div>;
  }

  return (
    <main className="flex min-h-screen flex-col items-center p-8">
      <div className="w-full max-w-3xl">
        <AdminHeader title="Edit post" showBackLink />
        {post ? <AdminBlogEditor key={post.id} post={post} /> : <p className="text-red-600">{error}</p>}
      </div>
    </main>
  );
}
