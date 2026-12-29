'use client';

import Link from 'next/link';
import { useSelectedLayoutSegment } from 'next/navigation';
import { BouncingMochi } from '@/components/BouncingMochi';
import { useI18n } from '@/i18n/I18nContext';
import { INSTAGRAM_URL, OPERATOR_NAME, X_URL } from '@/lib/site';

const SNS_LINKS = [
  {
    href: X_URL,
    label: 'X',
    icon: <path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />,
  },
  {
    href: INSTAGRAM_URL,
    label: 'Instagram',
    icon: (
      <g fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <path d="M17.5 6.5h.01" strokeLinecap="round" strokeWidth="2.5" />
      </g>
    ),
  },
];

export function Footer() {
  const { t, href } = useI18n();
  // 言語の直下に子の区切りがないのはトップページだけ
  const isTop = useSelectedLayoutSegment() === null;

  return (
    <footer className="relative border-t border-gray-200 bg-white py-6 text-center text-xs text-gray-500">
      {isTop && <BouncingMochi className="absolute right-2 bottom-[calc(100%+1px)]" />}
      <ul className="mb-2 flex justify-center gap-2">
        {SNS_LINKS.map((sns) => (
          <li key={sns.label}>
            <a href={sns.href} target="_blank" rel="noopener noreferrer" aria-label={sns.label} className="block p-2 hover:text-indigo-600">
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                {sns.icon}
              </svg>
            </a>
          </li>
        ))}
      </ul>
      <Link href={href('/privacy')} className="hover:text-indigo-600 hover:underline">
        {t.footer.privacy}
      </Link>
      <p className="mt-2">© {OPERATOR_NAME}</p>
    </footer>
  );
}
