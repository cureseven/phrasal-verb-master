'use client';

import { MochiFigure } from '@/components/MochiFigure';
import { useI18n } from '@/i18n/I18nContext';

/** 読み込み中の表示。言葉は hang on（ちょっと待って）で、読み上げには各言語の「読み込み中」を伝える */
export function HangOn() {
  const { t } = useI18n();
  return (
    <span role="status" aria-label={t.common.loading} className="inline-flex flex-col items-center gap-1 text-sm text-gray-500">
      <MochiFigure pose="waiting" className="h-auto w-24" />
      hang on
    </span>
  );
}
