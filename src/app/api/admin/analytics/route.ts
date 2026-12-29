import { requireAdmin } from '@/server/auth';
import { handle, json } from '@/server/http';
import { BlogViewService } from '@/server/services/blogViewService';
import { PageViewService } from '@/server/services/pageViewService';

const blogViewService = new BlogViewService();
const pageViewService = new PageViewService();

export const GET = handle(async (req) => {
  const adminId = await requireAdmin(req);
  if (typeof adminId !== 'string') return adminId;

  const [blog, pageViews] = await Promise.all([blogViewService.getAnalytics(), pageViewService.getDailyTotals()]);
  return json({ ...blog, pageViews });
});
