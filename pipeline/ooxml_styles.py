"""OOXML SpreadsheetML template constants, styles, and metadata for BBNZ CFO workbooks."""

from __future__ import annotations

CONTENT_TYPES_XML = (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
    '<Default Extension="rels" '
    'ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
    '<Default Extension="xml" ContentType="application/xml"/>'
    '<Override PartName="/docProps/core.xml" ContentType='
    '"application/vnd.openxmlformats-package.core-properties+xml"/>'
    '<Override PartName="/xl/workbook.xml" ContentType='
    '"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
    '<Override PartName="/xl/styles.xml" ContentType='
    '"application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
    + "".join(
        f'<Override PartName="/xl/worksheets/sheet{i}.xml" ContentType='
        '"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        for i in range(1, 7)
    )
    + "</Types>"
)

ROOT_RELS_XML = (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    '<Relationship Id="rId1" Type='
    '"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" '
    'Target="xl/workbook.xml"/>'
    '<Relationship Id="rId2" Type='
    '"http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" '
    'Target="docProps/core.xml"/>'
    "</Relationships>"
)

CORE_PROPS_XML = (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    '<cp:coreProperties '
    'xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" '
    'xmlns:dc="http://purl.org/dc/elements/1.1/" '
    'xmlns:dcterms="http://purl.org/dc/terms/" '
    'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">'
    "<dc:title>BBNZ CFO Reconciliation Pack</dc:title>"
    "<dc:creator>Jasper Lawry</dc:creator>"
    "<cp:lastModifiedBy>Jasper Lawry</cp:lastModifiedBy>"
    "<dc:description>Independent financial and reconciliation workbook from public BBNZ reports."
    "</dc:description>"
    "</cp:coreProperties>"
)

STYLES_XML = (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    '<numFmts count="3">'
    '<numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0;(&quot;$&quot;#,##0);&quot;-&quot;"/>'
    '<numFmt numFmtId="165" formatCode="0.0%"/>'
    '<numFmt numFmtId="166" formatCode="#,##0"/>'
    "</numFmts>"
    '<fonts count="6">'
    '<font><sz val="10"/><color rgb="FF0D0D0F"/><name val="Calibri"/></font>'
    '<font><b/><sz val="10"/><color rgb="FF0D0D0F"/><name val="Calibri"/></font>'
    '<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>'
    '<font><b/><sz val="13"/><color rgb="FF0D0D0F"/><name val="Calibri"/></font>'
    '<font><i/><sz val="9"/><color rgb="FF6B6A65"/><name val="Calibri"/></font>'
    '<font><b/><sz val="10"/><color rgb="FF166534"/><name val="Calibri"/></font>'
    "</fonts>"
    '<fills count="6">'
    '<fill><patternFill patternType="none"/></fill>'
    '<fill><patternFill patternType="gray125"/></fill>'
    '<fill><patternFill patternType="solid"><fgColor rgb="FF09090B"/></patternFill></fill>'
    '<fill><patternFill patternType="solid"><fgColor rgb="FFF4F3EE"/></patternFill></fill>'
    '<fill><patternFill patternType="solid"><fgColor rgb="FFFEF3C7"/></patternFill></fill>'
    '<fill><patternFill patternType="solid"><fgColor rgb="FFDCFCE7"/></patternFill></fill>'
    "</fills>"
    '<borders count="3">'
    "<border><left/><right/><top/><bottom/><diagonal/></border>"
    '<border><left/><right/><top/><bottom style="thin">'
    '<color rgb="FFD4D3CE"/></bottom><diagonal/></border>'
    '<border><left/><right/><top style="thin"><color rgb="FF0D0D0F"/></top>'
    '<bottom style="double"><color rgb="FF0D0D0F"/></bottom><diagonal/></border>'
    "</borders>"
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    '<cellXfs count="15">'
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
    '<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0"/>'
    '<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0"/>'
    '<xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
    '<xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" '
    'applyFont="1" applyFill="1" applyBorder="1"/>'
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'
    '<xf numFmtId="164" fontId="1" fillId="3" borderId="2" xfId="0" '
    'applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1"/>'
    '<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'
    '<xf numFmtId="165" fontId="1" fillId="3" borderId="2" xfId="0" '
    'applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1"/>'
    '<xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'
    '<xf numFmtId="166" fontId="1" fillId="3" borderId="2" xfId="0" '
    'applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1"/>'
    '<xf numFmtId="164" fontId="1" fillId="4" borderId="1" xfId="0" '
    'applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1"/>'
    '<xf numFmtId="166" fontId="1" fillId="4" borderId="1" xfId="0" '
    'applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1"/>'
    '<xf numFmtId="165" fontId="1" fillId="4" borderId="1" xfId="0" '
    'applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1"/>'
    '<xf numFmtId="0" fontId="5" fillId="5" borderId="1" xfId="0" '
    'applyFont="1" applyFill="1" applyBorder="1"/>'
    "</cellXfs>"
    "</styleSheet>"
)
