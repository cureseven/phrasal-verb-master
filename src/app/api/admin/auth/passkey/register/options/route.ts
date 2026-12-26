import { handle, json, readJson } from '@/server/http';
import { parseRegistrationToken } from '@/server/passkeyRequest';
import { AdminPasskeyService } from '@/server/services/adminPasskeyService';

const passkeyService = new AdminPasskeyService();

export const POST = handle(async (req) => {
  const { token } = await readJson(req);
  return json(await passkeyService.registrationOptions(parseRegistrationToken(token)));
});
