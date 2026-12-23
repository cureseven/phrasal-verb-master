-- CreateTable
CREATE TABLE "phrasal_verb_illustrations" (
    "id" TEXT NOT NULL,
    "phrasal_verb_id" TEXT NOT NULL,
    "object_key" TEXT NOT NULL,
    "content_type" TEXT NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "phrasal_verb_illustrations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "phrasal_verb_illustrations_phrasal_verb_id_key" ON "phrasal_verb_illustrations"("phrasal_verb_id");

-- AddForeignKey
ALTER TABLE "phrasal_verb_illustrations" ADD CONSTRAINT "phrasal_verb_illustrations_phrasal_verb_id_fkey" FOREIGN KEY ("phrasal_verb_id") REFERENCES "phrasal_verbs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 本番（Supabase）では全テーブルでRLSを有効にし、Supabaseの公開API（PostgREST）から読み書きできないようにしている。
-- アプリはテーブルの所有者として接続するため、RLSの影響を受けない。
ALTER TABLE "phrasal_verb_illustrations" ENABLE ROW LEVEL SECURITY;
