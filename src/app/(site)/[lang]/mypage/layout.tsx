import type { Metadata } from 'next';
import { isLocale } from '@/i18n/config';
import { localeAlternates } from '@/lib/pageMetadata';

export async function generateMetadata({ params }: LayoutProps<'/[lang]/mypage'>): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { alternates: localeAlternates(lang, '/mypage') } : {};
}

export default function MyPageLayout({ children }: LayoutProps<'/[lang]/mypage'>) {
  return children;
}
