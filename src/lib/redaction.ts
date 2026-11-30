import type {
  LeakAuditResult,
  PiiCategory,
  RedactionSource,
  RedactionSpan,
} from '../types/lease';
import {
  filterFalsePositiveNanoEntities,
  sanitizeUntrustedDocumentText,
} from './nanoEngine';

interface CandidateSpan {
  start: number;
  end: number;
  original: string;
  category: PiiCategory;
  source: RedactionSource;
}

const REGEX_PATTERNS: Array<{ category: PiiCategory; regex: RegExp; group?: number }> = [
  // SSNs: 123-45-6789, 123 45 6789, or labeled 9 digits
  {
    category: 'SSN',
    regex: /\b\d{3}[-\s]\d{2}[-\s]\d{4}\b/g,
  },
  {
    category: 'SSN',
    regex: /\b(?:SSN|Social\s+Security(?:\s+Number)?)\s*[:#-]?\s*(\d{9})\b/gi,
    group: 1,
  },
  // Emails
  {
    category: 'EMAIL',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  // Account / Routing / Driver's License numbers (supports "Account for rent: 0001234567" and "Acct #9920148832")
  {
    category: 'ACCOUNT',
    regex:
      /\b(?:Acct|Account|Routing|IBAN|DL|Driver'?s?\s*License|ID)(?:[ \t]+(?:for[ \t]+[A-Za-z]+|No\.?|Number))?[ \t]*[:#]?[ \t]*([A-Z0-9-]{6,20})\b/gi,
    group: 1,
  },
  // International Bank Account Numbers, including the common spaced format
  {
    category: 'ACCOUNT',
    regex: /\b(?:IBAN[ \t]*[:#]?[ \t]*)?([A-Z]{2}\d{2}(?:[ \t]?[A-Z0-9]){11,30})\b/gi,
    group: 1,
  },
  // Date of Birth (DOB)
  {
    category: 'CUSTOM',
    regex:
      /\b(?:DOB|Date[ \t]+of[ \t]+Birth)[ \t]*[:#]?[ \t]*(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}-\d{2}-\d{2}|[A-Z][a-z]{2,8}[ \t]+\d{1,2},?[ \t]+\d{4})\b/gi,
    group: 1,
  },
  // UK National Insurance Number (e.g. AB 12 34 56 C or official test QQ 12 34 56 C)
  {
    category: 'SSN',
    regex: /\b[A-Z]{2}[ \t]?\d{2}[ \t]?\d{2}[ \t]?\d{2}[ \t]?[A-D]\b/g,
  },
  // Phone numbers (US/CA + International +44/+33/+49 formats)
  {
    category: 'PHONE',
    regex:
      /(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\b\d{3})[\s.-]\d{3}[\s.-]\d{4}\b|\+\d{1,3}[\s.-]?(?:\(0\)[\s.-]?)?\d{2,5}[\s.-]\d{3,6}(?:[\s.-]\d{2,5}){0,2}\b/g,
  },
  // Street addresses with optional unit/apt and city/state/zip (US, CA, UK suffixes, single-line safe)
  {
    category: 'ADDRESS',
    regex:
      /\b\d{1,6}[ \t]+[A-Za-z0-9.'-]+(?:[ \t]+[A-Za-z0-9.'-]+){0,3}[ \t]+(?:Avenue|Ave\.?|Street|St\.?|Road|Rd\.?|Boulevard|Blvd\.?|Terrace|Ter\.?|Lane|Ln\.?|Drive|Dr\.?|Court|Ct\.?|Way|Place|Pl\.?|Parkway|Pkwy\.?|Crescent|Cres\.?|Close|Mews|Square|Sq\.?|Circle|Cir\.?|Trail|Trl\.?|Highway|Hwy\.?|Gardens|Row)(?:[, \t]+(?:Apt\.?|Unit|Flat|Suite|Ste\.?|#)[ \t]*[A-Za-z0-9-]+)?(?:,[ \t]*[A-Za-z.]+(?:[ \t]+[A-Za-z.]+)*(?:,[ \t]*[A-Z]{2}(?:[ \t]+\d{5}(?:-\d{4})?)?)?|,[ \t]*\d{5}(?:-\d{4})?)?/gi,
  },
  // P.O. Box mailing addresses
  {
    category: 'ADDRESS',
    regex:
      /\bP\.?[ \t]*O\.?[ \t]*Box[ \t]+\d{1,7}(?:,[ \t]*[A-Za-z. ]+,[ \t]*[A-Z]{2}(?:[ \t]+\d{5}(?:-\d{4})?)?)?/gi,
  },
  // Standalone ZIP / Postal codes near state abbreviations or labeled
  {
    category: 'ZIP',
    regex:
      /\b(?:[A-Z]{2}[ \t]+|ZIP(?:[ \t]+Code)?[ \t]*[:#]?[ \t]*)(\d{5}(?:-\d{4})?|[A-Z]\d[A-Z] ?\d[A-Z]\d)\b/g,
    group: 1,
  },
  // Labeled international postal formats and UK postcodes
  {
    category: 'ZIP',
    regex: /\b(?:Postal[ \t]+Code|Postcode|PIN[ \t]+Code)[ \t]*[:#]?[ \t]*([A-Z0-9][A-Z0-9 -]{1,8}[A-Z0-9])\b/gi,
    group: 1,
  },
  {
    category: 'ZIP',
    regex: /\b(?:GIR[ \t]?0AA|[A-Z]{1,2}\d[A-Z\d]?[ \t]?\d[ABD-HJLNP-UW-Z]{2})\b/gi,
  },
  // International numbers with country code, spaces, parentheses, or hyphens
  {
    category: 'PHONE',
    regex: /\+\d{1,3}(?:[ \t().-]*\d){7,14}\b/g,
  },
  // Preamble party names: e.g. between Jordan A. Rivera ("Tenant") and Maple Court Holdings LLC ("Landlord")
  {
    category: 'NAME',
    regex:
      /\b(?:between|and)[ \t]+([A-Z][A-Za-z.'-]+(?:[ \t]+[A-Z][A-Za-z0-9&.'-]+){1,4})[ \t]*\(["']?(?:Tenant|Lessee|Landlord|Lessor|Owner|Resident)["']?\)/gi,
    group: 1,
  },
  // Labeled personal names (strictly single-line via [ \t]+)
  {
    category: 'NAME',
    regex:
      /\b(?:Tenant|Lessee|Co-?signer|Emergency[ \t]+Contact|Resident|Contact|c\/o)[ \t]*:[ \t]*([A-Z][a-zA-Z'-]+(?:[ \t]+[A-Z][a-zA-Z'-]+){1,2})/gi,
    group: 1,
  },
  // Landlord individual or named entity on labeled line (strictly single-line)
  {
    category: 'NAME',
    regex:
      /\b(?:Landlord|Lessor|Property[ \t]+Manager)[ \t]*:[ \t]*([A-Z][A-Za-z0-9&.'-]+(?:[ \t]+[A-Z][A-Za-z0-9&.'-]+){1,4})/gi,
    group: 1,
  },
];

function collectRegexCandidates(text: string): CandidateSpan[] {
  const candidates: CandidateSpan[] = [];

  for (const rule of REGEX_PATTERNS) {
    const regex = new RegExp(rule.regex.source, rule.regex.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      let value = match[0];
      let start = match.index;

      if (rule.group && match[rule.group]) {
        const groupVal = match[rule.group];
        const offsetInMatch = match[0].indexOf(groupVal);
        if (offsetInMatch >= 0) {
          start = match.index + offsetInMatch;
          value = groupVal;
        }
      }

      const trimmed = value.trim();
      if (!trimmed) continue;
      // Avoid matching words like "Account Holder" or "ID Verification" as account numbers
      if (rule.category === 'ACCOUNT' && !/\d/.test(trimmed)) continue;
      if (rule.category === 'ZIP' && !/\d/.test(trimmed)) continue;
      const leadTrim = value.indexOf(trimmed);
      const finalStart = start + Math.max(0, leadTrim);
      const finalEnd = finalStart + trimmed.length;

      candidates.push({
        start: finalStart,
        end: finalEnd,
        original: text.slice(finalStart, finalEnd),
        category: rule.category,
        source: 'regex',
      });
    }
  }

  return candidates;
}

const CATEGORY_PRIORITY: Record<PiiCategory, number> = {
  SSN: 8,
  EMAIL: 7,
  ACCOUNT: 6,
  PHONE: 5,
  ADDRESS: 4,
  NAME: 3,
  ZIP: 2,
  CUSTOM: 9,
};

/**
 * Merges Layer 1 (on-device Nano AI entities) + Layer 2 (deterministic regex pass)
 * into clean, non-overlapping, deterministically indexed RedactionSpans.
 */
export function buildTwoLayerRedactions(
  rawText: string,
  nanoCandidates: Array<{ text: string; category: PiiCategory }> = []
): RedactionSpan[] {
  const allCandidates: CandidateSpan[] = [];

  // Layer 1: Filter Nano false positives, then locate verified entities in rawText
  const verifiedNano = filterFalsePositiveNanoEntities(nanoCandidates, rawText);
  const lowerRaw = rawText.toLowerCase();
  const isWordChar = (ch: string | undefined) => Boolean(ch && /[A-Za-z0-9_]/.test(ch));

  for (const item of verifiedNano) {
    const needle = item.text.trim();
    if (needle.length < 2) continue;
    let searchFrom = 0;
    const lowerNeedle = needle.toLowerCase();
    const requireWordBoundary = needle.length <= 5 && /^[A-Za-z]+$/.test(needle);

    while (searchFrom < rawText.length) {
      const idx = lowerRaw.indexOf(lowerNeedle, searchFrom);
      if (idx === -1) break;
      const endIdx = idx + needle.length;
      if (
        !requireWordBoundary ||
        (!isWordChar(rawText[idx - 1]) && !isWordChar(rawText[endIdx]))
      ) {
        allCandidates.push({
          start: idx,
          end: endIdx,
          original: rawText.slice(idx, endIdx),
          category: item.category,
          source: 'nano',
        });
      }
      searchFrom = endIdx;
    }
  }

  // Layer 2: Mandatory deterministic regex pass (always runs!)
  allCandidates.push(...collectRegexCandidates(rawText));

  // Deduplicate and resolve overlaps: longer match or higher priority wins
  allCandidates.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return CATEGORY_PRIORITY[b.category] - CATEGORY_PRIORITY[a.category];
  });

  const nonOverlapping: CandidateSpan[] = [];
  for (const cand of allCandidates) {
    const prev = nonOverlapping[nonOverlapping.length - 1];
    if (!prev || cand.start >= prev.end) {
      nonOverlapping.push(cand);
    } else {
      // Overlap: keep higher priority / longer span
      const candScore =
        CATEGORY_PRIORITY[cand.category] * 1000 + (cand.end - cand.start);
      const prevScore =
        CATEGORY_PRIORITY[prev.category] * 1000 + (prev.end - prev.start);
      if (candScore > prevScore) {
        nonOverlapping[nonOverlapping.length - 1] = cand;
      }
    }
  }

  return assignTokens(nonOverlapping);
}

function assignTokens(candidates: CandidateSpan[]): RedactionSpan[] {
  const counters: Record<PiiCategory, number> = {
    NAME: 0,
    SSN: 0,
    PHONE: 0,
    EMAIL: 0,
    ADDRESS: 0,
    ACCOUNT: 0,
    ZIP: 0,
    CUSTOM: 0,
  };
  const valueToToken = new Map<string, string>();

  return candidates.map((c, index) => {
    const key = `${c.category}:${c.original.toLowerCase()}`;
    let token = valueToToken.get(key);
    if (!token) {
      counters[c.category] += 1;
      token = `[${c.category}_${counters[c.category]}]`;
      valueToToken.set(key, token);
    }
    return {
      id: `red_${index}_${c.start}_${c.end}`,
      start: c.start,
      end: c.end,
      original: c.original,
      token,
      category: c.category,
      source: c.source,
      active: true,
    };
  });
}

/**
 * Adds a manual user-specified redaction term across all matching occurrences
 * in rawText without breaking existing non-overlapping spans.
 */
export function addManualRedaction(
  rawText: string,
  existingSpans: RedactionSpan[],
  term: string,
  category: PiiCategory = 'CUSTOM'
): RedactionSpan[] {
  const cleanTerm = term.trim();
  if (cleanTerm.length < 2) return existingSpans;

  const lowerRaw = rawText.toLowerCase();
  const lowerTerm = cleanTerm.toLowerCase();
  const newMatches: CandidateSpan[] = [];
  let searchFrom = 0;

  while (searchFrom < rawText.length) {
    const idx = lowerRaw.indexOf(lowerTerm, searchFrom);
    if (idx === -1) break;
    newMatches.push({
      start: idx,
      end: idx + cleanTerm.length,
      original: rawText.slice(idx, idx + cleanTerm.length),
      category,
      source: 'manual',
    });
    searchFrom = idx + cleanTerm.length;
  }

  if (newMatches.length === 0) return existingSpans;

  // Keep existing spans that don't collide with the new manual selection
  const preserved = existingSpans.filter(
    (s) => !newMatches.some((m) => m.start < s.end && m.end > s.start)
  );

  // Determine next custom counter
  const existingCount = preserved.filter((s) => s.category === category).length;
  const token = `[${category}_${existingCount + 1}]`;

  const addedSpans: RedactionSpan[] = newMatches.map((m, idx) => ({
    id: `manual_${Date.now()}_${idx}_${m.start}`,
    start: m.start,
    end: m.end,
    original: m.original,
    token,
    category,
    source: 'manual',
    active: true,
  }));

  return [...preserved, ...addedSpans].sort((a, b) => a.start - b.start);
}

/**
 * Toggles a specific redaction span on or off (allows user to remove false positives).
 */
export function toggleRedactionSpan(
  spans: RedactionSpan[],
  spanId: string
): RedactionSpan[] {
  return spans.map((s) => (s.id === spanId ? { ...s, active: !s.active } : s));
}

/**
 * Renders the fully redacted document string from rawText and active spans.
 */
export function applyRedactions(
  rawText: string,
  spans: RedactionSpan[]
): string {
  const activeSpans = spans
    .filter((s) => s.active)
    .sort((a, b) => a.start - b.start);

  if (activeSpans.length === 0) return rawText;

  let result = '';
  let cursor = 0;

  for (const span of activeSpans) {
    if (span.start < cursor) continue;
    result += rawText.slice(cursor, span.start);
    result += span.token;
    cursor = span.end;
  }

  result += rawText.slice(cursor);
  return result;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const SURNAME_STOPWORDS = new Set([
  'llc',
  'inc',
  'ltd',
  'corp',
  'group',
  'realty',
  'living',
  'properties',
  'holdings',
  'residential',
  'management',
  'apartments',
  'homes',
  'trust',
]);

/**
 * Verifies that the exact outbound JSON payload contains zero raw PII patterns
 * and zero active redacted values (including short names & standalone surnames)
 * before allowing a cloud API request.
 */
export function auditPayloadForLeaks(
  payloadJson: string,
  spans: RedactionSpan[]
): LeakAuditResult {
  const leaks: string[] = [];
  // Normalize raw and JSON-escaped invisible Unicode chars (zero-width spaces, bidi overrides, soft hyphens)
  // so obfuscated PII like "123\u200B-45-6789" can never slip past regex or span checks.
  const normalizedPayload = sanitizeUntrustedDocumentText(
    payloadJson.replace(/\\u(?:00ad|200[b-f]|202[a-e]|206[0-f]|feff)/gi, '')
  );
  const lowerPayload = normalizedPayload.toLowerCase();

  // Check active redacted original values against outbound JSON
  for (const span of spans) {
    if (!span.active) continue;
    const orig = sanitizeUntrustedDocumentText(span.original).trim();
    if (orig.length >= 4) {
      if (lowerPayload.includes(orig.toLowerCase())) {
        leaks.push(`Redacted ${span.category} value appeared in payload`);
      }
    } else if (orig.length === 3 && /^[A-Za-z]{3}$/.test(orig)) {
      const wb = new RegExp(`\\b${escapeRegex(orig)}\\b`, 'i');
      if (wb.test(normalizedPayload)) {
        leaks.push(`Redacted ${span.category} value appeared in payload`);
      }
    }

    // Secondary surname leak check: if "Priya Patel" is redacted, catch standalone "Patel"
    if (span.category === 'NAME') {
      const words = orig.split(/\s+/).filter((w) => /^[A-Za-z'-]{4,}$/.test(w));
      if (words.length >= 2) {
        const surname = words[words.length - 1];
        if (!SURNAME_STOPWORDS.has(surname.toLowerCase())) {
          const surnameRegex = new RegExp(`\\b${escapeRegex(surname)}\\b`, 'i');
          if (surnameRegex.test(normalizedPayload)) {
            leaks.push(`Redacted NAME surname appeared in payload`);
          }
        }
      }
    }
  }

  // Deterministic pattern check on outbound JSON
  if (
    /\b\d{3}[-\s]\d{2}[-\s]\d{4}\b/.test(normalizedPayload) ||
    /\b[A-Z]{2}[ \t]?\d{2}[ \t]?\d{2}[ \t]?\d{2}[ \t]?[A-D]\b/.test(normalizedPayload)
  ) {
    leaks.push('SSN or national ID pattern detected in outbound payload');
  }
  if (/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/.test(normalizedPayload)) {
    leaks.push('Email address detected in outbound payload');
  }
  if (
    /(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\b\d{3})[\s.-]\d{3}[\s.-]\d{4}\b|\+\d{1,3}[\s.-]?(?:\(0\)[\s.-]?)?\d{2,5}[\s.-]\d{3,6}(?:[\s.-]\d{2,5}){0,2}\b/.test(
      normalizedPayload
    )
  ) {
    leaks.push('Phone number detected in outbound payload');
  }
  if (
    /\b(?:Acct|Account|Routing|IBAN|DL|Driver'?s?\s*License)(?:[ \t]+(?:for[ \t]+[A-Za-z]+|No\.?|Number))?[ \t]*[:#]?[ \t]*(?=[A-Z0-9-]*\d)[A-Z0-9-]{6,20}\b/i.test(
      normalizedPayload
    )
  ) {
    leaks.push('Account or license number detected in outbound payload');
  }
  if (
    /\b(?:DOB|Date[ \t]+of[ \t]+Birth)[ \t]*[:#]?[ \t]*\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/i.test(
      normalizedPayload
    )
  ) {
    leaks.push('Date of birth detected in outbound payload');
  }
  if (
    /\b\d{1,6}[ \t]+[A-Za-z0-9.'-]+(?:[ \t]+[A-Za-z0-9.'-]+){0,3}[ \t]+(?:Avenue|Ave\.?|Street|St\.?|Road|Rd\.?|Boulevard|Blvd\.?|Terrace|Ter\.?|Lane|Ln\.?|Drive|Dr\.?|Court|Ct\.?|Way|Place|Pl\.?|Parkway|Pkwy\.?|Crescent|Close|Mews)\b/i.test(
      normalizedPayload
    )
  ) {
    leaks.push('Street address detected in outbound payload');
  }

  const uniqueLeaks = Array.from(new Set(leaks));
  return {
    passed: uniqueLeaks.length === 0,
    potentialLeaks: uniqueLeaks,
    payloadBytes: new TextEncoder().encode(payloadJson).length,
  };
}
