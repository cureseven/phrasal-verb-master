'use client';

import { useState } from 'react';
import { useI18n } from '@/i18n/I18nContext';
import type { Facet } from '@/lib/verbFacets';

// 最初に出すボタンの数。残りは「ほか」を押すと出る
const VISIBLE_COUNT = 7;

interface Props {
  facets: Facet[];
  selected: string;
  /** 空文字は「すべて」 */
  onSelect: (word: string) => void;
}

export function VerbFilterChips({ facets, selected, onSelect }: Props) {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);

  // 0件のボタンは出さない（選んでいるものは外せるように残す）
  const usable = facets.filter((f) => f.count > 0 || f.word === selected);
  // 開いた中から選んだものは、閉じた後も表示し続ける
  const visible = expanded ? usable : usable.filter((f, i) => i < VISIBLE_COUNT || f.word === selected);
  const hiddenCount = usable.length - visible.length;

  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1 text-sm transition ${
      active
        ? 'border-indigo-600 bg-indigo-600 text-on-accent font-semibold'
        : 'border-gray-300 bg-white text-gray-700 hover:border-indigo-300'
    }`;

  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" aria-pressed={!selected} onClick={() => onSelect('')} className={chip(!selected)}>
        {t.list.all}
      </button>
      {visible.map((f) => (
        <button
          key={f.word}
          type="button"
          aria-pressed={selected === f.word}
          onClick={() => onSelect(selected === f.word ? '' : f.word)}
          className={chip(selected === f.word)}
        >
          {f.word} <span className="opacity-70">{f.count}</span>
        </button>
      ))}
      {usable.length > VISIBLE_COUNT && (expanded || hiddenCount > 0) && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className="rounded-full border border-dashed border-gray-300 px-3 py-1 text-sm text-gray-500 hover:text-gray-700"
        >
          {expanded ? t.list.collapse : t.list.others(hiddenCount)}
        </button>
      )}
    </div>
  );
}
