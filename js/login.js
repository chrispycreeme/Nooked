/* ============================================================================
   tambay. — Standalone Login Page Controller
   Shares `tambay_state_v1` in localStorage with `index.html` and loads zero
   mapping libraries so sign-in feels instant on mobile.
   ============================================================================ */

import { renderIcon, renderTambi } from './mascot.js';
import { setUser, state, toggleSound, toggleTheme } from './state.js';
import { sound } from './sound.js';

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message, variant = 'default', durationMs = 2000) {
  const region = document.getElementById('toast-region');
  if (!region) return;
  const el = document.createElement('div');
  el.className = `toast ${variant !== 'default' ? `toast--${variant}` : ''}`;
  el.textContent = message;
  region.appendChild(el);
  window.setTimeout(() => el.remove(), durationMs);
}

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

function goToMainApp() {
  window.location.href = `index.html${window.location.search}`;
}

function renderLogin() {
  const root = document.getElementById('login-root');
  if (!root) return;

  const savedName = state.user?.isGuest ? '' : state.user?.name || '';
  const savedEmail = state.user?.email || '';
  const hasExistingSession = Boolean(state.user);

  root.innerHTML = `
    <div class="login-shell">
      <div class="login-card">
        <div class="login-mascot">${renderTambi('welcome')}</div>
        <div class="brand-wordmark brand-wordmark--lg">tambay<span class="brand-dot">.</span></div>
        <p class="login-tagline">Turn your vacant hours into your next tambayan.</p>

        <form id="login-form" class="login-form" novalidate>
          <div class="field">
            <label class="field-label" for="login-name">Nickname or Name</label>
            <input id="login-name" class="input" type="text" placeholder="e.g. Carlo, Bea, Miggy" value="${esc(savedName)}" autocomplete="given-name">
          </div>
          <div class="field">
            <label class="field-label" for="login-email">School Email (optional)</label>
            <input id="login-email" class="input" type="email" placeholder="you@campus.edu.ph" value="${esc(savedEmail)}" autocomplete="email">
          </div>
          <button type="submit" class="btn btn--primary btn--lg btn--full">Let's Go</button>
        </form>

        <div class="divider-or">or</div>

        <button type="button" id="guest-btn" class="btn btn--secondary btn--full">
          Continue as Guest
        </button>

        ${
          hasExistingSession
            ? `<button type="button" id="resume-session-btn" class="btn btn--ghost btn--sm" style="margin-top:2px;">
                 Continue as ${esc(state.user.name)} →
               </button>`
            : ''
        }
      </div>
    </div>
  `;

  root.querySelector('#login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    sound.play('press');
    const name = root.querySelector('#login-name').value.trim() || 'Student';
    const email = root.querySelector('#login-email').value.trim();
    setUser({ name, email, isGuest: false });
    goToMainApp();
  });

  root.querySelector('#guest-btn').addEventListener('click', () => {
    sound.play('press');
    setUser({ name: 'Guest Student', email: '', isGuest: true });
    goToMainApp();
  });

  root.querySelector('#resume-session-btn')?.addEventListener('click', () => {
    sound.play('press');
    goToMainApp();
  });
}

// Unlock Web Audio cleanly on first trusted gesture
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
      showToast('Sound effects on', 'success', 1600);
    } else {
      showToast('Sound effects muted', 'default', 1600);
    }
    return;
  }

  if (e.target.closest('[data-action="toggle-theme"]')) {
    const next = toggleTheme();
    sound.play(next === 'dark' ? 'toggleOff' : 'toggleOn');
    syncThemeButtons();
  }
});

// Boot
document.documentElement.setAttribute('data-theme', state.theme);
sound.setEnabled(state.soundEnabled);
syncThemeButtons();
syncSoundButtons();
renderLogin();
