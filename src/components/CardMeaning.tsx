'use client';

import Image from 'next/image';
import { useI18n } from '@/i18n/I18nContext';
import { PhrasalVerb } from '@/types/phrasalVerb';

/** カードの訳。イラストがあれば左に並べる */
export function CardMeaning({ card }: { card: PhrasalVerb }) {
  const { t } = useI18n();

  return (
    <div className="flex items-center justify-center gap-3">
      {card.illustration && (
        // 詳細ページと同じSVG。最適化の効果が無いため、R2から直接読み込む
        <Image
          key={card.illustration.url}
          src={card.illustration.url}
          alt={t.verbDetail.illustrationAlt(`${card.verb} ${card.particle}`)}
          width={card.illustration.width}
          height={card.illustration.height}
          unoptimized
          className="w-16 shrink-0 rounded-xl sm:w-24"
        />
      )}
      <p className="text-base sm:text-lg font-semibold text-gray-800 text-center">{card.meaning}</p>
    </div>
  );
}
