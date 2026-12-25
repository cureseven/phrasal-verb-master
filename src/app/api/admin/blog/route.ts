import { requireAdmin } from '@/server/auth';
import { revalidateBlogPost } from '@/server/blogRevalidate';
import { apiError, handle, json, readJson } from '@/server/http';
import { BlogService } from '@/server/services/blogService';
import { parseBlogPost } from '@/server/validation';

const blogService = new BlogService();

export const GET = handle(async (req) => {
  const adminId = await requireAdmin(req);
  if (typeof adminId !== 'string') return adminId;

  return json(await blogService.listForAdmin());
});

export const POST = handle(async (req) => {
  const adminId = await requireAdmin(req);
  if (typeof adminId !== 'string') return adminId;

  const input = parseBlogPost(await readJson(req));
  if (typeof input === 'string') {
    return apiError(400, input);
  }
  const post = await blogService.create('ja', input);
  revalidateBlogPost(post);
  return json(post, 201);
});
