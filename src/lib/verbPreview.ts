import type { Facet } from '@/lib/verbFacets';
import type { PhrasalVerb } from '@/types/phrasalVerb';

/** 未ログインに見せる件数。広い画面の1行ぶん */
export const PREVIEW_SIZE = 2;

/** 未ログイン向けの一覧。見せる分の中身だけを持ち、残りは件数だけ */
export interface VerbPreview {
  verbs: PhrasalVerb[];
  total: number;
  facets: Facet[];
}
