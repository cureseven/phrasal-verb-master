import { isLocale } from '@/i18n/config';
import { apiError, handle, noContent, readJson } from '@/server/http';
import { BlogViewService } from '@/server/services/blogViewService';

const blogViewService = new BlogViewService();

/** 検索エンジンなどの巡回は、読まれた回数に入れない */
const BOT_PATTERN = /bot|crawl|spider|headless|lighthouse|preview/i;

// 記事が読まれた回数を数える。誰が読んだかは受け取らない
export const POST = handle(async (req) => {
  // プレビュー環境の閲覧は数えない（ローカルは VERCEL_ENV がないので数える）
  const isPreview = process.env.VERCEL_ENV !== undefined && process.env.VERCEL_ENV !== 'production';
  if (isPreview || BOT_PATTERN.test(req.headers.get('user-agent') ?? '')) {
    return noContent();
  }
  const { locale, slug } = await readJson(req);
  if (typeof locale !== 'string' || !isLocale(locale) || typeof slug !== 'string' || !(await blogViewService.record(locale, slug))) {
    return apiError(400, '数えられない記事です。', 'BAD_REQUEST');
  }
  return noContent();
});
