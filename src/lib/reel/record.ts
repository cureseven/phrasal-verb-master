/** 台本と読み上げから、動画ファイルを作る */
import { OUTFITS, type Outfit } from '@/lib/reel/art';
import { createPainter, HEIGHT, WIDTH } from '@/lib/reel/paint';
import { buildTimeline, drawFrame, type ClipKey, type FrameContext } from '@/lib/reel/scenes';
import type { ReelScript } from '@/lib/reel/script';
import { clipSeconds, estimateSeconds, prepareClips, scheduleSounds } from '@/lib/reel/voice';

const FPS = 30;
// Instagram に上げられるのは MP4 なので先に試す。作れないブラウザでは WebM になる
const MIME_TYPES = [
  'video/mp4;codecs=avc1.640028,mp4a.40.2',
  'video/mp4;codecs=avc1.42E028,mp4a.40.2',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm',
];

export interface ReelVideo {
  blob: Blob;
  isMp4: boolean;
}

const loadImage = (svg: string) =>
  new Promise<[string, HTMLImageElement]>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve([svg, image]);
    image.onerror = () => reject(new Error("Couldn't draw a picture for the video."));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });

/** 一度ざっと描いて、使う絵を全部読み込む（録画中に読み込むと、絵が抜ける） */
async function loadPictures(ctx: CanvasRenderingContext2D, context: FrameContext) {
  const missing = new Set<string>();
  const dryRun = createPainter(ctx, new Map(), missing);
  for (let t = 0; t < context.timeline.total; t += 0.1) drawFrame(dryRun, context, t);
  return new Map(await Promise.all([...missing].map(loadImage)));
}

const OUTFIT_KEY = 'reelOutfit';

/** 前の動画の次の色にする（この端末で覚える） */
export function nextOutfit(): Outfit {
  try {
    const last = OUTFITS.findIndex((outfit) => outfit === window.localStorage.getItem(OUTFIT_KEY));
    const next = OUTFITS[(last + 1) % OUTFITS.length];
    window.localStorage.setItem(OUTFIT_KEY, next);
    return next;
  } catch (error) {
    console.warn('Failed to remember the outfit colour:', error);
    return OUTFITS[Math.floor(Math.random() * OUTFITS.length)];
  }
}

const HIDDEN_MESSAGE = 'The tab was hidden while recording, so the video would be broken. Keep it in front and press the button again.';

/** タブが表に出ているまで待つ */
const untilVisible = () =>
  new Promise<void>((resolve) => {
    const check = () => {
      if (document.hidden) return;
      document.removeEventListener('visibilitychange', check);
      resolve();
    };
    document.addEventListener('visibilitychange', check);
    check();
  });

/**
 * wavs が null なら、声を入れない下書き（BGM と効果音だけ）を作る。
 * 画面に描いたものをそのまま録画するので、動画と同じ時間がかかる。
 * その間はタブを表に出しておく（隠すと描く回数が減って、動きが飛ぶ）
 */
export async function recordReel(
  script: ReelScript,
  wavs: Record<ClipKey, string> | null,
  outfit: Outfit,
  logoFont: string,
  onProgress: (ratio: number) => void
): Promise<ReelVideo> {
  const mimeType = MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
  if (!mimeType) {
    throw new Error("This browser can't record video. Use Chrome.");
  }
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error("This browser can't draw the video.");
  }
  await document.fonts.load(`70px ${logoFont}`);

  const audio = new AudioContext();
  try {
    await audio.resume();
    const clips = wavs ? await prepareClips(audio, wavs) : null;
    const seconds = clips
      ? (Object.fromEntries(Object.entries(clips).map(([key, clip]) => [key, clipSeconds(clip)])) as Record<ClipKey, number>)
      : estimateSeconds(script);
    const timeline = buildTimeline(seconds);
    const context: FrameContext = { script, timeline, logoFont, outfit };
    const painter = createPainter(ctx, await loadPictures(ctx, context), new Set());

    const destination = audio.createMediaStreamDestination();
    Object.values(clips ?? {}).forEach((clip) => audio.createMediaElementSource(clip.element).connect(destination));
    const stream = canvas.captureStream(FPS);
    destination.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);

    drawFrame(painter, context, 0);
    // 声ができるのを待つ間に、ほかのタブに移っていることがある
    await untilVisible();
    let timer = 0;
    let stopIfHidden = () => {};
    await new Promise<void>((resolve, reject) => {
      stopIfHidden = () => {
        if (document.hidden) reject(new Error(HIDDEN_MESSAGE));
      };
      document.addEventListener('visibilitychange', stopIfHidden);
      recorder.onstop = () => resolve();
      recorder.onerror = () => reject(new Error('Recording the video failed. Try again.'));
      recorder.start();
      const begin = audio.currentTime;
      scheduleSounds(audio, destination, begin, timeline);
      const waiting = clips ? [...timeline.voices] : [];
      const playing: { element: HTMLAudioElement; until: number }[] = [];
      timer = window.setInterval(() => {
        const t = audio.currentTime - begin;
        while (clips && waiting.length > 0 && waiting[0].at <= t) {
          const clip = clips[waiting[0].clip];
          clip.element.currentTime = clip.from;
          clip.element.playbackRate = clip.tempo;
          clip.element.play().catch((error: unknown) => {
            // 時計の進みが飛ぶと、短い声は始めた直後に自分で止めることになる。失敗ではない
            if (error instanceof DOMException && error.name === 'AbortError') return;
            console.error('Failed to play a voice clip:', error);
            reject(new Error("Couldn't play the voice. Try again."));
          });
          playing.push({ element: clip.element, until: waiting[0].at + clipSeconds(clip) });
          waiting.shift();
        }
        // 同じ音声をあとでもう一度使うので、終わりで止める
        while (playing.length > 0 && playing[0].until <= t) playing.shift()?.element.pause();
        drawFrame(painter, context, Math.min(t, timeline.total - 0.001));
        onProgress(Math.min(1, t / timeline.total));
        if (t >= timeline.total && recorder.state === 'recording') recorder.stop();
      }, 1000 / FPS);
    }).finally(() => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', stopIfHidden);
    });
    Object.values(clips ?? {}).forEach((clip) => URL.revokeObjectURL(clip.element.src));
    return { blob: new Blob(chunks, { type: mimeType }), isMp4: mimeType.startsWith('video/mp4') };
  } finally {
    await audio.close();
  }
}
