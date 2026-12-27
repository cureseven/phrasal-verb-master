import { VerbsService } from '@/server/services/verbsService';
import { handle, json } from '@/server/http';
import { parseLocale } from '@/i18n/config';

const verbsService = new VerbsService();

// 未ログインの一覧画面。検索と絞り込みはサーバーで行い、先頭の1行ぶんだけを返す
export const GET = handle(async (req) => {
  const params = req.nextUrl.searchParams;
  return json(
    await verbsService.preview({
      keyword: params.get('keyword') ?? '',
      axis: params.get('axis') === 'particle' ? 'particle' : 'verb',
      word: params.get('word') ?? '',
      locale: parseLocale(params.get('lang')),
    })
  );
});
