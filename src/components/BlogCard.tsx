import Image from 'next/image';
import Link from 'next/link';
import type { Locale } from '@/i18n/config';
import { excerpt, firstImageUrl, formatBlogDate, formatRelativeDate } from '@/lib/blog';

interface Props {
  lang: Locale;
  post: { slug: string; title: string; body: string; publishedAt: Date | null };
  /** 置く場所の見出しの階層に合わせる */
  heading: 'h2' | 'h3';
  /** 作り置きするページでは、表示がずれないように日付（absolute）にする */
  date: 'relative' | 'absolute';
}

/** 記事の一覧に出すカード。カード全体が記事へのリンク */
export function BlogCard({ lang, post, heading: Heading, date }: Props) {
  const image = firstImageUrl(post.body);

  return (
    <li>
      <Link
        href={`/${lang}/blog/${post.slug}`}
        className="flex flex-col rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:shadow-md sm:p-5"
      >
        <div className="flex gap-3 sm:gap-5">
          <div className="min-w-0 flex-1">
            <Heading className="line-clamp-2 text-base font-bold text-gray-900 sm:text-lg">{post.title}</Heading>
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
            {date === 'relative' ? formatRelativeDate(post.publishedAt) : formatBlogDate(post.publishedAt)}
          </time>
        )}
      </Link>
    </li>
  );
}
