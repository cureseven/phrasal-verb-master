'use client';

import Image from 'next/image';
import { useSyncExternalStore } from 'react';
import { createStoredFlag } from '@/lib/storedFlag';
import { useI18n } from '@/i18n/I18nContext';

const hintHidden = createStoredFlag('switchHintHidden', '吹き出しの表示');

/** 単語を押すと切り替わることを、キャラクターが吹き出しで知らせる。put away で片付けると、この端末では出なくなる */
export function SwitchHint() {
  const { t } = useI18n();
  // サーバーでは保存した値が分からないので、分かるまで出さない
  const hidden = useSyncExternalStore(hintHidden.subscribe, hintHidden.read, () => true);

  if (hidden) {
    return null;
  }

  return (
    <div className="mt-2 flex items-center justify-center gap-3">
      <Image src="/icon.svg" alt="" width={48} height={48} unoptimized className="h-12 w-12 shrink-0" />
      <div className="relative min-w-0 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-xs text-gray-500 shadow-sm">
        <p>
          {t.card.switchHint.map((phrase) => (
            <span key={phrase} className="inline-block">
              {phrase}
            </span>
          ))}
        </p>
        <button
          type="button"
          onClick={() => hintHidden.store(true)}
          className="absolute -top-3 -right-3 rounded-full border border-gray-200 bg-white px-2 py-0.5 text-[11px] whitespace-nowrap text-gray-400 shadow-sm hover:text-indigo-600"
        >
          put away <span aria-hidden="true">×</span>
        </button>
        {/* 左のキャラクターに向けた吹き出しのしっぽ */}
        <span
          aria-hidden="true"
          className="absolute top-1/2 -left-[5px] h-2.5 w-2.5 -translate-y-1/2 rotate-45 border-b border-l border-gray-200 bg-white"
        />
      </div>
    </div>
  );
}
