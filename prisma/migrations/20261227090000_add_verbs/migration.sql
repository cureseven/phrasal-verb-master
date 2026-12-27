-- 動詞そのもののページ（/verbs/get）で出す、意味とイラスト。登録した動詞だけページができる
CREATE TABLE "verbs" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "meaning_ja" TEXT NOT NULL,
    "meaning_zh" TEXT NOT NULL,
    "object_key" TEXT NOT NULL,
    "content_type" TEXT NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "verbs_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "verbs_name_key" ON "verbs"("name");

-- 本番（Supabase）では全テーブルでRLSを有効にし、Supabaseの公開API（PostgREST）から読み書きできないようにしている。
-- アプリはテーブルの所有者として接続するため、RLSの影響を受けない。
ALTER TABLE "verbs" ENABLE ROW LEVEL SECURITY;
