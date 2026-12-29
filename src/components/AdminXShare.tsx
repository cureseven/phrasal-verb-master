'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch, ApiError } from '@/lib/api';
import { X_MAX_LENGTH, xIntentUrl, xPostLength } from '@/lib/xPost';

interface XDraft {
  text: string;
  url: string;
}

/** 公開した記事の X 投稿文を AI に書いてもらい、X の投稿画面に渡す。autoWrite は公開した直後だけ true */
export function AdminXShare({ postId, autoWrite }: { postId: string; autoWrite: boolean }) {
  const [draft, setDraft] = useState<XDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const autoWritten = useRef(false);

  const write = useCallback(async () => {
    setError(null);
    setBusy(true);
    try {
      setDraft(await apiFetch<XDraft>(`/api/admin/blog/${postId}/x-text`, { method: 'POST' }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't write the post. Try again.");
    }
    setBusy(false);
  }, [postId]);

  useEffect(() => {
    if (!autoWrite || autoWritten.current) return;
    autoWritten.current = true;
    void write();
  }, [autoWrite, write]);

  const length = draft ? xPostLength(draft.text) : 0;
  const tooLong = length > X_MAX_LENGTH;

  return (
    <section className="flex max-h-[70vh] flex-col gap-3 overflow-y-auto rounded-xl border border-gray-200 bg-white p-4 text-left shadow-lg">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-semibold text-gray-900">Post on X</h2>
        <button type="button" onClick={write} disabled={busy} className="text-sm text-indigo-600 hover:underline disabled:opacity-50">
          {busy ? 'Writing…' : draft ? 'Write again' : 'Write with AI'}
        </button>
      </div>

      {draft && (
        <>
          <textarea
            value={draft.text}
            onChange={(e) => setDraft({ ...draft, text: e.target.value })}
            aria-label="Post text for X"
            className="min-h-32 rounded-lg border border-gray-300 px-3 py-2 text-sm leading-6"
          />
          <p className="text-xs break-all text-gray-400">Link added below the text: {draft.url}</p>
          <p className={`text-xs ${tooLong ? 'text-red-600' : 'text-gray-400'}`}>
            {length} / {X_MAX_LENGTH}
          </p>
          {tooLong || !draft.text.trim() ? (
            <p className="text-sm text-red-600">{tooLong ? 'Too long for X. Shorten the text.' : 'The text is empty.'}</p>
          ) : (
            <a
              href={xIntentUrl(draft.text, draft.url)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-gray-900 py-3 text-center font-semibold text-white hover:bg-gray-800"
            >
              Open in X
            </a>
          )}
          <p className="text-xs text-gray-400">X opens with whichever account is active. Check that it is @phrasal_master.</p>
        </>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
    </section>
  );
}
