'use client';

import { useSyncExternalStore, type MouseEvent } from 'react';
import { useI18n } from '@/i18n/I18nContext';
import {
  readSpeechSpeed,
  storeSpeechSpeed,
  subscribeSpeechSpeed,
  type SpeechSpeed,
} from '@/lib/speechSpeed';

const SPEEDS: SpeechSpeed[] = ['slow', 'normal'];

export function SpeechSpeedToggle() {
  const { t } = useI18n();
  // サーバーでの描画では保存した値が分からないので「標準」にしておく
  const current = useSyncExternalStore(subscribeSpeechSpeed, readSpeechSpeed, () => 'normal' as const);

  return (
    // 「タップで訳を表示」する枠の中に置いても、枠の開閉が起きないようにする
    <div
      role="group"
      aria-label={t.common.speechSpeed}
      onClick={(event: MouseEvent) => event.stopPropagation()}
      className="inline-flex items-center gap-1 text-xs"
    >
      {/* グループの名前（aria-label）と同じ文言なので、読み上げでは重ねない */}
      <span aria-hidden="true" className="mr-1 text-gray-500">
        {t.common.speechSpeed}
      </span>
      {SPEEDS.map((speed) => (
        <button
          key={speed}
          type="button"
          aria-pressed={current === speed}
          onClick={() => storeSpeechSpeed(speed)}
          className={`rounded-full border px-2.5 py-1 ${
            current === speed
              ? 'border-indigo-500 font-semibold text-indigo-600'
              : 'border-gray-200 text-gray-400 hover:bg-gray-100'
          }`}
        >
          {speed === 'slow' ? t.common.speechSlow : t.common.speechNormal}
        </button>
      ))}
    </div>
  );
}
