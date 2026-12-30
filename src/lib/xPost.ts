/** X に出すときに必ず付けるタグ */
export const X_BRAND_TAG = '#phrasalverbmaster';

/** X の投稿の文字数の上限（無料のアカウント） */
export const X_MAX_LENGTH = 280;
/** X はURLを長さに関わらず23文字と数える */
const X_URL_LENGTH = 23;

// 1文字と数える範囲。それ以外（日本語・絵文字など）は2文字（twitter-text の設定と同じ）
const SINGLE_WEIGHT_RANGES: readonly (readonly [number, number])[] = [
  [0, 4351],
  [8192, 8205],
  [8208, 8223],
  [8242, 8247],
];

const weightOf = (char: string): number => {
  const code = char.codePointAt(0) ?? 0;
  return SINGLE_WEIGHT_RANGES.some(([from, to]) => code >= from && code <= to) ? 1 : 2;
};

/** 本文の下にURLを付けて投稿したときの、X の数え方での長さ。組み合わせ絵文字は多めに数える */
export function xPostLength(text: string): number {
  const textLength = Array.from(text).reduce((sum, char) => sum + weightOf(char), 0);
  return textLength + 1 + X_URL_LENGTH;
}

/** 本文とURLを入れた状態で、X の投稿画面を開くURL（投稿は本人が押す） */
export function xIntentUrl(text: string, url: string): string {
  return `https://x.com/intent/post?${new URLSearchParams({ text: `${text.trim()}\n${url}` })}`;
}
