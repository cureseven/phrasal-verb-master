'use client';

import { useEffect, useRef } from 'react';
import { apiFetch } from '@/lib/api';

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
 * ページが開かれるたびに知らせる（読み直しも1回と数える）。ページは作り置き（ISR）なので、ブラウザから送る。
 * 画面には何も出さない
 */
export function ViewCounter({ path, target }: { path: '/api/blog/views' | '/api/page-views'; target: Record<string, string> }) {
  const body = JSON.stringify(target);
  // 開発中は effect が2回動くので、1回の表示で2回送らないように覚えておく
  const sent = useRef<string | null>(null);

  useEffect(() => {
    if (sent.current === body) return;
    sent.current = body;
    const send = async () => {
      try {
        if (isOptedOut()) return;
        await apiFetch(path, { method: 'POST', body, keepalive: true });
      } catch (error) {
        // 数えられなくてもページは読めるので、画面には出さない
        console.warn('Failed to count the page view:', error);
      }
    };
    send();
  }, [path, body]);

  return null;
}
