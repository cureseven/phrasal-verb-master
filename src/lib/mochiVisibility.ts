// 跳ねる鏡餅を片付けた（put away）かどうか。端末（localStorage）に覚えておく
const STORAGE_KEY = 'mochiHidden';
const listeners = new Set<() => void>();
// ストレージが使えない環境でも、開いている間は選んだ状態を保つ
let fallback = false;

export function readMochiHidden(): boolean {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === null ? fallback : value === 'true';
  } catch {
    return fallback;
  }
}

export function storeMochiHidden(hidden: boolean): void {
  fallback = hidden;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(hidden));
  } catch (error) {
    console.warn('鏡餅の表示の設定を保存できませんでした:', error);
  }
  listeners.forEach((listener) => listener());
}

export function subscribeMochiHidden(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}
