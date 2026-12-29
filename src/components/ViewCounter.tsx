'use client';

import { useEffect } from 'react';
import type { Locale } from '@/i18n/config';
import { apiFetch } from '@/lib/api';
import { blogDateKey } from '@/lib/blog';

/** この印があるブラウザは数えない（自分で読んだぶんを外すため） */
const OPT_OUT_KEY = 'blog-views-off';

/** URLに ?nocount を付けて開くと、そのブラウザは以後数えない。?nocount=0 で元に戻す */
function isOptedOut(): boolean {
  const param = new URLSearchParams(window.location.search).get('nocount');
  if (param === '0') {
    window.localStorage.removeItem(OPT_OUT_KEY);
  } else if (param !== null) {
    window.localStorage.setItem(OPT_OUT_KEY, '1');
  }
  return window.localStorage.getItem(OPT_OUT_KEY) === '1';
}

/**
 * 記事が開かれたことを知らせる。ページは作り置き（ISR）なので、ブラウザから送る。
 * 読み直しで増えないように、同じタブでは1記事につき1日1回だけ。画面には何も出さない
 */
export function ViewCounter({ locale, slug }: { locale: Locale; slug: string }) {
  useEffect(() => {
    const send = async () => {
      const seenKey = `viewed:${locale}/${slug}:${blogDateKey(new Date())}`;
      try {
        if (isOptedOut() || window.sessionStorage.getItem(seenKey)) return;
        // 送る前に印を付けて、二重に送らないようにする
        window.sessionStorage.setItem(seenKey, '1');
        await apiFetch('/api/blog/views', {
          method: 'POST',
          body: JSON.stringify({ locale, slug }),
          keepalive: true,
        });
      } catch (error) {
        // 数えられなくても記事は読めるので、画面には出さない
        console.warn('Failed to count the article view:', error);
      }
    };
    send();
  }, [locale, slug]);

  return null;
}
