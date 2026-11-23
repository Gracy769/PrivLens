import test from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLE_LEASES } from '../data/sampleLeases';
import { applyRedactions, buildTwoLayerRedactions, auditPayloadForLeaks } from './redaction';
import {
  analyzeFactsLocally,
  buildChecklistText,
  extractLeaseFacts,
  NO_FLAGS_TEXT,
} from './leaseAnalyzer';

test('Extracts accurate facts and flags from Hidden Fees Trap lease with zero PII leaks', () => {
  const lease = SAMPLE_LEASES.find((l) => l.id === 'hidden_fees')!;
  const spans = buildTwoLayerRedactions(lease.content);
  const redacted = applyRedactions(lease.content, spans);
  const facts = extractLeaseFacts(redacted, 'california', 'en');

  assert.equal(facts.monthlyRentUsd, 2400);
  assert.equal(facts.securityDepositUsd, 5400);
  assert.equal(facts.gracePeriodDays, 0);
  assert.equal(facts.landlordEntryNoticeHours, 0);
  assert.equal(facts.hasAutoRenewal, true);
  assert.equal(facts.hasNonRefundableFeeOrDeposit, true);
  assert.equal(facts.hasRepairWaiver, true);

  const leakCheck = auditPayloadForLeaks(JSON.stringify(facts), spans);
  assert.equal(leakCheck.passed, true, `Unexpected leaks: ${leakCheck.potentialLeaks.join(', ')}`);

  const report = analyzeFactsLocally(facts);
  assert.ok(report.flags.length >= 5);
  assert.ok(report.flags.every((f) => f.quotedClause.length > 10 && f.questionForLandlord.length > 10));
});

test('Handles messy OCR lease accurately and translates output to Spanish and French', () => {
  const messy = SAMPLE_LEASES.find((l) => l.id === 'messy_ocr')!;
  const spans = buildTwoLayerRedactions(messy.content);
  const redacted = applyRedactions(messy.content, spans);

  const esFacts = extractLeaseFacts(redacted, 'new_york', 'es');
  assert.equal(esFacts.monthlyRentUsd, 2650);
  assert.equal(esFacts.securityDepositUsd, 5300);
  assert.equal(esFacts.landlordEntryNoticeHours, 4);

  const esReport = analyzeFactsLocally(esFacts);
  assert.ok(esReport.flags.length >= 4);
  assert.ok(esReport.disclaimer.includes('no es asesoría legal'));

  const frFacts = extractLeaseFacts(redacted, 'ontario', 'fr');
  const frReport = analyzeFactsLocally(frFacts);
  assert.ok(frReport.disclaimer.includes('non un avis juridique'));
});

test('Standard clean lease never says "safe" or "legal" and returns safe no-flags wording', () => {
  const clean = SAMPLE_LEASES.find((l) => l.id === 'standard')!;
  const spans = buildTwoLayerRedactions(clean.content);
  const redacted = applyRedactions(clean.content, spans);
  const facts = extractLeaseFacts(redacted, 'general', 'en');
  const report = analyzeFactsLocally(facts);

  assert.equal(report.flags.length, 0);
  assert.equal(report.summary, NO_FLAGS_TEXT.en);
  assert.ok(!report.summary.toLowerCase().includes('this is safe'));
  assert.ok(!report.summary.toLowerCase().includes('this is legal'));

  const exported = buildChecklistText(report);
  assert.ok(exported.includes('PRIVLENS — ANONYMIZED LEASE CHECKLIST'));
  assert.ok(!exported.includes('Jordan Rivera'));
});
