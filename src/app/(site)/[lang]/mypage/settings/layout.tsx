import type { Metadata } from 'next';
import { isLocale } from '@/i18n/config';
import { localeAlternates } from '@/lib/pageMetadata';

export async function generateMetadata({ params }: LayoutProps<'/[lang]/mypage/settings'>): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { alternates: localeAlternates(lang, '/mypage/settings') } : {};
}

export default function SettingsLayout({ children }: LayoutProps<'/[lang]/mypage/settings'>) {
  return children;
}
