'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookA, CalendarDays, ChartLine, LayoutDashboard, PenLine, Users, Volume2 } from 'lucide-react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

const TABS = [
  { href: '/', label: 'Dashboard', Icon: LayoutDashboard },
  { href: '/blog', label: 'Write a blog post', Icon: PenLine },
  { href: '/posts', label: 'Manage posts', Icon: CalendarDays },
  { href: '/analytics', label: 'Analytics', Icon: ChartLine },
  { href: '/speech', label: 'Audio ranking', Icon: Volume2 },
  { href: '/users', label: 'Users', Icon: Users },
  { href: '/verbs', label: 'Phrasal verbs', Icon: BookA },
];

/** 管理画面の左に出すタブ。ログインしていないとき（ログイン画面など）は出さない。スマホでは上に横並びにする */
export function AdminNav() {
  const { admin } = useAdminAuth();
  // 管理用サブドメインは /admin を付けない URL で開くが、付いていても同じタブを選ぶ
  const pathname = usePathname().replace(/^\/admin(?=\/|$)/, '') || '/';

  if (!admin) return null;

  return (
    <nav
      aria-label="Admin"
      className="flex shrink-0 gap-1 overflow-x-auto border-b border-gray-200 bg-white p-2 sm:w-52 sm:flex-col sm:border-b-0 sm:border-r"
    >
      {TABS.map(({ href, label, Icon }) => {
        const current = href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? 'page' : undefined}
            className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition ${
              current ? 'bg-emerald-50 font-semibold text-emerald-800' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            <Icon className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
