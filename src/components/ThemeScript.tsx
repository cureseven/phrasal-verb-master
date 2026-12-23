'use client';

import { THEME_INIT_SCRIPT } from '@/lib/theme';

// サーバーのHTMLでは実行し、ブラウザでの描き直し（言語の切り替えなど）では実行しない型にして、
// Reactの「script tag」警告を避ける（Next.jsの preventing-flash-before-hydration ガイドの方法）
export function ThemeScript() {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
    />
  );
}
