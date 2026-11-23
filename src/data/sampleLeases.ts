import type { SampleLease } from '../types/lease';

export const SAMPLE_LEASES: SampleLease[] = [
  {
    id: 'standard',
    title: 'Standard Apt',
    subtitle: 'CLEAN BASELINE',
    tag: 'FAIR TERMS',
    description: 'Balanced 12-month apartment lease with synthetic tenant info and normal market terms.',
    defaultRegion: 'general',
    content: `RESIDENTIAL LEASE AGREEMENT (SYNTHETIC DEMO)

Date: March 1, 2026
Landlord: Harborview Residential LLC (Contact: Elena Vance)
Tenant: Jordan Rivera
Property Address: 418 Maplewood Avenue, Apt 3B, Portland, OR 97205
Tenant Phone: (503) 555-0142
Tenant Email: jordan.rivera.demo@example.test

Section 1. Lease Term
The term of this Agreement is 12 months, beginning April 1, 2026 and ending March 31, 2027. After the initial term, tenancy converts to month-to-month unless either party provides 30 days written notice.

Section 2. Monthly Rent & Grace Period
Tenant agrees to pay monthly rent of $1,850 due on the 1st day of each month. A grace period of 5 days applies. If rent is received after the 5th day, a late fee of $50 (approx. 2.7%) may be assessed.

Section 3. Security Deposit
Tenant shall provide a refundable security deposit of $1,850 prior to move-in. Landlord will return the deposit within 30 days after move-out, minus an itemized statement of damages beyond normal wear and tear.

Section 4. Landlord Right of Entry
Landlord may enter the premises for necessary repairs or inspections only after giving Tenant at least 24 hours advance written notice, except in genuine emergencies.

Section 5. Maintenance & Repairs
Landlord is responsible for keeping structural elements, plumbing, heating, and appliances in safe, habitable working condition. Tenant is responsible for routine cleanliness and reporting issues promptly.

Section 6. Subletting
Tenant may request to sublet or assign the unit with Landlord's prior written consent, which shall not be unreasonably withheld.`,
  },
  {
    id: 'hidden_fees',
    title: 'Hidden Fees Trap',
    subtitle: 'AGGRESSIVE CLAUSES',
    tag: '5 FLAGS',
    description: 'Synthetic lease packed with a 12% late fee, non-refundable deposit, repair waiver, and 90-day auto-renewal.',
    defaultRegion: 'california',
    content: `APARTMENT RENTAL CONTRACT — APEX HOLDINGS DEMO

Landlord: Apex Urban Properties Inc.
Tenant: Priya Patel
Tenant SSN: 555-01-4829
Bank Account: Acct #9920148832 (Routing 021000021)
Property Address: 1840 Sunset Terrace, Unit 14C, San Diego, CA 92101
Phone: (619) 555-0188 | Email: priya.patel.demo@example.test

Section 1. Rent and Late Penalties
Monthly rent is $2,400, payable on the 1st of each month with no grace period. Any payment received after 5:00 PM on the 1st incurs an immediate late fee of 12% ($288) plus $25 per additional day unpaid.

Section 2. Security Deposit & Non-Refundable Fees
Tenant must pay a security deposit of $5,400 before receiving keys. $900 of this security deposit is strictly non-refundable as a mandatory redecorating and administrative fee regardless of unit condition.

Section 3. Automatic Renewal
This 12-month lease automatically renews for another full 12-month term unless Tenant sends written non-renewal notice via certified mail at least 90 days before expiration.

Section 4. Entry Without Notice
Landlord and its agents reserve the right to enter the apartment at any time without prior notice for showings, routine checks, or property inspections.

Section 5. As-Is Condition & Tenant Repair Waiver
Tenant accepts the apartment strictly "as-is" and agrees to pay for all repairs, including plumbing leaks, HVAC malfunctions, and appliance replacements up to $1,500 per incident.

Section 6. Subletting & Early Termination
Subleasing is strictly prohibited under all circumstances. Ending this lease early requires paying an early termination penalty equal to 3 months of rent ($7,200) immediately.`,
  },
  {
    id: 'messy_ocr',
    title: 'Messy Scan',
    subtitle: 'RAW OCR TEXT',
    tag: 'NOISY INPUT',
    description: 'Realistic broken line-wraps, typos, SSN, bank details, and buried clauses from a scanned lease.',
    defaultRegion: 'new_york',
    content: `RESIDENTIAL  LEASE   (SCANNED COPY - FAKE DATA)
Lessor:  MORRISON REALTY GROUP   c/o David Chen
Lessee:  Mateo Gomez   SSN: 412-88-9034   DL #D8492011
Premises: 742 Brookside Blvd., Apt 2F, Brooklyn, NY 11215
Cell: 718-555-0194   Email: m.gomez.demo@example.test
Direct Debit Account #884920114

1.TERM & RENT:  12 mos starting May 1 2026. Rent is $2,650 / mo due 1st.
Late charge of $250 applies after 2 days late.  If tenant stays past term,
holdover fee is $250/day.

2.DEPOSIT: Tenant pays $5,300 security deposit (2x monthly rent). Landlord
may deduct a non-refundable $450 "turnover cleaning charge" automatically at move-out.

3.ACCESS: Owner or super may enter w/ 4 hours verbal text notice or anytime
if showing to prospective tenants during last 60 days.

4.REPAIRS: Tenant waives claims for heating interruptions under 72 hrs and
is responsible for all interior repairs & pest control costs regardless of cause.

5.RENEWAL: Unless Lessee delivers written notice 60 days prior, agreement
automatically renews for an additional 12 months at a 8% rent increase.`,
  },
  {
    id: 'roommate_sublease',
    title: 'Roommate Lease',
    subtitle: 'SHARED UNIT',
    tag: 'CO-TENANTS',
    description: 'Shared apartment lease with joint-and-several liability, strict no-sublet rules, and early exit fees.',
    defaultRegion: 'texas',
    content: `SHARED HOUSING & ROOMMATE LEASE AGREEMENT (DEMO)

Property Manager: Lone Star Living LLC
Tenant: Hannah Brooks
Co-signer: Robert Brooks
Address: 905 Cedar Ridge Road, Apt 210, Austin, TX 78704
Phone: (512) 555-0167 | Email: hannah.brooks.demo@example.test
Emergency Contact: Claire Brooks (512) 555-0199

Clause 1. Rent & Joint Liability
Total unit rent is $2,200 per month for a 12-month term. All co-tenants are jointly and severally liable for the entire monthly rent and all damages; if a roommate leaves or fails to pay, remaining tenants must cover 100% of the balance.

Clause 2. Deposit & Late Fee
Security deposit is $2,200. Late fee is $175 (approx. 8%) if paid after the 3rd day of the month.

Clause 3. Subletting & Replacement Roommates
Subletting or assigning your room is strictly prohibited. Even if Tenant finds a qualified replacement roommate, Landlord is not required to accept a swap.

Clause 4. Early Move-Out Fee
Breaking the lease before the 12-month end date requires 60 days written notice PLUS an early termination fee of 2 months rent ($4,400) regardless of whether the unit is re-rented quickly.

Clause 5. Entry Notice
Management will attempt to provide 12 hours notice before non-emergency maintenance entry.`,
  },
];
