import { requireAdmin } from '@/server/auth';
import { revalidateBlogPost } from '@/server/blogRevalidate';
import { apiError, handle, json, noContent, readJson } from '@/server/http';
import { BlogService } from '@/server/services/blogService';
import { parseBlogPost } from '@/server/validation';

const blogService = new BlogService();

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle<{ id: string }>(async (req, { params }: Ctx) => {
  const adminId = await requireAdmin(req);
  if (typeof adminId !== 'string') return adminId;

  const { id } = await params;
  return json(await blogService.getForAdmin(id));
});

export const PATCH = handle<{ id: string }>(async (req, { params }: Ctx) => {
  const adminId = await requireAdmin(req);
  if (typeof adminId !== 'string') return adminId;

  const { id } = await params;
  const input = parseBlogPost(await readJson(req));
  if (typeof input === 'string') {
    return apiError(400, input);
  }
  const post = await blogService.update(id, input);
  revalidateBlogPost(post);
  return json(post);
});

export const DELETE = handle<{ id: string }>(async (req, { params }: Ctx) => {
  const adminId = await requireAdmin(req);
  if (typeof adminId !== 'string') return adminId;

  const { id } = await params;
  revalidateBlogPost(await blogService.delete(id));
  return noContent();
});
