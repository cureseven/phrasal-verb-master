// パスキーは「どのドメインで作ったか」に結びつくので、管理画面のURLはサーバー側で決める（リクエストのHostは信用しない）。
// 登録リンクを作るスクリプトからも読むため、相対パスでimportする。
import { SITE_URL } from '../lib/site';

export const PRODUCTION_ADMIN_ORIGIN = `https://admin.${new URL(SITE_URL).host}`;
export const LOCAL_ADMIN_ORIGIN = 'http://admin.localhost:3000';

export function adminRelyingParty(): { origin: string; rpID: string; rpName: string } {
  const origin =
    process.env.ADMIN_ORIGIN ??
    (process.env.NODE_ENV === 'production' ? PRODUCTION_ADMIN_ORIGIN : LOCAL_ADMIN_ORIGIN);
  return { origin, rpID: new URL(origin).hostname, rpName: 'Phrasal Verb Master 管理' };
}
