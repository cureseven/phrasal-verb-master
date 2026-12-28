import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPrivacyPolicy, type PrivacySection } from '@/content/privacy';
import { isLocale } from '@/i18n/config';
import { CONTACT_FORM_URL } from '@/lib/contact';
import { localeAlternates } from '@/lib/pageMetadata';
import { OPERATOR_NAME } from '@/lib/site';

export async function generateMetadata({ params }: PageProps<'/[lang]/privacy'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) {
    return {};
  }
  return {
    title: `${getPrivacyPolicy(lang).title} | Phrasal Verb Master`,
    alternates: localeAlternates(lang, '/privacy'),
  };
}

const linkClass = 'text-indigo-600 underline hover:text-indigo-800';

function Section({ section }: { section: PrivacySection }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold text-gray-900">{section.heading}</h2>
      {section.paragraphs?.map((p) => (
        <p key={p} className="mt-3">
          {p}
        </p>
      ))}
      {section.items && (
        <ul className="mt-3 list-disc space-y-1 pl-6">
          {section.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
      {section.links && (
        <ul className="mt-3 space-y-1">
          {section.links.map((link) => (
            <li key={link.url}>
              <a href={link.url} target="_blank" rel="noopener noreferrer" className={linkClass}>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function PrivacyPage({ params }: PageProps<'/[lang]/privacy'>) {
  const { lang } = await params;
  if (!isLocale(lang)) {
    notFound();
  }
  const policy = getPrivacyPolicy(lang);

  return (
    <main className="flex-1 bg-gray-50 px-4 py-10">
      <article className="mx-auto max-w-3xl rounded-2xl bg-white p-6 text-sm leading-relaxed text-gray-700 shadow sm:p-10">
        <h1 className="text-2xl font-bold text-gray-900">{policy.title}</h1>
        <p className="mt-6">{policy.intro}</p>
        {policy.sections.map((section) => (
          <Section key={section.heading} section={section} />
        ))}
        <section className="mt-8">
          <h2 className="text-lg font-bold text-gray-900">{policy.contactHeading}</h2>
          {CONTACT_FORM_URL ? (
            <>
              <p className="mt-3">{policy.contactBody}</p>
              <p className="mt-3">
                <a href={CONTACT_FORM_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
                  {policy.contactLinkLabel}
                </a>
              </p>
            </>
          ) : (
            <p className="mt-3">{policy.contactPending}</p>
          )}
          <p className="mt-6">{OPERATOR_NAME}</p>
        </section>
        <p className="mt-10 text-right text-xs text-gray-500">{policy.established}</p>
      </article>
    </main>
  );
}
