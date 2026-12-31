/** 読み上げの文と速さ、背景の音 */
import { stripRuby, type ReelScript } from '@/lib/reel/script';
import type { ClipKey, Timeline } from '@/lib/reel/scenes';

const JA = 'bright, friendly young woman narrating a short video for language learners, natural Japanese';
const TIRED = 'tired, low-energy, sighing, natural Japanese';
const EN = 'clear and natural English, a little slow for learners, friendly';
const QUICK = 'say it quickly and lightly, the way a native speaker says it in everyday conversation, with linked sounds';

// 作った音声に対する速さ（音の高さは変えない）
const EN_TEMPO = 1.41;
const JA_TEMPO = 1.15;
const EXPLAIN_TEMPO = 1.265;

export interface Line {
  clip: ClipKey;
  text: string;
  style: string;
}

export function voiceLines(script: ReelScript): Line[] {
  const [first, second] = script.story;
  const story = (clip: ClipKey, beat: ReelScript['story'][number]): Line => ({
    clip,
    text: stripRuby(beat.lines.join('')),
    style: beat.mood === 'sad' || beat.mood === 'worry' ? TIRED : JA,
  });
  return [
    { clip: 'hook', text: `${script.sentenceJa}これ、英語で言えるかな？`, style: JA },
    story('story1', first),
    story('story2', second),
    { clip: 'ja', text: script.sentenceJa, style: JA },
    { clip: 'en', text: script.sentenceEn, style: EN },
    { clip: 'en2', text: script.sentenceEn, style: QUICK },
    { clip: 'exp1', text: `${script.phrase} は、${stripRuby(script.meaningNote.join(''))}という意味です。`, style: JA },
    { clip: 'exp2', text: `${script.verb} の「${stripRuby(script.verbCore)}」の意味に、${script.particle} の「${stripRuby(script.particleCore)}」。`, style: JA },
    { clip: 'exp3', text: stripRuby(script.bridgeSpeech), style: JA },
    { clip: 'bye', text: '使ってみてね！', style: JA },
  ];
}

// 声を作る前の下書き用の長さ。実際に作った声を測って、1文字・1語あたりの秒数にした
const JA_SECONDS_PER_CHAR = 0.16;
const TIRED_SECONDS_PER_CHAR = 0.22;
// 英語は、1回目はゆっくり、2回目はくだけた速さで読まれる
const EN_SECONDS_PER_WORD = 0.33;
const QUICK_SECONDS_PER_WORD = 0.24;

/** 作った声の長さの見込み（速さを変える前） */
export function rawSeconds({ clip, text, style }: Line): number {
  if (clip === 'en' || clip === 'en2') return text.split(/\s+/).length * (clip === 'en' ? EN_SECONDS_PER_WORD : QUICK_SECONDS_PER_WORD);
  return text.length * (style === TIRED ? TIRED_SECONDS_PER_CHAR : JA_SECONDS_PER_CHAR);
}

export function estimateSeconds(script: ReelScript): Record<ClipKey, number> {
  const tempo = (clip: ClipKey) => (clip.startsWith('en') ? EN_TEMPO : clip.startsWith('exp') ? EXPLAIN_TEMPO : JA_TEMPO);
  const lines = voiceLines(script);
  const english = lines.find((line) => line.clip === 'en');
  return Object.fromEntries(
    lines.map((line) => {
      // 2回目の英語は、1回目と同じ長さになる速さで流す
      const source = line.clip === 'en2' && english ? english : line;
      return [line.clip, rawSeconds(source) / tempo(source.clip)];
    })
  ) as Record<ClipKey, number>;
}

export interface Clip {
  element: HTMLAudioElement;
  /** 前後の無音を除いた、音の始まりと終わり（秒） */
  from: number;
  to: number;
  tempo: number;
}

const SILENCE = 0.015;

function speechRange(buffer: AudioBuffer): [number, number] {
  const samples = buffer.getChannelData(0);
  const first = samples.findIndex((v) => Math.abs(v) > SILENCE);
  const last = samples.findLastIndex((v) => Math.abs(v) > SILENCE);
  if (first < 0) return [0, buffer.duration];
  return [Math.max(0, first / buffer.sampleRate - 0.05), Math.min(buffer.duration, last / buffer.sampleRate + 0.1)];
}

export const clipSeconds = (clip: Clip) => (clip.to - clip.from) / clip.tempo;

/** 音声（WAV の base64）を、速さを決めて再生できる形にする */
export async function prepareClips(audio: AudioContext, wavs: Record<ClipKey, string>): Promise<Record<ClipKey, Clip>> {
  const loaded = await Promise.all(
    (Object.entries(wavs) as [ClipKey, string][]).map(async ([key, base64]) => {
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const element = new Audio(URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' })));
      element.preload = 'auto';
      element.preservesPitch = true;
      const [from, to] = speechRange(await audio.decodeAudioData(bytes.slice().buffer));
      return [key, { element, from, to }] as const;
    })
  );
  const found = Object.fromEntries(loaded) as Record<ClipKey, Omit<Clip, 'tempo'>>;
  const tempo = (key: ClipKey) => {
    if (key === 'en') return EN_TEMPO;
    // くだけた言い方は短くなりすぎるので、1回目の英語と同じ長さにする
    if (key === 'en2') {
      const target = (found.en.to - found.en.from) / EN_TEMPO;
      return Math.min(2, Math.max(0.5, (found.en2.to - found.en2.from) / target));
    }
    return key.startsWith('exp') ? EXPLAIN_TEMPO : JA_TEMPO;
  };
  return Object.fromEntries(
    Object.entries(found).map(([key, clip]) => [key, { ...clip, tempo: tempo(key as ClipKey) }])
  ) as Record<ClipKey, Clip>;
}

function tone(
  audio: AudioContext,
  output: AudioNode,
  frequency: number,
  at: number,
  seconds: number,
  volume: number,
  type: OscillatorType = 'triangle'
) {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
  oscillator.connect(gain).connect(output);
  oscillator.start(at);
  oscillator.stop(at + seconds + 0.05);
}

// BGM は自作の4小節のくり返し（C → Am → F → G）。Instagram の曲を足さなくていいように、動画に入れておく
const STEP = 0.25; // 8分音符（1分間に120拍）
const MUSIC_VOLUME = 2.2; // BGM 全体の大きさ
const CHORDS = [
  { bass: 130.81, notes: [261.63, 329.63, 392] },
  { bass: 110, notes: [261.63, 329.63, 440] },
  { bass: 174.61, notes: [261.63, 349.23, 440] },
  { bass: 196, notes: [293.66, 392, 493.88] },
];
// 1行が1小節（8分音符8個）。0 は休み
const MELODY = [
  659.25, 0, 783.99, 659.25, 0, 523.25, 587.33, 0,
  659.25, 0, 880, 783.99, 0, 659.25, 0, 0,
  698.46, 0, 880, 698.46, 0, 523.25, 659.25, 0,
  587.33, 0, 783.99, 587.33, 659.25, 587.33, 0, 0,
];

/** シャカシャカという軽いリズム */
function shaker(audio: AudioContext, output: AudioNode, noise: AudioBuffer, at: number, volume: number) {
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  source.buffer = noise;
  filter.type = 'highpass';
  filter.frequency.value = 6000;
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + 0.05);
  source.connect(filter).connect(gain).connect(output);
  source.start(at);
}

function scheduleMusic(audio: AudioContext, output: AudioNode, begin: number, starts: Record<string, number>, total: number) {
  const music = audio.createGain();
  music.gain.setValueAtTime(MUSIC_VOLUME, begin);
  music.gain.setValueAtTime(MUSIC_VOLUME, begin + total - 1);
  music.gain.linearRampToValueAtTime(0, begin + total);
  music.connect(output);
  const noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * 0.05), audio.sampleRate);
  noise.getChannelData(0).set(Float32Array.from({ length: noise.length }, () => Math.random() * 2 - 1));

  for (let i = 0; i * STEP < total; i++) {
    const at = i * STEP;
    // 考える3秒は、カウントの音だけにする
    if (at >= starts.count && at < starts.reveal) continue;
    // 考える場面の手前は、ゆっくり低く
    const slow = at >= starts.story2 && at < starts.count;
    const chord = CHORDS[Math.floor(i / 8) % CHORDS.length];
    const beat = i % 8;
    const note = MELODY[i % MELODY.length];
    const time = begin + at;
    if (note && (!slow || i % 2 === 0)) {
      tone(audio, music, note * (slow ? 0.5 : 1), time, 0.35, 0.05, 'sine');
      // 木琴のような、当たりの音
      if (!slow) tone(audio, music, note * 2, time, 0.1, 0.012, 'sine');
    }
    if (beat === 0 || (beat === 4 && !slow)) tone(audio, music, chord.bass, time, 0.45, 0.07);
    if (slow) continue;
    if (beat === 2 || beat === 6) chord.notes.forEach((f) => tone(audio, music, f, time, 0.18, 0.016));
    if (i % 2 === 1) shaker(audio, music, noise, time, 0.02);
  }
}

/** この場で鳴らす BGM と効果音（自作なので、権利の心配がない） */
export function scheduleSounds(audio: AudioContext, output: AudioNode, begin: number, { scenes, total }: Timeline) {
  const starts = Object.fromEntries(scenes.map((scene) => [scene.name, scene.start]));
  scheduleMusic(audio, output, begin, starts, total);
  [0, 1, 2].forEach((n) => tone(audio, output, 880, begin + starts.count + n, 0.25, 0.15));
  [783.99, 1046.5, 1318.5].forEach((f, i) => tone(audio, output, f, begin + starts.reveal + i * 0.08, 0.7, 0.1));
  tone(audio, output, 196, begin + starts.exp3 + 2.5, 0.3, 0.2);
  tone(audio, output, 1318.5, begin + starts.exp3 + 2.55, 0.5, 0.08);
}
