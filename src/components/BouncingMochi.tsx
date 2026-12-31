'use client';

import { useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import { MochiFigure, type MochiPose } from '@/components/MochiFigure';
import { mediaUrl } from '@/lib/media';
import { readMochiHidden, storeMochiHidden, subscribeMochiHidden } from '@/lib/mochiVisibility';

interface Props {
  /** 置き場所（absolute か fixed を含める） */
  className: string;
}

const BUTTON_CLASS =
  'rounded-full border border-gray-200 bg-white px-3 py-1 text-xs whitespace-nowrap text-gray-500 shadow-sm hover:text-indigo-600';

// ホバーで出るボタン。言葉どおりのことが起きる
type Trick = 'go back' | 'fall apart';

// 夜（見ている端末の時計で22時〜6時）は寝ている。起こしたら、再読み込みするまで起きたまま
let wokenUp = false;

function isNight(): boolean {
  const hour = new Date().getHours();
  return hour >= 22 || hour < 6;
}

// ぽよぽよ跳ねる2体（飾りなので alt は空）。片付ける（go back）と同じ場所に bring back が残り、
// 崩す（fall apart）と上の玉が落ちて put together で戻る。どちらのボタンが出るかは表示のたびに変わる。
// 夜は寝ていて、wake up で起こす
export function BouncingMochi({ className }: Props) {
  // サーバーでは保存した値が分からないので、分かるまで何も出さない
  const hidden = useSyncExternalStore(subscribeMochiHidden, readMochiHidden, () => null);
  const src = mediaUrl('illustrations/mochi-bounce-0609e1dd.webp');
  // サーバーでは何も描かないので、乱数で決めても食い違わない
  const [trick] = useState<Trick>(() => (Math.random() < 0.5 ? 'go back' : 'fall apart'));
  const [shape, setShape] = useState<'bouncing' | Exclude<MochiPose, 'waiting'>>(() =>
    isNight() && !wokenUp ? 'sleeping' : 'bouncing'
  );

  const wakeUp = () => {
    wokenUp = true;
    setShape('waking');
  };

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
      {shape === 'bouncing' ? (
        <Image src={src} alt="" width={156} height={80} unoptimized className="h-auto w-28 sm:w-38" />
      ) : (
        <MochiFigure pose={shape} className="h-auto w-28 sm:w-38" onDone={() => setShape('bouncing')} />
      )}
      {shape === 'sleeping' && (
        <button type="button" onClick={wakeUp} className={`absolute right-0 bottom-full ${BUTTON_CLASS}`}>
          wake up
        </button>
      )}
      {shape === 'apart' && (
        <button type="button" onClick={() => setShape('joining')} className={`absolute right-0 bottom-full ${BUTTON_CLASS}`}>
          put together
        </button>
      )}
      {shape === 'bouncing' && (
        <button
          type="button"
          onClick={() => (trick === 'go back' ? storeMochiHidden(true) : setShape('apart'))}
          className={`invisible absolute right-0 bottom-full group-focus-within:visible group-hover:visible ${BUTTON_CLASS}`}
        >
          {trick}
        </button>
      )}
    </div>
  );
}
