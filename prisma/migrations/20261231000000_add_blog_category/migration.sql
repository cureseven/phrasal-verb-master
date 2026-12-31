-- ブログの記事の種類。'blog' はふつうの記事、'release' はバージョンアップのお知らせ
ALTER TABLE "blog_posts" ADD COLUMN "category" TEXT NOT NULL DEFAULT 'blog';

-- これまでのお知らせは、URL が release- で始まる
UPDATE "blog_posts" SET "category" = 'release' WHERE "slug" LIKE 'release-%';
