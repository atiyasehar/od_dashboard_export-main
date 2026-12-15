"""SPA host page-switching: nav ↔ view ↔ iframe wiring and dest reset rules."""

from __future__ import annotations

import re
from pathlib import Path

import pytest

from dash_helpers import ALL_PAGES, DASH, FRAME_PAGES, HOST_PAGE

SPA = DASH / "assets" / "dashboard-spa-od.js"
HOST = DASH / HOST_PAGE

VIEW_BY_PAGE = {
    "od-zones": "zones",
    "od-buildings": "buildings",
    "od-flows": "flows",
    "od-boundaries": "boundaries",
}
FRAME_PATHS = {
    "od-zones": "od.html",
    "od-buildings": "od-buildings.html",
    "od-flows": "od-flows.html",
    "od-boundaries": "od-zones-boundary.html",
}


def _spa() -> str:
    return SPA.read_text(encoding="utf-8")


def _host() -> str:
    return HOST.read_text(encoding="utf-8")


def _js_string_map(source: str, var_name: str) -> dict[str, str]:
    """Pull a flat ``{ key: 'value', … }`` object literal assigned to ``var_name``."""
    m = re.search(
        rf"var {re.escape(var_name)}\s*=\s*\{{(.*?)\}};",
        source,
        re.S,
    )
    assert m, f"missing {var_name} map in SPA"
    return dict(
        re.findall(
            r"['\"]?([A-Za-z0-9_-]+)['\"]?\s*:\s*['\"]([^'\"]+)['\"]",
            m.group(1),
        )
    )


class TestSpaMaps:
    def test_view_page_maps_are_inverses(self):
        spa = _spa()
        view_by_page = _js_string_map(spa, "VIEW_BY_PAGE")
        page_by_view = _js_string_map(spa, "PAGE_BY_VIEW")
        assert view_by_page == VIEW_BY_PAGE
        assert page_by_view == {v: k for k, v in VIEW_BY_PAGE.items()}
        assert set(view_by_page) == set(page_by_view.values())
        assert set(page_by_view) == set(view_by_page.values())

    def test_frame_paths_match_dashboard_files(self):
        spa = _spa()
        paths = _js_string_map(spa, "FRAME_PATHS")
        assert paths == FRAME_PATHS
        for rel in paths.values():
            assert (DASH / rel).is_file(), rel

    def test_page_hints_cover_main_tabs(self):
        hints = _js_string_map(_spa(), "PAGE_HINTS")
        assert set(hints) == {"od-zones", "od-buildings", "od-flows"}
        for text in hints.values():
            assert text.strip()


class TestHostWiring:
    def test_host_has_one_iframe_per_page(self):
        html = _host()
        for page, rel in FRAME_PATHS.items():
            assert f'id="frame-{page}"' in html
            assert f'data-page="{page}"' in html
        assert html.count("<iframe") == len(FRAME_PATHS)

    def test_nav_links_use_view_query(self):
        html = _host()
        for page, view in VIEW_BY_PAGE.items():
            if page == "od-boundaries":
                # Boundaries stays a separate HTML entry while the nav is disabled in host.
                assert 'data-page="od-boundaries"' in html
                continue
            assert f'data-page="{page}"' in html
            assert f"href=\"?view={view}\"" in html or f"href='?view={view}'" in html

    def test_pages_declare_dash_page(self):
        expected = {
            "od-dashboard.html": "host",
            "od.html": "od-zones",
            "od-buildings.html": "od-buildings",
            "od-flows.html": "od-flows",
            "od-zones-boundary.html": "od-boundaries",
        }
        for page, value in expected.items():
            html = (DASH / page).read_text(encoding="utf-8")
            assert f'data-dash-page="{value}"' in html

    def test_frame_cache_bust_is_shared(self):
        spa = _spa()
        m = re.search(r"FRAME_CACHE_BUST\s*=\s*'([^']+)'", spa)
        assert m and m.group(1).strip()
        host = _host()
        spa_ref = re.search(r"dashboard-spa-od\.js\?v=(\d+)", host)
        assert spa_ref, "host must cache-bust spa script"
        # Frame URLs always carry the bust token from SPA, not the host HTML alone.
        assert "params.set('v', FRAME_CACHE_BUST)" in spa
        assert "params.set('embed', '1')" in spa


class TestShowPageRules:
    def test_switching_away_from_flows_clears_destination(self):
        spa = _spa()
        # Leaving flows (or opening flows without keepFlowsDest) resets the dest.
        assert "function resetFlowsPage" in spa
        assert "stripDestFromParentUrl" in spa
        assert "keepFlowsDest" in spa
        assert "params.delete('dest_geo_id')" in spa
        # Opening flows from a zone selection keeps the destination.
        assert "function openFlowsWithDest" in spa
        assert "showPage('od-flows', false, { keepFlowsDest: true })" in spa
        assert "dash-select-dest" in spa

    def test_show_page_toggles_active_frame_and_nav(self):
        spa = _spa()
        assert "frames[key].classList.toggle('active', key === page)" in spa
        assert "function setActiveNav" in spa
        assert "params.set('view', view)" in spa

    def test_message_protocol_for_tab_handoff(self):
        spa = _spa()
        for msg in (
            "dash-ready",
            "dash-data-ready",
            "dash-hint",
            "dash-show",
            "dash-select-dest",
            "dash-flows-dest",
            "dash-attribution",
        ):
            assert msg in spa

    @pytest.mark.parametrize("page", FRAME_PAGES)
    def test_frame_pages_load_embed_helpers(self, page):
        html = (DASH / page).read_text(encoding="utf-8")
        assert "dashboard-embed.js" in html
        assert "dashboard-i18n.js" in html


class TestAttributionSync:
    def test_host_and_frames_share_attribution_keys(self):
        spa = _spa()
        assert "parentAttributionParam" in spa
        assert "attribution" in spa
        for page in ("od.html", "od-buildings.html", "od-flows.html"):
            html = (DASH / page).read_text(encoding="utf-8")
            assert 'data-attribution="rules"' in html
            assert 'data-attribution="dest"' in html
