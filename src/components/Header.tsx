import React, { useEffect, useState } from 'react';
import { LogOut, Menu, X } from 'lucide-react';
import type { AuthUser } from '../lib/authService';

interface HeaderProps {
  currentPath: string;
  user: AuthUser | null;
  onNavigate: (path: string) => void;
  onStartCheck: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS = [
  { path: '/lease-check', label: 'Lease Check' },
  { path: '/insights', label: 'Insights' },
  { path: '/privacy-firewall', label: 'Privacy Firewall' },
  { path: '/landlord-letters', label: 'Letters' },
  { path: '/move-in-checklist', label: 'Move-In' },
];

export function Header({
  currentPath,
  user,
  onNavigate,
  onStartCheck,
  onSignOut,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isAuthRoute = currentPath === '/login' || currentPath === '/signup';

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-black/[0.06] no-print">
      <div className="mx-auto grid h-20 max-w-[1320px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 sm:px-8 lg:px-10">
        {/* Zone 1: Clean single-line navigation links (Left, Lemonade layout) */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 text-[14px] font-medium text-[#4A4A4A]"
        >
          {NAV_ITEMS.map((item) => {
            const active = currentPath === item.path;
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleLinkClick(e, item.path)}
                aria-current={active ? 'page' : undefined}
                className={`whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'text-[#FF0083] font-semibold' : 'hover:text-[#FF0083]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Mobile & Tablet menu button */}
        <div className="flex lg:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[#4A4A4A] hover:bg-black/[0.04]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Zone 2: Centered expressive script wordmark (hidden on /login & /signup to mirror Lemonade Img 2) */}
        <div className="flex justify-center">
          {!isAuthRoute ? (
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              className="font-script text-[28px] leading-none text-[#4A4A4A] whitespace-nowrap shrink-0 tracking-normal hover:text-[#2D2D2D] transition-colors"
            >
              PrivLens
            </a>
          ) : (
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              className="lg:hidden font-script text-[26px] leading-none text-[#4A4A4A] whitespace-nowrap shrink-0"
            >
              PrivLens
            </a>
          )}
        </div>

        {/* Zone 3: My Account + Primary CTA Button (Right) */}
        <div className="flex items-center justify-end gap-5 shrink-0">
          {!isAuthRoute && (
            user ? (
              <button
                type="button"
                onClick={onSignOut}
                title={`Signed in as ${user.email}`}
                className="hidden sm:inline-flex items-center gap-1.5 cursor-pointer text-[14px] font-medium text-[#4A4A4A] hover:text-[#FF0083] whitespace-nowrap shrink-0 transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            ) : (
              <a
                href="/login"
                onClick={(e) => handleLinkClick(e, '/login')}
                className="hidden sm:inline-block text-[14px] font-medium text-[#4A4A4A] hover:text-[#FF0083] whitespace-nowrap shrink-0 transition-colors"
              >
                My Account
              </a>
            )
          )}

          <button
            type="button"
            onClick={onStartCheck}
            className="btn-magenta cursor-pointer rounded-md px-4 sm:px-5 py-2.5 text-[11.5px] sm:text-[12px] font-extrabold tracking-[0.08em] uppercase whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF0083]"
          >
            Check My Lease
          </button>
        </div>
      </div>

      {/* Compact mobile navigation drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-black/[0.06] bg-white px-6 py-4 lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-3 text-[15px] font-medium text-[#4A4A4A]">
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              className={`py-1.5 ${currentPath === '/' ? 'text-[#FF0083] font-semibold' : 'hover:text-[#FF0083]'}`}
            >
              Home
            </a>
            {NAV_ITEMS.map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleLinkClick(e, item.path)}
                className={`py-1.5 ${
                  currentPath === item.path ? 'text-[#FF0083] font-semibold' : 'hover:text-[#FF0083]'
                }`}
              >
                {item.label}
              </a>
            ))}
            <div className="border-t border-black/[0.06] pt-3 mt-1">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSignOut();
                  }}
                  className="inline-flex items-center gap-2 py-1.5 text-left text-[#FF0083] font-semibold"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out ({user.displayName})
                </button>
              ) : (
                <a
                  href="/login"
                  onClick={(e) => handleLinkClick(e, '/login')}
                  className="block py-1.5 font-semibold text-[#FF0083]"
                >
                  My Account / Sign In
                </a>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
