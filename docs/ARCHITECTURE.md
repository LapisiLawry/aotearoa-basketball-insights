# Architecture Overview

Aotearoa Basketball Insights is built as a lightweight, transparent analytics engineering and fan-engagement showcase aligned to Basketball New Zealand's (BBNZ) Data & Digital strategy.

## Design Principles

1. **Zero-Build Frontend (`web/`):** Vanilla HTML, CSS, and ES modules run directly over any static server or GitHub Pages without Node/webpack build friction.
2. **Pre-Aggregated Public JSON:** Raw match feeds remain outside Git. Only cleaned, aggregated team/player assist edges, normalised shot zones, and public audited BBNZ statistics are committed under `web/data/`.
3. **Audit-First Pipeline (`pipeline/` + `sql/`):** Every dataset passes an explicit 8-dimension Data Quality Gate (`Completeness`, `Consistency`, `Timeliness`, `Validity`, `Uniqueness`, `Integrity`, `Reliability`, `Accuracy`) before visual rendering.
4. **Clear Real vs. Synthetic Separation:** Audited BBNZ Annual Report figures (2023-2025) and NBL play-by-play aggregates (2023-27) are tagged as verified source records. Where internal GameDay NRF tables are private, the governance demo uses an explicitly labelled synthetic 12,000-row registration dataset.

## Four-Tab Product Surface

| Tab | Target Stakeholder | Core Question Answered |
| :--- | :--- | :--- |
| **1. Courtflow (Assist Network)** | Marketing, Brand & Fan Engagement | Who creates scoring opportunities for whom across the NZ Breakers and NBL, and where do assisted shots fall on court? |
| **2. One Number (Governance)** | CFO, Board & Audit Committee | Why do published participation figures vary across reports, and how does an 8-dimension DQ gate enforce one canonical truth? |
| **3. CFO Lens (Financials & Levy)** | CFO & Finance Team | How concentrated is BBNZ revenue as Sport NZ funding drops, and how do GameDay registrations reconcile to Development Levy cash? |
| **4. Grassroots & Facilities** | National & Local Governments | Where do secondary school growth and the `-164` gross (`-117` net) regional court deficit concentrate across 14 regions for council funding cases? |
