import type { MetadataRoute } from 'next';
import { HTML_LANG, LOCALES } from '@/i18n/config';
import { SITE_URL } from '@/lib/site';
import { BLOG_CATEGORIES, BLOG_ENTRY_VISIBLE, BLOG_LOCALES, blogListPath } from '@/lib/blog';
import { toVerbSlug } from '@/lib/verbSlug';
import { BlogService } from '@/server/services/blogService';
import { VerbsService } from '@/server/services/verbsService';

// 句動詞はDBに直接追加するため、ビルド時（DBにつながらないCIを含む）には作らず、アクセスされたときに作る
export const dynamic = 'force-dynamic';

const verbsService = new VerbsService();
const blogService = new BlogService();

/** ブログは言語ごとに別の記事なので、言語違いの対応（alternates）は付けない */
async function blogEntries(): Promise<MetadataRoute.Sitemap> {
  if (!BLOG_ENTRY_VISIBLE) {
    return [];
  }
  const posts = await blogService.listForSitemap();
  return [
    ...BLOG_LOCALES.flatMap((l) => BLOG_CATEGORIES.map((c) => ({ url: `${SITE_URL}${blogListPath(l, c)}` }))),
    ...posts.map((p) => ({ url: `${SITE_URL}/${p.locale}/blog/${p.slug}`, lastModified: p.updatedAt })),
  ];
}

function withAlternates(
  path: (locale: string) => string,
  lastModified?: Date,
  extra: Record<string, string> = {}
): MetadataRoute.Sitemap {
  const languages = { ...Object.fromEntries(LOCALES.map((l) => [HTML_LANG[l], `${SITE_URL}${path(l)}`])), ...extra };
  return LOCALES.map((l) => ({
    url: `${SITE_URL}${path(l)}`,
    lastModified,
    alternates: { languages },
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [verbs, verbHubs, particleHubs, blog] = await Promise.all([
    verbsService.listForSitemap(),
    verbsService.listHubs('verbs'),
    verbsService.listHubs('particles'),
    blogEntries(),
  ]);
  return [
    ...withAlternates((l) => `/${l}`, undefined, { 'x-default': `${SITE_URL}/` }),
    ...withAlternates((l) => `/${l}/list`),
    ...verbHubs.flatMap((v) => withAlternates((l) => `/${l}/verbs/${v.name}`, v.createdAt)),
    ...particleHubs.flatMap((p) => withAlternates((l) => `/${l}/particles/${p.name}`, p.createdAt)),
    ...verbs.flatMap((v) =>
      withAlternates((l) => `/${l}/verbs/${toVerbSlug(v.verb, v.particle)}`, v.createdAt)
    ),
    ...blog,
    ...withAlternates((l) => `/${l}/privacy`),
  ];
}
