'use client';

import Link from 'next/link';
import { useState } from 'react';
import { MochiFigure } from '@/components/MochiFigure';
import { useI18n } from '@/i18n/I18nContext';
import { toVerbSlug } from '@/lib/verbSlug';

/** away: 逃げ回っている / coming: 戻ってくる途中 / back: 戻ってきた */
type State = 'away' | 'coming' | 'back';

/** 404の画面。鏡餅は run away していて、come back で呼び戻せる */
export function RunawayMochi() {
  const { t, href } = useI18n();
  const [state, setState] = useState<State>('away');
  const isBack = state === 'back';
  const [verb, particle] = isBack ? ['come', 'back'] : ['run', 'away'];

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-gray-50 px-4 py-10 text-center">
      <p className="bg-linear-to-r from-[#fda4af] to-[#fdba74] bg-clip-text font-[family-name:var(--font-logo-face)] text-8xl text-transparent">
        404
      </p>
      <h1 className="text-xl font-bold text-gray-900">{isBack ? t.notFoundPage.backTitle : t.notFoundPage.title}</h1>
      <p className="text-sm text-gray-500">{isBack ? t.notFoundPage.backBody : t.notFoundPage.body}</p>
      <Link
        href={href(`/verbs/${toVerbSlug(verb, particle)}`)}
        className="text-sm font-semibold text-indigo-600 hover:underline"
      >
        {t.card.viewDetail(`${verb} ${particle}`)}
      </Link>

      <div className="w-full max-w-md overflow-hidden pt-6" aria-hidden="true">
        {state === 'away' ? (
          // 別々の速さで走れるように、2つを重ねて1つずつ描く。後半は左右を反転する
          <div key="away" className="grid">
            <div className="mochi-motion col-start-1 row-start-1 flex justify-center" style={{ animation: 'mochi-run 10.4s linear infinite' }}>
              <MochiFigure pose="running" only="pink" className="h-auto w-48" />
            </div>
            {/* オレンジは3倍の速さで、後から出てきて先にいなくなる */}
            <div className="mochi-motion col-start-1 row-start-1 flex justify-center" style={{ animation: 'mochi-dash 10.4s linear infinite' }}>
              <div className="relative">
                {/* 走っている向きの後ろに出る線（反転するときは一緒に反対側へ回る） */}
                <span className="absolute top-1/2 -right-6 flex flex-col items-start gap-2">
                  <span className="h-1 w-6 rounded-full bg-gray-300" />
                  <span className="h-1 w-10 rounded-full bg-gray-300" />
                  <span className="h-1 w-5 rounded-full bg-gray-300" />
                </span>
                <MochiFigure pose="running" only="orange" className="h-auto w-48" />
              </div>
            </div>
          </div>
        ) : (
          <div
            key="return"
            className="mochi-motion flex justify-center"
            style={{ animation: state === 'coming' ? 'mochi-come-back 0.9s ease-out' : undefined }}
            onAnimationEnd={(event) => {
              // 中の鏡餅の動きの終わりも伝わってくるので、自分の動きだけを見る
              if (state === 'coming' && event.target === event.currentTarget) setState('back');
            }}
          >
            <MochiFigure pose={isBack ? 'returned' : 'running'} className="h-auto w-48" />
          </div>
        )}
      </div>

      <div className="grid w-full max-w-64 gap-3 sm:max-w-md sm:grid-cols-2">
        <button
          type="button"
          disabled={state === 'coming'}
          onClick={() => setState(isBack ? 'away' : 'coming')}
          className="rounded-xl border border-gray-200 bg-white px-6 py-3 font-semibold text-gray-700 shadow-sm transition hover:bg-gray-100 disabled:opacity-50"
        >
          {isBack ? 'run away' : 'come back'}
        </button>
        <Link href={href('/')} className="rounded-xl px-6 py-3 btn-mochi font-semibold shadow transition">
          {t.notFoundPage.goHome}
        </Link>
      </div>
    </main>
  );
}
