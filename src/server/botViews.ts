import { isLocale } from '@/i18n/config';
import { isVerbName } from '@/lib/verbSlug';
import { BlogViewService } from '@/server/services/blogViewService';
import { PageViewService } from '@/server/services/pageViewService';

const blogViewService = new BlogViewService();
const pageViewService = new PageViewService();

/**
 * 巡回が開いたページを数える。多くの巡回は JavaScript を動かさないので、ブラウザからではなくサーバーで数える。
 * 数えるページでなければ何もしない
 */
export async function recordBotView(pathname: string): Promise<void> {
  const [, locale, section, slug, rest] = pathname.split('/');
  if (!isLocale(locale) || !slug || slug.includes('.') || rest !== undefined) {
    return;
  }
  if (section === 'blog') {
    await blogViewService.record(locale, slug, 'bot');
  } else if (section === 'verbs') {
    await pageViewService.record(isVerbName(slug) ? 'verb' : 'phrasal', slug, 'bot');
  } else if (section === 'particles') {
    await pageViewService.record('particle', slug, 'bot');
  }
}
