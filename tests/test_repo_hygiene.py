"""Public repository hygiene checks: typography, local assets, and optional local blocklist."""

from __future__ import annotations

import re
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parent.parent

EXCLUDED_DIRS = {
    ".git",
    ".venv",
    "__pycache__",
    ".pytest_cache",
    ".ruff_cache",
    "_comms",
    "node_modules",
}

EXCLUDED_FILES = {
    "AGENT_COMMS.md",
    "CLAUDE.md",
    "tests/.local_hygiene_terms.txt",
}

PROVIDER_TERMS = (
    "genius" + "sports",
    "fiba" + "livestats",
)

TEXT_SUFFIXES = {".py", ".sql", ".md", ".html", ".css", ".js", ".json", ".toml", ".txt"}


def _iter_repo_files() -> list[Path]:
    files: list[Path] = []
    for path in REPO_ROOT.rglob("*"):
        if not path.is_file():
            continue
        rel = path.relative_to(REPO_ROOT).as_posix()
        if any(part in EXCLUDED_DIRS for part in Path(rel).parts):
            continue
        if rel in EXCLUDED_FILES:
            continue
        if path.suffix.lower() in TEXT_SUFFIXES or path.name == "Makefile":
            files.append(path)
    return sorted(files)


def test_no_em_dashes_in_public_repo() -> None:
    violations: list[str] = []
    for path in _iter_repo_files():
        text = path.read_text(encoding="utf-8", errors="ignore")
        for idx, line in enumerate(text.splitlines(), start=1):
            if "\u2014" in line:
                violations.append(f"{path.relative_to(REPO_ROOT)}:{idx}")
    assert not violations, "Em dashes found in:\n" + "\n".join(violations)


def test_no_external_font_or_cdn_urls_in_web() -> None:
    checked = [
        REPO_ROOT / "web" / "index.html",
        REPO_ROOT / "web" / "styles.css",
        REPO_ROOT / "web" / "fonts" / "fonts.css",
    ]
    hits: list[str] = []
    for path in checked:
        if not path.exists():
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        if re.search(r"https?://", text):
            hits.append(str(path.relative_to(REPO_ROOT)))
    assert not hits, f"External network asset URLs found in: {hits}"


def test_no_excluded_commercial_provider_names() -> None:
    pattern = re.compile(r"\b(" + "|".join(PROVIDER_TERMS) + r")\b", re.IGNORECASE)
    hits: list[str] = []
    for path in _iter_repo_files():
        rel = path.relative_to(REPO_ROOT).as_posix()
        if rel == "tests/test_repo_hygiene.py":
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        m = pattern.search(text)
        if m:
            hits.append(f"{rel}: matched '{m.group(1)}'")
    assert not hits, "Commercial stats provider references found:\n" + "\n".join(hits)


def test_optional_local_blocklist() -> None:
    blocklist_path = REPO_ROOT / "tests" / ".local_hygiene_terms.txt"
    if not blocklist_path.exists():
        pytest.skip("Local optional blocklist file not present")

    terms = [
        line.strip()
        for line in blocklist_path.read_text(encoding="utf-8").splitlines()
        if line.strip() and not line.strip().startswith("#")
    ]
    if not terms:
        pytest.skip("Local blocklist is empty")

    word_terms = [re.escape(t.lower()) for t in terms if not t.startswith("$")]
    word_re = re.compile(r"\b(" + "|".join(word_terms) + r")\b") if word_terms else None
    dollar_terms = [t for t in terms if t.startswith("$")]

    violations: list[str] = []
    for path in _iter_repo_files():
        raw = path.read_text(encoding="utf-8", errors="ignore")
        sanitised = (
            raw.lower()
            .replace("sports betting commission", " ")
            .replace("offshore wagering", " ")
        )
        if word_re:
            m = word_re.search(sanitised)
            if m:
                rel_p = path.relative_to(REPO_ROOT)
                violations.append(f"{rel_p}: matched local rule '{m.group(1)}'")
        for term in dollar_terms:
            if term in raw:
                violations.append(f"{path.relative_to(REPO_ROOT)}: matched local term '{term}'")

    assert not violations, "Local hygiene violations:\n" + "\n".join(violations)
