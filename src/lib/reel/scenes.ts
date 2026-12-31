/** 動画の場面。時刻を渡すと、その1コマを描く */
import * as art from '@/lib/reel/art';
import { ease, hug, itemBox, particleStage, verbKind, verbMotion } from '@/lib/reel/motions';
import { AMBER, HEIGHT, INK, ORANGE, ROSE, WIDTH, type Background, type Painter } from '@/lib/reel/paint';
import type { ReelScript, StoryMood } from '@/lib/reel/script';

export type SceneName = 'hook' | 'story1' | 'story2' | 'quote' | 'count' | 'reveal' | 'exp1' | 'exp2' | 'exp3' | 'bye';
export type ClipKey = 'hook' | 'story1' | 'story2' | 'ja' | 'en' | 'en2' | 'exp1' | 'exp2' | 'exp3' | 'bye';

export interface Scene {
  name: SceneName;
  start: number;
  length: number;
}

export interface Voice {
  clip: ClipKey;
  at: number;
}

export interface Timeline {
  scenes: Scene[];
  voices: Voice[];
  total: number;
}

const COUNT_SECONDS = 3.3;
/** 解説の最後は、声が短くても動きと式を見せきる */
const MIN_SECONDS: Partial<Record<SceneName, number>> = { exp3: 4.5 };
/** 場面: 読み上げ（前の間を空ける秒つき）と、そのあとの余白 */
const PLAN: [SceneName, [ClipKey, number][], number][] = [
  ['hook', [['hook', 0]], 0.3],
  ['story1', [['story1', 0]], 0.3],
  ['story2', [['story2', 0]], 0.3],
  ['quote', [['ja', 0]], 0.2],
  ['count', [], COUNT_SECONDS],
  ['reveal', [['en', 0.1], ['ja', 0.45], ['en2', 0.45]], 0.6],
  ['exp1', [['exp1', 0]], 0.2],
  ['exp2', [['exp2', 0]], 0.3],
  ['exp3', [['exp3', 0]], 0.9],
  ['bye', [['en', 0], ['bye', 0.3]], 1.2],
];

export function buildTimeline(seconds: Record<ClipKey, number>): Timeline {
  const scenes: Scene[] = [];
  const voices: Voice[] = [];
  let start = 0;
  for (const [name, clips, tail] of PLAN) {
    let t = name === 'count' ? 0 : 0.25;
    for (const [clip, gap] of clips) {
      t += gap;
      voices.push({ clip, at: start + t });
      t += seconds[clip];
    }
    const length = Math.max(t + tail, MIN_SECONDS[name] ?? 0);
    scenes.push({ name, start, length });
    start += length;
  }
  return { scenes, voices, total: start };
}

const QUESTION = 'これ、{英語|えいご}で{言|い}えるかな？';
const DESK_TOP = 1150;
// Instagram の一覧は中央の 3:4（y 240〜1680）、フィードは 4:5（y 285〜1635）だけを出すので、
// サムネになる最初のコマは、この内側に収める
const COVER_TOP = 330;
const COVER_BOTTOM = 1620;

const isDown = (mood: StoryMood) => mood === 'sad' || mood === 'worry';

/** 英文。blank があれば穴埋めにし、なければ句動詞に色を付ける。長いときは折り返す */
function sentenceLines(p: Painter, script: ReelScript, blanked: boolean, size: number, maxWidth: number) {
  const marked = script.sentenceEn.replace(script.blank, blanked ? '\u0001' : `\u0001${script.blank.replaceAll(' ', '\u0002')}\u0001`);
  const words = marked.split(' ').flatMap((word) => word.split('\u0002'));
  let inside = false;
  const tokens = words.map((word) => {
    if (blanked) {
      return word.includes('\u0001')
        ? [{ value: '(　　　)', on: true }, { value: word.replace('\u0001', ''), on: false }]
        : [{ value: word, on: false }];
    }
    const parts = word.split('\u0001').map((value, i) => ({ value, on: (i % 2 === 1) !== inside }));
    if ((word.split('\u0001').length - 1) % 2 === 1) inside = !inside;
    return parts;
  });
  return tokens.reduce<{ value: string; on: boolean }[][][]>(
    (lines, token) => {
      const current = lines[lines.length - 1];
      const candidate = [...current, token].map((parts) => parts.map((part) => part.value).join('')).join(' ');
      return current.length > 0 && p.width(candidate, size) > maxWidth
        ? [...lines, [token]]
        : [...lines.slice(0, -1), [...current, token]];
    },
    [[]]
  );
}

function drawSentence(p: Painter, lines: ReturnType<typeof sentenceLines>, y: number, size: number, weight: 'normal' | 'bold' = 'bold') {
  lines.forEach((words, row) => {
    const full = words.map((parts) => parts.map((part) => part.value).join('')).join(' ');
    let left = WIDTH / 2 - p.width(full, size, weight) / 2;
    words.forEach((parts) => {
      parts.forEach(({ value, on }) => {
        const w = p.width(value, size, weight);
        p.text(value, left + w / 2, y + row * size * 1.35, size, { color: on ? ROSE : INK, weight });
        left += w;
      });
      left += p.width(' ', size, weight);
    });
  });
}

function caption(p: Painter, rows: string[], bottom = 1600) {
  const ruby = rows.some((row) => row.includes('{'));
  const step = ruby ? 86 : 74;
  const height = 56 + rows.length * step;
  p.box(60, bottom - height, 960, height, 40, '#fff', 0.95);
  rows.forEach((row, i) => p.text(row, WIDTH / 2, bottom - height + (ruby ? 94 : 80) + i * step, 50, { maxWidth: 900 }));
}

function blankCard(p: Painter, script: ReelScript, bottom: number) {
  const lines = sentenceLines(p, script, true, 54, 880);
  const height = 80 + lines.length * 74;
  p.box(60, bottom - height, 960, height, 40, '#fff');
  drawSentence(p, lines, bottom - height + 92, 54);
}

/** 答えの英文。出した後は、最後までずっと上に置く */
function banner(p: Painter, script: ReelScript, v = 1) {
  const oneLine = (size: number) => sentenceLines(p, script, false, size, 900).length === 1;
  // 3行になると下の式に重なるので、2行に収まるまで小さくする
  const twoLines = [56, 48, 42].find((pixels) => sentenceLines(p, script, false, pixels, 900).length <= 2) ?? 42;
  const size = !oneLine(56) && oneLine(48) ? 48 : twoLines;
  const lines = sentenceLines(p, script, false, size, 900);
  const height = 90 + lines.length * 78;
  p.pop(v, WIDTH / 2, 300, () => {
    p.box(50, 215, 980, height, 44, ROSE);
    p.box(56, 221, 968, height - 12, 40, '#fff');
    drawSentence(p, lines, 319, size);
  });
}

/** 出しておく問題の英文の行と、カードの下の端 */
function questionCard(p: Painter, script: ReelScript) {
  const lines = sentenceLines(p, script, true, 44, 900);
  return { lines, bottom: 392 + lines.length * 56 };
}

/** ストーリーとカウントの間、ずっと出しておく問題 */
function question(p: Painter, script: ReelScript) {
  const { lines, bottom } = questionCard(p, script);
  p.box(50, 212, 980, bottom - 212, 36, '#fff', 0.96);
  p.text(`${script.ja}${QUESTION}`, WIDTH / 2, 308, 36, { weight: 'normal', maxWidth: 920 });
  drawSentence(p, lines, 392, 44, 'normal');
}

/** 答えまでの残り。Instagram の部品（下およそ310px、右およそ90px）を避けた一番下に置く */
function timelineBar(p: Painter, v: number) {
  const head = 120 + 830 * Math.max(0, Math.min(1, v));
  p.box(80, 1572, 900, 34, 17, '#fed7aa');
  p.box(80, 1572, head - 80, 34, 17, ORANGE);
  p.sprite(art.mochi('happy'), head, 1574, { scale: 1.6 });
}

function stackOfPaper(p: Painter, x: number, count: number) {
  for (let i = 0; i < count; i++) {
    p.sprite(art.paper(), x + (i % 2 ? 7 : -7), 1140 - i * 26, { scale: 1, rotate: ((i % 3) - 1) * 3 });
  }
}

/** 話の場所の、人物の後ろにあるもの */
function backProps(p: Painter, script: ReelScript, mood: StoryMood, thumbnail: boolean) {
  const { setting } = script;
  const sky = setting === 'night' ? '#312e81' : isDown(mood) ? '#fbcfe8' : '#bae6fd';
  const orb = setting === 'night' ? '#fef9c3' : isDown(mood) ? '#fb923c' : '#fde047';
  if (setting === 'outside') {
    p.circle(850, 560, 80, '#fde047');
    p.sprite(art.cloud(), 260, 560, { scale: 1 });
    p.sprite(art.cloud(), 720, 720, { scale: 0.7 });
    p.box(0, 1290, WIDTH, HEIGHT - 1290, 0, '#a7f3d0');
    p.sprite(art.plant(), 160, 1320, { scale: 1.3 });
    return;
  }
  if (thumbnail) return;
  p.sprite(art.windowProp(sky, orb), 110, 470, { scale: 1 });
  if (setting === 'office' && script.timeLabel) {
    p.sprite(art.calendar(), 730, 480, { scale: 1 });
    p.text(script.timeLabel, 855, 542, 40, { color: '#fff', maxWidth: 220 });
    p.text(isDown(mood) ? '…' : '✓ ✓ ✓', 855, 640, 52, { color: isDown(mood) ? '#94a3b8' : '#10b981' });
  } else if (setting === 'home') {
    p.sprite(art.plant(), 880, 900, { scale: 1.2 });
  } else {
    p.sprite(art.lamp(), 850, 440, { scale: 1 });
  }
}

/** 人物・キャラクター・小物が顔に重ならない位置 */
function spots(setting: ReelScript['setting']) {
  if (setting === 'meetup') return { girl: 755, mochi: 505, mochiScale: 2, cups: [115, 965], question: 505, sigh: 940 };
  const mochi = setting === 'outside' ? 830 : 325;
  return { girl: 540, mochi, mochiScale: 2.7, cups: [850], question: 800, sigh: 330 };
}

/** 場所と人物。pile は積み上がりの枚数（左右それぞれ）、thumbnail は最初の1コマ用、drop は背景より前を下げる量 */
function stage(p: Painter, { script, outfit }: FrameContext, mood: StoryMood, t: number, pile: [number, number], thumbnail = false, drop = 0) {
  const { setting } = script;
  const night: Background = 'night';
  const backgrounds: Record<ReelScript['setting'], Background> = {
    office: 'sun', home: 'peach', cafe: 'mint', outside: 'sky', night, meetup: 'rose',
  };
  p.background(setting === 'night' ? night : isDown(mood) ? 'dusk' : backgrounds[setting]);
  p.ctx.save();
  p.ctx.translate(0, drop);
  backProps(p, script, mood, thumbnail);

  const standing = setting === 'outside';
  const low: art.Arm = standing ? 'down' : 'table';
  const swing = Math.floor(t * 3) % 2 === 0;
  const arms: Record<StoryMood, [art.Arm, art.Arm]> = {
    joy: [swing ? 'up' : 'out', 'up'], happy: [low, 'up'], calm: [low, low], think: [low, 'chin'],
    worry: [low, 'chin'], sad: [low, low], wow: ['out', 'out'],
  };
  const faceMood: art.Mood = thumbnail ? 'think' : mood;
  const [left, right] = thumbnail ? arms.think : arms[mood];
  const droop = !thumbnail && isDown(mood) ? ease(t / 0.8) : 0;
  const feet = (standing ? 1300 : 1345) + 46 * droop + Math.sin(t * (isDown(mood) ? 1 : 3.2)) * 6;
  const { girl: x, cups } = spots(setting);
  if (setting === 'meetup') p.sprite(art.girl('happy', 'table', 'table', 'friend'), 290, 1345, { scale: 2.4 });
  p.sprite(art.girl(faceMood, left, right, outfit), x, feet, { scale: thumbnail ? 2.5 : setting === 'meetup' ? 2.5 : 2.9, rotate: -6 * droop });
  if (droop > 0) p.text('💧', x + 210, 800 + ((t * 60) % 60), 70);
  if (!thumbnail && mood === 'joy') {
    p.star(300, 830, 34 * (0.75 + 0.25 * Math.sin(t * 6)));
    p.star(780, 790, 28 * (0.75 + 0.25 * Math.sin(t * 6 + 2)));
    p.star(700, 930, 20 * (0.75 + 0.25 * Math.sin(t * 6 + 4)), '#fb7185');
  }

  if (!standing) {
    p.sprite(art.desk(), 540, DESK_TOP, { scale: 1 });
    if (setting === 'office' || setting === 'night') {
      p.sprite(art.laptop(), 540, DESK_TOP, { scale: 1 });
    } else {
      cups.forEach((cup) => p.sprite(art.cup(), cup, DESK_TOP + 6, { scale: 1 }));
    }
  }
  stackOfPaper(p, 160, pile[0]);
  stackOfPaper(p, 920, pile[1]);
  p.ctx.restore();
}

function companion(p: Painter, script: ReelScript, mood: StoryMood, t: number, drop = 0) {
  const faces: Record<StoryMood, art.MochiMood> = { joy: 'joy', happy: 'joy', calm: 'happy', think: 'think', worry: 'sad', sad: 'sad', wow: 'wow' };
  const { mochi: x, mochiScale } = spots(script.setting);
  const y = (script.setting === 'outside' ? 1310 : DESK_TOP) + drop;
  const hop = mood === 'joy' || mood === 'happy' ? Math.abs(Math.sin(t * 5)) * 50 : 0;
  const squash = isDown(mood) ? 0.72 : 1 + 0.03 * Math.sin(t * 8);
  p.sprite(art.mochi(faces[mood], isDown(mood) ? 'blue' : 'warm'), x, y - hop, { scale: mochiScale, sx: 1 + (1 - squash) * 0.6, sy: squash });
}

export interface FrameContext {
  script: ReelScript;
  timeline: Timeline;
  /** 最後に出すロゴの書体 */
  logoFont: string;
  /** 主人公の服の色 */
  outfit: art.Outfit;
}

function drawScene(p: Painter, context: FrameContext, scene: Scene, t: number) {
  const { script, timeline, logoFont, outfit } = context;
  const { name, length } = scene;
  const [first, second] = script.story;
  const full = script.pile ? 13 : 0;
  const hop = (speed: number, height: number) => Math.abs(Math.sin(t * speed)) * height;

  if (name === 'hook') {
    const short = p.wrap(script.ja, 100, 880);
    const size = short.length > 2 ? 80 : 100;
    const rows = p.wrap(script.ja, size, 880);
    const step = size * 1.65;
    const firstRow = COVER_TOP + 193;
    const questionY = firstRow + (rows.length - 1) * step + 124;
    const cardBottom = questionY + 60;
    // 問題の文が長いほど、人物を下げて重ならないようにする
    const drop = Math.max(100, cardBottom - 764 + (script.setting === 'outside' ? 60 : 0));
    stage(p, context, 'think', t, [full, full], true, drop);
    const spot = spots(script.setting);
    p.sprite(art.mochi('think'), spot.mochi, (script.setting === 'outside' ? 1310 : DESK_TOP - hop(5, 20)) + drop, { scale: spot.mochiScale });
    p.text('？', spot.question + Math.sin(t * 3) * 8, 900 + drop, 120, { color: AMBER, heavy: true });
    p.box(50, COVER_TOP, 980, cardBottom - COVER_TOP, 56, '#fff', 0.96);
    rows.forEach((row, i) => p.text(row, WIDTH / 2, firstRow + i * step, size, { heavy: true }));
    p.text(QUESTION, WIDTH / 2, questionY, 60, { color: ROSE, heavy: true });
    blankCard(p, script, COVER_BOTTOM);
  } else if (name === 'story1' || name === 'story2') {
    const beat = name === 'story1' ? first : second;
    const arriving = name === 'story1' && script.pile;
    const landed = Array.from({ length: 16 }, (_, i) => i).filter((i) => t > 0.35 + i * 0.22);
    const pile: [number, number] = !script.pile
      ? [0, 0]
      : arriving
        ? [landed.filter((i) => i % 2 === 0).length, landed.filter((i) => i % 2 === 1).length]
        : [9, 9];
    stage(p, context, beat.mood, t, pile);
    if (arriving) {
      for (let i = 0; i < 16; i++) {
        const k = (t - (0.35 + i * 0.22)) / 0.35 + 1;
        if (k > 0 && k < 1) {
          const side = i % 2 === 0 ? 160 : 920;
          const from = i % 2 === 0 ? -150 : WIDTH + 150;
          p.sprite(art.paper(), from + (side - from) * ease(k), 760 + (1140 - Math.floor(i / 2) * 26 - 760) * k * k, {
            scale: 1, sy: 1.8, rotate: (1 - k) * 40,
          });
        }
      }
    }
    companion(p, script, beat.mood, t);
    if (isDown(beat.mood)) p.text('はぁ…', spots(script.setting).sigh, 800 - t * 14, 64, { color: '#64748b' });
    caption(p, beat.lines, 1440);
  } else if (name === 'quote') {
    // 長い文は、顔に重ならないように、2行に収まるまで小さくする
    const quoted = `「${script.ja}」`;
    const fits = [[74, 116, 780], [62, 96, 820], [54, 86, 820]] as const;
    const [size, line, maxWidth] = fits.find(([fontSize, , width]) => p.wrap(quoted, fontSize, width).length <= 2) ?? fits[2];
    const rows = p.wrap(quoted, size, maxWidth);
    const height = 80 + rows.length * line;
    // 問題の英文が2行のときは、吹き出しがカードの下に隠れないようにずらす
    const top = Math.max(455, questionCard(p, script).bottom + 24);
    const drop = Math.max(0, top + height - 730);
    stage(p, context, second.mood, 9, script.pile ? [9, 9] : [0, 0], false, drop);
    companion(p, script, second.mood, 9, drop);
    p.pop(t / 0.3, WIDTH / 2, top + 125, () => {
      p.box(110, top, 860, height, 90, '#fff');
      p.ctx.beginPath();
      p.ctx.moveTo(490, top - 5 + height);
      p.ctx.lineTo(560, top + 70 + height);
      p.ctx.lineTo(600, top - 5 + height);
      p.ctx.fill();
      rows.forEach((row, i) => p.text(row, WIDTH / 2, top - 6 + (i + 1) * line, size));
    });
  } else if (name === 'count') {
    p.background('lilac');
    const n = Math.min(3, Math.floor(t) + 1);
    p.pop(t < 3 ? (t - (n - 1)) / 0.25 : 1, 540, 640, () => {
      p.circle(540, 640, 150, '#fff');
      p.text(String(n), 540, 712, 200, { color: ROSE });
    });
    if (t > 0 && t < 3) p.stroke(AMBER, 20, (c) => c.arc(540, 640, 175, -Math.PI / 2, -Math.PI / 2 + (t / 3) * Math.PI * 2));
    p.sprite(art.girl('think', 'down', 'chin', outfit), 500, 1330 + Math.sin(t * 3.2) * 6, { scale: 2.2 });
    p.sprite(art.mochi('think'), 850, 1310 - hop(5, 30), { scale: 3.2 });
  } else if (name === 'reveal') {
    p.background('rose');
    p.sprite(art.girl(t < 3 ? 'happy' : 'joy', 'down', 'point', outfit), 470, 1330 + Math.sin(t * 3.2) * 6, { scale: 3 });
    p.sprite(art.mochi('joy'), 850, 1320 - hop(5, 70), { scale: 3.6 });
    p.star(160, 560, 44);
    p.star(930, 620, 36, '#fb7185');
    p.star(880, 480, 24);
    banner(p, script, t / 0.35);
    caption(p, p.wrap(script.ja, 50, 880));
  } else if (name === 'exp1') {
    p.background('mint');
    banner(p, script);
    p.pop(t / 0.35, 540, 590, () => p.text(script.phrase, 540, 650, 170, { color: ROSE, maxWidth: 960 }));
    p.pop((t - 0.7) / 0.35, 540, 790, () => p.text(`＝ ${script.meaning}`, 540, 820, 92, { maxWidth: 960 }));
    p.sprite(art.mochi('joy'), 540, 1290 - hop(5, 40), { scale: 6 });
    caption(p, script.meaningNote);
  } else if (name === 'exp2') {
    p.background('sky');
    banner(p, script);
    const splitAt = length * 0.52;
    const card = (top: number, word: string, core: string) => {
      p.box(60, top, 960, 430, 50, '#fff');
      p.text(word, 280, top + 140, 110, { color: ROSE, maxWidth: 380 });
      p.wrap(core, 52, 380).forEach((row, i) => p.text(row, 280, top + 240 + i * 84, 52, { maxWidth: 400 }));
    };
    p.pop(t / 0.3, 540, 665, () => {
      card(460, script.verb, script.verbCore);
      verbMotion(p, verbKind(script.verb), 600, 855, t, script.item);
    });
    const u = t - splitAt;
    p.pop(u / 0.3, 540, 1125, () => {
      card(915, script.particle, script.particleCore);
      const pose = particleStage(p, script.particle, 750, 1300, 0.95, u);
      if (pose.scale > 0) p.sprite(art.mochi(pose.stuck ? 'joy' : 'wow', 'gold'), pose.x, pose.y, { scale: pose.scale });
    });
    caption(p, [`${script.verb} は「${script.verbCore}」`, `${script.particle} は「${script.particleCore}」`]);
  } else if (name === 'exp3') {
    p.background('sun');
    banner(p, script);
    const kind = verbKind(script.verb);
    if (kind === 'keep' && script.particle === 'on') {
      // 抱えたまま、ずっと進み続ける（地面が後ろへ流れる）
      const walk = Math.max(0, t - 0.5);
      const step = Math.abs(Math.sin(walk * 7)) * 40;
      for (let i = 0; i < 6; i++) p.box(60 + ((((i * 160 - walk * 260) % 960) + 960) % 960), 1232, 80, 18, 9, '#fdba74');
      p.sprite(art.mochi('joy', 'gold'), 430, 1215 - step, { scale: 7 });
      hug(p, 430, 1215 - step, 7, script.item, 64, t);
    } else if (kind === 'grab' && script.particle === 'on') {
      // 取ったものが、体にくっつく
      const reach = ease((t - 0.3) / 0.9);
      const pull = ease((t - 1.6) / 0.9);
      const stuck = t >= 2.5;
      const itemX = 920 - 325 * pull;
      const hand = 560 + (itemX - 110 - 560) * reach;
      const squish = stuck ? 1 - 0.14 * Math.exp(-(t - 2.5) * 6) * Math.cos((t - 2.5) * 24) : 1;
      p.sprite(art.mochi(stuck ? 'joy' : reach > 0.9 ? 'wow' : 'happy', stuck ? 'gold' : 'warm'), 430, 1220, { scale: 7, sx: 2 - squish, sy: squish });
      if (!stuck) {
        p.stroke(AMBER, 40, (c) => {
          c.moveTo(540, 1060);
          c.quadraticCurveTo((540 + hand) / 2, 930, hand, 1040);
        });
        p.circle(hand, 1040, 38, '#fbbf24');
      }
      itemBox(p, itemX, 1040, script.item, 70);
      if (stuck) p.pop((t - 2.5) / 0.3, 820, 830, () => p.text('ピタッ！', 820, 870, 100, { color: ROSE }));
    } else {
      const looking = kind === 'look' || kind === 'check';
      // 上へ行く動きは、大きいままだと式に重なる
      const high = ['up', 'off', 'for'].includes(script.particle.split(' ')[0]);
      const pose = particleStage(p, script.particle, looking ? 400 : 540, 1220, looking ? 1.35 : high ? 1.25 : 1.7, t - 0.8);
      // 見る動きでは相手は離れた所に置き、ほかの動きでは一緒に運ぶ
      if (!looking && pose.scale > 0) {
        // 長い名前の箱がキャラクターに隠れないように、横へ離す（画面からは出さない）
        const half = Math.max(132, p.width(script.item, 44) + 44) / 2;
        const beside = Math.max(40 * pose.scale, 27 * pose.scale + half);
        itemBox(p, Math.min(pose.x + beside, WIDTH - half - 20), pose.y - 24 * pose.scale, script.item, 44);
      }
      if (pose.scale > 0) p.sprite(art.mochi(looking ? 'wow' : 'joy', 'gold'), pose.x, pose.y, { scale: pose.scale * 1.1 });
      if (looking) itemBox(p, 870, 900, script.item, 52);
    }
    p.pop((t - 2.2) / 0.3, 540, 530, () => p.text(script.phrase.replace(' ', ' ＋ '), 540, 560, 96, { maxWidth: 960 }));
    p.pop((t - 2.8) / 0.3, 540, 690, () => p.text(`＝ ${script.meaning}`, 540, 725, 96, { color: ROSE, maxWidth: 960 }));
    caption(p, script.bridge);
  } else {
    p.background('peach');
    banner(p, script);
    const byeAt = timeline.voices.find((voice) => voice.clip === 'bye')?.at ?? scene.start;
    p.pop((scene.start + t - byeAt + 0.1) / 0.35, 540, 570, () =>
      p.text('{使|つか}ってみてね！', 540, 610, 112, { color: ROSE })
    );
    p.sprite(art.girl('joy', 'down', 'up', outfit), 450, 1300 + Math.sin(t * 3.2) * 6, { scale: 2.8 });
    p.sprite(art.mochi('joy'), 830, 1290 - hop(5, 90), { scale: 3.8 });
    p.star(180, 760, 40);
    p.star(900, 800, 34, '#fb7185');
    p.ctx.font = `70px ${logoFont}`;
    p.ctx.fillStyle = INK;
    p.ctx.textAlign = 'center';
    p.ctx.fillText('Phrasal Verb Master', WIDTH / 2, 1480);
  }
}

export function drawFrame(p: Painter, context: FrameContext, clock: number) {
  const { scenes } = context.timeline;
  const scene = scenes.find((found) => clock < found.start + found.length) ?? scenes[scenes.length - 1];
  const t = clock - scene.start;
  drawScene(p, context, scene, t);
  // 場面が変わるときは白から軽く出す。最初のコマはサムネになるので、そのまま出す
  if (!['hook', 'count', 'quote', 'story2'].includes(scene.name) && t < 0.2) {
    p.box(0, 0, WIDTH, HEIGHT, 0, '#fff', 1 - t / 0.2);
  }
  // 問題とタイムラインは白より上に重ねる（ちらつかないように）
  if (['story1', 'story2', 'quote', 'count'].includes(scene.name)) {
    const begin = scenes.find((found) => found.name === 'story1')?.start ?? 0;
    const end = scenes.find((found) => found.name === 'reveal')?.start ?? context.timeline.total;
    question(p, context.script);
    timelineBar(p, (clock - begin) / (end - begin));
  }
}
