// 読み上げの速さ。選んだ速さは端末（localStorage）に覚えておき、すべての読み上げボタンに反映する
export const SPEECH_RATES = { slow: 0.7, normal: 1 } as const;
export type SpeechSpeed = keyof typeof SPEECH_RATES;

const STORAGE_KEY = 'speechSpeed';
const listeners = new Set<() => void>();
// ストレージが使えない環境でも、開いている間は選んだ速さを保つ
let fallback: SpeechSpeed = 'normal';

export function readSpeechSpeed(): SpeechSpeed {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === 'slow' || value === 'normal' ? value : fallback;
  } catch {
    return fallback;
  }
}

export function storeSpeechSpeed(speed: SpeechSpeed): void {
  fallback = speed;
  try {
    window.localStorage.setItem(STORAGE_KEY, speed);
  } catch (error) {
    console.warn('読み上げの速さを保存できませんでした:', error);
  }
  listeners.forEach((listener) => listener());
}

export function subscribeSpeechSpeed(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}
