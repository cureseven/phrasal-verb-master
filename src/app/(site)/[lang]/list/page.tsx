'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { PhrasalVerb } from '@/types/phrasalVerb';
import { FavoriteButton } from '@/components/FavoriteButton';
import { VerbFilterChips } from '@/components/VerbFilterChips';
import { useAuth } from '@/contexts/AuthContext';
import { useFavorites } from '@/hooks/useFavorites';
import { useI18n } from '@/i18n/I18nContext';
import { toVerbSlug } from '@/lib/verbSlug';
import { storeDetailOrigin } from '@/lib/detailOrigin';
import { searchVerbs } from '@/lib/searchVerbs';
import { buildFacets, type FacetAxis } from '@/lib/verbFacets';
import { HangOn } from '@/components/HangOn';
import { SignupGate } from '@/components/SignupGate';
import type { VerbPreview } from '@/lib/verbPreview';

type StatusFilter = '' | 'memorized' | 'review_needed';

// 一度に表示する件数
const PAGE_SIZE = 30;

export default function ListPage() {
  const { user, loading: authLoading } = useAuth();
  const { locale, t, href } = useI18n();
  const [allVerbs, setAllVerbs] = useState<PhrasalVerb[]>([]);
  const [statusFilteredVerbs, setStatusFilteredVerbs] = useState<PhrasalVerb[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const [axis, setAxis] = useState<FacetAxis>('verb');
  const [selectedWord, setSelectedWord] = useState('');
  // 絞り込み条件が変わったら最初の件数に戻すため、どの条件で増やしたかも持つ
  const [paging, setPaging] = useState({ key: '', limit: PAGE_SIZE });
  const [selectedStatus, setSelectedStatus] = useState<StatusFilter>('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const favorites = useFavorites();
  // 未ログインは、サーバーが返す最初の1行ぶんだけを持つ
  const [preview, setPreview] = useState<VerbPreview | null>(null);

  // マイページの ?status=review_needed や ?favorite=1、詳細ページの「他n件」の ?verb=get や ?particle=up のディープリンクに対応
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initial = params.get('status');
    if (initial === 'memorized' || initial === 'review_needed') {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- window.locationはSSR時に読めないため初回マウント時に同期する
      setSelectedStatus(initial);
    }
    if (params.get('favorite') === '1') {
      setFavoritesOnly(true);
    }
    for (const linked of ['verb', 'particle'] as const) {
      const word = params.get(linked);
      if (word) {
        setAxis(linked);
        setSelectedWord(word);
      }
    }
  }, []);

  // 絞り込みボタンを作るための全件取得（ステータス絞り込みには影響されない）
  useEffect(() => {
    if (!user) {
      return;
    }
    const load = async () => {
      try {
        const data = await apiFetch<PhrasalVerb[]>(`/api/verbs?lang=${locale}`);
        setAllVerbs(data);
      } catch {
        setError(t.list.fetchFailed);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, locale, t]);

  // 未ログインは、検索や絞り込みのたびにサーバーへ聞く。入力の途中では聞かないように少し待つ
  useEffect(() => {
    if (authLoading || user) {
      return;
    }
    let cancelled = false;
    const query = new URLSearchParams({ lang: locale, keyword, axis, word: selectedWord });
    const timer = setTimeout(() => {
      apiFetch<VerbPreview>(`/api/verbs/preview?${query}`)
        .then((data) => {
          if (!cancelled) setPreview(data);
        })
        .catch((err: unknown) => {
          console.error('一覧の取得に失敗しました:', err);
          if (!cancelled) setError(t.list.fetchFailed);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [authLoading, user, locale, t, keyword, axis, selectedWord]);

  // 学習ステータスはユーザーごとのデータのためサーバー側で絞り込む
  useEffect(() => {
    if (!selectedStatus || !user) {
      return;
    }
    const load = async () => {
      try {
        const data = await apiFetch<PhrasalVerb[]>(
          `/api/verbs?status=${encodeURIComponent(selectedStatus)}&lang=${locale}`
        );
        setStatusFilteredVerbs(data);
      } catch {
        setError(t.list.fetchFailed);
      }
    };
    load();
  }, [selectedStatus, user, locale, t]);

  const baseVerbs = selectedStatus && user && statusFilteredVerbs ? statusFilteredVerbs : allVerbs;

  // お気に入りの読み込みが終わるまでは絞り込まない
  const favoriteFilter = user && favoritesOnly ? favorites.ids : null;

  // 検索・お気に入り・学習状況まで絞ったもの。絞り込みボタンの件数はここから数える
  const matchedVerbs = useMemo(
    () => searchVerbs(baseVerbs, keyword).filter((v) => !favoriteFilter || favoriteFilter.has(v.id)),
    [baseVerbs, keyword, favoriteFilter]
  );
  const memberFacets = useMemo(() => buildFacets(allVerbs, matchedVerbs, axis), [allVerbs, matchedVerbs, axis]);
  const facets = user ? memberFacets : (preview?.facets ?? []);
  const filteredVerbs = useMemo(
    () =>
      matchedVerbs
        .filter((v) => !selectedWord || v[axis] === selectedWord)
        .toSorted((a, b) => a.verb.localeCompare(b.verb) || a.particle.localeCompare(b.particle)),
    [matchedVerbs, axis, selectedWord]
  );

  const shownVerbs = user ? filteredVerbs : (preview?.verbs ?? []);
  const total = user ? filteredVerbs.length : (preview?.total ?? 0);
  const pending = authLoading || (user ? loading : preview === null);

  const filterKey = JSON.stringify([keyword, axis, selectedWord, selectedStatus, favoritesOnly]);
  const limit = paging.key === filterKey ? paging.limit : PAGE_SIZE;
  const restCount = total - limit;

  const switchAxis = (next: FacetAxis) => {
    setAxis(next);
    setSelectedWord('');
  };

  return (
    <main className="flex flex-1 flex-col items-center p-8 bg-gray-50">
      <div className="w-full max-w-4xl">
        <h1 className="text-xl font-bold text-gray-900 mb-6">{t.list.title}</h1>

        <input
          type="search"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder={t.list.searchPlaceholder}
          aria-label={t.list.searchPlaceholder}
          className="w-full mb-4 rounded-lg border border-gray-300 px-4 py-2 bg-white text-base focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="inline-flex gap-1 rounded-lg bg-gray-100 p-1">
            {(['verb', 'particle'] as const).map((a) => (
              <button
                key={a}
                type="button"
                aria-pressed={axis === a}
                onClick={() => switchAxis(a)}
                className={`rounded-md px-3 py-1 text-sm ${
                  axis === a ? 'bg-white font-semibold text-gray-900 shadow-sm' : 'text-gray-500'
                }`}
              >
                {a === 'particle' ? t.list.byParticle : t.list.byVerb}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {user && (
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as StatusFilter)}
                className="rounded-lg border border-gray-300 px-3 py-2 bg-white text-sm"
              >
                <option value="">{t.list.statusAll}</option>
                <option value="memorized">{t.common.memorized}</option>
                <option value="review_needed">{t.common.reviewNeeded}</option>
              </select>
            )}

            {user && (
              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={favoritesOnly}
                  onChange={(e) => setFavoritesOnly(e.target.checked)}
                  className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                />
                {t.favorite.only}
              </label>
            )}
          </div>
        </div>

        <div className="mb-4">
          {/* 切り口を変えたら開閉の状態も戻す */}
          <VerbFilterChips key={axis} tone={axis} facets={facets} selected={selectedWord} onSelect={setSelectedWord} />
        </div>

        {pending && <p className="text-gray-500"><HangOn /></p>}
        {error && <p className="text-red-600">{error}</p>}
        {user && favorites.error && <p className="mb-3 text-red-600">{favorites.error}</p>}

        {!pending && !error && (
          <>
            <p className="text-sm text-gray-500 mb-3">{t.common.count(total)}</p>
            {total === 0 && <p className="text-gray-500">{t.list.noResults}</p>}
            <SignupGate
              variant="row"
              total={total}
              className="grid grid-cols-1 gap-x-6 sm:grid-cols-2"
              items={shownVerbs.slice(0, limit).map((v) => (
                // リンクの中にボタンは置けないため、リンクの ::after を行全体に広げ、お気に入りボタンだけその上に重ねる
                <li key={v.id} className="relative flex items-center gap-3 border-b border-gray-200 px-2 py-2 hover:bg-gray-100">
                  <Link
                    href={href(`/verbs/${toVerbSlug(v.verb, v.particle)}`)}
                    onClick={() => storeDetailOrigin('list')}
                    className="w-32 shrink-0 font-bold text-gray-900 after:absolute after:inset-0"
                  >
                    {v.verb} <span className="text-emerald-600">{v.particle}</span>
                  </Link>
                  <span className="flex-1 py-1 text-sm text-gray-600">{v.meaning}</span>
                  {user && (
                    <span className="relative z-10">
                      <FavoriteButton
                        size={18}
                        active={favorites.ids?.has(v.id) ?? false}
                        disabled={!favorites.ids || favorites.pending.has(v.id)}
                        onClick={() => favorites.toggle(v.id)}
                      />
                    </span>
                  )}
                </li>
              ))}
            />
            {user && restCount > 0 && (
              <div className="mt-6 text-center">
                <button
                  type="button"
                  onClick={() => setPaging({ key: filterKey, limit: limit + PAGE_SIZE })}
                  className="rounded-lg border border-gray-300 bg-white px-5 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100"
                >
                  {t.list.showMore(restCount)}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
