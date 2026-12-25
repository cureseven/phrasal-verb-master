'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { PhrasalVerb } from '@/types/phrasalVerb';
import { FavoriteButton } from '@/components/FavoriteButton';
import { useAuth } from '@/contexts/AuthContext';
import { useFavorites } from '@/hooks/useFavorites';
import { useI18n } from '@/i18n/I18nContext';
import { highlightPhrasalVerb } from '@/lib/highlightPhrasalVerb';
import { toVerbSlug } from '@/lib/verbSlug';
import { searchVerbs } from '@/lib/searchVerbs';

type StatusFilter = '' | 'memorized' | 'review_needed';

export default function ListPage() {
  const { user } = useAuth();
  const { locale, t, href } = useI18n();
  const [allVerbs, setAllVerbs] = useState<PhrasalVerb[]>([]);
  const [statusFilteredVerbs, setStatusFilteredVerbs] = useState<PhrasalVerb[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const [selectedVerb, setSelectedVerb] = useState('');
  const [selectedParticle, setSelectedParticle] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<StatusFilter>('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const favorites = useFavorites();

  // マイページなどからの ?status=review_needed や ?favorite=1 のディープリンクに対応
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
  }, []);

  // ドロップダウンの選択肢を作るための全件取得（ステータス絞り込みには影響されない）
  useEffect(() => {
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
  }, [locale, t]);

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

  const verbOptions = useMemo(
    () => Array.from(new Set(allVerbs.map((v) => v.verb))).sort(),
    [allVerbs]
  );
  const particleOptions = useMemo(
    () => Array.from(new Set(allVerbs.map((v) => v.particle))).sort(),
    [allVerbs]
  );

  const baseVerbs = selectedStatus && user && statusFilteredVerbs ? statusFilteredVerbs : allVerbs;

  // お気に入りの読み込みが終わるまでは絞り込まない
  const favoriteFilter = user && favoritesOnly ? favorites.ids : null;

  const filteredVerbs = useMemo(
    () =>
      searchVerbs(baseVerbs, keyword).filter(
        (v) =>
          (!selectedVerb || v.verb === selectedVerb) &&
          (!selectedParticle || v.particle === selectedParticle) &&
          (!favoriteFilter || favoriteFilter.has(v.id))
      ),
    [baseVerbs, keyword, selectedVerb, selectedParticle, favoriteFilter]
  );

  return (
    <main className="flex min-h-screen flex-col items-center p-8 bg-gray-50">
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

        <div className="flex flex-wrap gap-4 mb-6">
          <select
            value={selectedVerb}
            onChange={(e) => setSelectedVerb(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 bg-white text-sm"
          >
            <option value="">{t.list.verbAll}</option>
            {verbOptions.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>

          <select
            value={selectedParticle}
            onChange={(e) => setSelectedParticle(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 bg-white text-sm"
          >
            <option value="">{t.list.particleAll}</option>
            {particleOptions.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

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

        {loading && <p className="text-gray-500">{t.common.loading}</p>}
        {error && <p className="text-red-600">{error}</p>}
        {user && favorites.error && <p className="mb-3 text-red-600">{favorites.error}</p>}

        {!loading && !error && (
          <>
            <p className="text-sm text-gray-500 mb-3">{t.common.count(filteredVerbs.length)}</p>
            {filteredVerbs.length === 0 && <p className="text-gray-500">{t.list.noResults}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {filteredVerbs.map((v) => (
                // リンクの中にボタンは置けないため、リンクの ::after をカード全体に広げ、お気に入りボタンだけその上に重ねる
                <div
                  key={v.id}
                  className="relative bg-white rounded-xl border border-gray-200 shadow-sm p-4 hover:border-indigo-300 hover:shadow transition"
                >
                  <Link
                    href={href(`/verbs/${toVerbSlug(v.verb, v.particle)}`)}
                    className="block pr-8 font-bold text-gray-900 after:absolute after:inset-0 after:rounded-xl"
                  >
                    {v.verb} <span className="text-emerald-600">{v.particle}</span>
                  </Link>
                  {user && (
                    <span className="absolute right-2 top-2 z-10">
                      <FavoriteButton
                        active={favorites.ids?.has(v.id) ?? false}
                        disabled={!favorites.ids || favorites.pending.has(v.id)}
                        onClick={() => favorites.toggle(v.id)}
                      />
                    </span>
                  )}
                  <p className="text-sm text-gray-700 mt-1">{v.meaning}</p>
                  {v.examples[0] && (
                    <p className="text-xs text-gray-400 italic mt-2">
                      &quot;{highlightPhrasalVerb(v.examples[0].sentenceEn, v.verb, v.particle)}&quot;
                    </p>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
