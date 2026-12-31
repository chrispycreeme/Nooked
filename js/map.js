/* ============================================================================
   tambay. — Real Dual-Engine Interactive Map (Mapbox GL / MapLibre GL)
   - If a public Mapbox token is configured at deploy time (or in ?dev=1 mode):
     uses Mapbox GL JS (`streets-v12` Light / `dark-v11` Dark).
   - Otherwise (default zero-setup experience for students):
     uses MapLibre GL JS with crisp Carto Voyager / Dark Matter @2x tiles!
   ============================================================================ */

import { CATEGORIES } from './data.js';
import { haversineKm } from './schedule.js';

const DUPLICATE_THRESHOLD_KM = 0.09; // 90 m
const ROUTE_SOURCE_ID = 'tambay-route';
const ROUTE_CASING_LAYER = 'tambay-route-casing';
const ROUTE_ANTS_LAYER = 'tambay-route-ants';

const MAPBOX_STYLE_LIGHT = 'mapbox://styles/mapbox/streets-v12';
const MAPBOX_STYLE_DARK = 'mapbox://styles/mapbox/dark-v11';

// Zero-key, watermark-free real OpenStreetMap vector styles via OpenFreeMap
const LIBRE_STYLE_LIGHT = 'https://tiles.openfreemap.org/styles/liberty';
const LIBRE_STYLE_DARK = 'https://tiles.openfreemap.org/styles/dark';

function getLibreStyle(theme) {
  return theme === 'dark' ? LIBRE_STYLE_DARK : LIBRE_STYLE_LIGHT;
}

const CATEGORY_COLOR_MAP = new Map(CATEGORIES.map((c) => [c.id, c]));

const CATEGORY_ICON_PATHS = {
  Cafe: '<path d="M-5 -3h8v5a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3v-5zM3 -2h2a1.6 1.6 0 0 1 0 3.2H3" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/>',
  'Food Court': '<path d="M-5 0h10a5 4 0 0 1-10 0zM-3 -3c0-2 6-2 6 0" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/>',
  Carinderia: '<rect x="-5.5" y="-2.5" width="11" height="6.5" rx="2" fill="none" stroke="#fff" stroke-width="1.9"/><path d="M-6.5 -2.5h13M-2 -5h4" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/>',
  'Study Hub': '<path d="M-5 -4h8a2 2 0 0 1 2 2v7h-8a2 2 0 0 1-2-2v-7zM-5 3h10" fill="none" stroke="#fff" stroke-width="1.9" stroke-linejoin="round"/>',
  Park: '<circle cx="0" cy="-2" r="4" fill="#fff"/><path d="M0 2v4" stroke="#fff" stroke-width="2" stroke-linecap="round"/>',
  Mall: '<path d="M-4.5 -2h9l-1 7h-7l-1-7zM-2.5 -2a2.5 2.5 0 0 1 5 0" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>',
};

const DASH_SEQUENCE = [
  [0, 4, 3],
  [0.5, 4, 2.5],
  [1, 4, 2],
  [1.5, 4, 1.5],
  [2, 4, 1],
  [2.5, 4, 0.5],
  [3, 4, 0],
  [0, 0.5, 3, 3.5],
  [0, 1, 3, 3],
  [0, 1.5, 3, 2.5],
  [0, 2, 3, 2],
  [0, 2.5, 3, 1.5],
  [0, 3, 3, 1],
  [0, 3.5, 3, 0.5],
];

function escapeAttr(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

/**
 * Check duplicate proximity against existing campus spots using real Haversine distance.
 */
export function checkDuplicateProximity(pin, existingSpots) {
  let nearest = null;
  let nearestDistKm = Infinity;

  for (const spot of existingSpots) {
    if (typeof spot.lng !== 'number' || typeof spot.lat !== 'number') continue;
    const distKm = haversineKm(pin, spot);
    if (distKm < nearestDistKm) {
      nearestDistKm = distKm;
      nearest = spot;
    }
  }

  return {
    isTooClose: Boolean(nearest && nearestDistKm < DUPLICATE_THRESHOLD_KM),
    nearestSpot: nearest,
    distanceMeters: Math.round(nearestDistKm * 1000),
  };
}

function routeColorForStatus(status) {
  if (status === 'doable') return '#58CC02';
  if (status === 'tight') return '#FFC800';
  if (status === 'too-tight' || status === 'closed') return '#DC2626';
  return '#1CB0F6';
}

export class TambayMap {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.gl = null;
    this.engine = null; // 'mapbox' | 'maplibre'
    this.map = null;
    this.activeToken = '';
    this.activeTheme = 'light';
    this.activeCampusId = null;
    this.styleReady = false;

    this.campusMarker = null;
    this.spotMarkers = [];
    this.routeBadgeMarker = null;
    this.dropMarker = null;

    this.lastPayload = null;
    this.currentRouteGeometry = null;
    this.currentRouteColor = '#1CB0F6';

    this.antsRaf = null;
    this.antsStep = 0;
    this.lastAntsTime = 0;
  }

  isInitialized() {
    return Boolean(this.map);
  }

  getEngine() {
    return this.engine;
  }

  init(token = '', theme = 'light', campus = null) {
    const cleanToken = String(token || '').trim();
    const wantEngine = cleanToken && window.mapboxgl ? 'mapbox' : 'maplibre';
    const glLib = wantEngine === 'mapbox' ? window.mapboxgl : window.maplibregl;

    if (!glLib) {
      return false;
    }

    // Re-use if already initialized with same engine and token
    if (this.map && this.engine === wantEngine && this.activeToken === cleanToken) {
      if (this.activeTheme !== theme) this.setTheme(theme);
      return true;
    }

    this.destroy();
    this.gl = glLib;
    this.engine = wantEngine;
    this.activeToken = cleanToken;
    this.activeTheme = theme === 'dark' ? 'dark' : 'light';
    this.activeCampusId = campus?.id || null;
    this.styleReady = false;

    if (wantEngine === 'mapbox') {
      window.mapboxgl.accessToken = cleanToken;
    }

    const origin = campus?.origin || { lng: 120.2828, lat: 14.8327 };
    const zoom = campus?.defaultZoom || 15.2;
    const style =
      wantEngine === 'mapbox'
        ? this.activeTheme === 'dark'
          ? MAPBOX_STYLE_DARK
          : MAPBOX_STYLE_LIGHT
        : getLibreStyle(this.activeTheme);

    this.map = new glLib.Map({
      container: this.container,
      style,
      center: [origin.lng, origin.lat],
      zoom,
      attributionControl: true,
      logoPosition: 'bottom-left',
    });

    this.map.on('style.load', () => {
      this.styleReady = true;
      this._ensureRouteLayers();
      this._applyRouteData();
    });

    this.map.on('click', (e) => {
      if (this.lastPayload?.pinDropMode && e.lngLat) {
        const pt = { lng: e.lngLat.lng, lat: e.lngLat.lat };
        this.updateDraftPin(pt);
        this.callbacks.onPinMove?.(pt);
      }
    });

    if (wantEngine === 'mapbox') {
      this.map.on('error', (evt) => {
        const status = evt?.error?.status;
        const msg = String(evt?.error?.message || '');
        if (status === 401 || status === 403 || /unauthorized|forbidden|access token/i.test(msg)) {
          // Graceful automatic fallback to MapLibre real map if token fails
          this.callbacks.onAuthError?.('Mapbox token rejected — fell back to free street map.');
          this.init('', this.activeTheme, this.lastPayload?.campus || campus);
          if (this.lastPayload) this.render(this.lastPayload);
        }
      });
    }

    return true;
  }

  setTheme(theme) {
    const nextTheme = theme === 'dark' ? 'dark' : 'light';
    if (!this.map || this.activeTheme === nextTheme) return;
    this.activeTheme = nextTheme;
    this.styleReady = false;
    const style =
      this.engine === 'mapbox'
        ? nextTheme === 'dark'
          ? MAPBOX_STYLE_DARK
          : MAPBOX_STYLE_LIGHT
        : getLibreStyle(nextTheme);
    this.map.setStyle(style);
  }

  _ensureRouteLayers() {
    if (!this.map || !this.styleReady) return;

    if (!this.map.getSource(ROUTE_SOURCE_ID)) {
      this.map.addSource(ROUTE_SOURCE_ID, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
    }

    if (!this.map.getLayer(ROUTE_CASING_LAYER)) {
      this.map.addLayer({
        id: ROUTE_CASING_LAYER,
        type: 'line',
        source: ROUTE_SOURCE_ID,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': this.activeTheme === 'dark' ? '#101A23' : '#FFFFFF',
          'line-width': 9,
          'line-opacity': 0.88,
        },
      });
    }

    if (!this.map.getLayer(ROUTE_ANTS_LAYER)) {
      this.map.addLayer({
        id: ROUTE_ANTS_LAYER,
        type: 'line',
        source: ROUTE_SOURCE_ID,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': this.currentRouteColor,
          'line-width': 4.5,
          'line-dasharray': [0, 4, 3],
        },
      });
    }

    this._startAntsAnimation();
  }

  _applyRouteData() {
    if (!this.map || !this.styleReady) return;
    const src = this.map.getSource(ROUTE_SOURCE_ID);
    if (!src) return;

    if (!this.currentRouteGeometry || this.lastPayload?.pinDropMode) {
      src.setData({ type: 'FeatureCollection', features: [] });
      return;
    }

    src.setData({
      type: 'Feature',
      properties: {},
      geometry: this.currentRouteGeometry,
    });

    if (this.map.getLayer(ROUTE_ANTS_LAYER)) {
      this.map.setPaintProperty(ROUTE_ANTS_LAYER, 'line-color', this.currentRouteColor);
    }
    if (this.map.getLayer(ROUTE_CASING_LAYER)) {
      this.map.setPaintProperty(
        ROUTE_CASING_LAYER,
        'line-color',
        this.activeTheme === 'dark' ? '#101A23' : '#FFFFFF'
      );
    }
  }

  _startAntsAnimation() {
    this._stopAntsAnimation();
    if (prefersReducedMotion() || !this.map) return;

    const tick = (timestamp) => {
      if (!this.map || !this.styleReady) return;
      if (timestamp - this.lastAntsTime >= 95) {
        this.lastAntsTime = timestamp;
        this.antsStep = (this.antsStep + 1) % DASH_SEQUENCE.length;
        if (this.map.getLayer(ROUTE_ANTS_LAYER)) {
          this.map.setPaintProperty(ROUTE_ANTS_LAYER, 'line-dasharray', DASH_SEQUENCE[this.antsStep]);
        }
      }
      this.antsRaf = requestAnimationFrame(tick);
    };

    this.antsRaf = requestAnimationFrame(tick);
  }

  _stopAntsAnimation() {
    if (this.antsRaf) {
      cancelAnimationFrame(this.antsRaf);
      this.antsRaf = null;
    }
  }

  _clearSpotMarkers() {
    for (const m of this.spotMarkers) m.remove();
    this.spotMarkers = [];
  }

  _clearRouteBadge() {
    if (this.routeBadgeMarker) {
      this.routeBadgeMarker.remove();
      this.routeBadgeMarker = null;
    }
  }

  render({ campus, evaluatedSpots, selectedSpotId, pinDropMode, draftPin, routeGeoJSON = null }) {
    this.lastPayload = { campus, evaluatedSpots, selectedSpotId, pinDropMode, draftPin };
    this.container.classList.toggle('is-picking', Boolean(pinDropMode));

    if (!this.map || !this.gl) return;

    if (campus && this.activeCampusId !== campus.id) {
      this.activeCampusId = campus.id;
      this.map.flyTo({
        center: [campus.origin.lng, campus.origin.lat],
        zoom: campus.defaultZoom || 15.2,
        duration: prefersReducedMotion() ? 0 : 900,
      });
    }

    // 1. Campus Gate Marker (outer root reserved strictly for MapLibre/Mapbox transform)
    if (this.campusMarker) this.campusMarker.remove();
    const campusRoot = document.createElement('div');
    campusRoot.className = 'mb-marker-root mb-marker-root--campus';
    campusRoot.innerHTML = `
      <div class="mb-campus-inner" aria-label="${escapeAttr(campus.name)} gate anchor">
        <span class="mb-campus-ring"></span>
        <span class="mb-campus-dot">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="#0d2538" aria-hidden="true">
            <path d="M12 4L3 9l9 5 9-5-9-5zm-5 7.5V15c0 1.8 10 1.8 10 0v-3.5l-5 2.8-5-2.8z"/>
          </svg>
        </span>
        <span class="mb-campus-label">${escapeAttr(campus.shortName)} Gate</span>
      </div>
    `;
    this.campusMarker = new this.gl.Marker({ element: campusRoot, anchor: 'center' })
      .setLngLat([campus.origin.lng, campus.origin.lat])
      .addTo(this.map);

    // 2. Spot Markers (outer root reserved strictly for MapLibre/Mapbox transform)
    this._clearSpotMarkers();
    const showAllLabels = evaluatedSpots.length <= 10;

    for (const { spot, evalResult } of evaluatedSpots) {
      if (typeof spot.lng !== 'number' || typeof spot.lat !== 'number') continue;
      const isSelected = spot.id === selectedSpotId;
      const cat = CATEGORY_COLOR_MAP.get(spot.category) || { color: '#1CB0F6' };
      const ringColor =
        evalResult.status === 'doable'
          ? '#58CC02'
          : evalResult.status === 'tight'
            ? '#FFC800'
            : evalResult.status === 'too-tight' || evalResult.status === 'closed'
              ? '#DC2626'
              : '#FFFFFF';

      const iconMarkup = CATEGORY_ICON_PATHS[spot.category] || CATEGORY_ICON_PATHS.Cafe;
      const root = document.createElement('div');
      root.className = `mb-marker-root ${isSelected ? 'mb-marker-root--selected' : ''}`;
      root.dataset.markerSpotId = spot.id;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mb-spot-btn ${isSelected ? 'is-selected' : ''}`;
      btn.setAttribute('aria-label', `${spot.name}, ${spot.category}, ${evalResult.badgeLabel}`);
      btn.innerHTML = `
        <span class="mb-pin-wrap">
          <svg viewBox="-22 -44 44 46" width="40" height="42" aria-hidden="true">
            <ellipse cx="0" cy="0" rx="9" ry="2.6" fill="rgba(14,34,52,0.28)" />
            <path d="M0 0 C-12 -12 -16 -20 -16 -26 A16 16 0 1 1 16 -26 C16 -20 12 -12 0 0 Z" fill="${cat.color}" stroke="${isSelected ? '#FFFFFF' : ringColor}" stroke-width="${isSelected ? 4 : 3}" />
            <g transform="translate(0, -26)">${iconMarkup}</g>
            ${spot.userAdded ? `<circle cx="12" cy="-37" r="6" fill="#FFC800" stroke="#FFFFFF" stroke-width="2" />` : ''}
          </svg>
        </span>
        ${isSelected || showAllLabels ? `<span class="mb-pin-label">${escapeAttr(spot.name.length > 20 ? spot.name.slice(0, 19) + '…' : spot.name)}</span>` : ''}
      `;

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!this.lastPayload?.pinDropMode) {
          this.callbacks.onSelectSpot?.(spot.id);
        }
      });

      root.appendChild(btn);

      const marker = new this.gl.Marker({ element: root, anchor: 'bottom' })
        .setLngLat([spot.lng, spot.lat])
        .addTo(this.map);

      this.spotMarkers.push(marker);
    }

    // 3. Route Line & Midpoint ETA Badge
    const selectedItem = evaluatedSpots.find((x) => x.spot.id === selectedSpotId) || null;
    this._clearRouteBadge();

    if (selectedItem && !pinDropMode) {
      const { spot, evalResult } = selectedItem;
      this.currentRouteColor = routeColorForStatus(evalResult.status);
      this.currentRouteGeometry = routeGeoJSON || {
        type: 'LineString',
        coordinates: [
          [campus.origin.lng, campus.origin.lat],
          [spot.lng, spot.lat],
        ],
      };
      this._applyRouteData();

      const coords = this.currentRouteGeometry.coordinates;
      const midCoord = coords[Math.floor(coords.length / 2)] || [
        (campus.origin.lng + spot.lng) / 2,
        (campus.origin.lat + spot.lat) / 2,
      ];
      const badgeRoot = document.createElement('div');
      badgeRoot.className = 'mb-marker-root mb-marker-root--badge';
      badgeRoot.innerHTML = `<div class="mb-route-badge">${escapeAttr(evalResult.route.etaThere)}m · ${escapeAttr(evalResult.route.distanceLabel)}</div>`;
      this.routeBadgeMarker = new this.gl.Marker({ element: badgeRoot, anchor: 'center' })
        .setLngLat(midCoord)
        .addTo(this.map);
    } else {
      this.currentRouteGeometry = null;
      this._applyRouteData();
    }

    // 4. Draggable Drop-Pin Marker (Step 1 Add Tambayan)
    if (pinDropMode && draftPin) {
      if (!this.dropMarker) {
        const dropRoot = document.createElement('div');
        dropRoot.className = 'mb-marker-root mb-marker-root--drop';
        dropRoot.innerHTML = `
          <div class="mb-drop-inner drop-pin-active">
            <svg viewBox="-26 -54 52 56" width="46" height="50" aria-hidden="true">
              <ellipse cx="0" cy="0" rx="11" ry="3.2" fill="rgba(28,176,246,0.34)" />
              <path d="M0 0 C-15 -14 -20 -24 -20 -31 A20 20 0 1 1 20 -31 C20 -24 15 -14 0 0 Z" fill="#1CB0F6" stroke="#FFFFFF" stroke-width="4" />
              <path d="M0 -39 v16 M-8 -31 h16" stroke="#0d2538" stroke-width="4" stroke-linecap="round" />
            </svg>
          </div>
        `;
        this.dropMarker = new this.gl.Marker({
          element: dropRoot,
          anchor: 'bottom',
          draggable: true,
        })
          .setLngLat([draftPin.lng, draftPin.lat])
          .addTo(this.map);

        this.dropMarker.on('dragend', () => {
          const ll = this.dropMarker.getLngLat();
          const pt = { lng: ll.lng, lat: ll.lat };
          this.callbacks.onPinMove?.(pt);
        });
      } else {
        this.dropMarker.setLngLat([draftPin.lng, draftPin.lat]);
      }
    } else if (this.dropMarker) {
      this.dropMarker.remove();
      this.dropMarker = null;
    }
  }

  setRouteGeometry(geometry, status = null) {
    if (status) this.currentRouteColor = routeColorForStatus(status);
    this.currentRouteGeometry = geometry;
    this._applyRouteData();

    if (this.routeBadgeMarker && geometry?.coordinates?.length) {
      const midCoord = geometry.coordinates[Math.floor(geometry.coordinates.length / 2)];
      this.routeBadgeMarker.setLngLat(midCoord);
    }
  }

  updateDraftPin(pin) {
    if (this.lastPayload) this.lastPayload.draftPin = pin;
    if (this.dropMarker && pin) {
      this.dropMarker.setLngLat([pin.lng, pin.lat]);
    }
  }

  zoomIn() {
    this.map?.zoomIn({ duration: prefersReducedMotion() ? 0 : 220 });
  }

  zoomOut() {
    this.map?.zoomOut({ duration: prefersReducedMotion() ? 0 : 220 });
  }

  recenter() {
    const campus = this.lastPayload?.campus;
    if (!this.map || !campus) return;
    this.map.flyTo({
      center: [campus.origin.lng, campus.origin.lat],
      zoom: campus.defaultZoom || 15.2,
      duration: prefersReducedMotion() ? 0 : 600,
    });
  }

  focusOnPoint(lng, lat) {
    if (!this.map) return;
    this.map.easeTo({
      center: [lng, lat],
      zoom: Math.max(this.map.getZoom(), 15.5),
      duration: prefersReducedMotion() ? 0 : 480,
    });
  }

  resize() {
    this.map?.resize();
  }

  destroy() {
    this._stopAntsAnimation();
    this._clearSpotMarkers();
    this._clearRouteBadge();
    if (this.campusMarker) {
      this.campusMarker.remove();
      this.campusMarker = null;
    }
    if (this.dropMarker) {
      this.dropMarker.remove();
      this.dropMarker = null;
    }
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
    this.styleReady = false;
    this.activeToken = '';
    this.engine = null;
    this.gl = null;
  }
}
