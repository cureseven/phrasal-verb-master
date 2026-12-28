import { requireAdmin } from '@/server/auth';
import { apiError, handle, json } from '@/server/http';
import { isImageType, putBlogImage } from '@/server/mediaStorage';
import { MAX_BLOG_IMAGE_BYTES } from '@/lib/blog';

// 本文に画像のファイルそのものを入れて送る。種類は Content-Type で伝える
export const POST = handle(async (req) => {
  const adminId = await requireAdmin(req);
  if (typeof adminId !== 'string') return adminId;

  const type = req.headers.get('content-type') ?? '';
  if (!isImageType(type)) {
    return apiError(400, 'Images must be WebP, JPEG, PNG or GIF.');
  }
  const data = await req.arrayBuffer();
  if (data.byteLength === 0 || data.byteLength > MAX_BLOG_IMAGE_BYTES) {
    return apiError(400, 'Images must be 4 MB or smaller.');
  }
  return json({ url: await putBlogImage(data, type) }, 201);
});
