import type { RegistrationResponseJSON } from '@simplewebauthn/server';
import { ADMIN_AUTH_COOKIE_NAME } from '@/server/auth';
import { handle, json, readJson, setAuthCookie } from '@/server/http';
import { parseCredentialResponse, parseRegistrationToken } from '@/server/passkeyRequest';
import { issueAdminToken } from '@/server/services/adminAuthService';
import { AdminPasskeyService } from '@/server/services/adminPasskeyService';

const passkeyService = new AdminPasskeyService();

export const POST = handle(async (req) => {
  const { token, response } = await readJson(req);
  const admin = await passkeyService.register(
    parseRegistrationToken(token),
    parseCredentialResponse<RegistrationResponseJSON>(response)
  );
  return setAuthCookie(json({ admin }, 201), ADMIN_AUTH_COOKIE_NAME, issueAdminToken(admin.id));
});
