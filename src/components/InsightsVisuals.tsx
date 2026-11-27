import React from 'react';
import {
  formatMoney,
  type CostBreakdown,
  type LeaseComparisonResult,
  type RenewalForecast,
} from '../lib/insightsMath';

/* ============================================================================
 * 1. Pictorial SVG Donut + Stacked Cost Breakdown
 * ========================================================================== */
export function CostBreakdownVisual({ breakdown }: { breakdown: CostBreakdown }) {
  const cur = breakdown.currencySymbol;
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  const baseFrac = breakdown.shares.baseRentPct / 100;
  const depositFrac = breakdown.shares.depositPct / 100;
  const extrasFrac = breakdown.shares.extrasPct / 100;

  const baseLen = circumference * baseFrac;
  const depositLen = circumference * depositFrac;
  const extrasLen = circumference * extrasFrac;

  const depositOffset = -baseLen;
  const extrasOffset = -(baseLen + depositLen);

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
      {/* SVG Donut Ring */}
      <div className="md:col-span-5 flex flex-col items-center justify-center">
        <div className="relative w-44 h-44 flex items-center justify-center">
          <svg
            viewBox="0 0 150 150"
            className="w-full h-full -rotate-90"
            role="img"
            aria-label={`First-year outlay breakdown: ${breakdown.shares.baseRentPct}% base rent, ${breakdown.shares.depositPct}% deposit, ${breakdown.shares.extrasPct}% recurring extras`}
          >
            <circle cx="75" cy="75" r={radius} fill="none" stroke="#F1F1F1" strokeWidth="18" />
            {baseLen > 0 && (
              <circle
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke="#FF0083"
                strokeWidth="18"
                strokeDasharray={`${baseLen} ${circumference}`}
                strokeDashoffset={0}
              />
            )}
            {depositLen > 0 && (
              <circle
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke="#14D8B4"
                strokeWidth="18"
                strokeDasharray={`${depositLen} ${circumference}`}
                strokeDashoffset={depositOffset}
              />
            )}
            {extrasLen > 0 && (
              <circle
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke="#4A4A4A"
                strokeWidth="18"
                strokeDasharray={`${extrasLen} ${circumference}`}
                strokeDashoffset={extrasOffset}
              />
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
            <span className="text-[11px] font-semibold text-[#7A7A7A]">First-term total</span>
            <span className="mt-0.5 text-lg font-extrabold text-[#4A4A4A] tabular-nums">
              {formatMoney(breakdown.annualTotalOutlay, cur)}
            </span>
          </div>
        </div>
      </div>

      {/* Breakdown Rows & Tabular Figures */}
      <div className="md:col-span-7 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-[#FAFAFA] border border-black/[0.06] p-4">
            <p className="text-xs font-semibold text-[#7A7A7A]">Effective monthly cost</p>
            <p className="mt-1 text-xl font-extrabold text-[#4A4A4A] tabular-nums">
              {formatMoney(breakdown.effectiveMonthlyCost, cur)}
              <span className="text-xs font-medium text-[#8C8C8C]">/mo</span>
            </p>
            {breakdown.budgetDeltaMonthly !== null && (
              <p
                className={`mt-1 text-xs font-semibold tabular-nums ${
                  breakdown.budgetDeltaMonthly <= 0 ? 'text-[#0B9E83]' : 'text-[#FF0083]'
                }`}
              >
                {breakdown.budgetDeltaMonthly <= 0
                  ? `${formatMoney(Math.abs(breakdown.budgetDeltaMonthly), cur)} under your budget`
                  : `${formatMoney(breakdown.budgetDeltaMonthly, cur)} over your budget`}
              </p>
            )}
          </div>

          <div className="rounded-xl bg-[#FAFAFA] border border-black/[0.06] p-4">
            <p className="text-xs font-semibold text-[#7A7A7A]">Day-1 move-in cash</p>
            <p className="mt-1 text-xl font-extrabold text-[#4A4A4A] tabular-nums">
              {formatMoney(breakdown.dayOneMoveInCash, cur)}
            </p>
            <p className="mt-1 text-xs text-[#7A7A7A]">1st month + security deposit</p>
          </div>
        </div>

        {/* Legend with crisp proportional bars */}
        <div className="space-y-2.5 pt-1">
          {[
            {
              label: 'Base Rent (full term)',
              amount: breakdown.annualBaseRent,
              pct: breakdown.shares.baseRentPct,
              color: '#FF0083',
            },
            {
              label: 'Upfront Security Deposit',
              amount: breakdown.securityDeposit,
              pct: breakdown.shares.depositPct,
              color: '#14D8B4',
            },
            {
              label: 'Monthly Add-On Fees (term)',
              amount: breakdown.annualExtras,
              pct: breakdown.shares.extrasPct,
              color: '#4A4A4A',
            },
          ].map((row) => (
            <div key={row.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#4A4A4A]">{row.label}</span>
                <span className="font-mono font-semibold text-[#4A4A4A] tabular-nums">
                  {formatMoney(row.amount, cur)}{' '}
                  <span className="text-[#8C8C8C]">({row.pct}%)</span>
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#EFEFEF] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(row.pct, row.amount > 0 ? 3 : 0)}%`, backgroundColor: row.color }}
                />
              </div>
            </div>
          ))}
        </div>

        {breakdown.oneLateFeeRisk > 0 && (
          <p className="text-xs text-[#6E6E6E] pt-1">
            Late-fee exposure: a single late month adds{' '}
            <span className="font-mono font-bold text-[#4A4A4A] tabular-nums">
              +{formatMoney(breakdown.oneLateFeeRisk, cur)}
            </span>
            .
          </p>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. Pictorial 3-Year Rent Renewal Prediction Chart + Notice Cutoff Bar
 * ========================================================================== */
export function RenewalForecastVisual({ forecast }: { forecast: RenewalForecast }) {
  const cur = forecast.currencySymbol;
  const width = 560;
  const height = 220;
  const padL = 62;
  const padR = 26;
  const padT = 24;
  const padB = 34;

  const allValues = forecast.points.flatMap((p) => [
    p.conservativeMonthly,
    p.selectedMonthly,
    p.steepMonthly,
  ]);
  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const minY = Math.max(0, Math.floor((rawMin * 0.9) / 100) * 100);
  const maxY = Math.max(minY + 300, Math.ceil((rawMax * 1.08) / 100) * 100);

  const xFor = (idx: number) =>
    padL + (idx / Math.max(1, forecast.points.length - 1)) * (width - padL - padR);
  const yFor = (val: number) =>
    height - padB - ((val - minY) / Math.max(1, maxY - minY)) * (height - padT - padB);

  const selectedPath = forecast.points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xFor(idx)} ${yFor(p.selectedMonthly)}`)
    .join(' ');
  const areaPath = `${selectedPath} L ${xFor(forecast.points.length - 1)} ${height - padB} L ${xFor(0)} ${height - padB} Z`;
  const conservativePath = forecast.points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xFor(idx)} ${yFor(p.conservativeMonthly)}`)
    .join(' ');
  const steepPath = forecast.points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xFor(idx)} ${yFor(p.steepMonthly)}`)
    .join(' ');

  const yTicks = [minY, Math.round((minY + maxY) / 2), maxY];
  const cutoffPct =
    forecast.noticeDeadlineDay && forecast.leaseTermDays > 0
      ? Math.round((forecast.noticeDeadlineDay / forecast.leaseTermDays) * 100)
      : 85;

  return (
    <div className="space-y-5">
      {/* SVG Multi-Scenario Line Chart */}
      <div className="rounded-xl bg-[#FAFAFA] border border-black/[0.06] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs text-[#6E6E6E]">
          <span>Projected monthly cost (Year 1 → Year 3)</span>
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-semibold text-[#FF0083]">
              — Selected ({forecast.selectedAnnualIncreasePct}%/yr)
            </span>
            <span className="text-[#0B9E83]">-- 3% conservative</span>
            <span className="text-[#B45309]">-- Steep escalation</span>
          </div>
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label="Three-year monthly rent projection chart"
        >
          <defs>
            <linearGradient id="plForecastFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FF0083" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#FF0083" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid + Y Axis Labels */}
          {yTicks.map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#E8E8E8" strokeWidth="1" />
                <text
                  x={padL - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#7A7A7A] text-[11px] font-mono"
                >
                  {formatMoney(tick, cur)}
                </text>
              </g>
            );
          })}

          {/* Area under selected scenario */}
          <path d={areaPath} fill="url(#plForecastFill)" />

          {/* Conservative & Steep comparison lines */}
          <path
            d={conservativePath}
            fill="none"
            stroke="#0B9E83"
            strokeWidth="1.8"
            strokeDasharray="5 5"
          />
          <path
            d={steepPath}
            fill="none"
            stroke="#D97706"
            strokeWidth="1.8"
            strokeDasharray="5 5"
          />

          {/* Selected curve */}
          <path
            d={selectedPath}
            fill="none"
            stroke="#FF0083"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Nodes + Labels */}
          {forecast.points.map((pt, idx) => {
            const cx = xFor(idx);
            const cy = yFor(pt.selectedMonthly);
            return (
              <g key={pt.year}>
                <circle cx={cx} cy={cy} r="5.5" fill="#FFFFFF" stroke="#FF0083" strokeWidth="3" />
                <text
                  x={cx}
                  y={cy - 13}
                  textAnchor="middle"
                  paintOrder="stroke"
                  stroke="#FAFAFA"
                  strokeWidth="4"
                  strokeLinejoin="round"
                  className="fill-[#4A4A4A] text-[11.5px] font-mono font-bold"
                >
                  {formatMoney(pt.selectedMonthly, cur)}
                </text>
                <text
                  x={cx}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-[#6E6E6E] text-[11.5px] font-semibold"
                >
                  {pt.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* 3-Year Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl bg-white border border-black/[0.08] p-4">
          <p className="text-xs font-semibold text-[#7A7A7A]">3-year projected rent outlay</p>
          <p className="mt-1 text-xl font-extrabold text-[#4A4A4A] tabular-nums">
            {formatMoney(forecast.threeYearSelectedTotal, cur)}
          </p>
          <p className="mt-1 text-xs text-[#7A7A7A]">
            Includes +{formatMoney(forecast.threeYearExtraOverFlat, cur)} from annual increases
          </p>
        </div>

        <div className="rounded-xl bg-white border border-black/[0.08] p-4">
          <p className="text-xs font-semibold text-[#7A7A7A]">Non-renewal notice cutoff</p>
          <p className="mt-1 text-xl font-extrabold text-[#4A4A4A] tabular-nums">
            {forecast.noticeDeadlineDay
              ? `Day ${forecast.noticeDeadlineDay} of ${forecast.leaseTermDays}`
              : `${forecast.noticePeriodDays} days prior`}
          </p>
          <p className="mt-1 text-xs text-[#7A7A7A]">
            {forecast.hasAutoRenewal
              ? `Auto-renewal detected — send written notice at least ${forecast.noticePeriodDays} days early.`
              : `Give written notice ${forecast.noticePeriodDays} days before move-out.`}
          </p>
        </div>
      </div>

      {/* Visual Notice Deadline Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-[#6E6E6E]">
          <span>Move-In (Day 1)</span>
          <span className="font-semibold text-[#FF0083]">
            Notice Cutoff ({forecast.noticePeriodDays}d before end)
          </span>
          <span>Lease End (Day {forecast.leaseTermDays})</span>
        </div>
        <div className="relative h-3 w-full rounded-full bg-[#EFEFEF] overflow-hidden">
          <div
            className="h-full bg-[#14D8B4]"
            style={{ width: `${Math.max(15, Math.min(92, cutoffPct))}%` }}
          />
          <div
            className="absolute top-0 bottom-0 right-0 bg-[#FF0083]/85"
            style={{ width: `${Math.max(8, 100 - Math.min(92, cutoffPct))}%` }}
          />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. Pictorial Side-by-Side 2-Lease Comparison Bars
 * ========================================================================== */
export function LeaseCompareVisual({ comparison }: { comparison: LeaseComparisonResult }) {
  const { leaseA, leaseB, costA, costB } = comparison;
  const curA = leaseA.currencySymbol || '$';
  const curB = leaseB.currencySymbol || '$';

  const metrics = [
    {
      label: 'First-Term Total Outlay',
      valA: costA.annualTotalOutlay,
      valB: costB.annualTotalOutlay,
      textA: formatMoney(costA.annualTotalOutlay, curA),
      textB: formatMoney(costB.annualTotalOutlay, curB),
      lowerIsBetter: true,
    },
    {
      label: 'Day-1 Move-In Cash',
      valA: costA.dayOneMoveInCash,
      valB: costB.dayOneMoveInCash,
      textA: formatMoney(costA.dayOneMoveInCash, curA),
      textB: formatMoney(costB.dayOneMoveInCash, curB),
      lowerIsBetter: true,
    },
    {
      label: 'Effective Monthly Cost',
      valA: costA.effectiveMonthlyCost,
      valB: costB.effectiveMonthlyCost,
      textA: `${formatMoney(costA.effectiveMonthlyCost, curA)}/mo`,
      textB: `${formatMoney(costB.effectiveMonthlyCost, curB)}/mo`,
      lowerIsBetter: true,
    },
    {
      label: 'High-Attention Clause Flags',
      valA: leaseA.highFlagCount,
      valB: leaseB.highFlagCount,
      textA: `${leaseA.highFlagCount} high (${leaseA.flagCount} total)`,
      textB: `${leaseB.highFlagCount} high (${leaseB.flagCount} total)`,
      lowerIsBetter: true,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Winner Summary Banner */}
      <div className="rounded-xl bg-[#F4FEFA] border border-[#14D8B4]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-[#0B9E83]">Side-by-Side Cost & Clause Summary</p>
          <p className="mt-0.5 text-sm font-semibold text-[#4A4A4A]">
            {comparison.lowerCostWinnerId === 'tie'
              ? 'Both leases have the exact same first-term cash outlay.'
              : `${
                  comparison.lowerCostWinnerId === leaseA.id ? leaseA.label : leaseB.label
                } saves ${formatMoney(comparison.annualSavingsIfChoosingLowerCost, curA)} over the first term.`}
          </p>
        </div>
        <span className="text-xs font-semibold text-[#4A4A4A] whitespace-nowrap">
          Fewer risk flags:{' '}
          <strong className="text-[#0B9E83]">
            {comparison.lowerRiskWinnerId === 'tie'
              ? 'Tied'
              : comparison.lowerRiskWinnerId === leaseA.id
              ? leaseA.label
              : leaseB.label}
          </strong>
        </span>
      </div>

      {/* Pictorial Horizontal Comparison Rows */}
      <div className="space-y-4">
        {metrics.map((m) => {
          const maxVal = Math.max(m.valA, m.valB, 1);
          const pctA = Math.max(8, Math.round((m.valA / maxVal) * 100));
          const pctB = Math.max(8, Math.round((m.valB / maxVal) * 100));
          const aBetter = m.lowerIsBetter ? m.valA < m.valB : m.valA > m.valB;
          const bBetter = m.lowerIsBetter ? m.valB < m.valA : m.valB > m.valA;

          return (
            <div key={m.label} className="space-y-2 border-b border-black/[0.06] pb-4 last:border-b-0 last:pb-0">
              <p className="text-xs font-bold text-[#4A4A4A]">{m.label}</p>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#636363] truncate max-w-[60%]">
                    {leaseA.label} {aBetter && <strong className="text-[#0B9E83]">· Lower</strong>}
                  </span>
                  <span className="font-mono font-semibold text-[#4A4A4A] tabular-nums">{m.textA}</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#EFEFEF] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${pctA}%`,
                      backgroundColor: aBetter ? '#14D8B4' : '#4A4A4A',
                    }}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#636363] truncate max-w-[60%]">
                    {leaseB.label} {bBetter && <strong className="text-[#0B9E83]">· Lower</strong>}
                  </span>
                  <span className="font-mono font-semibold text-[#4A4A4A] tabular-nums">{m.textB}</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#EFEFEF] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${pctB}%`,
                      backgroundColor: bBetter ? '#14D8B4' : '#FF0083',
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
