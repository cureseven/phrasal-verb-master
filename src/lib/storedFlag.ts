/** 端末（localStorage）に覚えておく、はい・いいえの設定。useSyncExternalStore で読む */
export function createStoredFlag(storageKey: string, label: string) {
  const listeners = new Set<() => void>();
  // ストレージが使えない環境でも、開いている間は選んだ状態を保つ
  let fallback = false;

  return {
    read(): boolean {
      try {
        const value = window.localStorage.getItem(storageKey);
        return value === null ? fallback : value === 'true';
      } catch {
        return fallback;
      }
    },
    store(next: boolean): void {
      fallback = next;
      try {
        window.localStorage.setItem(storageKey, String(next));
      } catch (error) {
        console.warn(`${label}の設定を保存できませんでした:`, error);
      }
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      window.addEventListener('storage', listener);
      return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', listener);
      };
    },
  };
}
