import { notFound } from 'next/navigation';
import { isLocale } from '@/i18n/config';
import { VerbsService } from '@/server/services/verbsService';
import { renderShareImage, SHARE_IMAGE_SIZE } from '@/server/shareImage';

export const size = SHARE_IMAGE_SIZE;
export const contentType = 'image/png';
export const alt = 'Phrasal Verb Master';
export const revalidate = 86400;

export function generateStaticParams() {
  return [];
}

const verbsService = new VerbsService();

export default async function Image({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params;
  const hub = isLocale(lang) ? await verbsService.getHub('particles', slug, lang) : null;
  if (!hub) {
    notFound();
  }
  return renderShareImage({ verb: null, particle: hub.name, illustration: hub.illustration });
}
