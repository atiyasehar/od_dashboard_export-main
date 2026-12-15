"""ARTM sector asset integrity and UI consistency (no census-tract surfaces)."""

from __future__ import annotations

import re

import pytest

from dash_helpers import (
    ASSETS,
    CMM_SECTOR_COUNT,
    ISLAND_REGIONS,
    ISLAND_SECTOR_COUNT,
    artm_features,
    island_sector_names,
    is_island_sector,
    norm_name,
    sector_by_id,
    sector_index,
)


class TestArtmAsset:
    def test_feature_properties(self):
        feats = artm_features()
        assert feats
        for feat in feats:
            props = feat["properties"]
            assert props.get("sp23") is not None
            assert props.get("nomsp")
            assert "ra23" in props
            assert props.get("cmm") in (0, 1)
            assert feat.get("geometry", {}).get("type") in {
                "Polygon",
                "MultiPolygon",
            }

    def test_sp23_ids_are_unique(self):
        ids = [str(f["properties"]["sp23"]) for f in artm_features()]
        assert len(ids) == len(set(ids))

    def test_cmm_and_island_counts(self):
        feats = artm_features()
        cmm = [f for f in feats if f["properties"].get("cmm") == 1]
        island = [f for f in feats if is_island_sector(f["properties"])]
        assert len(cmm) == CMM_SECTOR_COUNT
        assert len(island) == ISLAND_SECTOR_COUNT
        assert len(island_sector_names()) == ISLAND_SECTOR_COUNT
        for feat in island:
            assert str(feat["properties"]["ra23"]) in ISLAND_REGIONS

    def test_known_island_sectors_present(self):
        idx = sector_index()
        # Accent-insensitive lookup (œ / î): des-Sœurs -> dessoeurs.
        assert "montrealverdunliledessoeurs" in idx
        bois = [
            n
            for n in island_sector_names()
            if "boisfranc" in norm_name(n)
            or ("saintlaurent" in norm_name(n) and "bois" in norm_name(n))
        ]
        assert any("Bois-Franc" in n for n in bois)
        villeray = sector_by_id("2053")
        assert "Villeray" in villeray["nomsp"]
        assert is_island_sector(villeray)

    def test_norm_name_collapses_oe_ligature(self):
        assert norm_name("L'Île-des-Sœurs") == norm_name("L'Ile-des-Soeurs")
        assert "oe" in norm_name("Sœurs")


class TestArtmUiWiring:
    @pytest.mark.parametrize(
        "page",
        ["od.html", "od-buildings.html", "od-flows.html"],
    )
    def test_map_pages_load_artm_module(self, page):
        html = (ASSETS.parent / page).read_text(encoding="utf-8")
        assert "dashboard-map-artm.js" in html
        assert "DashMapArtm.attach" in html
        assert "sp23_official.geojson" in (ASSETS / "dashboard-map-artm.js").read_text(
            encoding="utf-8"
        )

    def test_artm_module_exports_sector_rollup_api(self):
        src = (ASSETS / "dashboard-map-artm.js").read_text(encoding="utf-8")
        for name in (
            "rollupPayload",
            "rollupOriginFlows",
            "expandToTracts",
            "canonicalizeSelection",
            "isSectorFeature",
            "sectorOnlyPayload",
            "ready",
        ):
            assert name in src
        # UI copy talks about ARTM, not census tracts.
        assert "ARTM" in src
        assert re.search(r"['\"]census tract['\"]", src, re.I) is None

    def test_flows_request_member_tracts_but_label_sectors(self):
        """API still uses tract ids; the table must show rolled-up sector labels."""
        html = (ASSETS.parent / "od-flows.html").read_text(encoding="utf-8")
        assert "expandToTracts" in html
        assert "rollupOriginFlows" in html
        # Origin column is the sector/zone name, never a "CT" header.
        assert 'data-i18n="originZone"' in html
        assert ">CT<" not in html
        assert "Census" not in html

    def test_off_island_copy_is_localized(self):
        src = (ASSETS / "dashboard-map-artm.js").read_text(encoding="utf-8")
        assert "offIslandTitle" in src
        assert "offIslandNote" in src
        assert "islandOnly" in src or "Only island" in src or "Only Montreal" in src
