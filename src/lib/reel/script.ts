/** Instagram のリール動画の台本。サーバーで作り、画面で動画にする */

export const SETTINGS = ['office', 'home', 'cafe', 'outside', 'night', 'meetup'] as const;
export type Setting = (typeof SETTINGS)[number];

export const STORY_MOODS = ['happy', 'joy', 'calm', 'think', 'worry', 'sad', 'wow'] as const;
export type StoryMood = (typeof STORY_MOODS)[number];

export interface StoryBeat {
  /** 画面に出す2行。漢字は {漢字|かんじ} の形でふりがなを持つ */
  lines: string[];
  mood: StoryMood;
}

/** 記事の中の例文（引用の英文と和訳の組） */
export interface ReelExample {
  index: number;
  sentenceEn: string;
  sentenceJa: string;
  /** 例文に出てくる句動詞（登録してある形） */
  phrase: string;
}

export interface ReelScript {
  sentenceEn: string;
  /** 例文の中で、穴埋めにする部分（例: took on） */
  blank: string;
  sentenceJa: string;
  verb: string;
  particle: string;
  /** 句動詞の形（例: look forward to） */
  phrase: string;
  /** ここから下の日本語は、ふりがな付き */
  ja: string;
  setting: Setting;
  /** 書類などが積み上がっていく話なら true */
  pile: boolean;
  /** その話のときを表す短い言葉（例: 先週）。無ければ空 */
  timeLabel: string;
  story: StoryBeat[];
  /** 動作の相手になるもの（例: 仕事） */
  item: string;
  meaning: string;
  meaningNote: string[];
  verbCore: string;
  particleCore: string;
  bridge: string[];
  bridgeSpeech: string;
  caption: string;
}

const RUBY = /\{([^|{}]+)\|([^{}]+)\}/g;

/** ふりがなの印を外して、漢字の文にする（読み上げや照合に使う） */
export const stripRuby = (text: string) => text.replace(RUBY, '$1');

export interface RubyPart {
  base: string;
  reading: string | null;
}

export function parseRuby(text: string): RubyPart[] {
  const parts: RubyPart[] = [];
  let last = 0;
  for (const match of text.matchAll(RUBY)) {
    if (match.index > last) parts.push({ base: text.slice(last, match.index), reading: null });
    parts.push({ base: match[1], reading: match[2] });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ base: text.slice(last), reading: null });
  return parts;
}

/** 漢字ではない所に付けたふりがなは外す */
export const dropKanaRuby = (text: string) =>
  text.replace(RUBY, (found, base: string) => (/\p{Script=Han}/u.test(base) ? found : base));

/** ふりがなの付いていない漢字が残っていないか */
export const hasBareKanji = (text: string) => /\p{Script=Han}/u.test(text.replace(RUBY, ''));

const JAPANESE = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u;

/** 記事の引用（>）から、英文とその次の行の和訳の組を取り出す */
export function extractExamples(markdown: string): { sentenceEn: string; sentenceJa: string }[] {
  const quoted = markdown
    .split('\n')
    .map((line) => (line.trimStart().startsWith('>') ? line.trimStart().replace(/^>+\s*/, '').trim() : null));
  const lines = quoted.filter((line) => line !== '');
  return lines.flatMap((line, i) => {
    const next = lines[i + 1];
    return line && next && !JAPANESE.test(line) && /[A-Za-z]/.test(line) && JAPANESE.test(next)
      ? [{ sentenceEn: line.replace(/[*_`]/g, ''), sentenceJa: next.replace(/[*_`]/g, '') }]
      : [];
  });
}
