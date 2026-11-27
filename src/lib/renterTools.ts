import type { LanguageCode, LeaseCheckFlag } from '../types/lease';

export type LetterScenarioId =
  | 'late_fee'
  | 'non_refundable_deposit'
  | 'entry_notice'
  | 'auto_renewal'
  | 'repair_waiver'
  | 'sublet_right';

export type LetterTone = 'warm' | 'firm';

export interface LetterTemplateMeta {
  id: LetterScenarioId;
  title: string;
  shortDesc: string;
  defaultProposedValue: string;
  valueLabel: string;
}

export const LETTER_SCENARIOS: LetterTemplateMeta[] = [
  {
    id: 'late_fee',
    title: 'Cap High Late Fee & Add Grace Period',
    shortDesc: 'Ask for a standard 5-day grace period and a reasonable late fee cap.',
    defaultProposedValue: '5-day grace period and 5% cap',
    valueLabel: 'Proposed fair term',
  },
  {
    id: 'non_refundable_deposit',
    title: 'Clarify Non-Refundable Deposit Fee',
    shortDesc: 'Request full itemized refundability based on actual move-out condition.',
    defaultProposedValue: 'fully refundable deposit with itemized receipt within 30 days',
    valueLabel: 'Requested deposit wording',
  },
  {
    id: 'entry_notice',
    title: 'Require 24-Hour Entry Notice',
    shortDesc: 'Protect your home privacy with written advance notice for non-emergencies.',
    defaultProposedValue: 'at least 24 hours written notice',
    valueLabel: 'Requested entry notice',
  },
  {
    id: 'auto_renewal',
    title: 'Switch Auto-Renewal to Month-to-Month',
    shortDesc: 'Avoid getting locked into a surprise 12-month renewal.',
    defaultProposedValue: 'month-to-month conversion with 30 days notice',
    valueLabel: 'Preferred renewal term',
  },
  {
    id: 'repair_waiver',
    title: 'Clarify Major Repair Responsibilities',
    shortDesc: 'Keep structural, plumbing, heating, and appliance repairs with the landlord.',
    defaultProposedValue: 'landlord responsibility for plumbing, heating, and major appliances',
    valueLabel: 'Clarification requested',
  },
  {
    id: 'sublet_right',
    title: 'Allow a Qualified Replacement Tenant',
    shortDesc: 'Ask for reasonable approval if life or job plans force an early move.',
    defaultProposedValue: 'reasonable approval of a qualified replacement tenant',
    valueLabel: 'Requested flexibility',
  },
];

export interface GeneratedLetter {
  subject: string;
  body: string;
}

export function generateLandlordLetter(params: {
  scenario: LetterScenarioId;
  language: LanguageCode;
  tone: LetterTone;
  proposedValue: string;
  moveInDate?: string;
}): GeneratedLetter {
  const { scenario, language, tone, proposedValue, moveInDate } = params;
  const term = proposedValue.trim() || 'standard balanced lease wording';
  const dateNote = moveInDate?.trim() ? ` (${moveInDate.trim()})` : '';

  if (language === 'es') {
    const subjects: Record<LetterScenarioId, string> = {
      late_fee: 'Consulta rápida antes de firmar: período de gracia y recargo por mora',
      non_refundable_deposit: 'Aclaración sobre el depósito de seguridad antes de firmar',
      entry_notice: 'Solicitud de ajuste en la cláusula de aviso de entrada',
      auto_renewal: 'Consulta sobre la cláusula de renovación automática',
      repair_waiver: 'Aclaración sobre responsabilidades de reparaciones mayores',
      sublet_right: 'Consulta sobre reemplazo de inquilino o salida anticipada',
    };

    const opener =
      tone === 'warm'
        ? `Hola,\n\nMuchas gracias por enviar el contrato de alquiler${dateNote}. Me entusiasma mucho mudarme a la propiedad y revisé el documento con calma.`
        : `Estimado propietario/administrador,\n\nGracias por compartir el borrador del contrato de alquiler${dateNote}. Antes de firmar, me gustaría confirmar por escrito un ajuste importante.`;

    const core = `En relación con la cláusula correspondiente, ¿podríamos actualizar el texto para establecer ${term}? Dejar esto claro por escrito nos ayudará a evitar malentendidos durante todo el contrato.`;
    const closer =
      tone === 'warm'
        ? `Quedo muy atento(a) y listo(a) para firmar en cuanto confirmemos este punto. ¡Muchas gracias!\n\nSaludos cordiales,\n[Tu Nombre]`
        : `Agradezco su confirmación por escrito para poder avanzar con la firma del contrato.\n\nAtentamente,\n[Tu Nombre]`;

    return {
      subject: subjects[scenario],
      body: `${opener}\n\n${core}\n\n${closer}`,
    };
  }

  if (language === 'fr') {
    const subjects: Record<LetterScenarioId, string> = {
      late_fee: 'Question rapide avant signature : délai de grâce et frais de retard',
      non_refundable_deposit: 'Précision sur le dépôt de garantie avant signature',
      entry_notice: 'Demande de préavis écrit pour l’accès au logement',
      auto_renewal: 'Question sur la clause de renouvellement automatique',
      repair_waiver: 'Précision sur la prise en charge des réparations majeures',
      sublet_right: 'Question sur un éventuel locataire remplaçant',
    };

    const opener =
      tone === 'warm'
        ? `Bonjour,\n\nMerci beaucoup pour l’envoi du bail${dateNote}. J’ai hâte d’emménager et j’ai pris le temps de lire attentivement chaque clause.`
        : `Bonjour,\n\nMerci pour le projet de bail${dateNote}. Avant signature, je souhaite clarifier par écrit un point essentiel du contrat.`;

    const core = `Concernant cette clause, pourrions-nous ajuster la formulation pour prévoir : ${term} ? Mettre ce point au clair dès maintenant permettra une location sereine pour chacun.`;
    const closer =
      tone === 'warm'
        ? `Je suis prêt(e) à signer dès que nous aurons confirmé ce détail. Merci encore !\n\nBien cordialement,\n[Votre Nom]`
        : `Je vous remercie par avance pour votre confirmation écrite afin de finaliser la signature.\n\nCordialement,\n[Votre Nom]`;

    return {
      subject: subjects[scenario],
      body: `${opener}\n\n${core}\n\n${closer}`,
    };
  }

  // English default
  const subjects: Record<LetterScenarioId, string> = {
    late_fee: 'Quick question before signing: grace period & late fee wording',
    non_refundable_deposit: 'Quick clarification on security deposit refundability',
    entry_notice: 'Small request on advance entry notice clause',
    auto_renewal: 'Question on lease renewal terms before signing',
    repair_waiver: 'Clarifying major repair responsibilities before signing',
    sublet_right: 'Question on replacement tenant option in lease',
  };

  const opener =
    tone === 'warm'
      ? `Hi there,\n\nThank you so much for sending over the lease agreement${dateNote}. I’m really excited about the apartment and read through everything carefully.`
      : `Hello,\n\nThank you for sharing the draft lease agreement${dateNote}. Before signing, I would like to request one written clarification to ensure the terms are balanced.`;

  const core = `Before I sign, could we update this section in writing to specify ${term}? Having that clearly documented up front helps keep expectations smooth for both of us throughout the lease.`;
  const closer =
    tone === 'warm'
      ? `Once we confirm that small update, I’m ready to sign right away. Thanks again!\n\nBest,\n[Your Name]`
      : `Please let me know if we can include this amendment so I can proceed with signing.\n\nSincerely,\n[Your Name]`;

  return {
    subject: subjects[scenario],
    body: `${opener}\n\n${core}\n\n${closer}`,
  };
}

/**
 * Composes one polite, combined landlord email covering multiple detected flags
 * from a PrivLens lease review (runs 100% locally in EN / ES / FR).
 */
export function generateCombinedFlagsLetter(params: {
  flags: LeaseCheckFlag[];
  language: LanguageCode;
  tone: LetterTone;
  moveInDate?: string;
}): GeneratedLetter {
  const { flags, language, tone, moveInDate } = params;
  const dateNote = moveInDate?.trim() ? ` (${moveInDate.trim()})` : '';
  const items = flags.slice(0, 6);

  const bulletList = items
    .map((f, idx) => `${idx + 1}. ${f.title} (${f.sectionRef}): ${f.questionForLandlord}`)
    .join('\n\n');

  if (language === 'es') {
    const opener =
      tone === 'warm'
        ? `Hola,\n\nMuchas gracias por enviar el contrato de alquiler${dateNote}. Me entusiasma mucho mudarme y revisé el documento con atención. Antes de firmar, ¿podríamos aclarar estos ${items.length} punto${items.length === 1 ? '' : 's'} por escrito?`
        : `Estimado propietario/administrador,\n\nGracias por compartir el borrador del contrato${dateNote}. Antes de firmar, solicito confirmar por escrito los siguientes ${items.length} punto${items.length === 1 ? '' : 's'}:`;
    const closer =
      tone === 'warm'
        ? `Quedo muy atento(a) y listo(a) para firmar en cuanto confirmemos estos detalles. ¡Muchas gracias!\n\nSaludos cordiales,\n[Tu Nombre]`
        : `Agradezco su confirmación por escrito para poder avanzar con la firma.\n\nAtentamente,\n[Tu Nombre]`;
    return {
      subject: `Consultas rápidas sobre el contrato antes de firmar (${items.length} punto${items.length === 1 ? '' : 's'})`,
      body: `${opener}\n\n${bulletList}\n\n${closer}`,
    };
  }

  if (language === 'fr') {
    const opener =
      tone === 'warm'
        ? `Bonjour,\n\nMerci beaucoup pour l’envoi du bail${dateNote}. J’ai hâte d’emménager et j’ai lu le contrat attentivement. Avant de signer, pourrions-nous clarifier ces ${items.length} point${items.length === 1 ? '' : 's'} par écrit ?`
        : `Bonjour,\n\nMerci pour le projet de bail${dateNote}. Avant signature, je souhaite clarifier par écrit les ${items.length} point${items.length === 1 ? '' : 's'} suivant${items.length === 1 ? '' : 's'} :`;
    const closer =
      tone === 'warm'
        ? `Je suis prêt(e) à signer dès que nous aurons confirmé ces détails. Merci encore !\n\nBien cordialement,\n[Votre Nom]`
        : `Je vous remercie par avance pour votre confirmation écrite afin de finaliser la signature.\n\nCordialement,\n[Votre Nom]`;
    return {
      subject: `Quelques précisions sur le bail avant signature (${items.length} point${items.length === 1 ? '' : 's'})`,
      body: `${opener}\n\n${bulletList}\n\n${closer}`,
    };
  }

  const opener =
    tone === 'warm'
      ? `Hi there,\n\nThank you so much for sending over the lease agreement${dateNote}. I’m really excited about the place and read through everything carefully. Before I sign, could we quickly clarify these ${items.length} item${items.length === 1 ? '' : 's'} in writing?`
      : `Hello,\n\nThank you for sharing the draft lease agreement${dateNote}. Before signing, I would like to confirm the following ${items.length} item${items.length === 1 ? '' : 's'} in writing so expectations are clear for both of us:`;
  const closer =
    tone === 'warm'
      ? `Once we confirm these quick details, I’m ready to sign right away. Thanks again!\n\nBest,\n[Your Name]`
      : `Please let me know if we can confirm these updates in writing so I can proceed with signing.\n\nSincerely,\n[Your Name]`;

  return {
    subject: `Quick questions on the lease before signing (${items.length} item${items.length === 1 ? '' : 's'})`,
    body: `${opener}\n\n${bulletList}\n\n${closer}`,
  };
}

export function buildMailtoHref(subject: string, body: string): string {
  const safeSubject = subject.trim().slice(0, 180);
  // Keep body comfortably within cross-client mailto URI limits (~1,800 chars)
  const trimmedBody = body.trim();
  const safeBody =
    trimmedBody.length > 1650 ? `${trimmedBody.slice(0, 1647).trim()}...` : trimmedBody;
  return `mailto:?subject=${encodeURIComponent(safeSubject)}&body=${encodeURIComponent(safeBody)}`;
}

export type MoveInRoom =
  | 'Entry & Safety'
  | 'Kitchen'
  | 'Bathroom'
  | 'Living & Bedroom'
  | 'Keys & Meters';

export interface MoveInItem {
  id: string;
  room: MoveInRoom;
  label: string;
  tip: string;
  checked: boolean;
  note: string;
  isCustom?: boolean;
}

export function createCustomMoveInItem(room: MoveInRoom, rawLabel: string): MoveInItem | null {
  const label = rawLabel.trim().slice(0, 120);
  if (label.length < 3) return null;
  return {
    id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    room,
    label,
    tip: 'Custom unit item — note condition and snap a dated photo on move-in day.',
    checked: false,
    note: '',
    isCustom: true,
  };
}

export const INITIAL_MOVE_IN_ITEMS: MoveInItem[] = [
  {
    id: 'smoke_detectors',
    room: 'Entry & Safety',
    label: 'Test smoke & carbon monoxide detectors',
    tip: 'Press test buttons and note battery condition or missing units.',
    checked: false,
    note: '',
  },
  {
    id: 'door_locks',
    room: 'Entry & Safety',
    label: 'Check front door deadbolt, window latches & intercom',
    tip: 'Verify all ground-floor windows lock firmly.',
    checked: false,
    note: '',
  },
  {
    id: 'kitchen_appliances',
    room: 'Kitchen',
    label: 'Test stove burners, oven, fridge cooling & dishwasher',
    tip: 'Take dated photos inside the oven and refrigerator.',
    checked: false,
    note: '',
  },
  {
    id: 'kitchen_plumbing',
    room: 'Kitchen',
    label: 'Run sink & check under-cabinet pipes for leaks',
    tip: 'Look for water stains or damp wood under the sink.',
    checked: false,
    note: '',
  },
  {
    id: 'bath_water',
    room: 'Bathroom',
    label: 'Check hot water pressure, drainage & toilet flush',
    tip: 'Note slow drains, cracked tiles, or peeling caulk immediately.',
    checked: false,
    note: '',
  },
  {
    id: 'bath_ventilation',
    room: 'Bathroom',
    label: 'Verify exhaust fan works and inspect ceiling for mildew',
    tip: 'Prevents unfair mold/moisture deductions at move-out.',
    checked: false,
    note: '',
  },
  {
    id: 'walls_floors',
    room: 'Living & Bedroom',
    label: 'Photograph existing wall scuffs, nail holes & floor scratches',
    tip: 'Capture wide shots + close-ups of every pre-existing mark.',
    checked: false,
    note: '',
  },
  {
    id: 'hvac_outlets',
    room: 'Living & Bedroom',
    label: 'Test heating, A/C thermostat & wall outlets',
    tip: 'Plug a phone charger into outlets to confirm power.',
    checked: false,
    note: '',
  },
  {
    id: 'keys_fobs',
    room: 'Keys & Meters',
    label: 'Count every key, mailbox key, garage fob & utility meter reading',
    tip: 'Write down exact counts so you return the same set at move-out.',
    checked: false,
    note: '',
  },
];

export function calculateChecklistProgress(items: MoveInItem[]): {
  completed: number;
  total: number;
  percent: number;
} {
  const total = items.length;
  const completed = items.filter((i) => i.checked).length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { completed, total, percent };
}

export function exportMoveInReport(items: MoveInItem[], unitLabel: string): string {
  const progress = calculateChecklistProgress(items);
  const lines = [
    'PRIVLENS — DAY-1 MOVE-IN CONDITION RECORD',
    '==========================================',
    `Date: ${new Date().toLocaleDateString()}`,
    `Reference Label (no personal info required): ${unitLabel.trim() || 'Rental Unit'}`,
    `Completed: ${progress.completed}/${progress.total} (${progress.percent}%)`,
    '',
  ];

  items.forEach((item, idx) => {
    lines.push(`${idx + 1}. [${item.checked ? 'X' : ' '}] (${item.room}) ${item.label}`);
    if (item.note.trim()) {
      lines.push(`   Condition note: ${item.note.trim()}`);
    }
  });

  lines.push('');
  lines.push('Tip: Email this list + timestamped photos to your landlord within 48 hours of move-in.');
  return lines.join('\n');
}
