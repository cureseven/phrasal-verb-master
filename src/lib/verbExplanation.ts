// 句動詞の解説（phrasal_verb_explanations.content）の形。DBから読んだ値は、ここで形を確かめてから使う。

/** 絵。key は R2 のキー */
export interface ExplanationImage {
  key: string;
  width: number;
  height: number;
}

export interface VerbExplanation {
  /**
   * 似た表現。この句動詞自身も、比べる1行として入れる。
   * 絵は、その表現のページの挿絵を使う。image は、ページ（挿絵）が無い表現にだけ付ける
   */
  similar: { phrase: string; meaning: string; nuance: string; image?: ExplanationImage }[];
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const isImage = (value: unknown): value is ExplanationImage =>
  isRecord(value) && typeof value.key === 'string' && typeof value.width === 'number' && typeof value.height === 'number';

const isSimilar = (row: unknown): row is VerbExplanation['similar'][number] =>
  isRecord(row) &&
  typeof row.phrase === 'string' &&
  typeof row.meaning === 'string' &&
  typeof row.nuance === 'string' &&
  (row.image === undefined || isImage(row.image));

export function parseVerbExplanation(value: unknown): VerbExplanation | null {
  if (!isRecord(value) || !Array.isArray(value.similar) || !value.similar.every(isSimilar)) return null;
  return { similar: value.similar };
}
