import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_LEASE,
  FLAGS,
  NO_FLAGS_FALLBACK,
  PARSED_DEMO_PARAGRAPHS,
  PII_SPANS,
  SAFE_FACTS,
  SPEAK_TRANSLATIONS,
  getRedactedSpanCount,
  tokenizeLeaseText,
} from './demoLease.ts';

test('Every PII_SPANS entry exists in DEMO_LEASE and tokenizes with exact order', () => {
  assert.equal(PII_SPANS.length, 6);
  for (const span of PII_SPANS) {
    assert.ok(
      DEMO_LEASE.includes(span.text),
      `Expected DEMO_LEASE to contain synthetic PII value "${span.text}"`
    );
  }

  const allPiiSegments = tokenizeLeaseText(DEMO_LEASE).filter((s) => s.type === 'pii');
  const uniqueTokens = new Set(allPiiSegments.map((s) => s.token));
  assert.equal(uniqueTokens.size, PII_SPANS.length);

  // Verify two-layer split matches spec: Nano = Name + Address, Pattern = Phone, Email, SSN, Account
  assert.deepEqual(
    PII_SPANS.filter((s) => s.layer === 'nano').map((s) => s.token),
    ['[NAME_1]', '[ADDRESS_1]']
  );
  assert.deepEqual(
    PII_SPANS.filter((s) => s.layer === 'pattern').map((s) => s.token),
    ['[PHONE_1]', '[EMAIL_1]', '[SSN_1]', '[ACCOUNT_1]']
  );
});

test('Flags link to real parsed clause IDs and strictly obey neutral non-legal wording rules', () => {
  const clauseIds = new Set(PARSED_DEMO_PARAGRAPHS.map((p) => p.clauseId));
  const forbidden = /\b(illegal|unfair|unenforceable|safe|guaranteed|ai lawyer)\b/i;

  for (const flag of FLAGS) {
    assert.ok(clauseIds.has(flag.clauseId), `Missing clauseId ${flag.clauseId} in parsed lease`);
    assert.equal(forbidden.test(flag.title), false, `Forbidden word in flag title: ${flag.title}`);
    assert.equal(forbidden.test(flag.why), false, `Forbidden word in flag why: ${flag.why}`);
    assert.equal(forbidden.test(flag.ask), false, `Forbidden word in flag ask: ${flag.ask}`);
  }

  assert.equal(NO_FLAGS_FALLBACK, 'No flags found in the part I could read');
  assert.equal(SAFE_FACTS.length, 6);
  assert.ok(SPEAK_TRANSLATIONS.en && SPEAK_TRANSLATIONS.es && SPEAK_TRANSLATIONS.fr);
});

test('getRedactedSpanCount maps scroll sweep bounds monotonically from 0 to 6', () => {
  assert.equal(getRedactedSpanCount(0), 0);
  assert.equal(getRedactedSpanCount(0.18), 0);
  assert.ok(getRedactedSpanCount(0.5) > 0 && getRedactedSpanCount(0.5) < 6);
  assert.equal(getRedactedSpanCount(0.78), 6);
  assert.equal(getRedactedSpanCount(1), 6);
});
