'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useI18n } from '@/i18n/I18nContext';

// 曇りガラスの奥に並べる見せかけの件数の上限
const MAX_PLACEHOLDERS = 6;

interface Props {
  /** 中身のある li（key を付ける）。未ログインには最初の1行ぶんしか渡らない */
  items: ReactNode[];
  /** 本当の件数 */
  total: number;
  /** 奥に並べる形。card は画像つきのカード、row は一覧の1行 */
  variant: 'card' | 'row';
  /** ul の class。sm 以上で2列になるグリッドを前提にしている */
  className: string;
}

/** 本物の中身を持たない灰色の帯。ガラスを外されても、何も読めない */
function Placeholder({ variant }: { variant: Props['variant'] }) {
  if (variant === 'row') {
    return (
      <li className="flex items-center gap-3 border-b border-gray-200 px-2 py-3">
        <span className="h-4 w-24 rounded bg-emerald-200" />
        <span className="h-3 flex-1 rounded bg-gray-300" />
      </li>
    );
  }
  return (
    <li className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="h-20 w-28 shrink-0 rounded-lg bg-indigo-100" />
        <span className="flex-1 space-y-2">
          <span className="block h-5 w-28 rounded bg-emerald-200" />
          <span className="block h-3 w-full rounded bg-gray-300" />
        </span>
      </div>
      <span className="mt-4 block h-3 w-11/12 rounded bg-gray-300" />
      <span className="mt-2 block h-3 w-2/3 rounded bg-gray-200" />
    </li>
  );
}

/**
 * ログインしていない人には最初の1行だけを見せ、その下は曇りガラス越しの見せかけにして会員登録へ案内する。
 * 隠れている中身はブラウザに送らない（送らないのは呼び出し側の役目）。
 */
export function SignupGate({ items, total, variant, className }: Props) {
  const { user, loading } = useAuth();
  const { t, href } = useI18n();

  if (user || total <= 1) {
    return <ul className={className}>{items}</ul>;
  }

  // 1行は、狭い画面では1件、sm 以上では2件
  return (
    <div>
      <ul className={`${className} max-sm:[&>li:nth-child(2)]:hidden`}>{items.slice(0, 2)}</ul>
      <div className={`relative mt-3 min-h-40 ${total === 2 ? 'sm:hidden' : ''}`}>
        <div aria-hidden="true" className="max-h-96 overflow-hidden select-none">
          <ul className={`${className} blur-sm`}>
            {Array.from({ length: Math.min(total - 1, MAX_PLACEHOLDERS) }, (_, i) => (
              <Placeholder key={i} variant={variant} />
            ))}
          </ul>
        </div>
        {/* ログインを確かめている間は、会員の人に案内がちらつかないように出さない */}
        {!loading && (
          <div className="absolute inset-0 flex items-start justify-center px-4 pt-6">
            <div className="rounded-2xl border border-gray-200 bg-white px-6 py-4 text-center shadow-lg">
              <p className="text-sm font-semibold text-gray-900">{t.signupGate.message}</p>
              <Link href={href('/signup')} className="mt-3 inline-block rounded-xl px-5 py-2 text-sm font-semibold btn-mochi">
                {t.signupGate.link}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
