/* ============================================================================
   tambay. — Gentle Web Audio Sound Effects Engine
   Plays real CC0 studio-rendered soft MP3s (romainsimon/uisfx "soft" pack).
   Calibrated quiet & warm (low master gain + gentle low-pass filter).
   ============================================================================ */

const MASTER_GAIN = 0.26;
const WARM_LOWPASS_HZ = 6800;
const MAX_CONCURRENT_VOICES = 3;

export const SOUND_FILES = {
  press: 'assets/sfx/press.mp3',
  select: 'assets/sfx/select.mp3',
  toggleOn: 'assets/sfx/toggle-on.mp3',
  toggleOff: 'assets/sfx/toggle-off.mp3',
  upvote: 'assets/sfx/reaction.mp3',
  unvote: 'assets/sfx/deselect.mp3',
  open: 'assets/sfx/open.mp3',
  close: 'assets/sfx/close.mp3',
  expand: 'assets/sfx/expand.mp3',
  collapse: 'assets/sfx/collapse.mp3',
  back: 'assets/sfx/back.mp3',
  drop: 'assets/sfx/drop.mp3',
  scanTick: 'assets/sfx/progress-step.mp3',
  celebrate: 'assets/sfx/achievement.mp3',
  success: 'assets/sfx/success.mp3',
  warn: 'assets/sfx/warning.mp3',
  delete: 'assets/sfx/delete.mp3',
};

const CUE_CONFIG = {
  press: { gain: 0.55, cooldown: 55 },
  select: { gain: 0.65, cooldown: 55 },
  toggleOn: { gain: 0.60, cooldown: 55 },
  toggleOff: { gain: 0.58, cooldown: 55 },
  upvote: { gain: 0.78, cooldown: 70 },
  unvote: { gain: 0.50, cooldown: 70 },
  open: { gain: 0.55, cooldown: 80 },
  close: { gain: 0.52, cooldown: 80 },
  expand: { gain: 0.58, cooldown: 100 },
  collapse: { gain: 0.55, cooldown: 100 },
  back: { gain: 0.55, cooldown: 70 },
  drop: { gain: 0.68, cooldown: 180 },
  scanTick: { gain: 0.34, cooldown: 280 },
  celebrate: { gain: 0.85, cooldown: 400 },
  success: { gain: 0.72, cooldown: 180 },
  warn: { gain: 0.55, cooldown: 240 },
  delete: { gain: 0.55, cooldown: 100 },
};

class SoundEngine {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.masterNode = null;
    this.filterNode = null;
    this.buffers = new Map();
    this.loading = new Map();
    this.lastPlayedAt = new Map();
    this.activeVoices = 0;
    this.unlocked = false;
  }

  _hasBrowserAudio() {
    return typeof window !== 'undefined' && Boolean(window.AudioContext || window.webkitAudioContext);
  }

  _ensureContext() {
    if (this.ctx || !this._hasBrowserAudio()) return this.ctx;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.filterNode = this.ctx.createBiquadFilter();
      this.filterNode.type = 'lowpass';
      this.filterNode.frequency.value = WARM_LOWPASS_HZ;
      this.filterNode.Q.value = 0.5;

      this.masterNode = this.ctx.createGain();
      this.masterNode.gain.value = MASTER_GAIN;

      this.filterNode.connect(this.masterNode);
      this.masterNode.connect(this.ctx.destination);
    } catch (err) {
      this.ctx = null;
    }
    return this.ctx;
  }

  _loadBuffer(cue) {
    if (this.buffers.has(cue)) return Promise.resolve(this.buffers.get(cue));
    if (this.loading.has(cue)) return this.loading.get(cue);

    const url = SOUND_FILES[cue];
    if (!url || typeof fetch !== 'function') return Promise.resolve(null);

    const ctx = this._ensureContext();
    if (!ctx) return Promise.resolve(null);

    const promise = fetch(url)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((arr) => (arr ? ctx.decodeAudioData(arr) : null))
      .then((buf) => {
        if (buf) this.buffers.set(cue, buf);
        this.loading.delete(cue);
        return buf;
      })
      .catch(() => {
        this.loading.delete(cue);
        return null;
      });

    this.loading.set(cue, promise);
    return promise;
  }

  _preloadAll() {
    for (const cue of Object.keys(SOUND_FILES)) {
      this._loadBuffer(cue);
    }
  }

  /**
   * Unlocks Web Audio on the first trusted user gesture (iOS Safari compatible)
   * and quietly preloads the soft MP3 cues into memory.
   */
  unlock() {
    if (!this._hasBrowserAudio()) return;
    const ctx = this._ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (!this.unlocked) {
      this.unlocked = true;
      this._preloadAll();
    }
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
  }

  isEnabled() {
    return this.enabled;
  }

  play(cue, { force = false } = {}) {
    if (!force && !this.enabled) return;
    if (!SOUND_FILES[cue] || typeof window === 'undefined') return;

    const cfg = CUE_CONFIG[cue] || { gain: 0.55, cooldown: 60 };
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.lastPlayedAt.get(cue) || 0;
    if (now - prev < cfg.cooldown) return;
    this.lastPlayedAt.set(cue, now);

    if (this.activeVoices >= MAX_CONCURRENT_VOICES) return;

    const ctx = this._ensureContext();
    if (ctx && this.filterNode) {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const cached = this.buffers.get(cue);
      if (cached) {
        this._playBuffer(cached, cfg.gain);
      } else {
        this._loadBuffer(cue).then((buf) => {
          if (buf && (force || this.enabled) && this.activeVoices < MAX_CONCURRENT_VOICES) {
            this._playBuffer(buf, cfg.gain);
          }
        });
      }
      return;
    }

    // Graceful HTMLAudioElement fallback
    this._playFallbackAudio(cue, cfg.gain);
  }

  _playBuffer(buffer, cueGain) {
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const gain = this.ctx.createGain();
      gain.gain.value = cueGain;

      src.connect(gain);
      gain.connect(this.filterNode);

      this.activeVoices += 1;
      src.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
        src.disconnect();
        gain.disconnect();
      };
      src.start(0);
    } catch (err) {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    }
  }

  _playFallbackAudio(cue, cueGain) {
    if (typeof Audio === 'undefined') return;
    try {
      const el = new Audio(SOUND_FILES[cue]);
      el.volume = Math.max(0, Math.min(1, MASTER_GAIN * cueGain));
      this.activeVoices += 1;
      const done = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
      };
      el.addEventListener('ended', done, { once: true });
      el.addEventListener('error', done, { once: true });
      el.play().catch(done);
    } catch (err) {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    }
  }
}

export const sound = new SoundEngine();
