import type { Locale } from '@/i18n/config';

/** ブログを書いている言語。中国語を書き始めるときはここに足す */
export const BLOG_LOCALES: readonly Locale[] = ['ja'];

/**
 * ブログの入口（ログアウト中のヘッダーのリンク・sitemap）を出し、検索結果にも載せるか。
 * false にしても、ログイン中のヘッダーには出て、ページはURLを知っていれば開ける
 */
export const BLOG_ENTRY_VISIBLE: boolean = true;

/** 記事の種類。'release' はバージョンアップのお知らせで、一覧と SNS の文を分ける */
export const BLOG_CATEGORIES = ['blog', 'release'] as const;
export type BlogCategory = (typeof BLOG_CATEGORIES)[number];
export const isBlogCategory = (value: unknown): value is BlogCategory => BLOG_CATEGORIES.some((c) => c === value);

/** お知らせの一覧の URL の末尾。記事の URL には使えない */
export const RELEASES_SLUG = 'releases';
export const blogListPath = (locale: Locale, category: BlogCategory) =>
  category === 'release' ? `/${locale}/blog/${RELEASES_SLUG}` : `/${locale}/blog`;

/** RSSフィードの場所 */
export const blogFeedPath = (locale: Locale) => `/${locale}/blog/rss.xml`;

/** ブログのページから、フィードを読むアプリが見つけられるようにする（metadata の alternates.types に入れる） */
export const blogFeedTypes = (locale: Locale) =>
  BLOG_LOCALES.includes(locale) ? { 'application/rss+xml': blogFeedPath(locale) } : undefined;

export const MAX_BLOG_TITLE_LENGTH = 120;
export const MAX_BLOG_SLUG_LENGTH = 80;
export const MAX_BLOG_BODY_LENGTH = 50_000;
/** URLに使うので、半角の小文字・数字と、それをつなぐハイフンだけにする */
export const BLOG_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const EXCERPT_LENGTH = 110;

/** 一覧と検索結果の説明文に出す、本文の書き出し（Markdownの記号は落とす） */
export function excerpt(markdown: string): string {
  const text = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    // 表の区切り行と水平線は、読む内容がないので行ごと落とす
    .replace(/^[\s|:-]*-{3,}[\s|:-]*$/gm, '')
    .replace(/^\s*(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/[*_`~|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const chars = Array.from(text);
  return chars.length > EXCERPT_LENGTH ? `${chars.slice(0, EXCERPT_LENGTH).join('')}…` : text;
}

/** 公開日の表示。サーバー（UTC）でも画面でも同じ日付になるように、時刻帯を固定する */
export function formatBlogDate(date: Date | string): string {
  return new Intl.DateTimeFormat('ja-JP', { dateStyle: 'long', timeZone: 'Asia/Tokyo' }).format(new Date(date));
}

/** 管理画面（英語）の日付。日付の区切りは公開ページと同じ日本時間 */
export function formatAdminDate(date: Date | string): string {
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'Asia/Tokyo' }).format(new Date(date));
}

/** 公開日を YYYY-MM-DD にする。表示（formatBlogDate）と同じ日本時間で数える */
export function blogDateKey(date: Date | string): string {
  return new Intl.DateTimeFormat('en-CA', { dateStyle: 'short', timeZone: 'Asia/Tokyo' }).format(new Date(date));
}

/** 本文で最初に出てくる画像のURL。一覧のカードに出す */
export function firstImageUrl(markdown: string): string | null {
  // コードブロックの中に書いた画像の記法は拾わない
  return markdown.replace(/```[\s\S]*?```/g, ' ').match(/!\[[^\]]*\]\((https:\/\/[^\s)]+)/)?.[1] ?? null;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const RELATIVE_UNITS = [
  { unit: 'year', days: 365 },
  { unit: 'month', days: 30 },
  { unit: 'week', days: 7 },
  { unit: 'day', days: 1 },
] as const;

/** 「1 day ago」のような、今から見た公開時期。1日たっていなければ today */
export function formatRelativeDate(date: Date | string, now: Date = new Date()): string {
  const days = Math.floor((now.getTime() - new Date(date).getTime()) / DAY_MS);
  const found = RELATIVE_UNITS.find((u) => days >= u.days);
  if (!found) {
    return 'today';
  }
  return new Intl.RelativeTimeFormat('en', { numeric: 'always' }).format(-Math.floor(days / found.days), found.unit);
}

/** 画像1枚の上限。Vercel の関数が受け取れる大きさ（4.5MB）より少し小さくしている */
export const MAX_BLOG_IMAGE_BYTES = 4 * 1024 * 1024;
