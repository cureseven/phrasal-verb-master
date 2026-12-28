import { VerbsService } from '@/server/services/verbsService';
import { apiError, handle, json } from '@/server/http';
import { requireUser } from '@/server/auth';
import { parseLocale } from '@/i18n/config';

const verbsService = new VerbsService();

// 副詞/前置詞のページの句動詞すべて。ページのHTMLには最初の1行しか入れないため、ログイン中はここから取る
export const GET = handle<{ name: string }>(async (req, { params }) => {
  const userId = requireUser(req);
  if (typeof userId !== 'string') return userId;

  const { name } = await params;
  const hub = await verbsService.getHub('particles', name, parseLocale(req.nextUrl.searchParams.get('lang')));
  if (!hub) {
    return apiError(404, '句動詞が見つかりません。', 'NOT_FOUND');
  }
  return json(hub.phrasals);
});
