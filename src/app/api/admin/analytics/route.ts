import { requireAdmin } from '@/server/auth';
import { handle, json } from '@/server/http';
import { BlogService } from '@/server/services/blogService';
import { VerbsService } from '@/server/services/verbsService';

const blogService = new BlogService();
const verbsService = new VerbsService();

export const GET = handle(async (req) => {
  const adminId = await requireAdmin(req);
  if (typeof adminId !== 'string') return adminId;

  return json(await blogService.getAnalytics(await verbsService.listForSitemap()));
});
