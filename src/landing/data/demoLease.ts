import type { LanguageCode } from '../../types/lease';

export const DEMO_LEASE = `RESIDENTIAL LEASE AGREEMENT

This Agreement is made between Jordan A. Rivera ("Tenant") and Maple Court Holdings LLC ("Landlord") for the premises at 412 Maple Court, Apt 3B, Springfield.

Section 1. Term
The term of this Agreement is 12 months, beginning April 1, 2026 and ending March 31, 2027. After the initial term, tenancy converts to month-to-month unless either party provides 30 days written notice.

Section 2. Monthly Rent & Grace Period
Tenant agrees to pay monthly rent of $1,850 due on the 1st day of each month. A grace period of 5 days applies. If rent is received after the 5th day, a late fee of $50 (approx. 2.7%) may be assessed.

Section 3. Security Deposit
Tenant shall pay a security deposit of $1,850. The deposit will be returned within 60 days after move-out, less any deductions.

Section 4. Early Termination
If Tenant ends this Agreement before the end of the term, Tenant shall pay a fee equal to two months' rent.

Section 5. Entry
Landlord may enter the premises with 24 hours notice for inspection or repairs.

Contact: Jordan A. Rivera, 555-0142, jordan.rivera@example.com. SSN on file: 123-45-6789. Account for rent: 0001234567.`;

export type DetectionLayer = 'nano' | 'pattern';

export interface DemoPiiSpan {
  token: string;
  text: string;
  layer: DetectionLayer;
  label: string;
}

export const PII_SPANS: DemoPiiSpan[] = [
  { token: '[NAME_1]', text: 'Jordan A. Rivera', layer: 'nano', label: 'Full name' },
  {
    token: '[ADDRESS_1]',
    text: '412 Maple Court, Apt 3B, Springfield',
    layer: 'nano',
    label: 'Street address',
  },
  { token: '[PHONE_1]', text: '555-0142', layer: 'pattern', label: 'Phone number' },
  {
    token: '[EMAIL_1]',
    text: 'jordan.rivera@example.com',
    layer: 'pattern',
    label: 'Email address',
  },
  { token: '[SSN_1]', text: '123-45-6789', layer: 'pattern', label: 'SSN' },
  { token: '[ACCOUNT_1]', text: '0001234567', layer: 'pattern', label: 'Account number' },
];

export interface DemoSafeFact {
  id: string;
  label: string;
  value: string;
}

export const SAFE_FACTS: DemoSafeFact[] = [
  { id: 'rent', label: 'Monthly rent', value: '$1,850' },
  { id: 'term', label: 'Lease term', value: '12 months' },
  { id: 'deposit', label: 'Security deposit', value: '$1,850' },
  { id: 'notice', label: 'Notice to end', value: '30 days written' },
  { id: 'late-fee', label: 'Late fee', value: '$50 after day 5' },
  { id: 'early-exit', label: 'Early termination', value: "2 months' rent" },
];

export interface DemoFlag {
  id: string;
  title: string;
  clauseId: 'section-1' | 'section-2' | 'section-3' | 'section-4' | 'section-5';
  clauseLabel: string;
  why: string;
  ask: string;
}

export const FLAGS: DemoFlag[] = [
  {
    id: 'late-fee',
    title: 'Late fee after a 5-day grace period',
    clauseId: 'section-2',
    clauseLabel: 'Section 2',
    why: 'A $50 fee applies if rent arrives after the 5th. Worth knowing the exact cutoff and how payment is counted.',
    ask: 'Does rent count as received when I send it or when you receive it?',
  },
  {
    id: 'month-to-month',
    title: 'Lease converts to month-to-month after 12 months',
    clauseId: 'section-1',
    clauseLabel: 'Section 1',
    why: 'After the first year, either side can end it with 30 days written notice, which also means terms may change.',
    ask: 'Will the rent or other terms change when the lease becomes month-to-month?',
  },
  {
    id: 'early-termination',
    title: "Early exit costs two months' rent",
    clauseId: 'section-4',
    clauseLabel: 'Section 4',
    why: 'Leaving before March 31, 2027 triggers a fee equal to two months of rent.',
    ask: 'Is there a way to reduce this fee if I find a replacement tenant?',
  },
  {
    id: 'deposit-return',
    title: 'Deposit returned within 60 days',
    clauseId: 'section-3',
    clauseLabel: 'Section 3',
    why: 'The deposit comes back up to 60 days after move-out, minus deductions.',
    ask: 'Will you give me an itemized list of any deductions?',
  },
];

export const NO_FLAGS_FALLBACK = 'No flags found in the part I could read';

export interface TranslatedSpeakSample {
  code: LanguageCode;
  label: string;
  heading: string;
  clauseLabel: string;
  why: string;
  askLabel: string;
  ask: string;
  readAloudLabel: string;
  stopLabel: string;
  voiceNote: string;
}

export const SPEAK_TRANSLATIONS: Record<LanguageCode, TranslatedSpeakSample> = {
  en: {
    code: 'en',
    label: 'English',
    heading: "Early exit costs two months' rent",
    clauseLabel: 'From Section 4',
    why: 'Leaving before March 31, 2027 triggers a fee equal to two months of rent ($3,700).',
    askLabel: 'Question you can ask',
    ask: 'Is there a way to reduce this fee if I find a replacement tenant?',
    readAloudLabel: 'Read this aloud',
    stopLabel: 'Stop visual preview',
    voiceNote: 'Visual waveform preview here. Real slow-paced audio runs inside the workspace.',
  },
  es: {
    code: 'es',
    label: 'Español',
    heading: 'Salir antes cuesta dos meses de alquiler',
    clauseLabel: 'De la Sección 4',
    why: 'Terminar el contrato antes del 31 de marzo de 2027 implica un cargo de dos meses de alquiler ($3,700).',
    askLabel: 'Pregunta que puedes hacer',
    ask: '¿Se puede reducir este cargo si encuentro a una persona que me reemplace?',
    readAloudLabel: 'Leer en voz alta',
    stopLabel: 'Detener vista previa',
    voiceNote: 'Vista visual aquí. El audio real en español funciona dentro de la herramienta.',
  },
  fr: {
    code: 'fr',
    label: 'Français',
    heading: 'Un départ anticipé coûte deux mois de loyer',
    clauseLabel: 'De la Section 4',
    why: 'Quitter le logement avant le 31 mars 2027 entraîne des frais égaux à deux mois de loyer (3 700 $).',
    askLabel: 'Question à poser',
    ask: 'Est-il possible de réduire ces frais si je trouve un locataire remplaçant ?',
    readAloudLabel: 'Lire à voix haute',
    stopLabel: "Arrêter l'aperçu",
    voiceNote: "Aperçu visuel ici. L'audio réel en français fonctionne dans l'espace d'analyse.",
  },
};

export interface LeaseTextSegment {
  type: 'text' | 'pii';
  value: string;
  token?: string;
  piiIndex?: number; // 0..5 matching PII_SPANS order
  layer?: DetectionLayer;
}

export interface ParsedLeaseParagraph {
  id: string;
  clauseId: DemoFlag['clauseId'] | 'header' | 'intro' | 'contact';
  segments: LeaseTextSegment[];
}

/**
 * Splits a text string into plain text and PII token segments using PII_SPANS.
 * Pure deterministic function so Hero, Scene 1, Scene 2, Scene 3, and Scene 4
 * all share the exact same synthetic lease text and PII ordering.
 */
export function tokenizeLeaseText(input: string): LeaseTextSegment[] {
  const segments: LeaseTextSegment[] = [];
  let cursor = 0;

  while (cursor < input.length) {
    let bestMatchIdx = -1;
    let bestPiiIdx = -1;

    for (let i = 0; i < PII_SPANS.length; i += 1) {
      const found = input.indexOf(PII_SPANS[i].text, cursor);
      if (found !== -1 && (bestMatchIdx === -1 || found < bestMatchIdx)) {
        bestMatchIdx = found;
        bestPiiIdx = i;
      }
    }

    if (bestMatchIdx === -1 || bestPiiIdx === -1) {
      segments.push({ type: 'text', value: input.slice(cursor) });
      break;
    }

    if (bestMatchIdx > cursor) {
      segments.push({ type: 'text', value: input.slice(cursor, bestMatchIdx) });
    }

    const span = PII_SPANS[bestPiiIdx];
    segments.push({
      type: 'pii',
      value: span.text,
      token: span.token,
      piiIndex: bestPiiIdx,
      layer: span.layer,
    });

    cursor = bestMatchIdx + span.text.length;
  }

  return segments;
}

function resolveClauseId(paragraph: string): ParsedLeaseParagraph['clauseId'] {
  if (paragraph.startsWith('RESIDENTIAL LEASE')) return 'header';
  if (paragraph.startsWith('Section 1.')) return 'section-1';
  if (paragraph.startsWith('Section 2.')) return 'section-2';
  if (paragraph.startsWith('Section 3.')) return 'section-3';
  if (paragraph.startsWith('Section 4.')) return 'section-4';
  if (paragraph.startsWith('Section 5.')) return 'section-5';
  if (paragraph.startsWith('Contact:')) return 'contact';
  return 'intro';
}

export function parseDemoLeaseParagraphs(): ParsedLeaseParagraph[] {
  return DEMO_LEASE.split('\n\n').map((raw, idx) => ({
    id: `para-${idx}`,
    clauseId: resolveClauseId(raw),
    segments: tokenizeLeaseText(raw),
  }));
}

export const PARSED_DEMO_PARAGRAPHS: ParsedLeaseParagraph[] = parseDemoLeaseParagraphs();

/**
 * Maps a normalized progress (0..1) inside a redaction sweep window [start, end]
 * to how many distinct PII_SPANS (0..PII_SPANS.length) have collapsed into chips.
 */
export function getRedactedSpanCount(
  progress: number,
  sweepStart = 0.18,
  sweepEnd = 0.78
): number {
  if (progress <= sweepStart) return 0;
  if (progress >= sweepEnd) return PII_SPANS.length;
  const local = (progress - sweepStart) / (sweepEnd - sweepStart);
  return Math.min(PII_SPANS.length, Math.max(0, Math.ceil(local * PII_SPANS.length)));
}
