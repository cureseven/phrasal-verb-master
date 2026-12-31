import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BlogList, blogListMetadata } from '@/components/BlogList';
import { isLocale } from '@/i18n/config';

// 記事はDBに置くので、ビルド時（DBにつながらないCIを含む）には作らず、アクセスのたびに作る
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: PageProps<'/[lang]/blog'>): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? blogListMetadata(lang, 'blog') : {};
}

export default async function BlogListPage({ params }: PageProps<'/[lang]/blog'>) {
  const { lang } = await params;
  if (!isLocale(lang)) {
    notFound();
  }
  return <BlogList lang={lang} category="blog" />;
}
