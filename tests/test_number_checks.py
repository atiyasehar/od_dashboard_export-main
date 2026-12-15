"""Sums, shares, and chart-axis labels for zone charts and incoming flows.

Database checks skip when PostgreSQL is down. The axis-label cases follow the
sidebar formatter: whole thousands drop the trailing .0 (10k, not 10.0k).
"""

from __future__ import annotations

from pathlib import Path

import pytest

from run_dashboard import (
    _od10_merge_incoming_payloads,
    _od10_scale_categories_for_zone,
    _od10_single_zone_stats,
    _od10_zone_by_category,
    _od10_zone_by_category_is_usable,
    get_conn,
)

ROOT = Path(__file__).resolve().parent.parent
HOST_JS = ROOT / "dashboard" / "assets" / "dashboard-host-od.js"

# L'Île-Bizard census tracts. Their rules totals exist, but no leg is tagged
# with emission_zone_geo_id, so the chart is built from each trip's purpose.
BIZARD = ["550", "551", "552"]
# A tract whose rules rows are tagged on emission_zone_geo_id.
MERCIER_TRACT = ["80"]


def _sum(rows, key):
    return sum(float(row.get(key) or 0) for row in rows)


def _shares(rows, key):
    total = _sum(rows, key)
    if total <= 0:
        return []
    return [float(row.get(key) or 0) / total * 100 for row in rows]


def _assert_share_total(rows, key):
    parts = _shares(rows, key)
    assert parts, key
    assert sum(parts) == pytest.approx(100.0, abs=1e-6)
    shown = [round(p, 1) for p in parts]
    # One-decimal labels can drift by about 0.05 each. The raw shares above are exact.
    assert sum(shown) == pytest.approx(100.0, abs=0.05 * len(shown) + 0.15)


def chart_axis_label(n):
    """Same rule as compactCount() in dashboard-host-od.js."""
    v = float(n)
    if v != v:  # NaN
        return "0"
    sign = "-" if v < 0 else ""
    v = abs(v)
    if v >= 1e6:
        scaled, suffix = v / 1e6, "M"
    elif v >= 1e3:
        scaled, suffix = v / 1e3, "k"
    else:
        return sign + str(int(round(v)))
    text = f"{scaled:.1f}"
    if text.endswith(".0"):
        text = text[:-2]
    return sign + text + suffix


class TestChartAxisLabels:
    @pytest.mark.parametrize(
        ("value", "label"),
        [
            (0, "0"),
            (999, "999"),
            (10000, "10k"),
            (20000, "20k"),
            (30000, "30k"),
            (19500, "19.5k"),
            (500000, "500k"),
            (1000000, "1M"),
            (1500000, "1.5M"),
            (2000000, "2M"),
        ],
    )
    def test_no_point_zero(self, value, label):
        assert chart_axis_label(value) == label
        assert ".0" not in chart_axis_label(value)

    def test_js_formatter_drops_point_zero(self):
        src = HOST_JS.read_text(encoding="utf-8")
        assert "if (text.slice(-2) === '.0') text = text.slice(0, -2);" in src
        start = src.index("function formatEmissionsChart")
        end = src.index("function emissionsDatasetLabel")
        body = src[start:end]
        assert "return compactCount(kg);" in body
        assert "kg CO" not in body
        assert "' kg'" not in body


class TestCategoryScale:
    def test_sums_match_zone_and_shares_are_100(self):
        categories = [
            {"category": "work", "trips": 30, "total_emissions_g": 300, "total_distance_km": 9},
            {"category": "shopping", "trips": 10, "total_emissions_g": 100, "total_distance_km": 1},
        ]
        stats = {"trips": 80, "total_emissions_g": 800, "total_distance_km": 40}
        scaled = _od10_scale_categories_for_zone(categories, stats)
        assert _sum(scaled, "trips") == pytest.approx(80)
        assert _sum(scaled, "trips_weighted") == pytest.approx(80)
        assert _sum(scaled, "total_emissions_g") == pytest.approx(800)
        assert _sum(scaled, "total_emissions_g_weighted") == pytest.approx(800)
        assert _sum(scaled, "total_distance_km") == pytest.approx(40)
        assert _sum(scaled, "total_distance_km_weighted") == pytest.approx(40)
        for key in ("trips", "total_emissions_g", "total_distance_km"):
            _assert_share_total(scaled, key)
        work = next(row for row in scaled if row["category"] == "work")
        shopping = next(row for row in scaled if row["category"] == "shopping")
        assert work["trips"] / shopping["trips"] == pytest.approx(3)
        assert work["total_emissions_g"] / shopping["total_emissions_g"] == pytest.approx(3)
        assert _shares(scaled, "total_emissions_g")[0] == pytest.approx(75)

    def test_empty_or_zero_emissions(self):
        row = [{"category": "work", "trips": 1, "total_emissions_g": 10, "total_distance_km": 1}]
        assert _od10_scale_categories_for_zone([], {"trips": 1, "total_emissions_g": 1}) == []
        assert _od10_scale_categories_for_zone(row, None) == []
        assert _od10_scale_categories_for_zone(row, {"trips": 1, "total_emissions_g": 0}) == []

    def test_single_other_bucket_is_not_a_breakdown(self):
        assert _od10_zone_by_category_is_usable([]) is False
        assert _od10_zone_by_category_is_usable([{"category": "other"}]) is False
        assert _od10_zone_by_category_is_usable(
            [{"category": "work"}, {"category": "other"}]
        ) is True


class TestFlowPercentages:
    def test_origin_shares_including_intra_sum_to_100(self):
        payloads = [
            {
                "dest_geo_id": "A",
                "dest_lat": 45.5,
                "dest_lon": -73.6,
                "dest_zone_trips": 10,
                "dest_zone_emissions_g": 1000,
                "dest_zone_distance_km": 5,
                "flows": [
                    {"orig_geo_id": "B", "trips": 3, "total_emissions_g": 300, "total_distance_km": 1},
                    {"orig_geo_id": "X", "trips": 4, "total_emissions_g": 400, "total_distance_km": 2},
                ],
            },
            {
                "dest_geo_id": "B",
                "dest_lat": 45.6,
                "dest_lon": -73.7,
                "dest_zone_trips": 8,
                "dest_zone_emissions_g": 800,
                "dest_zone_distance_km": 4,
                "flows": [
                    {"orig_geo_id": "A", "trips": 2, "total_emissions_g": 200, "total_distance_km": 1},
                    {"orig_geo_id": "X", "trips": 1, "total_emissions_g": 100, "total_distance_km": 0.5},
                ],
            },
        ]
        out = _od10_merge_incoming_payloads(["A", "B"], payloads)
        intra = out["intra_zone"]
        ranked = list(out["flows"]) + [intra]
        assert intra["trips"] == 13
        assert _sum(ranked, "trips") == pytest.approx(out["dest_zone_trips"])
        assert _sum(ranked, "total_emissions_g") == pytest.approx(out["dest_zone_emissions_g"])
        assert _sum(ranked, "total_distance_km") == pytest.approx(out["dest_zone_distance_km"])
        for key in ("trips", "total_emissions_g", "total_distance_km"):
            _assert_share_total(ranked, key)
        assert "A" not in {row["orig_geo_id"] for row in out["flows"]}
        assert "B" not in {row["orig_geo_id"] for row in out["flows"]}


def _skip_unless_db(db_available: bool) -> None:
    if not db_available:
        pytest.skip("PostgreSQL (od_dashboard) is not reachable")


class TestLiveZoneNumbers:
    def test_bizard_purpose_bars_match_zone_total(self, db_available):
        _skip_unless_db(db_available)
        conn = get_conn()
        try:
            cur = conn.cursor()
            stats = _od10_single_zone_stats(cur, BIZARD, zone_by="rules")
            cats = _od10_zone_by_category(cur, BIZARD, zone_by="rules", zone_stats=stats)
        finally:
            conn.close()
        assert stats and float(stats["trips"]) > 0
        assert len(cats) >= 2
        assert _sum(cats, "trips") == pytest.approx(float(stats["trips"]), rel=1e-6)
        assert _sum(cats, "total_emissions_g") == pytest.approx(float(stats["total_emissions_g"]), rel=1e-6)
        assert _sum(cats, "total_distance_km") == pytest.approx(float(stats["total_distance_km"]), rel=1e-4)
        for key in ("trips", "total_emissions_g", "total_distance_km"):
            _assert_share_total(cats, key)
        trips = float(stats["trips"])
        kg = float(stats["total_emissions_g"]) / 1000.0
        avg = round((kg / trips) * 10) / 10
        assert avg == pytest.approx(1.9, abs=0.05)
        assert chart_axis_label(kg) == "19.5k"
        assert chart_axis_label(0) == "0"

    def test_emission_zone_mix_is_not_copied_onto_bizard(self, db_available):
        _skip_unless_db(db_available)
        conn = get_conn()
        try:
            cur = conn.cursor()
            b_stats = _od10_single_zone_stats(cur, BIZARD, zone_by="rules")
            b_cats = _od10_zone_by_category(cur, BIZARD, zone_by="rules", zone_stats=b_stats)
            m_stats = _od10_single_zone_stats(cur, MERCIER_TRACT, zone_by="rules")
            m_cats = _od10_zone_by_category(cur, MERCIER_TRACT, zone_by="rules", zone_stats=m_stats)
        finally:
            conn.close()
        assert len(m_cats) >= 2

        def work_share(rows):
            shares = {row["category"]: pct for row, pct in zip(rows, _shares(rows, "total_emissions_g"))}
            return shares.get("work", 0)

        assert work_share(b_cats) != pytest.approx(work_share(m_cats), abs=0.5)
        for key in ("trips", "total_emissions_g"):
            _assert_share_total(m_cats, key)
        # A real emission-zone mix can cover only part of the zone total.
        # It must not exceed that total.
        assert _sum(m_cats, "trips") <= float(m_stats["trips"]) * 1.02
        assert _sum(m_cats, "total_emissions_g") <= float(m_stats["total_emissions_g"]) * 1.02

    def test_sidebar_api_matches_zone_math(self, client, db_available):
        _skip_unless_db(db_available)
        resp = client.get("/api/od/zone_sidebar?geo_id=550&geo_ids=550,551,552&zone_by=rules")
        assert resp.status_code == 200
        data = resp.get_json()
        stats = data["stats"]
        cats = data["by_category"]
        assert len(cats) >= 2
        assert _sum(cats, "trips") == pytest.approx(float(stats["trips"]), rel=1e-6)
        assert _sum(cats, "total_emissions_g") == pytest.approx(float(stats["total_emissions_g"]), rel=1e-6)
        _assert_share_total(cats, "trips")
        _assert_share_total(cats, "total_emissions_g")

    def test_incoming_flow_percentages_sum_to_100(self, client, db_available):
        _skip_unless_db(db_available)
        resp = client.get("/api/od/zone_incoming_flow?dest_geo_id=80&zone_by=rules&limit=all")
        assert resp.status_code == 200
        data = resp.get_json()
        flows = list(data.get("flows") or [])
        intra = data.get("intra_zone")
        ranked = flows + ([intra] if intra else [])
        assert ranked
        for key in ("trips", "total_emissions_g", "total_distance_km"):
            _assert_share_total(ranked, key)
