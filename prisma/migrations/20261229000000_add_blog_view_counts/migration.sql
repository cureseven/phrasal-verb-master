-- ブログ記事が読まれた回数を、日（日本時間）ごとに数える。誰が読んだかは持たない
CREATE TABLE "blog_view_counts" (
    "post_id" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "blog_view_counts_pkey" PRIMARY KEY ("post_id","day")
);

CREATE INDEX "blog_view_counts_day_idx" ON "blog_view_counts"("day");

ALTER TABLE "blog_view_counts" ADD CONSTRAINT "blog_view_counts_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "blog_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 本番（Supabase）では全テーブルでRLSを有効にし、Supabaseの公開API（PostgREST）から読み書きできないようにしている。
-- アプリはテーブルの所有者として接続するため、RLSの影響を受けない。
ALTER TABLE "blog_view_counts" ENABLE ROW LEVEL SECURITY;
