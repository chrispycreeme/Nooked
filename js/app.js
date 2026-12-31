/* ============================================================================
   tambay. — Main App Controller, View Router, Onboarding, Filters & Actions
   ============================================================================ */

import {
  ALL_TAGS,
  CATEGORIES,
  DAYS_ORDER,
  REPORT_REASONS,
  SCAN_MESSAGES,
  TRANSPORT_MODES,
} from './data.js';
import {
  renderCampusArt,
  renderCategoryBanner,
  renderIcon,
  renderTambi,
  renderTransportArt,
} from './mascot.js';
import {
  computeGaps,
  evaluateSpotForGap,
  extractScheduleWithAI,
  fetchMapboxRoute,
  formatDuration,
  formatScheduleAsNemotronJSON,
  formatTime12h,
  getRouteEstimate,
  sortBlocks,
} from './schedule.js';
import {
  addCustomSchool,
  ensureValidSelectedGap,
  getAllCampuses,
  getAllGaps,
  getMapboxToken,
  getSelectedCampus,
  getSelectedGap,
  getSelectedTransportMode,
  persistState,
  setMapboxToken,
  signOutUser,
  spotsRepo,
  state,
  toggleSound,
  toggleTheme,
  updateUserProfile,
} from './state.js';
import { TambayMap, checkDuplicateProximity } from './map.js';
import { sound } from './sound.js';

/* ---------------- Dev Mode Detection ---------------- */
const IS_DEV = new URLSearchParams(window.location.search).get('dev') === '1';

/* ---------------- Utilities ---------------- */

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

/* ---------------- Toast Notifications ---------------- */

function showToast(message, variant = 'default', durationMs = 3000) {
  const region = document.getElementById('toast-region');
  if (!region) return;
  const el = document.createElement('div');
  el.className = `toast ${variant !== 'default' ? `toast--${variant}` : ''}`;
  el.textContent = message;
  region.appendChild(el);

  window.setTimeout(() => {
    el.remove();
  }, durationMs);
}

/* ---------------- Confetti Burst ---------------- */

let confettiRaf = null;
function launchConfetti(anchorEl = null) {
  if (prefersReducedMotion()) return;
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Localize brief burst around the success banner / anchor element so it never covers the schedule
  const rect = anchorEl ? anchorEl.getBoundingClientRect() : null;
  const originX = rect ? rect.left + rect.width * 0.5 : window.innerWidth * 0.5;
  const originY = rect ? rect.top + rect.height * 0.5 : window.innerHeight * 0.25;
  const count = rect ? 36 : 52;

  const colors = ['#1CB0F6', '#58CC02', '#FFC800', '#EF4444', '#A560E8', '#39BEFF'];
  const pieces = Array.from({ length: count }, (_, i) => ({
    x: originX + (Math.random() - 0.5) * (rect ? Math.min(220, rect.width * 0.65) : 160),
    y: originY + (Math.random() - 0.5) * 18,
    vx: (Math.random() - 0.5) * 8.5,
    vy: -4.2 - Math.random() * 5.2,
    size: 5 + Math.random() * 5,
    color: colors[i % colors.length],
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.24,
    alpha: 1,
  }));

  if (confettiRaf) cancelAnimationFrame(confettiRaf);
  const start = performance.now();

  function tick(now) {
    const elapsed = now - start;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    let alive = 0;
    for (const p of pieces) {
      p.vy += 0.26;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      if (elapsed > 520) p.alpha = Math.max(0, 1 - (elapsed - 520) / 480);
      if (p.alpha > 0.02 && elapsed < 1050) alive++;

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
      ctx.restore();
    }

    if (alive > 0) {
      confettiRaf = requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      confettiRaf = null;
    }
  }

  confettiRaf = requestAnimationFrame(tick);
}

/* ---------------- Theme Toggles ---------------- */

function syncThemeButtons() {
  const isDark = state.theme === 'dark';
  const icon = isDark ? renderIcon('sun') : renderIcon('moon');
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  document.querySelectorAll('[data-action="toggle-theme"]').forEach((btn) => {
    btn.innerHTML = icon;
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
  });
}

function syncSoundButtons() {
  const enabled = Boolean(state.soundEnabled);
  const icon = enabled ? renderIcon('volumeOn') : renderIcon('volumeOff');
  const label = enabled ? 'Mute sound effects' : 'Unmute sound effects';

  document.querySelectorAll('[data-action="toggle-sound"]').forEach((btn) => {
    btn.innerHTML = icon;
    btn.classList.toggle('is-muted', !enabled);
    btn.setAttribute('aria-pressed', String(enabled));
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
  });
}

function getUserInitial() {
  const name = state.user?.name?.trim();
  if (!name || state.user?.isGuest) return '';
  return name[0].toUpperCase();
}

function syncAccountButtons() {
  const initial = getUserInitial();
  const label = state.user
    ? state.user.isGuest
      ? 'Account settings (Guest)'
      : `Account settings (${state.user.name})`
    : 'Account settings';

  document.querySelectorAll('[data-action="open-account"]').forEach((btn) => {
    btn.innerHTML = initial ? esc(initial) : renderIcon('user');
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
  });
}

/* ---------------- Modal Controller ---------------- */

let activeModal = null;
let previouslyFocusedEl = null;

function openModal(html, kind = 'generic') {
  activeModal = kind;
  previouslyFocusedEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const backdrop = document.getElementById('modal-backdrop');
  const dialog = document.getElementById('modal-dialog');
  dialog.innerHTML = html;
  backdrop.classList.remove('hidden');
  backdrop.setAttribute('aria-hidden', 'false');

  // Focus first interactive element inside modal
  const firstInput = dialog.querySelector('input, textarea, select, button');
  if (firstInput) firstInput.focus();
}

function closeModal() {
  activeModal = null;
  const backdrop = document.getElementById('modal-backdrop');
  const dialog = document.getElementById('modal-dialog');
  backdrop.classList.add('hidden');
  backdrop.setAttribute('aria-hidden', 'true');
  dialog.innerHTML = '';

  if (previouslyFocusedEl && document.contains(previouslyFocusedEl)) {
    previouslyFocusedEl.focus();
  }
  previouslyFocusedEl = null;
}

/* ---------------- DOM References ---------------- */

const onboardingView = document.getElementById('onboarding-view');
const onboardingContent = document.getElementById('onboarding-content');
const obBackBtn = document.getElementById('ob-back-btn');
const obProgressFill = document.getElementById('ob-progress-fill');
const obProgressBar = document.getElementById('ob-progressbar');
const obStepLabel = document.getElementById('ob-step-label');

const mapView = document.getElementById('map-view');
const mapHeader = document.getElementById('map-header');
const areaDrawer = document.getElementById('area-drawer');
const drawerFilters = document.getElementById('drawer-filters');
const spotsListEl = document.getElementById('spots-list');
const drawerCountPill = document.getElementById('drawer-count-pill');
const sheetPeekTitle = document.getElementById('sheet-peek-title');
const sheetPeekAction = document.getElementById('sheet-peek-action');
const mobileSheetToggle = document.getElementById('mobile-sheet-toggle');
const desktopCollapseBtn = document.getElementById('desktop-collapse-btn');
const showSpotsPill = document.getElementById('show-spots-pill');
const pinDropBanner = document.getElementById('pin-drop-banner');
const mapRouteChip = document.getElementById('map-route-chip');
const mapSelectedPreview = document.getElementById('map-selected-preview');
const detailSheet = document.getElementById('detail-sheet');
const mapboxTokenOverlay = document.getElementById('mapbox-token-overlay');

let scanTimer = null;
let lastScanFile = null;
let routeFetchSeq = 0;
let lastDupWarnState = false;

/* ---------------- Mapbox Map Instance ---------------- */

const mapInstance = new TambayMap(document.getElementById('map-viewport'), {
  onSelectSpot: (spotId) => {
    sound.play('select');
    if (!state.detailOpen) state.detailDetent = 'half';
    state.selectedSpotId = spotId;
    state.detailOpen = true;
    renderMapWorkspace();
    // Scroll the corresponding list card smoothly into view
    const card = spotsListEl.querySelector(`[data-card-spot-id="${CSS.escape(spotId)}"]`);
    if (card) card.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
  },
  onPinMove: (pt) => {
    state.draftPin = pt;
    mapInstance.updateDraftPin(pt);
    sound.play('drop');
    renderPinDropBanner();
  },
  onAuthError: (msg) => {
    showToast(msg, 'warn', 4000);
  },
});

function renderMapboxTokenOverlay() {
  // Never block students with a developer token screen.
  // Dev token configuration lives behind the ?dev=1 gear/key button.
  if (!mapboxTokenOverlay) return;
  mapboxTokenOverlay.classList.add('hidden');
  mapboxTokenOverlay.innerHTML = '';
}

function openMapboxTokenModal() {
  const token = getMapboxToken();
  openModal(
    `
      <div class="modal-head">
        <h2 class="modal-title" id="modal-title">Mapbox Settings</h2>
        <button type="button" class="icon-btn icon-btn--ghost" data-close-modal aria-label="Close">${renderIcon('x')}</button>
      </div>
      <form id="mb-settings-form" class="modal-body">
        <p style="font-size:0.88rem;font-weight:700;color:var(--text-secondary);">
          Update or clear your Mapbox public token (<code>pk.…</code>). Stored only in your browser's <code>localStorage</code>.
        </p>
        <div class="field">
          <label class="field-label" for="mb-settings-input">Access Token</label>
          <input id="mb-settings-input" class="input" type="password" autocomplete="off" placeholder="pk.eyJ1Ijo..." value="${esc(token)}">
        </div>
        <div class="modal-actions">
          ${token ? `<button type="button" class="btn btn--danger" id="mb-clear-token-btn">Clear</button>` : `<button type="button" class="btn btn--secondary" data-close-modal>Cancel</button>`}
          <button type="submit" class="btn btn--primary">Save Token</button>
        </div>
      </form>
    `,
    'mapbox-token'
  );

  document.getElementById('mb-clear-token-btn')?.addEventListener('click', () => {
    setMapboxToken('');
    mapInstance.destroy();
    closeModal();
    renderMapWorkspace();
    showToast('Mapbox token cleared.');
  });

  document.getElementById('mb-settings-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const next = document.getElementById('mb-settings-input').value.trim();
    setMapboxToken(next);
    if (!next) mapInstance.destroy();
    if (next) sound.play('success');
    closeModal();
    renderMapWorkspace();
    showToast(next ? 'Mapbox token updated!' : 'Mapbox token cleared.', next ? 'success' : 'default');
  });
}

function scheduleMapResize() {
  mapInstance.resize();
  window.setTimeout(() => mapInstance.resize(), 280);
}

/* ---------------- View Routing ---------------- */

function renderApp() {
  syncThemeButtons();
  syncSoundButtons();
  syncAccountButtons();
  if (state.onboardingComplete) {
    onboardingView.classList.add('hidden');
    mapView.classList.remove('hidden');
    ensureValidSelectedGap();
    renderMapWorkspace();
  } else {
    mapView.classList.add('hidden');
    onboardingView.classList.remove('hidden');
    renderOnboarding();
  }
}

function goToOnboardingStep(step) {
  stopScanTimer();
  state.onboardingStep = Math.max(1, Math.min(3, step));
  state.onboardingComplete = false;
  persistState();
  renderApp();
}

function goToLoginPage() {
  stopScanTimer();
  window.location.href = `login.html${window.location.search}`;
}

function finishOnboarding({ skipSchedule = false } = {}) {
  stopScanTimer();
  if (skipSchedule && state.scheduleBlocks.length === 0) {
    state.selectedGapId = 'ALL';
  } else {
    const gaps = getAllGaps();
    if (gaps.length && (!state.selectedGapId || state.selectedGapId === 'ALL')) {
      state.selectedGapId = gaps[0].id;
    }
  }
  state.onboardingComplete = true;
  state.selectedSpotId = null;
  state.detailOpen = false;
  persistState();
  renderApp();
}

/* ============================================================================
   MAIN SETUP FLOW (Steps 1–3: Campus › Transport › Schedule)
   Login lives on its own standalone page: login.html
   ============================================================================ */

function renderOnboarding() {
  const step = Math.max(1, Math.min(3, state.onboardingStep));
  state.onboardingStep = step;
  const progressWrap = document.getElementById('ob-progress-wrap');
  progressWrap.classList.remove('is-invisible');

  const pct =
    step === 1
      ? 33
      : step === 2
        ? 66
        : state.scheduleSubView === 'scanning'
          ? 88
          : state.scheduleSubView === 'confirm'
            ? 96
            : 78;
  obProgressFill.style.width = `${pct}%`;
  obProgressBar.setAttribute('aria-valuenow', String(pct));
  obStepLabel.textContent = `${step} / 3`;

  obBackBtn.innerHTML = renderIcon('back');
  obBackBtn.classList.remove('is-invisible');
  obBackBtn.setAttribute('aria-label', step === 1 ? 'Back to sign in' : 'Go back');
  obBackBtn.setAttribute('title', step === 1 ? 'Back to sign in' : 'Go back');

  if (step === 1) renderSchoolStep();
  else if (step === 2) renderTransportStep();
  else renderScheduleStep();
}

/* -------- Step 2: Searchable Choose School -------- */
function getFilteredCampuses() {
  const all = getAllCampuses();
  const q = state.schoolSearch.trim().toLowerCase();
  const region = state.schoolRegion;

  return all.filter((c) => {
    const regionOk = region === 'All' || c.region === region;
    if (!regionOk) return false;
    if (!q) return true;
    const hay = `${c.name} ${c.shortName} ${c.city} ${c.region}`.toLowerCase();
    return hay.includes(q);
  });
}

function renderSchoolResultsArea() {
  const grid = onboardingContent.querySelector('#campus-grid');
  const meta = onboardingContent.querySelector('#school-result-meta');
  const clearBtn = onboardingContent.querySelector('#school-clear-btn');
  const emptyWrap = onboardingContent.querySelector('#school-empty-wrap');
  const continueBtn = onboardingContent.querySelector('#school-continue-btn');
  if (!grid || !meta) return;

  const all = getAllCampuses();
  const filtered = getFilteredCampuses();

  meta.textContent = `Showing ${filtered.length} of ${all.length} campuses`;
  clearBtn.classList.toggle('hidden', !state.schoolSearch);

  if (filtered.length === 0) {
    grid.classList.add('hidden');
    emptyWrap.classList.remove('hidden');
    emptyWrap.innerHTML = `
      <div class="empty-state">
        <div class="tambi-wrap">${renderTambi('search')}</div>
        <h3>No campuses match "${esc(state.schoolSearch)}"</h3>
        <p>Try a shorter acronym (like UP, UST, GC), clear the region filter, or add your own school for this demo.</p>
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;">
          <button type="button" class="btn btn--secondary" id="empty-clear-school">Clear search</button>
          <button type="button" class="btn btn--primary" id="open-custom-school-btn">${renderIcon('plus')} Add my school (demo)</button>
        </div>
      </div>
    `;
    emptyWrap.querySelector('#empty-clear-school')?.addEventListener('click', () => {
      state.schoolSearch = '';
      state.schoolRegion = 'All';
      const input = onboardingContent.querySelector('#school-search-input');
      if (input) input.value = '';
      renderSchoolStepRegionChips();
      renderSchoolResultsArea();
    });
    emptyWrap.querySelector('#open-custom-school-btn')?.addEventListener('click', openCustomSchoolModal);
  } else {
    emptyWrap.classList.add('hidden');
    grid.classList.remove('hidden');
    grid.innerHTML = filtered
      .map((campus) => {
        const selected = campus.id === state.selectedCampusId;
        return `
          <button
            type="button"
            class="choice-card choice-card--school ${selected ? 'is-selected' : ''}"
            data-campus-id="${esc(campus.id)}"
            aria-pressed="${selected}"
          >
            <div class="campus-art">${renderCampusArt(campus.id)}</div>
            <div class="campus-info">
              <span class="campus-short-badge">${esc(campus.shortName)} · ${esc(campus.region)}</span>
              <div class="campus-name">${esc(campus.name)}</div>
              <div class="campus-location">${esc(campus.city)}${campus.isCustom ? ' · Custom' : ''}</div>
            </div>
            <span class="selected-check" aria-hidden="true">${renderIcon('check')}</span>
          </button>
        `;
      })
      .join('');

    grid.querySelectorAll('[data-campus-id]').forEach((card) => {
      card.addEventListener('click', () => {
        sound.play('select');
        state.selectedCampusId = card.getAttribute('data-campus-id');
        state.selectedSpotId = null;
        persistState();
        renderSchoolResultsArea();
      });
    });
  }

  if (continueBtn) {
    continueBtn.disabled = !state.selectedCampusId;
  }

  const selMeta = onboardingContent.querySelector('#selected-school-meta');
  if (selMeta) {
    const picked = getSelectedCampus();
    selMeta.innerHTML = picked ? `Selected: <strong>${esc(picked.name)}</strong>` : 'No campus selected';
  }
}

function renderSchoolStepRegionChips() {
  const wrap = onboardingContent.querySelector('#region-chips');
  if (!wrap) return;
  const regions = ['All', ...new Set(getAllCampuses().map((c) => c.region))];
  wrap.innerHTML = regions
    .map(
      (r) =>
        `<button type="button" class="chip ${state.schoolRegion === r ? 'is-active' : ''}" data-region="${esc(r)}">${esc(r)}</button>`
    )
    .join('');

  wrap.querySelectorAll('[data-region]').forEach((chip) => {
    chip.addEventListener('click', () => {
      sound.play('press');
      state.schoolRegion = chip.getAttribute('data-region');
      renderSchoolStepRegionChips();
      renderSchoolResultsArea();
    });
  });
}

function renderSchoolStep() {
  onboardingContent.innerHTML = `
    <div class="ob-step-head">
      <h1 class="ob-title">Choose your campus</h1>
      <p class="ob-subtitle">Pick where your classes are so we can map nearby tambayans.</p>
    </div>

    <div class="school-toolbar">
      <div class="search-wrap">
        <span class="search-icon">${renderIcon('search')}</span>
        <input
          type="search"
          id="school-search-input"
          class="input"
          placeholder="School or city"
          value="${esc(state.schoolSearch)}"
          aria-label="Search Philippine campuses"
        >
        <button
          type="button"
          id="school-clear-btn"
          class="search-clear-btn ${state.schoolSearch ? '' : 'hidden'}"
          aria-label="Clear search"
          title="Clear search (Esc)"
        >×</button>
      </div>

      <div id="region-chips" class="chip-scroll" role="group" aria-label="Filter campuses by region"></div>

      <div class="result-meta">
        <span id="school-result-meta"></span>
        <button type="button" class="btn btn--ghost btn--sm" id="inline-add-school-btn" style="min-height:32px;">
          ${renderIcon('plus')} Add my school (demo)
        </button>
      </div>
    </div>

    <div id="campus-grid" class="campus-grid"></div>
    <div id="school-empty-wrap" class="hidden"></div>

    <div class="ob-footer-bar">
      <span class="ob-footer-meta" id="selected-school-meta"></span>
      <button type="button" class="btn btn--primary btn--lg" id="school-continue-btn">Continue</button>
    </div>
  `;

  const searchInput = onboardingContent.querySelector('#school-search-input');
  searchInput.addEventListener('input', (e) => {
    state.schoolSearch = e.target.value;
    renderSchoolResultsArea();
  });

  onboardingContent.querySelector('#school-clear-btn').addEventListener('click', () => {
    state.schoolSearch = '';
    searchInput.value = '';
    renderSchoolResultsArea();
    searchInput.focus();
  });

  onboardingContent.querySelector('#inline-add-school-btn').addEventListener('click', () => {
    sound.play('open');
    openCustomSchoolModal();
  });
  onboardingContent.querySelector('#school-continue-btn').addEventListener('click', () => {
    sound.play('press');
    persistState();
    goToOnboardingStep(2);
  });

  renderSchoolStepRegionChips();
  renderSchoolResultsArea();
}

function openCustomSchoolModal() {
  openModal(
    `
      <div class="modal-head">
        <h2 class="modal-title" id="modal-title">Add your school (demo)</h2>
        <button type="button" class="icon-btn icon-btn--ghost" data-close-modal aria-label="Close">${renderIcon('x')}</button>
      </div>
      <form id="custom-school-form" class="modal-body">
        <p style="font-size:0.88rem;font-weight:700;color:var(--text-secondary);">
          Not listed yet? Add a custom campus stored locally in your browser so you can keep exploring.
        </p>
        <div class="field">
          <label class="field-label" for="cs-name">School Name</label>
          <input id="cs-name" class="input" type="text" required placeholder="e.g. Bataan Peninsula State University" value="${esc(state.schoolSearch)}">
        </div>
        <div class="field">
          <label class="field-label" for="cs-city">City / Municipality</label>
          <input id="cs-city" class="input" type="text" required placeholder="e.g. Balanga City">
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn--secondary" data-close-modal>Cancel</button>
          <button type="submit" class="btn btn--primary">Use this school</button>
        </div>
      </form>
    `,
    'custom-school'
  );

  document.getElementById('custom-school-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('cs-name').value.trim();
    const city = document.getElementById('cs-city').value.trim();
    if (!name || !city) return;
    const school = addCustomSchool({ name, city });
    state.schoolSearch = '';
    state.schoolRegion = 'All';
    sound.play('success');
    closeModal();
    showToast(`Added ${school.name}!`, 'success');
    if (state.onboardingComplete) {
      renderMapWorkspace();
    } else {
      goToOnboardingStep(2);
    }
  });
}

/* -------- Step 3: Preferred Mode of Transport -------- */
function renderTransportStep() {
  onboardingContent.innerHTML = `
    <div class="ob-step-head">
      <h1 class="ob-title">How do you usually get around?</h1>
      <p class="ob-subtitle">We'll estimate realistic ETAs and return times between classes. You can switch anytime.</p>
    </div>

    <div class="transport-grid">
      ${TRANSPORT_MODES.map((m) => {
        const selected = m.id === state.transportModeId;
        return `
          <button
            type="button"
            class="choice-card choice-card--transport ${selected ? 'is-selected' : ''}"
            data-mode-id="${esc(m.id)}"
            aria-pressed="${selected}"
          >
            <div class="transport-art">${renderTransportArt(m.id)}</div>
            <div class="transport-info">
              <div class="transport-name">${esc(m.name)}</div>
              <div class="transport-meta-line">
                <span class="transport-meta">${esc(m.speedLabel)}</span>
                <span class="est-tag ${m.estimated ? '' : 'est-tag--exact'}">${esc(m.waitNote)}</span>
              </div>
            </div>
            <span class="selected-check" aria-hidden="true">${renderIcon('check')}</span>
          </button>
        `;
      }).join('')}
    </div>

    <div class="ob-footer-bar ob-footer-bar--end">
      <button type="button" class="btn btn--primary btn--lg" id="tr-continue-btn">Continue</button>
    </div>
  `;

  onboardingContent.querySelectorAll('[data-mode-id]').forEach((card) => {
    card.addEventListener('click', () => {
      sound.play('select');
      state.transportModeId = card.getAttribute('data-mode-id');
      persistState();
      renderTransportStep();
    });
  });

  onboardingContent.querySelector('#tr-continue-btn').addEventListener('click', () => {
    sound.play('press');
    goToOnboardingStep(3);
  });
}

/* -------- Step 4: Add Schedule + Animated Tambi Analyzer -------- */
function stopScanTimer() {
  if (scanTimer) {
    clearInterval(scanTimer);
    scanTimer = null;
  }
}

function renderScheduleStep() {
  if (state.scheduleSubView === 'scanning') {
    renderScanStage();
    return;
  }
  if (state.scheduleSubView === 'confirm' && state.scheduleBlocks.length > 0) {
    renderScheduleConfirmView();
    return;
  }
  state.scheduleSubView = 'upload';
  renderScheduleUploadView();
}

function renderScheduleUploadView() {
  onboardingContent.innerHTML = `
    <div class="ob-step-head">
      <h1 class="ob-title">Drop your class schedule</h1>
      <p class="ob-subtitle">Tambi will spot your vacant gaps so we only show tambayans you actually have time for.</p>
    </div>

    <div class="upload-panel">
      <label class="dropzone" id="schedule-dropzone" for="schedule-file-input">
        <span class="dropzone-icon">${renderIcon('upload')}</span>
        <span class="dropzone-title">Upload schedule screenshot</span>
        <span class="dropzone-sub">Tap to browse or drag &amp; drop PNG, JPG, or WEBP</span>
        <input id="schedule-file-input" type="file" accept="image/png,image/jpeg,image/webp" class="sr-only">
      </label>

      <div class="privacy-note">
        ${renderIcon('shield')}
        <span>Crop out your student ID and full name before uploading. Demo: we'll show a sample reading of your schedule.</span>
      </div>

      <div class="upload-actions">
        <button type="button" class="btn btn--primary btn--lg" id="use-sample-btn">
          ${renderIcon('sparkle')} Use a sample schedule
        </button>
        <button type="button" class="btn btn--secondary btn--lg" id="skip-schedule-btn">
          Skip &amp; browse campus spots
        </button>
      </div>
    </div>

    ${state.scheduleBlocks.length > 0 ? `<div class="ob-footer-bar ob-footer-bar--end"><button type="button" class="btn btn--secondary" id="view-saved-sch-btn">View saved schedule (${state.scheduleBlocks.length} classes)</button></div>` : ''}
  `;

  const dropzone = onboardingContent.querySelector('#schedule-dropzone');
  const fileInput = onboardingContent.querySelector('#schedule-file-input');

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) beginTambiScan(file);
  });

  ['dragenter', 'dragover'].forEach((evt) => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.add('is-dragover');
    });
  });

  ['dragleave', 'drop'].forEach((evt) => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.remove('is-dragover');
    });
  });

  dropzone.addEventListener('drop', (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      beginTambiScan(file);
    } else if (file) {
      showToast('Please upload a PNG, JPG, or WEBP image.', 'warn');
    }
  });

  onboardingContent.querySelector('#use-sample-btn').addEventListener('click', () => beginTambiScan(null));
  onboardingContent.querySelector('#skip-schedule-btn').addEventListener('click', () => finishOnboarding({ skipSchedule: true }));
  onboardingContent.querySelector('#view-saved-sch-btn')?.addEventListener('click', () => {
    state.scheduleSubView = 'confirm';
    renderScheduleStep();
  });
}

async function beginTambiScan(file = null) {
  stopScanTimer();
  lastScanFile = file;
  const result = await extractScheduleWithAI(file);
  state.scanPreviewUrl = result.previewUrl;
  state.scheduleSubView = 'scanning';
  renderScanStage(result.blocks);
}

function renderScanStage(incomingBlocks = null) {
  const blocks = incomingBlocks || state.scheduleBlocks;
  const previewInner = state.scanPreviewUrl
    ? `<img src="${esc(state.scanPreviewUrl)}" alt="Uploaded schedule preview"><div class="scan-preview-bar"></div>`
    : `<div class="scan-mini-row"></div><div class="scan-mini-row"></div><div class="scan-mini-row"></div><div class="scan-mini-row"></div><div class="scan-preview-bar"></div>`;

  onboardingContent.innerHTML = `
    <div class="ob-step-head">
      <h1 class="ob-title">Tambi is reading your schedule</h1>
      <p class="ob-subtitle">Spotting your classes and vacant breaks between them.</p>
    </div>

    <div class="scan-stage">
      <div class="scan-arena">
        <div class="scan-orbit-icon scan-orbit-icon--1">${renderIcon('clock')}</div>
        <div class="scan-orbit-icon scan-orbit-icon--2">${renderIcon('sparkle')}</div>
        <div class="scan-orbit-icon scan-orbit-icon--3">${renderIcon('pin')}</div>
        <div class="scan-orbit-icon scan-orbit-icon--4">${renderIcon('coffee')}</div>
        <div class="scan-orbit-icon scan-orbit-icon--5">${renderIcon('book')}</div>

        <div class="scan-tambi-wrap" id="scan-tambi-wrap">${renderTambi('analyzing')}</div>
        <div class="scan-preview-card" aria-hidden="true">${previewInner}</div>
      </div>

      <div class="speech-bubble" id="scan-speech" aria-live="polite">${esc(SCAN_MESSAGES[0])}</div>

      <div class="scan-progress-wrap">
        <div class="scan-progress-track">
          <div class="scan-progress-fill" id="scan-progress-fill"></div>
        </div>
        <div class="scan-percent-row">
          <span id="scan-status-text">Extracting blocks...</span>
          <span id="scan-percent">0%</span>
        </div>
      </div>

      <div class="scan-pills-feed" id="scan-pills-feed" aria-label="Detected classes"></div>
    </div>
  `;

  const fillEl = onboardingContent.querySelector('#scan-progress-fill');
  const pctEl = onboardingContent.querySelector('#scan-percent');
  const speechEl = onboardingContent.querySelector('#scan-speech');
  const statusEl = onboardingContent.querySelector('#scan-status-text');
  const feedEl = onboardingContent.querySelector('#scan-pills-feed');
  const tambiWrap = onboardingContent.querySelector('#scan-tambi-wrap');

  const durationMs = prefersReducedMotion() ? 650 : 2800;
  const start = performance.now();
  let poppedCount = 0;
  let lastMsgIdx = 0;

  scanTimer = setInterval(() => {
    const progress = Math.min(1, (performance.now() - start) / durationMs);
    const pct = Math.round(progress * 100);

    fillEl.style.width = `${pct}%`;
    pctEl.textContent = `${pct}%`;

    const msgIdx = Math.min(SCAN_MESSAGES.length - 1, Math.floor(progress * SCAN_MESSAGES.length));
    if (msgIdx !== lastMsgIdx) {
      lastMsgIdx = msgIdx;
      speechEl.textContent = SCAN_MESSAGES[msgIdx];
    }

    const targetPop = Math.min(blocks.length, Math.floor(progress * (blocks.length + 0.5)));
    while (poppedCount < targetPop) {
      const b = blocks[poppedCount];
      const pill = document.createElement('span');
      pill.className = 'extracted-pill';
      pill.innerHTML = `<span class="extracted-pill-day">${esc(b.day)}</span> ${esc(formatTime12h(b.startTime))} · ${esc(b.subject.split('—')[0].trim())}`;
      feedEl.appendChild(pill);
      sound.play('scanTick');
      poppedCount++;
    }

    if (progress >= 1) {
      stopScanTimer();
      fillEl.classList.add('is-done');
      tambiWrap.innerHTML = renderTambi('celebrate');
      speechEl.textContent = `Done! Found ${blocks.length} classes & ${computeGaps(blocks).length} gaps!`;
      statusEl.textContent = 'Ready to review';
      sound.play('celebrate');

      state.scheduleBlocks = blocks;
      const gaps = computeGaps(blocks);
      state.selectedGapId = gaps.length ? gaps[0].id : 'ALL';
      persistState();

      window.setTimeout(() => {
        if (!state.onboardingComplete && state.onboardingStep === 3 && state.scheduleSubView === 'scanning') {
          state.scheduleSubView = 'confirm';
          renderScheduleConfirmView();
          // Brief localized burst centered on the success banner so it never obscures the timeline
          const banner = onboardingContent.querySelector('.confirm-banner');
          launchConfetti(banner);
        }
      }, prefersReducedMotion() ? 250 : 650);
    }
  }, 55);
}

function renderScheduleConfirmView() {
  const sorted = sortBlocks(state.scheduleBlocks);
  const gaps = computeGaps(sorted);
  const editingBlock =
    state.editingBlockId === 'NEW'
      ? { id: 'NEW', day: 'Mon', startTime: '16:30', endTime: '18:00', subject: '', room: '' }
      : sorted.find((b) => b.id === state.editingBlockId) || null;

  // Group timeline by day
  const byDay = new Map();
  for (const b of sorted) {
    if (!byDay.has(b.day)) byDay.set(b.day, []);
    byDay.get(b.day).push(b);
  }

  let timelineHtml = '';
  for (const day of DAYS_ORDER) {
    const list = byDay.get(day);
    if (!list || !list.length) continue;
    const dayGaps = gaps.filter((g) => g.day === day);

    let itemsHtml = '';
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      itemsHtml += `
        <div class="tl-item">
          <div>
            <div class="tl-time">${esc(formatTime12h(b.startTime))} – ${esc(formatTime12h(b.endTime))}</div>
            <div class="tl-subject">${esc(b.subject)}</div>
            <div class="tl-room">${esc(b.room || 'Room TBA')}</div>
          </div>
          <div class="tl-actions">
            <button type="button" class="mini-action-btn" data-edit-block="${esc(b.id)}" aria-label="Edit ${esc(b.subject)}" title="Edit class">${renderIcon('edit')}</button>
            <button type="button" class="mini-action-btn mini-action-btn--danger" data-delete-block="${esc(b.id)}" aria-label="Delete ${esc(b.subject)}" title="Delete class">${renderIcon('trash')}</button>
          </div>
        </div>
      `;

      const gapAfter = dayGaps.find((g) => g.startTime === b.endTime);
      if (gapAfter) {
        itemsHtml += `
          <div class="tl-gap">
            <span>${renderIcon('coffee')} Vacant gap: <strong>${esc(formatDuration(gapAfter.durationMin))}</strong></span>
            <span>${esc(formatTime12h(gapAfter.startTime))} – ${esc(formatTime12h(gapAfter.endTime))}</span>
          </div>
        `;
      }
    }

    timelineHtml += `
      <div class="timeline-day-group">
        <div class="timeline-day-heading">
          <span>${esc(day)}</span>
          <span style="color:var(--text-muted);font-size:0.78rem;">${list.length} class${list.length === 1 ? '' : 'es'} · ${dayGaps.length} gap${dayGaps.length === 1 ? '' : 's'}</span>
        </div>
        <div class="timeline-list">${itemsHtml}</div>
      </div>
    `;
  }

  const editorHtml = editingBlock
    ? `
      <form id="block-editor-form" class="block-editor-card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:0.92rem;">${editingBlock.id === 'NEW' ? 'Add Class Block' : 'Edit Class Block'}</strong>
          <button type="button" class="mini-action-btn" id="cancel-edit-block" aria-label="Cancel">${renderIcon('x')}</button>
        </div>
        <div class="editor-grid">
          <div class="field">
            <label class="field-label" for="be-day">Day</label>
            <select id="be-day" class="select">
              ${DAYS_ORDER.map((d) => `<option value="${d}" ${editingBlock.day === d ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="be-start">Start</label>
            <input id="be-start" class="input" type="time" required value="${esc(editingBlock.startTime)}">
          </div>
          <div class="field">
            <label class="field-label" for="be-end">End</label>
            <input id="be-end" class="input" type="time" required value="${esc(editingBlock.endTime)}">
          </div>
          <div class="field">
            <label class="field-label" for="be-room">Room</label>
            <input id="be-room" class="input" type="text" placeholder="Room 304" value="${esc(editingBlock.room)}">
          </div>
        </div>
        <div class="field">
          <label class="field-label" for="be-subject">Subject</label>
          <input id="be-subject" class="input" type="text" required placeholder="e.g. ITE 201 — Data Structures" value="${esc(editingBlock.subject)}">
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;">
          <button type="button" class="btn btn--secondary btn--sm" id="cancel-edit-block-2">Cancel</button>
          <button type="submit" class="btn btn--primary btn--sm">Save class</button>
        </div>
      </form>
    `
    : '';

  const previewHtml =
    IS_DEV && state.schedulePreviewMode === 'json'
      ? `
        <div class="json-viewer">
          <div class="json-viewer-head">
            <span>Schedule JSON (dev)</span>
            <button type="button" class="btn btn--secondary btn--sm" id="copy-json-btn">Copy JSON</button>
          </div>
          <pre class="json-pre">${esc(formatScheduleAsNemotronJSON(sorted))}</pre>
        </div>
      `
      : timelineHtml || `<div class="empty-state"><p>No classes yet. Tap <strong>+ Add class</strong> to build your schedule.</p></div>`;

  // Update progress bar to 96% during review (100% only on finish)
  obProgressFill.style.width = '96%';
  obProgressBar.setAttribute('aria-valuenow', '96');

  onboardingContent.innerHTML = `
    <div class="ob-step-head">
      <h1 class="ob-title">Double-check your schedule</h1>
      <p class="ob-subtitle">Fix any misread times (like 1:00 vs 7:00) — gaps update right away.</p>
    </div>

    <div class="confirm-banner">
      <div class="tambi-mini">${renderTambi('celebrate')}</div>
      <div>
        <strong>${gaps.length} vacant gap${gaps.length === 1 ? '' : 's'} detected!</strong>
        <span>${sorted.length} class blocks ready across your week.</span>
      </div>
    </div>

    <div class="confirm-toolbar">
      ${
        IS_DEV
          ? `<div class="segmented" role="tablist" aria-label="Schedule preview mode">
               <button type="button" class="segmented-btn ${state.schedulePreviewMode === 'timeline' ? 'is-active' : ''}" data-preview-mode="timeline">Visual Timeline</button>
               <button type="button" class="segmented-btn ${state.schedulePreviewMode === 'json' ? 'is-active' : ''}" data-preview-mode="json">JSON (dev)</button>
             </div>`
          : `<button type="button" class="btn btn--ghost btn--sm" id="sch-confirm-back">${renderIcon('upload')} Upload different</button>`
      }

      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="btn btn--secondary btn--sm" id="add-class-btn">${renderIcon('plus')} Add class</button>
        <button type="button" class="btn btn--secondary btn--sm" id="replay-scan-btn">${renderIcon('replay')} Replay scan</button>
      </div>
    </div>

    ${editorHtml}
    ${previewHtml}

    <div class="ob-footer-bar ob-footer-bar--end">
      ${IS_DEV ? `<button type="button" class="btn btn--ghost" id="sch-confirm-back">Upload different</button>` : `<span class="ob-footer-meta"><strong>${gaps.length} gaps</strong> ready to map</span>`}
      <button type="button" class="btn btn--success btn--lg" id="explore-btn">Explore my Tambayans</button>
    </div>
  `;

  onboardingContent.querySelectorAll('[data-preview-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.play('press');
      state.schedulePreviewMode = btn.getAttribute('data-preview-mode');
      renderScheduleConfirmView();
    });
  });

  onboardingContent.querySelector('#add-class-btn').addEventListener('click', () => {
    sound.play('open');
    state.editingBlockId = 'NEW';
    renderScheduleConfirmView();
  });

  onboardingContent.querySelector('#replay-scan-btn').addEventListener('click', () => {
    sound.play('press');
    beginTambiScan(lastScanFile);
  });

  onboardingContent.querySelector('#copy-json-btn')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(formatScheduleAsNemotronJSON(sorted)).then(
      () => {
        sound.play('success');
        showToast('JSON copied to clipboard!', 'success');
      },
      () => showToast('Copy not supported in this browser.', 'warn')
    );
  });

  onboardingContent.querySelectorAll('[data-edit-block]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.editingBlockId = btn.getAttribute('data-edit-block');
      renderScheduleConfirmView();
    });
  });

  onboardingContent.querySelectorAll('[data-delete-block]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.play('delete');
      const id = btn.getAttribute('data-delete-block');
      state.scheduleBlocks = state.scheduleBlocks.filter((b) => b.id !== id);
      if (state.editingBlockId === id) state.editingBlockId = null;
      ensureValidSelectedGap();
      persistState();
      renderScheduleConfirmView();
      showToast('Class removed — gaps recalculated.');
    });
  });

  const cancelEdit = () => {
    state.editingBlockId = null;
    renderScheduleConfirmView();
  };
  onboardingContent.querySelector('#cancel-edit-block')?.addEventListener('click', cancelEdit);
  onboardingContent.querySelector('#cancel-edit-block-2')?.addEventListener('click', cancelEdit);

  onboardingContent.querySelector('#block-editor-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const day = document.getElementById('be-day').value;
    const startTime = document.getElementById('be-start').value;
    const endTime = document.getElementById('be-end').value;
    const subject = document.getElementById('be-subject').value.trim();
    const room = document.getElementById('be-room').value.trim();

    if (!subject || !startTime || !endTime) return;
    if (endTime <= startTime) {
      showToast('End time must be after start time.', 'warn');
      return;
    }

    if (state.editingBlockId === 'NEW') {
      state.scheduleBlocks.push({
        id: `blk-${Date.now().toString(36)}`,
        day,
        startTime,
        endTime,
        subject,
        room,
      });
    } else {
      const idx = state.scheduleBlocks.findIndex((b) => b.id === state.editingBlockId);
      if (idx !== -1) {
        state.scheduleBlocks[idx] = { ...state.scheduleBlocks[idx], day, startTime, endTime, subject, room };
      }
    }

    state.editingBlockId = null;
    const gaps = getAllGaps();
    if (gaps.length && !gaps.some((g) => g.id === state.selectedGapId)) {
      state.selectedGapId = gaps[0].id;
    }
    persistState();
    sound.play('success');
    renderScheduleConfirmView();
    showToast('Schedule updated!', 'success');
  });

  onboardingContent.querySelector('#sch-confirm-back').addEventListener('click', () => {
    sound.play('back');
    state.editingBlockId = null;
    state.scheduleSubView = 'upload';
    renderScheduleStep();
  });

  onboardingContent.querySelector('#explore-btn').addEventListener('click', () => {
    sound.play('success');
    finishOnboarding();
  });
}

/* ============================================================================
   MAIN MAP & AREA LIST WORKSPACE
   ============================================================================ */

function getEvaluatedCampusSpots() {
  const campus = getSelectedCampus();
  const mode = getSelectedTransportMode();
  const gap = getSelectedGap();
  const allCampusSpots = spotsRepo.listByCampus(campus.id);

  return allCampusSpots.map((spot) => ({
    spot,
    evalResult: evaluateSpotForGap(spot, gap, campus.origin, mode, state.bufferMin),
  }));
}

function getFilteredEvaluatedSpots(evaluatedAll) {
  const statusOrder = { doable: 0, tight: 1, browse: 2, 'too-tight': 3, closed: 4 };

  return evaluatedAll
    .filter(({ spot }) => {
      if (state.activeCategory !== 'All' && spot.category !== state.activeCategory) return false;
      if (state.userAddedOnly && !spot.userAdded) return false;
      if (state.activeTags.length > 0 && !state.activeTags.every((t) => spot.tags?.includes(t))) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      const sDiff = (statusOrder[a.evalResult.status] ?? 9) - (statusOrder[b.evalResult.status] ?? 9);
      if (sDiff !== 0) return sDiff;
      return a.evalResult.route.etaThere - b.evalResult.route.etaThere;
    });
}

function renderMapWorkspace() {
  const campus = getSelectedCampus();
  const mode = getSelectedTransportMode();
  const token = getMapboxToken();
  const evaluatedAll = getEvaluatedCampusSpots();
  const filtered = getFilteredEvaluatedSpots(evaluatedAll);
  const communityCount = evaluatedAll.filter((x) => x.spot.userAdded).length;

  renderMapHeader(campus);
  renderDrawerFilters(communityCount);
  renderSpotsList(filtered);
  syncDrawerCollapsedUI(filtered.length);
  renderPinDropBanner();

  // Always initialize real interactive map (Mapbox when deploy token configured, otherwise MapLibre + Carto tiles)
  const mapToken = IS_DEV ? getMapboxToken() : (window.TAMBAY_CONFIG?.mapboxToken || '');
  mapInstance.init(mapToken, state.theme, campus);
  mapInstance.render({
    campus,
    evaluatedSpots: filtered,
    selectedSpotId: state.selectedSpotId,
    pinDropMode: state.pinDropMode,
    draftPin: state.draftPin,
  });

  // Async upgrade straight line to real street-following geometry (Mapbox Directions or free OSRM)
  const selectedItem = filtered.find((x) => x.spot.id === state.selectedSpotId);
  if (selectedItem && !state.pinDropMode) {
    const seq = ++routeFetchSeq;
    fetchMapboxRoute(campus.origin, selectedItem.spot, mode, mapToken).then((route) => {
      if (seq !== routeFetchSeq || !route?.geometry) return;
      if (state.selectedSpotId === selectedItem.spot.id && !state.pinDropMode) {
        mapInstance.setRouteGeometry(route.geometry, selectedItem.evalResult.status);
      }
    });
  }
  renderMapboxTokenOverlay();

  renderRouteChip(filtered);
  renderDetailSheet(filtered);
  renderSelectedPreviewBanner(filtered);
  syncThemeButtons();
  syncSoundButtons();
  syncAccountButtons();
}

function renderMapHeader(campus) {
  const gaps = getAllGaps();
  const mode = getSelectedTransportMode();

  const gapOptions = [
    `<option value="ALL" ${state.selectedGapId === 'ALL' ? 'selected' : ''}>All day · Free browse</option>`,
    ...gaps.map(
      (g) =>
        `<option value="${esc(g.id)}" ${state.selectedGapId === g.id ? 'selected' : ''}>${esc(g.label)}</option>`
    ),
  ].join('');

  const modeSegButtons = TRANSPORT_MODES.map(
    (m) =>
      `<button type="button" class="mode-seg-btn ${mode.id === m.id ? 'is-active' : ''}" data-mode-seg="${esc(m.id)}" aria-pressed="${mode.id === m.id}" title="${esc(m.name)} (${esc(m.waitNote)})">${esc(m.shortName)}</button>`
  ).join('');

  mapHeader.innerHTML = `
    <div class="mh-row mh-row--top">
      <div class="mh-left">
        <button type="button" class="brand-wordmark brand-wordmark--sm" id="header-brand-btn" title="Recenter map on campus">
          tambay<span class="brand-dot">.</span>
        </button>
        <button type="button" class="header-pill header-pill--school" id="switch-school-btn" title="Switch campus">
          ${renderIcon('school')}
          <span>${esc(campus.shortName)}</span>
        </button>
      </div>

      <div class="mh-right">
        <button type="button" class="btn btn--primary btn--sm mh-add-btn" id="start-add-spot-btn" aria-label="Add Tambayan">
          ${renderIcon('plus')}
          <span class="mh-add-btn-text">Add Tambayan</span>
        </button>
        <button type="button" class="icon-btn" id="open-schedule-menu-btn" aria-label="Schedule & onboarding menu" title="Edit or replay schedule">
          ${renderIcon('calendar')}
        </button>
        <button type="button" class="icon-btn sound-toggle-btn" data-action="toggle-sound" aria-label="Toggle sound effects" aria-pressed="true"></button>
        <button type="button" class="icon-btn theme-toggle-btn" data-action="toggle-theme" aria-label="Toggle theme"></button>
        <button type="button" class="icon-btn account-btn" data-action="open-account" aria-label="Account settings"></button>
      </div>
    </div>

    <div class="mh-row mh-row--controls">
      <div class="header-select-wrap" title="Filter spots by your vacant class gap">
        ${renderIcon('clock')}
        <select id="header-gap-select" class="header-select" aria-label="Select vacant class gap">
          ${gapOptions}
        </select>
      </div>

      <button type="button" class="mobile-transport-btn" id="mobile-transport-btn" aria-label="Transport mode: ${esc(mode.name)}">
        ${renderIcon('route')}
        <span>${esc(mode.shortName)}</span>
      </button>

      <div class="desktop-mode-bar" role="group" aria-label="Transport mode">
        ${modeSegButtons}
      </div>
    </div>
  `;

  mapHeader.querySelector('#header-brand-btn').addEventListener('click', () => {
    state.pinDropMode = false;
    state.detailOpen = false;
    mapInstance.recenter();
    renderMapWorkspace();
    showToast(`Centered on ${campus.shortName}`);
  });

  mapHeader.querySelector('#switch-school-btn').addEventListener('click', () => {
    sound.play('open');
    openSchoolSwitcherModal();
  });
  mapHeader.querySelector('#start-add-spot-btn').addEventListener('click', () => {
    sound.play('open');
    startPinDropMode();
  });
  mapHeader.querySelector('#open-schedule-menu-btn').addEventListener('click', () => {
    sound.play('open');
    openScheduleMenuModal();
  });
  mapHeader.querySelector('#mobile-transport-btn').addEventListener('click', () => {
    sound.play('open');
    openTransportPickerModal();
  });

  mapHeader.querySelector('#header-gap-select').addEventListener('change', (e) => {
    sound.play('select');
    state.selectedGapId = e.target.value;
    persistState();
    renderMapWorkspace();
  });

  mapHeader.querySelectorAll('[data-mode-seg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.play('select');
      state.transportModeId = btn.getAttribute('data-mode-seg');
      persistState();
      renderMapWorkspace();
    });
  });
}

function renderDrawerFilters(communityCount) {
  const extraCount = (state.userAddedOnly ? 1 : 0) + state.activeTags.length;

  const catChips = [
    `<button type="button" class="chip ${state.activeCategory === 'All' ? 'is-active' : ''}" data-cat="All">All</button>`,
    ...CATEGORIES.map(
      (c) =>
        `<button type="button" class="chip ${state.activeCategory === c.id ? 'is-active' : ''}" data-cat="${esc(c.id)}">${esc(c.label)}</button>`
    ),
  ].join('');

  drawerFilters.innerHTML = `
    <button
      type="button"
      class="filters-trigger-btn ${extraCount > 0 ? 'is-active' : ''}"
      id="open-filters-modal-btn"
      aria-label="More filters${extraCount > 0 ? `, ${extraCount} active` : ''}"
    >
      ${renderIcon('sliders')}
      <span>Filters</span>
      ${extraCount > 0 ? `<span class="chip-count">${extraCount}</span>` : ''}
    </button>
    <span class="filters-divider" aria-hidden="true"></span>
    <div class="filter-row" role="group" aria-label="Category filters">${catChips}</div>
  `;

  drawerFilters.querySelector('#open-filters-modal-btn').addEventListener('click', () => {
    sound.play('open');
    openFiltersModal(communityCount);
  });

  drawerFilters.querySelectorAll('[data-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.play('press');
      state.activeCategory = btn.getAttribute('data-cat');
      renderMapWorkspace();
    });
  });
}

function openFiltersModal(communityCount) {
  const evaluatedAll = getEvaluatedCampusSpots();
  const filteredCount = getFilteredEvaluatedSpots(evaluatedAll).length;

  openModal(
    `
      <div class="modal-head">
        <h2 class="modal-title" id="modal-title">Filters</h2>
        <button type="button" class="icon-btn icon-btn--ghost" data-close-modal aria-label="Close">${renderIcon('x')}</button>
      </div>
      <div class="modal-body">
        <div class="field">
          <span class="field-label">Community</span>
          <div>
            <button
              type="button"
              class="chip chip--community ${state.userAddedOnly ? 'is-active' : ''}"
              id="modal-community-toggle"
              aria-pressed="${state.userAddedOnly}"
            >
              ${renderIcon('sparkle')} User-Added <span class="chip-count">${communityCount}</span>
            </button>
          </div>
        </div>

        <div class="field">
          <span class="field-label">Amenities</span>
          <div class="tag-toggle-grid">
            ${ALL_TAGS.map((tag) => {
              const active = state.activeTags.includes(tag);
              return `<button type="button" class="chip chip--tag ${active ? 'is-active' : ''}" data-modal-tag="${esc(tag)}" aria-pressed="${active}">${esc(tag)}</button>`;
            }).join('')}
          </div>
        </div>

        <div class="modal-actions">
          <button type="button" class="btn btn--secondary" id="modal-reset-filters-btn">Reset</button>
          <button type="button" class="btn btn--primary" id="modal-apply-filters-btn">Show ${filteredCount} spot${filteredCount === 1 ? '' : 's'}</button>
        </div>
      </div>
    `,
    'filters'
  );

  const refreshBtnCount = () => {
    const c = getFilteredEvaluatedSpots(getEvaluatedCampusSpots()).length;
    const applyBtn = document.getElementById('modal-apply-filters-btn');
    if (applyBtn) applyBtn.textContent = `Show ${c} spot${c === 1 ? '' : 's'}`;
  };

  document.getElementById('modal-community-toggle').addEventListener('click', (e) => {
    const btn = e.currentTarget;
    state.userAddedOnly = !state.userAddedOnly;
    sound.play(state.userAddedOnly ? 'toggleOn' : 'toggleOff');
    btn.classList.toggle('is-active', state.userAddedOnly);
    btn.setAttribute('aria-pressed', String(state.userAddedOnly));
    refreshBtnCount();
    renderMapWorkspace();
  });

  document.querySelectorAll('[data-modal-tag]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tag = btn.getAttribute('data-modal-tag');
      if (state.activeTags.includes(tag)) {
        state.activeTags = state.activeTags.filter((t) => t !== tag);
        btn.classList.remove('is-active');
        btn.setAttribute('aria-pressed', 'false');
        sound.play('toggleOff');
      } else {
        state.activeTags = [...state.activeTags, tag];
        btn.classList.add('is-active');
        btn.setAttribute('aria-pressed', 'true');
        sound.play('toggleOn');
      }
      refreshBtnCount();
      renderMapWorkspace();
    });
  });

  document.getElementById('modal-reset-filters-btn').addEventListener('click', () => {
    state.userAddedOnly = false;
    state.activeTags = [];
    state.activeCategory = 'All';
    sound.play('press');
    closeModal();
    renderMapWorkspace();
  });

  document.getElementById('modal-apply-filters-btn').addEventListener('click', () => {
    sound.play('close');
    closeModal();
  });
}

function openTransportPickerModal() {
  openModal(
    `
      <div class="modal-head">
        <h2 class="modal-title" id="modal-title">Transport mode</h2>
        <button type="button" class="icon-btn icon-btn--ghost" data-close-modal aria-label="Close">${renderIcon('x')}</button>
      </div>
      <div class="modal-body" style="gap:9px;">
        ${TRANSPORT_MODES.map((m) => {
          const selected = m.id === state.transportModeId;
          return `
            <button type="button" class="choice-card choice-card--transport ${selected ? 'is-selected' : ''}" data-pick-mode="${esc(m.id)}" aria-pressed="${selected}">
              <div class="transport-art">${renderTransportArt(m.id)}</div>
              <div class="transport-info">
                <div class="transport-name">${esc(m.name)}</div>
                <div class="transport-meta-line">
                  <span class="transport-meta">${esc(m.speedLabel)}</span>
                  <span class="est-tag ${m.estimated ? '' : 'est-tag--exact'}">${esc(m.waitNote)}</span>
                </div>
              </div>
              <span class="selected-check" aria-hidden="true">${renderIcon('check')}</span>
            </button>
          `;
        }).join('')}
      </div>
    `,
    'transport-picker'
  );

  document.querySelectorAll('[data-pick-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.transportModeId = btn.getAttribute('data-pick-mode');
      persistState();
      sound.play('select');
      closeModal();
      renderMapWorkspace();
    });
  });
}

function renderSpotsList(filtered) {
  drawerCountPill.textContent = String(filtered.length);
  sheetPeekTitle.textContent = `Spots (${filtered.length})`;

  if (filtered.length === 0) {
    spotsListEl.innerHTML = `
      <div class="empty-state">
        <div class="tambi-wrap">${renderTambi('empty')}</div>
        <h3>No tambayans match these filters</h3>
        <p>Try loosening a category or tag filter, or drop a pin to add a new spot yourself!</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
          <button type="button" class="btn btn--secondary btn--sm" id="reset-filters-btn">Reset filters</button>
          <button type="button" class="btn btn--primary btn--sm" id="empty-add-spot-btn">${renderIcon('plus')} Add Tambayan</button>
        </div>
      </div>
    `;
    spotsListEl.querySelector('#reset-filters-btn')?.addEventListener('click', () => {
      state.activeCategory = 'All';
      state.userAddedOnly = false;
      state.activeTags = [];
      renderMapWorkspace();
    });
    spotsListEl.querySelector('#empty-add-spot-btn')?.addEventListener('click', startPinDropMode);
    return;
  }

  spotsListEl.innerHTML = filtered
    .map(({ spot, evalResult }) => {
      const isSelected = spot.id === state.selectedSpotId;
      const isUpvoted = spotsRepo.isUpvoted(spot.id);
      const upvoteCount = spotsRepo.getUpvoteCount(spot);
      const isReported = spotsRepo.isReported(spot.id);

      return `
        <article class="spot-card ${isSelected ? 'is-selected' : ''}" data-card-spot-id="${esc(spot.id)}" tabindex="0">
          <div class="spot-card-top">
            <div class="spot-card-title-wrap">
              <h3 class="spot-card-name">${esc(spot.name)}</h3>
              <div class="spot-card-pills">
                <span class="cat-pill">${esc(spot.category)}</span>
                <span class="cat-pill">${esc(spot.budget || '₱')}</span>
                ${spot.userAdded ? `<span class="user-added-badge">User-Added</span>` : ''}
                ${isReported ? `<span class="reported-badge">Reported</span>` : ''}
              </div>
            </div>
            <span class="status-badge status-badge--${esc(evalResult.status)}">${esc(evalResult.shortLabel)}</span>
          </div>

          <p class="spot-desc">${esc(spot.description)}</p>

          ${
            spot.userAdded
              ? `<div class="spot-added-by">${renderIcon('user')}<span>Added by: <strong>${esc(spot.addedBy || 'Community Student')}</strong></span></div>`
              : ''
          }

          <div class="spot-meta-row">
            <span><span class="open-dot ${evalResult.isOpen ? '' : 'is-closed'}"></span>${evalResult.isOpen ? 'Open' : 'Closed'}</span>
            <span class="meta-sep" aria-hidden="true">·</span>
            <span>${esc(evalResult.route.distanceLabel)}</span>
            <span class="meta-sep" aria-hidden="true">·</span>
            <span>${evalResult.route.etaThere}m ${evalResult.route.isEstimated ? 'est.' : 'one-way'}</span>
            <span class="meta-sep" aria-hidden="true">·</span>
            <span>${esc(formatTime12h(spot.openTime))}–${esc(formatTime12h(spot.closeTime))}</span>
          </div>

          <div class="spot-card-footer">
            <div class="spot-tag-row">
              ${(spot.tags || []).slice(0, 4).map((t) => `<span class="mini-tag">${esc(t)}</span>`).join('')}
            </div>

            <div class="spot-actions">
              <button
                type="button"
                class="upvote-btn ${isUpvoted ? 'is-active' : ''}"
                data-upvote-id="${esc(spot.id)}"
                aria-pressed="${isUpvoted}"
                aria-label="Upvote ${esc(spot.name)}, ${upvoteCount} votes"
              >
                ${renderIcon('upvote')}
                <span>${upvoteCount}</span>
              </button>
              <button
                type="button"
                class="report-btn ${isReported ? 'is-reported' : ''}"
                data-report-id="${esc(spot.id)}"
                aria-label="Report issue with ${esc(spot.name)}"
                title="Report spot"
              >
                ${renderIcon('flag')}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  spotsListEl.querySelectorAll('[data-card-spot-id]').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('[data-upvote-id], [data-report-id]')) return;
      sound.play('select');
      const id = card.getAttribute('data-card-spot-id');
      if (!state.detailOpen) state.detailDetent = 'half';
      state.selectedSpotId = id;
      state.detailOpen = true;
      const item = filtered.find((x) => x.spot.id === id);
      if (item) mapInstance.focusOnPoint(item.spot.lng, item.spot.lat);
      renderMapWorkspace();
    });

    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        if (e.target.closest('button')) return;
        e.preventDefault();
        card.click();
      }
    });
  });

  spotsListEl.querySelectorAll('[data-upvote-id]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-upvote-id');
      const nowUpvoted = spotsRepo.toggleUpvote(id);
      sound.play(nowUpvoted ? 'upvote' : 'unvote');
      renderMapWorkspace();
      // Trigger tactile pop animation on the freshly rendered upvote button
      document.querySelectorAll(`[data-upvote-id="${id}"]`).forEach((el) => {
        el.classList.remove('is-popping');
        void el.offsetWidth;
        el.classList.add('is-popping');
      });
    });
  });

  spotsListEl.querySelectorAll('[data-report-id]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.play('open');
      openReportModal(btn.getAttribute('data-report-id'));
    });
  });
}

function syncDrawerCollapsedUI(count) {
  areaDrawer.classList.toggle('is-collapsed', state.drawerCollapsed);
  mobileSheetToggle.setAttribute('aria-expanded', String(!state.drawerCollapsed));
  sheetPeekAction.textContent = state.drawerCollapsed ? `Show (${count})` : 'Hide list';

  desktopCollapseBtn.innerHTML = `${renderIcon('collapse')} <span>Minimize</span>`;
  showSpotsPill.innerHTML = `${renderIcon('list')} <span>Show Spots (${count})</span>`;
  showSpotsPill.classList.toggle('hidden', !state.drawerCollapsed || window.innerWidth < 900);
}

function renderRouteChip(filtered) {
  const item = filtered.find((x) => x.spot.id === state.selectedSpotId);
  const hideOnDesktopDetail = state.detailOpen && window.innerWidth >= 900;
  if (!item || state.pinDropMode || hideOnDesktopDetail) {
    mapRouteChip.classList.add('hidden');
    return;
  }
  const mode = getSelectedTransportMode();
  mapRouteChip.classList.remove('hidden');
  mapRouteChip.innerHTML = `${renderIcon('route')} <span>${esc(item.spot.name)} · ${item.evalResult.route.etaThere}m ${esc(mode.shortName)}${mode.estimated ? ' (est.)' : ''}</span>`;
}

function renderSelectedPreviewBanner(filtered) {
  const item = filtered.find((x) => x.spot.id === state.selectedSpotId);
  if (!item || !state.drawerCollapsed || state.detailOpen || state.pinDropMode) {
    mapSelectedPreview.classList.add('hidden');
    return;
  }
  mapSelectedPreview.classList.remove('hidden');
  mapSelectedPreview.innerHTML = `
    <div style="min-width:0;">
      <strong style="display:block;font-size:0.94rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(item.spot.name)}</strong>
      <span class="status-badge status-badge--${esc(item.evalResult.status)}" style="margin-top:3px;">${esc(item.evalResult.badgeLabel)}</span>
    </div>
    <button type="button" class="btn btn--primary btn--sm" id="preview-open-detail">Details</button>
  `;
  mapSelectedPreview.querySelector('#preview-open-detail').addEventListener('click', () => {
    state.detailDetent = 'half';
    state.detailOpen = true;
    renderMapWorkspace();
  });
}

function cycleDetailDetent() {
  const order = { half: 'full', full: 'peek', peek: 'half' };
  const next = order[state.detailDetent] || 'half';
  const prev = state.detailDetent;
  state.detailDetent = next;
  sound.play(next === 'full' || (prev === 'peek' && next === 'half') ? 'expand' : 'collapse');
  renderMapWorkspace();
}

function renderDetailSheet(filtered) {
  const item = filtered.find((x) => x.spot.id === state.selectedSpotId);
  if (!item || !state.detailOpen || state.pinDropMode) {
    detailSheet.classList.add('hidden');
    detailSheet.style.height = '';
    return;
  }

  const { spot, evalResult } = item;
  const gap = getSelectedGap();
  const mode = getSelectedTransportMode();
  const isUpvoted = spotsRepo.isUpvoted(spot.id);
  const upvoteCount = spotsRepo.getUpvoteCount(spot);
  const isReported = spotsRepo.isReported(spot.id);
  const detent = state.detailDetent || 'half';
  const resizeIcon = detent === 'full' ? renderIcon('chevronDown') : renderIcon('chevronUp');
  const resizeLabel = detent === 'full' ? 'Shrink details' : detent === 'peek' ? 'Expand details' : 'Expand details fully';

  detailSheet.classList.remove('hidden', 'detail-sheet--peek', 'detail-sheet--half', 'detail-sheet--full', 'is-dragging');
  detailSheet.classList.add(`detail-sheet--${detent}`);
  detailSheet.style.height = '';

  // On mobile, collapse the background list drawer when peeking/viewing details so the real map shines through
  if (window.innerWidth < 900 && detent === 'peek' && !state.drawerCollapsed) {
    state.drawerCollapsed = true;
    syncDrawerCollapsedUI(filtered.length);
  }

  const decisionHtml = gap
    ? `
      <div class="decision-card decision-card--${esc(evalResult.status)}">
        <div class="decision-headline">
          ${
            !evalResult.isOpen
              ? `Closed during gap · Opens ${esc(formatTime12h(spot.openTime))}`
              : evalResult.status === 'too-tight'
                ? `Too tight · Trip takes ${evalResult.route.roundTripMin}m + ${state.bufferMin}m buffer`
                : `Stay ${evalResult.usableMin} min · Leave by ${esc(evalResult.leaveByLabel)}`
          }
        </div>
        <div class="decision-math-line">
          ${gap.durationMin}m gap − ${evalResult.route.etaThere}m there − ${evalResult.route.etaBack}m back − ${state.bufferMin}m buffer
        </div>
        <div class="buffer-control">
          <span>Gate/pack-up buffer</span>
          <span class="buffer-stepper">
            <button type="button" id="buf-minus" aria-label="Decrease buffer">−</button>
            <strong>${state.bufferMin}m</strong>
            <button type="button" id="buf-plus" aria-label="Increase buffer">+</button>
          </span>
        </div>
      </div>
    `
    : `
      <div class="decision-card decision-card--browse">
        <div class="decision-headline">${evalResult.route.etaThere} min ${esc(mode.shortName.toLowerCase())} · ${esc(evalResult.route.distanceLabel)} away</div>
        <div class="decision-math-line">Select a class gap in the top bar to see your exact stay time.</div>
      </div>
    `;

  detailSheet.innerHTML = `
    <div class="detail-drag-header" id="detail-drag-header">
      <div class="detail-grabber-bar" aria-hidden="true"></div>
      <div class="detail-hero">
        ${renderCategoryBanner(spot.category)}
      </div>
      <div class="detail-sheet-controls">
        <button type="button" class="icon-btn detail-ctrl-btn detail-resize-btn" id="detail-resize-btn" aria-label="${esc(resizeLabel)}" title="${esc(resizeLabel)}">
          ${resizeIcon}
        </button>
        <button type="button" class="icon-btn detail-ctrl-btn" id="detail-close-btn" aria-label="Close details" title="Close details">
          ${renderIcon('x')}
        </button>
      </div>
    </div>

    <div class="detail-scroll">
      <div class="detail-content">
        <div>
          <h2 class="detail-title">${esc(spot.name)}</h2>
          <div class="spot-card-pills" style="margin-top:5px;">
            <span class="cat-pill">${esc(spot.category)}</span>
            <span class="cat-pill">${esc(spot.budget || '₱')}</span>
            <span class="cat-pill">${esc(formatTime12h(spot.openTime))}–${esc(formatTime12h(spot.closeTime))}</span>
            ${spot.userAdded ? `<span class="user-added-badge">User-Added</span>` : ''}
            ${isReported ? `<span class="reported-badge">Reported</span>` : ''}
          </div>
        </div>

        ${decisionHtml}

        ${
          spot.userAdded
            ? `<div class="spot-added-by" style="font-size:0.84rem;">${renderIcon('user')}<span>Added by: <strong>${esc(spot.addedBy || 'Community Student')}</strong></span></div>`
            : ''
        }

        <p class="detail-desc">${esc(spot.description)}</p>

        ${(spot.tags || []).length ? `<div class="spot-tag-row">${spot.tags.map((t) => `<span class="chip" style="padding:4px 10px;font-size:0.76rem;min-height:30px;">${esc(t)}</span>`).join('')}</div>` : ''}
      </div>
    </div>

    <div class="detail-footer">
      <div class="detail-actions">
        <button type="button" class="btn ${isUpvoted ? 'btn--success' : 'btn--secondary'} upvote-btn" data-upvote-id="${esc(spot.id)}">
          ${renderIcon('upvote')} <span>${isUpvoted ? 'Upvoted' : 'Upvote'} (${upvoteCount})</span>
        </button>
        <button type="button" class="btn ${isReported ? 'btn--danger' : 'btn--secondary'}" data-report-id="${esc(spot.id)}">
          ${renderIcon('flag')} <span>${isReported ? 'Reported' : 'Report'}</span>
        </button>
      </div>
    </div>
  `;

  // Smooth live drag + tap-to-cycle detents on mobile (< 900px)
  const dragHeader = detailSheet.querySelector('#detail-drag-header');
  if (dragHeader) {
    let startY = null;
    let startTime = 0;
    let startHeight = 0;
    let moved = false;

    dragHeader.addEventListener('pointerdown', (e) => {
      if (window.innerWidth >= 900 || e.target.closest('button')) return;
      try { dragHeader.setPointerCapture(e.pointerId); } catch {}
      startY = e.clientY;
      startTime = performance.now();
      startHeight = detailSheet.getBoundingClientRect().height;
      moved = false;
      detailSheet.classList.add('is-dragging');
    });

    dragHeader.addEventListener('pointermove', (e) => {
      if (startY === null || window.innerWidth >= 900) return;
      const dy = e.clientY - startY;
      if (Math.abs(dy) > 5) moved = true;
      const workspaceH = document.getElementById('map-workspace').getBoundingClientRect().height || window.innerHeight;
      const nextH = Math.max(84, Math.min(workspaceH * 0.92, startHeight - dy));
      detailSheet.style.height = `${nextH}px`;
    });

    const finishDrag = (e) => {
      if (startY === null) return;
      const elapsed = Math.max(1, performance.now() - startTime);
      const dy = e.clientY - startY;
      const velocity = dy / elapsed; // px/ms (+ is downward)
      const finalH = detailSheet.getBoundingClientRect().height;
      const workspaceH = document.getElementById('map-workspace').getBoundingClientRect().height || window.innerHeight;
      const wasTap = !moved;

      startY = null;
      detailSheet.classList.remove('is-dragging');
      detailSheet.style.height = '';

      if (wasTap) {
        cycleDetailDetent();
        return;
      }

      const peekH = Math.max(196, workspaceH * 0.28);
      const halfH = workspaceH * 0.54;
      const fullH = workspaceH * 0.88;

      if (finalH < 120 || (state.detailDetent === 'peek' && velocity > 0.55 && dy > 40)) {
        sound.play('close');
        state.detailOpen = false;
        renderMapWorkspace();
        return;
      }

      let target;
      // Short fast flicks step one detent; long drags always snap to the nearest detent to where you released
      const isShortFlick = Math.abs(dy) < 160;
      if (isShortFlick && velocity < -0.45) {
        target = state.detailDetent === 'peek' ? 'half' : 'full';
      } else if (isShortFlick && velocity > 0.45) {
        target = state.detailDetent === 'full' ? 'half' : 'peek';
      } else {
        const dists = [
          { d: 'peek', diff: Math.abs(finalH - peekH) },
          { d: 'half', diff: Math.abs(finalH - halfH) },
          { d: 'full', diff: Math.abs(finalH - fullH) },
        ].sort((a, b) => a.diff - b.diff);
        target = dists[0].d;
      }

      const rank = { peek: 0, half: 1, full: 2 };
      const prevRank = rank[state.detailDetent] ?? 1;
      state.detailDetent = target;
      if (rank[target] !== prevRank) {
        sound.play(rank[target] > prevRank ? 'expand' : 'collapse');
      }
      renderMapWorkspace();
    };

    dragHeader.addEventListener('pointerup', finishDrag);
    dragHeader.addEventListener('pointercancel', finishDrag);
  }

  detailSheet.querySelector('#detail-resize-btn')?.addEventListener('click', cycleDetailDetent);

  detailSheet.querySelector('#detail-close-btn').addEventListener('click', () => {
    sound.play('close');
    state.detailOpen = false;
    renderMapWorkspace();
  });

  detailSheet.querySelector('#buf-minus')?.addEventListener('click', () => {
    sound.play('press');
    state.bufferMin = Math.max(0, state.bufferMin - 2);
    persistState();
    renderMapWorkspace();
  });

  detailSheet.querySelector('#buf-plus')?.addEventListener('click', () => {
    sound.play('press');
    state.bufferMin = Math.min(30, state.bufferMin + 2);
    persistState();
    renderMapWorkspace();
  });

  detailSheet.querySelector('[data-upvote-id]').addEventListener('click', () => {
    const nowUpvoted = spotsRepo.toggleUpvote(spot.id);
    sound.play(nowUpvoted ? 'upvote' : 'unvote');
    renderMapWorkspace();
    document.querySelectorAll(`[data-upvote-id="${spot.id}"]`).forEach((el) => {
      el.classList.remove('is-popping');
      void el.offsetWidth;
      el.classList.add('is-popping');
    });
  });

  detailSheet.querySelector('[data-report-id]').addEventListener('click', () => {
    sound.play('open');
    openReportModal(spot.id);
  });
}

/* ============================================================================
   MODALS: Report, School Switcher, Schedule Menu, 2-Step Add Tambayan
   ============================================================================ */

function openReportModal(spotId) {
  const spot = spotsRepo.getById(spotId);
  if (!spot) return;

  openModal(
    `
      <div class="modal-head">
        <h2 class="modal-title" id="modal-title">Report ${esc(spot.name)}</h2>
        <button type="button" class="icon-btn icon-btn--ghost" data-close-modal aria-label="Close">${renderIcon('x')}</button>
      </div>
      <form id="report-form" class="modal-body">
        <p style="font-size:0.88rem;font-weight:700;color:var(--text-secondary);">Help keep campus info fresh. What looks wrong?</p>
        <div class="reason-list">
          ${REPORT_REASONS.map(
            (r, idx) => `
              <label class="reason-option">
                <input type="radio" name="reason" value="${esc(r)}" ${idx === 0 ? 'checked' : ''}>
                <span>${esc(r)}</span>
              </label>
            `
          ).join('')}
        </div>
        <div class="field">
          <label class="field-label" for="report-note">Optional note</label>
          <textarea id="report-note" class="textarea" placeholder="Share updated hours or details..."></textarea>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn--secondary" data-close-modal>Cancel</button>
          <button type="submit" class="btn btn--danger">Submit Report</button>
        </div>
      </form>
    `,
    'report'
  );

  document.getElementById('report-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const reason = document.querySelector('input[name="reason"]:checked')?.value || 'Other';
    const note = document.getElementById('report-note').value;
    spotsRepo.addReport(spotId, { reason, note });
    sound.play('warn');
    closeModal();
    showToast(`Thanks! Reported "${spot.name}".`, 'warn');
    renderMapWorkspace();
  });
}

function openSchoolSwitcherModal() {
  const campuses = getAllCampuses();
  openModal(
    `
      <div class="modal-head">
        <h2 class="modal-title" id="modal-title">Switch campus</h2>
        <button type="button" class="icon-btn icon-btn--ghost" data-close-modal aria-label="Close">${renderIcon('x')}</button>
      </div>
      <div class="modal-body" style="gap:10px;">
        ${campuses
          .map((c) => {
            const active = c.id === state.selectedCampusId;
            return `
              <button type="button" class="choice-card choice-card--school ${active ? 'is-selected' : ''}" data-switch-campus="${esc(c.id)}">
                <div class="campus-art" style="width:52px;height:52px;">${renderCampusArt(c.id)}</div>
                <div class="campus-info">
                  <div class="campus-name" style="font-size:0.94rem;">${esc(c.name)}</div>
                  <div class="campus-location">${esc(c.city)} · ${esc(c.region)}</div>
                </div>
                <span class="selected-check">${renderIcon('check')}</span>
              </button>
            `;
          })
          .join('')}
        <button type="button" class="btn btn--secondary btn--full" id="switcher-add-custom-btn">
          ${renderIcon('plus')} Add my school (demo)
        </button>
      </div>
    `,
    'switcher'
  );

  document.querySelectorAll('[data-switch-campus]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedCampusId = btn.getAttribute('data-switch-campus');
      state.selectedSpotId = null;
      state.detailOpen = false;
      state.pinDropMode = false;
      persistState();
      sound.play('select');
      closeModal();
      mapInstance.recenter();
      renderMapWorkspace();
      showToast(`Switched to ${getSelectedCampus().shortName}!`, 'success');
    });
  });

  document.getElementById('switcher-add-custom-btn').addEventListener('click', openCustomSchoolModal);
}

function openAccountModal() {
  const user = state.user || { name: 'Guest Student', email: '', isGuest: true };
  const initial = getUserInitial();
  const displayName = user.isGuest ? 'Guest Student' : user.name;
  const subLabel = user.isGuest ? 'Guest session · local only' : user.email || 'No email added';
  const submittedCount = state.userSpots.filter((s) => !String(s.id).includes('-s')).length;
  const upvoteCount = Object.keys(state.upvotes || {}).length;

  openModal(
    `
      <div class="modal-head">
        <h2 class="modal-title" id="modal-title">Account Settings</h2>
        <button type="button" class="icon-btn icon-btn--ghost" data-close-modal aria-label="Close">${renderIcon('x')}</button>
      </div>
      <div class="modal-body">
        <div class="account-profile-card">
          <span class="account-avatar-lg" aria-hidden="true">${initial ? esc(initial) : renderIcon('user')}</span>
          <div class="account-profile-meta">
            <div class="account-profile-name">${esc(displayName)}</div>
            <div class="account-profile-sub">${esc(subLabel)}</div>
          </div>
        </div>

        <div class="account-stats-row">
          <div class="account-stat-tile">
            <div class="account-stat-value">${submittedCount}</div>
            <div class="account-stat-label">Spots Added</div>
          </div>
          <div class="account-stat-tile">
            <div class="account-stat-value">${upvoteCount}</div>
            <div class="account-stat-label">Upvotes Given</div>
          </div>
        </div>

        <form id="account-profile-form" class="modal-body" style="gap:10px;">
          <div class="field">
            <label class="field-label" for="acct-name">Display Name (shown on “Added by:”)</label>
            <input id="acct-name" class="input" type="text" required placeholder="e.g. Alyssa" value="${esc(user.isGuest ? '' : user.name)}">
          </div>
          <div class="field">
            <label class="field-label" for="acct-email">School Email (optional)</label>
            <input id="acct-email" class="input" type="email" placeholder="you@campus.edu.ph" value="${esc(user.email || '')}">
          </div>
          <button type="submit" class="btn btn--primary btn--full">Save Profile</button>
        </form>

        <div class="account-prefs-row">
          <button type="button" class="btn btn--secondary btn--sm" id="acct-sound-btn">
            ${state.soundEnabled ? renderIcon('volumeOn') : renderIcon('volumeOff')}
            <span>${state.soundEnabled ? 'Sound: On' : 'Sound: Off'}</span>
          </button>
          <button type="button" class="btn btn--secondary btn--sm" id="acct-theme-btn">
            ${state.theme === 'dark' ? renderIcon('sun') : renderIcon('moon')}
            <span>${state.theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </div>

        <button type="button" class="btn btn--danger btn--full" id="acct-logout-btn">
          ${renderIcon('logout')} Log Out
        </button>
      </div>
    `,
    'account'
  );

  document.getElementById('account-profile-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('acct-name').value.trim();
    const email = document.getElementById('acct-email').value.trim();
    if (!name) return;
    updateUserProfile({ name, email });
    syncAccountButtons();
    sound.play('success');
    closeModal();
    showToast(`Profile saved as ${name}!`, 'success');
  });

  document.getElementById('acct-sound-btn').addEventListener('click', () => {
    const enabled = toggleSound();
    sound.setEnabled(enabled);
    syncSoundButtons();
    if (enabled) sound.play('toggleOn', { force: true });
    openAccountModal();
  });

  document.getElementById('acct-theme-btn').addEventListener('click', () => {
    const next = toggleTheme();
    sound.play(next === 'dark' ? 'toggleOff' : 'toggleOn');
    syncThemeButtons();
    if (mapInstance.isInitialized()) mapInstance.setTheme(state.theme);
    openAccountModal();
  });

  document.getElementById('acct-logout-btn').addEventListener('click', () => {
    sound.play('back');
    signOutUser();
    goToLoginPage();
  });
}

function openScheduleMenuModal() {
  const gaps = getAllGaps();
  const userLabel = state.user
    ? state.user.isGuest
      ? 'Guest session'
      : `Signed in as ${state.user.name}`
    : 'Not signed in';

  openModal(
    `
      <div class="modal-head">
        <h2 class="modal-title" id="modal-title">Schedule &amp; Account</h2>
        <button type="button" class="icon-btn icon-btn--ghost" data-close-modal aria-label="Close">${renderIcon('x')}</button>
      </div>
      <div class="modal-body">
        <p style="font-size:0.88rem;font-weight:700;color:var(--text-secondary);">
          <strong>${esc(userLabel)}</strong> · ${state.scheduleBlocks.length ? `${state.scheduleBlocks.length} classes &amp; ${gaps.length} gaps saved.` : 'No schedule loaded yet.'}
        </p>
        <button type="button" class="btn btn--primary btn--full" id="menu-edit-schedule">
          ${renderIcon('edit')} ${state.scheduleBlocks.length ? 'Edit Schedule & Gaps' : 'Add Schedule'}
        </button>
        <button type="button" class="btn btn--secondary btn--full" id="menu-replay-scan">
          ${renderIcon('replay')} Replay Tambi scan
        </button>
        <button type="button" class="btn btn--secondary btn--full" id="menu-restart-onboarding">
          ${renderIcon('school')} Revisit Setup (Steps 1–3)
        </button>
        <button type="button" class="btn btn--ghost btn--full" id="menu-sign-out" style="color:var(--badge-coral-text);">
          ${renderIcon('logout')} Switch Account / Sign Out
        </button>
      </div>
    `,
    'schedule-menu'
  );

  document.getElementById('menu-edit-schedule').addEventListener('click', () => {
    closeModal();
    state.onboardingComplete = false;
    state.onboardingStep = 3;
    state.scheduleSubView = state.scheduleBlocks.length ? 'confirm' : 'upload';
    persistState();
    renderApp();
  });

  document.getElementById('menu-replay-scan').addEventListener('click', () => {
    closeModal();
    state.onboardingComplete = false;
    state.onboardingStep = 3;
    persistState();
    renderApp();
    beginTambiScan(lastScanFile);
  });

  document.getElementById('menu-restart-onboarding').addEventListener('click', () => {
    closeModal();
    goToOnboardingStep(1);
  });

  document.getElementById('menu-sign-out').addEventListener('click', () => {
    sound.play('back');
    signOutUser();
    goToLoginPage();
  });
}

/* -------- 2-Step Crowdsourced + Add Tambayan -------- */

function startPinDropMode() {
  const campus = getSelectedCampus();
  state.pinDropMode = true;
  state.detailOpen = false;
  state.drawerCollapsed = true;
  state.draftPin = {
    lng: campus.origin.lng + 0.0014,
    lat: campus.origin.lat + 0.0011,
  };
  renderMapWorkspace();
  scheduleMapResize();
}

function cancelPinDropMode() {
  state.pinDropMode = false;
  state.draftPin = null;
  lastDupWarnState = false;
  renderMapWorkspace();
  scheduleMapResize();
}

function renderPinDropBanner() {
  if (!state.pinDropMode || !state.draftPin) {
    pinDropBanner.classList.add('hidden');
    return;
  }

  const campus = getSelectedCampus();
  const mode = getSelectedTransportMode();
  const est = getRouteEstimate(campus.origin, state.draftPin, mode);
  const existing = spotsRepo.listByCampus(campus.id);
  const dup = checkDuplicateProximity(state.draftPin, existing);

  if (dup.isTooClose && !lastDupWarnState) {
    sound.play('warn');
  }
  lastDupWarnState = dup.isTooClose;

  pinDropBanner.classList.remove('hidden');
  pinDropBanner.innerHTML = `
    <div>
      <div class="pin-drop-banner-title">Step 1 of 2 · Drop a pin on the map</div>
      <div class="pin-drop-banner-sub">Tap anywhere or drag the blue pin. Currently <strong>${esc(est.distanceLabel)}</strong> (${est.etaThere}m ${esc(mode.shortName)}) from ${esc(campus.shortName)} Gate.</div>
    </div>
    ${
      dup.isTooClose
        ? `<div class="pin-dup-warning">Heads up: Only ~${dup.distanceMeters}m from <strong>${esc(dup.nearestSpot.name)}</strong>. Check it isn't a duplicate!</div>`
        : ''
    }
    <div class="pin-drop-actions">
      <button type="button" class="btn btn--secondary btn--sm" id="cancel-pin-drop-btn">Cancel</button>
      <button type="button" class="btn btn--primary btn--sm" id="confirm-pin-drop-btn">Next: Add details</button>
    </div>
  `;

  pinDropBanner.querySelector('#cancel-pin-drop-btn').addEventListener('click', cancelPinDropMode);
  pinDropBanner.querySelector('#confirm-pin-drop-btn').addEventListener('click', openAddSpotStep2Modal);
}

function openAddSpotStep2Modal() {
  const campus = getSelectedCampus();
  const selectedTags = new Set(['Wi-Fi']);
  let selectedBudget = '₱';

  openModal(
    `
      <div class="modal-head">
        <h2 class="modal-title" id="modal-title">Step 2 of 2 · Spot Details</h2>
        <button type="button" class="icon-btn icon-btn--ghost" data-close-modal aria-label="Close">${renderIcon('x')}</button>
      </div>
      <form id="add-spot-form" class="modal-body">
        <div class="spot-added-by" style="font-size:0.84rem;">${renderIcon('user')}<span>Added by: <strong>${esc(state.user?.name || 'Student')}</strong></span></div>
        <div class="field">
          <label class="field-label" for="as-name">Tambayan Name</label>
          <input id="as-name" class="input" type="text" required placeholder="e.g. Kuya Jay's Iced Coffee">
        </div>

        <div class="editor-grid" style="grid-template-columns:1fr 1fr;">
          <div class="field">
            <label class="field-label" for="as-cat">Category</label>
            <select id="as-cat" class="select">
              ${CATEGORIES.map((c) => `<option value="${esc(c.id)}">${esc(c.label)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label">Budget</label>
            <div class="budget-grid" id="as-budget-grid">
              ${['₱', '₱₱', '₱₱₱'].map((b) => `<button type="button" class="budget-pill ${b === selectedBudget ? 'is-active' : ''}" data-budget="${b}">${b}</button>`).join('')}
            </div>
          </div>
        </div>

        <div class="editor-grid" style="grid-template-columns:1fr 1fr;">
          <div class="field">
            <label class="field-label" for="as-open">Opens</label>
            <input id="as-open" class="input" type="time" required value="08:00">
          </div>
          <div class="field">
            <label class="field-label" for="as-close">Closes</label>
            <input id="as-close" class="input" type="time" required value="21:00">
          </div>
        </div>

        <div class="field">
          <label class="field-label" for="as-desc">Short Description</label>
          <textarea id="as-desc" class="textarea" required placeholder="What makes this a great break spot?"></textarea>
        </div>

        <div class="field">
          <label class="field-label">Tags</label>
          <div class="tag-toggle-grid" id="as-tag-grid">
            ${ALL_TAGS.filter((t) => t !== '₱')
              .map(
                (t) =>
                  `<button type="button" class="chip chip--tag ${selectedTags.has(t) ? 'is-active' : ''}" data-new-tag="${esc(t)}">${esc(t)}</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="modal-actions">
          <button type="button" class="btn btn--secondary" data-close-modal>Back to pin</button>
          <button type="submit" class="btn btn--success">Add Tambayan</button>
        </div>
      </form>
    `,
    'add-spot'
  );

  document.querySelectorAll('[data-budget]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedBudget = btn.getAttribute('data-budget');
      document.querySelectorAll('[data-budget]').forEach((el) => el.classList.toggle('is-active', el === btn));
    });
  });

  document.querySelectorAll('[data-new-tag]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = btn.getAttribute('data-new-tag');
      if (selectedTags.has(t)) selectedTags.delete(t);
      else selectedTags.add(t);
      btn.classList.toggle('is-active', selectedTags.has(t));
    });
  });

  document.getElementById('add-spot-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('as-name').value.trim();
    const category = document.getElementById('as-cat').value;
    const openTime = document.getElementById('as-open').value;
    const closeTime = document.getElementById('as-close').value;
    const description = document.getElementById('as-desc').value.trim();
    if (!name || !description) return;

    const tags = [...selectedTags];
    if (selectedBudget === '₱' && !tags.includes('₱')) tags.push('₱');

    const spot = spotsRepo.add({
      campusId: campus.id,
      name,
      category,
      lng: state.draftPin?.lng ?? campus.origin.lng + 0.0014,
      lat: state.draftPin?.lat ?? campus.origin.lat + 0.0011,
      openTime,
      closeTime,
      budget: selectedBudget,
      description,
      tags,
      userAdded: true,
      addedBy: state.user?.name || 'Student',
    });

    state.pinDropMode = false;
    state.draftPin = null;
    state.activeCategory = 'All';
    state.activeTags = [];
    state.userAddedOnly = false;
    state.selectedSpotId = spot.id;
    state.detailOpen = true;
    state.drawerCollapsed = false;

    closeModal();
    sound.play('celebrate');
    launchConfetti();
    showToast(`Added "${spot.name}" to ${campus.shortName}!`, 'success');
    mapInstance.focusOnPoint(spot.lng, spot.lat);
    renderMapWorkspace();
    scheduleMapResize();
  });
}

/* ============================================================================
   GLOBAL EVENT WIRING
   ============================================================================ */

// Unlock Web Audio cleanly on the very first user gesture (iOS Safari safe)
function unlockAudioOnce() {
  sound.unlock();
  document.removeEventListener('pointerdown', unlockAudioOnce);
  document.removeEventListener('keydown', unlockAudioOnce);
}
document.addEventListener('pointerdown', unlockAudioOnce, { passive: true });
document.addEventListener('keydown', unlockAudioOnce);

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-action="toggle-sound"]')) {
    const enabled = toggleSound();
    sound.setEnabled(enabled);
    syncSoundButtons();
    if (enabled) {
      sound.play('toggleOn', { force: true });
      showToast('Sound effects on', 'success', 1800);
    } else {
      showToast('Sound effects muted', 'default', 1800);
    }
    return;
  }

  if (e.target.closest('[data-action="toggle-theme"]')) {
    const next = toggleTheme();
    sound.play(next === 'dark' ? 'toggleOff' : 'toggleOn');
    syncThemeButtons();
    if (mapInstance.isInitialized()) {
      mapInstance.setTheme(state.theme);
    }
    return;
  }

  if (e.target.closest('[data-action="open-account"]')) {
    sound.play('open');
    openAccountModal();
    return;
  }

  if (e.target.closest('[data-close-modal]') || e.target.id === 'modal-backdrop') {
    sound.play('close');
    closeModal();
  }
});

obBackBtn.addEventListener('click', () => {
  sound.play('back');
  if (state.onboardingStep > 1) {
    goToOnboardingStep(state.onboardingStep - 1);
  } else {
    goToLoginPage();
  }
});

// Swipe gesture on mobile drawer handle (swipe up to expand, down to collapse)
let drawerSwipeStartY = null;
let drawerSwiped = false;
const drawerHandleZone = document.getElementById('drawer-handle-zone');

drawerHandleZone.addEventListener('pointerdown', (e) => {
  drawerSwipeStartY = e.clientY;
  drawerSwiped = false;
});

drawerHandleZone.addEventListener('pointermove', (e) => {
  if (drawerSwipeStartY === null || window.innerWidth >= 900) return;
  const dy = e.clientY - drawerSwipeStartY;
  if (Math.abs(dy) > 36) {
    drawerSwiped = true;
    const shouldCollapse = dy > 0;
    if (state.drawerCollapsed !== shouldCollapse) {
      state.drawerCollapsed = shouldCollapse;
      renderMapWorkspace();
      scheduleMapResize();
    }
    drawerSwipeStartY = null;
  }
});

drawerHandleZone.addEventListener('pointerup', () => {
  drawerSwipeStartY = null;
});

mobileSheetToggle.addEventListener('click', () => {
  if (drawerSwiped) {
    drawerSwiped = false;
    return;
  }
  state.drawerCollapsed = !state.drawerCollapsed;
  sound.play(state.drawerCollapsed ? 'collapse' : 'expand');
  renderMapWorkspace();
  scheduleMapResize();
});

desktopCollapseBtn.addEventListener('click', () => {
  state.drawerCollapsed = true;
  sound.play('collapse');
  renderMapWorkspace();
  scheduleMapResize();
});

showSpotsPill.addEventListener('click', () => {
  state.drawerCollapsed = false;
  sound.play('expand');
  renderMapWorkspace();
  scheduleMapResize();
});

document.getElementById('map-zoom-in').innerHTML = renderIcon('plus');
document.getElementById('map-zoom-out').innerHTML = renderIcon('minus');
document.getElementById('map-recenter').innerHTML = renderIcon('recenter');
const tokenBtnEl = document.getElementById('map-token-btn');
tokenBtnEl.innerHTML = renderIcon('key');
tokenBtnEl.classList.toggle('hidden', !IS_DEV);

document.getElementById('map-zoom-in').addEventListener('click', () => {
  sound.play('press');
  mapInstance.zoomIn();
});
document.getElementById('map-zoom-out').addEventListener('click', () => {
  sound.play('press');
  mapInstance.zoomOut();
});
document.getElementById('map-recenter').addEventListener('click', () => {
  sound.play('press');
  mapInstance.recenter();
});
document.getElementById('map-token-btn').addEventListener('click', () => {
  sound.play('open');
  openMapboxTokenModal();
});

window.addEventListener('resize', () => {
  if (state.onboardingComplete) {
    if (window.innerWidth >= 900) {
      detailSheet.style.height = '';
    }
    const count = getFilteredEvaluatedSpots(getEvaluatedCampusSpots()).length;
    syncDrawerCollapsedUI(count);
    mapInstance.resize();
  }
});

// Global Escape priority: Modal -> Pin Drop -> Detail Sheet -> School Search Clear
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;

  if (activeModal) {
    closeModal();
    return;
  }

  if (state.onboardingComplete && state.pinDropMode) {
    cancelPinDropMode();
    return;
  }

  if (state.onboardingComplete && state.detailOpen) {
    state.detailOpen = false;
    renderMapWorkspace();
    return;
  }

  if (!state.onboardingComplete && state.onboardingStep === 1 && state.schoolSearch) {
    state.schoolSearch = '';
    const input = onboardingContent.querySelector('#school-search-input');
    if (input) input.value = '';
    renderSchoolResultsArea();
  }
});

/* ---------------- Boot ---------------- */
document.documentElement.setAttribute('data-theme', state.theme);
sound.setEnabled(state.soundEnabled);
if (!state.user && !state.onboardingComplete) {
  window.location.replace(`login.html${window.location.search}`);
} else {
  renderApp();
}
