import type { Nodes, Parent, PhrasingContent, Root, RootContent, Text } from 'mdast';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { DEFAULT_LOCALE, type Locale } from '@/i18n/config';
import { getVerbForms } from '@/lib/highlightPhrasalVerb';
import { toVerbSlug } from '@/lib/verbSlug';

export interface LinkableVerb {
  verb: string;
  particle: string;
}

// 動詞と副詞/前置詞の間に挟まる目的語（pick it up など）。これ以外が挟まる形は拾わない
const OBJECT_PRONOUNS = ['it', 'them', 'me', 'us', 'him', 'her'];

// 中にリンクを作らない場所。見出しはリンクにせず、本文の最初の1回を残す
const SKIPPED_TYPES = new Set(['link', 'linkReference', 'heading']);

interface VerbPattern {
  href: string;
  pattern: RegExp;
}

interface Match {
  start: number;
  end: number;
  href: string;
}

function toPattern({ verb, particle }: LinkableVerb, locale: Locale): VerbPattern {
  const forms = getVerbForms(verb).join('|');
  const particlePattern = particle.trim().split(/\s+/).join('\\s+');
  const object = `(?:(?:${OBJECT_PRONOUNS.join('|')})\\s+)?`;
  return {
    href: `/${locale}/verbs/${toVerbSlug(verb, particle)}`,
    pattern: new RegExp(`\\b(?:${forms})\\s+${object}${particlePattern}\\b`, 'gi'),
  };
}

/** 重なる候補は、先に始まる方・長い方を採る（put up with を put up より優先する） */
function findMatches(value: string, patterns: VerbPattern[]): Match[] {
  const candidates = patterns
    .flatMap(({ href, pattern }) =>
      Array.from(value.matchAll(pattern), (m) => ({ start: m.index, end: m.index + m[0].length, href }))
    )
    .sort((a, b) => a.start - b.start || b.end - a.end);
  return candidates.reduce<Match[]>(
    (picked, match) => (match.start >= (picked.at(-1)?.end ?? 0) ? [...picked, match] : picked),
    []
  );
}

function linkText(node: Text, patterns: VerbPattern[], linked: Set<string>): PhrasingContent[] {
  const parts: PhrasingContent[] = [];
  let lastIndex = 0;
  for (const { start, end, href } of findMatches(node.value, patterns)) {
    // 同じ句動詞は記事の中で最初の1回だけリンクにする
    if (linked.has(href)) continue;
    linked.add(href);
    if (start > lastIndex) {
      parts.push({ type: 'text', value: node.value.slice(lastIndex, start) });
    }
    parts.push({ type: 'link', url: href, children: [{ type: 'text', value: node.value.slice(start, end) }] });
    lastIndex = end;
  }
  if (lastIndex < node.value.length) {
    parts.push({ type: 'text', value: node.value.slice(lastIndex) });
  }
  return parts;
}

function linkNode(node: Nodes, patterns: VerbPattern[], linked: Set<string>): void {
  if (!('children' in node) || SKIPPED_TYPES.has(node.type)) return;
  const parent: Parent = node;
  parent.children = parent.children.flatMap((child): RootContent[] => {
    if (child.type === 'text') {
      return linkText(child, patterns, linked);
    }
    linkNode(child, patterns, linked);
    return [child];
  });
}

/**
 * Markdown の本文に出てくる登録済みの句動詞を、詳細ページへのリンクにする remark プラグイン。
 * 辞書と活用形の照合だけで行うので、文字どおりの意味で使った箇所（come to the party など）もリンクになる。
 */
export function remarkLinkPhrasalVerbs({ verbs, locale }: { verbs: LinkableVerb[]; locale: Locale }) {
  const patterns = verbs.map((v) => toPattern(v, locale));
  return (tree: Root) => linkNode(tree, patterns, new Set());
}

/** 見出しやリンクの中も含めた、本文の文字の部分（コードは含めない） */
function textValues(node: Nodes): string[] {
  if (node.type === 'text') return [node.value];
  return 'children' in node ? node.children.flatMap(textValues) : [];
}

/** 1つの文に最初に出てくる登録済みの句動詞と、その文の中で実際に書かれている形（took on など） */
export function findPhraseInSentence<T extends LinkableVerb>(sentence: string, verbs: T[]): { verb: T; text: string } | null {
  const entries = verbs.map((verb) => ({ ...toPattern(verb, DEFAULT_LOCALE), verb }));
  const [match] = findMatches(sentence, entries);
  const found = match && entries.find((entry) => entry.href === match.href);
  return found ? { verb: found.verb, text: sentence.slice(match.start, match.end) } : null;
}

/** Markdown の本文に出てくる登録済みの句動詞を、出てくる順に1回ずつ返す関数を作る。照合のしかたはリンク化と同じ */
export function createVerbFinder<T extends LinkableVerb>(verbs: T[]): (markdown: string) => T[] {
  const entries = verbs.map((verb) => ({ ...toPattern(verb, DEFAULT_LOCALE), verb }));
  const byHref = new Map(entries.map((entry) => [entry.href, entry.verb]));
  const parser = unified().use(remarkParse).use(remarkGfm);
  return (markdown) => {
    const hrefs = textValues(parser.parse(markdown)).flatMap((value) =>
      findMatches(value, entries).map((match) => match.href)
    );
    return [...new Set(hrefs)].flatMap((href) => byHref.get(href) ?? []);
  };
}
