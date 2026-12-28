import type { Metadata } from 'next';
import '../../globals.css';
import { BouncingMochi } from '@/components/BouncingMochi';
import { AdminAuthProvider } from '@/contexts/AdminAuthContext';

export const metadata: Metadata = {
  title: 'Admin | Phrasal Verb Master',
  description: 'Admin',
  // 管理画面は検索結果に出さない
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      {/* 鏡餅が本文のボタンに重ならないように、main の下の余白を広げる（body に足すと画面より縦に長くなる） */}
      <body className="relative min-h-full flex flex-col bg-gray-100 text-gray-800 [&>main]:pb-16 sm:[&>main]:pb-20">
        <AdminAuthProvider>{children}</AdminAuthProvider>
        <BouncingMochi className="absolute right-2 bottom-0" />
      </body>
    </html>
  );
}
