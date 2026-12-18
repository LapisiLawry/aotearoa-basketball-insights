"""Verification tests for BBNZ public financials, DuckDB SQL models, and synthetic DQ."""

from __future__ import annotations

from pathlib import Path

import pytest

from pipeline.dq_gate import run_synthetic_nrf_audit

SQL_DIR = Path(__file__).resolve().parent.parent / "sql"

# Audited BBNZ consolidated revenue lines (2025 Annual Report, p. 38).
AUDITED_BBNZ_2025_REVENUE_LINES = {
    "Sports Betting Commission": 5_619_430,
    "Sponsorship (incl. in-kind)": 5_512_709,
    "Revenue from services": 3_127_881,
    "Sport NZ Group": 1_533_934,
    "Other grants and donations": 632_184,
    "Gaming Trust funding": 493_411,
    "Offshore Wagering": 455_148,
    "Membership fees": 308_664,
    "Other revenue": 274_822,
    "Interest": 217_103,
    "Donations": 133_323,
}


def test_audited_2025_revenue_reconciles() -> None:
    total = sum(AUDITED_BBNZ_2025_REVENUE_LINES.values())
    assert total == 18_308_609 or abs(total - 18_308_610) <= 1
    sport_nz_2024 = 2_301_022
    sport_nz_2025 = AUDITED_BBNZ_2025_REVENUE_LINES["Sport NZ Group"]
    pct_change = (sport_nz_2025 - sport_nz_2024) / sport_nz_2024
    assert round(pct_change * 100, 1) == -33.3


def test_synthetic_nrf_audit_runs_all_eight_dimensions() -> None:
    result = run_synthetic_nrf_audit()
    assert result["is_synthetic"] is True
    assert result["total_gross_registrations"] == 12_000
    assert len(result["dimensions"]) == 8
    assert result["levy_leakage_nzd"] > 0


def test_duckdb_sql_models_execute_cleanly() -> None:
    duckdb = pytest.importorskip("duckdb")
    sql_files = sorted(SQL_DIR.glob("*.sql"))
    assert len(sql_files) == 4
    con = duckdb.connect(":memory:")
    for sql_file in sql_files:
        con.execute(sql_file.read_text(encoding="utf-8"))
    levy_rows = con.execute("SELECT * FROM rpt_levy_reconciliation").fetchall()
    assert len(levy_rows) == 4
    harbour_row = [r for r in levy_rows if r[0] == "HAR"][0]
    assert harbour_row[5] == -5.0
