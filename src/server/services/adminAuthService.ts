import jwt from 'jsonwebtoken';

const JWT_EXPIRES_IN = '7d';

// 一般ユーザー用トークン（USER_TOKEN_AUDIENCE）と区別するためのaudience
export const ADMIN_TOKEN_AUDIENCE = 'admin';

function getJwtSecret(): string {
  // モジュール読み込み時ではなくリクエスト時に読む（ビルド時に環境変数が無くても動くように）
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not set');
  }
  return secret;
}

export function issueAdminToken(adminId: string): string {
  return jwt.sign({ adminId }, getJwtSecret(), {
    expiresIn: JWT_EXPIRES_IN,
    audience: ADMIN_TOKEN_AUDIENCE,
  });
}
