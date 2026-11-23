import type {
  AnalysisReport,
  AnonymizedLeaseFacts,
  InferenceOrigin,
  LanguageCode,
  LeaseCheckFlag,
  LeaseClauseSnippet,
  RegionCode,
} from '../types/lease';

function parseMoney(matchStr: string | undefined): number | null {
  if (!matchStr) return null;
  const cleaned = matchStr.replace(/[$,\s]/g, '');
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? num : null;
}

interface ParsedSection {
  sectionRef: string;
  body: string;
}

function splitIntoSections(redactedText: string): ParsedSection[] {
  const lines = redactedText.split(/\r?\n/);
  const sections: ParsedSection[] = [];
  let currentRef = 'General Terms';
  let buffer: string[] = [];

  const headingRegex =
    /^\s*(?:Section\s+\d+|Clause\s+\d+|Article\s+\d+|\d+\.\s*[A-Z][A-Z\s&/-]{2,})[.:]?/i;

  for (const line of lines) {
    if (headingRegex.test(line)) {
      if (buffer.length > 0) {
        sections.push({
          sectionRef: currentRef,
          body: buffer.join(' ').replace(/\s+/g, ' ').trim(),
        });
        buffer = [];
      }
      const refMatch = line.match(
        /^\s*((?:Section|Clause|Article)\s+\d+|\d+\.\s*[A-Z][A-Z\s&/-]{2,24})/i
      );
      currentRef = refMatch ? refMatch[1].trim() : line.trim().slice(0, 32);
      buffer.push(line.trim());
    } else if (line.trim()) {
      buffer.push(line.trim());
    }
  }

  if (buffer.length > 0) {
    sections.push({
      sectionRef: currentRef,
      body: buffer.join(' ').replace(/\s+/g, ' ').trim(),
    });
  }

  return sections.length > 0
    ? sections
    : [{ sectionRef: 'Lease Document', body: redactedText.replace(/\s+/g, ' ').trim() }];
}

function findMatchingSection(
  sections: ParsedSection[],
  pattern: RegExp
): { sectionRef: string; excerpt: string } | null {
  for (const sec of sections) {
    if (pattern.test(sec.body)) {
      const excerpt =
        sec.body.length > 260 ? `${sec.body.slice(0, 257).trim()}...` : sec.body;
      return { sectionRef: sec.sectionRef, excerpt };
    }
  }
  return null;
}

/**
 * Extracts compact, structured, anonymized facts from the ALREADY-REDACTED lease text.
 * Only this JSON (never the full raw lease) is approved and sent to the cloud.
 */
export function extractLeaseFacts(
  redactedText: string,
  region: RegionCode,
  language: LanguageCode
): AnonymizedLeaseFacts {
  const normalized = redactedText.replace(/\s+/g, ' ');
  const sections = splitIntoSections(redactedText);

  // Rent
  const rentMatch =
    normalized.match(/(?:monthly\s+rent(?:\s+of|\s+is)?|rent\s+is)\s*\$?([\d,]+(?:\.\d{2})?)/i) ||
    normalized.match(/\$([\d,]+(?:\.\d{2})?)\s*(?:\/\s*mo|per\s+month)/i);
  const monthlyRentUsd = parseMoney(rentMatch?.[1]);

  // Security Deposit
  const depositMatch =
    normalized.match(/(?:security\s+deposit(?:\s+of|\s+is)?)\s*\$?([\d,]+(?:\.\d{2})?)/i) ||
    normalized.match(/(?:pays|pay)\s*\$([\d,]+(?:\.\d{2})?)\s+security\s+deposit/i);
  const securityDepositUsd = parseMoney(depositMatch?.[1]);

  const depositToRentRatio =
    monthlyRentUsd && securityDepositUsd
      ? Number((securityDepositUsd / monthlyRentUsd).toFixed(2))
      : null;

  // Lease Term
  const termMatch = normalized.match(/\b(\d{1,2})[\s-]*(?:months?|mos\.?)\b/i);
  const leaseTermMonths = termMatch ? Number(termMatch[1]) : null;

  // Notice period
  const noticeMatch =
    normalized.match(/(?:notice|prior)[^.]{0,45}?(\d{1,3})\s*days/i) ||
    normalized.match(/(\d{1,3})\s*days?\s*(?:written\s+)?(?:non-?renewal\s+)?notice/i);
  const noticePeriodDays = noticeMatch ? Number(noticeMatch[1]) : null;

  // Late fee
  const lateFeePercentMatch = normalized.match(/late\s+(?:fee|charge)[^.]{0,50}?(\d{1,2}(?:\.\d+)?)\s*%/i);
  const lateFeeDollarMatch = normalized.match(/late\s+(?:fee|charge)[^.]{0,50}?\$([\d,]+(?:\.\d{2})?)/i);
  const lateFeeDollar = parseMoney(lateFeeDollarMatch?.[1]);
  let lateFeePercentEstimate: number | null = lateFeePercentMatch
    ? Number(lateFeePercentMatch[1])
    : null;
  if (lateFeePercentEstimate === null && lateFeeDollar && monthlyRentUsd) {
    lateFeePercentEstimate = Number(((lateFeeDollar / monthlyRentUsd) * 100).toFixed(1));
  }
  const lateFeeDescription = lateFeePercentMatch
    ? `${lateFeePercentMatch[1]}%${lateFeeDollar ? ` ($${lateFeeDollar})` : ''}`
    : lateFeeDollar
    ? `$${lateFeeDollar}${lateFeePercentEstimate ? ` (~${lateFeePercentEstimate}%)` : ''}`
    : null;

  // Grace period
  const noGrace = /no\s+grace\s+period/i.test(normalized);
  const graceMatch =
    normalized.match(/grace\s+period\s+of\s+(\d{1,2})\s*days?/i) ||
    normalized.match(/after\s+(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+days?\s+(?:late|of\s+the\s+month)/i);
  const gracePeriodDays = noGrace ? 0 : graceMatch ? Number(graceMatch[1]) : null;

  // Entry notice hours
  const entryWithoutNotice = /enter[^.]{0,60}without\s+(?:prior\s+)?notice/i.test(normalized);
  const entryHoursMatch = normalized.match(
    /(?:enter|entry|access)[^.]{0,70}?(\d{1,2})\s*(?:hours?|hrs?)/i
  );
  const landlordEntryNoticeHours = entryWithoutNotice
    ? 0
    : entryHoursMatch
    ? Number(entryHoursMatch[1])
    : null;

  // Clause flags
  const hasAutoRenewal = /automatically\s+renew/i.test(normalized);
  const hasNonRefundableFeeOrDeposit = /non-?refundable/i.test(normalized);
  const hasRepairWaiver =
    /(?:as-?is|pay\s+for\s+all\s+repairs|waives\s+claims\s+for\s+heating|all\s+interior\s+repairs)/i.test(
      normalized
    );
  const hasUnilateralEntry =
    entryWithoutNotice || (landlordEntryNoticeHours !== null && landlordEntryNoticeHours < 24);
  const hasStrictNoSublet =
    /(?:subleas(?:ing|e)|subletting)[^.]{0,50}strictly\s+prohibited/i.test(normalized);
  const hasJointSeveralLiability = /jointly\s+and\s+severally\s+liable/i.test(normalized);
  const hasEarlyTerminationPenalty =
    /(?:early\s+termination\s+(?:penalty|fee)|breaking\s+the\s+lease)[^.]{0,90}?(?:\d+\s+months|\$[\d,]+)/i.test(
      normalized
    );

  // Collect grounded anonymized clauses
  const clauseChecks: Array<{ category: string; regex: RegExp }> = [
    { category: 'late_fees', regex: /late\s+(?:fee|charge|penalties)|grace\s+period/i },
    { category: 'security_deposit', regex: /security\s+deposit|non-?refundable/i },
    { category: 'auto_renewal', regex: /automatically\s+renew|non-?renewal\s+notice/i },
    { category: 'landlord_entry', regex: /right\s+of\s+entry|enter\s+the|access|entry\s+notice/i },
    { category: 'repairs_habitability', regex: /as-?is|repairs|habitable|maintenance/i },
    { category: 'subletting_early_exit', regex: /sublet|subleas|early\s+termination|breaking\s+the\s+lease/i },
    { category: 'joint_liability', regex: /jointly\s+and\s+severally/i },
  ];

  const anonymizedClauses: LeaseClauseSnippet[] = [];
  const detectedClauseCategories: string[] = [];

  for (const check of clauseChecks) {
    const found = findMatchingSection(sections, check.regex);
    if (found) {
      detectedClauseCategories.push(check.category);
      anonymizedClauses.push({
        sectionRef: found.sectionRef,
        category: check.category,
        redactedExcerpt: found.excerpt,
      });
    }
  }

  return {
    documentType: 'residential_rental_lease',
    region,
    language,
    monthlyRentUsd,
    securityDepositUsd,
    depositToRentRatio,
    leaseTermMonths,
    noticePeriodDays,
    lateFeeDescription,
    lateFeePercentEstimate,
    gracePeriodDays,
    landlordEntryNoticeHours,
    hasAutoRenewal,
    hasNonRefundableFeeOrDeposit,
    hasRepairWaiver,
    hasUnilateralEntry,
    hasStrictNoSublet,
    hasJointSeveralLiability,
    hasEarlyTerminationPenalty,
    detectedClauseCategories,
    anonymizedClauses,
  };
}

export const DISCLAIMERS: Record<LanguageCode, string> = {
  en: 'Things to check — General informational guide only, not legal advice. Tenant laws vary widely by city and state.',
  es: 'Puntos para revisar — Guía informativa general, no es asesoría legal. Las leyes de inquilinos varían mucho según la ciudad o el estado.',
  fr: 'Points à vérifier — Guide d’information général uniquement, et non un avis juridique. Les droits des locataires varient selon la région.',
};

export const NO_FLAGS_TEXT: Record<LanguageCode, string> = {
  en: 'No flags found in what I could read. Always review the full document carefully or check with a local tenant-rights clinic before signing.',
  es: 'No se encontraron alertas en lo que pude leer. Revisa siempre el contrato completo o consulta una organización local de derechos de inquilinos antes de firmar.',
  fr: 'Aucun point d’alerte détecté dans ce qui a pu être lu. Relisez toujours le bail complet ou consultez un organisme local de défense des locataires avant de signer.',
};

function getClause(facts: AnonymizedLeaseFacts, category: string): LeaseClauseSnippet {
  return (
    facts.anonymizedClauses.find((c) => c.category === category) || {
      sectionRef: 'Lease Terms',
      category,
      redactedExcerpt: 'Referenced in extracted lease terms.',
    }
  );
}

/**
 * Deterministic, multi-language (EN / ES / FR) grounded clause analyzer.
 * Used when running strictly offline/on-device or when Firebase $API_KEY has not yet been configured.
 */
export function analyzeFactsLocally(
  facts: AnonymizedLeaseFacts,
  stage1Source: InferenceOrigin = 'LOCAL_FALLBACK',
  stage2Source: InferenceOrigin = 'LOCAL_FALLBACK',
  modelUsed = 'Local Deterministic Lease Engine'
): AnalysisReport {
  const lang = facts.language;
  const flags: LeaseCheckFlag[] = [];

  // 1. High late fee or zero grace period
  if (
    (facts.lateFeePercentEstimate !== null && facts.lateFeePercentEstimate > 5) ||
    facts.gracePeriodDays === 0
  ) {
    const clause = getClause(facts, 'late_fees');
    const copy = {
      en: {
        title: 'High late fee or missing grace period',
        plainLanguage: `This lease sets a late fee of ${facts.lateFeeDescription ?? 'a significant amount'}${facts.gracePeriodDays === 0 ? ' with no grace period' : ''}. Missing the due date by even a few hours could trigger steep extra costs.`,
        typicalComparison:
          'General note: Late fees above 5% of monthly rent or without a 3–5 day grace period are unusual in many areas and may be capped locally.',
        question:
          'Hi, could we add a 5-day grace period and cap the late fee at 5% of monthly rent before I sign?',
      },
      es: {
        title: 'Recargo por mora alto o sin período de gracia',
        plainLanguage: `Este contrato establece un recargo por mora de ${facts.lateFeeDescription ?? 'un monto elevado'}${facts.gracePeriodDays === 0 ? ' y sin días de gracia' : ''}. Un retraso mínimo podría generar cargos fuertes.`,
        typicalComparison:
          'Nota general: Los recargos mayores al 5% del alquiler mensual o sin 3 a 5 días de gracia suelen ser inusuales en muchas zonas.',
        question:
          'Hola, ¿podríamos incluir un período de gracia de 5 días y limitar el recargo por mora al 5% del alquiler antes de firmar?',
      },
      fr: {
        title: 'Frais de retard élevés ou absence de délai de grâce',
        plainLanguage: `Ce bail prévoit des frais de retard de ${facts.lateFeeDescription ?? 'un montant élevé'}${facts.gracePeriodDays === 0 ? ' sans aucun délai de grâce' : ''}. Un léger retard peut coûter cher.`,
        typicalComparison:
          'Note générale : Des pénalités supérieures à 5 % du loyer ou sans délai de grâce de 3 à 5 jours sont inhabituelles dans de nombreuses régions.',
        question:
          'Bonjour, pourrions-nous ajouter un délai de grâce de 5 jours et plafonner les frais de retard à 5 % du loyer avant signature ?',
      },
    }[lang];

    flags.push({
      id: 'flag_late_fee',
      severity: 'high',
      category: 'Late Fees & Grace Period',
      title: copy.title,
      plainLanguage: copy.plainLanguage,
      quotedClause: clause.redactedExcerpt,
      sectionRef: clause.sectionRef,
      typicalComparison: copy.typicalComparison,
      questionForLandlord: copy.question,
    });
  }

  // 2. Non-refundable deposit / high deposit ratio
  if (
    facts.hasNonRefundableFeeOrDeposit ||
    (facts.depositToRentRatio !== null && facts.depositToRentRatio > 1.5)
  ) {
    const clause = getClause(facts, 'security_deposit');
    const copy = {
      en: {
        title: facts.hasNonRefundableFeeOrDeposit
          ? 'Non-refundable security deposit or automatic move-out fee'
          : 'High upfront security deposit',
        plainLanguage: `The deposit is ${facts.securityDepositUsd ? `$${facts.securityDepositUsd.toLocaleString()}` : 'listed as elevated'}${facts.depositToRentRatio ? ` (${facts.depositToRentRatio}x monthly rent)` : ''}${facts.hasNonRefundableFeeOrDeposit ? ' and includes a non-refundable portion you will not get back even if you leave the unit spotless.' : '.'}`,
        typicalComparison:
          'General note: Many regions limit security deposits to 1–2 months of rent and restrict non-refundable deposit deductions.',
        question:
          'Could you clarify why part of the deposit is non-refundable, and confirm in writing the itemized return timeline at move-out?',
      },
      es: {
        title: facts.hasNonRefundableFeeOrDeposit
          ? 'Depósito no reembolsable o cobro automático de salida'
          : 'Depósito de seguridad muy alto',
        plainLanguage: `El depósito es de ${facts.securityDepositUsd ? `$${facts.securityDepositUsd.toLocaleString()}` : 'un monto alto'}${facts.depositToRentRatio ? ` (${facts.depositToRentRatio}x el alquiler)` : ''}${facts.hasNonRefundableFeeOrDeposit ? ' e incluye una parte no reembolsable aunque entregues el lugar impecable.' : '.'}`,
        typicalComparison:
          'Nota general: Muchas jurisdicciones limitan el depósito a 1–2 meses de alquiler y regulan los cargos no reembolsables.',
        question:
          '¿Podría explicar por qué una parte del depósito no es reembolsable y confirmar por escrito el plazo de devolución detallada?',
      },
      fr: {
        title: facts.hasNonRefundableFeeOrDeposit
          ? 'Dépôt non remboursable ou frais automatiques de sortie'
          : 'Dépôt de garantie particulièrement élevé',
        plainLanguage: `Le dépôt s’élève à ${facts.securityDepositUsd ? `$${facts.securityDepositUsd.toLocaleString()}` : 'un montant élevé'}${facts.depositToRentRatio ? ` (${facts.depositToRentRatio}x le loyer)` : ''}${facts.hasNonRefundableFeeOrDeposit ? ' et inclut une partie non remboursable même si le logement est rendu impeccable.' : '.'}`,
        typicalComparison:
          'Note générale : De nombreuses régions plafonnent le dépôt à 1–2 mois de loyer et encadrent les frais non remboursables.',
        question:
          'Pouvez-vous préciser pourquoi une partie du dépôt est non remboursable et confirmer par écrit le délai de restitution détaillé ?',
      },
    }[lang];

    flags.push({
      id: 'flag_deposit',
      severity: 'high',
      category: 'Security Deposit',
      title: copy.title,
      plainLanguage: copy.plainLanguage,
      quotedClause: clause.redactedExcerpt,
      sectionRef: clause.sectionRef,
      typicalComparison: copy.typicalComparison,
      questionForLandlord: copy.question,
    });
  }

  // 3. Landlord entry without adequate notice
  if (facts.hasUnilateralEntry) {
    const clause = getClause(facts, 'landlord_entry');
    const copy = {
      en: {
        title:
          facts.landlordEntryNoticeHours === 0
            ? 'Landlord entry with no prior notice'
            : `Short landlord entry notice (${facts.landlordEntryNoticeHours} hours)`,
        plainLanguage:
          facts.landlordEntryNoticeHours === 0
            ? 'This clause lets the landlord enter your home at any time without telling you first—even for routine checks or showings.'
            : `The lease allows entry with only ${facts.landlordEntryNoticeHours} hours notice, giving you very little time to prepare or be present.`,
        typicalComparison:
          'General note: Standard leases typically provide at least 24 hours written notice before non-emergency entry.',
        question:
          'Can we update the entry clause to require at least 24 hours written notice for non-emergency visits?',
      },
      es: {
        title:
          facts.landlordEntryNoticeHours === 0
            ? 'Entrada del propietario sin aviso previo'
            : `Aviso de entrada muy corto (${facts.landlordEntryNoticeHours} horas)`,
        plainLanguage:
          facts.landlordEntryNoticeHours === 0
            ? 'Esta cláusula permite al propietario entrar a tu vivienda en cualquier momento sin avisarte antes, incluso para visitas rutinarias.'
            : `El contrato permite la entrada con solo ${facts.landlordEntryNoticeHours} horas de aviso, lo cual da muy poco margen.`,
        typicalComparison:
          'Nota general: Los contratos estándar suelen incluir al menos 24 horas de aviso por escrito para visitas que no sean de emergencia.',
        question:
          '¿Podemos ajustar la cláusula de entrada para establecer al menos 24 horas de aviso por escrito salvo emergencias?',
      },
      fr: {
        title:
          facts.landlordEntryNoticeHours === 0
            ? 'Entrée du propriétaire sans préavis'
            : `Préavis d’entrée très court (${facts.landlordEntryNoticeHours} heures)`,
        plainLanguage:
          facts.landlordEntryNoticeHours === 0
            ? 'Cette clause autorise le propriétaire à entrer dans le logement à tout moment sans vous prévenir au préalable.'
            : `Le bail autorise l’accès avec seulement ${facts.landlordEntryNoticeHours} heures de préavis, ce qui laisse peu de temps pour vous organiser.`,
        typicalComparison:
          'Note générale : Les baux courants prévoient généralement au moins 24 heures de préavis écrit hors urgence.',
        question:
          'Pouvons-nous modifier la clause d’accès pour prévoir au moins 24 heures de préavis écrit hors cas d’urgence ?',
      },
    }[lang];

    flags.push({
      id: 'flag_entry',
      severity: 'high',
      category: 'Privacy & Entry Notice',
      title: copy.title,
      plainLanguage: copy.plainLanguage,
      quotedClause: clause.redactedExcerpt,
      sectionRef: clause.sectionRef,
      typicalComparison: copy.typicalComparison,
      questionForLandlord: copy.question,
    });
  }

  // 4. Repair waiver / As-Is burden
  if (facts.hasRepairWaiver) {
    const clause = getClause(facts, 'repairs_habitability');
    const copy = {
      en: {
        title: 'Tenant pays for major repairs or waives habitability rights',
        plainLanguage:
          'This wording shifts costly building repairs (like plumbing, heating, pest control, or appliances) onto you even when you did not cause the damage.',
        typicalComparison:
          'General note: In most places, landlords remain responsible for keeping essential systems (heating, plumbing, structure) working.',
        question:
          'Could we clarify that I am only responsible for damage I cause, while major plumbing, heating, and appliance repairs stay with the landlord?',
      },
      es: {
        title: 'El inquilino asume reparaciones mayores o renuncia a reclamos',
        plainLanguage:
          'Esta redacción traslada reparaciones costosas (plomería, calefacción, plagas o electrodomésticos) a tu cuenta, incluso si no causaste el problema.',
        typicalComparison:
          'Nota general: En la mayoría de los lugares, el propietario es responsable de mantener los sistemas esenciales en condiciones habitables.',
        question:
          '¿Podemos dejar claro por escrito que solo cubro daños causados por mí y que plomería, calefacción y electrodomésticos corresponden al propietario?',
      },
      fr: {
        title: 'Réparations majeures transférées au locataire',
        plainLanguage:
          'Cette clause vous fait payer des réparations importantes (plomberie, chauffage, nuisibles ou électroménager) même si vous n’êtes pas responsable.',
        typicalComparison:
          'Note générale : Dans la plupart des régions, le propriétaire doit assurer le bon fonctionnement des équipements essentiels.',
        question:
          'Pouvons-nous préciser que le propriétaire reste responsable des réparations majeures (plomberie, chauffage, appareils) hors dégradation de ma part ?',
      },
    }[lang];

    flags.push({
      id: 'flag_repairs',
      severity: 'high',
      category: 'Repairs & Habitability',
      title: copy.title,
      plainLanguage: copy.plainLanguage,
      quotedClause: clause.redactedExcerpt,
      sectionRef: clause.sectionRef,
      typicalComparison: copy.typicalComparison,
      questionForLandlord: copy.question,
    });
  }

  // 5. Auto-renewal with long notice
  if (facts.hasAutoRenewal) {
    const clause = getClause(facts, 'auto_renewal');
    const copy = {
      en: {
        title: `Automatic lease renewal${facts.noticePeriodDays ? ` (${facts.noticePeriodDays}-day notice trap)` : ''}`,
        plainLanguage: `If you forget to send written notice${facts.noticePeriodDays ? ` at least ${facts.noticePeriodDays} days early` : ''}, the lease locks you into another full year automatically.`,
        typicalComparison:
          'General note: Many standard leases convert to month-to-month after year one with a 30-day notice window.',
        question:
          'Can this convert to month-to-month after the initial term with 30 days notice instead of auto-renewing for a full year?',
      },
      es: {
        title: `Renovación automática${facts.noticePeriodDays ? ` (aviso de ${facts.noticePeriodDays} días)` : ''}`,
        plainLanguage: `Si olvidas enviar un aviso por escrito${facts.noticePeriodDays ? ` con al menos ${facts.noticePeriodDays} días de anticipación` : ''}, quedas comprometido por otro año completo.`,
        typicalComparison:
          'Nota general: Muchos contratos pasan a mes a mes tras el primer año con un aviso de 30 días.',
        question:
          '¿Podría pasar a contrato mes a mes con aviso de 30 días al terminar el año en lugar de renovarse automáticamente por 12 meses?',
      },
      fr: {
        title: `Renouvellement automatique${facts.noticePeriodDays ? ` (préavis de ${facts.noticePeriodDays} jours)` : ''}`,
        plainLanguage: `Si vous oubliez d’envoyer un préavis écrit${facts.noticePeriodDays ? ` au moins ${facts.noticePeriodDays} jours avant la fin` : ''}, vous êtes réengagé pour une année entière.`,
        typicalComparison:
          'Note générale : Beaucoup de baux passent au mois le mois après la première année avec un préavis de 30 jours.',
        question:
          'Le bail peut-il passer en renouvellement mensuel avec un préavis de 30 jours après la première année plutôt qu’un réengagement d’un an ?',
      },
    }[lang];

    flags.push({
      id: 'flag_autorenewal',
      severity: 'high',
      category: 'Auto-Renewal & Notice',
      title: copy.title,
      plainLanguage: copy.plainLanguage,
      quotedClause: clause.redactedExcerpt,
      sectionRef: clause.sectionRef,
      typicalComparison: copy.typicalComparison,
      questionForLandlord: copy.question,
    });
  }

  // 6. Strict no-sublet or heavy early exit penalty
  if (facts.hasStrictNoSublet || facts.hasEarlyTerminationPenalty) {
    const clause = getClause(facts, 'subletting_early_exit');
    const copy = {
      en: {
        title: 'Strict subletting ban or steep early exit fee',
        plainLanguage:
          'If your job, health, or life plans change mid-lease, this clause blocks subletting and/or charges multiple months of rent upfront to leave early.',
        typicalComparison:
          'General note: Fairer leases often allow reasonable subletting with landlord approval or cap early break fees once a new tenant moves in.',
        question:
          'If I ever need to relocate early, would you allow a qualified replacement tenant so I am not charged multiple months of rent?',
      },
      es: {
        title: 'Prohibición estricta de subarriendo o multa alta por salida anticipada',
        plainLanguage:
          'Si tus planes laborales o personales cambian a mitad del contrato, esta cláusula prohíbe subarrendar y/o cobra varios meses de alquiler por salir antes.',
        typicalComparison:
          'Nota general: Contratos más equilibrados suelen permitir buscar un reemplazo calificado con aprobación razonable del propietario.',
        question:
          'Si necesito mudarme antes de tiempo, ¿aceptarían un inquilino de reemplazo calificado para evitar pagar varios meses de penalización?',
      },
      fr: {
        title: 'Interdiction stricte de sous-location ou pénalité de départ élevée',
        plainLanguage:
          'En cas de changement imprévu en cours de bail, cette clause interdit la sous-location et/ou impose plusieurs mois de loyer de pénalité.',
        typicalComparison:
          'Note générale : Des baux plus équilibrés autorisent souvent un locataire remplaçant qualifié avec l’accord raisonnable du bailleur.',
        question:
          'Si je dois déménager plus tôt que prévu, accepteriez-vous un locataire remplaçant qualifié afin d’éviter plusieurs mois de pénalité ?',
      },
    }[lang];

    flags.push({
      id: 'flag_sublet_exit',
      severity: 'clarify',
      category: 'Subletting & Early Exit',
      title: copy.title,
      plainLanguage: copy.plainLanguage,
      quotedClause: clause.redactedExcerpt,
      sectionRef: clause.sectionRef,
      typicalComparison: copy.typicalComparison,
      questionForLandlord: copy.question,
    });
  }

  // 7. Joint and several liability
  if (facts.hasJointSeveralLiability) {
    const clause = getClause(facts, 'joint_liability');
    const copy = {
      en: {
        title: 'Joint and several roommate liability',
        plainLanguage:
          'Everyone on the lease is individually responsible for 100% of the total rent. If a roommate stops paying or moves out, the landlord can collect the full balance from you.',
        typicalComparison:
          'General note: Common in shared US leases, though individual-room leases avoid putting one roommate on the hook for another.',
        question:
          'Can each roommate have an individual addendum for their share, or what is the process if one roommate needs to be replaced mid-lease?',
      },
      es: {
        title: 'Responsabilidad solidaria entre compañeros de piso',
        plainLanguage:
          'Cada inquilino responde por el 100% del alquiler total. Si un compañero deja de pagar, el propietario puede cobrarte el monto completo.',
        typicalComparison:
          'Nota general: Es común en contratos compartidos, pero vale la pena acordar por escrito cómo reemplazar a un compañero si se muda.',
        question:
          '¿Cada compañero puede tener un anexo por su parte, o cuál es el procedimiento si alguien necesita ceder su habitación?',
      },
      fr: {
        title: 'Clause de solidarité entre colocataires',
        plainLanguage:
          'Chaque locataire est responsable de 100 % du loyer total. Si un colocataire cesse de payer, le propriétaire peut vous réclamer la totalité.',
        typicalComparison:
          'Note générale : Fréquente en colocation, mais il est utile de préciser comment remplacer un colocataire en cours de bail.',
        question:
          'Est-il possible d’avoir un bail individuel par chambre ou de préciser la procédure de remplacement d’un colocataire ?',
      },
    }[lang];

    flags.push({
      id: 'flag_joint_liability',
      severity: 'clarify',
      category: 'Co-Tenant Liability',
      title: copy.title,
      plainLanguage: copy.plainLanguage,
      quotedClause: clause.redactedExcerpt,
      sectionRef: clause.sectionRef,
      typicalComparison: copy.typicalComparison,
      questionForLandlord: copy.question,
    });
  }

  const highCount = flags.filter((f) => f.severity === 'high').length;
  const clarifyCount = flags.filter((f) => f.severity === 'clarify').length;

  const summary =
    flags.length === 0
      ? NO_FLAGS_TEXT[lang]
      : {
          en: `Found ${flags.length} item${flags.length === 1 ? '' : 's'} to double-check (${highCount} high attention, ${clarifyCount} worth clarifying) based strictly on your anonymized lease facts.`,
          es: `Se encontraron ${flags.length} punto${flags.length === 1 ? '' : 's'} para revisar (${highCount} de alta atención, ${clarifyCount} para aclarar) usando únicamente tus datos anonimizados.`,
          fr: `${flags.length} point${flags.length === 1 ? '' : 's'} à vérifier détecté${flags.length === 1 ? '' : 's'} (${highCount} priorité élevée, ${clarifyCount} à clarifier) uniquement à partir de vos faits anonymisés.`,
        }[lang];

  return {
    id: `rep_${Date.now()}`,
    flags,
    summary,
    facts,
    stage1Source,
    stage2Source,
    modelUsed,
    generatedAt: new Date().toISOString(),
    disclaimer: DISCLAIMERS[lang],
  };
}

/**
 * Generates a portable plain-text checklist users can bring to a landlord
 * or tenant-rights clinic. Contains zero raw personal data.
 */
export function buildChecklistText(report: AnalysisReport): string {
  const lines: string[] = [
    'PRIVLENS — ANONYMIZED LEASE CHECKLIST',
    '====================================================',
    `Generated: ${new Date(report.generatedAt).toLocaleString()}`,
    `Notice: ${report.disclaimer}`,
    `Hybrid Pipeline: Stage 1 (${report.stage1Source}) -> Stage 2 (${report.stage2Source} · ${report.modelUsed})`,
    '',
    'KEY ANONYMIZED LEASE TERMS',
    '--------------------------',
    `Monthly Rent: ${report.facts.monthlyRentUsd ? `$${report.facts.monthlyRentUsd.toLocaleString()}` : 'Not clearly stated'}`,
    `Security Deposit: ${report.facts.securityDepositUsd ? `$${report.facts.securityDepositUsd.toLocaleString()}` : 'Not clearly stated'}`,
    `Lease Term: ${report.facts.leaseTermMonths ? `${report.facts.leaseTermMonths} months` : 'Not clearly stated'}`,
    `Notice Period: ${report.facts.noticePeriodDays ? `${report.facts.noticePeriodDays} days` : 'Not clearly stated'}`,
    `Late Fee: ${report.facts.lateFeeDescription ?? 'Not clearly stated'}`,
    '',
    'THINGS TO CHECK & QUESTIONS FOR YOUR LANDLORD',
    '---------------------------------------------',
  ];

  if (report.flags.length === 0) {
    lines.push(report.summary);
  } else {
    report.flags.forEach((flag, idx) => {
      lines.push(`${idx + 1}. [${flag.severity.toUpperCase()}] ${flag.title} (${flag.sectionRef})`);
      lines.push(`   Plain language: ${flag.plainLanguage}`);
      lines.push(`   Quoted clause: "${flag.quotedClause}"`);
      lines.push(`   General context: ${flag.typicalComparison}`);
      lines.push(`   Ask landlord: "${flag.questionForLandlord}"`);
      lines.push('');
    });
  }

  return lines.join('\n');
}
