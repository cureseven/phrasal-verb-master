import Image from 'next/image';
import Link from 'next/link';
import { DetailBackLink } from '@/components/DetailBackLink';
import { ShareLinks } from '@/components/ShareLinks';
import { SpeakButton } from '@/components/SpeakButton';
import { SpeechSpeedToggle } from '@/components/SpeechSpeedToggle';
import { ZoomableImage } from '@/components/ZoomableImage';
import type { Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { highlightPhrasalVerb } from '@/lib/highlightPhrasalVerb';
import { toVerbSlug } from '@/lib/verbSlug';
import type { PublicPhrasalVerb, VerbHub } from '@/server/services/verbsService';

/** 句動詞のカード。カードのどこを押しても詳細ページへ行く（読み上げボタンは音声だけ） */
function PhrasalCard({ lang, verb }: { lang: Locale; verb: PublicPhrasalVerb }) {
  const phrase = `${verb.verb} ${verb.particle}`;
  const example = verb.examples[0];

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

/** 動詞そのもののページ。上に動詞の意味とイラスト、下にその動詞を使う句動詞を並べる */
export function VerbHubPage({ lang, hub, pageUrl }: { lang: Locale; hub: VerbHub; pageUrl: string }) {
  const t = getDictionary(lang);

  return (
    <main className="flex-1 bg-gray-50 px-4 py-8 sm:py-10">
      <article className="mx-auto w-full max-w-4xl">
        <DetailBackLink />

        <header className="mt-4 flex flex-col gap-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:p-8">
          {hub.illustration && (
            <ZoomableImage
              src={hub.illustration.url}
              alt={t.verbDetail.illustrationAlt(hub.name)}
              width={hub.illustration.width}
              height={hub.illustration.height}
              className="w-full max-w-xs self-center sm:order-2 sm:w-64"
            />
          )}
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-bold text-gray-900">{hub.name}</h1>
              <SpeakButton text={hub.name} size={22} />
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-gray-400">{t.verbDetail.meaning}</p>
            <p className="mt-1 text-lg text-gray-800">{hub.meaning}</p>
            <div className="mt-3 -ml-2">
              <ShareLinks url={pageUrl} text={`${t.verbPage.title(hub.name)} | Phrasal Verb Master`} label={t.verbDetail.shareOn} />
            </div>
          </div>
        </header>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-gray-900">{t.verbPage.heading(hub.name, hub.phrasals.length)}</h2>
          <SpeechSpeedToggle />
        </div>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {hub.phrasals.map((verb) => (
            <PhrasalCard key={verb.id} lang={lang} verb={verb} />
          ))}
        </ul>
      </article>
    </main>
  );
}
