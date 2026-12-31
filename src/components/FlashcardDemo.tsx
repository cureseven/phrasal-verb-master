'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { PhrasalVerb } from '@/types/phrasalVerb';
import { highlightPhrasalVerb } from '@/lib/highlightPhrasalVerb';
import { toVerbSlug } from '@/lib/verbSlug';
import { storeDetailOrigin } from '@/lib/detailOrigin';
import { useI18n } from '@/i18n/I18nContext';
import { SpeakButton } from '@/components/SpeakButton';
import { CardMeaning } from '@/components/CardMeaning';
import { SpeechSpeedToggle } from '@/components/SpeechSpeedToggle';
import { HangOn } from '@/components/HangOn';
import { SwitchHint } from '@/components/SwitchHint';

type RelatedType = 'verb' | 'particle';

/** 指しているカードを何回押されたら、別のカードへ移るか */
const TAPS_BEFORE_MOVE = 2;

export function FlashcardDemo() {
  const { locale, t, href, errorMessage } = useI18n();
  const [card, setCard] = useState<PhrasalVerb | null>(null);
  const [showMeaning, setShowMeaning] = useState(false);
  const [alwaysShow, setAlwaysShow] = useState(false);
  // 案内のキャラクターが指すカードと、そのカードが押された回数
  const [hint, setHint] = useState<{ target: RelatedType; taps: number }>({ target: 'particle', taps: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadRandom = async () => {
      try {
        const data = await apiFetch<PhrasalVerb>(`/api/quiz/next?lang=${locale}`);
        setCard(data);
      } catch (err) {
        setError(errorMessage(err, t.card.fetchFailed));
      } finally {
        setLoading(false);
      }
    };
    loadRandom();
  }, [locale, t, errorMessage]);

  const handleWordClick = async (clickedType: RelatedType) => {
    if (!card) return;
    setHint((current) => {
      if (clickedType !== current.target) return current;
      if (current.taps + 1 < TAPS_BEFORE_MOVE) return { ...current, taps: current.taps + 1 };
      return { target: current.target === 'verb' ? 'particle' : 'verb', taps: 0 };
    });
    // クリックした方を変えたいので、逆側（変えたくない方）を固定条件として問い合わせる
    const fixedType: RelatedType = clickedType === 'verb' ? 'particle' : 'verb';
    const fixedValue = fixedType === 'verb' ? card.verb : card.particle;

    try {
      const related = await apiFetch<PhrasalVerb[]>(
        `/api/verbs/related?type=${fixedType}&value=${encodeURIComponent(fixedValue)}&exclude=${encodeURIComponent(card.id)}&lang=${locale}`
      );
      const candidates = related.filter((v) => v.id !== card.id);
      if (candidates.length === 0) return;
      const next = candidates[Math.floor(Math.random() * candidates.length)];
      setCard(next);
      if (!alwaysShow) {
        setShowMeaning(false);
      }
    } catch (err) {
      setError(errorMessage(err, t.card.switchFailed));
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center text-gray-500">
        <HangOn />
      </div>
    );
  }

  if (error || !card) {
    return (
      <div className="flex min-h-[300px] items-center justify-center text-red-600">
        {error || t.card.notFound}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto gap-3 sm:gap-6">
      <SwitchHint target={hint.target} />

      <div className="flex gap-3 w-full sm:gap-4">
        <button
          onClick={() => handleWordClick('verb')}
          className="flex-1 bg-indigo-50 border-2 border-indigo-300 rounded-2xl p-3 shadow-md sm:p-6 hover:border-indigo-500 transition text-center cursor-pointer group"
        >
          <span className="text-xs text-indigo-600 block font-semibold sm:mb-1">VERB</span>
          <span className="text-2xl font-bold text-gray-900 group-hover:text-indigo-600">
            {card.verb}
          </span>
        </button>

        <button
          onClick={() => handleWordClick('particle')}
          className="flex-1 bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-3 shadow-md sm:p-6 hover:border-emerald-500 transition text-center cursor-pointer group"
        >
          <span className="text-xs text-emerald-600 block font-semibold sm:mb-1">PARTICLE</span>
          <span className="text-2xl font-bold text-gray-900 group-hover:text-emerald-600">
            {card.particle}
          </span>
        </button>
      </div>

      <div
        onClick={() => !alwaysShow && setShowMeaning(!showMeaning)}
        className={`w-full bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-gray-200 min-h-[120px] flex flex-col justify-center items-center text-center transition ${
          !alwaysShow ? 'cursor-pointer hover:bg-gray-50' : 'cursor-default'
        }`}
      >
        {showMeaning || alwaysShow ? (
          <div className="space-y-2 w-full sm:space-y-3">
            <CardMeaning card={card} />
            <ul className="space-y-2">
              {card.examples.map((ex) => (
                // keyを例文にして、カードが変わったら読み上げを止める
                <li key={ex.sentenceEn} className="flex items-start justify-between gap-2 text-left">
                  <div>
                    <p className="text-sm text-gray-500 italic">
                      {highlightPhrasalVerb(ex.sentenceEn, card.verb, card.particle)}
                    </p>
                    <p className="text-xs text-gray-400">{ex.translation}</p>
                  </div>
                  <SpeakButton text={ex.sentenceEn} />
                </li>
              ))}
            </ul>
            <div className="flex flex-col items-end gap-1 sm:gap-2">
              <SpeechSpeedToggle />
              <Link
                href={href(`/verbs/${toVerbSlug(card.verb, card.particle)}`)}
                onClick={(event) => {
                  // 訳の開閉が起きないようにする
                  event.stopPropagation();
                  storeDetailOrigin('top');
                }}
                className="text-xs font-semibold text-indigo-600 hover:underline sm:text-sm"
              >
                {t.card.viewDetail(`${card.verb} ${card.particle}`)}
              </Link>
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-400">{t.card.showTranslation}</p>
        )}
      </div>

      <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={alwaysShow}
          onChange={(e) => {
            setAlwaysShow(e.target.checked);
            if (e.target.checked) {
              setShowMeaning(true);
            }
          }}
          className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
        />
        {t.card.alwaysShowTranslation}
      </label>
    </div>
  );
}
