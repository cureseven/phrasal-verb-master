'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { useI18n } from '@/i18n/I18nContext';
import { readDetailOrigin } from '@/lib/detailOrigin';

// 表示している間に行き先は変わらないので、購読はしない
const subscribe = () => () => {};

/** 詳細ページの戻るリンク。トップや未確認の問題から来たときはそこへ、それ以外は一覧へ戻る */
export function DetailBackLink() {
  const { locale, t } = useI18n();
  // サーバーでの描画（検索エンジンが読む内容）は一覧へのリンクにする
  const origin = useSyncExternalStore(subscribe, readDetailOrigin, () => 'list' as const);

  const destinations = {
    top: { href: `/${locale}`, label: t.verbDetail.backToTop },
    list: { href: `/${locale}/list`, label: t.verbDetail.backToList },
    unseenQuiz: { href: `/${locale}/mypage/quiz`, label: t.verbDetail.backToQuiz },
  };

  return (
    <Link href={destinations[origin].href} className="text-sm text-gray-500 hover:underline">
      {destinations[origin].label}
    </Link>
  );
}
