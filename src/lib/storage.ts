import type { AnalysisReport, LanguageCode, RegionCode } from '../types/lease';
import type { MoveInItem } from './renterTools';
import { clearAiCaches } from './hybridAiService';

const OPT_IN_SUMMARY_KEY = 'privlens_anonymized_summaries_v1';
const USER_PREFS_PREFIX = 'privlens_user_prefs_v1_';
const MOVE_IN_STATE_KEY = 'privlens_move_in_checklist_v1';

export interface SavedAnonymizedSummary {
  id: string;
  generatedAt: string;
  language: string;
  flagCount: number;
  monthlyRentUsd: number | null;
  currencySymbol?: string;
  summary: string;
}

export interface UserPreferences {
  language: LanguageCode;
  region: RegionCode;
}

export interface PersistedMoveInState {
  unitLabel: string;
  items: MoveInItem[];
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
    currencySymbol: report.facts.currencySymbol,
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

export function loadUserPreferences(uid?: string | null): UserPreferences | null {
  if (typeof window === 'undefined' || !uid) return null;
  try {
    const raw = window.localStorage.getItem(`${USER_PREFS_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    if (
      (parsed.language === 'en' || parsed.language === 'es' || parsed.language === 'fr') &&
      typeof parsed.region === 'string'
    ) {
      return {
        language: parsed.language,
        region: parsed.region as RegionCode,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveUserPreferences(prefs: UserPreferences, uid?: string | null): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    window.localStorage.setItem(`${USER_PREFS_PREFIX}${uid}`, JSON.stringify(prefs));
  } catch {
    // ignore storage limits
  }
}

export function loadMoveInChecklistState(): PersistedMoveInState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(MOVE_IN_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedMoveInState>;
    if (Array.isArray(parsed.items)) {
      return {
        unitLabel: typeof parsed.unitLabel === 'string' ? parsed.unitLabel : '',
        items: parsed.items,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveMoveInChecklistState(state: PersistedMoveInState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MOVE_IN_STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function clearMoveInChecklistState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(MOVE_IN_STATE_KEY);
  } catch {
    // ignore
  }
}

/**
 * Hard delete: removes all saved opt-in summaries, checklist state,
 * and clears in-memory AI/Nano caches immediately.
 */
export function clearAllStoredData(): void {
  clearAiCaches();
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(OPT_IN_SUMMARY_KEY);
    window.localStorage.removeItem(MOVE_IN_STATE_KEY);
  } catch {
    // ignore
  }
}
