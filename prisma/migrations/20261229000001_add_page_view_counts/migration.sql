-- 動詞・副詞/前置詞・句動詞のページが読まれた回数を、日（日本時間）ごとに数える。誰が読んだかは持たない
CREATE TABLE "page_view_counts" (
    "kind" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "page_view_counts_pkey" PRIMARY KEY ("kind","slug","day")
);

CREATE INDEX "page_view_counts_day_idx" ON "page_view_counts"("day");

-- 本番（Supabase）では全テーブルでRLSを有効にし、Supabaseの公開API（PostgREST）から読み書きできないようにしている。
-- アプリはテーブルの所有者として接続するため、RLSの影響を受けない。
ALTER TABLE "page_view_counts" ENABLE ROW LEVEL SECURITY;
