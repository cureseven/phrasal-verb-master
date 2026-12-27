'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useI18n } from '@/i18n/I18nContext';
import { HangOn } from '@/components/HangOn';
import { Quiz } from '@/components/Quiz';

export default function UnseenQuizPage() {
  const { user, loading: authLoading } = useAuth();
  const { t, href } = useI18n();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !user) {
      router.push(href('/login'));
    }
  }, [authLoading, user, router, href]);

  if (authLoading || !user) {
    return <div className="flex flex-1 items-center justify-center text-gray-500"><HangOn /></div>;
  }

  // スマホの下の広い余白は、トップのカードと同じく、フッタのキャラクターがボタンに重ならないようにする分
  return (
    <main className="flex flex-1 flex-col items-center px-4 pt-4 pb-24 sm:p-8 bg-gray-50">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-gray-900">{t.unseenQuiz.title}</h1>
          <Link href={href('/mypage')} className="text-sm text-gray-500 hover:underline">
            {t.settings.back}
          </Link>
        </div>
        <Quiz unseen />
      </div>
    </main>
  );
}
