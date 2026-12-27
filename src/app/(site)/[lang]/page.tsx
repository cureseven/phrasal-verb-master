import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { HomeScreen } from '@/components/HomeScreen';
import { isLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { pageMetadata } from '@/lib/pageMetadata';

export async function generateMetadata({ params }: PageProps<'/[lang]'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) {
    return {};
  }
  return pageMetadata({ lang, path: '', ...getDictionary(lang).seo.home });
}

export default async function HomePage({ params }: PageProps<'/[lang]'>) {
  const { lang } = await params;
  if (!isLocale(lang)) {
    notFound();
  }

  return (
    <>
      {/* 画面の見た目は変えずに、ページの主題を検索エンジンと読み上げソフトに伝える */}
      <h1 className="sr-only">{getDictionary(lang).seo.home.heading}</h1>
      <HomeScreen />
    </>
  );
}
