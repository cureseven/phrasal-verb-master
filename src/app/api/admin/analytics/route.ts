import { requireAdmin } from '@/server/auth';
import { handle, json } from '@/server/http';
import { BlogViewService } from '@/server/services/blogViewService';

const blogViewService = new BlogViewService();

export const GET = handle(async (req) => {
  const adminId = await requireAdmin(req);
  if (typeof adminId !== 'string') return adminId;

  return json(await blogViewService.getAnalytics());
});
