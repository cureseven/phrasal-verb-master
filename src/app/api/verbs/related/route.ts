import { VerbsService } from '@/server/services/verbsService';
import { apiError, handle, json } from '@/server/http';
import { getUserId } from '@/server/auth';
import { parseLocale } from '@/i18n/config';

const verbsService = new VerbsService();

export const GET = handle(async (req) => {
  const params = req.nextUrl.searchParams;
  const type = params.get('type');
  const value = params.get('value');

  if ((type !== 'verb' && type !== 'particle') || !value) {
    return apiError(400, 'typeは"verb"か"particle"、valueは必須です。', 'BAD_REQUEST');
  }

  try {
    const verbs = await verbsService.getRelated(type, value, parseLocale(params.get('lang')));
    if (getUserId(req)) {
      return json(verbs);
    }
    // 未ログイン（トップのお試し）には、切り替え先を1件だけ返す。まとめて取れないようにする
    const candidates = verbs.filter((v) => v.id !== params.get('exclude'));
    return json(candidates.length ? [candidates[Math.floor(Math.random() * candidates.length)]] : []);
  } catch (error) {
    console.error('getRelatedVerbs failed:', error);
    return apiError(500, '関連する句動詞の取得に失敗しました。', 'SERVER_ERROR');
  }
});
