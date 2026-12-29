import { isLocale } from '@/i18n/config';
import { apiError, handle, noContent, readJson } from '@/server/http';
import { BlogViewService } from '@/server/services/blogViewService';
import { isBot, isPreviewDeployment } from '@/server/viewRequest';

const blogViewService = new BlogViewService();

// 記事が読まれた回数を数える。誰が読んだかは受け取らない
export const POST = handle(async (req) => {
  // 巡回はここでは数えない（proxy.ts がページを開いた時点で数えている）
  if (isPreviewDeployment() || isBot(req)) {
    return noContent();
  }
  const { locale, slug } = await readJson(req);
  if (typeof locale !== 'string' || !isLocale(locale) || typeof slug !== 'string' || !(await blogViewService.record(locale, slug, 'person'))) {
    return apiError(400, '数えられない記事です。', 'BAD_REQUEST');
  }
  return noContent();
});
