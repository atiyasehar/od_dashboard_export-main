/** OD SPA host: preload zone / buildings / flows in iframes; instant tab switching. */
(function () {
  var PAGE_HINTS = {
    'od-zones': 'Click a zone · Ctrl/Cmd+click to add more',
    'od-buildings': 'Click a zone to load buildings',
    'od-flows': 'Click a destination · Ctrl/Cmd+click to add',
  };

  var VIEW_BY_PAGE = {
    'od-zones': 'zones',
    'od-buildings': 'buildings',
    'od-flows': 'flows',
    'od-boundaries': 'boundaries',
  };

  var PAGE_BY_VIEW = {
    zones: 'od-zones',
    buildings: 'od-buildings',
    flows: 'od-flows',
    boundaries: 'od-boundaries',
  };

  var FRAME_PATHS = {
    'od-zones': 'od.html',
    'od-buildings': 'od-buildings.html',
    'od-flows': 'od-flows.html',
    'od-boundaries': 'od-zones-boundary.html',
  };

  var frames = {};
  var ready = {};
  var dataReady = {};
  var activePage = 'od-zones';
  var FRAME_CACHE_BUST = '20261214-ui4';

  function parentAttributionParam() {
    try {
      var parentParams = new URLSearchParams(window.location.search);
      var attr = (parentParams.get('attribution') || parentParams.get('zone_by') || '').trim().toLowerCase();
      return attr === 'dest' ? 'dest' : '';
    } catch (_) {
      return '';
    }
  }

  function apiSuffix() {
    try {
      var api = (new URLSearchParams(window.location.search).get('api') || '').trim();
      return api ? ('&api=' + encodeURIComponent(api.replace(/\/$/, ''))) : '';
    } catch (_) {
      return '';
    }
  }

  function boundariesEnabled() {
    return !(window.DashConfig && typeof DashConfig.showBoundaryButton === 'function' && !DashConfig.showBoundaryButton());
  }

  function qsViewPage() {
    try {
      var v = (new URLSearchParams(window.location.search).get('view') || '').trim().toLowerCase();
      var page = PAGE_BY_VIEW[v] || 'od-zones';
      if (page === 'od-boundaries' && !boundariesEnabled()) return 'od-zones';
      return page;
    } catch (_) {
      return 'od-zones';
    }
  }

  function parentAttributionZoneBy() {
    return parentAttributionParam() === 'dest' ? 'dest' : 'rules';
  }

  function flowsDestFromParentUrl() {
    try {
      return (new URLSearchParams(window.location.search).get('dest_geo_id') || '').trim();
    } catch (_) {
      return '';
    }
  }

  function notifyFlowsFrameDest(detail) {
    var frame = frames['od-flows'];
    if (!frame || !frame.contentWindow) return;
    var ids = [];
    if (window.DashZoneUi && DashZoneUi.parseGeoIdList) {
      ids = DashZoneUi.parseGeoIdList(detail && (detail.dest_geo_ids || detail.dest_geo_id));
    } else {
      var dest = detail && detail.dest_geo_id ? String(detail.dest_geo_id) : '';
      if (dest) ids = dest.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    }
    var zb = detail && detail.zone_by === 'dest' ? 'dest' : 'rules';
    try {
      frame.contentWindow.postMessage({
        type: 'dash-select-dest',
        dest_geo_id: ids.join(','),
        dest_geo_ids: ids,
        zone_by: zb,
      }, '*');
    } catch (_) { /* empty */ }
  }

  function spaUrl(params) {
    if (window.DashNav && typeof DashNav.spaHistoryUrl === 'function') {
      return DashNav.spaHistoryUrl(params);
    }
    if (window.DashConfig && typeof DashConfig.spaHistoryUrl === 'function') {
      return DashConfig.spaHistoryUrl(params);
    }
    var q = params && typeof params.toString === 'function' ? params.toString() : '';
    return '/' + (q ? '?' + q : '');
  }

  function openFlowsWithDest(detail) {
    var ids = [];
    if (window.DashZoneUi && DashZoneUi.parseGeoIdList) {
      ids = DashZoneUi.parseGeoIdList(detail && (detail.dest_geo_ids || detail.dest_geo_id));
    } else {
      var destRaw = detail && detail.dest_geo_id ? String(detail.dest_geo_id) : '';
      if (destRaw) ids = destRaw.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    }
    var dest = ids.join(',');
    var zb = detail && detail.zone_by === 'dest' ? 'dest' : 'rules';
    syncAttributionFromMessage(zb);
    try {
      var params = new URLSearchParams(window.location.search);
      params.set('view', 'flows');
      if (dest) params.set('dest_geo_id', dest);
      else params.delete('dest_geo_id');
      if (zb === 'dest') params.set('attribution', 'dest');
      else params.delete('attribution');
      var url = spaUrl(params);
      if (window.history && window.history.pushState) {
        window.history.pushState({ dashPage: 'od-flows' }, '', url);
      }
    } catch (_) { /* empty */ }
    showPage('od-flows', false, { keepFlowsDest: true });
    notifyFlowsFrameDest({ dest_geo_id: dest, dest_geo_ids: ids, zone_by: zb });
    window.setTimeout(function () {
      notifyFlowsFrameDest({ dest_geo_id: dest, dest_geo_ids: ids, zone_by: zb });
    }, 200);
    window.setTimeout(function () {
      notifyFlowsFrameDest({ dest_geo_id: dest, dest_geo_ids: ids, zone_by: zb });
    }, 800);
  }

  function frameUrl(page) {
    var rel = FRAME_PATHS[page] || 'od.html';
    var base = (window.DashConfig && DashConfig.dashUrl)
      ? DashConfig.dashUrl('/' + rel)
      : ('/' + rel);
    var params = new URLSearchParams();
    params.set('embed', '1');
    params.set('v', FRAME_CACHE_BUST);
    try {
      var parentParams = new URLSearchParams(window.location.search);
      var api = (parentParams.get('api') || '').trim();
      if (!api && window.DashConfig && typeof DashConfig.apiBase === 'function') {
        api = DashConfig.apiBase();
      }
      if (api) params.set('api', api.replace(/\/$/, ''));
      var attr = parentAttributionParam();
      if (attr === 'dest') params.set('attribution', 'dest');
    } catch (_) { /* empty */ }
    return base + '?' + params.toString();
  }

  function setActiveNav(page) {
    document.body.dataset.dashPage = 'host';
    if (window.DashNav && typeof DashNav.markActiveNav === 'function') {
      DashNav.markActiveNav(page);
    }
  }

  var HINT_KEYS = {
    'od-zones': 'hintZones',
    'od-buildings': 'hintBuildings',
    'od-flows': 'hintFlows',
    'od-boundaries': 'boundHintCt',
  };

  function hintText(page) {
    var key = HINT_KEYS[page || activePage];
    if (key && window.DashI18n && typeof DashI18n.t === 'function') return DashI18n.t(key);
    return PAGE_HINTS[page || activePage] || '';
  }

  function isKnownHint(text) {
    var shown = String(text || '').trim();
    if (!shown) return false;
    var pages = ['od-zones', 'od-buildings', 'od-flows'];
    for (var i = 0; i < pages.length; i++) {
      if (shown === PAGE_HINTS[pages[i]]) return true;
      var key = HINT_KEYS[pages[i]];
      if (window.DashI18n && typeof DashI18n.text === 'function') {
        if (shown === DashI18n.text('en', key) || shown === DashI18n.text('fr', key)) return true;
      }
    }
    return false;
  }

  function setLiveHint(text, page) {
    var el = document.getElementById('liveHint');
    if (!el) return;
    var shown = text || hintText(page);
    el.textContent = shown;
    var loading = /^\s*(loading|chargement)\b/i.test(shown);
    el.classList.toggle('is-loading', loading);
    if (loading) el.setAttribute('aria-busy', 'true');
    else el.removeAttribute('aria-busy');
  }

  function readHintFromFrame(frame) {
    if (!frame || !frame.contentDocument) return '';
    var doc = frame.contentDocument;
    var live = doc.getElementById('liveHint');
    if (live && live.textContent) return live.textContent.trim();
    var hint = doc.getElementById('hint');
    if (hint && hint.textContent) return hint.textContent.trim();
    return '';
  }

  function stripDestFromParentUrl() {
    try {
      var params = new URLSearchParams(window.location.search);
      if (!params.has('dest_geo_id') && !params.has('dest_geo_ids')) return;
      params.delete('dest_geo_id');
      params.delete('dest_geo_ids');
      var url = spaUrl(params);
      if (window.history && window.history.replaceState) {
        window.history.replaceState(window.history.state, '', url);
      }
    } catch (_) { /* empty */ }
  }

  function resetFlowsPage() {
    stripDestFromParentUrl();
    notifyFlowsFrameDest({ dest_geo_id: '', dest_geo_ids: [], zone_by: parentAttributionZoneBy() });
    if (window.DashHostOd && typeof DashHostOd.clearZoneSidebar === 'function') {
      DashHostOd.clearZoneSidebar();
    }
  }

  function notifyFrameShow(page) {
    var frame = frames[page];
    if (!frame || !frame.contentWindow) return;
    try {
      frame.contentWindow.postMessage({ type: 'dash-show' }, '*');
    } catch (_) { /* empty */ }
    window.setTimeout(function () {
      try { frame.contentWindow.postMessage({ type: 'dash-show' }, '*'); } catch (_2) { /* empty */ }
    }, 120);
    var hint = readHintFromFrame(frame);
    setLiveHint(hint || hintText(page), page);
  }

  function preloadAllFrames() {
    Object.keys(frames).forEach(function (page) {
      if (page === 'od-boundaries' && page !== activePage) return;
      if (!frames[page].src) {
        frames[page].src = frameUrl(page);
      }
    });
  }

  function showPage(page, push, opts) {
    if (page === 'od-boundaries' && !boundariesEnabled()) return;
    if (!frames[page]) return;
    var keepFlowsDest = !!(opts && opts.keepFlowsDest);
    Object.keys(frames).forEach(function (key) {
      frames[key].classList.toggle('active', key === page);
    });
    if (!frames[page].src) {
      frames[page].src = frameUrl(page);
    }
    activePage = page;
    document.body.classList.toggle('dash-view-boundaries', page === 'od-boundaries');
    setActiveNav(page);
    if (window.DashHostOd && typeof DashHostOd.setActiveView === 'function') {
      DashHostOd.setActiveView(page);
    }
    if (push !== false) {
      var params = new URLSearchParams(window.location.search);
      var view = VIEW_BY_PAGE[page] || 'zones';
      params.set('view', view);
      if (page !== 'od-flows' || !keepFlowsDest) {
        params.delete('dest_geo_id');
        params.delete('dest_geo_ids');
      }
      var q = params.toString();
      var url = spaUrl(params);
      if (window.history && window.history.pushState) {
        window.history.pushState({ dashPage: page }, '', url);
      }
    }
    notifyFrameShow(page);
    if (page === 'od-flows') {
      if (!keepFlowsDest) resetFlowsPage();
    } else {
      stripDestFromParentUrl();
    }
  }

  function onFrameReady(page) {
    ready[page] = true;
    if (page === activePage) notifyFrameShow(page);
  }

  function onFrameDataReady(page, detail) {
    if (detail && detail.shell && !detail.mapReady) return;
    dataReady[page] = true;
  }

  function waitForFrame(page, timeoutMs) {
    return new Promise(function (resolve) {
      if (ready[page]) {
        resolve();
        return;
      }
      var done = false;
      function finish() {
        if (done) return;
        done = true;
        window.removeEventListener('message', onMsg);
        resolve();
      }
      var onMsg = function (e) {
        if (e.data && e.data.type === 'dash-ready' && e.data.page === page) {
          finish();
        }
      };
      window.addEventListener('message', onMsg);
      window.setTimeout(finish, timeoutMs == null ? 45000 : timeoutMs);
    });
  }

  function waitForFrameData(page, timeoutMs) {
    return new Promise(function (resolve) {
      if (dataReady[page]) {
        resolve();
        return;
      }
      var done = false;
      function finish() {
        if (done) return;
        done = true;
        window.removeEventListener('message', onMsg);
        resolve();
      }
      var onMsg = function (e) {
        if (!e.data) return;
        if (e.data.type === 'dash-data-ready' && e.data.page === page) {
          var d = e.data.detail;
          if (d && d.shell && !d.mapReady) return;
          finish();
        }
      };
      window.addEventListener('message', onMsg);
      window.setTimeout(finish, timeoutMs == null ? 45000 : timeoutMs);
    });
  }

  function runHostLoadingSequence() {
    if (!window.PageLoading) return Promise.resolve();
    PageLoading.init();
    PageLoading.show();
    setLiveHint((window.DashI18n && DashI18n.t) ? DashI18n.t('hintLoading') : 'Loading dashboard…', activePage);
    if (window.DashHostOd && typeof DashHostOd.setKpiLoading === 'function') {
      DashHostOd.setKpiLoading(true);
    }
    preloadAllFrames();
    var sidebarP = window.DashHostOd ? DashHostOd.loadHostSidebar() : Promise.resolve();
    var activeDataP = waitForFrameData(activePage, 120000);
    var activeFrameP = waitForFrame(activePage, 45000);
    var allDataP = Promise.all(Object.keys(frames).filter(function (p) {
      return frames[p] && frames[p].src;
    }).map(function (p) {
      return waitForFrameData(p, 180000);
    }));
    var dismissP = Promise.race([
      Promise.all([sidebarP, activeFrameP, activeDataP]),
      new Promise(function (resolve) { window.setTimeout(resolve, 18000); }),
    ]);
    return dismissP
      .then(function () { return PageLoading.finish(900); })
      .catch(function (err) {
        console.error('od host loading:', err);
        PageLoading.hideNow();
      })
      .finally(function () {
        if (window.DashHostOd) DashHostOd.setKpiLoading(false);
        setLiveHint(hintText(activePage), activePage);
        allDataP.catch(function () { /* background preload */ });
      });
  }

  function syncAttributionFromMessage(attr) {
    var normalized = attr === 'dest' ? 'dest' : 'rules';
    try {
      if (window.DashNav && typeof DashNav.saveAttribution === 'function') {
        DashNav.saveAttribution(normalized);
        return;
      }
      var params = new URLSearchParams(window.location.search);
      if (normalized === 'dest') params.set('attribution', 'dest');
      else params.delete('attribution');
      var q = params.toString();
      var url = spaUrl(params);
      if (window.history && window.history.replaceState) {
        window.history.replaceState(window.history.state, '', url);
      }
      try {
        sessionStorage.setItem('dashAttribution', normalized);
      } catch (_) { /* empty */ }
    } catch (_) { /* empty */ }
  }

  function syncFlowsDestUrlOnly(detail) {
    var dest = '';
    if (window.DashZoneUi && DashZoneUi.parseGeoIdList) {
      dest = DashZoneUi.parseGeoIdList(detail && (detail.dest_geo_ids || detail.dest_geo_id)).join(',');
    } else {
      dest = detail && detail.dest_geo_id != null ? String(detail.dest_geo_id || '') : '';
    }
    var zb = detail && detail.zone_by === 'dest' ? 'dest' : 'rules';
    syncAttributionFromMessage(zb);
    try {
      var params = new URLSearchParams(window.location.search);
      params.set('view', 'flows');
      if (dest) params.set('dest_geo_id', dest);
      else params.delete('dest_geo_id');
      if (zb === 'dest') params.set('attribution', 'dest');
      else params.delete('attribution');
      var url = spaUrl(params);
      if (window.history && window.history.replaceState) {
        window.history.replaceState({ dashPage: 'od-flows' }, '', url);
      }
    } catch (_) { /* empty */ }
  }

  function bindMessages() {
    window.addEventListener('message', function (e) {
      if (!e.data || typeof e.data !== 'object') return;
      if (e.data.type === 'dash-ready' && e.data.page) onFrameReady(e.data.page);
      if (e.data.type === 'dash-data-ready' && e.data.page) {
        onFrameDataReady(e.data.page, e.data.detail);
      }
      if (e.data.type === 'dash-hint' && e.data.page === activePage && e.data.text) {
        var shownHint = document.getElementById('liveHint');
        // The host's own onChange handler has already translated its page hint.
        var keepOwnHint = e.data.relang && shownHint && isKnownHint(shownHint.textContent);
        if (!keepOwnHint) setLiveHint(e.data.text, e.data.page);
      }
      if (e.data.type === 'dash-attribution') {
        syncAttributionFromMessage(e.data.attribution);
      }
      if (e.data.type === 'dash-flows-dest') {
        syncFlowsDestUrlOnly(e.data);
      }
      if (e.data.type === 'dash-zone-select') {
        if (e.data.clear || (!(e.data.geo_ids && e.data.geo_ids.length) && !e.data.geo_id)) {
          if (window.DashHostOd && typeof DashHostOd.clearZoneSidebar === 'function') {
            DashHostOd.clearZoneSidebar();
          }
        } else if (window.DashHostOd && typeof DashHostOd.loadZoneSidebar === 'function') {
          DashHostOd.loadZoneSidebar(e.data.geo_ids || e.data.geo_id, e.data.zone_by, {
            stats: e.data.stats,
            zone_label: e.data.zone_label,
            geo_ids: e.data.geo_ids || e.data.geo_id,
          });
        }
      }
      if (e.data.type === 'dash-open-flows') {
        openFlowsWithDest(e.data);
      }
    });
  }

  function bindHistory() {
    window.addEventListener('popstate', function () {
      var page = qsViewPage();
      var dest = flowsDestFromParentUrl();
      showPage(page, false, { keepFlowsDest: page === 'od-flows' && !!dest });
      if (page === 'od-flows' && dest) {
        notifyFlowsFrameDest({
          dest_geo_id: dest,
          zone_by: parentAttributionZoneBy(),
        });
      }
    });
  }

  function bindResize() {
    var resizeDebounce;
    window.addEventListener('resize', function () {
      clearTimeout(resizeDebounce);
      resizeDebounce = setTimeout(function () {
        Object.keys(frames).forEach(function (page) {
          notifyFrameShow(page);
        });
        if (window.DashHostOd && typeof DashHostOd.resizeCharts === 'function') {
          DashHostOd.resizeCharts();
        }
      }, 160);
    });
  }

  function init() {
    document.querySelectorAll('.dash-frame').forEach(function (frame) {
      var page = frame.dataset.page;
      if (page) frames[page] = frame;
    });
    bindMessages();
    bindHistory();
    bindResize();
    var initial = qsViewPage();
    activePage = initial;
    Object.keys(frames).forEach(function (key) {
      frames[key].classList.toggle('active', key === initial);
    });
    document.body.classList.toggle('dash-view-boundaries', initial === 'od-boundaries');
    setActiveNav(initial);
    if (window.DashHostOd && typeof DashHostOd.setActiveView === 'function') {
      DashHostOd.setActiveView(initial);
    }
    preloadAllFrames();
    stripDestFromParentUrl();
    if (initial === 'od-flows') {
      window.setTimeout(function () { resetFlowsPage(); }, 400);
    }
    runHostLoadingSequence();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.DashSpaOd = { showPage: showPage };
  window.DashSpa = window.DashSpaOd;

  if (window.DashI18n && typeof DashI18n.onChange === 'function') {
    DashI18n.onChange(function () {
      var el = document.getElementById('liveHint');
      if (el && isKnownHint(el.textContent)) setLiveHint(hintText(activePage), activePage);
    });
  }
})();
