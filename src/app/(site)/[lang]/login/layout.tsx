import type { Metadata } from 'next';
import { isLocale } from '@/i18n/config';
import { localeAlternates } from '@/lib/pageMetadata';

export async function generateMetadata({ params }: LayoutProps<'/[lang]/login'>): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { alternates: localeAlternates(lang, '/login') } : {};
}

export default function LoginLayout({ children }: LayoutProps<'/[lang]/login'>) {
  return children;
}
