'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { mediaUrl } from '@/lib/media';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { AdminHeader } from '@/components/AdminHeader';
import { AdminStats } from '@/types/admin';

// 機能要望を受け付ける Google フォーム
const REQUEST_FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSdEj0nA256qOSPlJJndEtY7o5YfiMLjXPVmi7P2f-T0rkq1aA/viewform';
const SPEAK_UP_IMAGE_URL = mediaUrl('illustrations/speak-up-ffbd2372.svg');

export default function AdminDashboardPage() {
  const router = useRouter();
  const { admin, loading: authLoading } = useAdminAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !admin) {
      router.push('/login');
    }
  }, [authLoading, admin, router]);

  useEffect(() => {
    if (!admin) return;
    const load = async () => {
      try {
        const data = await apiFetch<AdminStats>('/api/admin/stats');
        setStats(data);
      } catch {
        setError('データの取得に失敗しました。');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [admin]);

  if (authLoading || !admin) {
    return <div className="flex h-screen items-center justify-center text-gray-500">Loading...</div>;
  }

  return (
    <main className="flex min-h-screen flex-col items-center p-8">
      <div className="w-full max-w-4xl">
        <AdminHeader title="Phrasal Verb Master 管理ダッシュボード" />

        {error && <p className="text-red-600 mb-4">{error}</p>}
        {loading && <p className="text-gray-500">読み込み中...</p>}

        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard label="ユーザー数" value={stats.totalUsers} href="/users" />
            <StatCard label="句動詞数" value={stats.totalPhrasalVerbs} href="/verbs" />
            <StatCard label="覚えた合計" value={stats.totalMemorized} accent="text-emerald-600" />
            <StatCard label="覚えてない合計" value={stats.totalReviewNeeded} accent="text-red-500" />
          </div>
        )}

        <Link
          href="/blog"
          className="mt-4 block rounded-xl border border-gray-200 bg-white p-4 text-sm font-semibold text-gray-900 shadow-sm transition hover:shadow-md"
        >
          ブログを書く →
        </Link>

        <section className="mt-8">
          <h2 className="text-sm font-semibold text-gray-900">機能要望</h2>
          {/* 高さは、狭い画面でもフォーム内がスクロールにならない程度にする */}
          <iframe
            src={`${REQUEST_FORM_URL}?embedded=true`}
            title="機能要望フォーム"
            loading="lazy"
            className="mt-2 h-[1150px] sm:h-[1000px] w-full rounded-xl border border-gray-200 bg-white"
          />
          <a
            href={REQUEST_FORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mx-auto mt-4 flex w-fit flex-col items-center text-sm font-semibold text-indigo-600 hover:underline"
          >
            {SPEAK_UP_IMAGE_URL && <Image src={SPEAK_UP_IMAGE_URL} alt="" width={260} height={180} unoptimized className="h-auto w-40" />}
            speak up ↗
          </a>
        </section>
      </div>
    </main>
  );
}

function StatCard({
  label,
  value,
  accent,
  href,
}: {
  label: string;
  value: number;
  accent?: string;
  href?: string;
}) {
  const content = (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 h-full">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${accent ?? 'text-gray-900'}`}>{value}</p>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block hover:shadow-md transition rounded-xl">
        {content}
      </Link>
    );
  }

  return content;
}
