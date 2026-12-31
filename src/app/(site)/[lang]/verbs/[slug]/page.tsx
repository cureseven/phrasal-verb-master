import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { DetailFavoriteButton } from '@/components/DetailFavoriteButton';
import { JsonLd } from '@/components/JsonLd';
import { RelatedVerbs } from '@/components/RelatedVerbs';
import { DetailBackLink } from '@/components/DetailBackLink';
import { ShareLinks } from '@/components/ShareLinks';
import { HubPage } from '@/components/HubPage';
import { InstagramReelEmbed } from '@/components/InstagramReelEmbed';
import { ZoomableImage } from '@/components/ZoomableImage';
import { SpeakButton } from '@/components/SpeakButton';
import { SpeechSpeedToggle } from '@/components/SpeechSpeedToggle';
import { VerbExplanationSection } from '@/components/VerbExplanationSection';
import { HTML_LANG, isLocale, LOCALES, type Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { breadcrumbJsonLd } from '@/lib/breadcrumb';
import { highlightPhrasalVerb } from '@/lib/highlightPhrasalVerb';
import { reelCodeFor } from '@/lib/instagramReels';
import { SITE_URL } from '@/lib/site';
import { isVerbName, parseVerbSlug, particleHead, toVerbSlug } from '@/lib/verbSlug';
import { BlogService } from '@/server/services/blogService';
import { VerbsService } from '@/server/services/verbsService';

const verbsService = new VerbsService();
const blogService = new BlogService();
const RELATED_POST_LIMIT = 3;

// 検索エンジン向けにHTMLを作っておき、1日ごとに作り直す（「覚えた」の数で選ぶ似た句動詞の並びを更新するため）。
// 句動詞はDBに直接追加するので、ビルド時には作らず、初めてアクセスされたときに作る。
export const revalidate = 86400;

export function generateStaticParams() {
  return [];
}

// generateMetadata と画面で同じ問い合わせを2回しないよう、1リクエストの中で結果を共有する
const loadVerbPage = cache(async (lang: Locale, slug: string) => {
  const parsed = parseVerbSlug(slug);
  if (!parsed) {
    return null;
  }
  const verb = await verbsService.getByVerbAndParticle(parsed.verb, parsed.particle, lang);
  if (!verb) {
    return null;
  }
  const [related, explanation, illustration, hasHub, hasParticleHub, posts] = await Promise.all([
    verbsService.getDetailRelated(verb, lang, null),
    verbsService.getExplanation(verb.id, lang),
    verbsService.getIllustration(verb.id),
    verbsService.hasHub('verbs', verb.verb),
    verbsService.hasHub('particles', particleHead(verb.particle)),
    verbsService.listForSitemap().then((verbs) => blogService.listMentioning(lang, verb, verbs, RELATED_POST_LIMIT)),
  ]);
  const particlePath = hasParticleHub ? `/particles/${particleHead(verb.particle)}` : null;
  return { verb, related, explanation, illustration, hasHub, particlePath, posts };
});

const loadVerbHub = cache((lang: Locale, name: string) => verbsService.getHub('verbs', name, lang));

function pathFor(lang: Locale, slug: string) {
  return `/${lang}/verbs/${slug}`;
}

function alternatesFor(lang: Locale, slug: string) {
  return {
    canonical: pathFor(lang, slug),
    languages: Object.fromEntries(LOCALES.map((l) => [HTML_LANG[l], pathFor(l, slug)])),
  };
}

async function hubMetadata(lang: Locale, name: string): Promise<Metadata> {
  const hub = await loadVerbHub(lang, name);
  if (!hub) {
    return {};
  }
  const t = getDictionary(lang).verbPage;
  const title = `${t.title(name)} | Phrasal Verb Master`;
  const description = t.description(name, hub.meaning, hub.phrasals.slice(0, 4).map((v) => `${v.verb} ${v.particle}`));
  return {
    title,
    description,
    alternates: alternatesFor(lang, name),
    openGraph: { title, description, url: pathFor(lang, name), siteName: 'Phrasal Verb Master', type: 'article' },
  };
}

export async function generateMetadata({ params }: PageProps<'/[lang]/verbs/[slug]'>): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) {
    return {};
  }
  if (isVerbName(slug)) {
    return hubMetadata(lang, slug);
  }
  const data = await loadVerbPage(lang, slug);
  if (!data) {
    return {};
  }
  const { verb, related } = data;
  const t = getDictionary(lang).verbDetail;
  const phrase = `${verb.verb} ${verb.particle}`;
  const relatedNames = [...related.sameParticle.slice(0, 2), ...related.sameVerb.slice(0, 2)].map(
    (v) => `${v.verb} ${v.particle}`
  );
  const title = `${t.title(phrase)} | Phrasal Verb Master`;
  const description = t.description(phrase, verb.meaning, relatedNames);
  const canonical = pathFor(lang, toVerbSlug(verb.verb, verb.particle));
  return {
    title,
    description,
    alternates: alternatesFor(lang, toVerbSlug(verb.verb, verb.particle)),
    openGraph: { title, description, url: canonical, siteName: 'Phrasal Verb Master', type: 'article' },
  };
}

export default async function VerbDetailPage({ params }: PageProps<'/[lang]/verbs/[slug]'>) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) {
    notFound();
  }
  if (isVerbName(slug)) {
    const hub = await loadVerbHub(lang, slug);
    if (!hub) {
      notFound();
    }
    return <HubPage lang={lang} kind="verbs" hub={hub} pageUrl={`${SITE_URL}${pathFor(lang, slug)}`} />;
  }
  const data = await loadVerbPage(lang, slug);
  if (!data) {
    notFound();
  }
  const { verb, related, explanation, illustration, hasHub, particlePath, posts } = data;
  const t = getDictionary(lang);
  const phrase = `${verb.verb} ${verb.particle}`;
  const pageUrl = `${SITE_URL}${pathFor(lang, toVerbSlug(verb.verb, verb.particle))}`;

  // 動画の読み上げは日本語なので、日本語のページにだけ出す
  const reelCode = lang === 'ja' ? reelCodeFor(toVerbSlug(verb.verb, verb.particle)) : null;

  // 検索結果に「用語とその意味」として出やすくするための構造化データ
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'DefinedTerm',
    name: phrase,
    description: verb.meaning,
    inLanguage: 'en',
    url: pageUrl,
  };

  return (
    <main className="flex-1 bg-gray-50 px-4 py-8 sm:py-10">
      <article className="mx-auto w-full max-w-4xl">
        <DetailBackLink />

        <header className="mt-4 flex flex-col gap-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:p-8">
          {illustration && (
            <ZoomableImage
              src={illustration.url}
              alt={t.verbDetail.illustrationAlt(phrase)}
              width={illustration.width}
              height={illustration.height}
              className="w-full max-w-xs self-center sm:order-2 sm:w-64"
            />
          )}
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-bold text-gray-900">
                {hasHub ? (
                  <Link href={pathFor(lang, verb.verb)} className="underline decoration-gray-300 decoration-2 underline-offset-4 hover:text-indigo-600">
                    {verb.verb}
                  </Link>
                ) : (
                  verb.verb
                )}{' '}
                {particlePath ? (
                  <Link
                    href={`/${lang}${particlePath}`}
                    className="text-emerald-600 underline decoration-emerald-200 decoration-2 underline-offset-4 hover:text-indigo-600"
                  >
                    {verb.particle}
                  </Link>
                ) : (
                  <span className="text-emerald-600">{verb.particle}</span>
                )}
              </h1>
              <SpeakButton text={phrase} size={22} />
              <DetailFavoriteButton verbId={verb.id} />
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-gray-400">
              {t.verbDetail.meaning}
            </p>
            <p className="mt-1 text-lg text-gray-800">{verb.meaning}</p>
            <div className="mt-3 -ml-2">
              <ShareLinks
                url={pageUrl}
                text={`${t.verbDetail.title(phrase)} | Phrasal Verb Master`}
                label={t.verbDetail.shareOn}
              />
            </div>
          </div>
        </header>

        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-gray-900">{t.verbDetail.examples}</h2>
            <SpeechSpeedToggle />
          </div>
          <ol className="mt-4 space-y-4">
            {verb.examples.map((ex) => (
              <li key={ex.sentenceEn} className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-gray-800">{highlightPhrasalVerb(ex.sentenceEn, verb.verb, verb.particle)}</p>
                  <p className="mt-1 text-sm text-gray-500">{ex.translation}</p>
                </div>
                <SpeakButton text={ex.sentenceEn} />
              </li>
            ))}
          </ol>
        </section>

        <RelatedVerbs verbId={verb.id} verb={verb.verb} particle={verb.particle} initial={related} hasHub={hasHub} particlePath={particlePath} />

        {/* 動画がないページでは、例文や似た句動詞より目立たないように、記事のタイトルのリンクだけを小さく並べる */}
        {(reelCode || posts.length > 0) && (
          <section className={reelCode ? 'mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8' : 'mt-6 px-2'}>
            {reelCode ? (
              <>
                <h2 className="mb-4 text-lg font-bold text-gray-900">
                  {posts.length > 0 ? t.verbDetail.reelAndPosts : t.verbDetail.reel}
                </h2>
                <InstagramReelEmbed code={reelCode} title={t.verbDetail.reelTitle(phrase)} />
              </>
            ) : (
              <h2 className="text-xs font-semibold text-gray-400">{t.verbDetail.blogPosts}</h2>
            )}
            {posts.length > 0 && (
              <>
                {reelCode && <h3 className="mt-5 text-xs font-semibold text-gray-400">{t.verbDetail.blogPosts}</h3>}
                <ul className="mt-2 space-y-1">
                  {posts.map((post) => (
                    <li key={post.id}>
                      <Link href={`/${lang}/blog/${post.slug}`} className="text-sm text-gray-500 hover:text-indigo-600 hover:underline">
                        {post.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )}

        {explanation && <VerbExplanationSection lang={lang} phrase={phrase} {...explanation} />}
      </article>
      <JsonLd data={jsonLd} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t.breadcrumb.home, path: `/${lang}` },
          { name: t.list.title, path: `/${lang}/list` },
          ...(hasHub ? [{ name: verb.verb, path: pathFor(lang, verb.verb) }] : []),
          { name: phrase, path: pathFor(lang, toVerbSlug(verb.verb, verb.particle)) },
        ])}
      />
    </main>
  );
}
