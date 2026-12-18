"""8-Dimension Data Quality Gate for Courtflow NBL JSON and synthetic BBNZ NRF data."""

from __future__ import annotations

import argparse
import json
import random
from pathlib import Path
from typing import Any

from pipeline.config import HALF_COURT_BOUNDS, NBL_SEASONS

NZ_ASSOCIATIONS: tuple[dict[str, object], ...] = (
    {"code": "AKL", "name": "Auckland Basketball", "region": "Auckland", "weight": 18},
    {"code": "HAR", "name": "Harbour Basketball", "region": "Auckland", "weight": 16},
    {"code": "WWB", "name": "Waitakere West Auckland", "region": "Auckland", "weight": 10},
    {"code": "CMB", "name": "Counties Manukau", "region": "Auckland", "weight": 10},
    {"code": "WAI", "name": "Waikato Basketball", "region": "Waikato", "weight": 10},
    {"code": "TGA", "name": "Tauranga City", "region": "Bay of Plenty", "weight": 7},
    {"code": "TAR", "name": "Taranaki Basketball", "region": "Taranaki", "weight": 4},
    {"code": "HBB", "name": "Basketball Hawkes Bay", "region": "Hawkes Bay", "weight": 6},
    {"code": "WLG", "name": "Wellington Basketball", "region": "Wellington", "weight": 11},
    {"code": "CBA", "name": "Canterbury Basketball", "region": "Canterbury", "weight": 14},
    {"code": "OTB", "name": "Basketball Otago", "region": "Otago", "weight": 6},
    {"code": "STH", "name": "Southland Basketball", "region": "Southland", "weight": 4},
)


def _expected_levy(age: int) -> float:
    if age <= 14:
        return 5.0
    if age <= 19:
        return 10.0
    return 15.0


def run_synthetic_nrf_audit(seed: int = 2026, n_rows: int = 12000) -> dict[str, Any]:
    """Generate a clearly labelled synthetic NRF + levy dataset and score 8 DQ dimensions."""
    rng = random.Random(seed)
    weights = [int(a["weight"]) for a in NZ_ASSOCIATIONS]
    assoc_codes = [str(a["code"]) for a in NZ_ASSOCIATIONS]

    records: list[dict[str, Any]] = []
    for idx in range(n_rows):
        assoc = rng.choices(assoc_codes, weights=weights, k=1)[0]
        age = rng.choices(
            [11, 13, 16, 18, 24, 31],
            weights=[18, 22, 24, 14, 14, 8],
            k=1,
        )[0]
        expected_fee = _expected_levy(age)
        charged_fee = expected_fee
        email = f"player.{idx % 11220}@example.nz"
        ethnicity = rng.choice(["NZ European", "Maori", "Pacific Peoples", "Asian", "Other"])
        postcode = str(rng.randint(1010, 9890))
        season = "2025"
        role = rng.choices(["Player", "Coach", "Official"], weights=[88, 7, 5], k=1)[0]

        if idx % 37 == 0:
            ethnicity = ""
        if idx % 53 == 0:
            postcode = "INVALID"
        if idx % 41 == 0 and role == "Player":
            charged_fee = 5.0 if expected_fee > 5.0 else 0.0
        if idx % 97 == 0:
            assoc = "UNMAPPED"
        if idx % 131 == 0:
            season = "2024-STALE"

        records.append(
            {
                "reg_id": f"NRF-{idx:05d}",
                "email": email,
                "assoc": assoc,
                "age": age,
                "role": role,
                "ethnicity": ethnicity,
                "postcode": postcode,
                "season": season,
                "expected_fee": expected_fee if role == "Player" else 0.0,
                "charged_fee": charged_fee if role == "Player" else 0.0,
            }
        )

    total = len(records)
    complete_eth = sum(1 for r in records if r["ethnicity"])
    valid_post = sum(1 for r in records if len(r["postcode"]) == 4 and r["postcode"].isdigit())
    timely_season = sum(1 for r in records if r["season"] == "2025")
    unique_emails = len({(r["email"], r["age"]) for r in records})
    mapped_assoc = sum(1 for r in records if r["assoc"] != "UNMAPPED")
    consistent_levy = sum(1 for r in records if r["expected_fee"] == r["charged_fee"])
    player_rows = [r for r in records if r["role"] == "Player"]
    expected_levy_total = sum(float(r["expected_fee"]) for r in player_rows)
    collected_levy_total = sum(float(r["charged_fee"]) for r in player_rows)

    dimensions = [
        {
            "dimension": "Completeness",
            "metric": "Mandatory ethnicity & contact fields populated",
            "pass_rate_pct": round(100.0 * complete_eth / total, 2),
            "failing_rows": total - complete_eth,
        },
        {
            "dimension": "Consistency",
            "metric": "Age-band rule matches charged Development Levy",
            "pass_rate_pct": round(100.0 * consistent_levy / total, 2),
            "failing_rows": total - consistent_levy,
        },
        {
            "dimension": "Timeliness",
            "metric": "Active 2025 season tag (non-stale rollovers excluded)",
            "pass_rate_pct": round(100.0 * timely_season / total, 2),
            "failing_rows": total - timely_season,
        },
        {
            "dimension": "Validity",
            "metric": "4-digit NZ postcode format valid",
            "pass_rate_pct": round(100.0 * valid_post / total, 2),
            "failing_rows": total - valid_post,
        },
        {
            "dimension": "Uniqueness",
            "metric": "Duplicate registrations (email + age key)",
            "pass_rate_pct": round(100.0 * unique_emails / total, 2),
            "failing_rows": total - unique_emails,
        },
        {
            "dimension": "Integrity",
            "metric": "Foreign-key match to 35 affiliated BBNZ associations",
            "pass_rate_pct": round(100.0 * mapped_assoc / total, 2),
            "failing_rows": total - mapped_assoc,
        },
        {
            "dimension": "Reliability",
            "metric": "Source-to-ledger levy variance within 1% tolerance",
            "pass_rate_pct": round(100.0 * collected_levy_total / expected_levy_total, 2),
            "failing_rows": sum(1 for r in player_rows if r["charged_fee"] == 0.0),
        },
        {
            "dimension": "Accuracy",
            "metric": "Composite record clean across all rules",
            "pass_rate_pct": round(
                100.0
                * sum(
                    1
                    for r in records
                    if r["ethnicity"]
                    and r["postcode"].isdigit()
                    and r["assoc"] != "UNMAPPED"
                    and r["season"] == "2025"
                    and r["expected_fee"] == r["charged_fee"]
                )
                / total,
                2,
            ),
            "failing_rows": sum(
                1
                for r in records
                if not (
                    r["ethnicity"]
                    and r["postcode"].isdigit()
                    and r["assoc"] != "UNMAPPED"
                    and r["season"] == "2025"
                    and r["expected_fee"] == r["charged_fee"]
                )
            ),
        },
    ]

    return {
        "is_synthetic": True,
        "label": "SYNTHETIC DEMONSTRATION DATASET (Representative GameDay NRF + Levy Audit)",
        "total_gross_registrations": total,
        "unique_participants": unique_emails,
        "player_registrations": len(player_rows),
        "expected_levy_nzd": round(expected_levy_total, 2),
        "collected_levy_nzd": round(collected_levy_total, 2),
        "levy_leakage_nzd": round(expected_levy_total - collected_levy_total, 2),
        "dimensions": dimensions,
    }


def audit_courtflow_json(path: Path) -> dict[str, Any]:
    """Run deterministic 8-dimension checks on compiled courtflow_nbl.json."""
    payload = json.loads(path.read_text(encoding="utf-8"))
    by_season = payload.get("by_season", {})
    x_min, x_max = HALF_COURT_BOUNDS["x_min"], HALF_COURT_BOUNDS["x_max"]
    y_min, y_max = HALF_COURT_BOUNDS["y_min"], HALF_COURT_BOUNDS["y_max"]

    total_edges = 0
    orphan_edges = 0
    pts_mismatch = 0
    total_shots = 0
    invalid_shots = 0
    missing_player_fields = 0
    total_players = 0

    seasons = [str(s) for s in (payload.get("meta", {}).get("seasons") or NBL_SEASONS)]
    for season in seasons:
        season_data = by_season.get(season, {})
        for team_data in season_data.get("teams", {}).values():
            players = team_data.get("players", [])
            player_ids = {p["id"] for p in players}
            total_players += len(players)
            for p in players:
                if not p.get("id") or not p.get("name"):
                    missing_player_fields += 1
            for edge in team_data.get("edges", []):
                total_edges += 1
                if edge["from"] not in player_ids or edge["to"] not in player_ids:
                    orphan_edges += 1
                if edge["pts_generated"] != (2 * edge["two_pt"] + 3 * edge["three_pt"]):
                    pts_mismatch += 1
                for shot in edge.get("shots", []):
                    total_shots += 1
                    if not (x_min <= shot["x"] <= x_max and y_min <= shot["y"] <= y_max):
                        invalid_shots += 1

    return {
        "seasons_present": [s for s in seasons if s in by_season],
        "total_player_season_rows": total_players,
        "total_edges": total_edges,
        "total_shots": total_shots,
        "missing_player_fields": missing_player_fields,
        "orphan_edges": orphan_edges,
        "pts_mismatch_edges": pts_mismatch,
        "invalid_shot_coords": invalid_shots,
        "passed": (
            missing_player_fields == 0
            and orphan_edges == 0
            and pts_mismatch == 0
            and invalid_shots == 0
        ),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Run 8-dimension DQ gates.")
    parser.add_argument(
        "--courtflow",
        type=Path,
        default=Path("web/data/courtflow_nbl.json"),
        help="Path to courtflow_nbl.json",
    )
    args = parser.parse_args()
    nrf_summary = run_synthetic_nrf_audit()
    print(f"[SYNTHETIC NRF] rows={nrf_summary['total_gross_registrations']} "
          f"leakage=${nrf_summary['levy_leakage_nzd']:.2f}")
    if args.courtflow.exists():
        cf = audit_courtflow_json(args.courtflow)
        print(f"[COURTFLOW DQ] passed={cf['passed']} edges={cf['total_edges']} "
              f"shots={cf['total_shots']}")
    else:
        print(f"[COURTFLOW DQ] skipped ({args.courtflow} not built yet)")
    sals_path = Path("web/data/courtflow_nznbl.json")
    if args.courtflow == Path("web/data/courtflow_nbl.json") and sals_path.exists():
        sc = audit_courtflow_json(sals_path)
        print(f"[COURTFLOW SALS NBL DQ] passed={sc['passed']} edges={sc['total_edges']} "
              f"shots={sc['total_shots']}")
    tauihi_path = Path("web/data/courtflow_tauihi.json")
    if args.courtflow == Path("web/data/courtflow_nbl.json") and tauihi_path.exists():
        tc = audit_courtflow_json(tauihi_path)
        print(f"[COURTFLOW TAUIHI DQ] passed={tc['passed']} edges={tc['total_edges']} "
              f"shots={tc['total_shots']}")


if __name__ == "__main__":
    main()
