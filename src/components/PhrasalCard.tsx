import Image from 'next/image';
import Link from 'next/link';
import { SpeakButton } from '@/components/SpeakButton';
import type { Locale } from '@/i18n/config';
import { highlightPhrasalVerb } from '@/lib/highlightPhrasalVerb';
import { toVerbSlug } from '@/lib/verbSlug';
import type { PublicPhrasalVerb } from '@/server/services/verbsService';

/** 句動詞のカード。カードのどこを押しても詳細ページへ行く（読み上げボタンは音声だけ） */
export function PhrasalCard({ lang, verb, showExample = true }: { lang: Locale; verb: PublicPhrasalVerb; showExample?: boolean }) {
  const phrase = `${verb.verb} ${verb.particle}`;
  const example = showExample ? verb.examples[0] : undefined;

  return (
    <li className="relative rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:shadow-md">
      <div className="flex items-center gap-3">
        {verb.illustration && (
          <Image
            src={verb.illustration.url}
            alt=""
            width={verb.illustration.width}
            height={verb.illustration.height}
            unoptimized
            className="w-28 shrink-0 rounded-lg"
          />
        )}
        <div className="min-w-0">
          <h3 className="flex items-center gap-1 text-xl font-bold text-gray-900">
            {/* リンクの中にボタンは置けないため、リンクの ::after をカード全体に広げて、読み上げボタンだけ上に重ねる */}
            <Link href={`/${lang}/verbs/${toVerbSlug(verb.verb, verb.particle)}`} className="after:absolute after:inset-0 after:rounded-2xl">
              {verb.verb} <span className="text-emerald-600">{verb.particle}</span>
            </Link>
            <span className="relative z-10 flex">
              <SpeakButton text={phrase} />
            </span>
          </h3>
          <p className="mt-1 text-sm text-gray-600">{verb.meaning}</p>
        </div>
      </div>
      {example && (
        <div className="mt-3 flex items-start justify-between gap-2 border-t border-gray-100 pt-3">
          <div>
            <p className="text-sm text-gray-800">{highlightPhrasalVerb(example.sentenceEn, verb.verb, verb.particle)}</p>
            <p className="mt-1 text-xs text-gray-500">{example.translation}</p>
          </div>
          <span className="relative z-10 flex">
            <SpeakButton text={example.sentenceEn} />
          </span>
        </div>
      )}
    </li>
  );
}
