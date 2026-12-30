/* ============================================================================
   tambay. — Real Mapbox GL JS Map Engine
   Styles: streets-v12 (Light) & dark-v11 (Dark), custom HTML markers,
   animated GeoJSON marching-ants routes, draggable drop-pin picker.
   ============================================================================ */

import { CATEGORIES } from './data.js';
import { haversineKm } from './schedule.js';

const DUPLICATE_THRESHOLD_KM = 0.09; // 90 m
const ROUTE_SOURCE_ID = 'tambay-route';
const ROUTE_CASING_LAYER = 'tambay-route-casing';
const ROUTE_ANTS_LAYER = 'tambay-route-ants';

const STYLE_LIGHT = 'mapbox://styles/mapbox/streets-v12';
const STYLE_DARK = 'mapbox://styles/mapbox/dark-v11';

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
  if (status === 'too-tight' || status === 'closed') return '#FF4B4B';
  return '#1CB0F6';
}

export class TambayMap {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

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

  init(token, theme = 'light', campus = null) {
    const cleanToken = String(token || '').trim();
    if (!cleanToken) return false;
    if (!window.mapboxgl) {
      this.callbacks.onAuthError?.('Mapbox GL JS library failed to load. Check your internet connection.');
      return false;
    }

    // Re-use if already initialized with same token
    if (this.map && this.activeToken === cleanToken) {
      if (this.activeTheme !== theme) this.setTheme(theme);
      return true;
    }

    this.destroy();
    this.activeToken = cleanToken;
    this.activeTheme = theme === 'dark' ? 'dark' : 'light';
    this.activeCampusId = campus?.id || null;
    this.styleReady = false;

    window.mapboxgl.accessToken = cleanToken;

    const origin = campus?.origin || { lng: 120.2828, lat: 14.8327 };
    const zoom = campus?.defaultZoom || 15.2;

    this.map = new window.mapboxgl.Map({
      container: this.container,
      style: this.activeTheme === 'dark' ? STYLE_DARK : STYLE_LIGHT,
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

    this.map.on('error', (evt) => {
      const status = evt?.error?.status;
      const msg = String(evt?.error?.message || '');
      if (status === 401 || status === 403 || /unauthorized|forbidden|access token/i.test(msg)) {
        this.callbacks.onAuthError?.('Invalid or unauthorized Mapbox token. Please check your public pk.… token.');
      }
    });

    return true;
  }

  setTheme(theme) {
    const nextTheme = theme === 'dark' ? 'dark' : 'light';
    if (!this.map || this.activeTheme === nextTheme) return;
    this.activeTheme = nextTheme;
    this.styleReady = false;
    this.map.setStyle(nextTheme === 'dark' ? STYLE_DARK : STYLE_LIGHT);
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
          'line-opacity': 0.85,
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
      if (timestamp - this.lastAntsTime >= 90) {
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

    if (!this.map) return;

    // Fly cleanly when campus switches
    if (campus && this.activeCampusId !== campus.id) {
      this.activeCampusId = campus.id;
      this.map.flyTo({
        center: [campus.origin.lng, campus.origin.lat],
        zoom: campus.defaultZoom || 15.2,
        duration: prefersReducedMotion() ? 0 : 900,
      });
    }

    // 1. Campus Gate Marker
    if (this.campusMarker) this.campusMarker.remove();
    const campusEl = document.createElement('div');
    campusEl.className = 'mb-campus-marker';
    campusEl.setAttribute('aria-label', `${campus.name} gate anchor`);
    campusEl.innerHTML = `
      <span class="mb-campus-ring"></span>
      <span class="mb-campus-dot">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="#FFFFFF" aria-hidden="true">
          <path d="M12 4L3 9l9 5 9-5-9-5zm-5 7.5V15c0 1.8 10 1.8 10 0v-3.5l-5 2.8-5-2.8z"/>
        </svg>
      </span>
      <span class="mb-campus-label">${escapeAttr(campus.shortName)} Gate</span>
    `;
    this.campusMarker = new window.mapboxgl.Marker({ element: campusEl, anchor: 'center' })
      .setLngLat([campus.origin.lng, campus.origin.lat])
      .addTo(this.map);

    // 2. Spot Markers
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
              ? '#FF4B4B'
              : '#FFFFFF';

      const iconMarkup = CATEGORY_ICON_PATHS[spot.category] || CATEGORY_ICON_PATHS.Cafe;
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `mb-spot-marker ${isSelected ? 'is-selected' : ''}`;
      el.setAttribute('aria-label', `${spot.name}, ${spot.category}, ${evalResult.badgeLabel}`);
      el.innerHTML = `
        <span class="mb-pin-wrap">
          <svg viewBox="-22 -44 44 50" width="40" height="44" aria-hidden="true">
            <ellipse cx="0" cy="3" rx="10" ry="3.5" fill="rgba(14,34,52,0.28)" />
            <path d="M0 2 C-12 -10 -16 -18 -16 -24 A16 16 0 1 1 16 -24 C16 -18 12 -10 0 2 Z" fill="${cat.color}" stroke="${isSelected ? '#FFFFFF' : ringColor}" stroke-width="${isSelected ? 4 : 3}" />
            <g transform="translate(0, -24)">${iconMarkup}</g>
            ${spot.userAdded ? `<circle cx="12" cy="-35" r="6" fill="#FFC800" stroke="#FFFFFF" stroke-width="2" />` : ''}
          </svg>
        </span>
        ${isSelected || showAllLabels ? `<span class="mb-pin-label">${escapeAttr(spot.name.length > 20 ? spot.name.slice(0, 19) + '…' : spot.name)}</span>` : ''}
      `;

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!this.lastPayload?.pinDropMode) {
          this.callbacks.onSelectSpot?.(spot.id);
        }
      });

      const marker = new window.mapboxgl.Marker({ element: el, anchor: 'bottom' })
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

      // Place midpoint ETA badge along the active route
      const coords = this.currentRouteGeometry.coordinates;
      const midCoord = coords[Math.floor(coords.length / 2)] || [
        (campus.origin.lng + spot.lng) / 2,
        (campus.origin.lat + spot.lat) / 2,
      ];
      const badgeEl = document.createElement('div');
      badgeEl.className = 'mb-route-badge';
      badgeEl.textContent = `${evalResult.route.etaThere}m · ${evalResult.route.distanceLabel}`;
      this.routeBadgeMarker = new window.mapboxgl.Marker({ element: badgeEl, anchor: 'center' })
        .setLngLat(midCoord)
        .addTo(this.map);
    } else {
      this.currentRouteGeometry = null;
      this._applyRouteData();
    }

    // 4. Draggable Drop-Pin Marker (Step 1 Add Tambayan)
    if (pinDropMode && draftPin) {
      if (!this.dropMarker) {
        const dropEl = document.createElement('div');
        dropEl.className = 'mb-drop-pin drop-pin-active';
        dropEl.innerHTML = `
          <svg viewBox="-26 -54 52 60" width="46" height="54" aria-hidden="true">
            <ellipse cx="0" cy="3" rx="12" ry="4.5" fill="rgba(28,176,246,0.34)" />
            <path d="M0 2 C-15 -14 -20 -24 -20 -31 A20 20 0 1 1 20 -31 C20 -24 15 -14 0 2 Z" fill="#1CB0F6" stroke="#FFFFFF" stroke-width="4" />
            <path d="M0 -39 v16 M-8 -31 h16" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" />
          </svg>
        `;
        this.dropMarker = new window.mapboxgl.Marker({
          element: dropEl,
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

  /** Updates the marching-ants line geometry after Mapbox Directions responds. */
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
  }
}
