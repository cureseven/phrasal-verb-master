'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useI18n } from '@/i18n/I18nContext';
import { Logo } from '@/components/Logo';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { ThemeToggle } from '@/components/ThemeToggle';
import { BLOG_ENTRY_VISIBLE, BLOG_LOCALES } from '@/lib/blog';

// ヘッダーのリンクは句動詞2語などが並んで区切りが分かりにくいので、前に線のアイコンを置く
function NavIcon({ path }: { path: string }) {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d={path} />
    </svg>
  );
}

const LIST_ICON = 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01';
const NOTEBOOK_ICON = 'M7 3h11a1 1 0 011 1v16a1 1 0 01-1 1H7a2 2 0 01-2-2V5a2 2 0 012-2zM9 3v18M13 8h2M13 12h2';
const USER_ICON = 'M16 8a4 4 0 11-8 0 4 4 0 018 0zM4 21a8 8 0 0116 0';

export function Header() {
  const { user, loading, logout } = useAuth();
  const { locale, t, href } = useI18n();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  // 入口を一般に出すまでは、ログイン中の人にだけ出す。記事を書いていない言語では出さない
  const showBlog = (BLOG_ENTRY_VISIBLE || user !== null) && BLOG_LOCALES.includes(locale);

  // 句動詞のリンクは横幅を取るので、リンクがあるときは広い画面になるまでメニューにまとめる
  const hasLinks = user !== null || showBlog;
  const wide = hasLinks
    ? { flex: 'hidden lg:flex', menuOnly: 'lg:hidden' }
    : { flex: 'hidden sm:flex', menuOnly: 'sm:hidden' };

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = async () => {
    closeMenu();
    await logout();
    router.push(href('/'));
    router.refresh();
  };

  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="flex items-center justify-between px-6 py-3">
        <div className="flex items-center gap-6">
          <Link href={href('/')} className="flex items-center gap-2 text-gray-900">
            <Logo size={28} />
            <span className="whitespace-nowrap font-logo text-xl">Phrasal Verb Master</span>
          </Link>
          {user && (
            <Link href={href('/list')} className={`${wide.flex} items-center gap-1.5 whitespace-nowrap text-sm text-gray-600 hover:underline`}>
              <NavIcon path={LIST_ICON} />
              {t.header.list}
            </Link>
          )}
          {showBlog && (
            <Link href={href('/blog')} className={`${wide.flex} items-center gap-1.5 whitespace-nowrap text-sm text-gray-600 hover:underline`}>
              <NavIcon path={NOTEBOOK_ICON} />
              {t.header.blog}
            </Link>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <nav className={`${wide.flex} items-center gap-4 text-sm`}>
            <LanguageSwitcher />
            {loading ? null : user ? (
              <>
                <Link href={href('/mypage')} className="flex items-center gap-1.5 text-gray-600 hover:underline">
                  <NavIcon path={USER_ICON} />
                  {user.username || user.email}
                </Link>
                <button
                  onClick={handleLogout}
                  className="text-indigo-600 font-semibold hover:underline"
                >
                  {t.header.logout}
                </button>
              </>
            ) : (
              <>
                <Link href={href('/login')} className="text-gray-600 hover:underline">
                  {t.header.login}
                </Link>
                <Link href={href('/signup')} className="text-indigo-600 font-semibold hover:underline">
                  {t.header.signup}
                </Link>
              </>
            )}
          </nav>

          <ThemeToggle label={t.header.toggleTheme} />

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className={`${wide.menuOnly} flex items-center justify-center w-9 h-9 text-gray-600`}
            aria-label={menuOpen ? t.header.closeMenu : t.header.openMenu}
            aria-expanded={menuOpen}
          >
            {menuOpen ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className={`${wide.menuOnly} flex flex-col gap-1 px-6 pb-4 text-sm border-t border-gray-100`}>
          {user && (
            <Link href={href('/list')} className="flex items-center gap-2 py-2 text-gray-600" onClick={closeMenu}>
              <NavIcon path={LIST_ICON} />
              {t.header.list}
            </Link>
          )}
          {showBlog && (
            <Link href={href('/blog')} className="flex items-center gap-2 py-2 text-gray-600" onClick={closeMenu}>
              <NavIcon path={NOTEBOOK_ICON} />
              {t.header.blog}
            </Link>
          )}
          {loading ? null : user ? (
            <>
              <Link href={href('/mypage')} className="flex items-center gap-2 py-2 text-gray-600" onClick={closeMenu}>
                <NavIcon path={USER_ICON} />
                {user.username || user.email}
              </Link>
              <button
                onClick={handleLogout}
                className="py-2 text-left text-indigo-600 font-semibold"
              >
                {t.header.logout}
              </button>
            </>
          ) : (
            <>
              <Link href={href('/login')} className="py-2 text-gray-600" onClick={closeMenu}>
                {t.header.login}
              </Link>
              <Link
                href={href('/signup')}
                className="py-2 text-indigo-600 font-semibold"
                onClick={closeMenu}
              >
                {t.header.signup}
              </Link>
            </>
          )}
          <div className="py-2">
            <LanguageSwitcher onSwitch={closeMenu} />
          </div>
        </nav>
      )}
    </header>
  );
}
