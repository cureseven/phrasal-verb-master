/** 動画に出す絵。挿絵と同じ形（ボブの女の子とキャラクター）を SVG の部品にする */

export interface Sprite {
  svg: string;
  width: number;
  height: number;
  /** 絵の中の基準点（人物とキャラクターは足もとの中心） */
  anchorX: number;
  anchorY: number;
  /** 大きく描いてもぼやけないように、この倍率で画像にする */
  resolution: number;
}

const INK = '#4a2416';
const MOCHI_INK = '#7c2d12';

const path = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const ellipse = (cx: number, cy: number, rx: number, ry: number, fill: string, extra = '') =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const circle = (cx: number, cy: number, r: number, fill: string, extra = '') =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`;
const rect = (x: number, y: number, width: number, height: number, fill: string, rx: number, extra = '') =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${rx}" fill="${fill}" ${extra}/>`;
const line = (d: string, stroke: string, width: number, extra = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const gradient = (id: string, from: string, to: string) =>
  `<linearGradient id="${id}" x1="0.2" y1="0" x2="0.8" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;

function sprite(
  [minX, minY, width, height]: [number, number, number, number],
  [anchorX, anchorY]: [number, number],
  resolution: number,
  inner: string
): Sprite {
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${width} ${height}" width="${width * resolution}" height="${height * resolution}">${inner}</svg>`,
    width,
    height,
    anchorX: anchorX - minX,
    anchorY: anchorY - minY,
    resolution,
  };
}

// ---- 女の子 -----------------------------------------------------------

export type Mood = 'happy' | 'joy' | 'calm' | 'think' | 'worry' | 'sad' | 'wow';
export type Arm = 'down' | 'up' | 'out' | 'chin' | 'point' | 'table';

const ARMS: Record<Arm, [number, number]> = {
  down: [141, 230], up: [132, 150], out: [118, 196], chin: [186, 182], point: [108, 176], table: [160, 232],
};

const HEAD = 'M134 121C134 80 162 58 200 58C238 58 266 80 266 121C266 158 240 179 200 179C160 179 134 158 134 121Z';

/** 主人公の服の色。動画ごとに順番に変える。緑は友だちの服なので入れない */
export const OUTFITS = ['blue', 'pink', 'purple', 'yellow', 'red'] as const;
export type Outfit = (typeof OUTFITS)[number];

const TOPS: Record<Outfit | 'mint', { top: [string, string]; arm: string }> = {
  blue: { top: ['#bae6fd', '#3b9fe6'], arm: '#4aa8e8' },
  pink: { top: ['#fbcfe8', '#ec4899'], arm: '#f06cab' },
  purple: { top: ['#ddd6fe', '#8b5cf6'], arm: '#9d74f7' },
  yellow: { top: ['#fde68a', '#f59e0b'], arm: '#f7ad23' },
  red: { top: ['#fecaca', '#ef4444'], arm: '#f26161' },
  mint: { top: ['#a7f3d0', '#10b981'], arm: '#2cc08d' },
};

const HAIR = { main: ['#6b4433', '#2e1b14'], friend: ['#c2643a', '#8a3b1e'] } as const;

function hair(style: 'bob' | 'pony') {
  const fill = 'url(#hair)';
  const shine = ellipse(166, 70, 17, 7, '#fff', 'opacity="0.22" transform="rotate(-28 166 70)"');
  if (style === 'pony') {
    return {
      back:
        path('M250 70C290 62 318 92 312 132C308 164 320 182 298 200C276 196 268 172 274 146C280 118 272 100 246 94Z', fill) +
        path('M128 114C128 70 158 46 200 46C242 46 272 70 272 114C272 140 264 156 252 164L148 164C136 156 128 140 128 114Z', fill),
      front: path('M132 122C128 76 158 50 200 50C244 50 272 78 268 122C262 108 250 96 236 90C216 104 180 108 160 104C150 108 140 114 132 122Z', fill) + shine,
    };
  }
  return {
    back: path('M122 112C122 66 156 42 200 42C244 42 278 66 278 112C278 146 286 170 268 182C252 190 236 182 232 172L168 172C164 182 148 190 132 182C114 170 122 146 122 112Z', fill),
    front: path('M132 126C128 78 158 48 200 48C242 48 272 78 268 126C262 110 254 100 244 94C224 104 178 108 150 100C142 108 136 116 132 126Z', fill) + shine,
  };
}

function face(mood: Mood) {
  const cx = 200;
  const cy = 128;
  const [left, right] = [cx - 21, cx + 21];
  const dot = (x: number, r = 5.2) => ellipse(x, cy, r, r + 0.4, INK);
  const up = (x: number) => line(`M${x - 7} ${cy + 3}Q${x} ${cy - 7} ${x + 7} ${cy + 3}`, INK, 4);
  const down = (x: number) => line(`M${x - 7} ${cy - 2}Q${x} ${cy + 7} ${x + 7} ${cy - 2}`, INK, 4);
  const smile = line(`M${cx - 9} ${cy + 15}Q${cx} ${cy + 25} ${cx + 9} ${cy + 15}`, INK, 4);
  const open = path(`M${cx - 10} ${cy + 13}Q${cx} ${cy + 35} ${cx + 10} ${cy + 13}Z`, INK) + ellipse(cx, cy + 21, 5, 3, '#fb7185');
  const brows = line(`M${left - 7} ${cy - 10}L${left + 6} ${cy - 15}`, INK, 4) + line(`M${right + 7} ${cy - 10}L${right - 6} ${cy - 15}`, INK, 4);
  const faces: Record<Mood, string> = {
    happy: dot(left) + dot(right) + smile,
    joy: up(left) + up(right) + open,
    calm: down(left) + down(right) + smile,
    think: dot(left) + dot(right) + line(`M${cx - 6} ${cy + 19}H${cx + 7}`, INK, 4),
    worry: dot(left) + dot(right) + line(`M${cx - 9} ${cy + 20}q4 -5 9 0t9 0`, INK, 4) + brows,
    sad: dot(left) + dot(right) + line(`M${cx - 8} ${cy + 22}Q${cx} ${cy + 13} ${cx + 8} ${cy + 22}`, INK, 4) + brows,
    wow: dot(left, 6.2) + dot(right, 6.2) + ellipse(cx, cy + 20, 6, 8, INK),
  };
  const blush = [cx - 36, cx + 36].map((x) => ellipse(x, cy + 14, 10, 6, '#fb7185', 'opacity="0.55"')).join('');
  return blush + faces[mood];
}

/** 女の子。wearing は主人公の服の色。friend は、髪型と服を変えた別の人 */
export function girl(mood: Mood, leftArm: Arm, rightArm: Arm, wearing: Outfit | 'friend'): Sprite {
  const person = wearing === 'friend' ? 'friend' : 'main';
  const look = { ...TOPS[wearing === 'friend' ? 'mint' : wearing], hair: HAIR[person] };
  const skin = 'url(#skin)';
  const { back, front } = hair(person === 'main' ? 'bob' : 'pony');
  const feet = ellipse(183, 262, 15, 9, '#5b4033') + ellipse(217, 262, 15, 9, '#5b4033');
  const body =
    path('M200 166C232 166 244 192 250 236C252 252 240 260 200 260C160 260 148 252 150 236C156 192 168 166 200 166Z', 'url(#top)') +
    ellipse(178, 198, 9, 16, '#fff', 'opacity="0.3" transform="rotate(20 178 198)"') +
    path('M178 168Q200 190 222 168Q212 178 200 178Q188 178 178 168Z', '#fff', 'opacity="0.75"');
  const limb = (pose: Arm, mirror: boolean) => {
    const [x, hy] = ARMS[pose];
    const [hx, sx] = mirror ? [400 - x, 230] : [x, 170];
    return line(`M${sx} 194Q${(sx + hx) / 2 + (mirror ? 14 : -14)} ${(194 + hy) / 2 + 8} ${hx} ${hy}`, look.arm, 19) + circle(hx, hy, 10, skin);
  };
  const arms: [Arm, boolean][] = [[leftArm, false], [rightArm, true]];
  // 下ろした腕は顔の後ろ、上げた腕は顔の前
  const low = arms.filter(([pose]) => pose === 'down').map(([pose, mirror]) => limb(pose, mirror)).join('');
  const high = arms.filter(([pose]) => pose !== 'down').map(([pose, mirror]) => limb(pose, mirror)).join('');
  const defs = `<defs>${gradient('top', look.top[0], look.top[1])}${gradient('hair', look.hair[0], look.hair[1])}${gradient('skin', '#ffe8d4', '#ffcda8')}</defs>`;
  return sprite([80, 30, 240, 250], [200, 268], 4, defs + back + feet + body + low + path(HEAD, skin) + face(mood) + front + high);
}

// ---- キャラクター -----------------------------------------------------

export type MochiMood = 'happy' | 'joy' | 'think' | 'sad' | 'wow';
export type MochiColor = 'warm' | 'gold' | 'blue';

const MOCHI_COLORS: Record<MochiColor, [string, string]> = {
  warm: ['#fda4af', '#f59e0b'], gold: ['#fde68a', '#f59e0b'], blue: ['#bae6fd', '#3b9fe6'],
};

export function mochi(mood: MochiMood, color: MochiColor = 'warm'): Sprite {
  const dot = (x: number, y: number, r = 2.4) => ellipse(x, y, r, r, MOCHI_INK);
  const stroke = (d: string) => line(d, MOCHI_INK, 2);
  const faces: Record<MochiMood, string> = {
    happy: dot(25, 40) + dot(39, 40) + stroke('M27 48Q32 52 37 48'),
    joy: stroke('M22 41Q25 36 28 41') + stroke('M36 41Q39 36 42 41') + path('M27 46Q32 56 37 46Z', MOCHI_INK),
    think: dot(27, 37) + dot(41, 37) + stroke('M28 49H36'),
    sad: dot(25, 42) + dot(39, 42) + stroke('M27 51Q32 46 37 51'),
    wow: dot(25, 40, 3) + dot(39, 40, 3) + ellipse(32, 49, 3, 3.6, MOCHI_INK),
  };
  const fill = 'url(#body)';
  const inner =
    `<defs>${gradient('body', ...MOCHI_COLORS[color])}</defs>` +
    ellipse(32, 60, 24, 3.4, '#000', 'opacity="0.08"') +
    path('M10 44C10 32 19 24 32 24C45 24 54 32 54 44C54 55 45 60 32 60C19 60 10 55 10 44Z', fill) +
    ellipse(32, 27, 15, 3.2, '#9a3412', 'opacity="0.18"') +
    path('M18 20C18 12 24 6 32 6C40 6 46 12 46 20C46 27 40 31 32 31C24 31 18 27 18 20Z', fill) +
    ellipse(26, 12, 6, 3.2, '#fff', 'opacity="0.4" transform="rotate(-20 26 12)"') +
    ellipse(22, 34, 7, 4, '#fff', 'opacity="0.3" transform="rotate(-20 22 34)"') +
    ellipse(22, 46, 4, 2.4, '#fb7185', 'opacity="0.6"') +
    ellipse(42, 46, 4, 2.4, '#fb7185', 'opacity="0.6"') +
    faces[mood];
  return sprite([0, 0, 64, 64], [32, 60], 8, inner);
}

// ---- 小道具（画面の座標そのままで描く大きさ） ---------------------------

const prop = (width: number, height: number, anchor: [number, number], inner: string, resolution = 1) =>
  sprite([0, 0, width, height], anchor, resolution, inner);

export const paper = () =>
  prop(214, 44, [107, 22], rect(2, 2, 210, 40, '#fff', 7) + line('M14 14H200M14 28H200', '#cbd5e1', 5), 2);

export const windowProp = (sky: string, orb: string) =>
  prop(276, 246, [8, 8], rect(0, 0, 276, 246, '#fff', 18) + rect(8, 8, 260, 230, sky, 12) + circle(195, 72, 18, orb) + rect(134, 8, 8, 230, '#fff', 0));

export const calendar = () =>
  prop(250, 210, [0, 0], rect(0, 0, 250, 210, '#fff', 24) + rect(0, 0, 250, 76, '#fb7185', 24));

export const desk = () => prop(1000, 300, [500, 0], rect(0, 0, 1000, 46, '#c2813f', 20) + rect(50, 40, 900, 260, '#e3a866', 8));

export const laptop = () =>
  prop(310, 112, [155, 94], rect(35, 0, 240, 94, '#cbd5e1', 16) + circle(155, 47, 14, '#fff') + rect(0, 94, 310, 18, '#94a3b8', 9), 2);

export const cup = () =>
  prop(130, 130, [55, 125], rect(20, 45, 70, 80, '#fff', 18) + line('M90 62q34 2 30 24t-30 16', '#fff', 14) + line('M42 32q-12 -14 0 -28M68 32q-12 -14 0 -28', '#d6a77a', 7), 2);

export const plant = () =>
  prop(
    160,
    220,
    [80, 215],
    [[58, 80, -32, '#86c98a'], [102, 80, 32, '#86c98a'], [74, 66, -8, '#5fae72'], [90, 68, 12, '#5fae72']]
      .map(([x, y, angle, color]) => ellipse(Number(x), Number(y), 22, 60, String(color), `transform="rotate(${angle} ${x} ${y})"`))
      .join('') + path('M32 130H128L112 215H48Z', '#e0895a'),
    2
  );

export const lamp = () =>
  prop(200, 300, [100, 0], line('M100 0V200', '#a16207', 8) + path('M30 260A70 70 0 0 1 170 260Z', '#f8b32c') + ellipse(100, 266, 30, 14, '#fff3a6'));

export const cloud = () =>
  prop(260, 140, [130, 90], ellipse(130, 90, 120, 46, '#fff') + circle(90, 60, 52, '#fff') + circle(165, 52, 50, '#fff'));
