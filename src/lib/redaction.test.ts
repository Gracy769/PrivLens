import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addManualRedaction,
  applyRedactions,
  auditPayloadForLeaks,
  buildTwoLayerRedactions,
  toggleRedactionSpan,
} from './redaction';
import { SAMPLE_LEASES } from '../data/sampleLeases';

test('Layer 2 regex redacts SSN, email, phone, account, address, and names on aggressive lease', () => {
  const trapLease = SAMPLE_LEASES.find((l) => l.id === 'hidden_fees')!;
  const spans = buildTwoLayerRedactions(trapLease.content, []);
  const redacted = applyRedactions(trapLease.content, spans);

  assert.ok(!redacted.includes('555-01-4829'), 'SSN must be redacted');
  assert.ok(!redacted.includes('priya.patel.demo@example.test'), 'Email must be redacted');
  assert.ok(!redacted.includes('(619) 555-0188'), 'Phone must be redacted');
  assert.ok(!redacted.includes('9920148832'), 'Bank account must be redacted');
  assert.ok(!redacted.includes('1840 Sunset Terrace'), 'Street address must be redacted');
  assert.ok(!redacted.includes('Priya Patel'), 'Tenant name must be redacted');
  assert.ok(redacted.includes('[SSN_1]'), 'Inline SSN token must appear');
  assert.ok(redacted.includes('[EMAIL_1]'), 'Inline EMAIL token must appear');
  assert.ok(redacted.includes('Landlord: [NAME_1]\nTenant: [NAME_2]\nTenant SSN: [SSN_1]'), 'Newlines and field labels must never be swallowed across lines');
});

test('Street address redaction includes a trailing ZIP code even without a state', () => {
  const address = 'Property Address: 742 Evergreen Terrace, Apt 4B, 94107';
  const spans = buildTwoLayerRedactions(address, []);
  const redacted = applyRedactions(address, spans);

  assert.ok(!redacted.includes('742 Evergreen Terrace'));
  assert.ok(!redacted.includes('94107'));
  assert.ok(redacted.includes('[ADDRESS_1]'));
});

test('Redacts international IBANs, UK postcodes, labeled postal codes, and non-US phones', () => {
  const source =
    'TENANT: AMINA DESAI; IBAN: GB82 WEST 1234 5698 7654 32; Postcode: SW1A 1AA; Phone: +33 6 12 34 56 78.';
  const spans = buildTwoLayerRedactions(source, []);
  const redacted = applyRedactions(source, spans);

  for (const privateValue of [
    'AMINA DESAI',
    'GB82 WEST 1234 5698 7654 32',
    'SW1A 1AA',
    '+33 6 12 34 56 78',
  ]) {
    assert.ok(!redacted.includes(privateValue), `${privateValue} should be redacted`);
  }
  assert.ok(spans.some((span) => span.category === 'ACCOUNT'));
  assert.ok(spans.some((span) => span.category === 'ZIP'));
  assert.ok(spans.some((span) => span.category === 'PHONE'));
});

test('Redacts named international postal codes without consuming following text', () => {
  const source = 'Postal Code: 75008 Paris is the mailing district.';
  const spans = buildTwoLayerRedactions(source, []);
  const redacted = applyRedactions(source, spans);

  assert.ok(!redacted.includes('75008'));
  assert.ok(redacted.includes('Paris is the mailing district.'));
});

test('Layer 1 Nano candidates merge cleanly with Layer 2 regex without index corruption', () => {
  const sample = 'Tenant: Alex Morgan lives at 120 Oak Street and uses email alex@example.test.';
  const spans = buildTwoLayerRedactions(sample, [
    { text: 'Alex Morgan', category: 'NAME' },
  ]);
  const redacted = applyRedactions(sample, spans);

  assert.ok(!redacted.includes('Alex Morgan'));
  assert.ok(!redacted.includes('120 Oak Street'));
  assert.ok(!redacted.includes('alex@example.test'));
  assert.ok(redacted.includes('[NAME_1]'));
  assert.ok(redacted.includes('[ADDRESS_1]'));
  assert.ok(redacted.includes('[EMAIL_1]'));
});

test('Manual add and remove redactions update redacted output cleanly', () => {
  const text = 'Landlord: Apex Holdings LLC. Contact desk mentions Apex Holdings LLC twice.';
  const initial = buildTwoLayerRedactions(text, []);
  const withManual = addManualRedaction(text, initial, 'Apex Holdings LLC', 'CUSTOM');
  const redacted = applyRedactions(text, withManual);

  assert.ok(!redacted.includes('Apex Holdings LLC'));
  assert.ok(redacted.includes('[CUSTOM_1]'));

  // Restore all custom spans
  const toggled = withManual.reduce(
    (acc, span) => (span.source === 'manual' ? toggleRedactionSpan(acc, span.id) : acc),
    withManual
  );
  const restored = applyRedactions(text, toggled);
  assert.ok(restored.includes('Apex Holdings LLC'));
});

test('Outbound payload leak auditor catches leaked SSN/email/names and passes clean JSON', () => {
  const trapLease = SAMPLE_LEASES.find((l) => l.id === 'hidden_fees')!;
  const spans = buildTwoLayerRedactions(trapLease.content, []);

  const cleanJson = JSON.stringify({
    monthlyRentUsd: 2400,
    lateFeeDescription: '12%',
    clause: 'Monthly rent is $2,400 with no grace period.',
  });
  const passResult = auditPayloadForLeaks(cleanJson, spans);
  assert.equal(passResult.passed, true);
  assert.equal(passResult.potentialLeaks.length, 0);

  const leakyJson = JSON.stringify({
    tenant: 'Priya Patel',
    ssn: '555-01-4829',
  });
  const failResult = auditPayloadForLeaks(leakyJson, spans);
  assert.equal(failResult.passed, false);
  assert.ok(failResult.potentialLeaks.length >= 2);
});
