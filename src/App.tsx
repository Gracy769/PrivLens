import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Header } from './components/Header';
import {
  signOutUser,
  subscribeToAuthState,
  type AuthUser,
} from './lib/authService';
import { AuthPage } from './pages/AuthPage';
import { LeaseCheckPage } from './pages/LeaseCheckPage';
import { PrivacyFirewallPage } from './pages/PrivacyFirewallPage';
import { LandlordLettersPage } from './pages/LandlordLettersPage';
import { MoveInChecklistPage } from './pages/MoveInChecklistPage';

// Lazy-load the animated landing route so initial bundle stays lean
const LandingPage = lazy(() => import('./landing/LandingPage'));

const VALID_ROUTES = [
  '/',
  '/login',
  '/signup',
  '/lease-check',
  '/privacy-firewall',
  '/landlord-letters',
  '/move-in-checklist',
] as const;

type AppRoute = (typeof VALID_ROUTES)[number];

function normalizeRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if ((VALID_ROUTES as readonly string[]).includes(clean)) {
    return clean as AppRoute;
  }
  return '/';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? normalizeRoute(window.location.pathname) : '/'
  );
  const [user, setUser] = useState<AuthUser | null>(null);
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>('hidden_fees');

  useEffect(() => {
    return subscribeToAuthState(setUser);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizeRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string) => {
    const next = normalizeRoute(path);
    if (window.location.pathname !== next) {
      window.history.pushState({}, '', next);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Direct route to /lease-check per Homepage Animation Spec Section 4.1 & 13
  const handleStartLeaseCheck = useCallback(() => {
    navigate('/lease-check');
  }, [navigate]);

  const handleAuthSuccess = useCallback(
    (signedInUser: AuthUser) => {
      setUser(signedInUser);
      navigate('/lease-check');
    },
    [navigate]
  );

  const handleSignOut = useCallback(async () => {
    await signOutUser();
    setUser(null);
  }, []);

  const isAuthPage = route === '/login' || route === '/signup';

  return (
    <div id="top" className="min-h-screen bg-white text-[var(--pl-ink)] flex flex-col">
      <Header
        currentPath={route}
        user={user}
        onNavigate={navigate}
        onStartCheck={handleStartLeaseCheck}
        onSignOut={handleSignOut}
      />

      <main className="flex-1">
        {route === '/' && (
          <Suspense
            fallback={
              <div className="min-h-[calc(100vh-80px)] bg-[var(--pl-bg)]" aria-busy="true" />
            }
          >
            <LandingPage onNavigate={navigate} />
          </Suspense>
        )}

        {(route === '/login' || route === '/signup') && (
          <AuthPage
            mode={route === '/signup' ? 'signup' : 'login'}
            onSwitchMode={(m) => navigate(m === 'signup' ? '/signup' : '/login')}
            onAuthSuccess={handleAuthSuccess}
          />
        )}

        {route === '/lease-check' && (
          <LeaseCheckPage
            user={user}
            selectedSampleId={selectedSampleId}
            onSelectSampleId={setSelectedSampleId}
            onSignOut={handleSignOut}
            onNavigate={navigate}
          />
        )}

        {route === '/privacy-firewall' && (
          <PrivacyFirewallPage onStartCheck={handleStartLeaseCheck} />
        )}

        {route === '/landlord-letters' && <LandlordLettersPage />}

        {route === '/move-in-checklist' && <MoveInChecklistPage />}
      </main>

      {/* Existing footer preserved cleanly */}
      {!isAuthPage && (
        <footer className="border-t border-black/[0.06] bg-[#FAFAFA] py-14 no-print">
          <div className="mx-auto max-w-[1160px] px-6 grid grid-cols-1 md:grid-cols-12 gap-10">
            <div className="md:col-span-5 space-y-2.5">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="font-script text-[28px] leading-none text-[#4A4A4A] cursor-pointer"
              >
                PrivLens
              </button>
              <p className="text-xs leading-relaxed text-[#7A7A7A] max-w-sm">
                Privacy-first hybrid AI rental lease interpreter. General informational review only
                — not legal advice. Built with Firebase AI Logic and Gemini Nano. Apache 2.0 Open
                Source.
              </p>
              <p className="text-[11px] text-[#8C8C8C]">
                v2.0 (Nov 2026) — Interactive scroll-driven walkthrough and Cinema Mode on /
              </p>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#4A4A4A]">
                Renter Tools
              </p>
              <ul className="space-y-2 text-xs font-semibold text-[#636363]">
                <li>
                  <button
                    type="button"
                    onClick={handleStartLeaseCheck}
                    className="cursor-pointer hover:text-[var(--pl-pink)]"
                  >
                    Lease Check Workspace
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/landlord-letters')}
                    className="cursor-pointer hover:text-[var(--pl-pink)]"
                  >
                    Landlord Letter Builder
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/move-in-checklist')}
                    className="cursor-pointer hover:text-[var(--pl-pink)]"
                  >
                    Day-1 Move-In Checklist
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#4A4A4A]">
                Privacy &amp; Tech
              </p>
              <ul className="space-y-2 text-xs font-semibold text-[#636363]">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/privacy-firewall')}
                    className="cursor-pointer hover:text-[var(--pl-pink)]"
                  >
                    Privacy Firewall
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#4A4A4A]">
                Account
              </p>
              <ul className="space-y-2 text-xs font-semibold text-[#636363]">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="cursor-pointer hover:text-[var(--pl-pink)]"
                  >
                    Log In
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/signup')}
                    className="cursor-pointer hover:text-[var(--pl-pink)]"
                  >
                    Create Account
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
