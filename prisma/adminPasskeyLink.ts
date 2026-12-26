// 管理者のパスキーを登録する一回限りのリンクを作る。最初の登録、端末の追加、端末をなくしたときに使う。
// DBにはつながず、実行するSQLを標準出力に、リンクを標準エラーに出す。
//   本番: npm run -s admin:passkey-link -- <メールアドレス> | pbcopy   → SupabaseのSQL Editorで実行
//   手元: npm run -s admin:passkey-link -- <メールアドレス> --local | docker exec -i <DBコンテナ> psql -U <ユーザー> -d <DB名>
import { createHash, randomBytes } from 'node:crypto';
import { LOCAL_ADMIN_ORIGIN, PRODUCTION_ADMIN_ORIGIN } from '../src/server/adminOrigin';

const VALID_MINUTES = 10;
// SQLに埋め込むので、引用符や空白を含むものは受け付けない
const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+$/;

const [email, ...flags] = process.argv.slice(2);
if (!email || !EMAIL_PATTERN.test(email)) {
  console.error('使い方: npm run -s admin:passkey-link -- <管理者のメールアドレス> [--local]');
  process.exit(1);
}

const token = randomBytes(32).toString('base64url');
const tokenHash = createHash('sha256').update(token).digest('hex');
const origin = flags.includes('--local') ? LOCAL_ADMIN_ORIGIN : PRODUCTION_ADMIN_ORIGIN;

// expires_at はタイムゾーンなしの列で、アプリはUTCとして読む
console.log(`INSERT INTO admin_passkey_registrations (id, admin_id, token_hash, expires_at)
SELECT gen_random_uuid()::text, id, '${tokenHash}', (now() AT TIME ZONE 'utc') + interval '${VALID_MINUTES} minutes'
FROM admins WHERE email = '${email}';`);

// トークンは # の後ろに置く（サーバーのログに残らない）
console.error(`\nSQLを実行してから、${VALID_MINUTES}分以内に次のリンクを開いてください。
（実行結果が INSERT 0 0 なら、そのメールアドレスの管理者がいません）

${origin}/passkey/setup#token=${token}\n`);
