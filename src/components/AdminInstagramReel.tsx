'use client';

import { useEffect, useRef, useState } from 'react';
import { Modak } from 'next/font/google';
import { ReelScriptForm } from '@/components/ReelScriptForm';
import { apiFetch, ApiError } from '@/lib/api';
import type { Outfit } from '@/lib/reel/art';
import { nextOutfit, recordReel } from '@/lib/reel/record';
import type { ClipKey } from '@/lib/reel/scenes';
import type { ReelExample, ReelScript } from '@/lib/reel/script';
import { splitSpeech } from '@/lib/reel/split';
import { voiceLines, type Line } from '@/lib/reel/voice';

// 動画の最後に出すロゴは、サイトと同じ書体
const logoFont = Modak({ weight: '400', subsets: ['latin'] });

// 無料枠の読み上げは1分に数回までなので、長めに待って試し直す
const VOICE_WAIT_MS = 30_000;
const VOICE_TRIES = 3;

/** 確認中の原稿。服の色は、下書きと完成版で同じにする */
interface Saved {
  script: ReelScript;
  outfit: Outfit;
}

interface Draft extends Saved {
  example: number;
}

interface Video {
  url: string;
  isMp4: boolean;
  voiced: boolean;
}

const messageOf = (err: unknown, fallback: string) => (err instanceof ApiError || err instanceof Error ? err.message : fallback);

/** 読み上げは混み合うと失敗するので、時間をおいて試し直す */
async function fetchVoice(postId: string, lines: Line[], tries = 1): Promise<string> {
  try {
    const { audio } = await apiFetch<{ audio: string }>(`/api/admin/blog/${postId}/reel/voice`, {
      method: 'POST',
      body: JSON.stringify({ lines: lines.map(({ text, style }) => ({ text, style })) }),
    });
    return audio;
  } catch (err) {
    // 1日の上限は、待っても通らない
    if (tries >= VOICE_TRIES || (err instanceof ApiError && err.status === 429)) throw err;
    console.warn('Retrying the voice:', err);
    await new Promise((resolve) => setTimeout(resolve, VOICE_WAIT_MS));
    return fetchVoice(postId, lines, tries + 1);
  }
}

// 原稿は、直した内容ごとこの端末に残す（作り直すと AI の回数を使う）
const storageKey = (postId: string, sentenceEn: string) => `reelDraft:${postId}:${sentenceEn}`;

function loadSaved(key: string): Saved | null {
  try {
    const found = window.localStorage.getItem(key);
    const saved = found ? (JSON.parse(found) as Saved) : null;
    return saved?.script?.story?.length === 2 ? saved : null;
  } catch (error) {
    console.warn('Failed to read the saved script:', error);
    return null;
  }
}

function save(key: string, saved: Saved) {
  try {
    window.localStorage.setItem(key, JSON.stringify(saved));
  } catch (error) {
    console.warn('Failed to keep the script:', error);
  }
}

/** 入力の途中にできる空の行は、動画に入れない */
const tidy = (script: ReelScript): ReelScript => {
  const filled = (lines: string[]) => lines.filter((line) => line.trim() !== '');
  return {
    ...script,
    story: script.story.map((beat) => ({ ...beat, lines: filled(beat.lines) })),
    meaningNote: filled(script.meaningNote),
    bridge: filled(script.bridge),
  };
};

/**
 * 公開した記事の例文ごとに、Instagram 用の動画とキャプションを作る。投稿は自分でする。
 * 原稿 → 声なしの下書き → 声を入れた完成版 の順に、確認しながら進める（声は1日の回数が少ないので最後）
 */
export function AdminInstagramReel({ postId, slug, open }: { postId: string; slug: string; open: boolean }) {
  const [examples, setExamples] = useState<ReelExample[] | null>(null);
  const [translations, setTranslations] = useState<Record<number, string>>({});
  const [draft, setDraft] = useState<Draft | null>(null);
  const [video, setVideo] = useState<Video | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // 作れた声は、文が変わらないかぎり次に使う
  const voiceCache = useRef(new Map<string, string>());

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
    if (!video) return;
    return () => URL.revokeObjectURL(video.url);
  }, [video]);

  const run = async (task: () => Promise<void>, fallback: string) => {
    setError(null);
    try {
      await task();
    } catch (err) {
      console.error(fallback, err);
      setError(messageOf(err, fallback));
    }
    setStatus(null);
  };

  const keep = (next: Draft) => {
    setDraft(next);
    setCopied(false);
    save(storageKey(postId, next.script.sentenceEn), { script: next.script, outfit: next.outfit });
  };

  const openScript = (example: ReelExample, rewrite: boolean) =>
    run(async () => {
      const saved = rewrite ? null : loadSaved(storageKey(postId, example.sentenceEn));
      setVideo(null);
      if (saved) {
        keep({ ...saved, example: example.index });
        return;
      }
      setDraft(null);
      setStatus('Writing the script…');
      const script = await apiFetch<ReelScript>(`/api/admin/blog/${postId}/reel`, {
        method: 'POST',
        body: JSON.stringify({ example: example.index, translation: translations[example.index] ?? '' }),
      });
      keep({ script, outfit: nextOutfit(), example: example.index });
    }, "Couldn't write the script. Try again.");

  const record = (current: Draft, voiced: boolean) =>
    run(async () => {
      setVideo(null);
      const script = tidy(current.script);
      let wavs: Record<ClipKey, string> | null = null;
      if (voiced) {
        const lines = voiceLines(script);
        const key = JSON.stringify(lines);
        setStatus('Making the voice… (one request, about a minute)');
        const audio = voiceCache.current.get(key) ?? (await fetchVoice(postId, lines));
        // 切り分けられなかった声は残さず、次に押したら作り直す
        wavs = splitSpeech(audio, lines);
        voiceCache.current.set(key, audio);
      }
      const result = await recordReel(script, wavs, current.outfit, logoFont.style.fontFamily, (ratio) =>
        setStatus(`Recording… ${Math.round(ratio * 100)}% (keep this tab in front)`)
      );
      setVideo({ url: URL.createObjectURL(result.blob), isMp4: result.isMp4, voiced });
    }, "Couldn't make the video. Try again.");

  const copy = async (caption: string) => {
    try {
      await navigator.clipboard.writeText(caption);
      setCopied(true);
    } catch (err) {
      console.error('Failed to copy the caption:', err);
      setError("Couldn't copy. Select the text and copy it yourself.");
    }
  };

  const busy = status !== null;

  return (
    <section className="flex max-h-[70vh] flex-col gap-3 overflow-y-auto rounded-xl border border-gray-200 bg-white p-4 text-left shadow-lg">
      <h2 className="font-semibold text-gray-900">Instagram video</h2>

      {examples?.length === 0 && (
        <p className="text-sm text-gray-500">No example sentence found. Quote an English sentence with a phrasal verb.</p>
      )}
      <ul className="flex flex-col gap-2">
        {examples?.map((example) => (
          <li key={example.index} className="flex flex-col gap-2 rounded-lg border border-gray-200 px-3 py-2">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-gray-700">{example.sentenceEn}</span>
              <button
                type="button"
                onClick={() => openScript(example, false)}
                disabled={busy}
                className="shrink-0 text-sm text-indigo-600 hover:underline disabled:opacity-50"
              >
                Script
              </button>
            </div>
            {!example.sentenceJa && (
              <input
                value={translations[example.index] ?? ''}
                onChange={(e) => setTranslations({ ...translations, [example.index]: e.target.value })}
                placeholder="Japanese translation"
                aria-label={`Japanese translation of ${example.sentenceEn}`}
                className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm text-gray-800"
              />
            )}
          </li>
        ))}
      </ul>

      {draft && (
        <>
          <h3 className="text-sm font-semibold text-gray-900">1. Script</h3>
          <ReelScriptForm
            script={draft.script}
            disabled={busy}
            onChange={(script) => {
              setVideo(null);
              keep({ ...draft, script });
            }}
          />
          <button
            type="button"
            disabled={busy || !examples?.[draft.example]}
            onClick={() => examples?.[draft.example] && openScript(examples[draft.example], true)}
            className="self-start text-sm text-gray-500 hover:underline disabled:opacity-50"
          >
            Write it again with AI
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => record(draft, false)}
            className="rounded-xl border-2 border-gray-900 bg-white py-3 font-semibold text-gray-900 hover:bg-gray-50 disabled:opacity-50"
          >
            2. Make a silent draft
          </button>
        </>
      )}

      {status && <p className="text-sm text-gray-500">{status}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {draft && video && (
        <>
          <video src={video.url} controls playsInline className="mx-auto w-64 rounded-lg border border-gray-200" />
          {!video.voiced && (
            <button
              type="button"
              disabled={busy}
              onClick={() => record(draft, true)}
              className="rounded-xl bg-gray-900 py-3 font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
            >
              3. Looks good: add the voice
            </button>
          )}
          {!video.isMp4 && (
            <p className="text-sm text-red-600">
              This browser made a WebM file, which Instagram doesn&apos;t accept. Use Chrome to get an MP4.
            </p>
          )}
          <a
            href={video.url}
            download={`${slug}-${draft.example + 1}${video.voiced ? '' : '-draft'}.${video.isMp4 ? 'mp4' : 'webm'}`}
            className="rounded-xl border border-gray-300 py-2 text-center text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            {video.voiced ? 'Download video' : 'Download draft'}
          </a>
          {video.voiced && (
            <button
              type="button"
              onClick={() => copy(draft.script.caption)}
              className="rounded-xl border-2 border-gray-900 bg-white py-3 font-semibold text-gray-900 hover:bg-gray-50"
            >
              {copied ? 'Copied' : 'Copy caption'}
            </button>
          )}
        </>
      )}
    </section>
  );
}
