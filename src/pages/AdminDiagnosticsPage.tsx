import React, { useEffect, useMemo, useState } from 'react';
import { Activity, ArrowLeft, RefreshCw, ShieldCheck } from 'lucide-react';
import type { AuthUser } from '../lib/authService';
import { fetchAdminDiagnostics, type AiDiagnosticRow } from '../lib/insightsApi';

interface AdminDiagnosticsPageProps {
  user: AuthUser | null;
  onNavigate: (path: string) => void;
}

export function AdminDiagnosticsPage({ user, onNavigate }: AdminDiagnosticsPageProps) {
  const [events, setEvents] = useState<AiDiagnosticRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let current = true;
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    void fetchAdminDiagnostics(user)
      .then((result) => {
        if (current) setEvents(result.events);
      })
      .catch((err: unknown) => {
        if (current) {
          setError(
            err instanceof Error && err.message.includes('403')
              ? 'This Firebase account is not on the diagnostics admin allowlist.'
              : err instanceof Error
              ? err.message
              : 'Could not load diagnostics.'
          );
        }
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [user, refreshKey]);

  const totals = useMemo(() => {
    const count = (predicate: (row: AiDiagnosticRow) => boolean) =>
      events.reduce((sum, row) => sum + (predicate(row) ? Number(row.event_count) : 0), 0);
    return {
      all: count(() => true),
      cloud: count((row) => row.inference_source === 'IN_CLOUD'),
      fallback: count((row) => row.event_type.includes('fallback') || row.error_category !== 'none'),
      appCheck: count((row) => row.error_category === 'app_check'),
    };
  }, [events]);

  return (
    <div className="min-h-[calc(100vh-80px)] bg-[#F7F7F7] py-12 sm:py-16">
      <main className="mx-auto max-w-[1160px] px-5 sm:px-8">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 rounded-md border border-black/[0.12] bg-white px-3 py-2 text-xs font-semibold text-[#4A4A4A] transition-colors hover:border-[#FF0083] hover:text-[#FF0083]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            PrivLens home
          </button>
          <button
            type="button"
            onClick={() => setRefreshKey((value) => value + 1)}
            disabled={!user || loading}
            className="inline-flex items-center gap-1.5 rounded-md border border-black/[0.12] bg-white px-3 py-2 text-xs font-semibold text-[#4A4A4A] transition-colors hover:border-[#0B9E83] hover:text-[#0B6B59] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <section className="lemonade-card rounded-2xl p-6 sm:p-8">
          <div className="flex items-start gap-3 border-b border-black/[0.06] pb-5">
            <span className="rounded-xl bg-[#EBFBF7] p-2.5 text-[#0B9E83]">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-editorial text-2xl font-bold text-[#4A4A4A]">AI operations</h1>
              <p className="mt-1 text-sm text-[#636363]">
                Admin-only, 30-day aggregates for hybrid inference and Firebase AI Logic health.
                Events contain no lease text, account identifiers, or prompts.
              </p>
            </div>
          </div>

          {!user ? (
            <div className="mt-6 rounded-xl bg-[#F7F7F7] px-4 py-5 text-sm text-[#636363]">
              <p>Sign in with the Firebase administrator account to open this restricted dashboard.</p>
              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className="mt-3 rounded-md bg-[#FF0083] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#D1006B]"
              >
                Sign in
              </button>
            </div>
          ) : loading ? (
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className="h-24 animate-pulse rounded-xl bg-[#F4F4F4]" />
              ))}
            </div>
          ) : error ? (
            <div role="alert" className="mt-6 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          ) : (
            <>
              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Recorded events', value: totals.all, color: 'text-[#4A4A4A]' },
                  { label: 'Cloud inference', value: totals.cloud, color: 'text-[#C20064]' },
                  { label: 'Fallback / errors', value: totals.fallback, color: 'text-amber-800' },
                  { label: 'App Check failures', value: totals.appCheck, color: 'text-[#0B6B59]' },
                ].map((metric) => (
                  <div key={metric.label} className="rounded-xl bg-[#F7F7F7] px-4 py-4">
                    <p className="text-xs font-semibold text-[#636363]">{metric.label}</p>
                    <p className={`mt-2 text-2xl font-extrabold tabular-nums ${metric.color}`}>
                      {metric.value.toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#FF0083]" />
                <h2 className="text-sm font-bold text-[#4A4A4A]">Daily diagnostics</h2>
              </div>
              {events.length === 0 ? (
                <p className="mt-3 rounded-xl bg-[#F7F7F7] px-4 py-5 text-sm text-[#636363]">
                  No diagnostic events have been recorded in the last 30 days.
                </p>
              ) : (
                <div className="mt-3 overflow-x-auto rounded-xl border border-black/[0.08]">
                  <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                    <thead className="bg-[#F7F7F7] text-[#636363]">
                      <tr>
                        <th className="px-4 py-3 font-bold">Date</th>
                        <th className="px-4 py-3 font-bold">Event</th>
                        <th className="px-4 py-3 font-bold">Inference</th>
                        <th className="px-4 py-3 font-bold">Outcome</th>
                        <th className="px-4 py-3 text-right font-bold">Count</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.06] bg-white text-[#4A4A4A]">
                      {events.map((row, index) => (
                        <tr key={`${row.event_date}-${row.event_type}-${row.inference_source}-${row.error_category}-${index}`}>
                          <td className="px-4 py-3 tabular-nums">{row.event_date}</td>
                          <td className="px-4 py-3">{row.event_type.replaceAll('_', ' ')}</td>
                          <td className="px-4 py-3">{row.inference_source.replaceAll('_', ' ')}</td>
                          <td className="px-4 py-3">{row.error_category.replaceAll('_', ' ')}</td>
                          <td className="px-4 py-3 text-right font-bold tabular-nums">{Number(row.event_count).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="mt-3 text-[11px] text-[#777777]">
                Aggregates are grouped by day, event, source, and outcome. No renter-level history is kept.
              </p>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
