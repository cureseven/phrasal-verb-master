'use client';

import { useEffect, useState, type MouseEvent } from 'react';
import { useI18n } from '@/i18n/I18nContext';
import { apiFetch } from '@/lib/api';
import { readSpeechSpeed, SPEECH_RATES } from '@/lib/speechSpeed';

/** 再生回数を数える。数えられなくても読み上げには影響させない */
function recordSpeech(text: string): void {
  // 押した直後にページを移っても届くように keepalive を付ける
  apiFetch<void>('/api/speech', { method: 'POST', body: JSON.stringify({ text }), keepalive: true }).catch((error: unknown) => {
    console.warn('再生回数を記録できませんでした:', error);
  });
}

// 英語をブラウザの読み上げ機能（Web Speech API）で再生する。eijournal の SpeakButton と同じ仕組み。
export function SpeakButton({ text, size = 16 }: { text: string; size?: number }) {
  const { t } = useI18n();
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
    };
  }, []);

  const toggle = (event: MouseEvent) => {
    // 「タップで訳を表示」する枠の中に置いても、枠の開閉が起きないようにする
    event.stopPropagation();

    if (!('speechSynthesis' in window)) {
      return;
    }

    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    // 別のボタンで再生中なら止めてから読む（止められた側は onend/onerror で表示が戻る）
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = SPEECH_RATES[readSpeechSpeed()];
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
    recordSpeech(text);
  };

  const label = speaking ? t.common.stopSpeaking : t.common.speak;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="shrink-0 rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
    >
      {speaking ? (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="10" height="10" rx="1.5" fill="currentColor" />
        </svg>
      ) : (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M2 6h2.3L8 3v10L4.3 10H2V6Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M11 5.3a4 4 0 0 1 0 5.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      )}
    </button>
  );
}
