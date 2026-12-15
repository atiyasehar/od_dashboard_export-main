/** Official ARTM sector outlines (SP_EPM23) drawn over zone, flow, and building maps. */
(function (global) {
  var STORAGE_ON = 'dash.artm.on';
  var state = {
    on: true,
    fc: null,
    promise: null,
    status: '',
  };
  var maps = [];

  function loadState() {
    try {
      var raw = global.localStorage.getItem(STORAGE_ON);
      state.on = raw == null ? true : raw === '1';
    } catch (_) {
      state.on = true;
    }
  }

  function saveOn() {
    try {
      global.localStorage.setItem(STORAGE_ON, state.on ? '1' : '0');
    } catch (_) { /* private mode */ }
  }

  function assetUrl() {
    var path = '/assets/sp23_official.geojson';
    if (global.DashConfig && typeof global.DashConfig.dashUrl === 'function') {
      return global.DashConfig.dashUrl(path);
    }
    return path;
  }

  function apiUrl(path) {
    if (global.DashConfig && typeof global.DashConfig.apiUrl === 'function') {
      return global.DashConfig.apiUrl(path);
    }
    return path;
  }

  function asFc(obj) {
    if (!obj) return null;
    if (obj.type === 'FeatureCollection' && obj.features && obj.features.length) return obj;
    var gj = obj.geojson;
    if (gj && gj.type === 'FeatureCollection' && gj.features && gj.features.length) return gj;
    return null;
  }

  function loadFc() {
    if (state.fc) return Promise.resolve(state.fc);
    if (state.promise) return state.promise;
    state.status = '';
    state.promise = fetch(assetUrl() + '?v=3')
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (obj) {
        var fc = asFc(obj);
        if (!fc) throw new Error('empty ARTM file');
        return fc;
      })
      .catch(function () {
        return fetch(apiUrl('/api/od/sp23_official_boundary'))
          .then(function (r) {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.json();
          })
          .then(function (obj) {
            var fc = asFc(obj);
            if (!fc) throw new Error('empty ARTM file');
            return fc;
          });
      })
      .then(function (fc) {
        state.fc = fc;
        state.status = '';
        return fc;
      })
      .catch(function () {
        state.promise = null;
        state.status = 'ARTM outlines unavailable';
        return null;
      });
    return state.promise;
  }

  function ensureStyles() {
    if (typeof document === 'undefined' || document.getElementById('dash-artm-styles')) return;
    var el = document.createElement('style');
    el.id = 'dash-artm-styles';
    el.textContent = [
      '.dash-artm-ctrl {',
      '  background: rgba(15, 23, 42, 0.92);',
      '  color: #e2e8f0;',
      '  border: 1px solid rgba(148, 163, 184, 0.35);',
      '  border-radius: 8px;',
      '  padding: 0.45rem 0.6rem;',
      '  font: 600 12px/1.3 "DM Sans", system-ui, sans-serif;',
      '  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);',
      '}',
      '.dash-artm-ctrl label { display: flex; align-items: center; gap: 0.4rem; cursor: pointer; user-select: none; }',
      '.dash-artm-ctrl input { accent-color: #f8fafc; margin: 0; }',
      '.dash-artm-status { margin-top: 0.3rem; font-size: 10px; font-weight: 500; color: #fda4af; max-width: 180px; }',
      '.dash-artm-note { margin-top: 0.35rem; max-width: 190px; font-size: 10px; font-weight: 500; line-height: 1.35; color: #cbd5e1; }',
      '.dash-artm-off-island { cursor: not-allowed; }',
      '.leaflet-tooltip.dash-artm-off-tip {',
      '  background: rgba(15, 23, 42, 0.94); color: #e2e8f0;',
      '  border: 1px solid rgba(148, 163, 184, 0.45); border-radius: 8px;',
      '  font: 600 11px/1.35 "DM Sans", system-ui, sans-serif;',
      '}',
      '.leaflet-bottom.leaflet-left .dash-artm-ctrl { margin-bottom: 8px; }',
    ].join('\n');
    document.head.appendChild(el);
  }

  function ensurePane(map) {
    if (map.getPane('artmPane')) return;
    map.createPane('artmPane');
    var pane = map.getPane('artmPane');
    pane.style.zIndex = 610;
    pane.style.pointerEvents = 'none';
  }

  function lineOptions(weight, color, opacity) {
    return {
      pane: 'artmPane',
      interactive: false,
      filter: function (feature) {
        var t = feature.geometry && feature.geometry.type;
        return t === 'Polygon' || t === 'MultiPolygon';
      },
      style: {
        color: color,
        weight: weight,
        opacity: opacity,
        fill: false,
        fillOpacity: 0,
        lineJoin: 'round',
        lineCap: 'round',
        className: 'dash-artm-boundary',
      },
    };
  }

  function clearRec(rec) {
    if (rec.off && rec.map) rec.map.removeLayer(rec.off);
    if (rec.halo && rec.map) rec.map.removeLayer(rec.halo);
    if (rec.layer && rec.map) rec.map.removeLayer(rec.layer);
    rec.off = null;
    rec.halo = null;
    rec.layer = null;
  }

  function escapeTip(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  /** Montreal Island ARTM regions. 5–8 are south shore, Laval, and the north shore. */
  function isIslandSector(feature) {
    var p = (feature && feature.properties) || {};
    var ra = String(p.ra23 == null ? '' : p.ra23);
    return p.cmm === 1 && (ra === '1' || ra === '2' || ra === '3' || ra === '4');
  }

  function offIslandFc() {
    if (state.offFc) return state.offFc;
    if (!state.fc) return null;
    state.offFc = {
      type: 'FeatureCollection',
      features: (state.fc.features || []).filter(function (f) { return !isIslandSector(f); }),
    };
    return state.offFc;
  }

  function ensureOffPane(map) {
    if (map.getPane('artmOffPane')) return;
    map.createPane('artmOffPane');
    var pane = map.getPane('artmOffPane');
    pane.style.zIndex = 400;
    pane.style.pointerEvents = 'auto';
  }

  function redraw(rec) {
    if (!rec || !rec.map) return;
    clearRec(rec);
    if (!state.on || !state.fc) return;
    ensurePane(rec.map);
    ensureOffPane(rec.map);
    var off = offIslandFc();
    if (off && off.features.length) {
      rec.off = global.L.geoJSON(off, {
        pane: 'artmOffPane',
        interactive: true,
        style: {
          color: '#64748b',
          weight: 1,
          opacity: 0.45,
          fill: true,
          fillColor: '#64748b',
          fillOpacity: 0.22,
          className: 'dash-artm-off-island',
        },
        onEachFeature: function (feature, layer) {
          var name = feature.properties && feature.properties.nomsp;
          layer.bindTooltip(
            function () {
              var i18n = global.DashI18n && DashI18n.t;
              return (name ? '<strong>' + escapeTip(name) + '</strong><br>' : '') +
                (i18n ? DashI18n.t('offIslandTitle') : 'Outside Montreal Island') + '<br>' +
                '<span style="color:#94a3b8">' +
                (i18n ? DashI18n.t('offIslandNote') : 'Only island zones can be selected') + '</span>';
            },
            { sticky: true, className: 'dash-artm-off-tip', opacity: 1, direction: 'top' }
          );
        },
      }).addTo(rec.map);
    }
    rec.halo = global.L.geoJSON(state.fc, lineOptions(5, '#f8fafc', 0.92)).addTo(rec.map);
    rec.layer = global.L.geoJSON(state.fc, lineOptions(2.25, '#0f172a', 0.95)).addTo(rec.map);
  }

  function syncControls() {
    maps.forEach(function (rec) {
      if (!rec.controlEl) return;
      var box = rec.controlEl.querySelector('[data-artm-on]');
      if (box) box.checked = !!state.on;
      var status = rec.controlEl.querySelector('.dash-artm-status');
      if (!status) return;
      status.hidden = !state.status;
      status.textContent = state.status || '';
    });
  }

  function applyEnabled(on) {
    state.on = !!on;
    saveOn();
    syncControls();
    if (!state.on) {
      maps.forEach(redraw);
      return;
    }
    loadFc().then(function () {
      maps.forEach(redraw);
      syncControls();
    });
  }

  function bindControl(container) {
    var box = container.querySelector('[data-artm-on]');
    if (!box) return;
    box.checked = !!state.on;
    box.addEventListener('change', function () {
      applyEnabled(box.checked);
    });
  }

  function attach(map) {
    if (!map || !global.L) return null;
    loadState();
    ensureStyles();
    ensurePane(map);
    var rec = { map: map, layer: null, halo: null, controlEl: null };
    maps.push(rec);

    var Control = global.L.Control.extend({
      options: { position: 'bottomleft' },
      onAdd: function () {
        var wrap = global.L.DomUtil.create('div', 'dash-artm-wrap');
        var label = (global.DashI18n && DashI18n.t) ? DashI18n.t('artmBoundaries') : 'ARTM boundaries';
        var note = (global.DashI18n && DashI18n.t) ? DashI18n.t('islandOnly') : 'Only Montreal Island zones can be selected';
        wrap.innerHTML =
          '<div class="dash-artm-ctrl">' +
            '<label>' +
              '<input type="checkbox" data-artm-on> ' +
              '<span data-i18n="artmBoundaries">' + label + '</span>' +
            '</label>' +
            '<div class="dash-artm-note" data-i18n="islandOnly">' + note + '</div>' +
            '<div class="dash-artm-status" hidden></div>' +
          '</div>';
        global.L.DomEvent.disableClickPropagation(wrap);
        global.L.DomEvent.disableScrollPropagation(wrap);
        rec.controlEl = wrap;
        bindControl(wrap);
        return wrap;
      },
    });
    rec.control = new Control();
    rec.control.addTo(map);
    syncControls();
    if (state.on) applyEnabled(true);
    return rec;
  }

  var SUM_KEYS = [
    'trips', 'trips_legs', 'trips_weighted',
    'total_emissions_g', 'total_emissions_g_legs', 'total_emissions_g_weighted',
    'distance_km', 'distance_km_weighted',
    'total_distance_km', 'total_distance_km_weighted', 'total_distance_km_legs',
  ];
  var bySector = {};
  var tractToSector = {};

  function parseIds(raw) {
    if (global.DashZoneUi && typeof global.DashZoneUi.parseGeoIdList === 'function') {
      return global.DashZoneUi.parseGeoIdList(raw);
    }
    if (Array.isArray(raw)) {
      return raw.map(function (id) { return String(id == null ? '' : id).trim(); }).filter(Boolean);
    }
    return String(raw == null ? '' : raw).split(/[,;\s]+/).map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function normName(value) {
    return String(value == null ? '' : value)
      .replace(/œ/gi, 'oe')
      .replace(/\?/g, 'oe')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '');
  }

  function displayLabel(nomsp) {
    var text = String(nomsp || '').trim();
    var colon = text.indexOf(':');
    if (colon >= 0) text = text.slice(colon + 1).trim();
    return text;
  }

  function sectorIndex() {
    var byName = {};
    (state.fc && state.fc.features || []).forEach(function (feature) {
      var props = feature && feature.properties || {};
      var key = normName(props.nomsp);
      if (!key || byName[key]) return;
      byName[key] = feature;
    });
    return byName;
  }

  function rememberSector(sp23, nomsp, memberIds) {
    var key = String(sp23);
    var rec = bySector[key] || { member_geo_ids: [], nomsp: nomsp || '' };
    memberIds.forEach(function (id) {
      if (rec.member_geo_ids.indexOf(id) < 0) rec.member_geo_ids.push(id);
      tractToSector[id] = key;
    });
    if (nomsp) rec.nomsp = nomsp;
    bySector[key] = rec;
  }

  function sumRows(rows) {
    var out = {};
    SUM_KEYS.forEach(function (key) { out[key] = 0; });
    var lat = 0;
    var lon = 0;
    var points = 0;
    rows.forEach(function (row) {
      SUM_KEYS.forEach(function (key) {
        var n = Number(row[key]);
        if (Number.isFinite(n)) out[key] += n;
      });
      if (Number.isFinite(Number(row.lat)) && Number.isFinite(Number(row.lon))) {
        lat += Number(row.lat);
        lon += Number(row.lon);
        points += 1;
      }
    });
    if (points) {
      out.lat = lat / points;
      out.lon = lon / points;
    }
    var trips = Number(out.trips) || 0;
    var emis = Number(out.total_emissions_g) || 0;
    out.total_emissions_tonnes = emis / 1e6;
    out.avg_emissions_g_per_trip = trips > 0 ? emis / trips : 0;
    return out;
  }

  function restoreSectorIndex(payload) {
    (payload && payload.zones || []).forEach(function (zone) {
      if (!zone || !zone.artm || !zone.member_geo_ids) return;
      rememberSector(zone.geo_id, zone.zone_name, zone.member_geo_ids.map(String));
    });
  }

  function sectorOnlyPayload(payload) {
    var zones = (payload.zones || []).filter(function (z) { return z && (z.artm || z.sp23); });
    var features = ((payload.geojson && payload.geojson.features) || []).filter(function (f) {
      var p = f && f.properties;
      return p && (p.artm || p.sp23);
    });
    return Object.assign({}, payload, {
      zones: zones,
      geojson: { type: 'FeatureCollection', features: features },
    });
  }

  function isSectorFeature(feature) {
    var p = feature && feature.properties;
    var t = feature && feature.geometry && feature.geometry.type;
    if (t !== 'Polygon' && t !== 'MultiPolygon') return false;
    return !!(p && (p.artm || p.sp23));
  }

  function featureAnchor(feature) {
    var geom = feature && feature.geometry;
    if (!geom) return null;
    var best = null;
    var bestN = 0;
    function consider(ring) {
      if (!ring || ring.length < 3) return;
      var lat = 0;
      var lon = 0;
      var n = 0;
      var limit = ring.length;
      var first = ring[0];
      var last = ring[limit - 1];
      if (limit > 1 && first && last && first[0] === last[0] && first[1] === last[1]) limit -= 1;
      for (var i = 0; i < limit; i++) {
        var pt = ring[i];
        if (!pt || pt.length < 2) continue;
        lon += Number(pt[0]);
        lat += Number(pt[1]);
        n += 1;
      }
      if (n > bestN) {
        bestN = n;
        best = { lat: lat / n, lon: lon / n };
      }
    }
    if (geom.type === 'Polygon') consider(geom.coordinates && geom.coordinates[0]);
    else if (geom.type === 'MultiPolygon') {
      (geom.coordinates || []).forEach(function (poly) { consider(poly && poly[0]); });
    }
    return best;
  }

  function rollupPayload(payload) {
    if (!payload) return payload;
    if (payload.artm_rollup) {
      restoreSectorIndex(payload);
      return sectorOnlyPayload(payload);
    }
    if (!state.fc) return sectorOnlyPayload(payload);
    var zones = payload.zones || [];
    if (!zones.length) return payload;
    var byName = sectorIndex();
    var groups = {};
    zones.forEach(function (row) {
      if (!row) return;
      var key = normName(row.zone_name || row.name || row.nomsp);
      var feature = key && byName[key];
      if (!feature) return;
      var sp23 = String(feature.properties.sp23);
      if (!groups[sp23]) groups[sp23] = { feature: feature, rows: [] };
      groups[sp23].rows.push(row);
    });
    var sectorIds = Object.keys(groups);
    if (!sectorIds.length) return sectorOnlyPayload(payload);
    var artmZones = [];
    var features = [];
    sectorIds.forEach(function (sp23) {
      var group = groups[sp23];
      var nomsp = String(group.feature.properties.nomsp || '');
      var members = group.rows.map(function (row) { return String(row.geo_id); }).filter(Boolean);
      rememberSector(sp23, nomsp, members);
      var summed = sumRows(group.rows);
      var label = displayLabel(nomsp);
      var zone = Object.assign({}, summed, {
        geo_id: sp23,
        sp23: sp23,
        member_geo_ids: members,
        zone_name: nomsp,
        zone_label: label,
        artm: true,
      });
      artmZones.push(zone);
      features.push({
        type: 'Feature',
        geometry: group.feature.geometry,
        properties: Object.assign({}, zone),
      });
    });
    return {
      zones: artmZones,
      geojson: { type: 'FeatureCollection', features: features },
      zoneDistById: payload.zoneDistById || {},
      artm_rollup: true,
      building_emission_scale: payload.building_emission_scale,
      zone_by: payload.zone_by,
      source: payload.source,
      table: payload.table,
      metrics_mode: payload.metrics_mode,
      metrics_note: payload.metrics_note,
    };
  }

  function expandToTracts(ids) {
    var out = [];
    var seen = {};
    parseIds(ids).forEach(function (id) {
      var members = bySector[id] && bySector[id].member_geo_ids;
      var parts = members && members.length ? members : [id];
      parts.forEach(function (part) {
        if (!part || seen[part]) return;
        seen[part] = true;
        out.push(part);
      });
    });
    return out;
  }

  function canonicalizeSelection(ids) {
    var direct = [];
    var seen = {};
    var grouped = {};
    parseIds(ids).forEach(function (id) {
      if (bySector[id]) {
        if (!seen[id]) { seen[id] = true; direct.push(id); }
        return;
      }
      var sector = tractToSector[id];
      if (!sector) {
        if (!seen[id]) { seen[id] = true; direct.push(id); }
        return;
      }
      if (!grouped[sector]) grouped[sector] = {};
      grouped[sector][id] = true;
    });
    Object.keys(grouped).forEach(function (sector) {
      var members = (bySector[sector] && bySector[sector].member_geo_ids) || [];
      var complete = members.length && members.every(function (id) { return grouped[sector][id]; });
      if (complete) {
        if (!seen[sector]) { seen[sector] = true; direct.push(sector); }
        return;
      }
      Object.keys(grouped[sector]).forEach(function (id) {
        if (!seen[id]) { seen[id] = true; direct.push(id); }
      });
    });
    return direct;
  }

  function sectorFeature(sp23) {
    var want = String(sp23);
    var features = (state.fc && state.fc.features) || [];
    for (var i = 0; i < features.length; i++) {
      var props = features[i] && features[i].properties;
      if (props && String(props.sp23) === want) return features[i];
    }
    return null;
  }

  function sectorForFlow(flow) {
    var oid = String(flow && flow.orig_geo_id != null ? flow.orig_geo_id : '').trim();
    if (oid && tractToSector[oid]) return tractToSector[oid];
    var name = (flow && (flow.zone_name || flow.orig_zone_name)) || '';
    var feature = name && sectorIndex()[normName(name)];
    if (feature) return String(feature.properties.sp23);
    if (oid && bySector[oid]) return oid;
    return oid;
  }

  function rollupOriginFlows(flows) {
    if (!state.fc) return flows || [];
    var groups = {};
    var order = [];
    (flows || []).forEach(function (flow) {
      if (!flow) return;
      var oid = String(flow.orig_geo_id != null ? flow.orig_geo_id : '').trim();
      if (!oid) return;
      var sector = sectorForFlow(flow);
      if (!sector) return;
      var rec = groups[sector];
      if (!rec) {
        var known = bySector[sector];
        var nomsp = (known && known.nomsp) || '';
        if (!nomsp) {
          var feature = sectorFeature(sector);
          nomsp = String((feature && feature.properties && feature.properties.nomsp) || '');
        }
        rec = {
          orig_geo_id: sector,
          trips: 0,
          total_emissions_g: 0,
          total_distance_km: 0,
          orig_lat: null,
          orig_lon: null,
          dest_lat: flow.dest_lat,
          dest_lon: flow.dest_lon,
          zone_name: nomsp || flow.zone_name || flow.orig_zone_name || '',
          zone_label: nomsp ? displayLabel(nomsp) : (flow.zone_label || flow.orig_zone_label || ''),
          _lat: 0,
          _lon: 0,
          _n: 0,
        };
        groups[sector] = rec;
        order.push(sector);
      }
      rec.trips += Number(flow.trips) || 0;
      rec.total_emissions_g += Number(flow.total_emissions_g) || 0;
      rec.total_distance_km += Number(flow.total_distance_km) || 0;
      var lat = Number(flow.orig_lat);
      var lon = Number(flow.orig_lon);
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        rec._lat += lat;
        rec._lon += lon;
        rec._n += 1;
      }
      if (rec.dest_lat == null && flow.dest_lat != null) rec.dest_lat = flow.dest_lat;
      if (rec.dest_lon == null && flow.dest_lon != null) rec.dest_lon = flow.dest_lon;
    });
    return order.map(function (sector) {
      var rec = groups[sector];
      var anchor = featureAnchor(sectorFeature(sector));
      if (anchor) {
        rec.orig_lat = anchor.lat;
        rec.orig_lon = anchor.lon;
      } else if (rec._n) {
        rec.orig_lat = rec._lat / rec._n;
        rec.orig_lon = rec._lon / rec._n;
      }
      delete rec._lat;
      delete rec._lon;
      delete rec._n;
      rec.total_distance_km = Math.round(rec.total_distance_km * 100) / 100;
      return rec;
    });
  }

  function sameZones(a, b) {
    var left = expandToTracts(a).slice().sort().join(',');
    var right = expandToTracts(b).slice().sort().join(',');
    return !!left && left === right;
  }

  function ready() {
    return loadFc().then(function (fc) { return fc; });
  }

  loadState();
  global.DashMapArtm = {
    attach: attach,
    ready: ready,
    rollupPayload: rollupPayload,
    expandToTracts: expandToTracts,
    rollupOriginFlows: rollupOriginFlows,
    isSectorFeature: isSectorFeature,
    canonicalizeSelection: canonicalizeSelection,
    sameZones: sameZones,
  };
})(typeof window !== 'undefined' ? window : globalThis);
