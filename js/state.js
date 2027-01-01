/* ============================================================================
   tambay. — Central State Store (localStorage synced) & spotsRepo Adapter Stub
   Never hardcodes API keys; stores user-provided Mapbox token in localStorage.
   ============================================================================ */

import {
  CAMPUSES,
  SEED_SPOTS,
  TRANSPORT_MODES,
  createStarterSpotsForCustomCampus,
} from './data.js';
import { computeGaps } from './schedule.js';

const STORAGE_KEY = 'tambay_state_v1';
const DEFAULT_CUSTOM_ORIGIN = { lng: 121.0244, lat: 14.5547 };

function isValidLngLat(obj) {
  return (
    obj &&
    typeof obj.lng === 'number' &&
    typeof obj.lat === 'number' &&
    Number.isFinite(obj.lng) &&
    Number.isFinite(obj.lat)
  );
}

function detectInitialTheme() {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

function getDefaultPersistedState() {
  return {
    theme: detectInitialTheme(),
    user: null,
    onboardingStep: 1,
    onboardingComplete: false,
    selectedCampusId: 'gordon-college',
    customSchools: [],
    transportModeId: 'walk',
    scheduleBlocks: [],
    selectedGapId: 'ALL',
    bufferMin: 12,
    userSpots: [],
    upvotes: {},
    reports: {},
    mapboxToken: '',
    soundEnabled: true,
  };
}

function loadPersistedState() {
  const defaults = getDefaultPersistedState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);

    // Gracefully migrate any legacy custom schools that used `{ x, y }`
    const customSchools = Array.isArray(parsed.customSchools)
      ? parsed.customSchools.map((school) =>
          isValidLngLat(school.origin)
            ? school
            : { ...school, origin: { ...DEFAULT_CUSTOM_ORIGIN }, defaultZoom: 15.0 }
        )
      : [];

    // Drop legacy userSpots lacking valid WGS84 coordinates so Mapbox never crashes
    // Backfill `addedBy` on any legacy persisted community spots
    const userSpots = Array.isArray(parsed.userSpots)
      ? parsed.userSpots
          .filter((s) => isValidLngLat(s))
          .map((s) => (s.userAdded && !s.addedBy ? { ...s, addedBy: 'Community Student' } : s))
      : [];

    // Normalize setup step to 1..3 (1=Campus, 2=Transport, 3=Schedule)
    // Legacy state stored 1=Login, 2=Campus, 3=Transport, 4=Schedule
    let onboardingStep = typeof parsed.onboardingStep === 'number' ? parsed.onboardingStep : 1;
    if (onboardingStep > 3) onboardingStep = 3;
    if (onboardingStep < 1) onboardingStep = 1;

    // Migrate removed transport modes ('tricycle', 'jeepney') to 'walk'
    const validTransportIds = ['walk', 'bike', 'car'];
    const transportModeId = validTransportIds.includes(parsed.transportModeId)
      ? parsed.transportModeId
      : 'walk';

    return {
      ...defaults,
      ...parsed,
      onboardingStep,
      transportModeId,
      customSchools,
      scheduleBlocks: Array.isArray(parsed.scheduleBlocks) ? parsed.scheduleBlocks : [],
      userSpots,
      upvotes: parsed.upvotes && typeof parsed.upvotes === 'object' ? parsed.upvotes : {},
      reports: parsed.reports && typeof parsed.reports === 'object' ? parsed.reports : {},
      mapboxToken: typeof parsed.mapboxToken === 'string' ? parsed.mapboxToken : '',
    };
  } catch (err) {
    return defaults;
  }
}

export const state = {
  ...loadPersistedState(),

  // Ephemeral UI state (not persisted)
  schoolSearch: '',
  schoolRegion: 'All',
  activeCategory: 'All',
  userAddedOnly: false,
  activeTags: [],
  selectedSpotId: null,
  detailOpen: false,
  detailDetent: 'half', // 'peek' | 'half' | 'full' (mobile resizable sheet)
  drawerCollapsed: false,
  pinDropMode: false,
  draftPin: null, // { lng, lat }
  scheduleSubView: 'upload',
  schedulePreviewMode: 'timeline',
  scanPreviewUrl: null,
  editingBlockId: null,
  mapboxAuthError: null,
};

export function persistState() {
  try {
    const payload = {
      theme: state.theme,
      user: state.user,
      onboardingStep: state.onboardingStep,
      onboardingComplete: state.onboardingComplete,
      selectedCampusId: state.selectedCampusId,
      customSchools: state.customSchools,
      transportModeId: state.transportModeId,
      scheduleBlocks: state.scheduleBlocks,
      selectedGapId: state.selectedGapId,
      bufferMin: state.bufferMin,
      userSpots: state.userSpots,
      upvotes: state.upvotes,
      reports: state.reports,
      mapboxToken: state.mapboxToken,
      soundEnabled: state.soundEnabled,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    // Ignore quota / privacy mode errors gracefully
  }
}

export function getMapboxToken() {
  const runtimeCfg =
    typeof window !== 'undefined' && window.TAMBAY_CONFIG?.mapboxToken
      ? window.TAMBAY_CONFIG.mapboxToken
      : '';
  return (runtimeCfg || state.mapboxToken || '').trim();
}

export function setMapboxToken(token) {
  state.mapboxToken = String(token || '').trim();
  state.mapboxAuthError = null;
  persistState();
}

export function setTheme(theme) {
  state.theme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', state.theme);
  persistState();
}

export function toggleTheme() {
  setTheme(state.theme === 'dark' ? 'light' : 'dark');
  return state.theme;
}

export function setSoundEnabled(enabled) {
  state.soundEnabled = Boolean(enabled);
  persistState();
  return state.soundEnabled;
}

export function toggleSound() {
  return setSoundEnabled(!state.soundEnabled);
}

export function setUser(user) {
  state.user = user || null;
  persistState();
  return state.user;
}

export function updateUserProfile({ name, email = '' }) {
  const cleanName = String(name || '').trim() || 'Student';
  const cleanEmail = String(email || '').trim();
  state.user = {
    ...(state.user || {}),
    name: cleanName,
    email: cleanEmail,
    isGuest: false,
  };
  persistState();
  return state.user;
}

export function signOutUser() {
  state.user = null;
  state.onboardingComplete = false;
  state.onboardingStep = 1;
  persistState();
}

export function getAllCampuses() {
  return [...CAMPUSES, ...state.customSchools];
}

export function getSelectedCampus() {
  const all = getAllCampuses();
  return all.find((c) => c.id === state.selectedCampusId) || CAMPUSES[0];
}

export function getSelectedTransportMode() {
  return TRANSPORT_MODES.find((m) => m.id === state.transportModeId) || TRANSPORT_MODES[0];
}

export function getAllGaps() {
  return computeGaps(state.scheduleBlocks);
}

export function getSelectedGap() {
  if (!state.selectedGapId || state.selectedGapId === 'ALL') return null;
  const gaps = getAllGaps();
  return gaps.find((g) => g.id === state.selectedGapId) || null;
}

export function ensureValidSelectedGap() {
  const gaps = getAllGaps();
  if (state.selectedGapId === 'ALL') return;
  if (!gaps.some((g) => g.id === state.selectedGapId)) {
    state.selectedGapId = gaps.length ? gaps[0].id : 'ALL';
    persistState();
  }
}

export function addCustomSchool({ name, city, region = 'Custom Region', origin = DEFAULT_CUSTOM_ORIGIN }) {
  const cleanName = name.trim();
  const cleanCity = city.trim();
  const id = `custom-${Date.now().toString(36)}`;
  const words = cleanName.split(/\s+/).filter(Boolean);
  const shortName =
    words.length >= 2
      ? words.map((w) => w[0].toUpperCase()).join('').slice(0, 4)
      : cleanName.slice(0, 8);

  const validOrigin = isValidLngLat(origin) ? origin : { ...DEFAULT_CUSTOM_ORIGIN };

  const school = {
    id,
    name: cleanName,
    shortName,
    city: cleanCity,
    region,
    gateLabel: 'Main Gate',
    isCustom: true,
    origin: validOrigin,
    defaultZoom: 15.0,
  };

  state.customSchools.push(school);
  state.selectedCampusId = school.id;

  const starters = createStarterSpotsForCustomCampus(school.id, cleanName, validOrigin);
  state.userSpots.push(...starters);

  persistState();
  return school;
}

/**
 * Clean repository adapter stub for tambayan spots, upvotes, and reports.
 */
export const spotsRepo = {
  listByCampus(campusId) {
    const seeded = SEED_SPOTS.filter((s) => s.campusId === campusId);
    const custom = state.userSpots.filter((s) => s.campusId === campusId);
    return [...custom, ...seeded];
  },

  getById(spotId) {
    return (
      state.userSpots.find((s) => s.id === spotId) ||
      SEED_SPOTS.find((s) => s.id === spotId) ||
      null
    );
  },

  add(newSpotData) {
    const defaultAuthor = state.user?.name ? state.user.name : 'Student';
    const spot = {
      id: `user-${Date.now().toString(36)}`,
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      upvotes: 0,
      userAdded: true,
      addedBy: newSpotData.addedBy || defaultAuthor,
      createdAt: new Date().toISOString(),
      ...newSpotData,
    };
    state.userSpots.unshift(spot);
    state.upvotes[spot.id] = true;
    persistState();
    return spot;
  },

  isUpvoted(spotId) {
    return Boolean(state.upvotes[spotId]);
  },

  getUpvoteCount(spot) {
    const base = typeof spot.upvotes === 'number' ? spot.upvotes : 0;
    return base + (this.isUpvoted(spot.id) ? 1 : 0);
  },

  toggleUpvote(spotId) {
    const next = !state.upvotes[spotId];
    if (next) {
      state.upvotes[spotId] = true;
    } else {
      delete state.upvotes[spotId];
    }
    persistState();
    return next;
  },

  addReport(spotId, { reason, note = '' }) {
    if (!state.reports[spotId]) state.reports[spotId] = [];
    const entry = {
      reason,
      note: note.trim(),
      createdAt: new Date().toISOString(),
    };
    state.reports[spotId].push(entry);
    persistState();
    return entry;
  },

  getReports(spotId) {
    return state.reports[spotId] || [];
  },

  isReported(spotId) {
    return Boolean(state.reports[spotId] && state.reports[spotId].length > 0);
  },
};
