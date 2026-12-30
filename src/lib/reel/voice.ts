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

function tone(audio: AudioContext, output: AudioNode, frequency: number, at: number, seconds: number, volume: number) {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = 'triangle';
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
  oscillator.connect(gain).connect(output);
  oscillator.start(at);
  oscillator.stop(at + seconds + 0.05);
}

/** この場で鳴らす短いくり返しの曲と効果音（自作なので、権利の心配がない） */
export function scheduleSounds(audio: AudioContext, output: AudioNode, begin: number, { scenes, total }: Timeline) {
  const starts = Object.fromEntries(scenes.map((scene) => [scene.name, scene.start]));
  const melody = [523.25, 659.25, 783.99, 659.25, 880, 783.99, 659.25, 587.33];
  const bass = [130.81, 174.61, 196, 174.61];
  const beat = 0.25;
  for (let i = 0; i * beat < total; i++) {
    const at = i * beat;
    if (at >= starts.count && at < starts.reveal) continue;
    // 考える場面の手前は、ゆっくり低く
    const slow = at >= starts.story2 && at < starts.count;
    if (!slow || i % 2 === 0) tone(audio, output, melody[i % melody.length] * (slow ? 0.5 : 1), begin + at, 0.4, 0.015);
    if (i % 4 === 0) tone(audio, output, bass[(i / 4) % bass.length], begin + at, 0.5, 0.025);
  }
  [0, 1, 2].forEach((n) => tone(audio, output, 880, begin + starts.count + n, 0.25, 0.15));
  [783.99, 1046.5, 1318.5].forEach((f, i) => tone(audio, output, f, begin + starts.reveal + i * 0.08, 0.7, 0.1));
  tone(audio, output, 196, begin + starts.exp3 + 2.5, 0.3, 0.2);
  tone(audio, output, 1318.5, begin + starts.exp3 + 2.55, 0.5, 0.08);
}
