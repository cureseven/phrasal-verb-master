'use client';

import { useEffect, useRef } from 'react';
import { createPainter, type Painter } from '@/lib/reel/paint';
import { STAGE_HEIGHT, STAGE_SECONDS, STAGE_TOP, STAGE_WIDTH, wordMotion } from '@/lib/reel/wordMotions';

interface Props {
  kind: 'verbs' | 'particles';
  word: string;
  /** その語の中心の意味。読み上げソフト向け */
  core: string;
  className: string;
}

const loadImage = (svg: string) =>
  new Promise<[string, HTMLImageElement]>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve([svg, image]);
    image.onerror = () => reject(new Error('Could not draw a picture of the motion.'));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });

/** 最後の1コマの時刻。ちょうど終わりの秒にすると、走る動きなどが最初の位置に戻る */
const END = STAGE_SECONDS - 0.05;

/** 動詞・副詞/前置詞の動きを描く。開いたときに1回流し、あとは押すたびに1回流す */
export function WordMotion({ kind, word, core, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // 絵の読み込みが終わるまでは、押しても何もしない
  const replayRef = useRef<() => void>(() => {});

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    const motion = wordMotion(kind, word);
    if (!ctx || !motion) return;
    ctx.setTransform(1, 0, 0, 1, 0, -STAGE_TOP);
    let frame = 0;
    let stopped = false;

    const draw = (p: Painter, t: number) => {
      p.box(0, 0, STAGE_WIDTH, STAGE_HEIGHT, 0, '#e0f2fe');
      motion(p, t);
    };

    const start = async () => {
      // 一度ざっと描いて、使う絵を全部読み込む
      const missing = new Set<string>();
      const dryRun = createPainter(ctx, new Map(), missing);
      for (let t = 0; t < STAGE_SECONDS; t += 0.1) draw(dryRun, t);
      const painter = createPainter(ctx, new Map(await Promise.all([...missing].map(loadImage))), new Set());
      if (stopped) return;
      const play = () => {
        cancelAnimationFrame(frame);
        const began = performance.now();
        const step = (now: number) => {
          const t = Math.min(END, Math.max(0, now - began) / 1000);
          draw(painter, t);
          if (t < END) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      };
      replayRef.current = play;
      // 動きを減らす設定では、自分からは流さず、動き終わりの1コマを出しておく
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) draw(painter, END);
      else play();
    };
    start().catch((error: unknown) => console.error(error));

    return () => {
      stopped = true;
      replayRef.current = () => {};
      cancelAnimationFrame(frame);
    };
  }, [kind, word]);

  return (
    <button type="button" onClick={() => replayRef.current()} aria-label={`${word}: ${core}`} className={`cursor-pointer ${className}`}>
      <canvas ref={canvasRef} width={STAGE_WIDTH} height={STAGE_HEIGHT - STAGE_TOP} aria-hidden="true" className="w-full rounded-2xl" />
    </button>
  );
}
