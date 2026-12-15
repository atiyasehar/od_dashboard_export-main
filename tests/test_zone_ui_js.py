"""Frontend multi-select helpers (Node). Skips if node is not on PATH."""

from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
JS = ROOT / "dashboard" / "assets" / "dashboard-zone-ui.js"

RUNNER = r"""
const fs = require('fs');
const vm = require('vm');
const code = fs.readFileSync(process.argv[1], 'utf8');
const ctx = { console };
ctx.window = ctx;
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(code, ctx);
const U = ctx.DashZoneUi;
if (!U) { throw new Error('DashZoneUi missing'); }
const out = {
  parse: U.parseGeoIdList('1, 2;2  3'),
  format: U.formatGeoIdList(['10', '20']),
  toggleAdd: U.toggleGeoId(['1'], '2'),
  toggleRemove: U.toggleGeoId(['1', '2'], '1'),
  multi: U.clickIsMultiToggle({ ctrlKey: true }),
  singleClick: U.clickIsMultiToggle({}),
  label: U.selectionLabel(['a', 'b']),
  zoneFromName: U.zoneLabel('71', { zone_name: 'Montréal : Mercier (Sud)', zone_label: 'Mercier - 71' }),
  zoneFromPreset: U.zoneLabel('71', { zone_label: 'Montréal : Mercier (Sud) – 71' }),
  zoneSaintLaurent: U.zoneLabel('1', { zone_name: 'Montréal : Saint-Laurent (Bois-Franc, parc Industriel)' }),
  zoneList: U.zoneLabel('2', { zone_name: 'Pointe-Calumet; Saint-Joseph-du-Lac; Oka, Sainte-Marthe-sur-le-lac; Saint-Placide' }),
  searchBare: (function () {
    U.setZoneCodeMap({ '71': '4620001.00', '1': '7100.00' });
    U.setZoneNameMap({ '71': 'Montréal : Mercier (Sud)' });
    return {
      bare: U.resolveGeoIdQuery('71'),
      named: U.resolveGeoIdQuery('Mercier - 71'),
      code: U.resolveGeoIdQuery('4620001.00'),
      sector: U.resolveGeoIdQuery('4089'),
    };
  })(),
  agg: U.aggregateZoneStats([
    { trips: 10, total_emissions_g: 100, total_distance_km: 2 },
    { trips: 5, total_emissions_g: 50, total_distance_km: 1 },
  ]),
  cats: U.mergeCategoryRows([
    [{ category: 'work', trips: 1, total_emissions_g: 10 }],
    [{ category: 'work', trips: 2, total_emissions_g: 20 }, { category: 'shop', trips: 1, total_emissions_g: 5 }],
  ]),
};
const flows = U.mergeIncomingPayloads(['A', 'B'], [
  {
    dest_geo_id: 'A', dest_zone_trips: 10, dest_zone_emissions_g: 100,
    flows: [
      { orig_geo_id: 'B', trips: 1, total_emissions_g: 10 },
      { orig_geo_id: 'X', trips: 2, total_emissions_g: 20 },
    ],
  },
  {
    dest_geo_id: 'B', dest_zone_trips: 8, dest_zone_emissions_g: 80,
    flows: [{ orig_geo_id: 'X', trips: 3, total_emissions_g: 30 }],
  },
]);
out.flowOrigs = (flows.flows || []).map((f) => f.orig_geo_id);
out.flowXTrips = (flows.flows || []).find((f) => f.orig_geo_id === 'X').trips;
out.flowIntraTrips = flows.intra_zone ? flows.intra_zone.trips : 0;
const PRESETS = [
  { id: 'all', label: 'All', minKg: 0, maxKg: null },
  { id: 'low', label: '0 – 25 t', minKg: 0, maxKg: 25000 },
  { id: 'mid', label: '25 – 100 t', minKg: 25000, maxKg: 100000 },
  { id: 'high', label: '100 – 500 t', minKg: 100000, maxKg: 500000 },
  { id: 'vh', label: '≥ 500 t', minKg: 500000, maxKg: null },
];
function binIds(zones) {
  return U.visibleRangePresets(PRESETS, zones).map((p) => p.id);
}
out.binsUnknown = binIds(null);
out.binsLowMid = binIds([
  { total_emissions_g: 10e6 },
  { total_emissions_g: 40e6 },
]);
out.binsHigh = binIds([{ total_emissions_g: 200e6 }]);
out.binsEmpty = binIds([]);
out.binsExact25 = binIds([{ total_emissions_g: 25e6 }]);
const sampleMap = {
  zones: [
    { geo_id: 'a', total_emissions_g: 10e6 },
    { geo_id: 'b', total_emissions_g: 200e6 },
  ],
  geojson: {
    type: 'FeatureCollection',
    features: [
      { type: 'Feature', properties: { geo_id: 'a', total_emissions_g: 10e6 }, geometry: null },
      { type: 'Feature', properties: { geo_id: 'b', total_emissions_g: 200e6 }, geometry: null },
    ],
  },
};
const same = U.filterZoneMapPayload(sampleMap, 0, null);
const low = U.filterZoneMapPayload(sampleMap, 0, 25000);
out.rangeFullSame = same === sampleMap;
out.rangeLowIds = (low.zones || []).map((z) => z.geo_id);
out.rangeLowFeatures = (low.geojson.features || []).map((f) => f.properties.geo_id);
process.stdout.write(JSON.stringify(out));
"""


@pytest.fixture(scope="module")
def zone_ui():
    if not shutil.which("node"):
        pytest.skip("node is not installed")
    proc = subprocess.run(
        ["node", "-e", RUNNER, str(JS)],
        capture_output=True,
        text=True,
        check=False,
        cwd=str(ROOT),
    )
    if proc.returncode != 0:
        pytest.fail(proc.stderr or proc.stdout or "node failed")
    return json.loads(proc.stdout)


def test_parse_and_toggle(zone_ui):
    assert zone_ui["parse"] == ["1", "2", "3"]
    assert zone_ui["format"] == "10,20"
    assert zone_ui["toggleAdd"] == ["1", "2"]
    assert zone_ui["toggleRemove"] == ["2"]


def test_click_and_label(zone_ui):
    assert zone_ui["multi"] is True
    assert zone_ui["singleClick"] is False
    assert zone_ui["label"] == "2 zones"
    assert zone_ui["zoneFromName"] == "Mercier (Sud)"
    assert zone_ui["zoneFromPreset"] == "Mercier (Sud)"
    assert zone_ui["zoneSaintLaurent"] == "Saint-Laurent (Bois-Franc)"
    assert zone_ui["zoneList"] == "Pointe-Calumet"
    assert zone_ui["searchBare"]["bare"] == "71"
    assert zone_ui["searchBare"]["named"] == "71"
    assert zone_ui["searchBare"]["code"] == "71"
    assert zone_ui["searchBare"]["sector"] == "4089"


def test_aggregate_and_categories(zone_ui):
    assert zone_ui["agg"]["trips"] == 15
    assert zone_ui["agg"]["total_emissions_g"] == 150
    assert zone_ui["agg"]["zone_count"] == 2
    cats = {c["category"]: c for c in zone_ui["cats"]}
    assert cats["work"]["trips"] == 3
    assert cats["shop"]["total_emissions_g"] == 5


def test_merge_incoming_drops_intra(zone_ui):
    assert zone_ui["flowOrigs"] == ["X"]
    assert zone_ui["flowXTrips"] == 5
    assert zone_ui["flowIntraTrips"] == 13


def test_unused_emission_range_labels_hidden(zone_ui):
    assert zone_ui["binsUnknown"] == ["all", "low", "mid", "high", "vh"]
    assert zone_ui["binsLowMid"] == ["all", "low", "mid"]
    assert zone_ui["binsHigh"] == ["all", "high"]
    assert zone_ui["binsEmpty"] == ["all"]
    assert zone_ui["binsExact25"] == ["all", "low", "mid"]
    assert zone_ui["rangeFullSame"] is True
    assert zone_ui["rangeLowIds"] == ["a"]
    assert zone_ui["rangeLowFeatures"] == ["a"]
