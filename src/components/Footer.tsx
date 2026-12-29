'use client';

import Link from 'next/link';
import { useSelectedLayoutSegment } from 'next/navigation';
import { BouncingMochi } from '@/components/BouncingMochi';
import { SnsIcon, type SnsName } from '@/components/SnsIcon';
import { useI18n } from '@/i18n/I18nContext';
import { INSTAGRAM_URL, OPERATOR_NAME, X_URL } from '@/lib/site';

const SNS_LINKS: { href: string; label: SnsName }[] = [
  { href: X_URL, label: 'X' },
  { href: INSTAGRAM_URL, label: 'Instagram' },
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
              <SnsIcon name={sns.label} className="h-5 w-5" />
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
