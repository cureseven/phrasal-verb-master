import { LOCALES } from '@/i18n/config';
import {
  BLOG_SLUG_PATTERN,
  MAX_BLOG_BODY_LENGTH,
  MAX_BLOG_SLUG_LENGTH,
  MAX_BLOG_TITLE_LENGTH,
  isBlogCategory,
  RELEASES_SLUG,
} from '@/lib/blog';
import type { ErrorCode } from '@/server/lib/errorCode';
import type { BlogPostInput } from '@/server/services/blogService';
import type { ExampleInput, LocalizedText } from '@/server/services/verbsService';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_USERNAME_LENGTH = 30;
export const EXAMPLE_COUNT = 3;

export function validateCredentials(
  email: unknown,
  password: unknown
): { error: string; code: ErrorCode } | null {
  if (typeof email !== 'string' || !EMAIL_REGEX.test(email)) {
    return { error: 'メールアドレスの形式が正しくありません。', code: 'INVALID_EMAIL' };
  }
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return {
      error: `パスワードは${MIN_PASSWORD_LENGTH}文字以上で入力してください。`,
      code: 'PASSWORD_TOO_SHORT',
    };
  }
  return null;
}

/** { ja: '...', zh: '...' } の形で、対応する全言語が空でない文字列になっているかを確認する */
export function parseLocalizedText(value: unknown): LocalizedText | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const record = value as Record<string, unknown>;
  const result: Partial<LocalizedText> = {};
  for (const locale of LOCALES) {
    const text = record[locale];
    if (typeof text !== 'string' || !text.trim()) {
      return null;
    }
    result[locale] = text;
  }
  return result as LocalizedText;
}

export function parseExamples(examples: unknown): ExampleInput[] | null {
  if (!Array.isArray(examples) || examples.length !== EXAMPLE_COUNT) {
    return null;
  }
  const parsed: ExampleInput[] = [];
  for (const ex of examples) {
    if (typeof ex !== 'object' || ex === null) {
      return null;
    }
    const { sentenceEn, translations } = ex as Record<string, unknown>;
    const parsedTranslations = parseLocalizedText(translations);
    if (typeof sentenceEn !== 'string' || !sentenceEn.trim() || !parsedTranslations) {
      return null;
    }
    parsed.push({ sentenceEn, translations: parsedTranslations });
  }
  return parsed;
}

export const MEANINGS_REQUIRED_MESSAGE = 'Meanings (Japanese and Chinese) are required.';
export const EXAMPLES_REQUIRED_MESSAGE = `${EXAMPLE_COUNT} examples (English, Japanese and Chinese) are required.`;

/** ブログ記事の入力を確かめる。問題があれば、管理画面にそのまま出すメッセージを返す */
export function parseBlogPost(value: Record<string, unknown>): BlogPostInput | string {
  const { title, slug, body, category, isPublished } = value;
  if (typeof title !== 'string' || !title.trim() || title.trim().length > MAX_BLOG_TITLE_LENGTH) {
    return `Title must be 1–${MAX_BLOG_TITLE_LENGTH} characters.`;
  }
  if (typeof slug !== 'string' || slug.length > MAX_BLOG_SLUG_LENGTH || !BLOG_SLUG_PATTERN.test(slug)) {
    return `URL may use lowercase letters, numbers and hyphens, up to ${MAX_BLOG_SLUG_LENGTH} characters.`;
  }
  if (slug === RELEASES_SLUG) {
    return `"${RELEASES_SLUG}" is used by the release notes list. Choose another URL.`;
  }
  if (typeof body !== 'string' || !body.trim() || body.length > MAX_BLOG_BODY_LENGTH) {
    return `Body must be 1–${MAX_BLOG_BODY_LENGTH} characters.`;
  }
  if (!isBlogCategory(category)) {
    return 'Choose the type of the post.';
  }
  if (typeof isPublished !== 'boolean') {
    return 'Specify whether to publish.';
  }
  return { title: title.trim(), slug, body, category, isPublished };
}
