-- CreateTable
CREATE TABLE "user_favorite_phrasal_verbs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "phrasal_verb_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_favorite_phrasal_verbs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_favorite_phrasal_verbs_user_id_phrasal_verb_id_key" ON "user_favorite_phrasal_verbs"("user_id", "phrasal_verb_id");

-- AddForeignKey
ALTER TABLE "user_favorite_phrasal_verbs" ADD CONSTRAINT "user_favorite_phrasal_verbs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_favorite_phrasal_verbs" ADD CONSTRAINT "user_favorite_phrasal_verbs_phrasal_verb_id_fkey" FOREIGN KEY ("phrasal_verb_id") REFERENCES "phrasal_verbs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 本番（Supabase）では全テーブルでRLSを有効にし、Supabaseの公開API（PostgREST）から読み書きできないようにしている。
-- アプリはテーブルの所有者として接続するため、RLSの影響を受けない。
ALTER TABLE "user_favorite_phrasal_verbs" ENABLE ROW LEVEL SECURITY;
