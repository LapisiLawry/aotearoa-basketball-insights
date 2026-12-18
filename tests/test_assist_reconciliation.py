"""Data quality and assist-reconciliation assertions for courtflow_nbl.json."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from pipeline.config import NBL_SEASONS, SALS_NBL_SEASONS, TAUIHI_SEASONS
from pipeline.dq_gate import audit_courtflow_json

COURTFLOW_PATH = Path(__file__).resolve().parent.parent / "web" / "data" / "courtflow_nbl.json"
SALS_COURTFLOW_PATH = (
    Path(__file__).resolve().parent.parent / "web" / "data" / "courtflow_nznbl.json"
)
TAUIHI_COURTFLOW_PATH = (
    Path(__file__).resolve().parent.parent / "web" / "data" / "courtflow_tauihi.json"
)


def test_courtflow_json_integrity_and_linkage() -> None:
    if not COURTFLOW_PATH.exists():
        pytest.skip("web/data/courtflow_nbl.json not built yet (pending T-004)")

    payload = json.loads(COURTFLOW_PATH.read_text(encoding="utf-8"))
    meta = payload["meta"]
    assert meta["default_season"] == "2025-26"
    assert set(meta["seasons"]) == set(NBL_SEASONS)
    assert len(payload["teams"]) == 10
    assert any(t["code"] == "NZB" and t["accent_hex"] == "#00B4B0" for t in payload["teams"])

    for season_dq in meta["data_quality"]["by_season"]:
        assert season_dq["assist_linkage_pct"] >= 85.0
        if season_dq["season"] == "2025-26":
            assert season_dq["assist_linkage_pct"] >= 95.0

    audit = audit_courtflow_json(COURTFLOW_PATH)
    assert audit["passed"] is True, f"Courtflow DQ audit failed: {audit}"
    assert audit["seasons_present"] == list(NBL_SEASONS)
    assert audit["total_edges"] > 0
    assert audit["total_shots"] > 0


def test_sals_nbl_courtflow_json_integrity_and_linkage() -> None:
    if not SALS_COURTFLOW_PATH.exists():
        pytest.skip("web/data/courtflow_nznbl.json not built yet")

    payload = json.loads(SALS_COURTFLOW_PATH.read_text(encoding="utf-8"))
    meta = payload["meta"]
    assert meta["default_season"] == "2026"
    assert set(meta["seasons"]) == set(SALS_NBL_SEASONS)

    teams_2026 = payload["by_season"]["2026"]["teams"]
    assert len(teams_2026) == 11
    for code in ("TAR", "WEL", "CAN", "AKL", "WHA", "SOU", "OTA", "NEL", "HAW", "FRA", "MAN"):
        assert code in teams_2026

    for season_dq in meta["data_quality"]["by_season"]:
        assert season_dq["assist_linkage_pct"] >= 95.0

    audit = audit_courtflow_json(SALS_COURTFLOW_PATH)
    assert audit["passed"] is True, f"Sal's NBL DQ audit failed: {audit}"
    assert audit["seasons_present"] == list(SALS_NBL_SEASONS)
    assert audit["total_edges"] > 0
    assert audit["total_shots"] > 0


def test_player_metrics_and_win_shares() -> None:
    required_keys = (
        "pts_per_min",
        "ast_per_min",
        "reb_per_min",
        "ppg",
        "rpg",
        "apg",
        "fg_pct",
        "ts_pct",
        "game_score_pg",
        "win_shares",
        "ws_per_40",
        "pos_slot",
    )
    valid_slots = {"PG", "SG", "SF", "PF", "C"}

    for path in (SALS_COURTFLOW_PATH, TAUIHI_COURTFLOW_PATH, COURTFLOW_PATH):
        if not path.exists():
            continue
        payload = json.loads(path.read_text(encoding="utf-8"))
        for season, season_block in payload["by_season"].items():
            for code, team in season_block["teams"].items():
                players = team["players"]
                assert players, f"Expected players for {path.name} {season} {code}"
                for p in players:
                    for key in required_keys:
                        assert key in p, f"Missing {key} for {p['id']} in {season} {code}"
                    assert p["pos_slot"] in valid_slots
                    assert p["pts_per_min"] >= 0.0
                    assert p["win_shares"] >= 0.0

                wins = team["wins"]
                total_ws = sum(p["win_shares"] for p in players)
                if wins > 0 and any(p["minutes"] > 0 for p in players):
                    assert abs(total_ws - wins) <= 0.25, (
                        f"Win shares mismatch for {path.name} {season} {code}: "
                        f"sum={total_ws:.2f} wins={wins}"
                    )


def test_tauihi_courtflow_json_integrity_and_linkage() -> None:
    if not TAUIHI_COURTFLOW_PATH.exists():
        pytest.skip("web/data/courtflow_tauihi.json not built yet")

    payload = json.loads(TAUIHI_COURTFLOW_PATH.read_text(encoding="utf-8"))
    meta = payload["meta"]
    assert meta["default_season"] == "2026"
    assert set(meta["seasons"]) == set(TAUIHI_SEASONS)

    teams_2026 = payload["by_season"]["2026"]["teams"]
    assert len(teams_2026) == 5
    for code in ("KAH", "WHA", "TOK", "POU", "HOI"):
        assert code in teams_2026

    for season_dq in meta["data_quality"]["by_season"]:
        assert season_dq["assist_linkage_pct"] >= 95.0

    audit = audit_courtflow_json(TAUIHI_COURTFLOW_PATH)
    assert audit["passed"] is True, f"Tauihi DQ audit failed: {audit}"
    assert audit["seasons_present"] == list(TAUIHI_SEASONS)
    assert audit["total_edges"] > 0
    assert audit["total_shots"] > 0

