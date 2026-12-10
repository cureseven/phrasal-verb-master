'use client';

import Link from 'next/link';
import { useI18n } from '@/i18n/I18nContext';

export function Footer() {
  const { t, href } = useI18n();

  return (
    <footer className="border-t border-gray-200 bg-white py-6 text-center text-xs text-gray-500">
      <Link href={href('/privacy')} className="hover:text-indigo-600 hover:underline">
        {t.footer.privacy}
      </Link>
      <p className="mt-2">© cureseven</p>
    </footer>
  );
}
