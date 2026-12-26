import type { AuthenticationResponseJSON } from '@simplewebauthn/server';
import { ADMIN_AUTH_COOKIE_NAME } from '@/server/auth';
import { handle, json, readJson, setAuthCookie } from '@/server/http';
import { parseCredentialResponse } from '@/server/passkeyRequest';
import { issueAdminToken } from '@/server/services/adminAuthService';
import { AdminPasskeyService } from '@/server/services/adminPasskeyService';

const passkeyService = new AdminPasskeyService();

export const POST = handle(async (req) => {
  const { response } = await readJson(req);
  const admin = await passkeyService.login(parseCredentialResponse<AuthenticationResponseJSON>(response));
  return setAuthCookie(json({ admin }), ADMIN_AUTH_COOKIE_NAME, issueAdminToken(admin.id));
});
