'use client';

import { useRef, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { useI18n } from '@/i18n/I18nContext';

interface Props {
  status: 'memorized' | 'review_needed';
  /** 消える件数。0件のときは押せない */
  count: number;
  /** 消し終わったら呼ぶ */
  onReset: () => void;
}

/** 覚えた／覚えてないの記録を、確認のモーダルを出してからまとめて消す */
export function ResetProgressButton({ status, count, onReset }: Props) {
  const { t, errorMessage } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const label = status === 'memorized' ? t.common.memorized : t.common.reviewNeeded;

  const open = () => {
    setError(null);
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  const reset = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch('/api/progress/reset', { method: 'POST', body: JSON.stringify({ status }) });
      onReset();
      close();
    } catch (err) {
      console.error('学習状況のリセットに失敗しました:', err);
      setError(errorMessage(err, t.mypage.resetFailed));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        disabled={count === 0}
        aria-label={`${label}: ${t.mypage.reset}`}
        className="text-xs text-gray-400 underline hover:text-red-500 disabled:invisible"
      >
        {t.mypage.reset}
      </button>
      {/* 中身の外（暗い所）を押したときだけ、dialog 自身がクリックの相手になる */}
      <dialog
        ref={dialog}
        onClick={(event) => event.target === event.currentTarget && !submitting && close()}
        aria-label={t.mypage.resetTitle}
        className="m-auto w-[min(92vw,360px)] rounded-2xl border border-gray-200 bg-white p-0 text-left backdrop:bg-black/60"
      >
        <div className="p-6">
          <h2 className="text-base font-bold text-gray-900">{t.mypage.resetTitle}</h2>
          <p className="mt-2 text-sm text-gray-600">{t.mypage.resetBody(label, count)}</p>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
          <div className="mt-5 flex gap-3">
            <button
              type="button"
              onClick={close}
              disabled={submitting}
              className="flex-1 rounded-xl border border-gray-300 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
            >
              {t.mypage.resetCancel}
            </button>
            <button
              type="button"
              onClick={reset}
              disabled={submitting}
              className="flex-1 rounded-xl border-2 border-red-400 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              {submitting ? t.mypage.resetting : t.mypage.resetConfirm}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
