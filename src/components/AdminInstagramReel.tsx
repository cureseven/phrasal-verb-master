'use client';

import { useEffect, useRef, useState } from 'react';
import { Modak } from 'next/font/google';
import { apiFetch, ApiError } from '@/lib/api';
import { recordReel } from '@/lib/reel/record';
import type { ClipKey } from '@/lib/reel/scenes';
import type { ReelExample, ReelScript } from '@/lib/reel/script';
import { voiceLines, type Line } from '@/lib/reel/voice';

// 動画の最後に出すロゴは、サイトと同じ書体
const logoFont = Modak({ weight: '400', subsets: ['latin'] });

// 無料枠の読み上げは1分に数回までなので、長めに待って試し直す
const VOICE_WAIT_MS = 30_000;
const VOICE_TRIES = 5;

/** 途中で失敗しても、作れた台本と声は次に使う（AI の回数には上限がある） */
interface Draft {
  script: ReelScript;
  voices: Partial<Record<ClipKey, string>>;
}

interface Reel {
  url: string;
  isMp4: boolean;
  example: number;
}

const messageOf = (err: unknown, fallback: string) => (err instanceof ApiError || err instanceof Error ? err.message : fallback);

/** 読み上げは混み合うと失敗するので、時間をおいて試し直す */
async function fetchVoice(postId: string, line: Line, tries = 1): Promise<string> {
  try {
    const { audio } = await apiFetch<{ audio: string }>(`/api/admin/blog/${postId}/reel/voice`, {
      method: 'POST',
      body: JSON.stringify({ text: line.text, style: line.style }),
    });
    return audio;
  } catch (err) {
    // 1日の上限は、待っても通らない
    if (tries >= VOICE_TRIES || (err instanceof ApiError && err.status === 429)) throw err;
    console.warn(`Retrying a voice clip (${line.clip}):`, err);
    await new Promise((resolve) => setTimeout(resolve, VOICE_WAIT_MS));
    return fetchVoice(postId, line, tries + 1);
  }
}

/** 公開した記事の例文ごとに、Instagram 用の動画とキャプションを作る。投稿は自分でする */
export function AdminInstagramReel({ postId, slug, open }: { postId: string; slug: string; open: boolean }) {
  const [examples, setExamples] = useState<ReelExample[] | null>(null);
  const [reel, setReel] = useState<Reel | null>(null);
  const [caption, setCaption] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const drafts = useRef(new Map<string, Draft>());

  // 開くたびに読み直す（記事を直して保存したあとも合うように）
  useEffect(() => {
    if (!open) return;
    apiFetch<ReelExample[]>(`/api/admin/blog/${postId}/reel`)
      .then((found) => {
        setExamples(found);
        setError(null);
      })
      .catch((err: unknown) => {
        console.error('Failed to read the example sentences:', err);
        setError(messageOf(err, "Couldn't read the article. Try again."));
      });
  }, [open, postId]);

  // 作り直しや画面の移動で要らなくなった動画を、メモリから消す
  useEffect(() => {
    if (!reel) return;
    return () => URL.revokeObjectURL(reel.url);
  }, [reel]);

  const make = async (example: number) => {
    setError(null);
    setReel(null);
    setStatus('Writing the script…');
    // 記事を直して例文が変わったら、作り直す
    const key = `${example} ${examples?.[example]?.sentenceEn} ${examples?.[example]?.sentenceJa}`;
    try {
      const draft = drafts.current.get(key) ?? {
        script: await apiFetch<ReelScript>(`/api/admin/blog/${postId}/reel`, {
          method: 'POST',
          body: JSON.stringify({ example }),
        }),
        voices: {},
      };
      drafts.current.set(key, draft);
      const { script, voices } = draft;
      setCaption(script.caption);
      setCopied(false);
      const lines = voiceLines(script);
      for (const [i, line] of lines.entries()) {
        setStatus(`Making the voice… ${i + 1}/${lines.length} (this can take a few minutes)`);
        voices[line.clip] ??= await fetchVoice(postId, line);
      }
      const video = await recordReel(script, voices as Record<ClipKey, string>, logoFont.style.fontFamily, (ratio) =>
        setStatus(`Recording… ${Math.round(ratio * 100)}% (keep this tab in front)`)
      );
      setReel({ url: URL.createObjectURL(video.blob), isMp4: video.isMp4, example });
      // できあがったら、次に押したときは新しく作る
      drafts.current.delete(key);
    } catch (err) {
      console.error('Failed to make the video:', err);
      setError(messageOf(err, "Couldn't make the video. Try again."));
    }
    setStatus(null);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(caption);
      setCopied(true);
    } catch (err) {
      console.error('Failed to copy the caption:', err);
      setError("Couldn't copy. Select the text and copy it yourself.");
    }
  };

  return (
    <section className="flex max-h-[70vh] flex-col gap-3 overflow-y-auto rounded-xl border border-gray-200 bg-white p-4 text-left shadow-lg">
      <h2 className="font-semibold text-gray-900">Instagram video</h2>

      {examples?.length === 0 && (
        <p className="text-sm text-gray-500">
          No example sentence found. Quote an English sentence with a phrasal verb, then its Japanese on the next line.
        </p>
      )}
      <ul className="flex flex-col gap-2">
        {examples?.map((example) => (
          <li key={example.index} className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 px-3 py-2">
            <span className="text-sm text-gray-700">{example.sentenceEn}</span>
            <button
              type="button"
              onClick={() => make(example.index)}
              disabled={status !== null}
              className="shrink-0 text-sm text-indigo-600 hover:underline disabled:opacity-50"
            >
              Make video
            </button>
          </li>
        ))}
      </ul>

      {status && <p className="text-sm text-gray-500">{status}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {reel && (
        <>
          <video src={reel.url} controls playsInline className="mx-auto w-64 rounded-lg border border-gray-200" />
          {!reel.isMp4 && (
            <p className="text-sm text-red-600">
              This browser made a WebM file, which Instagram doesn&apos;t accept. Use Chrome to get an MP4.
            </p>
          )}
          <a
            href={reel.url}
            download={`${slug}-${reel.example + 1}.${reel.isMp4 ? 'mp4' : 'webm'}`}
            className="rounded-xl bg-gray-900 py-3 text-center font-semibold text-white hover:bg-gray-800"
          >
            Download video
          </a>
          <textarea
            value={caption}
            onChange={(e) => {
              setCaption(e.target.value);
              setCopied(false);
            }}
            aria-label="Instagram caption"
            className="min-h-40 rounded-lg border border-gray-300 px-3 py-2 text-sm leading-6"
          />
          <button
            type="button"
            onClick={copy}
            className="rounded-xl border-2 border-gray-900 bg-white py-3 font-semibold text-gray-900 hover:bg-gray-50"
          >
            {copied ? 'Copied' : 'Copy caption'}
          </button>
        </>
      )}
    </section>
  );
}
