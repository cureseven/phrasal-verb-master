import { notFound } from 'next/navigation';
import { isLocale, type Locale } from '@/i18n/config';
import { isVerbName, parseVerbSlug } from '@/lib/verbSlug';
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

/** 画像に出す言葉とイラスト。動詞のページは動詞だけ、句動詞の詳細ページは副詞/前置詞も出す */
async function loadSubject(lang: Locale, slug: string) {
  if (isVerbName(slug)) {
    const hub = await verbsService.getHub('verbs', slug, lang);
    return hub && { verb: hub.name, particle: null, illustration: hub.illustration };
  }
  const parsed = parseVerbSlug(slug);
  const found = parsed && (await verbsService.getByVerbAndParticle(parsed.verb, parsed.particle, lang));
  return found ? { verb: found.verb, particle: found.particle, illustration: await verbsService.getIllustration(found.id) } : null;
}

export default async function Image({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params;
  const subject = isLocale(lang) ? await loadSubject(lang, slug) : null;
  if (!subject) {
    notFound();
  }
  return renderShareImage(subject);
}
