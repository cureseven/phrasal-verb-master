'use client';

import { FavoriteButton } from '@/components/FavoriteButton';
import { useAuth } from '@/contexts/AuthContext';
import { useFavorites } from '@/hooks/useFavorites';

// 詳細ページはサーバーで作って使い回すため、ログイン中の人向けのボタンはブラウザ側で出す
export function DetailFavoriteButton({ verbId }: { verbId: string }) {
  const { user } = useAuth();
  const { ids, pending, error, toggle } = useFavorites();

  if (!user) {
    return null;
  }

  return (
    <>
      <FavoriteButton
        size={24}
        active={ids?.has(verbId) ?? false}
        disabled={!ids || pending.has(verbId)}
        onClick={() => toggle(verbId)}
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
    </>
  );
}
