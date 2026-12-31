/** 解説で、キャラクターに動詞と副詞/前置詞の動きをさせる */
import * as art from '@/lib/reel/art';
import { AMBER, INK, type Painter } from '@/lib/reel/paint';

export const ease = (v: number) => 1 - (1 - Math.max(0, Math.min(1, v))) ** 3;

export type VerbKind = 'look' | 'check' | 'move' | 'give' | 'keep' | 'grab' | 'other';

export const verbKind = (verb: string): VerbKind => {
  if (['look', 'see', 'watch'].includes(verb)) return 'look';
  if (['go', 'come', 'run', 'walk', 'move', 'head'].includes(verb)) return 'move';
  if (['give', 'put', 'set', 'send', 'throw', 'hand', 'pass', 'lay'].includes(verb)) return 'give';
  if (['keep', 'hold'].includes(verb)) return 'keep';
  if (['check', 'find'].includes(verb)) return 'check';
  if (['take', 'grab', 'pick', 'bring', 'catch', 'pull'].includes(verb)) return 'grab';
  return 'other';
};

/** 相手になるものを書いた箱 */
export function itemBox(p: Painter, x: number, y: number, label: string, size: number) {
  const width = Math.max(size * 3, p.width(label, size) + size);
  p.box(x - width / 2, y - size * 1.25, width, size * 2.4, size * 0.35, '#fcd34d');
  p.text(label, x, y + size * 0.55, size);
}

/** 抱えて、離さない。(x, y) はキャラクターの足もと、scale はその大きさ、u は始まってからの秒 */
export function hug(p: Painter, x: number, y: number, scale: number, item: string, size: number, u: number) {
  // キャラクターの絵は、横の半分が 22
  const half = 22 * scale;
  const width = Math.max(size * 3, p.width(item, size) + size);
  // ときどきぎゅっと引き寄せる
  const squeeze = size * 0.3 * Math.max(0, Math.sin(u * 5));
  const center = x + half + width / 2 - squeeze;
  const middle = y - size * 1.4;
  const right = center + width / 2 - size * 0.2;
  itemBox(p, center, middle, item, size);
  // 上と下から腕を回す
  [-1, 1].forEach((side) => {
    const hand = middle + side * size;
    p.stroke(AMBER, size * 0.65, (c) => {
      c.moveTo(x + half * 0.55, middle + side * size * 1.9);
      c.quadraticCurveTo(center, middle + side * size * 2.2, right, hand);
    });
    p.circle(right, hand, size * 0.55, '#fbbf24');
  });
}

/** 動詞そのものの動き。(x, y) はキャラクターの足もと、u は始まってからの秒 */
export function verbMotion(p: Painter, kind: VerbKind, x: number, y: number, u: number, item: string) {
  const k = ease((u - 0.5) / 1.2);
  if (kind === 'look') {
    p.sprite(art.mochi('wow'), x, y, { scale: 3.6 });
    p.star(x + 300, y - 190, 46 + 10 * Math.sin(u * 6));
    [0, 1, 2].forEach((i) => k > i / 3 && p.circle(x + 100 + i * 60, y - 120 - i * 22, 10, AMBER));
  } else if (kind === 'move') {
    const moved = x - 60 + 300 * k;
    p.arrow(x - 60, y + 14, x + 300, y + 14, '#fdba74', 10);
    p.sprite(art.mochi('joy'), moved, y - Math.abs(Math.sin(u * 9)) * 30 * (k < 1 ? 1 : 0), { scale: 3.6 });
  } else if (kind === 'give') {
    p.sprite(art.mochi('happy'), x, y, { scale: 3.6 });
    itemBox(p, x + 110 + 220 * k, y - 100, item, 40);
  } else if (kind === 'keep') {
    p.sprite(art.mochi('joy'), x, y, { scale: 3.6 });
    hug(p, x, y, 3.6, item, 40, u);
  } else if (kind === 'check') {
    // 虫めがねで、よく見て確かめる
    const itemX = x + 210;
    const lens = itemX + 55 * Math.sin(u * 2.5);
    p.sprite(art.mochi('think'), x, y, { scale: 3.6 });
    itemBox(p, itemX, y - 90, item, 40);
    p.stroke(AMBER, 20, (c) => {
      c.moveTo(lens - 40, y - 50);
      c.lineTo(lens - 92, y - 4);
    });
    p.circle(lens, y - 90, 56, 'rgba(186, 230, 253, 0.4)');
    p.stroke(AMBER, 14, (c) => c.arc(lens, y - 90, 56, 0, Math.PI * 2));
  } else if (kind === 'grab') {
    // 手を伸ばして、手に取る
    const itemX = x + 330 - 150 * k;
    p.stroke(AMBER, 26, (c) => {
      c.moveTo(x + 70, y - 100);
      c.quadraticCurveTo((x + 70 + itemX) / 2, y - 150, itemX - 66, y - 100);
    });
    p.circle(itemX - 66, y - 100, 24, '#fbbf24');
    p.sprite(art.mochi('happy'), x, y, { scale: 3.6 });
    itemBox(p, itemX + 20, y - 100, item, 40);
  } else {
    // 専用の動きがない動詞は、相手の横で元気に跳ねる（「取る」に見えないように手は出さない）
    p.sprite(art.mochi('joy'), x, y - Math.abs(Math.sin(u * 5)) * 30, { scale: 3.6 });
    p.pop((u - 0.5) / 0.3, x + 220, y - 90, () => itemBox(p, x + 220, y - 90, item, 40));
  }
}

interface Pose {
  x: number;
  y: number;
  scale: number;
  stuck: boolean;
}

/**
 * 副詞・前置詞の動き。(x, y) は舞台の中央の床、size は大きさの倍率、u は始まってからの秒。
 * 目印（箱や旗）を描き、キャラクターの位置を返す
 */
export function particleStage(p: Painter, particle: string, x: number, y: number, size: number, u: number): Pose {
  const head = particle.split(' ')[0];
  const k = ease((u - 0.3) / 1.2);
  const s = (n: number) => n * size;
  const at = (dx: number, dy: number, scale = 3.4): Pose => ({ x: x + s(dx), y: y + s(dy), scale: scale * size, stuck: k >= 1 });
  const block = (dx: number, dy: number, w: number, h: number) => p.box(x + s(dx) - s(w) / 2, y + s(dy), s(w), s(h), s(20), '#94a3b8');

  if (head === 'on') {
    block(0, -20, 380, 70);
    return at(0, -20 - 170 * (1 - ease((u - 0.3) / 0.6)));
  }
  if (head === 'off') {
    block(-140, -20, 200, 70);
    return at(-140 + 320 * k, -20 - 150 * Math.sin(k * Math.PI * 0.7));
  }
  if (head === 'up') {
    p.arrow(x + s(160), y, x + s(160), y - s(220), AMBER, s(16));
    return at(-40, -150 * k);
  }
  if (head === 'down') {
    p.arrow(x + s(160), y - s(220), x + s(160), y, AMBER, s(16));
    return at(-40, -150 * (1 - k));
  }
  if (head === 'out' || head === 'in' || head === 'into') {
    const v = head === 'out' ? k : 1 - k;
    const pose = at(-90 + 250 * v, -20 - 150 * Math.sin(v * Math.PI) - 10 * v);
    p.sprite(art.mochi('joy'), pose.x, pose.y, { scale: pose.scale });
    block(-90, -90, 220, 110);
    return { ...pose, scale: 0 };
  }
  if (head === 'back') {
    p.stroke(AMBER, s(14), (c) => c.arc(x + s(60), y - s(100), s(80), -Math.PI / 2, Math.PI / 2));
    p.arrow(x + s(60), y - s(20), x - s(130), y - s(20), AMBER, s(14));
    return at(k < 0.5 ? -140 + 560 * k : 140 - 560 * (k - 0.5), -20 - (k < 0.5 ? 120 * k : 120 * (1 - k)));
  }
  if (head === 'over') {
    block(0, -110, 40, 110);
    return at(-180 + 360 * k, -220 * Math.sin(k * Math.PI));
  }
  if (head === 'away') {
    return at(-150 + 300 * k, -20 - 120 * k, 3.4 * (1 - 0.65 * k));
  }
  if (head === 'through') {
    p.stroke('#94a3b8', s(20), (c) => c.ellipse(x, y - s(90), s(50), s(130), 0, 0, Math.PI * 2));
    return at(-200 + 400 * k, -40);
  }
  if (head === 'around' || head === 'round') {
    p.circle(x, y - s(70), s(34), '#94a3b8');
    const angle = Math.PI + k * Math.PI * 2;
    return at(150 * Math.cos(angle), -20 + 70 * Math.sin(angle));
  }
  if (head === 'for') {
    p.star(x + s(130), y - s(230), s(46));
    return at(-60 + 100 * k, -100 * k);
  }
  if (head === 'to') {
    p.stroke(INK, s(10), (c) => {
      c.moveTo(x + s(170), y);
      c.lineTo(x + s(170), y - s(180));
    });
    p.box(x + s(170), y - s(180), s(100), s(66), s(10), '#fb7185');
    return at(-170 + 250 * k, -Math.abs(Math.sin(k * Math.PI * 3)) * 40);
  }
  // forward など: 先にある星へ向かって進む
  p.arrow(x - s(170), y + s(16), x + s(120), y + s(16), '#fdba74', s(12));
  p.star(x + s(200), y - s(120), s(40) + s(8) * Math.sin(u * 6));
  return at(-170 + 250 * k, -Math.abs(Math.sin(k * Math.PI * 3)) * 50);
}
