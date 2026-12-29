import { requireAdmin } from '@/server/auth';
import { handle, json } from '@/server/http';
import { GaViewService } from '@/server/services/gaViewService';

const gaViewService = new GaViewService();

export const GET = handle(async (req) => {
  const adminId = await requireAdmin(req);
  if (typeof adminId !== 'string') return adminId;

  return json(await gaViewService.getAnalytics());
});
