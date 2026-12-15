"""Readers shared by dashboard tests: i18n strings, ARTM sectors and user-visible text."""

from __future__ import annotations

import json
import re
import unicodedata
from functools import lru_cache
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DASH = ROOT / "dashboard"
ASSETS = DASH / "assets"
HOST_PAGE = "od-dashboard.html"
FRAME_PAGES = ("od.html", "od-buildings.html", "od-flows.html", "od-zones-boundary.html")
ALL_PAGES = (HOST_PAGE,) + FRAME_PAGES
ISLAND_REGIONS = {"1", "2", "3", "4"}
CMM_SECTOR_COUNT = 147
ISLAND_SECTOR_COUNT = 79

# Users only ever see ARTM sectors; census-tract wording must not reach the UI.
TRACT_WORDING = re.compile(r"(?i)\bcensus\b|\btracts?\b|recensement|secteurs? de recensement")
TRACT_ABBREVIATION = re.compile(r"\b(?:CT|SR)\b")

CATEGORIES = (
    "return_home",
    "work",
    "education",
    "shopping",
    "leisure",
    "health",
    "visit_social",
    "personal_business",
    "pickup_dropoff",
    "other",
)

_BLOCK_START = re.compile(r"^\s{4}(en|fr): \{\s*$")
_BLOCK_END = re.compile(r"^\s{4}\},?\s*$")
_ENTRY = re.compile(r"^\s*([A-Za-z_][A-Za-z0-9_]*):\s*'((?:[^'\\]|\\.)*)',?\s*$")
_JS_ESCAPE = re.compile(r"\\u([0-9a-fA-F]{4})|\\(.)")


def _unescape_js(value: str) -> str:
    return _JS_ESCAPE.sub(lambda m: chr(int(m.group(1), 16)) if m.group(1) else m.group(2), value)


@lru_cache(maxsize=1)
def _parse_i18n() -> tuple[dict[str, dict[str, str]], tuple[str, ...]]:
    text = (ASSETS / "dashboard-i18n.js").read_text(encoding="utf-8")
    dicts: dict[str, dict[str, str]] = {}
    unparsed: list[str] = []
    lang = None
    for line in text.splitlines():
        start = _BLOCK_START.match(line)
        if start:
            lang = start.group(1)
            dicts[lang] = {}
            continue
        if lang is None:
            continue
        if _BLOCK_END.match(line):
            lang = None
            continue
        stripped = line.strip()
        if not stripped or stripped.startswith("//"):
            continue
        entry = _ENTRY.match(line)
        if entry:
            dicts[lang][entry.group(1)] = _unescape_js(entry.group(2))
        else:
            unparsed.append(stripped)
    return dicts, tuple(unparsed)


def i18n_dicts() -> dict[str, dict[str, str]]:
    return _parse_i18n()[0]


def i18n_unparsed_lines() -> tuple[str, ...]:
    return _parse_i18n()[1]


def norm_name(value) -> str:
    """Python twin of DashMapArtm normName: accent-, case- and punctuation-insensitive."""
    s = str(value or "").replace("œ", "oe").replace("Œ", "oe").replace("?", "oe")
    s = unicodedata.normalize("NFD", s)
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    return re.sub(r"[^a-z0-9]+", "", s.lower())


@lru_cache(maxsize=1)
def artm_asset() -> dict:
    return json.loads((ASSETS / "sp23_official.geojson").read_text(encoding="utf-8"))


def artm_features() -> list[dict]:
    raw = artm_asset()
    fc = raw if raw.get("type") == "FeatureCollection" else raw["geojson"]
    return fc["features"]


def is_island_sector(props: dict) -> bool:
    return props.get("cmm") == 1 and str(props.get("ra23")) in ISLAND_REGIONS


def sector_index() -> dict[str, dict]:
    """Normalized sector name -> properties, for every ARTM sector in the asset."""
    return {norm_name(f["properties"]["nomsp"]): f["properties"] for f in artm_features()}


def island_sector_names() -> set[str]:
    return {f["properties"]["nomsp"] for f in artm_features() if is_island_sector(f["properties"])}


def sector_by_id(sp23: str) -> dict:
    for f in artm_features():
        if str(f["properties"]["sp23"]) == str(sp23):
            return f["properties"]
    raise KeyError(sp23)


class _VisibleText(HTMLParser):
    SKIP = {"script", "style", "template"}
    ATTRS = {"title", "aria-label", "placeholder", "alt"}

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []
        self._skip = 0

    def handle_starttag(self, tag, attrs):
        if tag in self.SKIP:
            self._skip += 1
        for name, value in attrs:
            if name in self.ATTRS and value and value.strip():
                self.parts.append(value.strip())

    def handle_endtag(self, tag):
        if tag in self.SKIP and self._skip:
            self._skip -= 1

    def handle_data(self, data):
        if not self._skip and data.strip():
            self.parts.append(data.strip())


def visible_html_text(page: str) -> list[str]:
    """Text nodes and user-facing attributes of a page, without scripts or styles."""
    parser = _VisibleText()
    parser.feed((DASH / page).read_text(encoding="utf-8"))
    return parser.parts


_JS_TOKENS = re.compile(
    r"(?P<str>'(?:[^'\\\n]|\\.)*'|\"(?:[^\"\\\n]|\\.)*\"|`(?:[^`\\]|\\.)*`)"
    r"|(?P<comment>//[^\n]*|/\*.*?\*/)",
    re.S,
)
_INLINE_SCRIPT = re.compile(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", re.S | re.I)


def js_sources() -> dict[str, str]:
    """Dashboard JavaScript: asset modules plus inline page scripts (vendor code excluded)."""
    out = {p.name: p.read_text(encoding="utf-8") for p in sorted(ASSETS.glob("*.js"))}
    for page in ALL_PAGES:
        html = (DASH / page).read_text(encoding="utf-8")
        out[page] = "\n".join(_INLINE_SCRIPT.findall(html))
    return out


def js_string_literals(source: str) -> list[str]:
    """String literals in JS source, skipping comments (strings may contain //)."""
    return [m.group("str")[1:-1] for m in _JS_TOKENS.finditer(source) if m.group("str")]
