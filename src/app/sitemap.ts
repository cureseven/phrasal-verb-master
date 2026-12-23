import type { MetadataRoute } from 'next';
import { HTML_LANG, LOCALES } from '@/i18n/config';
import { SITE_URL } from '@/lib/site';
import { toVerbSlug } from '@/lib/verbSlug';
import { VerbsService } from '@/server/services/verbsService';

// 句動詞はDBに直接追加するため、ビルド時（DBにつながらないCIを含む）には作らず、アクセスされたときに作る
export const dynamic = 'force-dynamic';

const verbsService = new VerbsService();

function withAlternates(path: (locale: string) => string, lastModified?: Date): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(LOCALES.map((l) => [HTML_LANG[l], `${SITE_URL}${path(l)}`]));
  return LOCALES.map((l) => ({
    url: `${SITE_URL}${path(l)}`,
    lastModified,
    alternates: { languages },
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const verbs = await verbsService.listForSitemap();
  return [
    ...withAlternates((l) => `/${l}`),
    ...withAlternates((l) => `/${l}/list`),
    ...verbs.flatMap((v) =>
      withAlternates((l) => `/${l}/verbs/${toVerbSlug(v.verb, v.particle)}`, v.createdAt)
    ),
    ...withAlternates((l) => `/${l}/privacy`),
  ];
}
