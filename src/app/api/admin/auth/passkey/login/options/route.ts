import { handle, json } from '@/server/http';
import { AdminPasskeyService } from '@/server/services/adminPasskeyService';

const passkeyService = new AdminPasskeyService();

export const POST = handle(async () => json(await passkeyService.loginOptions()));
