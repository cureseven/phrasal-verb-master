-- 音声の再生ボタンが押された回数。誰が押したかは持たない
CREATE TABLE "speech_counts" (
    "text" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "speech_counts_pkey" PRIMARY KEY ("text")
);

CREATE INDEX "speech_counts_kind_count_idx" ON "speech_counts"("kind", "count");

-- 本番（Supabase）では全テーブルでRLSを有効にし、Supabaseの公開API（PostgREST）から読み書きできないようにしている。
-- アプリはテーブルの所有者として接続するため、RLSの影響を受けない。
ALTER TABLE "speech_counts" ENABLE ROW LEVEL SECURITY;
