import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Header } from './components/Header';
import {
  signOutUser,
  subscribeToAuthState,
  type AuthUser,
} from './lib/authService';
import type { AnalysisReport, LanguageCode, LeaseCheckFlag } from './types/lease';
import {
  buildSavedLeaseFromReport,
  clearBackendSession,
  saveLeaseToVault,
} from './lib/insightsApi';
import { SAMPLE_LEASES } from './data/sampleLeases';

// Lazy-load route bundles so initial load stays lean and fast
const LandingPage = lazy(() => import('./landing/LandingPage'));
const AuthPage = lazy(() =>
  import('./pages/AuthPage').then((m) => ({ default: m.AuthPage }))
);
const LeaseCheckPage = lazy(() =>
  import('./pages/LeaseCheckPage').then((m) => ({ default: m.LeaseCheckPage }))
);
const InsightsVaultPage = lazy(() =>
  import('./pages/InsightsVaultPage').then((m) => ({ default: m.InsightsVaultPage }))
);
const PrivacyFirewallPage = lazy(() =>
  import('./pages/PrivacyFirewallPage').then((m) => ({ default: m.PrivacyFirewallPage }))
);
const LandlordLettersPage = lazy(() =>
  import('./pages/LandlordLettersPage').then((m) => ({ default: m.LandlordLettersPage }))
);
const MoveInChecklistPage = lazy(() =>
  import('./pages/MoveInChecklistPage').then((m) => ({ default: m.MoveInChecklistPage }))
);
const AdminDiagnosticsPage = lazy(() =>
  import('./pages/AdminDiagnosticsPage').then((m) => ({ default: m.AdminDiagnosticsPage }))
);

const VALID_ROUTES = [
  '/',
  '/login',
  '/signup',
  '/lease-check',
  '/insights',
  '/privacy-firewall',
  '/landlord-letters',
  '/move-in-checklist',
  '/admin/diagnostics',
] as const;

type AppRoute = (typeof VALID_ROUTES)[number];

const ROUTE_TITLES: Record<AppRoute, string> = {
  '/': 'PrivLens — Privacy-First Hybrid AI Lease Interpreter',
  '/lease-check': 'Lease Check — PrivLens',
  '/insights': 'Renter Insights Vault — PrivLens',
  '/privacy-firewall': 'Privacy Firewall — PrivLens',
  '/landlord-letters': 'Landlord Letter Builder — PrivLens',
  '/move-in-checklist': 'Day-1 Move-In Checklist — PrivLens',
  '/login': 'Log In — PrivLens',
  '/signup': 'Create Account — PrivLens',
  '/admin/diagnostics': 'AI Operations — PrivLens',
};

const REGION_SHORT_NAMES: Record<string, string> = {
  california: 'California',
  new_york: 'New York',
  texas: 'Texas',
  ontario: 'Ontario',
  uk: 'UK',
  general: 'Rental',
};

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
  const [draftedFlags, setDraftedFlags] = useState<LeaseCheckFlag[]>([]);
  const [draftedLanguage, setDraftedLanguage] = useState<LanguageCode>('en');
  const [postAuthPath, setPostAuthPath] = useState<AppRoute>('/lease-check');
  const [pendingReportToSave, setPendingReportToSave] = useState<AnalysisReport | null>(null);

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

  useEffect(() => {
    document.title = ROUTE_TITLES[route] ?? ROUTE_TITLES['/'];
  }, [route]);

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

  const resolveCurrentLeaseLabel = useCallback(
    (report?: AnalysisReport) => {
      const match = SAMPLE_LEASES.find((s) => s.id === selectedSampleId);
      if (match) return match.title;
      if (report?.facts.monthlyRentUsd) {
        const cur = report.facts.currencySymbol || '$';
        const regionLabel = REGION_SHORT_NAMES[report.facts.region] ?? 'Rental';
        return `${cur}${report.facts.monthlyRentUsd.toLocaleString()}/mo · ${regionLabel} Lease`;
      }
      return `Checked Lease (${new Date().toLocaleDateString()})`;
    },
    [selectedSampleId]
  );

  const handleAuthSuccess = useCallback(
    async (signedInUser: AuthUser) => {
      setUser(signedInUser);
      if (pendingReportToSave) {
        try {
          const snapshot = buildSavedLeaseFromReport(
            pendingReportToSave,
            resolveCurrentLeaseLabel(pendingReportToSave)
          );
          await saveLeaseToVault(signedInUser, snapshot);
        } catch {
          // Non-fatal: user still lands in Insights Vault
        }
        setPendingReportToSave(null);
      }
      const target = postAuthPath;
      setPostAuthPath('/lease-check');
      navigate(target);
    },
    [navigate, pendingReportToSave, postAuthPath, resolveCurrentLeaseLabel]
  );

  const handleSignOut = useCallback(async () => {
    clearBackendSession();
    await signOutUser();
    setUser(null);
    setDraftedFlags([]);
    setPendingReportToSave(null);
  }, []);

  const handleSaveReportToInsights = useCallback(
    async (report: AnalysisReport) => {
      if (!user) {
        setPendingReportToSave(report);
        setPostAuthPath('/insights');
        navigate('/signup');
        return;
      }
      const snapshot = buildSavedLeaseFromReport(report, resolveCurrentLeaseLabel(report));
      await saveLeaseToVault(user, snapshot);
      navigate('/insights');
    },
    [navigate, resolveCurrentLeaseLabel, user]
  );

  const handleRequireInsightsAuth = useCallback(
    (targetMode: 'login' | 'signup') => {
      setPostAuthPath('/insights');
      navigate(targetMode === 'signup' ? '/signup' : '/login');
    },
    [navigate]
  );

  const handleDraftEmailFromFlags = useCallback(
    (flags: LeaseCheckFlag[], language: LanguageCode) => {
      setDraftedFlags(flags);
      setDraftedLanguage(language);
      navigate('/landlord-letters');
    },
    [navigate]
  );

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
        <Suspense
          fallback={
            <div className="min-h-[calc(100vh-80px)] bg-[var(--pl-bg)]" aria-busy="true" />
          }
        >
          {route === '/' && <LandingPage onNavigate={navigate} />}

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
              onDraftEmailFromFlags={handleDraftEmailFromFlags}
              onSaveToInsights={handleSaveReportToInsights}
            />
          )}

          {route === '/insights' && (
            <InsightsVaultPage
              user={user}
              onNavigate={navigate}
              onRequireAuth={handleRequireInsightsAuth}
            />
          )}

          {route === '/privacy-firewall' && (
            <PrivacyFirewallPage onStartCheck={handleStartLeaseCheck} />
          )}

          {route === '/landlord-letters' && (
            <LandlordLettersPage
              prefilledFlags={draftedFlags}
              prefilledLanguage={draftedLanguage}
              onClearPrefill={() => setDraftedFlags([])}
            />
          )}

          {route === '/move-in-checklist' && <MoveInChecklistPage />}
          {route === '/admin/diagnostics' && (
            <AdminDiagnosticsPage user={user} onNavigate={navigate} />
          )}
        </Suspense>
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
                v2.1 (Nov 2026) — On-device Gemini Nano + Firebase AI Logic Hybrid Privacy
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
                    onClick={() => navigate('/insights')}
                    className="cursor-pointer hover:text-[var(--pl-pink)]"
                  >
                    Renter Insights Vault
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
