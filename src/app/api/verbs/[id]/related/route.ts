import { VerbsService } from '@/server/services/verbsService';
import { apiError, handle, json } from '@/server/http';
import { getUserId } from '@/server/auth';
import { parseLocale } from '@/i18n/config';
import { prisma } from '@/server/lib/prisma';

const verbsService = new VerbsService();

// 詳細ページの「似た句動詞」。ログイン中なら、その人が「覚えた」にしたものを除いて返す。
export const GET = handle<{ id: string }>(async (req, { params }) => {
  const { id } = await params;
  const locale = parseLocale(req.nextUrl.searchParams.get('lang'));
  try {
    const base = await prisma.phrasalVerb.findUnique({
      where: { id },
      select: { id: true, verb: true, particle: true },
    });
    if (!base) {
      return apiError(404, '句動詞が見つかりません。', 'NOT_FOUND');
    }
    return json(await verbsService.getDetailRelated(base, locale, getUserId(req)));
  } catch (error) {
    console.error('getDetailRelated failed:', error);
    return apiError(500, '関連する句動詞の取得に失敗しました。', 'SERVER_ERROR');
  }
});
