'use client';

import { useI18n } from '@/i18n/I18nContext';

interface Props {
  active: boolean;
  disabled: boolean;
  onClick: () => void;
  size?: number;
}

export function FavoriteButton({ active, disabled, onClick, size = 20 }: Props) {
  const { t } = useI18n();
  const label = active ? t.favorite.remove : t.favorite.add;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={`shrink-0 rounded-full p-1 hover:bg-gray-100 disabled:opacity-50 ${
        active ? 'text-amber-400' : 'text-gray-400 hover:text-gray-700'
      }`}
    >
      <svg width={size} height={size} viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} aria-hidden="true">
        <path
          d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6L3.2 9.4l6.1-.8L12 3Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
