import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BlogList, blogListMetadata } from '@/components/BlogList';
import { isLocale } from '@/i18n/config';

// 記事の一覧と同じく、アクセスのたびに作る
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: PageProps<'/[lang]/blog/releases'>): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? blogListMetadata(lang, 'release') : {};
}

export default async function ReleaseListPage({ params }: PageProps<'/[lang]/blog/releases'>) {
  const { lang } = await params;
  if (!isLocale(lang)) {
    notFound();
  }
  return <BlogList lang={lang} category="release" />;
}
