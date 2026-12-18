"""Structural and formula tests for the 6-sheet BBNZ CFO Reconciliation Excel Pack."""

from __future__ import annotations

import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

from pipeline.build_cfo_workbook import build_workbook

REPO_ROOT = Path(__file__).resolve().parent.parent
INSIGHTS_PATH = REPO_ROOT / "web" / "data" / "bbnz_insights.json"
EXPORT_XLSX = REPO_ROOT / "exports" / "BBNZ_CFO_Reconciliation_Pack.xlsx"
WEB_XLSX = REPO_ROOT / "web" / "downloads" / "BBNZ_CFO_Reconciliation_Pack.xlsx"


def test_cfo_workbook_builds_valid_xlsx_with_live_formulas() -> None:
    build_workbook(INSIGHTS_PATH, [EXPORT_XLSX, WEB_XLSX])
    for xlsx_path in (EXPORT_XLSX, WEB_XLSX):
        assert xlsx_path.exists()
        with zipfile.ZipFile(xlsx_path, "r") as zf:
            names = set(zf.namelist())
            assert "[Content_Types].xml" in names
            assert "docProps/core.xml" in names
            assert "xl/workbook.xml" in names
            assert "xl/styles.xml" in names
            core_xml = zf.read("docProps/core.xml").decode("utf-8")
            assert "Jasper Lawry" in core_xml

            for i in range(1, 7):
                sheet_name = f"xl/worksheets/sheet{i}.xml"
                assert sheet_name in names
                root = ET.fromstring(zf.read(sheet_name))
                if i >= 2:
                    formulas = root.findall(".//{*}f")
                    assert len(formulas) >= 3, f"{sheet_name} missing live Excel formulas"

            wb_root = ET.fromstring(zf.read("xl/workbook.xml"))
            sheet_titles = [el.attrib["name"] for el in wb_root.findall(".//{*}sheet")]
            assert sheet_titles == [
                "Cover",
                "Checks",
                "FY23_25_Financials",
                "Levy_Reconciliation",
                "DQ_8Dim_Scorecard",
                "Facilities_2038_p37",
            ]
            s2_text = zf.read("xl/worksheets/sheet2.xml").decode("utf-8")
            assert "COUNTIF" in s2_text
            s3_text = zf.read("xl/worksheets/sheet3.xml").decode("utf-8")
            assert "18308610" in s3_text and "8867430" in s3_text
            s6_text = zf.read("xl/worksheets/sheet6.xml").decode("utf-8")
            assert "SUMIF" in s6_text
