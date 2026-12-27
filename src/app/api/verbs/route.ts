import { VerbsService } from '@/server/services/verbsService';
import { apiError, handle, json } from '@/server/http';
import { getUserId, requireAdmin } from '@/server/auth';
import { parseLocale } from '@/i18n/config';

const verbsService = new VerbsService();

// 全件を返すのは会員と管理画面だけ。未ログインは /api/verbs/preview を使う
export const GET = handle(async (req) => {
  const userId = getUserId(req);
  if (!userId) {
    const adminId = await requireAdmin(req);
    if (typeof adminId !== 'string') return adminId;
  }

  const params = req.nextUrl.searchParams;
  try {
    const verbs = await verbsService.list({
      verb: params.get('verb') ?? undefined,
      particle: params.get('particle') ?? undefined,
      status: params.get('status') ?? undefined,
      userId: userId ?? undefined,
      locale: parseLocale(params.get('lang')),
    });
    return json(verbs);
  } catch (error) {
    console.error('listVerbs failed:', error);
    return apiError(500, '句動詞一覧の取得に失敗しました。', 'SERVER_ERROR');
  }
});
