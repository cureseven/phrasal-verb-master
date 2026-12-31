import { DetailBackLink } from '@/components/DetailBackLink';
import { HubPhrasals } from '@/components/HubPhrasals';
import { JsonLd } from '@/components/JsonLd';
import { ShareLinks } from '@/components/ShareLinks';
import { SpeakButton } from '@/components/SpeakButton';
import { SpeechSpeedToggle } from '@/components/SpeechSpeedToggle';
import { WordMotion } from '@/components/WordMotion';
import { ZoomableImage } from '@/components/ZoomableImage';
import type { Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { breadcrumbJsonLd } from '@/lib/breadcrumb';
import { wordMotion } from '@/lib/reel/wordMotions';
import { PREVIEW_SIZE } from '@/lib/verbPreview';
import type { Hub, HubKind } from '@/server/services/verbsService';

interface Props {
  lang: Locale;
  kind: HubKind;
  hub: Hub;
  pageUrl: string;
}

/** 動詞・副詞/前置詞そのもののページ。上に意味と動きの図、下にその語を使う句動詞を並べる */
export function HubPage({ lang, kind, hub, pageUrl }: Props) {
  const t = getDictionary(lang);
  const page = kind === 'verbs' ? t.verbPage : t.particlePage;
  const picture = 'w-full max-w-xs self-center sm:order-2 sm:w-64';

  return (
    <main className="flex-1 bg-gray-50 px-4 py-8 sm:py-10">
      <article className="mx-auto w-full max-w-4xl">
        <DetailBackLink />

        <header className="mt-4 flex flex-col gap-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:p-8">
          {/* 動きを用意していない語は、登録したイラストを出す */}
          {wordMotion(kind, hub.name) ? (
            <WordMotion kind={kind} word={hub.name} core={hub.meaning.split(/[。、，；]/)[0]} className={picture} />
          ) : (
            hub.illustration && (
              <ZoomableImage
                src={hub.illustration.url}
                alt={t.verbDetail.illustrationAlt(hub.name)}
                width={hub.illustration.width}
                height={hub.illustration.height}
                className={picture}
              />
            )
          )}
          <div className="flex-1">
            <div className="flex items-center gap-2">
              {/* 句動詞の表示と同じく、副詞/前置詞は緑にする */}
              <h1 className={`text-3xl font-bold ${kind === 'verbs' ? 'text-gray-900' : 'text-emerald-600'}`}>{hub.name}</h1>
              <SpeakButton text={hub.name} size={22} />
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-gray-400">{kind === 'verbs' ? t.verbDetail.meaning : t.particlePage.coreImage}</p>
            <p className="mt-1 text-lg text-gray-800">{hub.meaning}</p>
            <div className="mt-3 -ml-2">
              <ShareLinks url={pageUrl} text={`${page.title(hub.name)} | Phrasal Verb Master`} label={t.verbDetail.shareOn} />
            </div>
          </div>
        </header>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-gray-900">{page.heading(hub.name, hub.phrasals.length)}</h2>
          <SpeechSpeedToggle />
        </div>
        <div className="mt-4">
          {/* 未ログインのHTMLに全部が入らないよう、渡すのは最初の1行ぶんだけ */}
          <HubPhrasals
            lang={lang}
            kind={kind}
            name={hub.name}
            preview={hub.phrasals.slice(0, PREVIEW_SIZE)}
            total={hub.phrasals.length}
          />
        </div>
      </article>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t.breadcrumb.home, path: `/${lang}` },
          { name: t.list.title, path: `/${lang}/list` },
          { name: hub.name, path: `/${lang}/${kind}/${hub.name}` },
        ])}
      />
    </main>
  );
}
