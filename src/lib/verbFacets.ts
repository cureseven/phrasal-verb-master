import type { PhrasalVerb } from '@/types/phrasalVerb';

export type FacetAxis = 'particle' | 'verb';

export interface Facet {
  word: string;
  count: number;
}

/**
 * 絞り込みボタン用の一覧。並び順は全件での件数が多い順（絞り込んでもボタンが動かないように）、
 * 件数は今の他の条件（検索・お気に入りなど）で絞った後のもの。
 */
export function buildFacets(all: PhrasalVerb[], matched: PhrasalVerb[], axis: FacetAxis): Facet[] {
  const countBy = (verbs: PhrasalVerb[]) =>
    verbs.reduce((counts, v) => counts.set(v[axis], (counts.get(v[axis]) ?? 0) + 1), new Map<string, number>());
  const matchedCounts = countBy(matched);

  return Array.from(countBy(all))
    .sort(([a, countA], [b, countB]) => countB - countA || a.localeCompare(b))
    .map(([word]) => ({ word, count: matchedCounts.get(word) ?? 0 }));
}
