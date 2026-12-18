# 8-Dimension Data Quality Framework

Adapted from enterprise audience and financial reconciliation workflows, this gate runs automatically across both sports play-by-play extracts (`pipeline/extract_courtflow.py`) and association registration tables (`pipeline/dq_gate.py`, `sql/03_dq_8_dimensions.sql`).

| # | Dimension | Definition | Basketball Implementation Check |
| :--- | :--- | :--- | :--- |
| 1 | **Completeness** | Required attributes are populated without silent nulls | Ethnicity, DOB, and association ID populated on GameDay NRF; player ID and team populated on NBL events |
| 2 | **Consistency** | Derived rules agree across fields and tables | NRF age band (`U14`, `15-19`, `20+`) matches charged Development Levy (`$5`, `$10`, `$15`) |
| 3 | **Timeliness** | Records reflect the active reporting window | Stale prior-season rollovers flagged; NBL season coverage dates tracked explicitly |
| 4 | **Validity** | Values conform to domain bounds and formats | NZ postcodes are 4 digits; normalised half-court shot coordinates fall inside `[0, 100]` |
| 5 | **Uniqueness** | Entities are deduplicated to prevent double counting | `email + age/DOB` deduplication prevents a player appearing in two associations from inflating headcount |
| 6 | **Integrity** | Foreign keys resolve cleanly to reference tables | Association codes match BBNZ's 35 affiliated bodies; assist edge endpoints exist in team rosters |
| 7 | **Reliability** | Source aggregates reconcile to downstream ledgers | FG-assist linkage 97%+, box-score coverage 87-90% (FT assists have no shot); NRF levy reconciles within 1% of ledger |
| 8 | **Accuracy** | Composite record quality passes every rule | `pts_generated == 2 * two_pt + 3 * three_pt` on every assist edge; zero critical rule failures per registration |
