/** 1回で作った読み上げを、間の無音で1文ずつに切り分ける */
import type { ClipKey } from '@/lib/reel/scenes';
import { rawSeconds, type Line } from '@/lib/reel/voice';

const WINDOW_SECONDS = 0.01;
const LOUD = 0.015 * 32768;
// これより短い無音は、切る候補にしない
const MIN_PAUSE_SECONDS = 0.15;
// 文の区切りに使う無音は、これより長いはず
const MIN_CUT_SECONDS = 0.4;

/** 無音の区間（窓の番号で、from から to の手前まで） */
interface Pause {
  from: number;
  to: number;
}

const failure = () => new Error("Couldn't cut the voice into lines. Press the button again to make it again (one more request).");

const textAt = (bytes: Uint8Array, at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));

/** WAV（16bit・モノラル）の中身を取り出す */
function readWav(bytes: Uint8Array): { rate: number; data: Uint8Array } {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let rate = 0;
  let readable = false;
  for (let at = 12; at + 8 <= bytes.length; ) {
    const id = textAt(bytes, at);
    const size = view.getUint32(at + 4, true);
    if (id === 'fmt ') {
      rate = view.getUint32(at + 12, true);
      readable = view.getUint16(at + 10, true) === 1 && view.getUint16(at + 22, true) === 16;
    }
    if (id === 'data' && readable) return { rate, data: bytes.subarray(at + 8, at + 8 + size) };
    at += 8 + size + (size % 2);
  }
  throw new Error("The AI's voice is in a format this page can't read. Try again.");
}

function writeWav(data: Uint8Array, rate: number): string {
  const bytes = new Uint8Array(44 + data.length);
  const view = new DataView(bytes.buffer);
  const tag = (at: number, value: string) => bytes.set([...value].map((c) => c.charCodeAt(0)), at);
  tag(0, 'RIFF');
  view.setUint32(4, 36 + data.length, true);
  tag(8, 'WAVE');
  tag(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  tag(36, 'data');
  view.setUint32(40, data.length, true);
  bytes.set(data, 44);
  // 長い配列を一度に文字にすると失敗するので、少しずつ
  const chunks = Array.from({ length: Math.ceil(bytes.length / 0x8000) }, (_, i) =>
    String.fromCharCode(...bytes.subarray(i * 0x8000, (i + 1) * 0x8000))
  );
  return btoa(chunks.join(''));
}

/** 声が出ている窓（true）と無音（false） */
function loudness(data: Uint8Array, step: number): boolean[] {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const samples = Math.floor(data.length / 2);
  return Array.from({ length: Math.ceil(samples / step) }, (_, w) => {
    for (let i = w * step; i < Math.min(samples, (w + 1) * step); i++) {
      if (Math.abs(view.getInt16(i * 2, true)) > LOUD) return true;
    }
    return false;
  });
}

function findPauses(loud: boolean[], first: number, last: number): Pause[] {
  const pauses: Pause[] = [];
  let from: number | null = null;
  for (let i = first; i <= last; i++) {
    if (!loud[i] && from === null) from = i;
    if (loud[i] && from !== null) {
      if ((i - from) * WINDOW_SECONDS >= MIN_PAUSE_SECONDS) pauses.push({ from, to: i });
      from = null;
    }
  }
  return pauses;
}

/**
 * 文の区切りに使う無音を選ぶ。文の中の間と長さが近いことがあるので、
 * 「長い無音」に加えて「各文の長さが見込みに近い」組み合わせを探す
 */
function chooseCuts(pauses: Pause[], want: number[], first: number, end: number): Pause[] {
  const need = want.length - 1;
  if (pauses.length < need) throw failure();
  const seconds = (p: Pause) => (p.to - p.from) * WINDOW_SECONDS;
  const longest = pauses.map(seconds).sort((a, b) => b - a).slice(0, need);
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
  const pace = ((end - first) * WINDOW_SECONDS - sum(longest)) / sum(want);
  const length = (from: number, to: number) => (to - from) * WINDOW_SECONDS;
  const cost = (line: number, from: number, to: number) => (length(from, to) / (pace * want[line]) - 1) ** 2;
  const reward = (p: Pause) => 0.3 * Math.min(seconds(p), 2);

  type Path = { cost: number; cuts: Pause[] } | null;
  const better = (a: Path, b: Path) => (!a || (b && b.cost < a.cost) ? b : a);
  // row[j]: j 番目の無音を、いま数えている区切りにしたときの一番よい選び方
  let row: Path[] = pauses.map((p) => ({ cost: cost(0, first, p.from) - reward(p), cuts: [p] }));
  for (let line = 1; line < need; line++) {
    row = pauses.map((p, j) =>
      row.slice(0, j).reduce<Path>((best, prev) => {
        if (!prev) return best;
        const total = prev.cost + cost(line, prev.cuts[prev.cuts.length - 1].to, p.from) - reward(p);
        return better(best, { cost: total, cuts: [...prev.cuts, p] });
      }, null)
    );
  }
  const found = row.reduce<Path>(
    (best, path) => better(best, path && { cost: path.cost + cost(need, path.cuts[need - 1].to, end), cuts: path.cuts }),
    null
  );
  if (!found) throw failure();

  // 切り方がおかしいときは、ずれた声の動画を作らずに止める
  const edges = [{ from: first, to: first }, ...found.cuts, { from: end, to: end }];
  const fits = want.every((expected, i) => {
    const seconds = length(edges[i].to, edges[i + 1].from);
    const ratio = seconds / (pace * expected);
    // 短い文は割合が大きくぶれるので、秒の差が小さければ通す
    return (ratio >= 0.6 && ratio <= 1.7) || Math.abs(seconds - pace * expected) <= 0.6;
  });
  if (!fits || found.cuts.some((p) => seconds(p) < MIN_CUT_SECONDS)) throw failure();
  return found.cuts;
}

/** まとめて作った声（WAV の base64）を、1文ずつの WAV にする */
export function splitSpeech(base64: string, lines: Line[]): Record<ClipKey, string> {
  const { rate, data } = readWav(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)));
  const step = Math.round(rate * WINDOW_SECONDS);
  const loud = loudness(data, step);
  const first = loud.indexOf(true);
  const last = loud.lastIndexOf(true);
  if (first < 0) throw failure();
  const cuts = chooseCuts(findPauses(loud, first, last), lines.map(rawSeconds), first, last + 1);
  const edges = [0, ...cuts.map((p) => Math.floor((p.from + p.to) / 2)), loud.length];
  return Object.fromEntries(
    lines.map((line, i) => [line.clip, writeWav(data.subarray(edges[i] * step * 2, edges[i + 1] * step * 2), rate)])
  ) as Record<ClipKey, string>;
}
