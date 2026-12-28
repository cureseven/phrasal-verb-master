'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { SpeakButton } from '@/components/SpeakButton';
import { useI18n } from '@/i18n/I18nContext';
import { apiFetch } from '@/lib/api';
import { highlightPhrasalVerb } from '@/lib/highlightPhrasalVerb';
import { toVerbSlug } from '@/lib/verbSlug';
import type { PhrasalVerb } from '@/types/phrasalVerb';

export interface RelatedVerbSets {
  sameParticle: PhrasalVerb[];
  sameVerb: PhrasalVerb[];
  sameParticleRest: number;
  sameVerbRest: number;
}

interface Props {
  verbId: string;
  verb: string;
  particle: string;
  /** サーバーで作った未ログイン向けの並び（「覚えた」が多い順）。検索エンジンにはこれが見える */
  initial: RelatedVerbSets;
  /** 動詞そのもののページがあるか */
  hasHub: boolean;
  /** 副詞/前置詞のページのパス。ページが無ければ null */
  particlePath: string | null;
}

// 詳細ページの「似た句動詞」。ログイン中は、まだ「覚えた」にしていないものに差し替える。
export function RelatedVerbs({ verbId, verb, particle, initial, hasHub, particlePath }: Props) {
  const { user } = useAuth();
  const { locale, t, href } = useI18n();
  const [personalized, setPersonalized] = useState<RelatedVerbSets | null>(null);

  useEffect(() => {
    if (!user) {
      return;
    }
    let cancelled = false;
    apiFetch<RelatedVerbSets>(`/api/verbs/${encodeURIComponent(verbId)}/related?lang=${locale}`)
      .then((data) => {
        if (!cancelled) setPersonalized(data);
      })
      .catch((err: unknown) => {
        // 取れなくても未ログイン向けの並びが出ているので、画面はそのままにする
        console.error('Failed to fetch personalized related verbs:', err);
      });
    return () => {
      cancelled = true;
    };
  }, [user, verbId, locale]);

  const sets = user && personalized ? personalized : initial;

  const column = (heading: string, verbs: PhrasalVerb[], rest: number, restHref: string) => (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-bold text-gray-900">{heading}</h2>
      {verbs.length === 0 ? (
        <p className="mt-3 text-sm text-gray-500">{t.verbDetail.noRelated}</p>
      ) : (
        <ul className="mt-3 divide-y divide-gray-100">
          {verbs.map((v) => (
            // リンクの中にボタンは置けないため、リンクの ::after をカード全体に広げてカードごと押せるようにし、読み上げボタンだけその上に重ねる
            <li key={v.id} className="relative rounded-lg px-2 py-3 hover:bg-gray-50">
              <div className="flex items-center gap-1">
                <Link
                  href={href(`/verbs/${toVerbSlug(v.verb, v.particle)}`)}
                  className="font-bold text-gray-900 after:absolute after:inset-0 after:rounded-lg"
                >
                  {v.verb} <span className="text-emerald-600">{v.particle}</span>
                </Link>
                <span className="relative z-10">
                  <SpeakButton text={`${v.verb} ${v.particle}`} />
                </span>
              </div>
              <p className="mt-0.5 text-sm text-gray-700">{v.meaning}</p>
              {v.examples[0] && (
                <>
                  <p className="mt-1 text-xs italic text-gray-500">
                    {highlightPhrasalVerb(v.examples[0].sentenceEn, v.verb, v.particle)}
                  </p>
                  <p className="text-xs text-gray-400">{v.examples[0].translation}</p>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {rest > 0 && (
        <Link href={href(restHref)} className="mt-2 inline-block px-2 py-1 text-xs text-gray-400 hover:text-indigo-600">
          {t.verbDetail.moreRelated(rest)} <span aria-hidden="true">→</span>
        </Link>
      )}
    </section>
  );

  return (
    <div className="mt-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {column(
          t.verbDetail.sameVerb(verb),
          sets.sameVerb,
          sets.sameVerbRest,
          hasHub ? `/verbs/${verb}` : `/list?verb=${verb}`
        )}
        {column(
          t.verbDetail.sameParticle(particle),
          sets.sameParticle,
          sets.sameParticleRest,
          particlePath ?? `/list?particle=${encodeURIComponent(particle)}`
        )}
      </div>
    </div>
  );
}
