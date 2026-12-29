import Link from 'next/link';
import { ZoomableImage } from '@/components/ZoomableImage';
import type { Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import type { VerbExplanation } from '@/lib/verbExplanation';
import type { VerbIllustration } from '@/server/services/verbsService';

/** 似た表現との違いを、絵と表で見せる。links はページがある表現の行き先（表現 → スラッグ）、pictures は表現ごとの絵 */
export function VerbExplanationSection({
  lang,
  phrase,
  content,
  links,
  pictures,
}: {
  lang: Locale;
  phrase: string;
  content: VerbExplanation;
  links: Record<string, string>;
  pictures: Record<string, VerbIllustration>;
}) {
  const t = getDictionary(lang).verbDetail.explanation;
  // 今いるページの句動詞は、リンクにせず色で示す
  const phraseName = (name: string) =>
    links[name] && name !== phrase ? (
      <Link href={`/${lang}/verbs/${links[name]}`} className="font-semibold text-indigo-600 hover:underline">
        {name}
      </Link>
    ) : (
      <span className={`font-semibold ${name === phrase ? 'text-emerald-600' : 'text-gray-800'}`}>{name}</span>
    );

  return (
    <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-lg font-bold text-gray-900">{t.similar}</h2>
      <ul className="mx-auto mt-4 grid max-w-2xl grid-cols-2 gap-3">
        {content.similar.map(({ phrase: name }) => {
          const picture = pictures[name];
          return (
            picture && (
              <li key={name} className="text-center text-sm">
                <ZoomableImage
                  src={picture.url}
                  alt={t.imageAlt(name)}
                  width={picture.width}
                  height={picture.height}
                  className="w-full"
                />
                <p className="mt-1">{phraseName(name)}</p>
              </li>
            )
          );
        })}
      </ul>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-gray-400">
            <tr>
              <th scope="col" className="py-2 pr-3 font-semibold">{t.phrase}</th>
              <th scope="col" className="py-2 pr-3 font-semibold">{t.meaning}</th>
              <th scope="col" className="py-2 font-semibold">{t.nuance}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 border-t border-gray-100">
            {content.similar.map((row) => (
              <tr key={row.phrase} className="align-top">
                <th scope="row" className="whitespace-nowrap py-2 pr-3">{phraseName(row.phrase)}</th>
                <td className="py-2 pr-3 text-gray-700">{row.meaning}</td>
                <td className="py-2 text-gray-700">{row.nuance}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
