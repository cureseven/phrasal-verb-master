import type { Metadata } from 'next';
import '../../globals.css';
import { AdminNav } from '@/components/AdminNav';
import { BouncingMochi } from '@/components/BouncingMochi';
import { ThemeScript } from '@/components/ThemeScript';
import { AdminAuthProvider } from '@/contexts/AdminAuthContext';

export const metadata: Metadata = {
  title: 'Admin | Phrasal Verb Master',
  description: 'Admin',
  // 管理画面は検索結果に出さない
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    // data-theme は描画前にインラインスクリプトが付けるので、サーバーのHTMLとの差を許す
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      {/* 飾りのキャラクターは、スクロールしても常に見えるように画面の左下に固定する。本文に重ならないように空いているサイドバーの下に置き、
          スマホは下に重なるので、main の下の余白を広げる（body に足すと画面より縦に長くなる） */}
      <body className="min-h-full flex flex-col bg-gray-100 text-gray-800 dark:bg-gray-50 [&_main]:pb-16 sm:[&_main]:pb-4">
        <AdminAuthProvider>
          <div className="flex flex-1 flex-col sm:flex-row">
            <AdminNav />
            <div className="flex min-w-0 flex-1 flex-col">{children}</div>
          </div>
        </AdminAuthProvider>
        <BouncingMochi className="fixed right-2 bottom-0 z-10 sm:right-auto sm:left-6" />
      </body>
    </html>
  );
}
