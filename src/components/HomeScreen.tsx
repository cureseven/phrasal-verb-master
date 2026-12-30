'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useI18n } from '@/i18n/I18nContext';
import { FlashcardDemo } from '@/components/FlashcardDemo';
import { Quiz } from '@/components/Quiz';
import { mediaUrl } from '@/lib/media';
import { HangOn } from '@/components/HangOn';

export function HomeScreen() {
  const { user, loading: authLoading } = useAuth();
  const { t, href } = useI18n();
  const benefits = [
    { title: t.home.benefitListTitle, body: t.home.benefitListBody, imageUrl: mediaUrl('illustrations/home-list-5a36458b.svg') },
    { title: t.home.benefitRecordTitle, body: t.home.benefitRecordBody, imageUrl: mediaUrl('illustrations/home-record-a81e1cdc.svg') },
    { title: t.home.benefitFavoriteTitle, body: t.home.benefitFavoriteBody, imageUrl: mediaUrl('illustrations/home-favorite-440328c7.svg') },
    { title: t.home.benefitRandomTitle, body: t.home.benefitRandomBody, imageUrl: mediaUrl('illustrations/home-random-1251a5af.svg') },
    { title: t.home.benefitUnseenTitle, body: t.home.benefitUnseenBody, imageUrl: mediaUrl('illustrations/home-unseen-acc9532d.svg') },
    { title: t.home.benefitRequestTitle, body: t.home.benefitRequestBody, imageUrl: mediaUrl('illustrations/home-request-256d2fe8.svg') },
  ];

  if (authLoading) {
    return (
      <main className="flex flex-1 items-center justify-center text-gray-500">
        <HangOn />
      </main>
    );
  }

  if (user) {
    // スマホの下の広い余白は、フッタの鏡餅とそのボタンがカードのボタンに重ならないようにする分
    return (
      <main className="flex flex-1 flex-col items-center justify-center px-4 pt-4 pb-24 sm:p-8 bg-gray-50">
        <Quiz />
      </main>
    );
  }

  return (
    <main className="flex-1 bg-gray-50">
      {/* 体験デモ */}
      <section className="px-4 pt-4 pb-10 sm:px-8 sm:pt-12 sm:pb-16">
        <FlashcardDemo />
      </section>

      {/* 新規登録CTA */}
      <section className="flex flex-col items-center text-center px-8 pb-16">
        <Link
          href={href('/signup')}
          className="px-8 py-3 btn-mochi font-semibold rounded-xl shadow transition"
        >
          {t.home.signupCta}
        </Link>
      </section>

      {/* 会員登録の効果 */}
      <section className="max-w-2xl mx-auto px-8 pb-20 lg:max-w-5xl">
        <h2 className="text-center text-xl font-bold text-gray-900 mb-6">
          {t.home.benefitsTitle}
        </h2>
        <ul className="grid gap-4 lg:grid-cols-2">
          {benefits.map((benefit) => (
            <li
              key={benefit.title}
              className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm"
            >
              {benefit.imageUrl && (
                // 見出しと本文で内容が分かるので、altは空（飾り）にする
                <Image
                  src={benefit.imageUrl}
                  alt=""
                  width={400}
                  height={300}
                  unoptimized
                  className="w-28 shrink-0 rounded-xl sm:w-44"
                />
              )}
              <div>
                <h3 className="font-semibold text-gray-900">{benefit.title}</h3>
                <p className="mt-1 text-sm text-gray-600">{benefit.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
