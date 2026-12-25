'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useI18n } from '@/i18n/I18nContext';
import { apiFetch } from '@/lib/api';

// ログイン中のユーザーのお気に入り。読み込みが終わるまで ids は null。
export function useFavorites() {
  const { user } = useAuth();
  const { t, errorMessage } = useI18n();
  const [ids, setIds] = useState<ReadonlySet<string> | null>(null);
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      return;
    }
    let cancelled = false;
    apiFetch<{ ids: string[] }>('/api/favorites')
      .then((data) => {
        if (!cancelled) setIds(new Set(data.ids));
      })
      .catch((err: unknown) => {
        console.error('Failed to fetch favorites:', err);
        if (!cancelled) setError(errorMessage(err, t.favorite.fetchFailed));
      });
    return () => {
      cancelled = true;
    };
  }, [user, t, errorMessage]);

  // 押した直後に表示を切り替え、保存できなければ元に戻す
  const toggle = useCallback(
    async (verbId: string) => {
      if (!ids) return;
      const adding = !ids.has(verbId);
      const withValue = (set: ReadonlySet<string>, value: boolean) => {
        const next = new Set(set);
        if (value) next.add(verbId);
        else next.delete(verbId);
        return next;
      };
      setError(null);
      setPending((set) => withValue(set, true));
      setIds((set) => set && withValue(set, adding));
      try {
        await apiFetch(`/api/favorites/${encodeURIComponent(verbId)}`, { method: adding ? 'PUT' : 'DELETE' });
      } catch (err) {
        console.error('Failed to update favorite:', err);
        setIds((set) => set && withValue(set, !adding));
        setError(errorMessage(err, t.favorite.updateFailed));
      } finally {
        setPending((set) => withValue(set, false));
      }
    },
    [ids, t, errorMessage]
  );

  return { ids, pending, error, toggle };
}
