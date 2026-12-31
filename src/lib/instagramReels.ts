/** 句動詞の詳細ページに埋め込む Instagram の投稿（キーはページの slug、値は投稿のコード） */
const REELS: Record<string, string> = {
  'look-forward': 'DhmU8nHJJkq',
};

export const reelCodeFor = (slug: string): string | null => REELS[slug] ?? null;
