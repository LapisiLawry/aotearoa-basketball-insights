PYTHON ?= python3
PORT ?= 8080

.PHONY: help dq excel sql-check test lint serve

help:
	@echo "Targets:"
	@echo "  make dq         Run 8-dimension data quality gate (synthetic NRF + Courtflow JSON)"
	@echo "  make excel      Build BBNZ_CFO_Reconciliation_Pack.xlsx into exports/ and web/downloads/"
	@echo "  make sql-check  Validate all DuckDB SQL models in sql/"
	@echo "  make test       Run full pytest suite"
	@echo "  make lint       Run ruff check across pipeline/ and tests/"
	@echo "  make serve      Serve web/ locally on http://localhost:$(PORT)"

dq:
	"$(PYTHON)" -m pipeline.dq_gate

excel:
	"$(PYTHON)" -m pipeline.build_cfo_workbook

sql-check:
	"$(PYTHON)" -c "import pathlib, duckdb; con = duckdb.connect(':memory:'); [con.execute(p.read_text()) for p in sorted(pathlib.Path('sql').glob('*.sql'))]; print('All SQL models validated successfully')"

test:
	"$(PYTHON)" -m pytest -v

lint:
	"$(PYTHON)" -m ruff check pipeline tests

serve:
	"$(PYTHON)" -m http.server $(PORT) --directory web
