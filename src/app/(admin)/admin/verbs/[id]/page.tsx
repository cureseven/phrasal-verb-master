'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { apiFetch, ApiError } from '@/lib/api';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { AdminHeader } from '@/components/AdminHeader';
import {
  AdminVerbTranslationFields,
  emptyLocalizedText,
} from '@/components/AdminVerbTranslationFields';
import { AdminPhrasalVerb, AdminVerbExample, LocalizedText } from '@/types/admin';

export default function AdminVerbDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { admin, loading: authLoading } = useAdminAuth();
  const [verb, setVerb] = useState<AdminPhrasalVerb | null>(null);
  const [meanings, setMeanings] = useState<LocalizedText>(emptyLocalizedText);
  const [examples, setExamples] = useState<AdminVerbExample[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!authLoading && !admin) {
      router.push('/login');
    }
  }, [authLoading, admin, router]);

  useEffect(() => {
    if (!admin) return;
    const load = async () => {
      try {
        const data = await apiFetch<AdminPhrasalVerb>(`/api/admin/verbs/${id}`);
        setVerb(data);
        setMeanings(data.meanings);
        setExamples(data.examples);
      } catch {
        setError('Failed to load the phrasal verb.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [admin, id]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch(`/api/admin/verbs/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ meanings, examples }),
      });
      router.push('/verbs');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!verb) return;
    if (!confirm(`Delete "${verb.verb} ${verb.particle}"? This can't be undone.`)) {
      return;
    }
    setDeleting(true);
    try {
      await apiFetch(`/api/admin/verbs/${id}`, { method: 'DELETE' });
      router.push('/verbs');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete.');
      setDeleting(false);
    }
  };

  if (authLoading || !admin || loading) {
    return <div className="flex h-screen items-center justify-center text-gray-500">Loading...</div>;
  }

  if (!verb) {
    return (
      <main className="flex min-h-screen flex-col items-center p-8">
        <div className="w-full max-w-lg">
          <AdminHeader title="Edit phrasal verb" showBackLink />
          <p className="text-red-600">{error || 'Phrasal verb not found.'}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center p-8">
      <div className="w-full max-w-lg">
        <AdminHeader title="Edit phrasal verb" showBackLink />

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex flex-col gap-4"
        >
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1 text-sm text-gray-700">
              Verb
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-gray-500">
                {verb.verb}
              </div>
            </div>
            <div className="flex flex-col gap-1 text-sm text-gray-700">
              Particle
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-gray-500">
                {verb.particle}
              </div>
            </div>
          </div>
          <p className="text-xs text-gray-400 -mt-2">
            The verb and particle identify the phrasal verb, so they cannot be changed. To change them, delete it and register it again.
          </p>

          <AdminVerbTranslationFields
            meanings={meanings}
            onMeaningsChange={setMeanings}
            examples={examples}
            onExamplesChange={setExamples}
          />

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={submitting || deleting}
            className="mt-2 w-full py-3 bg-gray-900 text-white font-semibold rounded-xl shadow hover:bg-gray-800 transition disabled:opacity-50"
          >
            {submitting ? 'Updating...' : 'Update'}
          </button>

          <button
            type="button"
            onClick={handleDelete}
            disabled={submitting || deleting}
            className="w-full py-3 bg-white border-2 border-red-400 text-red-600 font-semibold rounded-xl hover:bg-red-50 transition disabled:opacity-50"
          >
            {deleting ? 'Deleting...' : 'Delete this phrasal verb'}
          </button>
        </form>
      </div>
    </main>
  );
}
