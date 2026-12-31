import type { Metadata } from 'next';
import Link from 'next/link';
import { BlogCard } from '@/components/BlogCard';
import type { Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { BLOG_CATEGORIES, BLOG_ENTRY_VISIBLE, BLOG_LOCALES, blogFeedTypes, blogListPath, type BlogCategory } from '@/lib/blog';
import { BlogService } from '@/server/services/blogService';

const blogService = new BlogService();

/** 種類ごとの、タブの名前・見出し・説明 */
const textOf = (lang: Locale, category: BlogCategory) => {
  const t = getDictionary(lang).blog;
  return category === 'release'
    ? { tab: t.releasesTab, title: t.releasesTab, description: t.releasesDescription }
    : { tab: t.postsTab, title: t.title, description: t.description };
};

export function blogListMetadata(lang: Locale, category: BlogCategory): Metadata {
  const { title, description } = textOf(lang, category);
  return {
    title: `${title} | Phrasal Verb Master`,
    description,
    alternates: { canonical: blogListPath(lang, category), types: blogFeedTypes(lang) },
    // 入口を出すまでと、記事を書いていない言語の一覧は、検索結果に出さない
    robots: BLOG_ENTRY_VISIBLE && BLOG_LOCALES.includes(lang) ? undefined : { index: false },
  };
}

/** ブログの一覧。ふつうの記事とリリースノートをタブで分ける */
export async function BlogList({ lang, category }: { lang: Locale; category: BlogCategory }) {
  const t = getDictionary(lang).blog;
  const { title, description } = textOf(lang, category);
  const posts = await blogService.listPublished(lang, category);

  return (
    <main className="flex-1 bg-gray-50 px-4 py-8 sm:py-10">
      <div className="mx-auto w-full max-w-2xl">
        <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
        <p className="mt-1 text-sm text-gray-500">{description}</p>

        <nav aria-label={t.title} className="mt-4 flex w-fit gap-1 rounded-lg bg-gray-100 p-1">
          {BLOG_CATEGORIES.map((key) => (
            <Link
              key={key}
              href={blogListPath(lang, key)}
              aria-current={key === category ? 'page' : undefined}
              className={`rounded-md px-3 py-1.5 text-sm transition ${
                key === category ? 'bg-white font-semibold text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              {textOf(lang, key).tab}
            </Link>
          ))}
        </nav>

        {posts.length === 0 ? (
          <div className="mt-8 text-sm text-gray-500">
            <p>{t.empty}</p>
            {!BLOG_LOCALES.includes(lang) && (
              <Link href={blogListPath(BLOG_LOCALES[0], category)} className="mt-2 inline-block text-indigo-600 underline">
                {t.readInJapanese}
              </Link>
            )}
          </div>
        ) : (
          <ul className="mt-6 space-y-3">
            {posts.map((post) => (
              <BlogCard key={post.id} lang={lang} post={post} />
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
