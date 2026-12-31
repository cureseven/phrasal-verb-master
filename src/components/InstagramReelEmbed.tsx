'use client';

import { useEffect, useRef, useState } from 'react';

const ORIGIN = 'https://www.instagram.com';

/** 埋め込みの中身が知らせてくる高さ。ほかの内容や壊れた内容は null */
function measuredHeight(data: unknown): number | null {
  if (typeof data !== 'string') return null;
  try {
    const message: unknown = JSON.parse(data);
    if (typeof message !== 'object' || message === null || !('type' in message) || message.type !== 'MEASURE') return null;
    const details = 'details' in message ? message.details : null;
    if (typeof details !== 'object' || details === null || !('height' in details)) return null;
    return typeof details.height === 'number' && details.height > 0 ? details.height : null;
  } catch {
    // Instagram 以外の形のメッセージは対象外
    return null;
  }
}

/** Instagram の投稿の埋め込み。Instagram のスクリプトは読み込まず、枠だけを置く */
export function InstagramReelEmbed({ code, title }: { code: string; title: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(640);

  useEffect(() => {
    const fit = (event: MessageEvent<unknown>) => {
      if (event.origin !== ORIGIN || event.source !== frame.current?.contentWindow) return;
      const next = measuredHeight(event.data);
      if (next) setHeight(next);
    };
    window.addEventListener('message', fit);
    return () => window.removeEventListener('message', fit);
  }, []);

  return (
    <iframe
      ref={frame}
      src={`${ORIGIN}/p/${code}/embed/`}
      title={title}
      loading="lazy"
      allow="autoplay; encrypted-media; picture-in-picture; web-share; clipboard-write"
      allowFullScreen
      className="mx-auto block w-full max-w-sm rounded-xl border border-gray-200 bg-white"
      style={{ height }}
    />
  );
}
