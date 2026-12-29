-- 句動詞の詳細ページに出す解説（似た表現とのニュアンスの違い）。言語ごとに1つ。中身の形は src/lib/verbExplanation.ts
CREATE TABLE "phrasal_verb_explanations" (
    "phrasal_verb_id" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "phrasal_verb_explanations_pkey" PRIMARY KEY ("phrasal_verb_id", "locale")
);

ALTER TABLE "phrasal_verb_explanations" ADD CONSTRAINT "phrasal_verb_explanations_phrasal_verb_id_fkey"
    FOREIGN KEY ("phrasal_verb_id") REFERENCES "phrasal_verbs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 本番（Supabase）では全テーブルでRLSを有効にし、Supabaseの公開API（PostgREST）から読み書きできないようにしている。
-- アプリはテーブルの所有者として接続するため、RLSの影響を受けない。
ALTER TABLE "phrasal_verb_explanations" ENABLE ROW LEVEL SECURITY;
