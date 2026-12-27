import type { Metadata } from 'next';
import { isLocale } from '@/i18n/config';
import { localeAlternates } from '@/lib/pageMetadata';

export async function generateMetadata({ params }: LayoutProps<'/[lang]/signup'>): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { alternates: localeAlternates(lang, '/signup') } : {};
}

export default function SignupLayout({ children }: LayoutProps<'/[lang]/signup'>) {
  return children;
}
