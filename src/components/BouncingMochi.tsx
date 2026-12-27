'use client';

import { useSyncExternalStore } from 'react';
import Image from 'next/image';
import { mediaUrl } from '@/lib/media';
import { readMochiHidden, storeMochiHidden, subscribeMochiHidden } from '@/lib/mochiVisibility';

interface Props {
  /** 置き場所（absolute を含める） */
  className: string;
}

const BUTTON_CLASS =
  'rounded-full border border-gray-200 bg-white px-3 py-1 text-xs whitespace-nowrap text-gray-500 shadow-sm hover:text-indigo-600';

// ぽよぽよ跳ねる2体（飾りなので alt は空）。片付けると、同じ場所に戻すボタンだけが残る
export function BouncingMochi({ className }: Props) {
  // サーバーでは保存した値が分からないので、分かるまで何も出さない
  const hidden = useSyncExternalStore(subscribeMochiHidden, readMochiHidden, () => null);
  const src = mediaUrl('illustrations/mochi-bounce-0609e1dd.webp');

  if (!src || hidden === null) {
    return null;
  }

  if (hidden) {
    return (
      <button type="button" onClick={() => storeMochiHidden(false)} className={`mb-1 ${BUTTON_CLASS} ${className}`}>
        bring back
      </button>
    );
  }

  return (
    // ホバーできない端末では、タップしてフォーカスが当たるとボタンが出る
    <div tabIndex={0} className={`group outline-none ${className}`}>
      <Image src={src} alt="" width={156} height={80} unoptimized className="h-auto w-28 sm:w-38" />
      <button
        type="button"
        onClick={() => storeMochiHidden(true)}
        className={`invisible absolute right-0 bottom-full group-focus-within:visible group-hover:visible ${BUTTON_CLASS}`}
      >
        put away
      </button>
    </div>
  );
}
