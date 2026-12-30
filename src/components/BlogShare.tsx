'use client';

import { useState } from 'react';
import { useI18n } from '@/i18n/I18nContext';
import { xIntentUrl } from '@/lib/xPost';
import { SnsIcon } from '@/components/SnsIcon';

const BUTTON_CLASS =
  'flex items-center gap-2 rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-100';

/** 記事の最後の「Xでシェア」と「リンクをコピー」 */
export function BlogShare({ url, title }: { url: string; title: string }) {
  const { t } = useI18n();
  const [result, setResult] = useState<'copied' | 'failed' | null>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setResult('copied');
    } catch (error) {
      console.error('Failed to copy the link:', error);
      setResult('failed');
    }
  };

  return (
    <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-gray-100 pt-5">
      <a
        href={xIntentUrl(`${title} | Phrasal Verb Master\n${t.blog.shareTags}`, url)}
        target="_blank"
        rel="noopener noreferrer"
        className={BUTTON_CLASS}
      >
        <SnsIcon name="X" className="h-4 w-4" />
        {t.blog.shareOnX}
      </a>
      <button type="button" onClick={copy} className={BUTTON_CLASS}>
        {result === 'copied' ? t.blog.linkCopied : t.blog.copyLink}
      </button>
      {result === 'failed' && <p className="w-full text-sm break-all text-red-600">{t.blog.copyFailed} {url}</p>}
    </div>
  );
}
