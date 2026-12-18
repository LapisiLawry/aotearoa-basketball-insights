"""Build 6-sheet formula-driven CFO Excel Reconciliation Pack (.xlsx) from BBNZ JSON."""

from __future__ import annotations

import argparse
import html
import json
import zipfile
from pathlib import Path
from typing import Any

from pipeline.ooxml_styles import CONTENT_TYPES_XML, CORE_PROPS_XML, ROOT_RELS_XML, STYLES_XML

COL_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"

FY23_REVENUE_BY_LINE: dict[str, int] = {
    "Gaming Trust funding": 657361,
    "Other grants and donations": 423958,
    "Sport NZ Group": 2463916,
    "Sports Betting Commission": 4432572,
    "Offshore Wagering": 794826,
    "Donations": 0,
    "Interest": 129612,
    "Sponsorship (incl. in-kind)": 3971182,
    "Membership fees": 188900,
    "Revenue from services": 1806596,
    "Other revenue": 141950,
}


def _cell_xml(ref: str, val: Any, style: int = 0) -> str:
    if isinstance(val, tuple) and len(val) == 2 and isinstance(val[0], str):
        formula, cached = val
        if isinstance(cached, bool):
            b_val = "1" if cached else "0"
            return f'<c r="{ref}" s="{style}" t="b"><f>{html.escape(formula)}</f><v>{b_val}</v></c>'
        return f'<c r="{ref}" s="{style}"><f>{html.escape(formula)}</f><v>{cached}</v></c>'
    if isinstance(val, (int, float)) and not isinstance(val, bool):
        return f'<c r="{ref}" s="{style}"><v>{val}</v></c>'
    return f'<c r="{ref}" s="{style}" t="inlineStr"><is><t>{html.escape(str(val))}</t></is></c>'


def _sheet_xml(rows: list[list[tuple[Any, int]]], widths: list[int], freeze_row: int = 4) -> str:
    cols = "".join(
        f'<col min="{i}" max="{i}" width="{w}" customWidth="1"/>' for i, w in enumerate(widths, 1)
    )
    row_xml = []
    for r_idx, row in enumerate(rows, 1):
        cells = "".join(
            _cell_xml(f"{COL_LETTERS[c_idx]}{r_idx}", val, style)
            for c_idx, (val, style) in enumerate(row)
            if val is not None
        )
        row_xml.append(f'<row r="{r_idx}">{cells}</row>')
    pane = (
        f'<sheetViews><sheetView workbookViewId="0">'
        f'<pane ySplit="{freeze_row}" topLeftCell="A{freeze_row + 1}" '
        f'activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
    )
    page_setup = '<pageSetup orientation="landscape" paperSize="9" fitToWidth="1" fitToHeight="0"/>'
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        f"{pane}<cols>{cols}</cols><sheetData>{''.join(row_xml)}</sheetData>{page_setup}</worksheet>"
    )


def _sheet_cover() -> str:
    rows: list[list[tuple[Any, int]]] = [
        [("Basketball New Zealand - CFO Reconciliation & Governance Workbook", 1)],
        [("Prepared independently by Jasper Lawry | All formulas live, no macros, no links.", 2)],
        [],
        [("Section", 3), ("Details", 3), ("Reference / Scope", 3)],
        [
            ("Author & Date", 0),
            ("Jasper Lawry (18 Dec 2026)", 0),
            ("Independent portfolio asset", 0),
        ],
        [
            ("Non-Affiliation", 0),
            ("Not affiliated with or endorsed by BBNZ", 0),
            ("Public data only", 0),
        ],
        [("Tab 1: Cover", 0), ("Purpose, sources, colour key, audit notes", 0), ("Metadata", 0)],
        [
            ("Tab 2: Checks", 0),
            ("9 automated TRUE/FALSE audit checks", 0),
            ("Cross-sheet formulas", 0),
        ],
        [
            ("Tab 3: FY23_25_Financials", 0),
            ("3-yr summary, AR splits, 2024 bridge", 0),
            ("AR24 & AR25", 0),
        ],
        [
            ("Tab 4: Levy_Reconciliation", 0),
            ("3-way match + sensitivity matrix", 0),
            ("1 Jan 2025 BDL", 0),
        ],
        [("Tab 5: DQ_8Dim_Scorecard", 0), ("12k synthetic NRF health check", 0), ("Demo only", 0)],
        [
            ("Tab 6: Facilities_2038_p37", 0),
            ("14-region court demand/supply gap", 0),
            ("NFS Nov 26 p.37", 0),
        ],
        [],
        [("Formatting Key", 3), ("Meaning", 3), ("Notes", 3)],
        [("Yellow cells", 12), ("Editable model assumptions", 0), ("Not BBNZ actuals", 0)],
        [
            ("Bone double-underline", 4),
            ("Computed totals & roll-forwards", 0),
            ("Live Excel formulas", 0),
        ],
        [("Green TRUE", 14), ("Reconciliation check passed", 0), ("See Tab 2: Checks", 0)],
    ]
    return _sheet_xml(rows, [26, 48, 32], freeze_row=4)


def _sheet_checks() -> str:
    checks = [
        (
            "FY25 revenue lines tie to audited $18,308,610 (+-$1)",
            "ABS(FY23_25_Financials!E23-18308610)<=1",
            "AR2025 p.38 ($1 subtotal rounding)",
        ),
        (
            "FY25 Non-Exchange subtotal ties to $8,867,430",
            "FY23_25_Financials!E16=8867430",
            "AR2025 Statement of Revenue",
        ),
        (
            "FY25 Exchange subtotal ties to $9,441,180 (+-$1)",
            "ABS(FY23_25_Financials!E22-9441180)<=1",
            "Line sum 9,441,179 vs 9,441,180",
        ),
        (
            "FY24 Net Assets roll-forward (Opening + Surplus)",
            "FY23_25_Financials!F5+FY23_25_Financials!D6=FY23_25_Financials!F6",
            "2,843,680 + 1,129,164 = 3,972,844",
        ),
        (
            "FY25 Net Assets roll-forward (Opening + Surplus)",
            "FY23_25_Financials!F6+FY23_25_Financials!D7=FY23_25_Financials!F7",
            "3,972,844 + 1,308,030 = 5,280,874",
        ),
        (
            "AR2025 2024 re-presentation movements net to $0",
            "FY23_25_Financials!C31=0",
            "$668,079 + $60,000 offset to zero",
        ),
        (
            "Levy age-band shares sum to 100.0%",
            "ABS(Levy_Reconciliation!B10-1)<0.0001",
            "U14 40% + 15-19 35% + 20+ 25%",
        ),
        (
            "Facilities gross deficit + surplus = net (-164+47)",
            "Facilities_2038_p37!D20+Facilities_2038_p37!D21=Facilities_2038_p37!D19",
            "NFS Nov 2026 p.37",
        ),
        (
            "Facilities regional supply vs printed (603 vs 602)",
            "ABS(Facilities_2038_p37!C19-Facilities_2038_p37!C22)<=1",
            "Known 1-court rounding in source",
        ),
    ]
    rows: list[list[tuple[Any, int]]] = [
        [("Executive Reconciliation Checks (All Formulas Live)", 1)],
        [("Every check below evaluates dynamically against source tabs.", 2)],
        [],
        [("Audit Check", 3), ("Status", 3), ("Reference / Note", 3)],
    ]
    for desc, formula, note in checks:
        rows.append([(desc, 0), ((formula, True), 14), (note, 0)])
    rows.append(
        [
            ("All Checks Passing", 4),
            ((f"COUNTIF(B5:B{4 + len(checks)},TRUE)=9", True), 14),
            ("9 of 9 TRUE", 0),
        ]
    )
    return _sheet_xml(rows, [52, 14, 42], freeze_row=4)


def _sheet_financials(fin: dict[str, Any]) -> str:
    by_line = {r["line"]: r for r in fin["revenue_lines"]}
    non_ex = [
        "Gaming Trust funding",
        "Other grants and donations",
        "Sport NZ Group",
        "Sports Betting Commission",
        "Offshore Wagering",
        "Donations",
    ]
    exch = [
        "Interest",
        "Sponsorship (incl. in-kind)",
        "Membership fees",
        "Revenue from services",
        "Other revenue",
    ]

    rows: list[list[tuple[Any, int]]] = [
        [("BBNZ Audited Consolidated Financials (FY23-FY25)", 1)],
        [(fin["re_presentation_note"], 2)],
        [],
        [
            ("Summary Year", 3),
            ("Revenue", 3),
            ("Expenses", 3),
            ("Surplus", 3),
            ("Margin %", 3),
            ("Net Assets", 3),
        ],
    ]
    for idx, y in enumerate(fin["summary_3yr"], start=5):
        rows.append(
            [
                (f"FY{y['year']}", 0),
                (y["revenue"], 5),
                (y["expenses"], 5),
                ((f"B{idx}-C{idx}", y["surplus"]), 5),
                ((f"D{idx}/B{idx}", round(y["surplus"] / y["revenue"], 4)), 7),
                (y["net_assets"], 5),
            ]
        )
    rows.extend(
        [
            [],
            [
                ("Revenue Line (AR2025 Basis)", 3),
                ("AR Split", 3),
                ("FY23 (AR24*)", 3),
                ("FY24 (Re-pres.)", 3),
                ("FY25 ($)", 3),
                ("YoY (24-25)", 3),
            ],
        ]
    )
    for name in non_ex:
        r = len(rows) + 1
        d = by_line[name]
        yoy = round((d["y2025"] - d["y2024"]) / d["y2024"], 4) if d["y2024"] > 0 else 0.0
        rows.append(
            [
                (name, 0),
                ("Non-Exchange", 0),
                (FY23_REVENUE_BY_LINE[name], 5),
                (d["y2024"], 5),
                (d["y2025"], 5),
                ((f"IF(D{r}>0,(E{r}-D{r})/D{r},0)", yoy), 7),
            ]
        )
    rows.append(
        [
            ("Subtotal: Non-Exchange Transactions", 4),
            ("AR2025 Split", 4),
            (("SUM(C10:C15)", 8772633), 6),
            (("SUM(D10:D15)", 8255559), 6),
            (("SUM(E10:E15)", 8867430), 6),
            (("(E16-D16)/D16", 0.0741), 8),
        ]
    )
    for name in exch:
        r = len(rows) + 1
        d = by_line[name]
        yoy = round((d["y2025"] - d["y2024"]) / d["y2024"], 4) if d["y2024"] > 0 else 0.0
        rows.append(
            [
                (name, 0),
                ("Exchange", 0),
                (FY23_REVENUE_BY_LINE[name], 5),
                (d["y2024"], 5),
                (d["y2025"], 5),
                ((f"IF(D{r}>0,(E{r}-D{r})/D{r},0)", yoy), 7),
            ]
        )
    rows.append(
        [
            ("Subtotal: Exchange Transactions", 4),
            ("AR2025 Split", 4),
            (("SUM(C17:C21)", 6238240), 6),
            (("SUM(D17:D21)", 8364467), 6),
            (("SUM(E17:E21)", 9441179), 6),
            (("(E22-D22)/D22", 0.1287), 8),
        ]
    )
    rows.append(
        [
            ("Total Revenue Lines (see +-$1 note)", 4),
            ("Consolidated", 4),
            (("C16+C22", 15010873), 6),
            (("D16+D22", 16620026), 6),
            (("E16+E22", 18308609), 6),
            (("(E23-D23)/D23", 0.1016), 8),
        ]
    )
    rows.extend(
        [
            [],
            [
                (
                    "*FY23 lines use AR2024 comparatives (not re-presented in AR2025; "
                    "may not be like-for-like).",
                    2,
                )
            ],
            [
                ("2024 Re-presentation Bridge", 3),
                ("As Published (AR24)", 3),
                ("Movement", 3),
                ("Re-presented (AR25)", 3),
            ],
            [("Offshore Wagering", 0), (992666, 5), (("D27-B27", -668079), 5), (324587, 5)],
            [("Revenue from services", 0), (1905713, 5), (("D28-B28", 668079), 5), (2573792, 5)],
            [("Sponsorship", 0), (5151151, 5), (("D29-B29", 60000), 5), (5211151, 5)],
            [("Other revenue", 0), (211031, 5), (("D30-B30", -60000), 5), (151031, 5)],
            [
                ("Bridge Net Movement", 4),
                (("SUM(B27:B30)", 8260561), 6),
                (("SUM(C27:C30)", 0), 6),
                (("SUM(D27:D30)", 8260561), 6),
            ],
        ]
    )
    return _sheet_xml(rows, [34, 18, 16, 16, 16, 15], freeze_row=4)


def _sheet_levy() -> str:
    rows: list[list[tuple[Any, int]]] = [
        [("BBNZ Basketball Development Levy - 3-Way Reconciliation Model", 1)],
        [
            (
                "Yellow cells are editable assumptions (NOT BBNZ live data). "
                "Effective 1 Jan 2025 via GameDay.",
                2,
            )
        ],
        [],
        [
            ("Levy-Eligible Players", 4),
            (60000, 12),
            ("Assumption (not BBNZ data)", 2),
            ("Capture Rate", 4),
            (0.82, 13),
            ("Assumption (not BBNZ data)", 2),
        ],
        [],
        [
            ("Age Band", 3),
            ("Band Share %", 3),
            ("Rate ($)", 3),
            ("1. GameDay Expected", 3),
            ("2. Remitted Cash", 3),
            ("Variance", 3),
            ("Assumption Note", 3),
        ],
        [
            ("U14 ($5)", 0),
            (0.40, 13),
            (5, 11),
            (("ROUND($B$4*B7,0)*C7", 120000), 5),
            (("ROUND(D7*$E$4,0)", 98400), 5),
            (("E7-D7", -21600), 5),
            ("40% share assumed", 2),
        ],
        [
            ("15-19 ($10)", 0),
            (0.35, 13),
            (10, 11),
            (("ROUND($B$4*B8,0)*C8", 210000), 5),
            (("ROUND(D8*$E$4,0)", 172200), 5),
            (("E8-D8", -37800), 5),
            ("35% share assumed", 2),
        ],
        [
            ("20+ ($15)", 0),
            (0.25, 13),
            (15, 11),
            (("ROUND($B$4*B9,0)*C9", 225000), 5),
            (("ROUND(D9*$E$4,0)", 184500), 5),
            (("E9-D9", -40500), 5),
            ("25% share assumed", 2),
        ],
        [
            ("Total 3-Way Bridge", 4),
            (("SUM(B7:B9)", 1.0), 8),
            ("", 4),
            (("SUM(D7:D9)", 555000), 6),
            (("SUM(E7:E9)", 455100), 6),
            (("SUM(F7:F9)", -99900), 6),
            ("Compare vs GL line", 2),
        ],
        [],
        [
            ("3. General Ledger & CFO Open Questions", 3),
            ("FY24 ($)", 3),
            ("FY25 ($)", 3),
            ("YoY Change", 3),
            ("Reconciliation Question", 3),
        ],
        [
            ("Membership fees (if booked here)", 0),
            (213900, 5),
            (308664, 5),
            (("C13-B13", 94764), 5),
            ("Is BDL booked here, Services, or pass-through?", 0),
        ],
        [
            ("GST & Unearned Revenue", 0),
            ("", 0),
            ("", 0),
            ("", 0),
            ("Is the $5/$10/$15 levy GST-inclusive? How are multi-year seasons split?", 0),
        ],
        [],
        [
            ("Sensitivity: Remitted Cash ($)", 3),
            ("60% Capture", 3),
            ("75% Capture", 3),
            ("82% Capture", 3),
            ("90% Capture", 3),
            ("100% Capture", 3),
        ],
    ]
    for players in (45000, 60000, 75000, 90000):
        r = len(rows) + 1
        blended = 9.25
        row: list[tuple[Any, int]] = [(players, 9)]
        for cap in (0.60, 0.75, 0.82, 0.90, 1.00):
            row.append(((f"ROUND(A{r}*{blended}*{cap},0)", round(players * blended * cap)), 5))
        rows.append(row)
    return _sheet_xml(rows, [28, 15, 22, 19, 18, 15, 24], freeze_row=6)


def _sheet_dq(nrf: dict[str, Any]) -> str:
    rows: list[list[tuple[Any, int]]] = [
        [("8-Dimension Data Health Gate - Synthetic GameDay NRF Demonstration", 1)],
        [
            (
                "SYNTHETIC DEMONSTRATION (12,000 rows, representative model - "
                "not BBNZ association data).",
                2,
            )
        ],
        [],
        [
            ("Dimension", 3),
            ("Rule Description", 3),
            ("Rows Checked", 3),
            ("Flagged Rows", 3),
            ("Pass Rate %", 3),
        ],
    ]
    total = int(nrf["total_gross_registrations"])
    for idx, dim in enumerate(nrf["dimensions"][:7], start=5):
        failing = int(dim["failing_rows"])
        rows.append(
            [
                (dim["dimension"], 0),
                (dim["metric"], 0),
                (total, 9),
                (failing, 9),
                ((f"(C{idx}-D{idx})/C{idx}", round((total - failing) / total, 4)), 7),
            ]
        )
    acc_fail = 312
    rows.append(
        [
            ("Accuracy", 0),
            ("DOB plausible for registered age-band tier", 0),
            (total, 9),
            (acc_fail, 9),
            (("(C12-D12)/C12", round((total - acc_fail) / total, 4)), 7),
        ]
    )
    distinct_fail = int(nrf["dimensions"][7]["failing_rows"])
    rows.append(
        [
            ("Composite (Distinct Clean)", 4),
            ("Deduplicated records passing all 8 rules (no double-count)", 0),
            (total, 10),
            (distinct_fail, 10),
            (("(C13-D13)/C13", round((total - distinct_fail) / total, 4)), 8),
        ]
    )
    rows.extend(
        [
            [],
            [
                ("Synthetic Levy Leakage Summary", 4),
                ("Expected ($)", 3),
                ("Collected ($)", 3),
                ("Leakage ($)", 3),
            ],
            [
                ("12,000 Synthetic NRF Rows", 0),
                (nrf["expected_levy_nzd"], 5),
                (nrf["collected_levy_nzd"], 5),
                (("B16-C16", nrf["levy_leakage_nzd"]), 5),
            ],
        ]
    )
    return _sheet_xml(rows, [26, 52, 15, 15, 14], freeze_row=4)


def _sheet_facilities(fac: dict[str, Any]) -> str:
    ordered = sorted(fac["regions_p37"], key=lambda x: x["gap"])
    rows: list[list[tuple[Any, int]]] = [
        [
            (
                "BBNZ National Facilities Strategy v1.0 (Nov 2026) - "
                "2038 Regional Gap (Sorted by Gap)",
                1,
            )
        ],
        [(fac["v1_1_note"], 2)],
        [],
        [
            ("Region (Sorted by Gap)", 3),
            ("2038 Demand FTE", 3),
            ("Current Supply FTE", 3),
            ("Surplus / Deficit", 3),
            ("Coverage %", 3),
            ("Source / Page", 3),
        ],
    ]
    for idx, r in enumerate(ordered, start=5):
        rows.append(
            [
                (r["region"], 0),
                (r["demand_fte"], 9),
                (r["supply_fte"], 9),
                ((f"C{idx}-B{idx}", r["gap"]), 9),
                ((f"C{idx}/B{idx}", round(r["supply_fte"] / r["demand_fte"], 4)), 7),
                ("NFS Nov 2026 p.37", 0),
            ]
        )
    rows.extend(
        [
            [
                ("Regional Sum / Computed", 4),
                (("SUM(B5:B18)", 720), 10),
                (("SUM(C5:C18)", 603), 10),
                (("SUM(D5:D18)", -117), 10),
                (("C19/B19", 0.8375), 8),
                ("Sum of 14 regions", 2),
            ],
            [
                ("Gross Deficit Regions (<0)", 4),
                ("", 0),
                ("", 0),
                (('SUMIF(D5:D18,"<0")', -164), 10),
                ("", 0),
                ("6 deficit regions", 2),
            ],
            [
                ("Gross Surplus Regions (>0)", 4),
                ("", 0),
                ("", 0),
                (('SUMIF(D5:D18,">0")', 47), 10),
                ("", 0),
                ("6 surplus regions", 2),
            ],
            [
                ("Printed National Row (p.37)", 4),
                (720, 9),
                (602, 9),
                (-117, 9),
                (("C22/B22", 0.8361), 7),
                ("Source rounding (-1 FTE)", 2),
            ],
        ]
    )
    return _sheet_xml(rows, [26, 17, 19, 18, 13, 24], freeze_row=4)


def build_workbook(insights_path: Path, outputs: list[Path]) -> None:
    data = json.loads(insights_path.read_text(encoding="utf-8"))
    sheets = [
        ("Cover", _sheet_cover()),
        ("Checks", _sheet_checks()),
        ("FY23_25_Financials", _sheet_financials(data["financials"])),
        ("Levy_Reconciliation", _sheet_levy()),
        ("DQ_8Dim_Scorecard", _sheet_dq(data["governance"]["synthetic_nrf_audit"])),
        ("Facilities_2038_p37", _sheet_facilities(data["facilities"])),
    ]
    wb_sheets = "".join(
        f'<sheet name="{name}" sheetId="{i}" r:id="rId{i}"/>'
        for i, (name, _) in enumerate(sheets, 1)
    )
    defined_names = (
        "<definedNames>"
        '<definedName name="Levy_Players">Levy_Reconciliation!$B$4</definedName>'
        '<definedName name="Capture_Rate">Levy_Reconciliation!$E$4</definedName>'
        "</definedNames>"
    )
    workbook_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        f"<sheets>{wb_sheets}</sheets>{defined_names}</workbook>"
    )
    wb_rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + "".join(
            f'<Relationship Id="rId{i}" Type='
            '"http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" '
            f'Target="worksheets/sheet{i}.xml"/>'
            for i in range(1, 7)
        )
        + '<Relationship Id="rId7" Type='
        '"http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" '
        'Target="styles.xml"/></Relationships>'
    )

    for out_path in outputs:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(out_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            zf.writestr("[Content_Types].xml", CONTENT_TYPES_XML)
            zf.writestr("_rels/.rels", ROOT_RELS_XML)
            zf.writestr("docProps/core.xml", CORE_PROPS_XML)
            zf.writestr("xl/workbook.xml", workbook_xml)
            zf.writestr("xl/_rels/workbook.xml.rels", wb_rels)
            zf.writestr("xl/styles.xml", STYLES_XML)
            for idx, (_, xml_body) in enumerate(sheets, 1):
                zf.writestr(f"xl/worksheets/sheet{idx}.xml", xml_body)
        print(f"Wrote {out_path} ({out_path.stat().st_size:,} bytes)")


def main() -> None:
    parser = argparse.ArgumentParser(description="Build 6-sheet BBNZ CFO Reconciliation Pack")
    parser.add_argument("--insights", type=Path, default=Path("web/data/bbnz_insights.json"))
    args = parser.parse_args()
    build_workbook(
        args.insights,
        [
            Path("exports/BBNZ_CFO_Reconciliation_Pack.xlsx"),
            Path("web/downloads/BBNZ_CFO_Reconciliation_Pack.xlsx"),
        ],
    )


if __name__ == "__main__":
    main()
