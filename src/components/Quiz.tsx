'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { FavoriteButton } from '@/components/FavoriteButton';
import { SpeakButton } from '@/components/SpeakButton';
import { CardMeaning } from '@/components/CardMeaning';
import { SpeechSpeedToggle } from '@/components/SpeechSpeedToggle';
import { useFavorites } from '@/hooks/useFavorites';
import { highlightPhrasalVerb } from '@/lib/highlightPhrasalVerb';
import { toVerbSlug } from '@/lib/verbSlug';
import { storeDetailOrigin } from '@/lib/detailOrigin';
import { PhrasalVerb } from '@/types/phrasalVerb';
import { useI18n } from '@/i18n/I18nContext';
import { HangOn } from '@/components/HangOn';

/** unseen は、覚えた・覚えてないのどちらも付けていない語だけを出す */
export function Quiz({ unseen = false }: { unseen?: boolean }) {
  const { locale, t, href } = useI18n();
  const [card, setCard] = useState<PhrasalVerb | null>(null);
  const [showMeaning, setShowMeaning] = useState<boolean>(false);
  const [alwaysShow, setAlwaysShow] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [marking, setMarking] = useState<boolean>(false);
  const [done, setDone] = useState<boolean>(false);
  const favorites = useFavorites();

  // 直前の固定モードと固定ワードの値を保持
  const lastModeRef = useRef<'verb_fixed' | 'particle_fixed' | null>(null);
  const lastWordRef = useRef<string | null>(null);

  const fetchNextCard = async (mode?: string, word?: string) => {
    setLoading(true);
    if (!alwaysShow) {
      setShowMeaning(false);
    }
    try {
      let url = `/api/quiz/next?lang=${locale}${unseen ? '&scope=unseen' : ''}`;
      if (mode && word) {
        url += `&mode=${mode}&word=${encodeURIComponent(word)}`;
      }
      // 未確認の語が残っていないときは null が返る
      const data = await apiFetch<PhrasalVerb | null>(url);
      setCard(data);
      setDone(data === null);
    } catch (err) {
      console.error('Failed to fetch card:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- マウント時の初回フェッチ
    fetchNextCard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleMark = async (status: 'memorized' | 'review_needed') => {
    if (!card || marking) return;
    setMarking(true);
    try {
      await apiFetch('/api/progress/mark', {
        method: 'POST',
        body: JSON.stringify({ phrasalVerbId: card.id, status }),
      });
      handleNext();
    } catch (err) {
      console.error('Failed to mark progress:', err);
    } finally {
      setMarking(false);
    }
  };

  // Nextボタン押下時のマルコフ鎖ロジック
  const handleNext = () => {
    let nextMode = lastModeRef.current;
    let nextWord = lastWordRef.current;

    // 履歴が存在する場合、70%の確率で「前回と同じ固定ルール（軸とワード）」を維持する
    if (nextMode !== null && nextWord !== null) {
      const rand = Math.random();
      if (rand >= 0.7) {
        // 残り30%の確率で、軸を入れ替えるか完全ランダムにする
        if (Math.random() < 0.5 && card) {
          // 軸を反転させる（例: verb_fixed だったら particle_fixed にして現在の particle を固定）
          nextMode = nextMode === 'verb_fixed' ? 'particle_fixed' : 'verb_fixed';
          nextWord = nextMode === 'verb_fixed' ? card.verb : card.particle;
        } else {
          // 完全ランダムへ
          nextMode = null;
          nextWord = null;
        }
      }
    }

    lastModeRef.current = nextMode;
    lastWordRef.current = nextWord;
    fetchNextCard(nextMode ?? undefined, nextWord ?? undefined);
  };

  // カードタップ時のハンドラー：クリックした単語を変え、もう一方は固定する（マルコフ鎖の
  // 継続性はNextボタン専用のロジックなので、明示的なクリックには適用しない）
  const handleCardClick = (clickedType: 'verb' | 'particle') => {
    if (!card) return;

    // VERBをクリック ＝ verbを変えたい ＝ particle を固定したい（particle_fixed）
    // PARTICLEをクリック ＝ particleを変えたい ＝ verb を固定したい（verb_fixed）
    const nextMode: 'verb_fixed' | 'particle_fixed' =
      clickedType === 'verb' ? 'particle_fixed' : 'verb_fixed';
    const nextWord = nextMode === 'verb_fixed' ? card.verb : card.particle;

    lastModeRef.current = nextMode;
    lastWordRef.current = nextWord;
    fetchNextCard(nextMode, nextWord);
  };

  const handleAlwaysShowChange = (checked: boolean) => {
    setAlwaysShow(checked);
    if (checked) {
      setShowMeaning(true);
    }
  };

  if (loading && !card) {
    return (
      <div className="flex min-h-[300px] items-center justify-center text-gray-500">
        <HangOn />
      </div>
    );
  }

  if (done) {
    return (
      <p className="flex min-h-[300px] items-center justify-center text-center font-semibold text-gray-900">
        {t.unseenQuiz.done}
      </p>
    );
  }

  const isDisplayed = showMeaning || alwaysShow;

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto gap-3 sm:gap-6">
      <div className="flex gap-3 w-full sm:gap-4">
        {/* VERBカード */}
        <button
          onClick={() => handleCardClick('verb')}
          className="flex-1 bg-indigo-50 border-2 border-indigo-300 rounded-2xl p-3 shadow-md sm:p-6 hover:border-indigo-500 transition text-center cursor-pointer group"
        >
          <span className="text-xs text-indigo-600 block font-semibold sm:mb-1">VERB</span>
          <span className="text-2xl font-bold text-gray-900 group-hover:text-indigo-600">
            {card?.verb}
          </span>
        </button>

        {/* PARTICLEカード */}
        <button
          onClick={() => handleCardClick('particle')}
          className="flex-1 bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-3 shadow-md sm:p-6 hover:border-emerald-500 transition text-center cursor-pointer group"
        >
          <span className="text-xs text-emerald-600 block font-semibold sm:mb-1">PARTICLE</span>
          <span className="text-2xl font-bold text-gray-900 group-hover:text-emerald-600">
            {card?.particle}
          </span>
        </button>
      </div>

      {favorites.error && <p className="text-sm text-red-600">{favorites.error}</p>}

      <div
        onClick={() => !alwaysShow && setShowMeaning(!showMeaning)}
        className={`relative w-full bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-gray-200 min-h-[120px] flex flex-col justify-center items-center text-center transition ${
          !alwaysShow ? 'cursor-pointer hover:bg-gray-50' : 'cursor-default'
        }`}
      >
        {card && (
          // 訳の開閉が起きないように、星のクリックはここで止める
          <div className="absolute top-1 right-1" onClick={(event) => event.stopPropagation()}>
            <FavoriteButton
              size={24}
              active={favorites.ids?.has(card.id) ?? false}
              disabled={loading || !favorites.ids || favorites.pending.has(card.id)}
              onClick={() => favorites.toggle(card.id)}
            />
          </div>
        )}
        {isDisplayed ? (
          <div className="space-y-2 w-full sm:space-y-3">
            {card && (
              // 右上の星と重ならないようにする
              <div className="pr-5">
                <CardMeaning card={card} />
              </div>
            )}
            <ul className="space-y-2">
              {card?.examples.map((ex) => (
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
              {card && (
                <Link
                  href={href(`/verbs/${toVerbSlug(card.verb, card.particle)}`)}
                  onClick={(event) => {
                    // 訳の開閉が起きないようにする
                    event.stopPropagation();
                    storeDetailOrigin(unseen ? 'unseenQuiz' : 'top');
                  }}
                  className="text-xs font-semibold text-indigo-600 hover:underline sm:text-sm"
                >
                  {t.card.viewDetail(`${card.verb} ${card.particle}`)}
                </Link>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-400">{t.card.showTranslation}</p>
        )}
      </div>

      <div className="w-full flex flex-col gap-2 sm:gap-4">
        <label className="flex items-center justify-center gap-2 text-sm text-gray-600 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={alwaysShow}
            onChange={(e) => handleAlwaysShowChange(e.target.checked)}
            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
          />
          {t.card.alwaysShowTranslation}
        </label>

        <div className="flex gap-3 w-full">
          <button
            onClick={() => handleMark('review_needed')}
            disabled={marking}
            className="flex-1 py-2.5 sm:py-3 bg-white border-2 border-red-400 text-red-600 font-semibold rounded-xl shadow-sm hover:bg-red-50 transition disabled:opacity-50"
          >
            {t.common.reviewNeeded}
          </button>
          <button
            onClick={() => handleMark('memorized')}
            disabled={marking}
            className="flex-1 py-2.5 sm:py-3 bg-white border-2 border-emerald-500 text-emerald-600 font-semibold rounded-xl shadow-sm hover:bg-emerald-50 transition disabled:opacity-50"
          >
            {t.common.memorized}
          </button>
        </div>

        <button
          onClick={handleNext}
          className="w-full py-2.5 sm:py-3 btn-mochi font-semibold rounded-xl shadow-lg transition"
        >
          {t.card.next}
        </button>
      </div>
    </div>
  );
}
