'use client';

import { useSyncExternalStore } from 'react';
import { createStoredFlag } from '@/lib/storedFlag';
import { useI18n } from '@/i18n/I18nContext';

const hintHidden = createStoredFlag('switchHintHidden', '吹き出しの表示');

/** 単語を押すと切り替わることを知らせる吹き出し。put away で片付けると、この端末では出なくなる */
export function SwitchHint() {
  const { t } = useI18n();
  // サーバーでは保存した値が分からないので、分かるまで出さない
  const hidden = useSyncExternalStore(hintHidden.subscribe, hintHidden.read, () => true);

  if (hidden) {
    return null;
  }

  return (
    <div className="relative mt-2 rounded-2xl border border-gray-200 bg-white px-4 pt-3 pb-2 text-xs text-gray-500 shadow-sm">
      <p>{t.card.switchHint}</p>
      <button
        type="button"
        onClick={() => hintHidden.store(true)}
        className="absolute -top-3 -right-3 rounded-full border border-gray-200 bg-white px-2 py-0.5 text-[11px] whitespace-nowrap text-gray-400 shadow-sm hover:text-indigo-600"
      >
        put away <span aria-hidden="true">×</span>
      </button>
      {/* 下の単語に向けた吹き出しのしっぽ */}
      <span
        aria-hidden="true"
        className="absolute -bottom-[5px] left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-r border-b border-gray-200 bg-white"
      />
    </div>
  );
}
