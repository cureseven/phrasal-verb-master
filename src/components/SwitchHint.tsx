'use client';

import { useSyncExternalStore } from 'react';
import { createStoredFlag } from '@/lib/storedFlag';
import { useI18n } from '@/i18n/I18nContext';

const hintHidden = createStoredFlag('switchHintHidden', '吹き出しの表示');

/** 下の単語を指さしているキャラクター（形と色はアイコンと同じ） */
function PointingMochi() {
  return (
    <svg viewBox="0 0 64 76" className="h-16 w-[54px] overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="switch-hint-mochi" x1="20" y1="4" x2="44" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fda4af" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <path d="M10,44 C10,32 19,24 32,24 C45,24 54,32 54,44 C54,55 45,60 32,60 C19,60 10,55 10,44 Z" fill="url(#switch-hint-mochi)" />
      <ellipse cx="32" cy="27" rx="15" ry="3.2" fill="#9a3412" opacity="0.18" />
      <path d="M18,20 C18,12 24,6 32,6 C40,6 46,12 46,20 C46,27 40,31 32,31 C24,31 18,27 18,20 Z" fill="url(#switch-hint-mochi)" />
      <ellipse cx="26" cy="12" rx="6" ry="3.2" fill="#fff" opacity="0.4" transform="rotate(-20 26 12)" />
      <ellipse cx="22" cy="46" rx="4" ry="2.4" fill="#fb7185" opacity="0.6" />
      <ellipse cx="42" cy="46" rx="4" ry="2.4" fill="#fb7185" opacity="0.6" />
      <circle cx="25" cy="41" r="2.4" fill="#7c2d12" />
      <circle cx="39" cy="41" r="2.4" fill="#7c2d12" />
      {/* 叫んでいる口 */}
      <path d="M26,47 Q32,58 38,47 Z" fill="#7c2d12" />
      {/* 下の単語を指す、楕円の手 */}
      <g className="switch-hint-hand">
        <ellipse cx="54" cy="60" rx="7" ry="11" fill="url(#switch-hint-mochi)" transform="rotate(-28 54 60)" />
      </g>
    </svg>
  );
}

/**
 * 単語を押すと切り替わることを、キャラクターが target のカードを指して知らせる。
 * go back で片付けると、この端末では出なくなる
 */
export function SwitchHint({ target }: { target: 'verb' | 'particle' }) {
  const { t } = useI18n();
  // サーバーでは保存した値が分からないので、分かるまで出さない
  const hidden = useSyncExternalStore(hintHidden.subscribe, hintHidden.read, () => true);

  if (hidden) {
    return null;
  }

  return (
    // 下の2枚のカードと同じ幅にして、手がそれぞれのカードの上に来るようにする
    <div className="relative mt-2 -mb-2 h-[72px] w-full sm:-mb-5">
      <p className="sr-only">{t.card.switchHint.join(' ')}</p>
      <div
        aria-hidden="true"
        className={`switch-hint-walker absolute bottom-0 -translate-x-1/2 ${target === 'verb' ? 'left-[22%]' : 'left-[72%]'}`}
      >
        {/* 移るたびに作り直して、跳ねる動きと「Tap!」をもう一度出す */}
        <div key={target} className="switch-hint-jumper relative">
          <PointingMochi />
          <span
            className={`switch-hint-pop absolute top-0 rounded-2xl border border-gray-200 bg-white px-3 py-1 text-sm font-semibold whitespace-nowrap text-gray-500 shadow-sm ${
              target === 'verb' ? 'left-full ml-2 origin-left' : 'right-full mr-1 origin-right'
            }`}
          >
            Tap!
          </span>
        </div>
      </div>
      <button
        type="button"
        onClick={() => hintHidden.store(true)}
        className="absolute -top-4 right-0 rounded-full border border-gray-200 bg-white px-2 py-0.5 text-[11px] whitespace-nowrap text-gray-400 shadow-sm hover:text-indigo-600"
      >
        go back <span aria-hidden="true">×</span>
      </button>
    </div>
  );
}
