import { AuthError, AuthService } from '@/server/services/authService';
import { apiError, handle, json, readJson, setAuthCookie } from '@/server/http';
import { AUTH_COOKIE_NAME } from '@/server/auth';
import { clientAddress } from '@/server/clientAddress';
import { LoginLimitService } from '@/server/services/loginLimitService';
import { validateCredentials } from '@/server/validation';

const authService = new AuthService();
const loginLimitService = new LoginLimitService();

export const POST = handle(async (req) => {
  const { email, password } = await readJson(req);
  const validationError = validateCredentials(email, password);
  if (validationError) {
    return json(validationError, 400);
  }

  const clearAttempts = await loginLimitService.register(email as string, clientAddress(req));
  if (!clearAttempts) {
    return apiError(429, 'ログインの試行が多すぎます。15分ほど待ってから再度お試しください。', 'TOO_MANY_ATTEMPTS');
  }

  try {
    const { token, user } = await authService.login(email as string, password as string);
    await clearAttempts();
    return setAuthCookie(json({ user }), AUTH_COOKIE_NAME, token);
  } catch (error) {
    if (error instanceof AuthError) {
      return apiError(error.status, error.message, error.code);
    }
    console.error('login failed:', error);
    return apiError(500, 'ログインに失敗しました。', 'SERVER_ERROR');
  }
});
