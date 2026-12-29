import { createHmac } from 'node:crypto';
import { prisma } from '@/server/lib/prisma';

const WINDOW_MS = 15 * 60 * 1000;

/** WINDOW_MS の間に試せる回数の上限 */
const LIMITS = {
  /** 同じ接続元から、同じメールアドレスへ */
  pair: 5,
  /** 同じ接続元から（メールアドレスを変えながら試すのを止める） */
  address: 20,
  /** 同じメールアドレスへ、すべての接続元から（接続元を変えながら試すのを止める） */
  account: 50,
};

/** メールアドレスやIPをそのまま残さないように、元に戻せない値にする */
function toKey(value: string): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not set');
  }
  return createHmac('sha256', secret).update(value).digest('hex');
}

export class LoginLimitService {
  /**
   * ログインの試行を1回記録する。上限を超えていたら null を返す（パスワードは確かめない）。
   * 試してよいときは、ログインできたあとに呼ぶと記録を消す関数を返す
   */
  async register(email: string, address: string): Promise<(() => Promise<void>) | null> {
    const keys = { emailKey: toKey(`email:${email.trim().toLowerCase()}`), ipKey: toKey(`ip:${address}`) };
    const since = new Date(Date.now() - WINDOW_MS);
    await prisma.loginAttempt.deleteMany({ where: { createdAt: { lt: since } } });
    // 先に記録してから数える。同時にたくさん送られても、上限をすり抜けないようにする
    const attempt = await prisma.loginAttempt.create({ data: keys });
    const recent = { createdAt: { gte: since } };
    const [pair, fromAddress, toAccount] = await Promise.all([
      prisma.loginAttempt.count({ where: { ...keys, ...recent } }),
      prisma.loginAttempt.count({ where: { ipKey: keys.ipKey, ...recent } }),
      prisma.loginAttempt.count({ where: { emailKey: keys.emailKey, ...recent } }),
    ]);
    if (pair > LIMITS.pair || fromAddress > LIMITS.address || toAccount > LIMITS.account) {
      // 断った分は数えない。1か所から送り続けるだけで、本人が別の場所から入れなくなるのを防ぐ
      await prisma.loginAttempt.deleteMany({ where: { id: attempt.id } });
      return null;
    }
    return async () => {
      await prisma.loginAttempt.deleteMany({ where: keys });
    };
  }
}
