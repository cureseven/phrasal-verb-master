'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { SITE_URL } from '@/lib/site';

export function AdminHeader({ title, showBackLink, compact }: { title: string; showBackLink?: boolean; compact?: boolean }) {
  const router = useRouter();
  const { admin, logout } = useAdminAuth();

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  return (
    <div className={`flex items-center justify-between gap-3 ${compact ? 'mb-3' : 'mb-6'}`}>
      <div className="flex items-center gap-3">
        {showBackLink && (
          <Link href="/" className="text-gray-400 hover:text-gray-600">
            ←
          </Link>
        )}
        <Logo size={24} />
        <h1 className="text-xl font-bold text-gray-900">{title}</h1>
      </div>
      <div className="flex shrink-0 items-center gap-4 text-sm">
        {/* スマホではタイトルの幅を優先して、メールアドレスは出さない */}
        {admin && <span className="hidden text-gray-600 sm:inline">{admin.email}</span>}
        <a href={`${SITE_URL}/`} target="_blank" rel="noopener noreferrer" className="text-gray-600 hover:underline">
          {/* スマホではタイトルが折り返さないように短くする */}
          <span className="hidden sm:inline">View site</span>
          <span className="sm:hidden">Site</span> ↗
        </a>
        <ThemeToggle label="Toggle dark mode" />
        <button onClick={handleLogout} className="text-gray-600 hover:underline">
          Log out
        </button>
      </div>
    </div>
  );
}
