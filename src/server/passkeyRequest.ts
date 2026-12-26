import { HttpError } from '@/server/http';

/** ブラウザから届くWebAuthnの応答の形だけを確かめる。中身の検証は @simplewebauthn/server が行う */
export function parseCredentialResponse<T>(value: unknown): T {
  if (typeof value === 'object' && value !== null) {
    const { id, response } = value as Record<string, unknown>;
    if (typeof id === 'string' && typeof response === 'object' && response !== null) {
      return value as T;
    }
  }
  throw new HttpError('リクエストの形式が正しくありません。', 400);
}

export function parseRegistrationToken(value: unknown): string {
  if (typeof value !== 'string' || !value) {
    throw new HttpError('登録リンクから開き直してください。', 400);
  }
  return value;
}
