import type { Metadata } from 'next';
import { HTML_LANG, LOCALES, type Locale } from '@/i18n/config';

// SNSでシェアしたときの画像（public/ に置いた固定のPNG）
const SHARE_IMAGE = { url: '/og.png', width: 1200, height: 630, alt: 'Phrasal Verb Master' };

/**
 * そのページ自身の canonical と、言語違いの同じページへのリンク。path は言語より後ろ（トップは空文字）。
 * トップには、言語を自動で振り分ける「/」を x-default として足す
 */
export function localeAlternates(lang: Locale, path: string): NonNullable<Metadata['alternates']> {
  return {
    canonical: `/${lang}${path}`,
    languages: {
      ...Object.fromEntries(LOCALES.map((l) => [HTML_LANG[l], `/${l}${path}`])),
      ...(path === '' && { 'x-default': '/' }),
    },
  };
}

interface PageInfo {
  lang: Locale;
  path: string;
  title: string;
  description: string;
}

/** タイトル・説明・canonical・シェア用の情報をまとめて作る */
export function pageMetadata({ lang, path, title, description }: PageInfo): Metadata {
  return {
    title,
    description,
    alternates: localeAlternates(lang, path),
    openGraph: { title, description, url: `/${lang}${path}`, siteName: 'Phrasal Verb Master', type: 'website', images: [SHARE_IMAGE] },
    twitter: { card: 'summary_large_image', title, description, images: [SHARE_IMAGE.url] },
  };
}
