import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compareTwoLeases,
  computeCostBreakdown,
  computeRenewalForecast,
  extractMandatoryExtrasFromFacts,
  type SavedAnonymizedLease,
} from './insightsMath';
import { extractLeaseFacts } from './leaseAnalyzer';

function makeSampleSavedLease(overrides: Partial<SavedAnonymizedLease> = {}): SavedAnonymizedLease {
  const facts = extractLeaseFacts(
    'Monthly rent is $2,200. Security deposit is $2,200. 12 months term. 30 days notice. Late fee 5%.',
    'california',
    'en'
  );
  return {
    id: 'lease_a',
    label: 'Maple St Apartment',
    region: 'california',
    currencySymbol: '$',
    monthlyRent: 2200,
    securityDeposit: 2200,
    monthlyExtras: 150,
    leaseTermMonths: 12,
    noticePeriodDays: 30,
    lateFeePercent: 5,
    hasAutoRenewal: false,
    flagCount: 1,
    highFlagCount: 0,
    facts,
    createdAt: '2026-11-27T00:00:00.000Z',
    ...overrides,
  };
}

test('computeCostBreakdown calculates true monthly, Day-1 move-in cash, 12-month total, and share percentages', () => {
  const lease = makeSampleSavedLease({
    monthlyRent: 2400,
    monthlyExtras: 120,
    securityDeposit: 4800,
    leaseTermMonths: 12,
    lateFeePercent: 12,
  });

  const breakdown = computeCostBreakdown(lease, 2300);
  assert.equal(breakdown.effectiveMonthlyCost, 2520);
  assert.equal(breakdown.dayOneMoveInCash, 7320); // 2520 + 4800
  assert.equal(breakdown.annualBaseRent, 28800);
  assert.equal(breakdown.annualExtras, 1440);
  assert.equal(breakdown.annualTotalOutlay, 35040); // 28800 + 1440 + 4800
  assert.equal(breakdown.oneLateFeeRisk, 288); // 12% of 2400
  assert.equal(breakdown.budgetDeltaMonthly, 220); // 2520 - 2300
  assert.equal(
    breakdown.shares.baseRentPct + breakdown.shares.extrasPct + breakdown.shares.depositPct,
    100
  );
});

test('computeRenewalForecast projects 3-year compounding curves and auto-renewal cutoff day accurately', () => {
  const lease = makeSampleSavedLease({
    monthlyRent: 2000,
    monthlyExtras: 0,
    leaseTermMonths: 12,
    noticePeriodDays: 90,
    hasAutoRenewal: true,
  });

  const forecast = computeRenewalForecast(lease, 5);
  assert.equal(forecast.points.length, 3);
  assert.equal(forecast.points[0].selectedMonthly, 2000);
  assert.equal(forecast.points[1].selectedMonthly, 2100);
  assert.equal(forecast.points[2].selectedMonthly, 2205);
  assert.equal(forecast.threeYearSelectedTotal, (2000 + 2100 + 2205) * 12);
  assert.equal(forecast.threeYearExtraOverFlat, (100 + 205) * 12);
  assert.equal(forecast.noticeDeadlineDay, 270); // 360 - 90
  assert.equal(forecast.hasAutoRenewal, true);
});

test('compareTwoLeases identifies lower-cost and lower-risk apartment accurately', () => {
  const cleanApt = makeSampleSavedLease({
    id: 'apt_clean',
    label: 'Quiet Standard 1BR',
    monthlyRent: 1950,
    monthlyExtras: 50,
    securityDeposit: 1950,
    flagCount: 0,
    highFlagCount: 0,
  });

  const trapApt = makeSampleSavedLease({
    id: 'apt_trap',
    label: 'Luxury Loft (Hidden Fees)',
    monthlyRent: 2400,
    monthlyExtras: 175,
    securityDeposit: 5400,
    flagCount: 6,
    highFlagCount: 5,
  });

  const cmp = compareTwoLeases(cleanApt, trapApt);
  assert.equal(cmp.lowerCostWinnerId, 'apt_clean');
  assert.equal(cmp.lowerRiskWinnerId, 'apt_clean');
  assert.ok(cmp.annualSavingsIfChoosingLowerCost > 9000);
  assert.equal(cmp.moveInDiff, cmp.costB.dayOneMoveInCash - cmp.costA.dayOneMoveInCash);
});

test('extractMandatoryExtrasFromFacts parses explicit amenity, trash, and parking fees from redacted excerpts', () => {
  const facts = extractLeaseFacts(
    'Section 1. Fees. Monthly rent is $2,100. Mandatory amenity fee of $65 and trash fee of $35 and parking fee of $125 apply monthly.',
    'general',
    'en'
  );
  facts.anonymizedClauses.push({
    sectionRef: 'Section 1',
    category: 'fees',
    redactedExcerpt:
      'Mandatory amenity fee of $65, trash fee of $35, and parking fee of $125 apply monthly.',
  });

  const extras = extractMandatoryExtrasFromFacts(facts);
  assert.equal(extras.length, 3);
  const sum = extras.reduce((acc, item) => acc + item.monthlyAmount, 0);
  assert.equal(sum, 225);
});
