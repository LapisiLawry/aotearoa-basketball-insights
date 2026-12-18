"""Build public audited BBNZ insights JSON + clearly labelled synthetic governance demos."""

from __future__ import annotations

import argparse
import json
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from pipeline.config import BBNZ_LEVY_BANDS
from pipeline.dq_gate import run_synthetic_nrf_audit

AUDITED_3YR_SUMMARY: list[dict[str, Any]] = [
    {
        "year": 2023,
        "revenue": 15010873,
        "expenses": 13767404,
        "surplus": 1243469,
        "margin_pct": 8.3,
        "net_assets": 2843680,
        "basis": "AR2024 comparative (prior to AR2025 re-presentation)",
    },
    {
        "year": 2024,
        "revenue": 16620026,
        "expenses": 15490862,
        "surplus": 1129164,
        "margin_pct": 6.8,
        "net_assets": 3972844,
        "basis": "AR2025 re-presented comparative",
    },
    {
        "year": 2025,
        "revenue": 18308610,
        "expenses": 17000580,
        "surplus": 1308030,
        "margin_pct": 7.1,
        "net_assets": 5280874,
        "basis": "AR2025 audited consolidated statement",
    },
]

AUDITED_REVENUE_2025: list[dict[str, Any]] = [
    {"line": "Sports Betting Commission", "y2025": 5619430, "y2024": 4476441, "group": "Statutory"},
    {
        "line": "Sponsorship (incl. in-kind)",
        "y2025": 5512709,
        "y2024": 5211151,
        "group": "Commercial",
    },
    {"line": "Revenue from services", "y2025": 3127881, "y2024": 2573792, "group": "Leagues"},
    {"line": "Sport NZ Group", "y2025": 1533934, "y2024": 2301022, "group": "Public Funding"},
    {"line": "Other grants and donations", "y2025": 632184, "y2024": 417545, "group": "Grants"},
    {"line": "Gaming Trust funding", "y2025": 493411, "y2024": 735964, "group": "Grants"},
    {"line": "Offshore Wagering", "y2025": 455148, "y2024": 324587, "group": "Statutory"},
    {"line": "Membership fees", "y2025": 308664, "y2024": 213900, "group": "Membership"},
    {"line": "Other revenue", "y2025": 274822, "y2024": 151031, "group": "Other"},
    {"line": "Interest", "y2025": 217103, "y2024": 214593, "group": "Treasury"},
    {"line": "Donations", "y2025": 133323, "y2024": 0, "group": "Grants"},
]

PARTICIPATION_LADDER: list[dict[str, Any]] = [
    {
        "label": "Raw GameDay Records (2005-26)",
        "value": 369412,
        "scope": "Historical multi-year GameDay rows moved into DataCloud (not unique people)",
        "source": "May 2026 AGM Data & Digital Presentation",
    },
    {
        "label": "2028 SSP Chart Target",
        "value": 100000,
        "scope": "2028 target shown in AR2025 SSP chart",
        "source": "BBNZ 2025 Annual Report SSP chart",
    },
    {
        "label": "2025 Reported Footprint",
        "value": 90171,
        "scope": "Total community registration footprint reported in press",
        "source": "Press report (The Press, Sep 2026)",
    },
    {
        "label": "2024 AR Record Registered",
        "value": 85583,
        "scope": "Registered participants across GameDay roles",
        "source": "BBNZ 2024 Annual Report",
    },
    {
        "label": "2025 SSP Online Players",
        "value": 60000,
        "scope": "Roughly 60,000 players registering online via GameDay",
        "source": "BBNZ 2025 Annual Report SSP narrative",
    },
    {
        "label": "AR2025 SSP Chart Value B",
        "value": 58669,
        "scope": "SSP chart value (series unlabelled)",
        "source": "BBNZ 2025 Annual Report SSP chart",
    },
    {
        "label": "AR2025 SSP Chart Value A",
        "value": 53490,
        "scope": "SSP chart value (series unlabelled)",
        "source": "BBNZ 2025 Annual Report SSP chart",
    },
]

CANONICAL_METRICS: list[dict[str, str]] = [
    {
        "id": "metric_unique_active_players",
        "title": "Unique Active Players",
        "audience": "Board & Sport NZ SSP",
        "definition": (
            "Distinct individuals (email + DOB deduplicated) with >= 1 affiliated "
            "regular-season game appearance in the calendar year."
        ),
    },
    {
        "id": "metric_gross_gameday_registrations",
        "title": "Gross GameDay Registrations",
        "audience": "Community & Associations",
        "definition": (
            "Total non-deduplicated registration transactions across players, coaches, "
            "referees, and volunteers."
        ),
    },
    {
        "id": "metric_levy_eligible_players",
        "title": "Levy-Eligible Players",
        "audience": "CFO & Finance Reconciliation",
        "definition": (
            "Distinct regular-season competition players mapped to the $5 (U14), "
            "$10 (15-19), or $15 (20+) Development Levy tier."
        ),
    },
    {
        "id": "metric_programme_reach",
        "title": "Grassroots Programme Reach",
        "audience": "Sponsors & Commercial",
        "definition": (
            "Entry-level programme touches (BNZ Kiwi Hoops, Hoops in Schools, "
            "Girls Got Game) tracked separately from club league headcount."
        ),
    },
]

SYNTHETIC_RETENTION_COHORTS: dict[str, Any] = {
    "is_synthetic": True,
    "label": "SYNTHETIC DEMO: Sample -> Explore -> Connect Retention Proxy",
    "note": (
        "Derived from BBNZ Women & Girls Framework stages as a retention-tab template "
        "using synthetic cohort survival rates."
    ),
    "stages": [
        {"stage": "Sample (Year 1)", "players": 12000, "retained_pct": 100.0, "drop_note": "Entry"},
        {"stage": "Explore (Year 2)", "players": 7680, "retained_pct": 64.0, "drop_note": "-36%"},
        {"stage": "Connect (Year 3+)", "players": 4920, "retained_pct": 41.0, "drop_note": "-23%"},
    ],
}

NFS_2038_REGIONS_P37: list[dict[str, Any]] = [
    {"region": "Auckland", "demand_fte": 268, "supply_fte": 151, "gap": -117},
    {"region": "Waikato", "demand_fte": 69, "supply_fte": 47, "gap": -22},
    {"region": "Bay of Plenty", "demand_fte": 46, "supply_fte": 29, "gap": -17},
    {"region": "Northland", "demand_fte": 26, "supply_fte": 21, "gap": -5},
    {"region": "Gisborne Tairawhiti", "demand_fte": 6, "supply_fte": 4, "gap": -2},
    {"region": "Hawke's Bay", "demand_fte": 22, "supply_fte": 21, "gap": -1},
    {"region": "Wellington", "demand_fte": 71, "supply_fte": 71, "gap": 0},
    {"region": "Whanganui", "demand_fte": 9, "supply_fte": 9, "gap": 0},
    {"region": "Manawatu", "demand_fte": 23, "supply_fte": 24, "gap": 1},
    {"region": "Taranaki", "demand_fte": 16, "supply_fte": 18, "gap": 2},
    {"region": "Tasman", "demand_fte": 23, "supply_fte": 30, "gap": 7},
    {"region": "Canterbury/West Coast", "demand_fte": 95, "supply_fte": 107, "gap": 12},
    {"region": "Southland", "demand_fte": 13, "supply_fte": 25, "gap": 12},
    {"region": "Otago", "demand_fte": 33, "supply_fte": 46, "gap": 13},
]


def build_payload() -> dict[str, Any]:
    """Assemble verified BBNZ public insights + clearly labelled synthetic governance demos."""
    lines_sum_2025 = sum(int(r["y2025"]) for r in AUDITED_REVENUE_2025)
    total_2025 = 18308610  # Audited printed AR2025 total (+-$1 rounding vs line sum 18,308,609)
    total_2024 = 16620026
    assert abs(lines_sum_2025 - total_2025) <= 1
    assert sum(int(r["y2024"]) for r in AUDITED_REVENUE_2025) == total_2024
    revenue_lines = []
    for row in AUDITED_REVENUE_2025:
        y25, y24 = int(row["y2025"]), int(row["y2024"])
        yoy_pct = round(((y25 - y24) / y24) * 100.0, 1) if y24 > 0 else None
        revenue_lines.append(
            {
                "line": row["line"],
                "group": row["group"],
                "y2025": y25,
                "y2024": y24,
                "share_2025_pct": round((y25 / total_2025) * 100.0, 1),
                "yoy_pct": yoy_pct,
            }
        )

    return {
        "meta": {
            "generated_at": datetime.now(UTC).isoformat(),
            "sources": [
                "BBNZ Annual Reports 2024 & 2025 (Audited)",
                "BBNZ Data & Digital AGM Presentation (May 2026)",
                "BBNZ National Facilities Strategy v1.0 (Nov 2026)",
                "BBNZ Women & Girls Participation Framework (Aug 2025)",
            ],
        },
        "financials": {
            "year": 2025,
            "summary_3yr": AUDITED_3YR_SUMMARY,
            "total_revenue_2025": total_2025,
            "total_revenue_2024": total_2024,
            "revenue_growth_pct": round(((total_2025 - total_2024) / total_2024) * 100.0, 1),
            "surplus_2025": 1308030,
            "surplus_margin_pct": 7.1,
            "net_assets_2025": 5280874,
            "term_deposits_2025_approx": 5050000,
            "data_digital_strategy_cost_2025": 104559,
            "marketing_comms_cost_2025": 447506,
            "expected_credit_loss_2025": 38738,
            "re_presentation_note": (
                "AR2025 re-presented 2024 comparatives ($668,079 shifted from Offshore Wagering "
                "to Revenue from providing services; $60,000 from Other revenue to Sponsorship; "
                "$16,620,026 total unchanged). Published 2025 exchange subtotal differs by $1 due "
                "to rounding."
            ),
            "cfo_questions": [
                "How is Development Levy cash ($5/$10/$15) reconciled to GameDay counts, and where "
                "is it booked (Membership fees rose +$95k in FY25)?",
                "What drove the new $38,738 Expected Credit Loss provision and association aging?",
                "How should multi-year management packs handle the AR2025 2024 re-presentation?",
            ],
            "revenue_lines": revenue_lines,
            "levy_bands": BBNZ_LEVY_BANDS,
        },
        "governance": {
            "participation_ladder": PARTICIPATION_LADDER,
            "datacloud_roadmap": {
                "current_step": 4,
                "total_steps": 10,
                "current_label": "Move data into Data Cloud (May 2026 AGM)",
                "next_steps": "Steps 5-7: Understand, Clean & Organise, Validate",
                "raw_gameday_records": 369412,
                "email_subscribers": 133541,
            },
            "audit_note": (
                "BBNZ's audited 2025 Annual Report notes several 2024 SSP metrics could not be "
                "independently reproduced; the May 2026 AGM deck flags raw tables at Step 4 of 10."
            ),
            "canonical_metrics": CANONICAL_METRICS,
            "synthetic_nrf_audit": run_synthetic_nrf_audit(),
            "synthetic_retention": SYNTHETIC_RETENTION_COHORTS,
            "data_principles": {
                "maori_data_sovereignty": ["Listen first", "Build with care", "Give back"],
                "privacy_rules": [
                    "Small-cell suppression (n < 10) on demographic cuts",
                    "Zero individual-level exports in public dashboards",
                    "No demographic slicing without a co-designed community purpose",
                ],
            },
        },
        "facilities": {
            "headline": {
                "total_indoor_courts": 1157,
                "community_use_fte": 602,
                "school_indoor_courts": 590,
                "school_courts_community_access": 414,
                "courts_over_25_yrs_pct": 68,
                "gross_regional_deficit": -164,
                "net_national_shortfall": -117,
                "gross_regional_surplus": 47,
                "school_sport_rank": "#2 Secondary School Sport",
                "school_participants_2025": 29455,
                "female_gameday_growth_pct": 24.0,
                "female_gameday_members_2024": 15136,
            },
            "taranaki_quote": (
                "We've got kids as young as 11 tipping off games at 9pm on a school night, "
                "not because of choice, but because we simply don't have the courts."
            ),
            "v1_1_note": (
                "Indicative 2038 p.37 model (1 court per 7,800 people). Regional supply sums to "
                "603 vs national 602 FTE, and p.20 vs p.37 regional shortfalls differ (73/15/13 vs "
                "117/22/17) - flagged as a clean v1.1 reconciliation item for the living strategy."
            ),
            "regions_p37": NFS_2038_REGIONS_P37,
        },
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Build web/data/bbnz_insights.json")
    parser.add_argument(
        "--out",
        type=Path,
        default=Path("web/data/bbnz_insights.json"),
        help="Output JSON path",
    )
    args = parser.parse_args()
    args.out.parent.mkdir(parents=True, exist_ok=True)
    payload = build_payload()
    args.out.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(f"Wrote {args.out} ({args.out.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
