import '../src/server/lib/loadEnv';
import { createPrismaClient } from '../src/server/lib/prismaClient';

const prisma = createPrismaClient(process.env.DATABASE_URL);

async function main() {
  const email = process.env.ADMIN_EMAIL;

  if (!email) {
    console.error('ADMIN_EMAIL を環境変数に設定してください。');
    process.exit(1);
  }

  const existing = await prisma.admin.findUnique({ where: { email } });
  if (existing) {
    console.log(`管理者は既に存在します: ${email}`);
    return;
  }

  const admin = await prisma.admin.create({ data: { email } });
  console.log(`管理者を作成しました: ${admin.email}`);
  console.log('ログインには、npm run -s admin:passkey-link でパスキーを登録してください。');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
