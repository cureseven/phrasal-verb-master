import { findPhraseInSentence } from '@/lib/linkPhrasalVerbs';
import {
  dropKanaRuby,
  extractExamples,
  hasBareKanji,
  SETTINGS,
  STORY_MOODS,
  stripRuby,
  type ReelExample,
  type ReelScript,
} from '@/lib/reel/script';
import { geminiText } from '@/server/gemini';
import { HttpError } from '@/server/http';
import { VerbsService } from '@/server/services/verbsService';
import { SNS_RULES } from '@/server/snsText';

const verbsService = new VerbsService();

interface FoundExample extends ReelExample {
  blank: string;
  verb: string;
  particle: string;
}

/** 記事の例文のうち、登録済みの句動詞が入っているもの */
export async function findExamples(body: string): Promise<FoundExample[]> {
  const verbs = await verbsService.listForSitemap();
  return extractExamples(body)
    .flatMap(({ sentenceEn, sentenceJa }) => {
      const found = findPhraseInSentence(sentenceEn, verbs);
      if (!found) return [];
      const { verb, particle } = found.verb;
      // look forward to のように、後ろの to まで含めて覚える形は、まとめて穴埋めにする
      const to = particle === 'forward' && new RegExp(`${found.text} to\\b`, 'i').test(sentenceEn) ? ' to' : '';
      return [{ sentenceEn, sentenceJa, verb, particle, blank: found.text + to, phrase: `${verb} ${particle}${to}` }];
    })
    .map((example, index) => ({ ...example, index }));
}

const SAMPLE = {
  story: [
    { lines: ['{調子|ちょうし}の{良|よ}かった{先週|せんしゅう}、', '{仕事|しごと}をどんどん{引|ひ}き{受|う}けました。'], mood: 'joy' },
    { lines: ['{今日|きょう}は、なんだか', '{気力|きりょく}がありません。'], mood: 'sad' },
  ],
  meaningNote: ['{仕事|しごと}や{役割|やくわり}を', '「{引|ひ}き{受|う}ける」'],
  verbCore: '{受|う}け{取|と}る、{手|て}に{取|と}る',
  particleCore: '{接触|せっしょく}、{密着|みっちゃく}',
  bridge: ['{自分|じぶん}の{側|がわ}にピタッとくっつくから', '「{引|ひ}き{受|う}ける」'],
  bridgeSpeech: '自分の側にピタッとくっつく感じを組み合わせて、「引き受ける」になります。',
};

const INSTRUCTION = `あなたは英語の句動詞を覚えるサイト「Phrasal Verb Master」の Instagram 担当者です。
記事の例文1つを使った、縦型の短い動画の台本とキャプションを作ります。主人公はアジア人の女の子です。

動画の流れ: 例文の和訳を出して「これ、英語で言えるかな？」→ その文を言いたくなる場面の小さな話 → 考える時間 → 答え → 句動詞の解説。

# ふりがな
caption と bridgeSpeech 以外の日本語は、漢字すべてに {漢字|よみ} の形でふりがなを付ける。送りがなは外に出す（例: {引|ひ}き{受|う}ける、{先週|せんしゅう}）。

# 項目
- ja: 渡された和訳そのまま（一字も変えない）にふりがなを付けたもの
- setting: 話の場所。${SETTINGS.join(' / ')} から選ぶ
- pile: 仕事や書類などが積み上がっていく話なら true
- timeLabel: 話の時期を表す短い言葉（例: {先週|せんしゅう}）。無ければ空文字
- story: ちょうど2つ。記事の内容に沿った、例文を言う直前までの小さな話。2つ目を言ったあと、女の子が例文の気持ちになる流れ。
  lines は画面に出す2行（1行は18文字以内）。mood は ${STORY_MOODS.join(' / ')} から選ぶ。
  実際にありそうな場面を、ふつうの言葉で話す。「手に取る」「くっつける」のような解説の言い回しは使わない
- item: 句動詞の動作の相手になるものを、短い名詞で（例: {仕事|しごと}）。8文字以内
- meaning: この例文での句動詞の意味（例: {引|ひ}き{受|う}ける）。登録してある意味から合うものを選び、8文字以内
- meaningNote: 意味の説明を2行で（例: {仕事|しごと}や{役割|やくわり}を / 「{引|ひ}き{受|う}ける」）
- verbCore: 動詞そのもののイメージ（例: {受|う}け{取|と}る、{手|て}に{取|と}る）。登録してある意味をもとに14文字以内
- particleCore: 副詞・前置詞のイメージ（例: {接触|せっしょく}、{密着|みっちゃく}）。登録してある意味をもとに14文字以内
- bridge: 2つのイメージがどうつながって句動詞の意味になるかを、画面に出す2行で（1行は20文字以内）
- bridgeSpeech: bridge を読み上げる文。「〜を組み合わせて、「〜」になります。」の形。読み上げ専用なので、ふりがなは付けない
- caption: 投稿の説明文。2〜4文と絵文字1〜3個、最後にハッシュタグを5〜8個。ふりがなは付けない
${SNS_RULES}

# 手本
例文 I took on too much last week.（先週は引き受けすぎた。）で、良いとされた台本の一部です。この書き方と長さに合わせます。
${JSON.stringify(SAMPLE)}`;

const STRING = { type: 'STRING' };
const LINES = { type: 'ARRAY', items: STRING };
const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    ja: STRING,
    setting: { type: 'STRING', enum: SETTINGS },
    pile: { type: 'BOOLEAN' },
    timeLabel: STRING,
    story: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { lines: LINES, mood: { type: 'STRING', enum: STORY_MOODS } },
        required: ['lines', 'mood'],
      },
    },
    item: STRING,
    meaning: STRING,
    meaningNote: LINES,
    verbCore: STRING,
    particleCore: STRING,
    bridge: LINES,
    bridgeSpeech: STRING,
    caption: STRING,
  },
  required: ['ja', 'setting', 'pile', 'timeLabel', 'story', 'item', 'meaning', 'meaningNote', 'verbCore', 'particleCore', 'bridge', 'bridgeSpeech', 'caption'],
};

type Written = Omit<ReelScript, 'sentenceEn' | 'sentenceJa' | 'blank' | 'verb' | 'particle' | 'phrase'>;

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const isLines = (value: unknown): value is string[] => Array.isArray(value) && value.length > 0 && value.length <= 3 && value.every(isText);
const isOneOf = <T extends string>(list: readonly T[], value: unknown): value is T => list.some((item) => item === value);

/** AI の返事を調べる。使えないときは、直してほしいことを文章で返す */
function check(json: string, sentenceJa: string): { script: Written } | { problem: string } {
  let value: Partial<Record<keyof Written, unknown>>;
  try {
    value = JSON.parse(json, (_, found: unknown) => (typeof found === 'string' ? dropKanaRuby(found) : found)) as Partial<
      Record<keyof Written, unknown>
    >;
  } catch (error) {
    console.error('The reel script was not JSON:', error);
    return { problem: 'JSON の形になっていません。' };
  }
  const { ja, setting, pile, timeLabel, story, item, meaning, meaningNote, verbCore, particleCore, bridge, bridgeSpeech, caption } = value;
  const beats = Array.isArray(story) ? (story as { lines?: unknown; mood?: unknown }[]) : [];
  if (
    !isText(ja) || !isOneOf(SETTINGS, setting) || typeof pile !== 'boolean' || typeof timeLabel !== 'string' ||
    beats.length !== 2 || !beats.every((beat) => isLines(beat.lines) && isOneOf(STORY_MOODS, beat.mood)) ||
    !isText(item) || !isText(meaning) || !isLines(meaningNote) || !isText(verbCore) || !isText(particleCore) ||
    !isLines(bridge) || !isText(bridgeSpeech) || !isText(caption)
  ) {
    return { problem: '項目が足りないか、形が違います。story はちょうど2つです。' };
  }
  const script: Written = {
    // 和訳は記事のとおりに出す。書き写しがずれていたら元の文を使い、ふりがなは後で付け直す
    ja: stripRuby(ja) === sentenceJa ? ja : sentenceJa,
    setting,
    pile,
    timeLabel,
    story: beats.map((beat) => ({ lines: beat.lines as string[], mood: beat.mood as Written['story'][number]['mood'] })),
    item,
    meaning,
    meaningNote,
    verbCore,
    particleCore,
    bridge,
    bridgeSpeech,
    caption,
  };
  return { script };
}

const RUBY_INSTRUCTION = `渡された JSON の配列の日本語に、ふりがなを付けて、同じ順番の配列で返します。
漢字すべてに {漢字|よみ} の形で付け、送りがなは外に出します（例: {引|ひ}き{受|う}ける）。ひらがなやカタカナには付けません。文そのものは一字も変えません。`;

/** 画面に出す文 */
const shownTexts = (script: Written) => [
  script.ja,
  script.timeLabel,
  script.item,
  script.meaning,
  script.verbCore,
  script.particleCore,
  ...script.meaningNote,
  ...script.bridge,
  ...script.story.flatMap((beat) => beat.lines),
];

/** 台本を作るときに付け忘れた漢字があれば、その文だけふりがなを付け直してもらう */
async function completeRuby(script: Written): Promise<Written> {
  const bare = [...new Set(shownTexts(script).filter(hasBareKanji))];
  if (bare.length === 0) return script;

  const fixed = new Map<string, string>();
  for (let attempt = 0; attempt < 2 && fixed.size < bare.length; attempt++) {
    const missing = bare.filter((text) => !fixed.has(text));
    const reply: unknown = JSON.parse(
      await geminiText(RUBY_INSTRUCTION, JSON.stringify(missing.map(stripRuby)), { type: 'ARRAY', items: STRING })
    );
    missing.forEach((text, i) => {
      const found: unknown = Array.isArray(reply) ? reply[i] : undefined;
      if (typeof found !== 'string') return;
      const marked = dropKanaRuby(found);
      if (stripRuby(marked) === stripRuby(text) && !hasBareKanji(marked)) fixed.set(text, marked);
    });
  }
  if (fixed.size < bare.length) {
    console.error('Furigana is still missing:', bare.filter((text) => !fixed.has(text)));
    throw new HttpError("The AI couldn't add all the furigana. Try again.", 500);
  }
  const swap = (text: string) => fixed.get(text) ?? text;
  return {
    ...script,
    ja: swap(script.ja),
    timeLabel: swap(script.timeLabel),
    item: swap(script.item),
    meaning: swap(script.meaning),
    verbCore: swap(script.verbCore),
    particleCore: swap(script.particleCore),
    meaningNote: script.meaningNote.map(swap),
    bridge: script.bridge.map(swap),
    story: script.story.map((beat) => ({ ...beat, lines: beat.lines.map(swap) })),
  };
}

/** 例文1つ分の台本を作る。決まりを外した返事は、理由を伝えて一度だけ直してもらう */
export async function generateReelScript(
  post: { title: string; body: string },
  index: number,
  translation = ''
): Promise<ReelScript> {
  const found = (await findExamples(post.body))[index];
  if (!found) {
    throw new HttpError("That example sentence isn't in the saved article.", 400);
  }
  // 記事で和訳が引用になっていない文は、画面で入力した訳を使う
  const example = { ...found, sentenceJa: found.sentenceJa || translation.trim() };
  if (!example.sentenceJa) {
    throw new HttpError('Enter the Japanese translation of the sentence.', 400);
  }
  const { sentenceEn, sentenceJa, blank, verb, particle, phrase } = example;
  const [[registered], words] = await Promise.all([
    verbsService.getByPhrases([{ verb, particle }], 'ja'),
    verbsService.getWordMeanings(verb, particle),
  ]);
  const prompt = [
    `【例文】${sentenceEn}`,
    `【和訳】${sentenceJa}`,
    `【句動詞】${phrase}（登録してある意味: ${registered?.meaningJa ?? '未登録'}）`,
    `【動詞 ${verb} の意味】${words.verb ?? '未登録'}`,
    `【${particle} の意味】${words.particle ?? '未登録'}`,
    `【記事のタイトル】${post.title}`,
    `【記事の本文】\n${post.body.replace(/!\[[^\]]*\]\([^)]*\)/g, '').trim()}`,
  ].join('\n');

  let problem = '';
  for (let attempt = 0; attempt < 2; attempt++) {
    const request = problem ? `${prompt}\n\n【前の返事の直してほしい点】${problem}` : prompt;
    const result = check(await geminiText(INSTRUCTION, request, RESPONSE_SCHEMA), sentenceJa);
    if ('script' in result) return { ...(await completeRuby(result.script)), sentenceEn, sentenceJa, blank, verb, particle, phrase };
    problem = result.problem;
    console.error('Rejected a reel script:', problem);
  }
  throw new HttpError("The AI's script didn't follow the format. Try again.", 500);
}
