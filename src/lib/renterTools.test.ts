import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMailtoHref,
  calculateChecklistProgress,
  createCustomMoveInItem,
  exportMoveInReport,
  generateLandlordLetter,
  INITIAL_MOVE_IN_ITEMS,
} from './renterTools';

test('Generates landlord negotiation letters cleanly in English, Spanish, and French', () => {
  const en = generateLandlordLetter({
    scenario: 'late_fee',
    language: 'en',
    tone: 'warm',
    proposedValue: '5-day grace period and 5% cap',
  });
  assert.ok(en.subject.toLowerCase().includes('grace period'));
  assert.ok(en.body.includes('5-day grace period and 5% cap'));

  const es = generateLandlordLetter({
    scenario: 'entry_notice',
    language: 'es',
    tone: 'firm',
    proposedValue: '24 horas de aviso por escrito',
  });
  assert.ok(es.body.includes('24 horas de aviso por escrito'));
  assert.ok(es.body.includes('Estimado propietario'));

  const fr = generateLandlordLetter({
    scenario: 'auto_renewal',
    language: 'fr',
    tone: 'warm',
    proposedValue: 'préavis de 30 jours',
  });
  assert.ok(fr.body.includes('préavis de 30 jours'));
  assert.ok(fr.body.includes('Bonjour'));
});

test('Move-in checklist progress math, custom items, and plain-text export work accurately', () => {
  const custom = createCustomMoveInItem('Living & Bedroom', 'Balcony sliding door latch');
  assert.ok(custom);
  assert.equal(custom.isCustom, true);
  assert.equal(createCustomMoveInItem('Kitchen', 'hi'), null);

  const combined = [...INITIAL_MOVE_IN_ITEMS, custom];
  const updated = combined.map((item, idx) =>
    idx < 3 ? { ...item, checked: true, note: idx === 0 ? 'Battery replaced' : '' } : item
  );
  const progress = calculateChecklistProgress(updated);
  assert.equal(progress.completed, 3);
  assert.equal(progress.total, INITIAL_MOVE_IN_ITEMS.length + 1);
  assert.equal(progress.percent, Math.round((3 / (INITIAL_MOVE_IN_ITEMS.length + 1)) * 100));

  const exported = exportMoveInReport(updated, 'Apt Unit B');
  assert.ok(exported.includes('PRIVLENS — DAY-1 MOVE-IN CONDITION RECORD'));
  assert.ok(exported.includes('Battery replaced'));
  assert.ok(exported.includes('Balcony sliding door latch'));
  assert.ok(exported.includes('[X]'));
});

test('buildMailtoHref safely encodes subject and caps long bodies cleanly', () => {
  const href = buildMailtoHref('Quick lease question & update', 'Hello,\n\nCan we clarify 5%?');
  assert.ok(href.startsWith('mailto:?subject='));
  assert.ok(href.includes('Quick%20lease%20question%20%26%20update'));
  assert.ok(href.includes('5%25'));

  const longHref = buildMailtoHref('Long draft', 'A'.repeat(2500));
  assert.ok(longHref.endsWith('...'));
});
