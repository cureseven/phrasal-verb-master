import { requireAdmin } from '@/server/auth';
import { apiError, handle, json, readJson } from '@/server/http';
import { findExamples, generateReelScript } from '@/server/reelScript';
import { BlogService } from '@/server/services/blogService';

/** AI が混んでいると返事が遅い。直しを含めて2回まで待つ */
export const maxDuration = 300;

const blogService = new BlogService();

type Ctx = { params: Promise<{ id: string }> };

/** 動画にできる例文の一覧 */
export const GET = handle<{ id: string }>(async (req, { params }: Ctx) => {
  const adminId = await requireAdmin(req);
  if (typeof adminId !== 'string') return adminId;

  const { id } = await params;
  const post = await blogService.getForAdmin(id);
  const examples = await findExamples(post.body);
  return json(examples.map(({ index, sentenceEn, sentenceJa, phrase }) => ({ index, sentenceEn, sentenceJa, phrase })));
});

/** 公開中の記事の例文1つから、動画の台本とキャプションを作る（投稿はしない） */
export const POST = handle<{ id: string }>(async (req, { params }: Ctx) => {
  const adminId = await requireAdmin(req);
  if (typeof adminId !== 'string') return adminId;

  const { id } = await params;
  const { example, translation = '' } = await readJson(req);
  if (typeof example !== 'number' || !Number.isInteger(example) || example < 0) {
    return apiError(400, 'Choose an example sentence.');
  }
  if (typeof translation !== 'string' || translation.length > 100) {
    return apiError(400, 'Keep the translation under 100 characters.');
  }
  const post = await blogService.getForAdmin(id);
  if (!post.isPublished) {
    return apiError(400, 'Publish the post first.');
  }
  return json(await generateReelScript(post, example, translation));
});
