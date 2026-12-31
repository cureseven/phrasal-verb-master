/** 動画の1コマを描くための道具 */
import type { Sprite } from '@/lib/reel/art';
import { parseRuby, stripRuby } from '@/lib/reel/script';

export const WIDTH = 1080;
export const HEIGHT = 1920;
export const INK = '#7c2d12';
export const ROSE = '#e11d68';
export const ORANGE = '#fb923c';
export const AMBER = '#f59e0b';

const FONT = '"Hiragino Maru Gothic ProN", "Hiragino Sans", sans-serif';

const BACKGROUNDS = {
  peach: ['#fed7aa', '#fff7ed'], sun: ['#fde68a', '#fffbeb'], sky: ['#bae6fd', '#f0f9ff'], rose: ['#fecdd3', '#fff1f2'],
  mint: ['#a7f3d0', '#ecfdf5'], lilac: ['#ddd6fe', '#f5f3ff'], dusk: ['#fbcfe8', '#fde9d9'], night: ['#312e81', '#6d6bd6'],
} as const;
export type Background = keyof typeof BACKGROUNDS;

export interface TextStyle {
  color?: string;
  /** 縁取りで太く見せる */
  heavy?: boolean;
  weight?: 'normal' | 'bold';
  /** これより広くなるときは、文字を小さくする */
  maxWidth?: number;
}

export interface Placement {
  scale: number;
  sx?: number;
  sy?: number;
  /** 度 */
  rotate?: number;
}

export function createPainter(ctx: CanvasRenderingContext2D, images: Map<string, HTMLImageElement>, missing: Set<string>) {
  const font = (size: number, weight: 'normal' | 'bold' = 'bold') => {
    ctx.font = `${weight} ${size}px ${FONT}`;
  };

  const width = (content: string, size: number, weight: 'normal' | 'bold' = 'bold') => {
    font(size, weight);
    return ctx.measureText(stripRuby(content)).width;
  };

  /** 絵の基準点を (x, y) に置く。まだ読み込んでいない絵は missing に入れて、描かない */
  const sprite = (art: Sprite, x: number, y: number, { scale, sx = 1, sy = 1, rotate = 0 }: Placement) => {
    const image = images.get(art.svg);
    if (!image) {
      missing.add(art.svg);
      return;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rotate * Math.PI) / 180);
    ctx.scale(scale * sx, scale * sy);
    ctx.drawImage(image, -art.anchorX, -art.anchorY, art.width, art.height);
    ctx.restore();
  };

  /** 中央ぞろえの文字。{漢字|かんじ} の所には、上にふりがなを振る。y はベースライン */
  const text = (content: string, x: number, y: number, size: number, style: TextStyle = {}) => {
    const { color = INK, heavy = false, weight = 'bold', maxWidth } = style;
    const full = width(content, size, weight);
    const fitted = maxWidth && full > maxWidth ? (size * maxWidth) / full : size;
    const draw = (value: string, left: number, baseline: number, pixels: number) => {
      font(pixels, weight);
      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      if (heavy) {
        ctx.strokeStyle = color;
        ctx.lineWidth = pixels * 0.05;
        ctx.lineJoin = 'round';
        ctx.strokeText(value, left, baseline);
      }
      ctx.fillText(value, left, baseline);
    };
    const left = x - width(content, fitted, weight) / 2;
    draw(stripRuby(content), left, y, fitted);
    let before = '';
    for (const { base, reading } of parseRuby(content)) {
      if (reading) {
        const center = left + width(before, fitted, weight) + width(base, fitted, weight) / 2;
        const small = fitted * 0.42;
        draw(reading, center - width(reading, small, weight) / 2, y - fitted * 0.96, small);
      }
      before += base;
    }
  };

  /** 幅に収まるように、単語の切れ目で折り返す。ふりがなの付いた語は分けない */
  const wrap = (content: string, size: number, maxWidth: number): string[] => {
    const words = parseRuby(content).flatMap(({ base, reading }) =>
      reading
        ? [`{${base}|${reading}}`]
        : Array.from(new Intl.Segmenter('ja', { granularity: 'word' }).segment(base), (part) => part.segment)
    );
    const fill = (pieces: string[]) =>
      pieces.reduce<string[]>((lines, piece) => {
        const current = lines.at(-1) ?? '';
        return current && width(current + piece, size) > maxWidth ? [...lines, piece] : [...lines.slice(0, -1), current + piece];
      }, ['']);
    // 句読点は前の語に、開きかっこは次の語にくっつける
    const glued = words.reduce<string[]>((list, word) => {
      const previous = list.at(-1);
      return previous !== undefined && (/^[、。」』）！？!?.,…ー]+$/.test(word) || /[「『（]$/.test(previous))
        ? [...list.slice(0, -1), previous + word]
        : [...list, word];
    }, []);
    // 読点のあとを優先し、入らないときは助詞のあと、次に「の」のあと、それでも入らなければ語の切れ目で折り返す
    const cut = (list: string[], after: RegExp) =>
      list
        .reduce<string[][]>(
          (groups, word) => {
            const next = [...groups.slice(0, -1), [...groups[groups.length - 1], word]];
            return after.test(word) ? [...next, []] : next;
          },
          [[]]
        )
        .filter((group) => group.length > 0);
    const split = (list: string[], breaks: RegExp[]): string[] => {
      if (width(list.join(''), size) <= maxWidth) return [list.join('')];
      const [first, ...rest] = breaks;
      return first ? cut(list, first).flatMap((group) => split(group, rest)) : list;
    };
    return fill(cut(glued, /[、。！？]$/).flatMap((clause) => split(clause, [/(?:[はをがにでとも]|から|ので)$/, /の$/])));
  };

  const box = (x: number, y: number, w: number, h: number, radius: number, color: string, alpha = 1) => {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
    ctx.restore();
  };

  const circle = (x: number, y: number, r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  const stroke = (color: string, lineWidth: number, trace: (c: CanvasRenderingContext2D) => void) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    trace(ctx);
    ctx.stroke();
  };

  /** 4つの角を持つきらきら */
  const star = (x: number, y: number, r: number, color = AMBER) => {
    const k = r * 0.28;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + k, y - k, x + r, y);
    ctx.quadraticCurveTo(x + k, y + k, x, y + r);
    ctx.quadraticCurveTo(x - k, y + k, x - r, y);
    ctx.quadraticCurveTo(x - k, y - k, x, y - r);
    ctx.fill();
  };

  const arrow = (x1: number, y1: number, x2: number, y2: number, color = AMBER, lineWidth = 16) => {
    stroke(color, lineWidth, (c) => {
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
    });
    ctx.save();
    ctx.translate(x2, y2);
    ctx.rotate(Math.atan2(y2 - y1, x2 - x1));
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-6, -lineWidth * 1.6);
    ctx.lineTo(lineWidth * 2, 0);
    ctx.lineTo(-6, lineWidth * 1.6);
    ctx.fill();
    ctx.restore();
  };

  const background = (name: Background) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    gradient.addColorStop(0, BACKGROUNDS[name][0]);
    gradient.addColorStop(1, BACKGROUNDS[name][1]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  };

  /** (x, y) を中心に、少し行き過ぎてから戻る出方。v は 0 から 1 */
  const pop = (v: number, x: number, y: number, draw: () => void) => {
    if (v <= 0) return;
    const p = Math.min(1, v);
    const scale = 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.translate(-x, -y);
    draw();
    ctx.restore();
  };

  return { ctx, sprite, text, wrap, width, box, circle, stroke, star, arrow, background, pop };
}

export type Painter = ReturnType<typeof createPainter>;
