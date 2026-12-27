'use client';

import Image from 'next/image';
import { useRef } from 'react';
import { useI18n } from '@/i18n/I18nContext';

interface Props {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** 縮んでいるときの置き場所と大きさ */
  className: string;
}

/** 押すと大きく表示する画像。put away ボタン・画像の外を押す・Esc で片付ける */
export function ZoomableImage({ src, alt, width, height, className }: Props) {
  const { t } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label={t.common.zoomImage(alt)}
        className={`cursor-zoom-in ${className}`}
      >
        {/* SVGは拡大しても劣化せず最適化の効果も無いため、R2から直接読み込む */}
        <Image src={src} alt={alt} width={width} height={height} unoptimized priority className="h-auto w-full rounded-2xl" />
      </button>
      {/* 中身の外（暗い所）を押したときだけ、dialog 自身がクリックの相手になる */}
      <dialog
        ref={dialog}
        onClick={(event) => event.target === event.currentTarget && close()}
        aria-label={alt}
        className="m-auto w-[min(92vw,720px,100vh)] max-w-none bg-transparent p-0 backdrop:bg-black/70"
      >
        <div className="flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={close}
            className="rounded-full border border-gray-200 bg-white px-3 py-1 text-xs whitespace-nowrap text-gray-500 shadow-sm hover:text-indigo-600"
          >
            put away <span aria-hidden="true">×</span>
          </button>
          <Image src={src} alt="" width={width} height={height} unoptimized className="h-auto w-full rounded-2xl" />
        </div>
      </dialog>
    </>
  );
}
