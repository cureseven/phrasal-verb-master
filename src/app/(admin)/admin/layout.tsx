import type { Metadata } from 'next';
import '../../globals.css';
import { BouncingMochi } from '@/components/BouncingMochi';
import { AdminAuthProvider } from '@/contexts/AdminAuthContext';

export const metadata: Metadata = {
  title: 'Admin | Phrasal Verb Master',
  description: '管理画面',
  // 管理画面は検索結果に出さない
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="relative min-h-full flex flex-col bg-gray-100 text-gray-800">
        <AdminAuthProvider>{children}</AdminAuthProvider>
        <BouncingMochi className="absolute right-2 bottom-0" />
      </body>
    </html>
  );
}
