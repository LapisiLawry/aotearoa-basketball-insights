# Canonical BBNZ Participation Definition Ladder ("One Number")

## Why a Definition Ladder Matters

Across Basketball New Zealand's 2024-2026 public reporting, multiple valid yet incompatible participation counts appear at different levels of granularity:

| Figure | Source Cited | Exact Scope / Definition |
| :--- | :--- | :--- |
| **369,412** | May 2026 Data & Digital AGM Presentation (Slide 19) | Raw historical GameDay records loaded into DataCloud (Nov 2005 - May 2026; not unique people) |
| **100,000** | BBNZ 2025 Annual Report SSP Chart | 2028 target shown in AR2025 SSP chart |
| **90,171** | Press report (The Press, Sep 2026) | Broad community registration footprint reported in press |
| **85,583** | BBNZ 2024 Annual Report | Record GameDay registered participants across categories |
| **~60,000** | BBNZ 2025 Statement of Service Performance (narrative) | Players registering online through GameDay |
| **58,669 / 53,490** | BBNZ 2025 SSP visual chart | AR2025 SSP chart values (series unlabelled) |
| **29,455 - 30,083** | BBNZ NFS p.18 & The Press (Sep 2026) | Secondary school basketball players (ranked second most popular secondary school sport) |
| **30,000** | BBNZ 2024 Annual Report (BNZ Kiwi Hoops) | Programme participation touches across 21 associations (tracked separately from club IDs) |

## Proposed Canonical Definitions

1. **`metric_unique_active_players` (Primary Board KPI):** Distinct individuals (`email + DOB` deduplicated) who register and take the court in at least one affiliated regular-season competition within the calendar year.
2. **`metric_gross_gameday_registrations`:** Total non-deduplicated registration transactions across players, coaches, referees, and administrators (captures multi-role and multi-association participation).
3. **`metric_levy_eligible_players`:** Distinct competition players billed the Basketball Development Levy (`$5` U14, `$10` 15-19, `$15` 20+) via GameDay, used directly by Finance to reconcile levy revenue.
4. **`metric_programme_reach`:** Gross touches across entry programmes (BNZ Kiwi Hoops, Hoops in Schools, Girls Got Game) tracked separately from affiliated league players so outreach touches never inflate core club headcount.

## Governance & DataCloud Steps 5-7 Rule

Every dashboard card and Annual Report table should attach the exact canonical metric ID above, state whether cross-association deduplication was applied, and lock a frozen year-end snapshot query so prior-year Statement of Service Performance figures remain independently reproducible. In DataCloud Phase 1 terms, this locks **Steps 5-7 (Understand, Clean & Organise, Validate)** before publishing executive dashboards.
