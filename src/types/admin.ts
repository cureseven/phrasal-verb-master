import type { PageKind } from '@/lib/pageKind';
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

/** 記事管理ページ（GET /api/admin/posts）のレスポンス。posts は公開中の記事だけ */
export interface AdminPostsOverview {
  posts: { id: string; title: string; publishedAt: string }[];
  /** その句動詞が本文に出てくる数。postCount は公開中の記事、draftCount は下書き */
  verbs: { verb: string; particle: string; postCount: number; draftCount: number }[];
}

/** 分析ページ（GET /api/admin/analytics）のレスポンス。直近1年ぶん */
export interface AdminViewAnalytics {
  /** 公開中の記事と、期間内に読まれた記事 */
  posts: { id: string; title: string }[];
  /** day は日本時間の YYYY-MM-DD。読まれなかった日は入らない。count は人、bots は巡回が開いた回数 */
  views: { postId: string; day: string; count: number; bots: number }[];
  /** 動詞・副詞/前置詞・句動詞のページの、種類ごと・日ごとの合計 */
  pageViews: { kind: PageKind; day: string; count: number; bots: number }[];
}
