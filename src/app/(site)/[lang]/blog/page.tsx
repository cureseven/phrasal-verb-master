import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import {
  BLOG_ENTRY_VISIBLE,
  BLOG_LOCALES,
  blogFeedTypes,
  excerpt,
  firstImageUrl,
  formatBlogDate,
  formatRelativeDate,
} from '@/lib/blog';
import { BlogService } from '@/server/services/blogService';

const blogService = new BlogService();

// 記事はDBに置くので、ビルド時（DBにつながらないCIを含む）には作らず、アクセスのたびに作る
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: PageProps<'/[lang]/blog'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) {
    return {};
  }
  const t = getDictionary(lang).blog;
  return {
    title: `${t.title} | Phrasal Verb Master`,
    description: t.description,
    alternates: { canonical: `/${lang}/blog`, types: blogFeedTypes(lang) },
    // 入口を出すまでと、記事を書いていない言語の一覧は、検索結果に出さない
    robots: BLOG_ENTRY_VISIBLE && BLOG_LOCALES.includes(lang) ? undefined : { index: false },
  };
}

export default async function BlogListPage({ params }: PageProps<'/[lang]/blog'>) {
  const { lang } = await params;
  if (!isLocale(lang)) {
    notFound();
  }
  const t = getDictionary(lang).blog;
  const posts = await blogService.listPublished(lang);

  return (
    <main className="flex-1 bg-gray-50 px-4 py-8 sm:py-10">
      <div className="mx-auto w-full max-w-2xl">
        <h1 className="text-2xl font-bold text-gray-900">{t.title}</h1>
        <p className="mt-1 text-sm text-gray-500">{t.description}</p>

        {posts.length === 0 ? (
          <div className="mt-8 text-sm text-gray-500">
            <p>{t.empty}</p>
            {!BLOG_LOCALES.includes(lang) && (
              <Link href={`/${BLOG_LOCALES[0]}/blog`} className="mt-2 inline-block text-indigo-600 underline">
                {t.readInJapanese}
              </Link>
            )}
          </div>
        ) : (
          <ul className="mt-6 space-y-3">
            {posts.map((post) => {
              const image = firstImageUrl(post.body);
              return (
                <li key={post.id}>
                  <Link
                    href={`/${lang}/blog/${post.slug}`}
                    className="flex flex-col rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:shadow-md sm:p-5"
                  >
                    <div className="flex gap-3 sm:gap-5">
                      <div className="min-w-0 flex-1">
                        <h2 className="line-clamp-2 text-base font-bold text-gray-900 sm:text-lg">{post.title}</h2>
                        <p className="mt-2 line-clamp-2 text-sm text-gray-500">{excerpt(post.body)}</p>
                      </div>
                      {/* 画像の無い記事も並びがそろうように、アイコンを置く */}
                      <Image
                        src={image ?? '/icon.svg'}
                        alt=""
                        width={144}
                        height={96}
                        unoptimized
                        className={`h-20 w-24 shrink-0 rounded-xl sm:h-24 sm:w-36 ${
                          image ? 'object-cover' : 'bg-indigo-50 object-contain p-4'
                        }`}
                      />
                    </div>
                    {post.publishedAt && (
                      <time
                        dateTime={post.publishedAt.toISOString()}
                        title={formatBlogDate(post.publishedAt)}
                        className="mt-2 self-end text-xs text-gray-400"
                      >
                        {formatRelativeDate(post.publishedAt)}
                      </time>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
