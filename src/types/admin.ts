import type { Locale } from '@/i18n/config';

/** 全言語分の文言（{ ja: '...', zh: '...' }） */
export type LocalizedText = Record<Locale, string>;

export interface AdminVerbExample {
  sentenceEn: string;
  translations: LocalizedText;
}

/** 管理画面向けAPI（GET /api/admin/verbs/:id）のレスポンス。全言語の意味・訳を持つ */
export interface AdminPhrasalVerb {
  id: string;
  verb: string;
  particle: string;
  meanings: LocalizedText;
  examples: AdminVerbExample[];
}

export interface AdminUser {
  id: string;
  email: string;
}

export interface AdminStats {
  totalUsers: number;
  readOnlyUsers: number;
  totalPhrasalVerbs: number;
  totalMemorized: number;
  totalReviewNeeded: number;
}

export interface AdminUserRow {
  id: string;
  email: string;
  createdAt: string;
  isReadOnly: boolean;
  memorizedCount: number;
  reviewNeededCount: number;
}

/** 管理画面のブログ一覧（GET /api/admin/blog）の1件 */
export interface AdminBlogPostSummary {
  id: string;
  slug: string;
  title: string;
  isPublished: boolean;
  publishedAt: string | null;
  updatedAt: string;
}

export interface AdminBlogPost extends AdminBlogPostSummary {
  body: string;
}

/** 分析ページ（GET /api/admin/analytics）のレスポンス。posts は公開中の記事だけ */
export interface AdminBlogAnalytics {
  posts: { id: string; title: string; publishedAt: string }[];
  /** その句動詞が本文に出てくる数。postCount は公開中の記事、draftCount は下書き */
  verbs: { verb: string; particle: string; postCount: number; draftCount: number }[];
}
