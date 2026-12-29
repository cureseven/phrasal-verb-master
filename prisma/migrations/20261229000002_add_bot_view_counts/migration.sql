-- 検索エンジンなどの巡回が開いた回数は、人が読んだ回数と分けて数える
ALTER TABLE "blog_view_counts" ADD COLUMN "bot_count" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "page_view_counts" ADD COLUMN "bot_count" INTEGER NOT NULL DEFAULT 0;
