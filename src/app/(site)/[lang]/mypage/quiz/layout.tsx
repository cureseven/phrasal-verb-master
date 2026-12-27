import type { Metadata } from 'next';
import { isLocale } from '@/i18n/config';
import { localeAlternates } from '@/lib/pageMetadata';

export async function generateMetadata({ params }: LayoutProps<'/[lang]/mypage/quiz'>): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { alternates: localeAlternates(lang, '/mypage/quiz') } : {};
}

export default function UnseenQuizLayout({ children }: LayoutProps<'/[lang]/mypage/quiz'>) {
  return children;
}
