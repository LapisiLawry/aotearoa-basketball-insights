# Aotearoa Basketball Insights

**Live Showcase:** https://lapisilawry.github.io/aotearoa-basketball-insights/

An independent application portfolio built by **Jasper Lawry** for the **Basketball New Zealand (BBNZ) Data & Insights Analyst** role (not affiliated with or endorsed by BBNZ).

---

## What Is Inside (Five Integrated Lenses)

| Tab | AGM Persona & Role Alignment | What It Demonstrates |
| :--- | :--- | :--- |
| **1. Courtflow: Assist Network** | Basketball Community & Commercial Partners | Interactive tri-league assist network and half-court shot map covering **Sal's NBL (2025 & 2026 seasons, 11 NZ men's franchises)**, **G.J. Gardner Homes Tauihi (2024-2026, 5 NZ women's franchises)**, and **Australian NBL (NZ Breakers & Kiwi pathway, 2023 to 6 Dec 2026)**, with per-game averages and Wins Credit. |
| **2. One Number: Definition Ladder & Data Health** | Board, Iwi & Māori Partners (DataCloud Steps 5-7) | Reconciles BBNZ's participation definition ladder (`369,412` raw GameDay rows down to `53.5k` SSP cohorts), runs an **8-Dimension Data Health Gate** (including Sal's NBL, Tauihi & Australian NBL checksums), models a clearly badged synthetic **Sample -> Explore -> Connect** retention cohort, and embeds Māori Data Sovereignty guardrails. |
| **3. Financials: 3-Year Audited View & Levy** | Finance & Audit Committee | Audited FY23-FY25 BBNZ Consolidated Statements (`$18.31M` revenue in FY25, Sport NZ `-33.3%`, new `$104.6k` Data & Digital Strategy spend, FY24 re-presentation footnote), a `$5 / $10 / $15` Development Levy reconciliation calculator, and one-click download of the formula-driven 6-sheet financial reconciliation workbook (`exports/BBNZ_CFO_Reconciliation_Pack.xlsx`). |
| **4. Grassroots & Facilities** | National & Local Governments (M&E Commitment 2) | Built on BBNZ's Nov 2026 National Facilities Strategy (`1,157` indoor courts, `-164` gross / `-117` net deficit across 14 regions, `414/590` school court access, `68%` >25 yrs old) as a 14-region community, officiating, and discussion pack. |
| **5. Ones to Watch** | Basketball Operations & High-Performance | Half-court `PG / SG / SF / PF / C` jersey selector spotlighting Top 5 players per position across **Sal's NBL (Men)**, **Tauihi (Women)**, and **Australian NBL**, ranked by raw box scores, per-game averages, Game Score, and Wins Credit (Game Score share). |

---

## Quick Start

```bash
# 1. Serve the zero-build interactive web app locally
make serve
# Open http://localhost:8080

# 2. Optional: install Python dependencies for local SQL & test checks
python3 -m pip install -e ".[dev]"

# 3. Build the 6-sheet financial workbook (Python stdlib only), then run DQ, SQL, and tests
make excel
make dq
make sql-check
make test
```

---

## Repository Map

| Path | Purpose |
| :--- | :--- |
| `web/` | Zero-build HTML/CSS/ES-module 5-tab web showcase, pre-aggregated JSON payloads, self-hosted OFL fonts (`web/fonts/`), and downloadable financial workbook (`web/downloads/`) |
| `exports/` | Formula-driven 6-sheet financial reconciliation pack (`BBNZ_CFO_Reconciliation_Pack.xlsx`) with 9 automated integrity checks |
| `pipeline/` | Python data quality gate (`dq_gate.py`), team/player palette config (`config.py`), per-game & Wins Credit metrics (`player_metrics.py`), BBNZ dataset builder (`build_bbnz_datasets.py`), Australian NBL extractor (`extract_courtflow.py`), and stdlib OOXML workbook builder (`build_cfo_workbook.py`, `ooxml_styles.py`) |
| `sql/` | Executable DuckDB SQL models for play normalisation, assist network aggregation, 8-dimension DQ scoring, and NRF-to-levy reconciliation |
| `docs/` | [Architecture](docs/ARCHITECTURE.md), [Canonical Metric Dictionary](docs/METRIC_DICTIONARY.md), and [8-Dimension DQ Framework](docs/DATA_QUALITY_FRAMEWORK.md) |
| `tests/` | Automated `pytest` guardrails checking audited AR math, SQL execution, assist reconciliation, workbook integrity, and repository hygiene |

---

## Data Transparency

- **Verified Public BBNZ Data:** All financial tables, participation ladder numbers, DataCloud Step 4 milestones, and 14-region facility benchmarks come directly from BBNZ's audited 2024 & 2025 Annual Reports, May 2026 Data & Digital AGM Presentation, and Nov 2026 National Facilities Strategy v1.0.
- **Synthetic Governance Demonstrations:** Because internal GameDay National Registration Form (NRF) records are private, the 12,000-row NRF health check and **Sample -> Explore -> Connect** retention cohort in Tab 2 use deterministic, clearly badged synthetic datasets.
- **Pre-Aggregated Play-by-Play:** Built from public NBL match records (Sal's NBL 2025 & 2026, Tauihi 2024 to 2026, Australian NBL 2023 to 6 Dec 2026), published only as aggregated edges, player summaries, and normalised `[0, 100]` half-court shot zones.
- **Independent Portfolio:** This is an independent portfolio demonstration built from public BBNZ disclosures and is not affiliated with or endorsed by Basketball New Zealand.
