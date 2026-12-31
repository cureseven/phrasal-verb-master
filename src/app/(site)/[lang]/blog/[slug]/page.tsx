import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { BlogShare } from '@/components/BlogShare';
import { MarkdownBody } from '@/components/MarkdownBody';
import { PhrasalCard } from '@/components/PhrasalCard';
import { SpeechSpeedToggle } from '@/components/SpeechSpeedToggle';
import { HTML_LANG, isLocale, type Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { BLOG_ENTRY_VISIBLE, blogFeedTypes, blogListPath, excerpt, firstImageUrl, formatBlogDate } from '@/lib/blog';
import { createVerbFinder } from '@/lib/linkPhrasalVerbs';
import { SITE_URL } from '@/lib/site';
import { BlogService } from '@/server/services/blogService';
import { VerbsService } from '@/server/services/verbsService';

const blogService = new BlogService();
const verbsService = new VerbsService();

// 検索エンジン向けにHTMLを作っておく。管理画面で保存するとその記事を作り直すので、間隔は長めでよい
export const revalidate = 86400;

export function generateStaticParams() {
  return [];
}

const loadPost = cache((lang: Locale, slug: string) => blogService.getPublished(lang, slug));

export async function generateMetadata({ params }: PageProps<'/[lang]/blog/[slug]'>): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) {
    return {};
  }
  const post = await loadPost(lang, slug);
  if (!post) {
    return {};
  }
  const title = `${post.title} | Phrasal Verb Master`;
  const description = excerpt(post.body);
  const canonical = `/${lang}/blog/${post.slug}`;
  // シェアしたときの画像は、本文で最初の画像。無ければサイトの画像
  const image = firstImageUrl(post.body) ?? '/og.png';
  return {
    title,
    description,
    // レイアウトの言語別リンク（トップ向け）は引き継がない。記事は言語ごとに別のもの
    alternates: { canonical, types: blogFeedTypes(lang) },
    robots: BLOG_ENTRY_VISIBLE ? undefined : { index: false },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: 'Phrasal Verb Master',
      type: 'article',
      images: [image],
      publishedTime: post.publishedAt?.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default async function BlogPostPage({ params }: PageProps<'/[lang]/blog/[slug]'>) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) {
    notFound();
  }
  const post = await loadPost(lang, slug);
  if (!post) {
    notFound();
  }
  const t = getDictionary(lang).blog;
  // 本文の句動詞をリンクにするための一覧。動詞と副詞/前置詞だけあればよいので、sitemap 用のものを使う
  const verbs = await verbsService.listForSitemap();
  const mentioned = await verbsService.getByPhrases(createVerbFinder(verbs)(post.body), lang);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: excerpt(post.body),
    inLanguage: HTML_LANG[lang],
    datePublished: post.publishedAt?.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    url: `${SITE_URL}/${lang}/blog/${post.slug}`,
  };

  return (
    <main className="flex-1 bg-gray-50 px-4 py-8 sm:py-10">
      <div className="mx-auto w-full max-w-2xl">
        <Link
          href={blogListPath(lang, post.category === 'release' ? 'release' : 'blog')}
          className="text-sm text-gray-500 hover:underline"
        >
          {post.category === 'release' ? t.backToReleases : t.backToList}
        </Link>
        <article className="mt-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
          {post.publishedAt && <p className="text-xs text-gray-400">{formatBlogDate(post.publishedAt)}</p>}
          <h1 className="mt-1 text-2xl font-bold text-gray-900">{post.title}</h1>
          <div className="mt-6">
            <MarkdownBody body={post.body} verbs={verbs} locale={lang} />
          </div>
          <BlogShare url={`${SITE_URL}/${lang}/blog/${post.slug}`} title={post.title} />
        </article>
        {mentioned.length > 0 && (
          <section className="mt-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-gray-900">{t.mentionedVerbs}</h2>
              <SpeechSpeedToggle />
            </div>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {mentioned.map((verb) => (
                <PhrasalCard key={verb.id} lang={lang} verb={verb} showExample={false} />
              ))}
            </ul>
          </section>
        )}
      </div>
      <script
        type="application/ld+json"
        // JSON内の "<" で </script> が閉じられないようにエスケープする
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
    </main>
  );
}
