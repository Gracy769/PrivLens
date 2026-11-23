import type { AnalysisReport } from '../types/lease';

const OPT_IN_SUMMARY_KEY = 'privlens_anonymized_summaries_v1';

export interface SavedAnonymizedSummary {
  id: string;
  generatedAt: string;
  language: string;
  flagCount: number;
  monthlyRentUsd: number | null;
  summary: string;
}

/**
 * Reads opt-in anonymized summaries only. Raw lease text is NEVER stored.
 */
export function loadSavedSummaries(): SavedAnonymizedSummary[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(OPT_IN_SUMMARY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Saves ONLY a minimal anonymized summary when the user explicitly opts in.
 */
export function saveOptInSummary(report: AnalysisReport): SavedAnonymizedSummary[] {
  if (typeof window === 'undefined') return [];
  const entry: SavedAnonymizedSummary = {
    id: report.id,
    generatedAt: report.generatedAt,
    language: report.facts.language,
    flagCount: report.flags.length,
    monthlyRentUsd: report.facts.monthlyRentUsd,
    summary: report.summary,
  };
  const existing = loadSavedSummaries().filter((item) => item.id !== entry.id);
  const next = [entry, ...existing].slice(0, 5);
  try {
    window.localStorage.setItem(OPT_IN_SUMMARY_KEY, JSON.stringify(next));
  } catch {
    // storage unavailable
  }
  return next;
}

/**
 * Hard delete: removes all saved opt-in summaries immediately.
 */
export function clearAllStoredData(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(OPT_IN_SUMMARY_KEY);
  } catch {
    // ignore
  }
}
