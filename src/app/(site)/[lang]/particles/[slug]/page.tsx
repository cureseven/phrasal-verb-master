import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { HubPage } from '@/components/HubPage';
import { ViewCounter } from '@/components/ViewCounter';
import { HTML_LANG, isLocale, LOCALES, type Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { SITE_URL } from '@/lib/site';
import { VerbsService } from '@/server/services/verbsService';

const verbsService = new VerbsService();

// 句動詞のページと同じく、検索エンジン向けにHTMLを作っておき、1日ごとに作り直す
export const revalidate = 86400;

export function generateStaticParams() {
  return [];
}

// generateMetadata と画面で同じ問い合わせを2回しないよう、1リクエストの中で結果を共有する
const loadHub = cache((lang: Locale, name: string) => verbsService.getHub('particles', name, lang));

function pathFor(lang: Locale, name: string) {
  return `/${lang}/particles/${name}`;
}

export async function generateMetadata({ params }: PageProps<'/[lang]/particles/[slug]'>): Promise<Metadata> {
  const { lang, slug } = await params;
  const hub = isLocale(lang) ? await loadHub(lang, slug) : null;
  if (!isLocale(lang) || !hub) {
    return {};
  }
  const t = getDictionary(lang).particlePage;
  const title = `${t.title(hub.name)} | Phrasal Verb Master`;
  const description = t.description(hub.name, hub.meaning, hub.phrasals.slice(0, 4).map((v) => `${v.verb} ${v.particle}`));
  return {
    title,
    description,
    alternates: {
      canonical: pathFor(lang, hub.name),
      languages: Object.fromEntries(LOCALES.map((l) => [HTML_LANG[l], pathFor(l, hub.name)])),
    },
    openGraph: { title, description, url: pathFor(lang, hub.name), siteName: 'Phrasal Verb Master', type: 'article' },
  };
}

export default async function ParticlePage({ params }: PageProps<'/[lang]/particles/[slug]'>) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) {
    notFound();
  }
  const hub = await loadHub(lang, slug);
  if (!hub) {
    notFound();
  }
  return (
    <>
      <HubPage lang={lang} kind="particles" hub={hub} pageUrl={`${SITE_URL}${pathFor(lang, hub.name)}`} />
      <ViewCounter path="/api/page-views" target={{ kind: 'particle', slug: hub.name }} />
    </>
  );
}
