-- 副詞・前置詞のページ（/particles/up）で出す、コアイメージの意味とイラスト。登録した語だけページができる
CREATE TABLE "particles" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "meaning_ja" TEXT NOT NULL,
    "meaning_zh" TEXT NOT NULL,
    "object_key" TEXT NOT NULL,
    "content_type" TEXT NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "particles_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "particles_name_key" ON "particles"("name");

-- 本番（Supabase）では全テーブルでRLSを有効にし、Supabaseの公開API（PostgREST）から読み書きできないようにしている。
-- アプリはテーブルの所有者として接続するため、RLSの影響を受けない。
ALTER TABLE "particles" ENABLE ROW LEVEL SECURITY;
