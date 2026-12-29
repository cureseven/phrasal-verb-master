'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { AdminHeader } from '@/components/AdminHeader';
import { PhrasalVerb } from '@/types/phrasalVerb';

export default function AdminVerbsPage() {
  const router = useRouter();
  const { admin, loading: authLoading } = useAdminAuth();
  const [verbs, setVerbs] = useState<PhrasalVerb[]>([]);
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
        const data = await apiFetch<PhrasalVerb[]>('/api/verbs');
        setVerbs(data);
      } catch {
        setError('Failed to load phrasal verbs.');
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
        <AdminHeader title="Phrasal verbs" showBackLink />

        <div className="flex items-center justify-between mb-3">
          <p className="text-sm text-gray-500">Total: {verbs.length}</p>
          <Link
            href="/verbs/new"
            className="text-sm px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition"
          >
            Add phrasal verb
          </Link>
        </div>

        {error && <p className="text-red-600 mb-4">{error}</p>}
        {loading && <p className="text-gray-500">Loading...</p>}

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-gray-500">
                <th className="p-3">
                  <span className="sr-only">Picture</span>
                </th>
                <th className="p-3">Verb</th>
                <th className="p-3">Particle</th>
                <th className="p-3">Meaning</th>
                <th className="hidden p-3 sm:table-cell">Examples</th>
              </tr>
            </thead>
            <tbody>
              {verbs.map((v) => (
                <tr
                  key={v.id}
                  onClick={() => router.push(`/verbs/${v.id}`)}
                  className="border-b border-gray-100 last:border-0 cursor-pointer hover:bg-gray-50"
                >
                  <td className="py-2 pl-3">
                    <Image
                      src={v.illustration?.url ?? '/icon.svg'}
                      alt=""
                      width={64}
                      height={48}
                      unoptimized
                      className={`h-9 w-12 max-w-none rounded-md sm:h-12 sm:w-16 ${v.illustration ? '' : 'bg-indigo-50 object-contain p-2'}`}
                    />
                  </td>
                  <td className="p-3 font-semibold text-indigo-600">{v.verb}</td>
                  <td className="p-3 font-semibold text-emerald-600">{v.particle}</td>
                  <td className="p-3">{v.meaning}</td>
                  <td className="hidden p-3 text-gray-500 italic sm:table-cell">{v.examples[0]?.sentenceEn}</td>
                </tr>
              ))}
              {!loading && verbs.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-gray-400">
                    No phrasal verbs yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
