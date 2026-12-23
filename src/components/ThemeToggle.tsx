'use client';

import { useEffect, useLayoutEffect } from 'react';
import { useI18n } from '@/i18n/I18nContext';
import { applyTheme, DARK_SCHEME_QUERY, readStoredTheme, resolveTheme, storeTheme } from '@/lib/theme';

export function ThemeToggle() {
  const { t } = useI18n();

  // 言語の切り替えで<html>が作り直されると属性が消えるので、表示のたびに付け直す
  useLayoutEffect(() => {
    applyTheme(resolveTheme());
  }, []);

  // 自分で選んでいない間は、端末の設定の変更に合わせる
  useEffect(() => {
    const query = window.matchMedia(DARK_SCHEME_QUERY);
    const follow = () => {
      if (!readStoredTheme()) applyTheme(resolveTheme());
    };
    query.addEventListener('change', follow);
    return () => query.removeEventListener('change', follow);
  }, []);

  const toggle = () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    storeTheme(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className="flex items-center justify-center w-9 h-9 rounded-full text-gray-600 hover:bg-gray-100"
      aria-label={t.header.toggleTheme}
      title={t.header.toggleTheme}
    >
      {/* アイコンは押した先のテーマ（明るい画面では月、暗い画面では太陽）。CSSで切り替える */}
      <svg
        aria-hidden="true"
        className="w-5 h-5 dark:hidden"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" />
      </svg>
      <svg
        aria-hidden="true"
        className="hidden w-5 h-5 dark:block"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <circle cx="12" cy="12" r="4" />
        <path
          strokeLinecap="round"
          d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
        />
      </svg>
    </button>
  );
}
