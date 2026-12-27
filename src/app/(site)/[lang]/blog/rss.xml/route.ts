import { HTML_LANG, isLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { BLOG_ENTRY_VISIBLE, BLOG_LOCALES, blogFeedPath, excerpt } from '@/lib/blog';
import { buildRss } from '@/lib/rss';
import { SITE_URL } from '@/lib/site';
import { BlogService } from '@/server/services/blogService';

const blogService = new BlogService();

// 記事はDBに置くので、ビルド時（DBにつながらないCIを含む）には作らず、アクセスのたびに作る
export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: RouteContext<'/[lang]/blog/rss.xml'>) {
  const { lang } = await params;
  // 記事を書いていない言語にはフィードを置かない
  if (!isLocale(lang) || !BLOG_LOCALES.includes(lang)) {
    return new Response(null, { status: 404 });
  }
  const t = getDictionary(lang).blog;
  const posts = await blogService.listPublished(lang);

  const xml = buildRss({
    title: `${t.title} | Phrasal Verb Master`,
    description: t.description,
    url: `${SITE_URL}/${lang}/blog`,
    feedUrl: `${SITE_URL}${blogFeedPath(lang)}`,
    language: HTML_LANG[lang],
    items: posts.map((post) => ({
      title: post.title,
      url: `${SITE_URL}/${lang}/blog/${post.slug}`,
      description: excerpt(post.body),
      // 公開した記事には必ず公開日があるが、型の上では空になりうるので更新日で補う
      publishedAt: post.publishedAt ?? post.updatedAt,
    })),
  });

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      // ブログの入口を出すまでは、ページと同じく検索結果に出さない
      ...(BLOG_ENTRY_VISIBLE ? {} : { 'X-Robots-Tag': 'noindex' }),
    },
  });
}
