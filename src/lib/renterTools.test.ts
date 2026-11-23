import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateChecklistProgress,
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

test('Move-in checklist progress math and plain-text export work accurately', () => {
  const updated = INITIAL_MOVE_IN_ITEMS.map((item, idx) =>
    idx < 3 ? { ...item, checked: true, note: idx === 0 ? 'Battery replaced' : '' } : item
  );
  const progress = calculateChecklistProgress(updated);
  assert.equal(progress.completed, 3);
  assert.equal(progress.total, INITIAL_MOVE_IN_ITEMS.length);
  assert.equal(progress.percent, Math.round((3 / INITIAL_MOVE_IN_ITEMS.length) * 100));

  const exported = exportMoveInReport(updated, 'Apt Unit B');
  assert.ok(exported.includes('PRIVLENS — DAY-1 MOVE-IN CONDITION RECORD'));
  assert.ok(exported.includes('Battery replaced'));
  assert.ok(exported.includes('[X]'));
});
