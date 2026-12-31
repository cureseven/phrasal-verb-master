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
