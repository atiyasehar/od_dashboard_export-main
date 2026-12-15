"""Label parity, Quebec French wording, units, and naming consistency."""

from __future__ import annotations

import re

import pytest

from dash_helpers import (
    ALL_PAGES,
    ASSETS,
    CATEGORIES,
    TRACT_ABBREVIATION,
    TRACT_WORDING,
    i18n_dicts,
    i18n_unparsed_lines,
    js_sources,
    js_string_literals,
    visible_html_text,
)

# Keys that must stay translated (not left identical EN/FR when FR has a standard term).
QUEBEC_FR = {
    "transitBus": "Autobus",
    "transitTrain": "Train de banlieue",
    "transitOverlay": "Transport collectif",
    "transitUnavailable": "Transport collectif non disponible",
    "intraZone": "Intrazonal",
    "includesIntra": "inclut les déplacements intrazonaux",
    "customT": "Personnalisé (t)",
    "presetAll": "Toutes",
    "cat_shopping": "Magasinage",
    "cat_personal_business": "Affaires personnelles",
    "cat_pickup_dropoff": "Reconduire/chercher",
    "cat_education": "Études",
    "unitsLabel": "Logements",
    "floorArea": "Superficie de plancher (pi²)",
    "kgCo2e": "kg éq. CO₂",
    "tCo2e": "t éq. CO₂",
    "artmSector": "Secteur ARTM",
    "pctTrips": "% déplacements",
    "tripsUnit": "déplacements",
    "originsLabel": "Origines",
}

UNIT_KEYS = {
    "en": {
        "kgCo2e": "kg CO₂e",
        "tCo2e": "t CO₂e",
        "co2kg": "CO₂ (kg)",
        "distanceKm": "Distance (km)",
        "tripsUnit": "trips",
        "floorArea": "sq ft",
    },
    "fr": {
        "kgCo2e": "kg éq. CO₂",
        "tCo2e": "t éq. CO₂",
        "co2kg": "CO₂ (kg)",
        "distanceKm": "Distance (km)",
        "tripsUnit": "déplacements",
        "floorArea": "pi²",
    },
}

PLACEHOLDER_RE = re.compile(r"\{([A-Za-z_][A-Za-z0-9_]*)\}")


class TestI18nDictionary:
    def test_parser_covers_every_entry(self):
        assert i18n_unparsed_lines() == ()

    def test_en_and_fr_share_the_same_keys(self):
        packs = i18n_dicts()
        assert set(packs["en"]) == set(packs["fr"])
        assert len(packs["en"]) >= 150

    def test_no_empty_translations(self):
        packs = i18n_dicts()
        empty = [
            f"{lang}.{key}"
            for lang, pack in packs.items()
            for key, value in pack.items()
            if not str(value).strip()
        ]
        assert empty == []

    def test_placeholder_names_match(self):
        packs = i18n_dicts()
        mismatches = []
        for key in packs["en"]:
            en_vars = set(PLACEHOLDER_RE.findall(packs["en"][key]))
            fr_vars = set(PLACEHOLDER_RE.findall(packs["fr"][key]))
            if en_vars != fr_vars:
                mismatches.append((key, sorted(en_vars), sorted(fr_vars)))
        assert mismatches == []

    def test_category_keys_cover_backend_categories(self):
        packs = i18n_dicts()
        for cat in CATEGORIES:
            key = f"cat_{cat}"
            assert key in packs["en"], cat
            assert packs["fr"][key].strip()

    def test_quebec_french_terms(self):
        fr = i18n_dicts()["fr"]
        for key, expected in QUEBEC_FR.items():
            assert fr[key] == expected, key

    def test_french_click_imperative(self):
        fr = i18n_dicts()["fr"]
        click_keys = [k for k, v in fr.items() if "Click" in i18n_dicts()["en"].get(k, "")]
        for key in click_keys:
            value = fr[key]
            assert "Cliquez" in value or "cliquez" in value, key
            assert "Click" not in value, key

    def test_french_uses_nbsp_before_colons_in_ui_templates(self):
        fr = i18n_dicts()["fr"]
        assert fr["colonSep"] == "\u00a0: "
        assert "\u00a0:" in fr["zonesCount"]
        assert "\u00a0:" in fr["originsMeta"]

    def test_data_i18n_keys_exist(self):
        packs = i18n_dicts()
        missing = []
        key_re = re.compile(r'data-i18n(?:-aria|-title)?="([A-Za-z_][A-Za-z0-9_]*)"')
        for page in ALL_PAGES:
            text = (ASSETS.parent / page).read_text(encoding="utf-8")
            for key in key_re.findall(text):
                if key not in packs["en"]:
                    missing.append(f"{page}:{key}")
        assert missing == []


class TestNoCensusTractWording:
    def test_i18n_values_have_no_tract_wording(self):
        packs = i18n_dicts()
        hits = []
        for lang, pack in packs.items():
            for key, value in pack.items():
                if TRACT_WORDING.search(value) or TRACT_ABBREVIATION.search(value):
                    hits.append(f"{lang}.{key}={value}")
        assert hits == []

    @pytest.mark.parametrize("page", ALL_PAGES)
    def test_visible_html_has_no_tract_wording(self, page):
        hits = []
        for chunk in visible_html_text(page):
            if TRACT_WORDING.search(chunk) or TRACT_ABBREVIATION.search(chunk):
                hits.append(chunk)
        assert hits == []

    def test_user_facing_js_strings_avoid_tract_labels(self):
        """Internal helpers may say expandToTracts; visible string literals must not."""
        hits = []
        for name, source in js_sources().items():
            for lit in js_string_literals(source):
                if TRACT_WORDING.search(lit):
                    hits.append(f"{name}:{lit[:80]}")
                # Bare CT/SR as standalone UI copy (allow ARTM sector mentions).
                if TRACT_ABBREVIATION.search(lit) and "ARTM" not in lit:
                    hits.append(f"{name}:{lit[:80]}")
        assert hits == []

    def test_buildings_panel_uses_artm_sector_key(self):
        html = (ASSETS.parent / "od-buildings.html").read_text(encoding="utf-8")
        assert "artmSector" in html
        assert re.search(r"['\"]CT['\"]\s*,", html) is None


class TestUnitsAndNaming:
    def test_unit_strings_by_language(self):
        packs = i18n_dicts()
        for lang, expected in UNIT_KEYS.items():
            for key, needle in expected.items():
                assert needle in packs[lang][key], f"{lang}.{key}"

    def test_host_emissions_chart_returns_compact_count_only(self):
        src = (ASSETS / "dashboard-host-od.js").read_text(encoding="utf-8")
        start = src.index("function formatEmissionsChart")
        end = src.index("function emissionsDatasetLabel")
        body = src[start:end]
        assert "return compactCount(kg);" in body
        assert "kg CO" not in body
        assert "' kg'" not in body

    def test_host_dataset_label_uses_i18n_unit(self):
        src = (ASSETS / "dashboard-host-od.js").read_text(encoding="utf-8")
        assert "tr('kgCo2e'" in src
        assert "localNum" in src
        assert "DashI18n.num" in src

    def test_number_localizer_exported(self):
        src = (ASSETS / "dashboard-i18n.js").read_text(encoding="utf-8")
        assert "function num(" in src
        assert "fr-CA" in src
        assert "num: num" in src or "num," in src

    def test_pages_localize_numbers_through_localNum(self):
        for page in ("od.html", "od-buildings.html", "od-flows.html"):
            html = (ASSETS.parent / page).read_text(encoding="utf-8")
            assert "function localNum" in html
            assert "DashI18n.num" in html

    def test_french_emissions_prefer_eq_co2(self):
        fr = i18n_dicts()["fr"]
        for key in ("chartEmissions", "kgCo2e", "tCo2e", "legendCaption", "buildingEmissions"):
            assert "éq. CO₂" in fr[key] or "éq. CO2" in fr[key], key
            assert "CO₂e" not in fr[key], key
