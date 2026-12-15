"""Backend request validation and OD payload shape / stats consistency."""

from __future__ import annotations

import pytest

from dash_helpers import CATEGORIES, CMM_SECTOR_COUNT, ISLAND_SECTOR_COUNT


def _json(resp):
    data = resp.get_json(silent=True)
    assert data is not None, resp.get_data(as_text=True)[:800]
    return data


def _skip_unless_db(db_available: bool) -> None:
    if not db_available:
        pytest.skip("PostgreSQL (od_dashboard) is not reachable")


def _nonneg(data: dict, *keys: str) -> None:
    for key in keys:
        if key not in data or data[key] is None:
            continue
        assert float(data[key]) >= 0, key


@pytest.fixture(scope="module")
def sample_geo_ids(client, db_available):
    _skip_unless_db(db_available)
    resp = client.get("/api/od/zone_map?include_geojson=0&island_only=1")
    if resp.status_code == 503:
        pytest.skip("OD zone tables are not loaded")
    assert resp.status_code == 200
    zones = _json(resp).get("zones") or []
    ids = [str(z.get("geo_id")) for z in zones if z.get("geo_id")]
    if len(ids) < 2:
        pytest.skip("need at least two zones in zone_map")
    return ids[:3]


class TestRequestValidation:
    @pytest.mark.parametrize(
        ("path", "status"),
        [
            ("/api/od/zone_sidebar", 400),
            ("/api/od/zone_incoming_flow", 400),
        ],
    )
    def test_required_ids_return_400(self, client, path, status):
        resp = client.get(path)
        assert resp.status_code == status
        body = _json(resp)
        assert body.get("error") or body.get("message")

    def test_building_map_without_zone_is_empty_hint(self, client, db_available):
        _skip_unless_db(db_available)
        resp = client.get("/api/od/building_map?limit=20")
        if resp.status_code == 503:
            pytest.skip("building emissions table missing")
        assert resp.status_code == 200
        data = _json(resp)
        assert data.get("buildings") == []
        assert data.get("hint")

    def test_unknown_route_is_json_404(self, client):
        resp = client.get("/api/od/does_not_exist")
        assert resp.status_code == 404
        data = _json(resp)
        assert data.get("error") or data.get("message") or "not" in str(data).lower()


class TestZoneMapStats:
    def test_island_zone_map_shape(self, client, sample_geo_ids):
        resp = client.get("/api/od/zone_map?include_geojson=0&island_only=1")
        assert resp.status_code == 200
        data = _json(resp)
        zones = data["zones"]
        assert len(zones) >= ISLAND_SECTOR_COUNT // 2  # tract rows before ARTM rollup
        for row in zones[:20]:
            assert row.get("geo_id")
            _nonneg(
                row,
                "trips",
                "total_emissions_g",
                "total_distance_km",
                "emissions_g",
                "distance_km",
            )

    def test_island_flag_round_trip(self, client, db_available):
        _skip_unless_db(db_available)
        on = client.get("/api/od/zone_map?include_geojson=0&island_only=1")
        off = client.get("/api/od/zone_map?include_geojson=0&island_only=0")
        if on.status_code == 503 or off.status_code == 503:
            pytest.skip("OD zone tables are not loaded")
        assert on.status_code == 200 and off.status_code == 200
        n_on = len(_json(on).get("zones") or [])
        n_off = len(_json(off).get("zones") or [])
        assert n_on >= 1
        assert n_off >= n_on

    def test_zone_codes_maps_are_dicts(self, client, db_available):
        _skip_unless_db(db_available)
        data = _json(client.get("/api/od/zone_codes"))
        codes = data.get("zone_codes") or {}
        names = data.get("zone_names") or {}
        assert isinstance(codes, dict) and isinstance(names, dict)
        assert codes or names
        # Values are labels, not the words "census" / "tract".
        sample = " ".join(list(names.values())[:40] + list(codes.values())[:40]).lower()
        assert "census" not in sample
        assert "tract" not in sample


class TestSidebarAndFlowsStats:
    def test_sidebar_stats_and_categories(self, client, sample_geo_ids):
        gid = sample_geo_ids[0]
        data = _json(client.get(f"/api/od/zone_sidebar?geo_id={gid}&zone_by=rules"))
        stats = data.get("stats") or {}
        assert isinstance(stats, dict)
        _nonneg(stats, "trips", "total_emissions_g", "total_distance_km")
        cats = data.get("by_category") or []
        known = set(CATEGORIES) | {"personal", "visit", "pickup_dropoff"}
        for row in cats:
            cat = str(row.get("category") or "").replace("-", "_")
            assert cat
            assert cat in known, cat
            _nonneg(row, "trips", "total_emissions_g", "total_distance_km")
        if stats.get("trips") and cats:
            trip_sum = sum(float(r.get("trips") or 0) for r in cats)
            # Purpose mix may be a subset of the zone total; it must not exceed it.
            assert trip_sum <= float(stats["trips"]) * 1.02 + 1e-6

    def test_multi_sidebar_sums_trips(self, client, sample_geo_ids):
        a, b = sample_geo_ids[0], sample_geo_ids[1]
        one = _json(client.get(f"/api/od/zone_sidebar?geo_id={a}"))
        two = _json(client.get(f"/api/od/zone_sidebar?geo_id={b}"))
        both = _json(client.get(f"/api/od/zone_sidebar?geo_ids={a},{b}"))
        assert both.get("zone_count") == 2
        s1 = float((one.get("stats") or {}).get("trips") or 0)
        s2 = float((two.get("stats") or {}).get("trips") or 0)
        sb = float((both.get("stats") or {}).get("trips") or 0)
        assert sb == pytest.approx(s1 + s2, rel=1e-4, abs=1e-3)

    def test_incoming_flow_payload_shape(self, client, sample_geo_ids):
        dest = sample_geo_ids[0]
        data = _json(
            client.get(f"/api/od/zone_incoming_flow?dest_geo_id={dest}&zone_by=rules&limit=10")
        )
        assert str(data.get("dest_geo_id") or "") == dest or dest in (
            data.get("dest_geo_ids") or []
        )
        flows = data.get("flows") or []
        assert isinstance(flows, list)
        for row in flows:
            assert row.get("orig_geo_id")
            assert str(row["orig_geo_id"]) != dest
            _nonneg(row, "trips", "total_emissions_g", "total_distance_km")
        _nonneg(
            data,
            "dest_zone_trips",
            "dest_zone_emissions_g",
            "dest_zone_distance_km",
            "total_incoming_trips",
            "total_incoming_emissions_g",
            "total_incoming_distance_km",
        )
        intra = data.get("intra_zone")
        if intra:
            _nonneg(intra, "trips", "total_emissions_g", "total_distance_km")
            ranked = list(flows) + [intra]
            zone_trips = float(data.get("dest_zone_trips") or 0)
            if zone_trips > 0:
                got = sum(float(r.get("trips") or 0) for r in ranked)
                # Ranked page may be top-N; total incoming + intra tracks the zone when limit=all.
                assert got <= zone_trips * 1.02 + 1e-6

    def test_incoming_flow_all_origins_share_denominator(self, client, sample_geo_ids):
        dest = sample_geo_ids[0]
        data = _json(
            client.get(
                f"/api/od/zone_incoming_flow?dest_geo_id={dest}&zone_by=rules&limit=all"
            )
        )
        flows = list(data.get("flows") or [])
        intra = data.get("intra_zone")
        ranked = flows + ([intra] if intra else [])
        if not ranked:
            pytest.skip("no flows for sample zone")
        zone_trips = float(data.get("dest_zone_trips") or 0)
        if zone_trips <= 0:
            pytest.skip("zone has no trips")
        trip_sum = sum(float(r.get("trips") or 0) for r in ranked)
        assert trip_sum == pytest.approx(zone_trips, rel=1e-3, abs=0.5)
        emis_sum = sum(float(r.get("total_emissions_g") or 0) for r in ranked)
        zone_emis = float(data.get("dest_zone_emissions_g") or 0)
        assert emis_sum == pytest.approx(zone_emis, rel=1e-3, abs=1.0)


class TestArtmBoundaryApi:
    def test_sp23_official_boundary(self, client):
        resp = client.get("/api/od/sp23_official_boundary")
        assert resp.status_code == 200
        data = _json(resp)
        gj = data.get("geojson") or {}
        assert gj.get("type") == "FeatureCollection"
        feats = gj.get("features") or []
        assert len(feats) >= CMM_SECTOR_COUNT
        props = (feats[0].get("properties") or {})
        assert "sp23" in props or "nomsp" in props
        assert data.get("layer") == "sp23_official"
        # Boundary payload is ARTM sectors, not a CT dissolve label.
        assert "census" not in str(data).lower()
        assert "tract" not in str(data).lower()

    def test_montreal_boundary_feature_collection(self, client, db_available):
        _skip_unless_db(db_available)
        data = _json(client.get("/api/montreal_boundary.geojson"))
        assert data.get("type") == "FeatureCollection"
        assert data.get("features")


class TestHomeStats:
    def test_home_payload_non_negative(self, client, db_available):
        _skip_unless_db(db_available)
        resp = client.get("/api/od/home")
        if resp.status_code == 503:
            pytest.skip("OD home tables missing")
        assert resp.status_code == 200
        data = _json(resp)
        stats = data.get("stats") or data
        if isinstance(stats, dict):
            _nonneg(
                stats,
                "trips",
                "total_emissions_g",
                "total_distance_km",
                "car_trips",
                "emissions_g",
            )
