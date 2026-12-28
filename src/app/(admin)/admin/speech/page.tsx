'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AdminHeader } from '@/components/AdminHeader';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { apiFetch } from '@/lib/api';
import type { SpeechRanking, SpeechRankingEntry } from '@/lib/speechKind';

function RankingList({ title, entries }: { title: string; entries: SpeechRankingEntry[] }) {
  return (
    <section>
      <h2 className="mb-3 text-sm font-bold text-gray-900">{title}</h2>
      <ol className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white shadow-sm">
        {entries.map((entry, i) => (
          <li key={entry.text} className="flex items-baseline gap-3 p-3 text-sm">
            <span className="w-6 shrink-0 text-right text-xs text-gray-400">{i + 1}</span>
            <span className="flex-1 text-gray-900">{entry.text}</span>
            <span className="shrink-0 font-semibold text-gray-900">{entry.count} {entry.count === 1 ? 'play' : 'plays'}</span>
          </li>
        ))}
        {entries.length === 0 && <li className="p-6 text-center text-sm text-gray-400">No plays recorded yet.</li>}
      </ol>
    </section>
  );
}

export default function AdminSpeechPage() {
  const router = useRouter();
  const { admin, loading: authLoading } = useAdminAuth();
  const [ranking, setRanking] = useState<SpeechRanking | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !admin) {
      router.push('/login');
    }
  }, [authLoading, admin, router]);

  useEffect(() => {
    if (!admin) return;
    apiFetch<SpeechRanking>('/api/admin/speech')
      .then(setRanking)
      .catch((err: unknown) => {
        console.error('Failed to load the play ranking:', err);
        setError('Failed to load the ranking.');
      });
  }, [admin]);

  if (authLoading || !admin) {
    return <div className="flex h-screen items-center justify-center text-gray-500">Loading...</div>;
  }

  return (
    <main className="flex min-h-screen flex-col items-center p-8">
      <div className="w-full max-w-4xl">
        <AdminHeader title="Audio play ranking" showBackLink />

        {error && <p className="mb-4 text-red-600">{error}</p>}
        {!ranking && !error && <p className="text-gray-500">Loading...</p>}

        {ranking && (
          <div className="grid items-start gap-6 md:grid-cols-2">
            <RankingList title="Phrasal verbs and verbs (top 50)" entries={ranking.phrase} />
            <RankingList title="Example sentences (top 50)" entries={ranking.example} />
          </div>
        )}
      </div>
    </main>
  );
}
