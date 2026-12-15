/** FR / EN toggle. Static nodes use data-i18n="key". */
(function (global) {
  var STORAGE_KEY = 'dash-lang';
  var STR = {
    en: {
      title: 'CMM · Island-eligible car trips',
      tagline: 'Montreal island emissions',
      navZones: 'Zone maps',
      navBuildings: 'Buildings',
      navFlows: 'Flows',
      navBoundaries: 'Boundaries',
      carTrips: 'Car trips',
      carTripsZone: 'Car trips · zone',
      carTripsZones: 'Car trips · {n} zones',
      co2kg: 'CO₂ (kg)',
      distanceKm: 'Distance (km)',
      avgKg: 'Avg kg / trip',
      chartEmissions: 'Emissions by travel reason (kg CO₂e)',
      chartShare: 'Emissions share',
      chartTrips: 'Trips by travel reason',
      noReasonBreakdown: 'No travel-reason breakdown for this zone',
      chartDistance: 'Distance by travel reason (km)',
      hintLoading: 'Loading dashboard…',
      hintZones: 'Click a zone · Ctrl/Cmd+click to add more',
      hintBuildings: 'Click a zone to load buildings',
      hintFlows: 'Click a destination · Ctrl/Cmd+click to add',
      rulesBased: 'Rules-based',
      destZone: 'Destination zone',
      customT: 'Custom (t)',
      apply: 'Apply',
      legendCaption: 'Emissions by zone · t CO₂e (green low → red high)',
      buildingLegend: 'Zone choropleth · click a zone to load its buildings',
      viewFlows: 'View incoming flows',
      incomingFlows: 'incoming flows',
      showAllZones: 'Show all zones',
      artmBoundaries: 'ARTM boundaries',
      islandOnly: 'Only Montreal Island zones can be selected',
      originZone: 'Origin zone',
      trips: 'Trips',
      intraZone: 'Intra-zone',
      zoneTotal: 'Zone total',
      zonesWord: 'zones',
      rulesMap: 'rules-based map',
      destMap: 'destination map',
      includesIntra: 'includes intra-zone',
      close: 'Close',
      langLabel: 'Language',
      presetAll: 'All',
      minWord: 'min',
      maxWord: 'max',
      rulesZoneMap: 'Rules-based zone map',
      destZoneMap: 'Destination zone map',
      zonesCount: 'zones: {n}',
      panelRules: 'Rules-based attribution · OD23 actual OD',
      panelDest: 'Destination zone · OD23 actual OD',
      panelAdd: 'Ctrl/Cmd+click to add zones',
      panelAddRemove: 'Ctrl/Cmd+click to add or remove',
      panelAggregated: 'aggregated',
      co2Emissions: 'CO₂ emissions',
      distanceLabel: 'Distance',
      clickSelect: 'Click to select · Ctrl/Cmd+click to add',
      clickSelectShort: 'click to select · Ctrl/Cmd+click to add',
      transitOverlay: 'Transit overlay',
      transitMetro: 'Metro',
      transitRem: 'REM',
      transitTrain: 'Train',
      transitTram: 'Tram',
      transitBus: 'Bus',
      transitLoadingRail: 'Loading STM / REM / exo…',
      transitRailCount: '{n} lines · {s} stations',
      transitNoRail: 'No rail lines found',
      transitUnavailable: 'Transit overlay unavailable',
      transitLoadingBus: 'Loading bus routes…',
      transitBusCount: '{n} bus routes',
      transitNoBus: 'No bus routes found',
      transitBusUnavailable: 'Bus overlay unavailable',
      transitSummary: '{rail} lines · {stops} stations',
      transitSummaryBus: '{rail} lines · {stops} stations · {bus} bus routes',
      tripsUnit: 'trips',
      clickLoad: 'Click to load · Ctrl/Cmd+click to add',
      buildingHintIdle: 'Click a zone to explore its buildings',
      buildingHintSelected: '{name} · click a building for details',
      buildingHintAdd: '{name} · click a building for details',
      buildingPointsLoaded: '{name} · building points loaded',
      loadingData: 'Loading data…',
      zonesDrill: 'zones: {n} · click to drill down',
      footprints: '{zone}: {n} footprints',
      inFilter: '{n} in filter',
      noBuildings: '{zone}: 0 buildings',
      panelBuildingRules: 'Rules-based zone',
      panelBuildingDest: 'Destination zone',
      panelCombined: 'combined',
      panelBuildingHint: 'click a building for details',
      emptyFlows: 'Click any zone on the map to see where its incoming car trips come from.',
      noFlows: 'No flows for this selection.',
      loadingFlows: 'Loading flows…',
      loadingFlowsFor: 'Loading incoming flows for {name}…',
      loadingZoneMap: 'Loading zone map…',
      loadingMode: 'Loading {mode}…',
      loadFailed: 'Failed to load. See error below.',
      co2ByZone: 'CO₂ by zone (Montreal island).',
      clickZoneFlows: 'Click a zone to explore incoming flows. Ctrl/Cmd+click to add destinations.',
      originsMeta: 'Origins {page} of {total} · sorted by {sort}.',
      allCount: 'All ({n})',
      allOf: 'all {n}',
      flowTipRank: '#{rank} incoming flow · {trips} trips',
      flowTipToDest: '{trips} trips · {km} to destination',
      originWord: 'Origin',
      kgCo2: 'kg CO₂',
      sortByTrips: 'Sort all origins by trips',
      sortByCo2: 'Sort all origins by CO₂',
      flowsHelp: 'Click a zone, then sort origins by Trips or kg CO₂. Page through ranks 1–10, 11–20, …',
      boundTaglineCt: 'ARTM sector boundaries',
      boundTaglineArtm: 'ARTM sector boundaries',
      boundHintCt: 'Click a sector · search by sector id',
      boundHintArtm: 'Click a sector · search by sector id',
      zonesShown: 'Zones shown',
      extentWord: 'Extent',
      findZone: 'Find zone',
      findHelpCt: 'Enter an ARTM sector id to highlight and zoom.',
      findHelpArtm: 'Enter an ARTM sector id to highlight and zoom.',
      selectedZone: 'Selected zone',
      zoneEmissionsLink: 'Zone emissions →',
      buildingsLink: 'Buildings →',
      aboutView: 'About this view',
      aboutCt: 'Official ARTM sector outlines.',
      aboutArtm: 'Official ARTM sector outlines.',
      fullCmm: 'Full CMM',
      montrealIsland: 'Montreal island',
      islandOutline: 'Island outline',
      placeholderCt: 'ARTM sector id…',
      placeholderArtm: 'ARTM sector id…',
      boundTitle: 'CMM · Zone boundaries',
      cat_return_home: 'Return home',
      cat_work: 'Work',
      cat_shopping: 'Shopping',
      cat_personal: 'Personal',
      cat_personal_business: 'Personal',
      cat_health: 'Health',
      cat_pickup_dropoff: 'Pick-up / drop-off',
      cat_education: 'Education',
      cat_leisure: 'Leisure',
      cat_visit: 'Visit',
      cat_visit_social: 'Visit',
      cat_other: 'Other',
      colonSep: ': ',
      artmSector: 'ARTM sector',
      offIslandTitle: 'Outside Montreal Island',
      offIslandNote: 'Only island zones can be selected',
      originsLabel: 'Origins',
      byWord: 'by',
      pctTrips: '% trips',
      flowsDestHint: 'Destination <strong class="sel">{name}</strong> — origins sorted by <strong>{sort}</strong> ({page}).',
      intraTripsTitle: 'Intra-zone trips',
      flowRankTitle: 'Flow rank on map',
      originRankRange: 'Origin zone rank range',
      clearDest: 'Clear destination',
      clearSelection: 'Clear selection',
      kgCo2e: 'kg CO₂e',
      tCo2e: 't CO₂e',
      buildingWord: 'Building',
      buildingId: 'Building ID',
      addressLabel: 'Address',
      typeLabel: 'Type',
      useClass: 'Use class',
      municipality: 'Municipality',
      unitsLabel: 'Units',
      floorsLabel: 'Floors',
      floorArea: 'Floor area (sq ft)',
      distanceTraveled: 'Distance traveled',
      attribRules: 'Rules attribution',
      attribDest: 'Destination attribution',
      footprintParts: '{n} footprint parts in source GIS',
      withTripData: '{n} with trip data',
      householdShare: 'Zone household share (not routed legs)',
      clickDetails: 'Click for details',
      buildingEmissions: 'Building emissions (kg CO₂e) · grey = no trips',
      removeZone: 'Remove zone {name}',
      stopWord: 'Stop',
      truncFilter: 'filter truncated',
      truncFabric: 'fabric truncated',
      renderError: 'render error',
    },
    fr: {
      title: 'CMM · Déplacements auto sur l’île',
      tagline: 'Émissions sur l’île de Montréal',
      navZones: 'Cartes de zones',
      navBuildings: 'Bâtiments',
      navFlows: 'Flux',
      navBoundaries: 'Limites',
      carTrips: 'Déplacements auto',
      carTripsZone: 'Déplacements auto · zone',
      carTripsZones: 'Déplacements auto · {n} zones',
      co2kg: 'CO₂ (kg)',
      distanceKm: 'Distance (km)',
      avgKg: 'kg moy. / déplacement',
      chartEmissions: 'Émissions par motif (kg éq. CO₂)',
      chartShare: 'Part des émissions',
      chartTrips: 'Déplacements par motif',
      noReasonBreakdown: 'Aucune répartition par motif pour cette zone',
      chartDistance: 'Distance par motif (km)',
      hintLoading: 'Chargement du tableau de bord…',
      hintZones: 'Cliquez sur une zone · Ctrl/Cmd+clic pour en ajouter',
      hintBuildings: 'Cliquez sur une zone pour afficher ses bâtiments',
      hintFlows: 'Cliquez sur une destination · Ctrl/Cmd+clic pour en ajouter',
      rulesBased: 'Par règles',
      destZone: 'Zone de destination',
      customT: 'Personnalisé (t)',
      apply: 'Appliquer',
      legendCaption: 'Émissions par zone · t éq. CO₂ (vert faible → rouge élevé)',
      buildingLegend: 'Choroplèthe · cliquez sur une zone pour afficher ses bâtiments',
      viewFlows: 'Voir les flux entrants',
      incomingFlows: 'flux entrants',
      showAllZones: 'Toutes les zones',
      artmBoundaries: 'Limites ARTM',
      islandOnly: 'Seules les zones de l’île de Montréal peuvent être sélectionnées',
      originZone: 'Zone d’origine',
      trips: 'Déplacements',
      intraZone: 'Intrazonal',
      zoneTotal: 'Total de la zone',
      zonesWord: 'zones',
      rulesMap: 'carte par règles',
      destMap: 'carte de destination',
      includesIntra: 'inclut les déplacements intrazonaux',
      close: 'Fermer',
      langLabel: 'Langue',
      presetAll: 'Toutes',
      minWord: 'min',
      maxWord: 'max',
      rulesZoneMap: 'Carte par règles',
      destZoneMap: 'Carte de destination',
      zonesCount: 'zones\u00a0: {n}',
      panelRules: 'Attribution par règles · enquête OD23',
      panelDest: 'Zone de destination · enquête OD23',
      panelAdd: 'Ctrl/Cmd+clic pour ajouter des zones',
      panelAddRemove: 'Ctrl/Cmd+clic pour ajouter ou retirer',
      panelAggregated: 'agrégé',
      co2Emissions: 'Émissions de CO₂',
      distanceLabel: 'Distance',
      clickSelect: 'Cliquez pour sélectionner · Ctrl/Cmd+clic pour ajouter',
      clickSelectShort: 'cliquez pour sélectionner · Ctrl/Cmd+clic pour ajouter',
      transitOverlay: 'Transport collectif',
      transitMetro: 'Métro',
      transitRem: 'REM',
      transitTrain: 'Train de banlieue',
      transitTram: 'Tramway',
      transitBus: 'Autobus',
      transitLoadingRail: 'Chargement STM / REM / exo…',
      transitRailCount: '{n} lignes · {s} stations',
      transitNoRail: 'Aucune ligne ferroviaire',
      transitUnavailable: 'Transport collectif non disponible',
      transitLoadingBus: 'Chargement des parcours d’autobus…',
      transitBusCount: '{n} parcours d’autobus',
      transitNoBus: 'Aucun parcours d’autobus',
      transitBusUnavailable: 'Parcours d’autobus non disponibles',
      transitSummary: '{rail} lignes · {stops} stations',
      transitSummaryBus: '{rail} lignes · {stops} stations · {bus} parcours d’autobus',
      tripsUnit: 'déplacements',
      clickLoad: 'Cliquez pour charger · Ctrl/Cmd+clic pour ajouter',
      buildingHintIdle: 'Cliquez sur une zone pour explorer ses bâtiments',
      buildingHintSelected: '{name} · cliquez sur un bâtiment pour voir les détails',
      buildingHintAdd: '{name} · cliquez sur un bâtiment pour voir les détails',
      buildingPointsLoaded: '{name} · bâtiments chargés',
      loadingData: 'Chargement…',
      zonesDrill: 'zones\u00a0: {n} · cliquez pour zoomer',
      footprints: '{zone}\u00a0: {n} empreintes',
      inFilter: '{n} dans le filtre',
      noBuildings: '{zone}\u00a0: 0 bâtiment',
      panelBuildingRules: 'Zone par règles',
      panelBuildingDest: 'Zone de destination',
      panelCombined: 'zones combinées',
      panelBuildingHint: 'cliquez sur un bâtiment pour voir les détails',
      emptyFlows: 'Cliquez sur une zone de la carte pour voir d’où proviennent ses déplacements auto entrants.',
      noFlows: 'Aucun flux pour cette sélection.',
      loadingFlows: 'Chargement des flux…',
      loadingFlowsFor: 'Chargement des flux entrants pour {name}…',
      loadingZoneMap: 'Chargement de la carte…',
      loadingMode: 'Chargement · {mode}…',
      loadFailed: 'Échec du chargement. Voir l’erreur ci-dessous.',
      co2ByZone: 'CO₂ par zone (île de Montréal).',
      clickZoneFlows: 'Cliquez sur une zone pour voir les flux entrants. Ctrl/Cmd+clic pour ajouter des destinations.',
      originsMeta: 'Origines {page} sur {total} · tri\u00a0: {sort}.',
      allCount: 'Toutes ({n})',
      allOf: '1–{n}',
      flowTipRank: 'Flux entrant · rang {rank} · {trips} déplacements',
      flowTipToDest: '{trips} déplacements · {km} vers la destination',
      originWord: 'Origine',
      kgCo2: 'kg CO₂',
      sortByTrips: 'Trier toutes les origines par déplacements',
      sortByCo2: 'Trier toutes les origines par CO₂',
      flowsHelp: 'Cliquez sur une zone, puis triez les origines par déplacements ou par kg CO₂. Parcourez les rangs 1–10, 11–20, …',
      boundTaglineCt: 'Limites des secteurs ARTM',
      boundTaglineArtm: 'Limites des secteurs ARTM',
      boundHintCt: 'Cliquez sur un secteur · recherche par identifiant',
      boundHintArtm: 'Cliquez sur un secteur · recherche par identifiant',
      zonesShown: 'Zones affichées',
      extentWord: 'Étendue',
      findZone: 'Trouver une zone',
      findHelpCt: 'Entrez un identifiant de secteur ARTM pour le repérer sur la carte.',
      findHelpArtm: 'Entrez un identifiant de secteur ARTM pour le repérer sur la carte.',
      selectedZone: 'Zone sélectionnée',
      zoneEmissionsLink: 'Émissions de la zone →',
      buildingsLink: 'Bâtiments →',
      aboutView: 'À propos de cette vue',
      aboutCt: 'Contours officiels des secteurs ARTM.',
      aboutArtm: 'Contours officiels des secteurs ARTM.',
      fullCmm: 'Toute la CMM',
      montrealIsland: 'Île de Montréal',
      islandOutline: 'Contour de l’île',
      placeholderCt: 'Identifiant de secteur ARTM…',
      placeholderArtm: 'Identifiant de secteur ARTM…',
      boundTitle: 'CMM · Limites des zones',
      cat_return_home: 'Retour au domicile',
      cat_work: 'Travail',
      cat_shopping: 'Magasinage',
      cat_personal: 'Affaires personnelles',
      cat_personal_business: 'Affaires personnelles',
      cat_health: 'Santé',
      cat_pickup_dropoff: 'Reconduire/chercher',
      cat_education: 'Études',
      cat_leisure: 'Loisir',
      cat_visit: 'Visite',
      cat_visit_social: 'Visite',
      cat_other: 'Autre',
      colonSep: '\u00a0: ',
      artmSector: 'Secteur ARTM',
      offIslandTitle: 'Hors de l’île de Montréal',
      offIslandNote: 'Seules les zones de l’île peuvent être sélectionnées',
      originsLabel: 'Origines',
      byWord: 'par',
      pctTrips: '% déplacements',
      flowsDestHint: 'Destination <strong class="sel">{name}</strong> — origines triées par <strong>{sort}</strong> ({page}).',
      intraTripsTitle: 'Déplacements intrazonaux',
      flowRankTitle: 'Rang du flux sur la carte',
      originRankRange: 'Plage de rangs des zones d’origine',
      clearDest: 'Effacer la destination',
      clearSelection: 'Effacer la sélection',
      kgCo2e: 'kg éq. CO₂',
      tCo2e: 't éq. CO₂',
      buildingWord: 'Bâtiment',
      buildingId: 'Identifiant du bâtiment',
      addressLabel: 'Adresse',
      typeLabel: 'Type',
      useClass: 'Catégorie d’usage',
      municipality: 'Municipalité',
      unitsLabel: 'Logements',
      floorsLabel: 'Étages',
      floorArea: 'Superficie de plancher (pi²)',
      distanceTraveled: 'Distance parcourue',
      attribRules: 'Attribution par règles',
      attribDest: 'Attribution à la destination',
      footprintParts: '{n} parties d’empreinte dans le SIG source',
      withTripData: '{n} avec données de déplacements',
      householdShare: 'Part des ménages de la zone (et non des trajets attribués)',
      clickDetails: 'Cliquez pour voir les détails',
      buildingEmissions: 'Émissions des bâtiments (kg éq. CO₂) · gris = aucun déplacement',
      removeZone: 'Retirer la zone {name}',
      stopWord: 'Arrêt',
      truncFilter: 'filtre tronqué',
      truncFabric: 'empreintes tronquées',
      renderError: 'erreur d’affichage',
    },
  };

  var listeners = [];
  var lang = readLang();
  var changing = false;

  function readLang() {
    try {
      var saved = global.localStorage.getItem(STORAGE_KEY);
      if (saved === 'fr' || saved === 'en') return saved;
    } catch (_) { /* private mode */ }
    return 'en';
  }

  function text(which, key) {
    var pack = STR[which] || STR.en;
    if (pack[key]) return pack[key];
    return STR.en[key] || key;
  }

  function t(key, vars) {
    var s = text(lang, key);
    if (vars && typeof vars === 'object') {
      Object.keys(vars).forEach(function (k) {
        s = s.split('{' + k + '}').join(vars[k] == null ? '' : String(vars[k]));
      });
    }
    return s;
  }

  var NBSP = '\u00a0';
  var NUMBER_RE = /(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(\s?)(%|[kM](?![A-Za-z]))?/g;

  /**
   * Rewrites English-formatted numbers for Quebec French: "20,894" → "20 894",
   * "53.9k" → "53,9 k", "3.1%" → "3,1 %", "72.5 t" → "72,5 t". Input must use
   * en-US formatting; English mode returns it unchanged.
   */
  function num(value) {
    var s = value == null ? '' : String(value);
    if (lang !== 'fr') return s;
    return s.replace(NUMBER_RE, function (_m, whole, dec, space, suffix) {
      var out = whole.replace(/,/g, NBSP) + (dec ? ',' + dec.slice(1) : '');
      if (suffix) return out + NBSP + suffix;
      return out + (space ? NBSP : '');
    });
  }

  function category(name) {
    var key = 'cat_' + String(name || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
    var pack = STR[lang] || STR.en;
    if (pack[key]) return pack[key];
    if (STR.en[key]) return STR.en[key];
    return String(name || '').replace(/_/g, ' ');
  }

  function apply(root) {
    var scope = root || document;
    scope.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (!key) return;
      el.textContent = t(key);
    });
    scope.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
    });
    scope.querySelectorAll('[data-i18n-title]').forEach(function (el) {
      el.setAttribute('title', t(el.getAttribute('data-i18n-title')));
    });
    var toggle = document.getElementById('langToggle');
    if (toggle) {
      toggle.setAttribute('aria-label', t('langLabel'));
      toggle.querySelectorAll('[data-set-lang]').forEach(function (btn) {
        btn.classList.toggle('is-active', btn.getAttribute('data-set-lang') === lang);
        btn.setAttribute('aria-pressed', btn.getAttribute('data-set-lang') === lang ? 'true' : 'false');
      });
    }
    document.documentElement.lang = lang === 'fr' ? 'fr-CA' : 'en';
  }

  function notifyFrames() {
    document.querySelectorAll('iframe.dash-frame').forEach(function (frame) {
      try {
        if (frame.contentWindow) {
          frame.contentWindow.postMessage({ type: 'dash-lang', lang: lang }, '*');
        }
      } catch (_) { /* frame not ready */ }
    });
  }

  function setLang(next, opts) {
    var value = next === 'fr' ? 'fr' : 'en';
    var changed = value !== lang;
    lang = value;
    try { global.localStorage.setItem(STORAGE_KEY, lang); } catch (_) { /* private mode */ }
    apply(document);
    if (!opts || !opts.silent) notifyFrames();
    if (changed || (opts && opts.force)) {
      changing = true;
      try {
        listeners.forEach(function (fn) {
          try { fn(lang); } catch (_) { /* listener */ }
        });
        try {
          global.dispatchEvent(new CustomEvent('dash-lang-change', { detail: { lang: lang } }));
        } catch (_) { /* older browsers */ }
      } finally {
        changing = false;
      }
    }
  }

  function mountToggle() {
    if (document.documentElement.classList.contains('dash-embed')) return;
    var header = document.querySelector('header.shell');
    if (!header || document.getElementById('langToggle')) return;
    var tools = document.createElement('div');
    tools.className = 'shell-tools';
    var hint = document.getElementById('liveHint');
    if (hint && hint.parentNode === header) {
      header.insertBefore(tools, hint);
      tools.appendChild(hint);
    } else {
      header.appendChild(tools);
    }
    tools.insertAdjacentHTML(
      'beforeend',
      '<div class="lang-toggle" id="langToggle" role="group" aria-label="' + t('langLabel') + '">' +
        '<button type="button" data-set-lang="fr" aria-pressed="false">FR</button>' +
        '<button type="button" data-set-lang="en" aria-pressed="false">EN</button>' +
      '</div>'
    );
    tools.querySelector('#langToggle').addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-set-lang]');
      if (!btn) return;
      setLang(btn.getAttribute('data-set-lang'), { force: true });
    });
    apply(document);
  }

  function onChange(fn) {
    if (typeof fn === 'function') listeners.push(fn);
  }

  global.addEventListener('message', function (ev) {
    var data = ev.data;
    if (!data || data.type !== 'dash-lang') return;
    if (data.lang !== 'fr' && data.lang !== 'en') return;
    if (data.lang === lang) {
      apply(document);
      return;
    }
    setLang(data.lang, { silent: true, force: true });
  });

  function boot() {
    mountToggle();
    apply(document);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  global.DashI18n = {
    t: t,
    text: text,
    num: num,
    category: category,
    getLang: function () { return lang; },
    isChanging: function () { return changing; },
    setLang: setLang,
    apply: apply,
    onChange: onChange,
  };
})(typeof window !== 'undefined' ? window : globalThis);
