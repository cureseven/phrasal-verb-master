-- パスワードの総当たりを止めるための、ログインの試行の記録。メールアドレスとIPは元に戻せない値で持つ
CREATE TABLE "login_attempts" (
    "id" TEXT NOT NULL,
    "email_key" TEXT NOT NULL,
    "ip_key" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "login_attempts_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "login_attempts_email_key_created_at_idx" ON "login_attempts"("email_key", "created_at");
CREATE INDEX "login_attempts_ip_key_created_at_idx" ON "login_attempts"("ip_key", "created_at");
CREATE INDEX "login_attempts_created_at_idx" ON "login_attempts"("created_at");

-- 本番（Supabase）では全テーブルでRLSを有効にし、Supabaseの公開API（PostgREST）から読み書きできないようにしている。
-- アプリはテーブルの所有者として接続するため、RLSの影響を受けない。
ALTER TABLE "login_attempts" ENABLE ROW LEVEL SECURITY;
