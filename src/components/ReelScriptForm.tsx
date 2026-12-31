import { SETTINGS, STORY_MOODS, type ReelScript, type Setting, type StoryMood } from '@/lib/reel/script';

const FIELD = 'w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm leading-6 text-gray-800';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-semibold text-gray-500">{label}</span>
      {children}
    </label>
  );
}

/** 動画の原稿を読んで直す欄。1行が画面の1行になる */
export function ReelScriptForm({
  script,
  disabled,
  onChange,
}: {
  script: ReelScript;
  disabled: boolean;
  onChange: (next: ReelScript) => void;
}) {
  const set = (patch: Partial<ReelScript>) => onChange({ ...script, ...patch });
  const setBeat = (index: number, patch: Partial<ReelScript['story'][number]>) =>
    set({ story: script.story.map((beat, i) => (i === index ? { ...beat, ...patch } : beat)) });
  const lines = (label: string, value: string[], change: (next: string[]) => void) => (
    <Field label={label}>
      <textarea value={value.join('\n')} rows={3} onChange={(e) => change(e.target.value.split('\n'))} className={FIELD} />
    </Field>
  );
  const text = (label: string, value: string, change: (next: string) => void) => (
    <Field label={label}>
      <input value={value} onChange={(e) => change(e.target.value)} className={FIELD} />
    </Field>
  );

  return (
    <fieldset disabled={disabled} className="flex flex-col gap-3 disabled:opacity-60">
      <p className="text-xs text-gray-500">
        {script.sentenceEn} / {script.sentenceJa}
        <br />
        Furigana: {'{漢字|かんじ}'}
      </p>
      {script.story.map((beat, i) => (
        <div key={i} className="flex flex-col gap-1">
          {lines(`Story ${i + 1}`, beat.lines, (next) => setBeat(i, { lines: next }))}
          <select
            aria-label={`Mood of story ${i + 1}`}
            value={beat.mood}
            onChange={(e) => setBeat(i, { mood: e.target.value as StoryMood })}
            className={FIELD}
          >
            {STORY_MOODS.map((mood) => (
              <option key={mood}>{mood}</option>
            ))}
          </select>
        </div>
      ))}
      <Field label="Background">
        <select value={script.setting} onChange={(e) => set({ setting: e.target.value as Setting })} className={FIELD}>
          {SETTINGS.map((setting) => (
            <option key={setting}>{setting}</option>
          ))}
        </select>
      </Field>
      {text('Time label', script.timeLabel, (timeLabel) => set({ timeLabel }))}
      {text('Object of the action', script.item, (item) => set({ item }))}
      {text('Meaning', script.meaning, (meaning) => set({ meaning }))}
      {lines('Meaning explained', script.meaningNote, (meaningNote) => set({ meaningNote }))}
      {text('Image of the verb', script.verbCore, (verbCore) => set({ verbCore }))}
      {text('Image of the particle', script.particleCore, (particleCore) => set({ particleCore }))}
      {lines('How they connect (on screen)', script.bridge, (bridge) => set({ bridge }))}
      <Field label="How they connect (voice only)">
        <textarea value={script.bridgeSpeech} rows={2} onChange={(e) => set({ bridgeSpeech: e.target.value })} className={FIELD} />
      </Field>
      <Field label="Instagram caption">
        <textarea value={script.caption} rows={6} onChange={(e) => set({ caption: e.target.value })} className={FIELD} />
      </Field>
    </fieldset>
  );
}
