import { PhrasalVerb } from '@/types/phrasalVerb';

// 全角英数やスペースの違い、大文字小文字を気にせず検索できるようにそろえる
function normalize(text: string): string {
  return text.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** 句動詞（"look up"）か、表示中の言語の意味にキーワードを含むものに絞り込む */
export function searchVerbs(verbs: PhrasalVerb[], keyword: string): PhrasalVerb[] {
  const query = normalize(keyword);
  if (!query) return verbs;
  return verbs.filter(
    (v) => normalize(`${v.verb} ${v.particle}`).includes(query) || normalize(v.meaning).includes(query)
  );
}
