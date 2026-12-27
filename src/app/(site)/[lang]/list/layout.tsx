import type { Metadata } from 'next';
import { isLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { pageMetadata } from '@/lib/pageMetadata';

// 一覧の画面はクライアント側で作るため、メタ情報はここで付ける
export async function generateMetadata({ params }: LayoutProps<'/[lang]/list'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) {
    return {};
  }
  return pageMetadata({ lang, path: '/list', ...getDictionary(lang).seo.list });
}

export default function ListLayout({ children }: LayoutProps<'/[lang]/list'>) {
  return children;
}
