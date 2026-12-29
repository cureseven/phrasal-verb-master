import { isPageKind } from '@/lib/pageKind';
import { apiError, handle, noContent, readJson } from '@/server/http';
import { PageViewService } from '@/server/services/pageViewService';
import { isBot, isPreviewDeployment } from '@/server/viewRequest';

const pageViewService = new PageViewService();

// 動詞・副詞/前置詞・句動詞のページが読まれた回数を数える。誰が読んだかは受け取らない
export const POST = handle(async (req) => {
  // 巡回はここでは数えない（proxy.ts がページを開いた時点で数えている）
  if (isPreviewDeployment() || isBot(req)) {
    return noContent();
  }
  const { kind, slug } = await readJson(req);
  if (!isPageKind(kind) || typeof slug !== 'string' || !(await pageViewService.record(kind, slug, 'person'))) {
    return apiError(400, '数えられないページです。', 'BAD_REQUEST');
  }
  return noContent();
});
