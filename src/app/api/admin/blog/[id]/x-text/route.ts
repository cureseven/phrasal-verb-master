import { requireAdmin } from '@/server/auth';
import { apiError, handle, json } from '@/server/http';
import { BlogService } from '@/server/services/blogService';
import { generateXPostText } from '@/server/snsText';
import { SITE_URL } from '@/lib/site';

const blogService = new BlogService();

type Ctx = { params: Promise<{ id: string }> };

/** 公開中の記事から、X に投稿する文を作る（投稿はしない） */
export const POST = handle<{ id: string }>(async (req, { params }: Ctx) => {
  const adminId = await requireAdmin(req);
  if (typeof adminId !== 'string') return adminId;

  const { id } = await params;
  const post = await blogService.getForAdmin(id);
  if (!post.isPublished) {
    return apiError(400, 'Publish the post first.');
  }
  return json({ text: await generateXPostText(post), url: `${SITE_URL}/${post.locale}/blog/${post.slug}` });
});
