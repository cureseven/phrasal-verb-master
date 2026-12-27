// 句動詞の詳細ページのURL（/ja/verbs/get-away-with）に使う文字列。
// 動詞は1語・小文字、副詞/前置詞は小文字で空白区切りのため、最初の "-" までを動詞として一意に戻せる。
const SLUG_PATTERN = /^[a-z]+(?:-[a-z]+)+$/;

export function toVerbSlug(verb: string, particle: string): string {
  return `${verb}-${particle.trim().split(/\s+/).join('-')}`;
}

/** 動詞だけのURL（/ja/verbs/get）は、句動詞ではなく動詞のページ */
export const isVerbName = (slug: string) => /^[a-z]+$/.test(slug);

export function parseVerbSlug(slug: string): { verb: string; particle: string } | null {
  if (!SLUG_PATTERN.test(slug)) {
    return null;
  }
  const [verb, ...particle] = slug.split('-');
  return { verb, particle: particle.join(' ') };
}
