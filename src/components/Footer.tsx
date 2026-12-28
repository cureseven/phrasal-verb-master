'use client';

import Link from 'next/link';
import { useSelectedLayoutSegment } from 'next/navigation';
import { BouncingMochi } from '@/components/BouncingMochi';
import { useI18n } from '@/i18n/I18nContext';
import { OPERATOR_NAME } from '@/lib/site';

export function Footer() {
  const { t, href } = useI18n();
  // 言語の直下に子の区切りがないのはトップページだけ
  const isTop = useSelectedLayoutSegment() === null;

  return (
    <footer className="relative border-t border-gray-200 bg-white py-6 text-center text-xs text-gray-500">
      {isTop && <BouncingMochi className="absolute right-2 bottom-[calc(100%+1px)]" />}
      <Link href={href('/privacy')} className="hover:text-indigo-600 hover:underline">
        {t.footer.privacy}
      </Link>
      <p className="mt-2">© {OPERATOR_NAME}</p>
    </footer>
  );
}
