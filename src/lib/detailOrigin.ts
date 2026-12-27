// 詳細ページの「戻る」の行き先。どこから詳細へ来たかを、そのタブの中だけで覚える
export type DetailOrigin = 'top' | 'list' | 'unseenQuiz';

const STORAGE_KEY = 'detailOrigin';

export function readDetailOrigin(): DetailOrigin {
  try {
    const stored = window.sessionStorage.getItem(STORAGE_KEY);
    return stored === 'top' || stored === 'unseenQuiz' ? stored : 'list';
  } catch {
    return 'list';
  }
}

export function storeDetailOrigin(origin: DetailOrigin): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, origin);
  } catch (error) {
    console.warn('戻り先を保存できませんでした:', error);
  }
}
