/** 動詞・副詞/前置詞そのもののページで流す、1語ずつの動き */
import * as art from '@/lib/reel/art';
import { ease, itemBox, particleStage, verbMotion, type VerbKind } from '@/lib/reel/motions';
import { AMBER, INK, ROSE, type Painter, type Placement } from '@/lib/reel/paint';

/** 舞台の大きさ。図には、上の余白（STAGE_TOP まで）を除いた部分を出す。言葉に関係なく使えるように、文字は入れない（記号だけ） */
export const STAGE_WIDTH = 560;
export const STAGE_HEIGHT = 600;
export const STAGE_TOP = 140;
/** 動きを1回見せる秒数 */
export const STAGE_SECONDS = 3;

export type Motion = (p: Painter, t: number) => void;

const FLOOR = 530;
const F = FLOOR;
const YELLOW = '#fcd34d';
const GREY = '#94a3b8';
const BLUE = '#60a5fa';
const WOOD = '#c2813f';

const mix = (from: number, to: number, v: number) => from + (to - from) * v;
/** from 秒から to 秒までを 0→1 にする */
const span = (t: number, from: number, to: number) => ease((t - from) / (to - from));
const hop = (t: number, speed: number, height: number) => Math.abs(Math.sin(t * speed)) * height;

function who(p: Painter, x: number, y: number, mood: art.MochiMood = 'happy', color: art.MochiColor = 'warm', place: Partial<Placement> = {}) {
  p.sprite(art.mochi(mood, color), x, y, { scale: 3.4, ...place });
}

/** 相手になる物。何でもよいので「？」にする */
const thing = (p: Painter, x: number, y: number, size = 42) => itemBox(p, x, y, '？', size);

/** 腕と手の色。青いキャラクターには青を使う */
const ARMS = { warm: [AMBER, '#fbbf24'], blue: ['#3b9fe6', '#60b4ee'] } as const;

function arm(p: Painter, x1: number, y1: number, x2: number, y2: number, color: keyof typeof ARMS = 'warm') {
  const [line, hand] = ARMS[color];
  p.stroke(line, 24, (c) => {
    c.moveTo(x1, y1);
    c.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - 30, x2, y2);
  });
  p.circle(x2, y2, 22, hand);
}

/** (x, y) を中心に deg 度回して描く */
function turned(p: Painter, x: number, y: number, deg: number, draw: () => void) {
  p.ctx.save();
  p.ctx.translate(x, y);
  p.ctx.rotate((deg * Math.PI) / 180);
  p.ctx.translate(-x, -y);
  draw();
  p.ctx.restore();
}

/** 音の波。(x, y) から dir の向き（1 は右、-1 は左）へ広がる */
function waves(p: Painter, x: number, y: number, dir: 1 | -1, t: number, size = 1) {
  [0, 1, 2].forEach((i) => {
    const r = (30 + ((t * 90 + i * 45) % 135)) * size;
    const middle = dir === 1 ? 0 : Math.PI;
    p.stroke(AMBER, 10, (c) => c.arc(x, y, r, middle - 0.7, middle + 0.7));
  });
}

function poly(p: Painter, color: string, points: [number, number][]) {
  p.ctx.fillStyle = color;
  p.ctx.beginPath();
  points.forEach(([x, y], i) => (i ? p.ctx.lineTo(x, y) : p.ctx.moveTo(x, y)));
  p.ctx.fill();
}

const square = (p: Painter, x: number, y: number, side: number, color = YELLOW) => p.box(x - side / 2, y - side / 2, side, side, 14, color);

/** 動画の解説と同じ動きを使う */
const same = (kind: VerbKind, x: number): Motion => (p, t) => verbMotion(p, kind, x, F, t, '？');

const VERBS: Record<string, Motion> = {
  break: (p, t) => {
    const hit = span(t, 0.4, 1.4);
    who(p, 140, F, t < 1.4 ? 'think' : 'wow');
    arm(p, 190, F - 90, mix(210, 330, hit), mix(F - 230, F - 100, hit));
    if (t < 1.4) return thing(p, 400, F - 50);
    const apart = span(t, 1.4, 1.8);
    turned(p, 370, F - 40, -22 * apart, () => p.box(336 - 30 * apart, F - 98, 62, 96, 12, YELLOW));
    turned(p, 430, F - 40, 24 * apart, () => p.box(402 + 30 * apart, F - 98, 62, 96, 12, YELLOW));
    p.pop(apart, 400, F - 150, () => p.star(400, F - 150, 36, ROSE));
  },
  bring: (p, t) => {
    const x = mix(90, 250, span(t, 0.3, 2));
    who(p, 465, F, t < 2 ? 'happy' : 'joy', 'blue', { scale: 3 });
    who(p, x, F - (t < 2 ? hop(t, 8, 18) : 0), 'joy');
    thing(p, x + 85, F - 75, 34);
  },
  call: (p, t) => {
    who(p, 120, F, 'joy');
    p.box(178, F - 175, 40, 82, 10, INK);
    waves(p, 225, F - 135, 1, t);
    who(p, 465, F, t < 1.2 ? 'happy' : 'wow', 'blue', { scale: 2.6 });
  },
  carry: (p, t) => {
    const x = mix(140, 420, span(t, 0.2, 2.6));
    const y = F - hop(t, 8, 20);
    who(p, x, y, 'happy');
    thing(p, x, y - 232, 40);
  },
  catch: (p, t) => {
    const v = span(t, 0.3, 1.5);
    const x = mix(500, 300, v);
    const y = mix(230, F - 90, v);
    who(p, 150, F, v < 1 ? 'wow' : 'joy');
    arm(p, 200, F - 90, x - 70, y);
    thing(p, x, y, 36);
  },
  check: same('check', 110),
  come: (p, t) => {
    const v = span(t, 0.3, 2);
    p.stroke(INK, 8, (c) => {
      c.moveTo(70, F);
      c.lineTo(70, F - 150);
    });
    p.box(70, F - 150, 80, 54, 8, '#fb7185');
    who(p, mix(470, 240, v), mix(F - 160, F, v) - (v < 1 ? hop(t, 9, 16) : 0), 'joy', 'warm', { scale: mix(1.2, 3.4, v) });
  },
  cut: (p, t) => {
    const down = span(t, 0.4, 1.4);
    const apart = span(t, 1.4, 1.9);
    who(p, 120, F, t < 1.4 ? 'think' : 'joy');
    p.box(290 - 40 * apart, F - 130, 80, 130, 12, YELLOW);
    p.box(372 + 40 * apart, F - 130, 80, 130, 12, YELLOW);
    const tip = mix(F - 140, F, down);
    p.stroke(GREY, 16, (c) => {
      c.moveTo(371, tip - 150);
      c.lineTo(371, tip);
    });
    p.box(354, tip - 205, 34, 64, 12, INK);
  },
  drop: (p, t) => {
    const fall = Math.max(0, t - 0.9);
    who(p, 130, F, t < 0.9 ? 'happy' : 'wow');
    arm(p, 180, F - 90, 330, F - 240);
    thing(p, 385, Math.min(F - 50, F - 210 + fall * fall * 500));
    if (t > 1.6) p.pop(span(t, 1.6, 1.9), 470, F - 30, () => p.star(475, F - 30, 26, ROSE));
  },
  fall: (p, t) => {
    const v = span(t, 0.5, 1.6);
    p.box(50, F - 120, 170, 120, 18, GREY);
    who(p, mix(150, 320, v), mix(F - 120, F - 74, v * v), v < 1 ? 'wow' : 'sad', 'warm', { rotate: 90 * v });
  },
  fill: (p, t) => {
    const level = 190 * span(t, 0.4, 2.4);
    who(p, 110, F, level < 190 ? 'happy' : 'joy');
    p.box(336, F - 8 - level, 128, level, 10, BLUE);
    p.stroke(INK, 10, (c) => {
      c.moveTo(328, F - 220);
      c.lineTo(328, F);
      c.lineTo(472, F);
      c.lineTo(472, F - 220);
    });
    turned(p, 265, F - 260, 35, () => p.box(225, F - 295, 80, 70, 16, '#64748b'));
    if (t > 0.3 && level < 190) {
      p.stroke(BLUE, 16, (c) => {
        c.moveTo(300, F - 250);
        c.quadraticCurveTo(390, F - 260, 396, F - 12 - level);
      });
    }
  },
  get: (p, t) => {
    const v = span(t, 0.3, 1.6);
    const x = mix(500, 300, v);
    who(p, 150, F, v < 1 ? 'happy' : 'joy');
    thing(p, x, F - 80);
    if (v >= 1) arm(p, 200, F - 100, x - 70, F - 70);
    p.pop(span(t, 1.6, 2), 380, F - 200, () => {
      p.star(390, F - 200, 34);
      p.star(460, F - 150, 22, ROSE);
    });
  },
  give: (p, t) => {
    const x = mix(225, 340, span(t, 0.4, 1.6));
    who(p, 100, F, 'happy');
    who(p, 475, F, t < 1.6 ? 'happy' : 'joy', 'blue', { scale: 3 });
    arm(p, 150, F - 90, x - 60, F - 80);
    thing(p, x, F - 90, 32);
  },
  go: same('move', 170),
  grow: (p, t) => {
    const v = span(t, 0.3, 2.2);
    who(p, 220, F, v < 1 ? 'happy' : 'joy', 'warm', { scale: mix(1.6, 4.6, v) });
    p.arrow(450, F, 450, F - mix(40, 250, v), AMBER, 18);
  },
  hang: (p, t) => {
    const x = 280 + 45 * Math.sin(t * 3.2);
    const feet = F - 30;
    [-1, 1].forEach((side) => {
      p.stroke(AMBER, 22, (c) => {
        c.moveTo(x + side * 55, feet - 80);
        c.quadraticCurveTo(x + side * 100, feet - 200, 280 + side * 60, 270);
      });
      p.circle(280 + side * 60, 270, 20, '#fbbf24');
    });
    p.box(70, 252, 420, 20, 10, WOOD);
    who(p, x, feet, 'joy');
  },
  hear: (p, t) => {
    p.circle(80, F - 130, 42, AMBER);
    p.box(30, F - 108, 100, 20, 10, AMBER);
    p.circle(80, F - 72, 14, INK);
    waves(p, 130, F - 120, 1, t, 1.2);
    who(p, 420, F, t < 1 ? 'happy' : 'wow');
    p.text('♪', 300, F - 210 - hop(t, 4, 24), 70, { color: ROSE });
  },
  hold: (p, t) => {
    const x = 280 + 3 * Math.sin(t * 18);
    [-1, 1].forEach((side) => arm(p, x + side * 62, F - 90, x + side * 80, F - 225));
    who(p, x, F, 'think');
    thing(p, x, F - 232, 50);
  },
  keep: same('keep', 190),
  leave: (p, t) => {
    const v = span(t, 0.5, 2.2);
    thing(p, 120, F - 50);
    who(p, mix(240, 465, v), F - (v < 1 ? hop(t, 8, 18) : 0), 'happy');
  },
  let: (p, t) => {
    const open = span(t, 0.4, 1.1);
    const x = mix(500, 310, span(t, 1.1, 2.4));
    who(p, x, F, t < 1.1 ? 'happy' : 'joy', 'blue', { scale: 2.4 });
    who(p, 110, F, 'joy');
    p.box(210, F - 120, 24, 120, 8, GREY);
    turned(p, 222, F - 110, -75 * open, () => p.box(222, F - 122, 220, 24, 12, ROSE));
    arm(p, 160, F - 90, 205, F - 100);
  },
  look: same('look', 130),
  make: (p, t) => {
    const v = span(t, 0.3, 1.8);
    who(p, 120, F, v < 1 ? 'think' : 'joy');
    if (v < 1) {
      square(p, mix(300, 385, v), mix(F - 180, F - 55, v), 52);
      square(p, mix(520, 415, v), mix(F - 150, F - 55, v), 52, '#fb923c');
      square(p, mix(440, 400, v), mix(F - 260, F - 85, v), 52, '#fb7185');
      turned(p, 180, F - 110, -45 + 55 * Math.abs(Math.sin(t * 8)), () => {
        p.box(180, F - 118, 110, 18, 9, WOOD);
        p.box(272, F - 145, 40, 72, 8, '#64748b');
      });
      return;
    }
    thing(p, 400, F - 60, 52);
    p.pop(span(t, 1.8, 2.2), 400, F - 180, () => p.star(400, F - 180, 36));
  },
  move: (p, t) => {
    const v = span(t, 0.4, 1.8);
    p.box(50, F - 10, 170, 30, 14, GREY);
    p.box(340, F - 10, 170, 30, 14, GREY);
    p.arrow(215, F + 40, 345, F + 40, '#fdba74', 10);
    who(p, mix(135, 425, v), F - 10 - 140 * Math.sin(v * Math.PI), v < 1 ? 'wow' : 'joy');
  },
  pass: (p, t) => {
    const x = mix(205, 355, span(t, 0.5, 1.7));
    who(p, 105, F, 'happy', 'warm', { scale: 3 });
    who(p, 455, F, t < 1.7 ? 'happy' : 'joy', 'blue', { scale: 3 });
    arm(p, 150, F - 80, x - 25, F - 85);
    arm(p, 410, F - 80, Math.max(x + 25, 335), F - 85, 'blue');
    turned(p, x, F - 105, -15, () => p.box(x - 45, F - 118, 90, 26, 13, ROSE));
  },
  pay: (p, t) => {
    who(p, 105, F, 'happy');
    who(p, 465, F, t < 1.8 ? 'happy' : 'joy', 'blue', { scale: 3 });
    [0, 1, 2].forEach((i) => {
      const v = span(t, 0.2 + i * 0.4, 1.2 + i * 0.4);
      if (v <= 0 || v >= 1) return;
      const x = mix(180, 400, v);
      const y = F - 90 - 120 * Math.sin(v * Math.PI);
      p.circle(x, y, 30, AMBER);
      p.text('$', x, y + 15, 42, { color: '#fff' });
    });
    p.circle(385, F - 30, 24, AMBER);
    p.text('$', 385, F - 19, 32, { color: '#fff' });
  },
  pick: (p, t) => {
    const v = span(t, 1, 2);
    who(p, 110, F, v < 1 ? 'think' : 'joy');
    [300, 395, 490].forEach((x, i) => {
      const lift = i === 1 ? 110 * v : 0;
      p.stroke('#22c55e', 10, (c) => {
        c.moveTo(x, F - lift);
        c.lineTo(x, F - 90 - lift);
      });
      p.circle(x, F - 100 - lift, 32, i === 1 ? '#fb7185' : '#c4b5fd');
      p.circle(x, F - 100 - lift, 12, YELLOW);
    });
    arm(p, 160, F - 90, mix(240, 385, span(t, 0.3, 1)), F - 50 - 110 * v);
  },
  pull: (p, t) => {
    const v = span(t, 0.5, 2.2);
    const x = mix(470, 340, v);
    p.stroke(WOOD, 12, (c) => {
      c.moveTo(mix(200, 170, v), F - 80);
      c.lineTo(x - 60, F - 55);
    });
    who(p, mix(140, 105, v), F, 'think', 'warm', { rotate: -14 });
    thing(p, x, F - 52);
  },
  push: (p, t) => {
    const x = mix(270, 455, span(t, 0.4, 2.2));
    who(p, x - 145, F, 'think', 'warm', { rotate: 14 });
    thing(p, x, F - 60, 50);
    [0, 1, 2].forEach((i) =>
      p.stroke('#fdba74', 8, (c) => {
        c.moveTo(x - 255, F - 40 - i * 45);
        c.lineTo(x - 225, F - 40 - i * 45);
      })
    );
  },
  put: (p, t) => {
    const y = mix(F - 270, F - 145, span(t, 0.4, 1.6));
    p.box(285, F - 95, 240, 26, 12, WOOD);
    p.box(310, F - 72, 22, 72, 6, WOOD);
    p.box(478, F - 72, 22, 72, 6, WOOD);
    who(p, 110, F, t < 1.6 ? 'happy' : 'joy');
    if (t < 1.9) arm(p, 160, F - 90, 335, y);
    thing(p, 405, y);
  },
  reach: (p, t) => {
    const v = span(t, 0.4, 1.8);
    who(p, 150, F, v < 1 ? 'think' : 'joy', 'warm', { sy: 1 + 0.15 * v });
    arm(p, 195, F - 120, mix(240, 430, v), mix(F - 120, F - 250, v));
    p.star(465, F - 275, 42 + (v >= 1 ? 10 * Math.sin(t * 8) : 0));
  },
  run: (p, t) => {
    const x = mix(120, 440, (t / STAGE_SECONDS) % 1);
    [40, 90, 140].forEach((dy, i) =>
      p.stroke(GREY, 9, (c) => {
        c.moveTo(x - 190 + i * 18, F - dy);
        c.lineTo(x - 110 + i * 10, F - dy);
      })
    );
    who(p, x, F - hop(t, 14, 30), 'joy', 'warm', { rotate: 14 });
  },
  see: (p, t) => {
    const open = span(t, 0.5, 1.6);
    who(p, 130, F, open < 0.8 ? 'think' : 'wow');
    p.star(415, F - 140, 60 + (open >= 1 ? 8 * Math.sin(t * 7) : 0));
    p.box(mix(320, 600, open), F - 240, 190, 200, 30, GREY);
  },
  send: (p, t) => {
    const v = span(t, 0.5, 2.2);
    const x = mix(230, 500, v);
    const y = F - 90 - 160 * v;
    who(p, 110, F, v < 1 ? 'happy' : 'joy');
    [0.25, 0.5, 0.75].forEach((s) => v > s && p.circle(mix(230, 500, s), F - 90 - 160 * s, 8, AMBER));
    p.box(x - 55, y - 38, 110, 76, 10, '#fff');
    p.stroke(ROSE, 7, (c) => {
      c.moveTo(x - 50, y - 32);
      c.lineTo(x, y + 8);
      c.lineTo(x + 50, y - 32);
    });
  },
  set: (p, t) => {
    const v = span(t, 0.5, 1.8);
    who(p, 120, F, v < 1 ? 'think' : 'joy');
    const from: [number, number, number][] = [[290, F - 170, -30], [430, F - 60, 25], [480, F - 230, 40]];
    from.forEach(([x, y, deg], i) => {
      const cx = mix(x, 295 + i * 90, v);
      const cy = mix(y, F - 38, v);
      turned(p, cx, cy, deg * (1 - v), () => square(p, cx, cy, 74));
    });
  },
  show: (p, t) => {
    who(p, 105, F, 'joy');
    who(p, 485, F, t < 0.9 ? 'happy' : 'wow', 'blue', { scale: 2.6 });
    const lift = span(t, 0.3, 1);
    const y = mix(F - 110, F - 230, lift);
    p.box(245, y, 150, 130, 16, '#fff');
    p.star(320, y + 65, 45);
    arm(p, 155, F - 90, 250, y + 80);
  },
  shut: (p, t) => {
    const v = span(t, 0.5, 1.7);
    who(p, 130, F, v < 1 ? 'happy' : 'joy');
    p.box(320, F - 260, 160, 260, 6, '#334155');
    const width = 160 * mix(0.22, 1, v);
    p.box(480 - width, F - 260, width, 260, 6, WOOD);
    p.circle(480 - width + 18, F - 130, 9, YELLOW);
    p.stroke(INK, 10, (c) => c.rect(320, F - 260, 160, 260));
    arm(p, 180, F - 90, 475 - width, F - 110);
    p.pop(span(t, 1.7, 2), 400, F - 290, () => p.star(400, F - 295, 24, ROSE));
  },
  speak: (p, t) => {
    who(p, 150, F, t < 2.4 && Math.sin(t * 12) > 0 ? 'joy' : 'happy');
    p.pop(span(t, 0.4, 0.8), 390, F - 220, () => {
      p.box(255, F - 290, 275, 130, 60, '#fff');
      poly(p, '#fff', [[300, F - 180], [235, F - 130], [345, F - 170]]);
      [0, 1, 2].forEach((i) => p.circle(345 + i * 47, F - 225, 14, ROSE));
    });
  },
  stand: (p, t) => {
    const v = span(t, 0.6, 1.5);
    who(p, 250, F, v < 1 ? 'think' : 'joy', 'warm', { sx: mix(1.3, 0.95, v), sy: mix(0.55, 1.15, v) });
    p.arrow(440, F - 20, 440, mix(F - 70, F - 220, v), AMBER, 18);
  },
  start: (p, t) => {
    const v = span(t, 1.1, 2.3);
    p.stroke(INK, 10, (c) => {
      c.moveTo(220, F + 25);
      c.lineTo(220, F - 210);
    });
    p.box(220, F - 210, 90, 60, 8, '#fb7185');
    who(p, mix(115, 440, v), F - (v > 0 && v < 1 ? hop(t, 12, 25) : 0), v > 0 ? 'joy' : 'think');
    p.pop(span(t, 0.8, 1.1), 420, F - 230, () => {
      p.star(400, F - 240, 42);
      p.star(465, F - 190, 24, ROSE);
    });
  },
  stay: (p, t) => {
    poly(p, '#fb7185', [[95, F - 200], [255, F - 300], [415, F - 200]]);
    p.box(130, F - 205, 250, 205, 10, '#fff');
    who(p, 255, F - 8, 'joy', 'warm', { scale: 2.8, sy: 1 + 0.04 * Math.sin(t * 4) });
    p.circle(480, F - 250, 40, AMBER);
    p.circle(498, F - 262, 36, '#e0f2fe');
    p.text('z', 440, F - 90 - ((t * 40) % 80), 56, { color: INK });
  },
  step: (p, t) => {
    const v = span(t, 0.6, 1.6);
    p.box(270, F - 70, 240, 70, 14, GREY);
    who(p, mix(140, 370, v), mix(F, F - 70, v) - 100 * Math.sin(v * Math.PI), v < 1 ? 'happy' : 'joy');
    [0, 1].forEach((i) => p.circle(90 + i * 50, F + 20 - i * 8, 12, '#fdba74'));
  },
  stick: (p, t) => {
    const v = span(t, 0.5, 1.4);
    who(p, 110, F, v < 1 ? 'happy' : 'joy');
    p.box(300, F - 260, 220, 260, 20, '#cbd5e1');
    const x = mix(200, 410, v);
    const y = mix(F - 90, F - 150, v);
    turned(p, x, y, -40 * (1 - v), () => {
      square(p, x, y, 110);
      p.circle(x, y - 36, 10, ROSE);
    });
    p.pop(span(t, 1.4, 1.7), 410, F - 230, () => {
      p.star(320, F - 220, 26, ROSE);
      p.star(495, F - 90, 30);
    });
  },
  switch: (p, t) => {
    const v = span(t, 1, 1.4);
    const on = v > 0.5;
    who(p, 140, F, on ? 'joy' : 'think', on ? 'gold' : 'blue');
    p.box(290, F - 190, 220, 110, 55, on ? '#34d399' : GREY);
    p.circle(mix(345, 455, v), F - 135, 44, '#fff');
    arm(p, 190, F - 100, mix(330, 420, v), F - 75, on ? 'warm' : 'blue');
  },
  take: same('grab', 110),
  think: (p, t) => {
    const idea = t > 1.6;
    who(p, 160, F, idea ? 'joy' : 'think');
    p.circle(255, F - 190, 11, '#fff');
    p.circle(290, F - 220, 18, '#fff');
    p.circle(400, F - 235, 82, '#fff');
    if (!idea) return p.text('？', 400, F - 205, 90);
    p.pop(span(t, 1.6, 1.9), 400, F - 240, () => {
      p.circle(400, F - 250, 34, AMBER);
      p.box(384, F - 220, 32, 30, 6, GREY);
      [-150, -90, -30].forEach((deg) => {
        const r = (deg * Math.PI) / 180;
        p.stroke(AMBER, 8, (c) => {
          c.moveTo(400 + 48 * Math.cos(r), F - 250 + 48 * Math.sin(r));
          c.lineTo(400 + 68 * Math.cos(r), F - 250 + 68 * Math.sin(r));
        });
      });
    });
  },
  throw: (p, t) => {
    const back = span(t, 0.2, 0.7);
    const v = span(t, 0.8, 2);
    who(p, 150, F, v > 0 ? 'joy' : 'think', 'warm', { rotate: v > 0 ? 8 : -10 * back });
    const hand: [number, number] = v > 0 ? [260, F - 170] : [mix(230, 70, back), mix(F - 130, F - 220, back)];
    arm(p, 190, F - 100, hand[0], hand[1]);
    const x = v > 0 ? mix(260, 500, v) : hand[0];
    const y = v > 0 ? mix(F - 190, F - 60, v) - 150 * Math.sin(v * Math.PI) : hand[1] - 20;
    p.circle(x, y, 30, ROSE);
  },
  try: (p, t) => {
    const v = span(t, 0.5, 1.7);
    const y = mix(F - 320, F - 178, v);
    who(p, 280, F, v < 1 ? 'think' : 'joy');
    p.box(245, y - 58, 70, 64, 24, ROSE);
    p.box(212, y - 8, 136, 24, 12, ROSE);
    p.pop(span(t, 1.8, 2.1), 420, F - 180, () => p.text('！？', 440, F - 160, 76));
  },
  turn: (p, t) => {
    const v = span(t, 0.4, 2);
    p.stroke('#fdba74', 14, (c) => c.ellipse(280, F - 30, 180, 52, 0, -0.2, Math.PI * 1.65));
    poly(p, '#fdba74', [[375, F - 100], [430, F - 70], [368, F - 58]]);
    const face = Math.cos(v * Math.PI * 2);
    who(p, 280, F, 'joy', 'warm', { sx: Math.abs(face) < 0.08 ? 0.08 : face });
  },
  walk: (p, t) => {
    const x = mix(120, 440, (t / STAGE_SECONDS) % 1);
    [0, 1, 2, 3, 4, 5].forEach((i) => {
      const print = 90 + i * 60;
      if (print < x - 60) p.circle(print, F + 22 - (i % 2) * 14, 11, '#fdba74');
    });
    who(p, x, F - hop(t, 6, 14), 'happy', 'warm', { rotate: 4 * Math.sin(t * 6) });
  },
  yell: (p, t) => {
    who(p, 140 + 4 * Math.sin(t * 30), F, 'wow');
    waves(p, 230, F - 110, 1, t, 1.6);
    p.text('！！', 470, F - 190 - hop(t, 8, 14), 96, { color: ROSE });
  },
  back: (p, t) => {
    const v = span(t, 0.5, 2.2);
    p.stroke('#fdba74', 12, (c) => {
      c.moveTo(150, F - 250);
      c.lineTo(390, F - 250);
      c.arc(390, F - 205, 45, -Math.PI / 2, Math.PI / 2);
      c.lineTo(300, F - 160);
    });
    poly(p, '#fdba74', [[270, F - 160], [305, F - 185], [305, F - 135]]);
    who(p, mix(420, 170, v), F - (v > 0 && v < 1 ? hop(t, 9, 16) : 0), v < 1 ? 'happy' : 'joy', 'gold', { scale: 3 });
  },
  be: (p, t) => {
    p.ctx.save();
    p.ctx.setLineDash([4, 26]);
    p.ctx.lineDashOffset = -t * 40;
    p.stroke(BLUE, 12, (c) => c.arc(280, F - 100, 165, 0, Math.PI * 2));
    p.ctx.restore();
    who(p, 280, F, t < 1 ? 'happy' : 'joy', 'gold', { sy: 1 + 0.04 * Math.sin(t * 4) });
    p.pop(span(t, 1, 1.4), 280, F - 100, () => {
      p.star(95, F - 230, 28);
      p.star(465, F - 220, 34, ROSE);
    });
  },
  buy: (p, t) => {
    const v = span(t, 0.4, 1.4);
    who(p, 120, F, t < 1.6 ? 'happy' : 'joy');
    if (v > 0 && v < 1) {
      const x = mix(200, 420, v);
      const y = F - 130 - 120 * Math.sin(v * Math.PI);
      p.circle(x, y, 30, AMBER);
      p.text('$', x, y + 15, 42, { color: '#fff' });
    }
    const x = mix(420, 255, span(t, 1.6, 2.3));
    p.stroke(INK, 10, (c) => c.arc(x, F - 100, 34, Math.PI, 0));
    p.box(x - 62, F - 100, 124, 100, 14, '#f472a0');
  },
  cheer: (p, t) => {
    [-1, 1].forEach((side) => {
      const x = 280 + side * 190;
      p.stroke(GREY, 12, (c) => {
        c.moveTo(x, F);
        c.lineTo(x, F - 230);
      });
      const wave = 18 * Math.sin(t * 9 + side);
      poly(p, side < 0 ? YELLOW : '#f472a0', [[x, F - 230], [x + 80, F - 205 + wave], [x, F - 170]]);
    });
    who(p, 280, F - hop(t, 7, 50), 'joy');
    p.text('♪', 185, F - 230 - hop(t, 4, 24), 64, { color: ROSE });
  },
  clean: (p, t) => {
    const v = span(t, 0.3, 2.3);
    [0, 1, 2, 3].forEach((i) => {
      if (v < (i + 1) / 4.5) p.circle(300 + i * 62, F - 12 - (i % 2) * 14, 16, '#a8a29e');
    });
    who(p, 110, F, v < 1 ? 'happy' : 'joy', 'gold', { scale: 3 });
    const x = mix(270, 440, v) + 22 * Math.sin(t * 12) * (v < 1 ? 1 : 0);
    turned(p, x, F - 110, -24, () => {
      p.box(x - 9, F - 230, 18, 180, 8, WOOD);
      poly(p, YELLOW, [[x - 40, F - 60], [x + 40, F - 60], [x + 54, F], [x - 54, F]]);
    });
    p.pop(span(t, 2.3, 2.6), 390, F - 110, () => {
      p.star(350, F - 90, 34);
      p.star(450, F - 160, 24, ROSE);
    });
  },
  cover: (p, t) => {
    const v = span(t, 0.6, 1.5);
    [0, 1, 2, 3, 4, 5, 6].forEach((i) => {
      const x = 60 + i * 74;
      const y = F - 320 + ((t * 260 + i * 95) % 320);
      const blocked = v >= 1 && Math.abs(x - 280) < 165 && y > F - 250;
      if (!blocked) p.circle(x, y, 11, BLUE);
    });
    who(p, 280, F, v < 1 ? 'think' : 'joy', 'gold', { scale: 2.8 });
    const y = mix(F - 330, F - 185, v);
    p.stroke(INK, 10, (c) => {
      c.moveTo(280, y - 70);
      c.lineTo(280, y + 25);
    });
    p.ctx.fillStyle = '#fb7185';
    p.ctx.beginPath();
    p.ctx.arc(280, y, 165, Math.PI, 0);
    p.ctx.fill();
  },
  crack: (p, t) => {
    const hit = span(t, 0.4, 1.2);
    const open = span(t, 1.4, 2);
    who(p, 115, F, t < 1.2 ? 'think' : 'wow', 'gold', { scale: 3 });
    const shell = (top: boolean) => {
      p.ctx.save();
      p.ctx.beginPath();
      p.ctx.rect(260, top ? F - 260 : F - 85, 260, top ? 175 : 85);
      p.ctx.clip();
      p.ctx.fillStyle = '#fff';
      p.ctx.beginPath();
      p.ctx.ellipse(390, F - 85, 85, top ? 115 : 85, 0, 0, Math.PI * 2);
      p.ctx.fill();
      p.ctx.restore();
    };
    shell(false);
    turned(p, 475, F - 85, 32 * open, () => shell(true));
    if (hit >= 1) {
      p.stroke(WOOD, 8, (c) => {
        c.moveTo(308, F - 85);
        [338, 366, 394, 422, 450, 475].forEach((x, i) => c.lineTo(x, F - 85 + (i % 2 ? 14 : -18)));
      });
    }
    if (t > 1.2 && t < 1.7) p.star(320, F - 170, 30, ROSE);
  },
  draw: (p, t) => {
    const v = span(t, 0.4, 2.4);
    p.box(250, F - 270, 270, 240, 18, '#fff');
    who(p, 120, F, v < 1 ? 'think' : 'joy', 'gold', { scale: 3 });
    const at = (k: number): [number, number] => [280 + 210 * k, F - 150 - 60 * Math.sin(k * Math.PI * 2)];
    p.stroke(ROSE, 10, (c) => {
      c.moveTo(...at(0));
      for (let k = 0.05; k <= v; k += 0.05) c.lineTo(...at(k));
    });
    const [x, y] = at(v);
    turned(p, x, y, 35, () => {
      p.box(x - 11, y - 118, 22, 90, 8, BLUE);
      poly(p, '#fcd9b8', [[x - 11, y - 28], [x + 11, y - 28], [x, y]]);
    });
  },
  fit: (p, t) => {
    const v = span(t, 0.6, 1.7);
    p.box(300, F - 190, 200, 190, 18, GREY);
    p.box(355, F - 190, 90, 90, 8, '#fff');
    square(p, 400, mix(F - 320, F - 147, v), 82);
    who(p, 135, F, v < 1 ? 'think' : 'joy', 'gold', { scale: 3 });
    p.pop(span(t, 1.7, 2), 400, F - 250, () => {
      p.star(320, F - 240, 26, ROSE);
      p.star(470, F - 255, 34);
    });
  },
  hand: (p, t) => {
    const x = mix(215, 345, span(t, 0.5, 1.7));
    who(p, 105, F, 'happy', 'warm', { scale: 3 });
    who(p, 455, F, t < 1.7 ? 'happy' : 'joy', 'blue', { scale: 3 });
    arm(p, 150, F - 80, x - 30, F - 80);
    arm(p, 410, F - 80, Math.max(x + 30, 340), F - 80, 'blue');
    p.box(x - 40, F - 165, 80, 70, 14, YELLOW);
    p.box(x - 6, F - 165, 12, 70, 4, ROSE);
  },
  kick: (p, t) => {
    const swing = span(t, 0.3, 0.8);
    const v = span(t, 0.8, 2.2);
    who(p, mix(105, 165, swing), F, v > 0 ? 'joy' : 'think', 'warm', { rotate: mix(0, -18, swing) });
    const x = mix(285, 505, v);
    const y = F - 36 - 230 * v;
    if (v > 0) [0.3, 0.55].forEach((k) => v > k && p.circle(mix(285, 505, k), F - 36 - 230 * k, 9, BLUE));
    p.circle(x, y, 36, '#fff');
    p.circle(x, y, 13, INK);
  },
  lay: (p, t) => {
    const v = span(t, 0.4, 2);
    p.box(260, F - 95, 260, 26, 12, WOOD);
    p.box(286, F - 72, 22, 72, 6, WOOD);
    p.box(472, F - 72, 22, 72, 6, WOOD);
    who(p, 110, F, v < 1 ? 'happy' : 'joy');
    const deg = mix(-90, 0, v);
    turned(p, 395, mix(F - 260, F - 110, v), deg, () => p.box(325, mix(F - 260, F - 110, v) - 15, 140, 30, 14, BLUE));
  },
  live: (p, t) => {
    poly(p, '#fb7185', [[230, F - 190], [375, F - 300], [520, F - 190]]);
    p.box(250, F - 195, 250, 195, 10, '#fff');
    who(p, 375, F - 6, 'joy', 'warm', { scale: 2.6, sy: 1 + 0.05 * Math.sin(t * 5) });
    p.circle(90, F - 260, 42 + 4 * Math.sin(t * 4), AMBER);
    p.stroke('#22c55e', 10, (c) => {
      c.moveTo(130, F);
      c.lineTo(130, F - mix(20, 120, span(t, 0.3, 2.4)));
    });
    p.circle(130, F - mix(20, 120, span(t, 0.3, 2.4)), mix(8, 30, span(t, 0.3, 2.4)), '#4ade80');
  },
  opt: (p, t) => {
    const v = span(t, 1.2, 1.9);
    who(p, 110, F, v < 1 ? 'think' : 'joy', 'gold', { scale: 3 });
    const pointed = t < 1.2 ? (Math.floor(t * 4) % 2 ? 430 : 290) : mix(290, 430, v);
    square(p, 290, F - 55, 100, GREY);
    square(p, 430, F - 55 - 30 * v, 100, '#f472a0');
    poly(p, AMBER, [[pointed - 28, F - 220], [pointed + 28, F - 220], [pointed, F - 180]]);
    p.pop(span(t, 1.9, 2.2), 430, F - 250, () => p.star(430, F - 265, 32, ROSE));
  },
  point: (p, t) => {
    const v = span(t, 0.7, 1.5);
    who(p, 110, F, v < 1 ? 'think' : 'joy', 'gold', { scale: 3 });
    [88, 60, 32].forEach((r, i) => p.circle(450, F - 140, r, i % 2 ? '#fff' : '#fb7185'));
    arm(p, 160, F - 100, mix(185, 320, v), mix(F - 90, F - 140, v));
    p.pop(v, 360, F - 140, () => p.arrow(350, F - 140, 425, F - 140, INK, 12));
  },
  pop: (p, t) => {
    const out = span(t, 1, 1.3);
    const rise = Math.sin(Math.min(1, Math.max(0, (t - 1) / 1.2)) * Math.PI);
    if (out > 0) who(p, 280, F - 90 - 100 * rise - 40 * span(t, 1.6, 2.2), 'joy', 'warm', { scale: 3 });
    p.box(170, F - 120, 220, 120, 16, WOOD);
    if (out <= 0) p.box(160, F - 140 - (t > 0.5 ? hop(t, 20, 10) : 0), 240, 30, 12, '#a16207');
    p.pop(out, 280, F - 210, () => {
      p.star(130, F - 220, 30, ROSE);
      p.star(440, F - 250, 36);
    });
  },
  print: (p, t) => {
    const v = span(t, 0.5, 2.2);
    who(p, 110, F, v < 1 ? 'happy' : 'joy', 'gold', { scale: 3 });
    p.box(320, F - 250, 120, 90, 8, '#fff');
    p.box(280, F - 180, 200, 100, 20, '#64748b');
    p.circle(450, F - 140, 10, v < 1 && Math.floor(t * 6) % 2 ? GREY : '#4ade80');
    const height = 110 * v;
    p.box(320, F - 92, 120, height, 8, '#fff');
    [0, 1, 2].forEach((i) => height > 30 + i * 28 && p.box(340, F - 92 + 20 + i * 28, 80, 9, 4, GREY));
  },
  sign: (p, t) => {
    const v = span(t, 0.5, 2.3);
    p.box(260, F - 270, 250, 260, 18, '#fff');
    [0, 1, 2].forEach((i) => p.box(290, F - 230 + i * 40, 190, 12, 6, '#cbd5e1'));
    who(p, 120, F, v < 1 ? 'happy' : 'joy', 'gold', { scale: 3 });
    const at = (k: number): [number, number] => [295 + 175 * k, F - 65 + 24 * Math.sin(k * Math.PI * 6)];
    p.stroke(BLUE, 9, (c) => {
      c.moveTo(...at(0));
      for (let k = 0.02; k <= v; k += 0.02) c.lineTo(...at(k));
    });
    const [x, y] = at(v);
    turned(p, x, y, 35, () => {
      p.box(x - 10, y - 110, 20, 86, 8, ROSE);
      poly(p, '#fcd9b8', [[x - 10, y - 24], [x + 10, y - 24], [x, y]]);
    });
  },
  sit: (p, t) => {
    const v = span(t, 0.5, 1.5);
    p.box(290, F - 260, 28, 260, 10, WOOD);
    p.box(290, F - 90, 210, 30, 12, WOOD);
    p.box(462, F - 62, 24, 62, 8, WOOD);
    who(p, mix(130, 405, v), mix(F, F - 86, v) - 110 * Math.sin(v * Math.PI), v < 1 ? 'happy' : 'joy', 'gold', {
      scale: 3,
      sy: t > 1.5 && t < 1.8 ? 0.85 : 1,
    });
  },
  sleep: (p, t) => {
    const asleep = t > 0.9;
    p.box(80, F - 30, 400, 44, 22, '#fff');
    who(p, 250, F - 16, asleep ? 'happy' : 'think', 'blue', { rotate: -16 * span(t, 0.4, 0.9), sy: 1 + 0.04 * Math.sin(t * 3) });
    p.circle(480, F - 275, 40, AMBER);
    p.circle(498, F - 287, 36, '#e0f2fe');
    if (asleep) {
      [0, 1].forEach((i) => {
        const k = (t * 0.6 + i * 0.5) % 1;
        p.text('z', 350 + 90 * k, F - 130 - 110 * k, 44 + 30 * k, { color: INK });
      });
    }
  },
  snap: (p, t) => {
    const bend = span(t, 0.4, 1.3);
    const apart = span(t, 1.3, 1.7);
    who(p, 110, F, t < 1.3 ? 'think' : 'wow', 'gold', { scale: 3 });
    const y = F - 130;
    if (t < 1.3) {
      p.stroke(WOOD, 26, (c) => {
        c.moveTo(260, y);
        c.quadraticCurveTo(380, y - 110 * bend, 500, y);
      });
      return;
    }
    turned(p, 320, y, -28 * apart, () => p.box(250, y - 13, 125, 26, 8, WOOD));
    turned(p, 440, y, 28 * apart, () => p.box(385, y - 13, 125, 26, 8, WOOD));
    p.pop(apart, 380, y - 70, () => {
      p.star(380, y - 75, 40, ROSE);
      p.text('！', 380, y - 130, 70, { color: ROSE });
    });
  },
  tell: (p, t) => {
    who(p, 120, F, t < 2.4 && Math.sin(t * 12) > 0 ? 'joy' : 'happy', 'gold', { scale: 3 });
    who(p, 440, F, t < 1.6 ? 'think' : 'wow', 'blue', { scale: 3 });
    const x = mix(190, 370, span(t, 0.7, 1.6));
    p.pop(span(t, 0.3, 0.7), x, F - 240, () => {
      p.box(x - 80, F - 290, 160, 95, 44, '#fff');
      [-1, 0, 1].forEach((i) => p.circle(x + i * 38, F - 242, 12, ROSE));
    });
  },
  wander: (p, t) => {
    const path = (k: number): [number, number] => [90 + 380 * k, F - 40 - 110 * Math.abs(Math.sin(k * Math.PI * 1.7))];
    const v = span(t, 0.2, 2.8);
    for (let k = 0; k < v - 0.06; k += 0.07) p.circle(...path(k), 9, '#fdba74');
    const [x, y] = path(v);
    who(p, x, y + 30, 'happy', 'gold', { scale: 2.6, rotate: 8 * Math.sin(t * 5) });
    p.text('？', 470, F - 250 - hop(t, 3, 20), 90, { color: ROSE });
  },
  wash: (p, t) => {
    const v = span(t, 0.5, 2.2);
    who(p, 280, F, v < 1 ? 'happy' : 'joy', 'blue');
    if (v < 1) {
      // 汚れは、顔を避けて付ける
      [[195, F - 45], [368, F - 60], [305, F - 160]].forEach(([x, y]) => p.circle(x, y, 17 * (1 - v), '#a16207'));
      [0, 1, 2, 3, 4, 5, 6].forEach((i) => {
        const r = 16 + (i % 3) * 7;
        p.circle(140 + i * 47, F - 30 - ((t * 110 + i * 53) % 230), r, '#fff');
      });
      return;
    }
    p.pop(span(t, 2.2, 2.5), 280, F - 100, () => {
      p.star(130, F - 200, 34);
      p.star(430, F - 230, 28, ROSE);
    });
  },
  wear: (p, t) => {
    const hat = span(t, 0.3, 1.1);
    const scarf = span(t, 1.2, 2);
    who(p, 280, F, scarf < 1 ? 'happy' : 'joy', 'gold');
    const top = mix(F - 330, F - 178, hat);
    poly(p, BLUE, [[215, top], [280, top - 80], [345, top]]);
    p.circle(280, top - 82, 17, '#fff');
    if (scarf > 0) {
      const x = mix(-80, 190, scarf);
      // 口にかからない高さに巻く
      p.box(x, F - 26, 180, 26, 13, '#ef4444');
      p.box(x + 135, F - 16, 30, 42, 10, '#ef4444');
    }
  },
  write: (p, t) => {
    const v = span(t, 0.4, 2.5);
    p.box(260, F - 270, 250, 260, 18, '#fff');
    who(p, 120, F, v < 1 ? 'think' : 'joy', 'gold', { scale: 3 });
    const row = Math.min(3, Math.floor(v * 4));
    const part = v >= 1 ? 1 : v * 4 - row;
    [0, 1, 2, 3].forEach((i) => {
      const width = i < row ? 190 : i === row ? 190 * part : 0;
      if (width > 8) p.box(290, F - 230 + i * 52, width, 14, 7, GREY);
    });
    const x = 290 + 190 * part;
    const y = F - 222 + row * 52;
    turned(p, x, y, 35, () => {
      p.box(x - 10, y - 110, 20, 86, 8, BLUE);
      poly(p, '#fcd9b8', [[x - 10, y - 24], [x + 10, y - 24], [x, y]]);
    });
  },
  act: (p, t) => {
    const v = span(t, 0.3, 1.2);
    poly(p, '#fde68a', [[235, F - 300], [325, F - 300], [440, F + 20], [120, F + 20]]);
    p.box(20, F - 300, mix(160, 70, v), 320, 14, '#ef4444');
    p.box(540 - mix(160, 70, v), F - 300, mix(160, 70, v), 320, 14, '#ef4444');
    who(p, 280, F - (t > 1.4 ? hop(t, 6, 26) : 0), v < 1 ? 'think' : 'joy', 'gold', { rotate: t > 1.4 ? 10 * Math.sin(t * 6) : 0 });
  },
  adapt: (p, t) => {
    const v = span(t, 0.6, 2);
    p.box(20, F - 250, 260, 270, 24, '#fde68a');
    p.box(290, F - 250, 250, 270, 24, '#bfdbfe');
    who(p, mix(140, 415, v), F - (v > 0 && v < 1 ? hop(t, 9, 20) : 0), v < 1 ? 'think' : 'joy', v < 0.6 ? 'gold' : 'blue');
    if (v >= 1) p.pop(span(t, 2, 2.3), 500, F - 210, () => p.star(500, F - 210, 34));
  },
  belong: (p, t) => {
    const v = span(t, 0.4, 1.9);
    p.ctx.save();
    p.ctx.setLineDash([16, 14]);
    p.stroke(BLUE, 9, (c) => c.ellipse(345, F - 65, 200, 130, 0, 0, Math.PI * 2));
    p.ctx.restore();
    who(p, 240, F, v < 1 ? 'happy' : 'joy', 'blue', { scale: 2.2 });
    who(p, 465, F, v < 1 ? 'happy' : 'joy', 'blue', { scale: 2.2 });
    who(p, mix(70, 352, v), F + 30 - (v < 1 ? hop(t, 9, 20) : 0), v < 1 ? 'think' : 'joy', 'warm', { scale: 2.4 });
  },
  bend: (p, t) => {
    const v = span(t, 0.6, 2);
    p.stroke(WOOD, 26, (c) => {
      c.moveTo(400, F);
      c.quadraticCurveTo(400, F - 230, mix(400, 520, v), mix(F - 290, F - 180, v));
    });
    who(p, 170, F, v < 1 ? 'happy' : 'joy', 'gold', { rotate: 34 * v });
  },
  compare: (p, t) => {
    const v = span(t, 0.4, 1.8);
    who(p, 120, F, v < 1 ? 'think' : 'joy', 'blue');
    p.box(300, F - 40 - 80 * v, 80, 40 + 80 * v, 14, '#f472b6');
    p.box(420, F - 40 - 190 * v, 80, 40 + 190 * v, 14, '#4ade80');
  },
  decide: (p, t) => {
    const v = span(t, 1.2, 1.7);
    p.box(382, F - 290, 24, 290, 8, '#92400e');
    poly(p, v > 0 ? '#4ade80' : GREY, [[290, F - 280], [470, F - 280], [510, F - 245], [470, F - 210], [290, F - 210]]);
    poly(p, GREY, [[500, F - 185], [320, F - 185], [280, F - 150], [320, F - 115], [500, F - 115]]);
    who(p, 120, F, v < 1 ? 'think' : 'joy', 'gold', { rotate: v < 1 ? 7 * Math.sin(t * 7) : 0 });
    p.pop(v, 390, F - 245, () => p.text('✓', 390, F - 222, 80, { color: '#fff' }));
  },
  divide: (p, t) => {
    const cut = span(t, 0.4, 1.3);
    const v = span(t, 1.4, 2.2);
    who(p, 110, F, v < 1 ? 'think' : 'joy', 'gold', { scale: 3 });
    p.box(268 - 34 * v, F - 150, 112, 150, 14, '#a78bfa');
    p.box(380 + 34 * v, F - 150, 112, 150, 14, '#f472b6');
    if (v < 1) p.stroke(INK, 8, (c) => {
      c.moveTo(380, F - 230);
      c.lineTo(380, F - 230 + 250 * cut);
    });
  },
  face: (p, t) => {
    const v = span(t, 0.5, 1.6);
    p.box(330, F - 290, 180, 290, 80, WOOD);
    p.box(348, F - 272, 144, 254, 64, '#e0f2fe');
    who(p, 420, F - 30, v < 1 ? 'think' : 'joy', 'gold', { scale: 2.2, rotate: -10 * v });
    who(p, mix(90, 190, v), F, v < 1 ? 'think' : 'joy', 'gold', { rotate: 10 * v });
  },
  feel: (p, t) => {
    who(p, 280, F - hop(t, 3, 12), t < 0.8 ? 'happy' : 'joy', 'warm');
    [[100, F - 130], [460, F - 150], [180, F - 270], [390, F - 275]].forEach(([x, y], i) => {
      const v = span(t, 0.4 + i * 0.4, 0.9 + i * 0.4);
      p.pop(v, x, y, () => p.text('♥', x, y + 24 - 8 * Math.sin(t * 4 + i), 76, { color: ROSE }));
    });
  },
  lead: (p, t) => {
    const x = mix(280, 400, span(t, 0.3, 2.5));
    p.stroke(INK, 10, (c) => {
      c.moveTo(x + 75, F);
      c.lineTo(x + 75, F - 230);
    });
    poly(p, '#fb7185', [[x + 75, F - 230], [x + 135, F - 205], [x + 75, F - 180]]);
    who(p, x - 240, F - hop(t + 0.4, 9, 18), 'happy', 'warm', { scale: 1.8 });
    who(p, x - 135, F - hop(t + 0.2, 9, 18), 'happy', 'blue', { scale: 2 });
    who(p, x, F - hop(t, 9, 18), 'joy', 'gold', { scale: 2.6 });
  },
  lie: (p, t) => {
    const v = span(t, 0.5, 1.6);
    p.box(120, F - 20, 380, 50, 22, '#fff');
    p.box(140, F - 52, 90, 34, 16, '#bae6fd');
    who(p, 320, F - 14, v < 1 ? 'think' : 'joy', 'blue', { sx: 1 + 0.3 * v, sy: 1 - 0.38 * v });
    ['z', 'z', 'z'].forEach((z, i) => p.pop(span(t, 1.7 + i * 0.3, 2 + i * 0.3), 400 + i * 45, F - 170 - i * 45, () => p.text(z, 400 + i * 45, F - 170 - i * 45, 44 + i * 14, { color: INK })));
  },
  pair: (p, t) => {
    const v = span(t, 0.5, 1.8);
    const sock = (x: number, y: number) => {
      p.box(x - 30, y - 130, 60, 130, 16, '#f472b6');
      p.box(x - 30, y - 34, 98, 54, 24, '#f472b6');
      p.box(x - 30, y - 108, 60, 14, 7, '#fff');
    };
    who(p, 90, F, v < 1 ? 'think' : 'joy', 'gold', { scale: 2.8 });
    sock(mix(230, 290, v), F - 40);
    sock(mix(480, 400, v), F - 40);
    p.pop(span(t, 1.9, 2.2), 380, F - 230, () => p.text('♥', 380, F - 205, 72, { color: ROSE }));
  },
  remind: (p, t) => {
    const ringing = t > 0.6;
    who(p, 160, F, ringing ? 'wow' : 'think', 'gold');
    turned(p, 410, F - 250, ringing ? 18 * Math.sin(t * 14) : 0, () => {
      poly(p, AMBER, [[350, F - 160], [375, F - 250], [410, F - 270], [445, F - 250], [470, F - 160]]);
      p.circle(410, F - 140, 18, '#b45309');
    });
    if (ringing) {
      waves(p, 455, F - 200, 1, t, 0.6);
      waves(p, 365, F - 200, -1, t, 0.6);
    }
  },
  settle: (p, t) => {
    const v = span(t, 0.3, 1.6);
    p.box(150, F - 26, 260, 56, 28, '#a78bfa');
    who(p, 280, mix(F - 190, F - 10, v), v < 1 ? 'happy' : 'joy', 'gold', { sx: 1 + 0.08 * span(t, 1.6, 2), sy: 1 - 0.12 * span(t, 1.6, 2) });
  },
  slip: (p, t) => {
    const v = span(t, 0.8, 2);
    p.box(150, F - 8, 370, 34, 17, '#bae6fd');
    who(p, mix(110, 420, span(t, 0.2, 2)), F, v > 0 ? 'wow' : 'happy', 'blue', { rotate: -30 * v });
    if (v > 0) [0, 1, 2].forEach((i) => p.box(100 + i * 18, F - 130 + i * 36, 70, 12, 6, BLUE));
  },
  split: (p, t) => {
    const v = span(t, 1, 1.7);
    who(p, 100, F, v > 0 ? 'wow' : 'think', 'gold', { scale: 3 });
    turned(p, 350, F, -14 * v, () => poly(p, WOOD, [[260, F - 180], [370, F - 180], [345, F - 135], [378, F - 95], [345, F - 55], [370, F], [260, F]]));
    turned(p, 420, F, 14 * v, () => poly(p, WOOD, [[372, F - 180], [490, F - 180], [490, F], [372, F], [347, F - 55], [380, F - 95], [347, F - 135]]));
    p.pop(span(t, 1, 1.4), 370, F - 250, () => p.star(370, F - 250, 48));
  },
};

const PARTICLES: Record<string, Motion> = {
  about: (p, t) => {
    who(p, 280, F - 10, 'think');
    [0, 1, 2, 3, 4].forEach((i) => {
      const angle = t * 1.6 + (i * Math.PI * 2) / 5;
      p.star(280 + 190 * Math.cos(angle), F - 100 + 110 * Math.sin(angle), 28, i % 2 ? '#fb7185' : AMBER);
    });
  },
  across: (p, t) => {
    const v = span(t, 0.4, 2.3);
    poly(p, '#93c5fd', [[235, F - 200], [325, F - 200], [400, F + 60], [160, F + 60]]);
    p.arrow(100, F + 35, 440, F + 35, '#fdba74', 10);
    who(p, mix(100, 460, v), F - (v < 1 ? hop(t, 9, 20) : 0), v < 1 ? 'wow' : 'joy', 'gold');
  },
  after: (p, t) => {
    const v = span(t, 0.3, 2.3);
    who(p, mix(300, 475, v), F - hop(t, 9, 20), 'happy', 'blue', { scale: 2.8 });
    who(p, mix(90, 295, v), F - hop(t + 0.2, 9, 20), 'joy', 'gold');
  },
  along: (p, t) => {
    const road = (x: number) => F - 30 * Math.sin(x / 70);
    p.stroke(GREY, 22, (c) => {
      c.moveTo(20, road(20) + 20);
      for (let x = 40; x <= 540; x += 20) c.lineTo(x, road(x) + 20);
    });
    const x = mix(100, 455, span(t, 0.3, 2.4));
    who(p, x, road(x) + 8, 'joy', 'gold');
  },
  apart: (p, t) => {
    const v = span(t, 0.5, 1.8);
    who(p, mix(205, 100, v), F, v > 0.3 ? 'wow' : 'happy', 'gold', { scale: 3 });
    who(p, mix(355, 460, v), F, v > 0.3 ? 'wow' : 'happy', 'blue', { scale: 3 });
    if (v <= 0) return;
    p.arrow(250, F - 80, 250 - 40 * v, F - 80, ROSE, 12);
    p.arrow(310, F - 80, 310 + 40 * v, F - 80, ROSE, 12);
  },
  aside: (p, t) => {
    const v = span(t, 0.6, 1.8);
    const x = mix(300, 465, v);
    p.stroke('#fdba74', 10, (c) => {
      c.moveTo(280, F - 110);
      c.quadraticCurveTo(370, F - 220, 450, F - 130);
    });
    who(p, 130, F, v < 1 ? 'happy' : 'joy', 'gold');
    arm(p, 180, F - 90, x - 65, F - 55);
    thing(p, x, F - 50, 36);
  },
  at: (p, t) => {
    const v = span(t, 0.7, 1.4);
    who(p, 100, F, v < 1 ? 'think' : 'joy', 'gold');
    [90, 62, 34].forEach((r, i) => p.circle(450, F - 130, r, i % 2 ? '#fff' : '#fb7185'));
    p.arrow(190, F - 130, mix(230, 425, v), F - 130, INK, 12);
  },
  behind: (p, t) => {
    const v = span(t, 0.4, 2);
    who(p, mix(110, 350, v), F - 30, v < 1 ? 'happy' : 'joy', 'gold');
    p.box(270, F - 135, 210, 165, 18, GREY);
  },
  by: (p, t) => {
    const v = span(t, 0.4, 1.8);
    p.box(345, F - 210, 130, 210, 20, GREY);
    who(p, mix(90, 262, v), F - (v < 1 ? hop(t, 9, 18) : 0), v < 1 ? 'happy' : 'joy', 'gold', { rotate: v < 1 ? 0 : 6 });
  },
  from: (p, t) => {
    const v = span(t, 0.5, 2.2);
    poly(p, '#fb7185', [[40, F - 150], [115, F - 220], [190, F - 150]]);
    p.box(58, F - 152, 114, 152, 8, '#fff');
    p.circle(115, F + 35, 16, ROSE);
    p.arrow(115, F + 35, mix(140, 460, v), F + 35, ROSE, 12);
    who(p, mix(135, 450, v), F - (v < 1 ? hop(t, 9, 20) : 0), v < 1 ? 'happy' : 'joy', 'gold');
  },
  into: (p, t) => {
    const v = span(t, 0.5, 2);
    p.box(330, F - 240, 170, 240, 60, '#334155');
    p.arrow(90, F + 35, 390, F + 35, '#fdba74', 10);
    who(p, mix(110, 415, v), F - (v < 1 ? hop(t, 9, 20) : 0), v < 1 ? 'wow' : 'joy', 'gold', { scale: mix(3.4, 2.6, v) });
  },
  of: (p, t) => {
    const v = span(t, 0.6, 1.7);
    const slice = (x: number, y: number, from: number, to: number, color: string) => {
      p.ctx.fillStyle = color;
      p.ctx.beginPath();
      p.ctx.moveTo(x, y);
      p.ctx.arc(x, y, 115, from, to);
      p.ctx.fill();
    };
    who(p, 95, F, v < 1 ? 'think' : 'joy', 'gold', { scale: 3 });
    slice(325, F - 115, Math.PI / 6, Math.PI * 1.8, AMBER);
    slice(325 + 55 * v, F - 115 - 22 * v, -Math.PI / 5, Math.PI / 6, '#fb7185');
  },
  past: (p, t) => {
    const v = span(t, 0.4, 2.4);
    p.stroke(INK, 12, (c) => {
      c.moveTo(280, F);
      c.lineTo(280, F - 230);
    });
    p.box(280, F - 230, 100, 66, 10, '#fb7185');
    p.arrow(90, F + 35, 450, F + 35, '#fdba74', 10);
    who(p, mix(90, 470, v), F - (v < 1 ? hop(t, 9, 20) : 0), 'joy', 'gold');
  },
  together: (p, t) => {
    const v = span(t, 0.4, 1.7);
    who(p, mix(90, 200, v), F - (v < 1 ? hop(t, 9, 20) : 0), 'joy', 'gold', { scale: 3 });
    who(p, mix(470, 360, v), F - (v < 1 ? hop(t, 9, 20) : 0), 'joy', 'blue', { scale: 3 });
    p.pop(span(t, 1.7, 2), 280, F - 200, () => p.star(280, F - 200, 44));
  },
  with: (p, t) => {
    const x = mix(130, 290, span(t, 0.3, 2.4));
    who(p, x + 135, F - hop(t, 7, 16), 'joy', 'blue', { scale: 3 });
    who(p, x, F - hop(t, 7, 16), 'joy', 'gold', { scale: 3 });
  },
  without: (p, t) => {
    who(p, 160, F - hop(t, 5, 12), 'think', 'gold');
    p.ctx.save();
    p.ctx.setLineDash([18, 16]);
    p.stroke(GREY, 9, (c) => c.roundRect(330, F - 160, 160, 130, 20));
    p.ctx.restore();
    p.pop(span(t, 0.8, 1.2), 410, F - 95, () => p.text('×', 410, F - 55, 120, { color: ROSE }));
  },
  against: (p, t) => {
    const push = span(t, 0.4, 1.2);
    p.box(400, F - 260, 80, 260, 14, GREY);
    who(p, mix(110, 325, push) + (push >= 1 ? 6 * Math.sin(t * 16) : 0), F, 'think', 'blue', { rotate: 20 * push });
    if (push >= 1) p.pop(span(t, 1.2, 1.5), 380, F - 200, () => p.star(380, F - 200, 34));
  },
  home: (p, t) => {
    const v = span(t, 0.4, 2.3);
    poly(p, '#fb7185', [[340, F - 170], [440, F - 270], [540, F - 170]]);
    p.box(360, F - 172, 160, 172, 10, '#fdba74');
    p.box(412, F - 100, 56, 100, 8, '#92400e');
    p.arrow(70, F + 35, 440, F + 35, '#fdba74', 10);
    who(p, mix(90, 430, v), F - (v < 1 ? hop(t, 9, 22) : 0), v < 1 ? 'happy' : 'joy', 'gold', { scale: mix(3.4, 2, v) });
  },
  like: (p, t) => {
    const v = span(t, 0.6, 1.6);
    const tilt = 12 * Math.sin(t * 5);
    who(p, 140, F, 'joy', 'blue', { rotate: tilt, scale: 3 });
    who(p, 420, F, v < 1 ? 'think' : 'joy', 'warm', { rotate: tilt * v, scale: 3 });
    p.pop(v, 280, F - 110, () => p.text('≈', 280, F - 80, 100, { color: ROSE }));
  },
};

/** 動画の解説の動きが、そのまま意味に合う副詞/前置詞 */
const FROM_REEL = ['ahead', 'around', 'away', 'back', 'down', 'for', 'forward', 'in', 'off', 'on', 'out', 'over', 'through', 'to', 'up'];

const fromReel = (particle: string): Motion => (p, t) => {
  const pose = particleStage(p, particle, STAGE_WIDTH / 2, F, 0.95, t);
  if (pose.scale > 0) p.sprite(art.mochi(pose.stuck ? 'joy' : 'wow', 'gold'), pose.x, pose.y, { scale: pose.scale });
};

/** その語の動き。用意していない語は null（ページでは、今までのイラストを出す） */
export function wordMotion(kind: 'verbs' | 'particles', word: string): Motion | null {
  if (kind === 'verbs') return Object.hasOwn(VERBS, word) ? VERBS[word] : null;
  if (Object.hasOwn(PARTICLES, word)) return PARTICLES[word];
  return FROM_REEL.includes(word) ? fromReel(word) : null;
}
