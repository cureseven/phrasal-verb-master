import { Prisma } from '@/generated/prisma/client';
import type { Locale } from '@/i18n/config';
import { firstImageUrl, type BlogCategory } from '@/lib/blog';
import { createVerbFinder, type LinkableVerb } from '@/lib/linkPhrasalVerbs';
import { HttpError } from '@/server/http';
import { prisma } from '@/server/lib/prisma';
import type { AdminPostsOverview } from '@/types/admin';

export interface BlogPostInput {
  title: string;
  slug: string;
  body: string;
  category: BlogCategory;
  isPublished: boolean;
}

const DUPLICATE_SLUG_MESSAGE = 'This URL is already in use.';
const NOT_FOUND_MESSAGE = 'Post not found.';

/** 同じ言語で同じURLの記事を作ろうとしたときは、500ではなく理由を返す */
async function withUniqueSlug<T>(write: () => Promise<T>): Promise<T> {
  try {
    return await write();
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new HttpError(DUPLICATE_SLUG_MESSAGE, 409);
    }
    throw error;
  }
}

export class BlogService {
  /** category を省くと、すべての種類を返す */
  listPublished(locale: Locale, category?: BlogCategory) {
    return prisma.blogPost.findMany({
      where: { locale, category, isPublished: true },
      orderBy: { publishedAt: 'desc' },
    });
  }

  /** この句動詞が出てくる公開中の記事を、新しい順に返す（お知らせは含めない）。verbs は登録済みの句動詞すべて */
  async listMentioning(locale: Locale, target: LinkableVerb, verbs: LinkableVerb[], limit: number) {
    const posts = await this.listPublished(locale, 'blog');
    const findVerbs = createVerbFinder(verbs);
    return posts
      .filter((post) => findVerbs(post.body).some((v) => v.verb === target.verb && v.particle === target.particle))
      .slice(0, limit);
  }

  getPublished(locale: Locale, slug: string) {
    return prisma.blogPost.findFirst({ where: { locale, slug, isPublished: true } });
  }

  listForSitemap() {
    return prisma.blogPost.findMany({
      where: { isPublished: true },
      select: { locale: true, slug: true, updatedAt: true },
    });
  }

  /** 記事管理ページ用。公開中の記事と、句動詞ごとの取り上げた数を返す。verbs は登録済みの句動詞すべて */
  async getOverview(verbs: LinkableVerb[]): Promise<AdminPostsOverview> {
    const posts = await prisma.blogPost.findMany({
      select: { id: true, title: true, body: true, isPublished: true, publishedAt: true, updatedAt: true },
      orderBy: { publishedAt: 'asc' },
    });
    const published = posts.filter((post) => post.isPublished);
    const findVerbs = createVerbFinder(verbs);
    const countIn = (list: typeof posts) =>
      list
        .flatMap((post) => findVerbs(post.body))
        .reduce((map, verb) => map.set(verb, (map.get(verb) ?? 0) + 1), new Map<LinkableVerb, number>());
    const postCounts = countIn(published);
    const draftCounts = countIn(posts.filter((post) => !post.isPublished));
    return {
      posts: published.map((post) => ({
        id: post.id,
        title: post.title,
        publishedAt: (post.publishedAt ?? post.updatedAt).toISOString(),
      })),
      verbs: verbs.map((v) => ({
        verb: v.verb,
        particle: v.particle,
        postCount: postCounts.get(v) ?? 0,
        draftCount: draftCounts.get(v) ?? 0,
      })),
    };
  }

  /** 本文は返さず、一覧の小さな画像に使うURLだけを添える */
  async listForAdmin() {
    const posts = await prisma.blogPost.findMany({
      select: { id: true, slug: true, title: true, body: true, category: true, isPublished: true, publishedAt: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
    });
    return posts.map(({ body, ...post }) => ({ ...post, thumbnailUrl: firstImageUrl(body) }));
  }

  async getForAdmin(id: string) {
    const post = await prisma.blogPost.findUnique({ where: { id } });
    if (!post) {
      throw new HttpError(NOT_FOUND_MESSAGE, 404);
    }
    return post;
  }

  create(locale: Locale, input: BlogPostInput) {
    return withUniqueSlug(() =>
      prisma.blogPost.create({
        data: { ...input, locale, publishedAt: input.isPublished ? new Date() : null },
      })
    );
  }

  async update(id: string, input: BlogPostInput) {
    const current = await this.getForAdmin(id);
    // 公開後にURLを変えると、共有されたリンクや検索結果が切れる
    if (current.publishedAt && current.slug !== input.slug) {
      throw new HttpError("A published post's URL can't be changed.", 400);
    }
    // 下書きには書き起こしの日が入っていることがあるので、公開に切り替えたら公開した日時にする
    const publishedAt = input.isPublished && !current.isPublished ? new Date() : current.publishedAt;
    return withUniqueSlug(() => prisma.blogPost.update({ where: { id }, data: { ...input, publishedAt } }));
  }

  async delete(id: string) {
    const post = await this.getForAdmin(id);
    await prisma.blogPost.delete({ where: { id } });
    return post;
  }
}
