-- 管理者はパスキーだけでログインするため、保存していたパスワードのハッシュを消す
ALTER TABLE "admins" DROP COLUMN "password_hash";
