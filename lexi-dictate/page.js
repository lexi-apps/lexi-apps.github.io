// LexiDictate (/lexi-dictate/) — Hex x Lexi Apps live mascot & acoustic stage,
// 6-accent theme sync, shared header dropdowns/menu, and lazy 3D glyph crystal.
import { setupDropdowns, setupMenu } from '/dropdowns.js';

const menuCtrl = setupMenu();
setupDropdowns();

const htmlEl = document.documentElement;
htmlEl.classList.add('is-ready');

/* ========================================================================
   Localized Hidden DOM Messages (Works on 9 built langs + source preview)
   ======================================================================== */

function getDocLang() {
  return String(htmlEl.lang || 'en').trim().toLowerCase();
}

function getDemoAudioLang() {
  return getDocLang().startsWith('tr') ? 'tr' : 'en';
}

function msgEl(name, lang) {
  const m = document.querySelector('[data-msg="' + name + '"]');
  if (!m) return null;
  const spans = Array.from(m.children).filter((c) => c.hasAttribute('data-lang'));
  if (!spans.length) return m;
  const want = lang || getDemoAudioLang();
  return spans.find((s) => s.getAttribute('data-lang') === want) || spans[0];
}

function msgText(name, lang) {
  const e = msgEl(name, lang);
  return e ? e.textContent.trim() : '';
}

/* ========================================================================
   Real Mascot Voice Manifest (30ms RMS Envelopes from Local MP3s)
   Root-relative paths work identically across all 9 language URLs.
   ======================================================================== */

const ASSET_MASCOT = '/lexi-dictate/assets/mascot/';
const ASSET_AUDIO = '/lexi-dictate/assets/audio/';

const AUDIO_MANIFEST = {
  'tr-dictate-1': {
    src: ASSET_AUDIO + 'tr-dictate-1.mp3',
    duration: 1.283,
    stepMs: 30,
    env: [0.39,0.75,0.77,0.32,0.76,0.81,0.74,0.56,0,0,0,0,0,0,0,0.62,0.75,0.26,0,0,0.33,0.63,0.49,0.52,1,0.86,0.96,0.82,0.64,0.3,0,0,0.15,0.58,0.51,0.11,0.16,0.36,0.35,0.27,0.03,0,0]
  },
  'tr-dictate-2': {
    src: ASSET_AUDIO + 'tr-dictate-2.mp3',
    duration: 1.696,
    stepMs: 30,
    env: [0.82,1,0.89,0.43,0.28,0,0,0.36,0.93,0.99,0.93,0.89,0.8,0.41,0.11,0.47,0.8,0.74,0.59,0.03,0.33,0.24,0,0,0.37,0.58,0.57,0.28,0,0,0,0,0,0,0.35,0.74,0.91,0.9,0.88,0.81,0.66,0.66,0.72,0.68,0.46,0.41,0.49,0.52,0.29,0.15,0.31,0.4,0.27,0,0,0,0]
  },
  'en-dictate-1': {
    src: ASSET_AUDIO + 'en-dictate-1.mp3',
    duration: 1.69,
    stepMs: 30,
    env: [0.24,0.6,0.76,0.99,1,0.69,0.24,0.11,0.23,0.19,0.17,0.03,0,0,0,0,0,0,0,0,0,0,0,0,0.38,0.8,0.59,0.33,0.62,0.66,0.25,0,0,0,0.5,0.52,0.6,0.2,0,0.15,0.53,0.91,0.65,0.34,0,0.2,0.3,0.31,0.56,0.72,0.74,0.77,0.72,0.35,0.02,0,0]
  },
  'en-dictate-2': {
    src: ASSET_AUDIO + 'en-dictate-2.mp3',
    duration: 1.929,
    stepMs: 30,
    env: [0.27,0.38,0.55,1,0.95,0.5,0.37,0.46,0.32,0,0,0,0.27,0.29,0.02,0,0.11,0.42,0.57,0.87,0.98,0.83,0.64,0.4,0.17,0.21,0.35,0.33,0,0,0,0,0,0,0,0,0,0,0,0,0.5,0.72,0.85,0.73,0.7,0.44,0.64,0.78,0.69,0.14,0,0.4,0.58,0.69,0.55,0.68,0.75,0.67,0.48,0.71,0.88,0.62,0.21,0,0]
  },
  'tr-voice-1': {
    src: ASSET_AUDIO + 'tr-voice-1.mp3',
    duration: 1.89,
    stepMs: 30,
    env: [0.22,0.63,1,0.87,0.74,1,0.76,0.7,0.64,0.34,0.29,0.34,0.76,0.92,0.9,0.89,0.53,0,0,0,0.19,0.31,0,0.17,0.07,0,0.24,0.75,0.55,0,0.18,0.56,0.57,0.03,0,0,0.41,0.69,0.65,0.56,0.41,0.32,0.01,0.01,0.46,0.57,0.69,0.54,0.38,0.32,0.39,0.42,0.19,0.14,0.34,0.3,0.19,0.36,0.3,0.26,0.09,0,0]
  },
  'tr-voice-2': {
    src: ASSET_AUDIO + 'tr-voice-2.mp3',
    duration: 1.747,
    stepMs: 30,
    env: [0.26,0.81,0.86,1,0.86,0.66,0.97,0.91,0.93,0.9,0.41,0,0.62,0.7,0.33,0,0.47,0.8,0.19,0.01,0.32,0.5,0.51,0.58,0.64,0.6,0.32,0.53,0.45,0.24,0.71,0.79,0.9,0.87,0.6,0.69,0.42,0.29,0.94,0.78,0.77,0.56,0.52,0.43,0.52,0.6,0.36,0.41,0.52,0.52,0.6,0.62,0.52,0.22,0.24,0.19,0.04,0,0]
  },
  'en-voice-1': {
    src: ASSET_AUDIO + 'en-voice-1.mp3',
    duration: 2.509,
    stepMs: 30,
    env: [0.35,0.67,0.68,0.59,0.53,0.58,0.52,0.57,0.55,0.53,0.61,0.67,0.61,0.5,0.57,0.69,0.67,0.44,0,0,0.09,0.64,0.7,0.45,0,0.19,0.2,0.34,0.47,0.46,0.49,0.77,0.98,1,0.97,0.82,0.71,0.66,0.63,0.65,0.39,0.22,0.35,0.17,0,0,0.05,0.23,0.34,0.44,0.56,0.66,0.66,0.18,0,0.1,0.17,0.56,0.63,0.6,0.53,0.61,0.69,0.76,0.64,0.48,0.53,0.58,0.59,0.6,0.56,0.47,0.46,0.47,0.22,0.43,0.51,0.33,0.21,0.16,0.09,0,0,0]
  },
  'en-voice-2': {
    src: ASSET_AUDIO + 'en-voice-2.mp3',
    duration: 1.53,
    stepMs: 30,
    env: [0.06,0.24,0.28,0.31,0.48,0.73,0.69,0.71,0.76,0.65,0.69,0.79,0.73,0.76,0.78,0.56,0.73,0.76,0.34,0.09,0,0.65,0.67,0.67,0.73,0.83,1,0.91,0.39,0.06,0.21,0.43,0.55,0.77,0.95,0.8,0.69,0.44,0.2,0.33,0.46,0.62,0.71,0.83,0.84,0.72,0.59,0.43,0.17,0,0,0]
  },
  'tr-instant-1': {
    src: ASSET_AUDIO + 'tr-instant-1.mp3',
    duration: 1.462,
    stepMs: 30,
    env: [0.07,0.23,0.4,0.98,1,0.99,0.93,0.75,0.65,0.74,0.75,0.87,0.92,0.79,0.86,0.78,0.83,0.85,0.79,0.3,0,0.16,0.39,0.24,0.24,0.33,0.56,0.58,0.38,0.19,0.09,0,0.37,0.49,0.28,0.04,0.33,0.4,0,0,0,0,0,0.36,0.38,0.26,0.09,0,0]
  },
  'tr-instant-2': {
    src: ASSET_AUDIO + 'tr-instant-2.mp3',
    duration: 1.699,
    stepMs: 30,
    env: [0.31,0.81,0.94,1,0.71,0.5,0.52,0.67,0.65,0.37,0.54,0.87,0.92,0.86,0.49,0.2,0.06,0.09,0.32,0.62,0.93,0.87,0.95,0.78,0.43,0.29,0.69,0.84,0.83,0.85,0.58,0.46,0.85,0.9,0.78,0.54,0.43,0.54,0.65,0.44,0.4,0.5,0.26,0,0.31,0.14,0,0,0,0,0,0,0.27,0.23,0.09,0,0]
  },
  'en-instant-1': {
    src: ASSET_AUDIO + 'en-instant-1.mp3',
    duration: 1.85,
    stepMs: 30,
    env: [0.09,0.27,0.25,0.32,0.6,0.9,1,0.63,0,0.18,0.41,0.37,0.29,0.66,0.84,0.79,0.29,0,0.11,0.45,0.66,0.6,0.66,0.53,0.24,0.11,0.03,0.27,0.72,0.78,0.81,0.69,0.59,0.35,0.44,0.41,0.11,0.09,0.44,0.59,0.13,0,0,0,0.25,0.41,0.82,0.9,0.91,0.65,0.55,0.67,0.76,0.53,0.56,0.57,0.46,0.26,0.1,0,0,0]
  },
  'en-instant-2': {
    src: ASSET_AUDIO + 'en-instant-2.mp3',
    duration: 2.09,
    stepMs: 30,
    env: [0,0.18,0.44,0.65,0.64,0.58,0.53,0.41,0.2,0,0,0,0,0,0,0,0,0,0,0,0.34,0.55,0.46,0.45,0.49,0.48,0.54,0.51,0.48,0.56,0.77,0.83,1,0.87,0.66,0,0,0,0,0.06,0.37,0.64,0.52,0.55,0.62,0.39,0.01,0.39,0.61,0.46,0.2,0.27,0.2,0.16,0.36,0.45,0.66,0.94,0.96,0.89,0.91,0.74,0.54,0.36,0.29,0.15,0,0,0,0]
  },
  'tr-gg': {
    src: ASSET_AUDIO + 'tr-gg.mp3',
    duration: 1.15,
    stepMs: 30,
    env: [0,0.06,0.51,0.57,0.18,0.23,0.73,1,0.91,0.86,0.84,0.55,0.25,0,0,0,0.29,0.82,0.61,0.7,0.83,0.82,0.57,0.44,0.45,0.45,0.56,0.63,0.56,0.41,0.37,0.38,0.22,0.26,0.32,0.25,0.04,0,0]
  },
  'en-gg': {
    src: ASSET_AUDIO + 'en-gg.mp3',
    duration: 1.341,
    stepMs: 30,
    env: [0.48,0.77,0.87,0.74,0.47,0.2,0.35,0.28,0.3,0.42,0.63,0.75,0.63,0.33,0.23,0.14,0,0,0,0,0,0,0,0.4,0.66,0.78,0.88,0.88,0.8,0.73,0.37,0,0,0.24,0.66,0.9,1,0.82,0.56,0.37,0.2,0.09,0,0,0]
  }
};

/* ========================================================================
   6-Accent Theme Engine (CSS + 3D Crystal + 2D Canvas Live Sync)
   ======================================================================== */

const ACCENTS = {
  ember:  { name: 'Ember',  hex: '#ff5a36', on: '#0a0605' },
  acid:   { name: 'Acid',   hex: '#c8ff2e', on: '#0a0d02' },
  amber:  { name: 'Amber',  hex: '#ffb224', on: '#0d0902' },
  ice:    { name: 'Ice',    hex: '#5ad8ff', on: '#02090d' },
  signal: { name: 'Signal', hex: '#ff2e4d', on: '#0a0204' },
  mono:   { name: 'Mono',   hex: '#f2f5f7', on: '#05070a' }
};

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function parseHexRgb(hex) {
  const clean = String(hex || '#ff5a36').replace('#', '').trim();
  const full = clean.length === 3
    ? clean.split('').map((ch) => ch + ch).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  return {
    r: parseInt(full.slice(0, 2), 16) || 255,
    g: parseInt(full.slice(2, 4), 16) || 90,
    b: parseInt(full.slice(4, 6), 16) || 54
  };
}

function mixRgb(a, b, t) {
  return {
    r: Math.round(a.r + (b.r - a.r) * t),
    g: Math.round(a.g + (b.g - a.g) * t),
    b: Math.round(a.b + (b.b - a.b) * t)
  };
}

function rgbToHex(c) {
  return (
    '#' +
    [c.r, c.g, c.b]
      .map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0'))
      .join('')
  );
}

const theme = {
  key: 'ember',
  hex: '#ff5a36',
  rgb: { r: 255, g: 90, b: 54 },
  brightRgb: { r: 255, g: 158, b: 120 },
  brightHex: '#ff9e78',
  deepHex: '#59160a',
  ledCoreHex: '#ffa86b',
  ledMidHex: '#ff6a38',
  ledEdgeHex: '#eb4d1e',
  ledGlowRgb: { r: 255, g: 106, b: 56 }
};

function syncThemeFromCss() {
  const computed = getComputedStyle(htmlEl).getPropertyValue('--accent').trim();
  const hex = computed || (ACCENTS[theme.key] ? ACCENTS[theme.key].hex : '#ff5a36');
  const rgb = parseHexRgb(hex);
  const white = { r: 255, g: 248, b: 240 };
  const dark = { r: 24, g: 10, b: 8 };
  const warmLed = { r: 255, g: 112, b: 52 };

  theme.hex = hex;
  theme.rgb = rgb;
  theme.brightRgb = mixRgb(rgb, white, 0.36);
  theme.brightHex = rgbToHex(theme.brightRgb);
  theme.deepHex = rgbToHex(mixRgb(rgb, dark, 0.72));

  const ledBlend = theme.key === 'mono' ? 0.28 : 0.42;
  const ledMid = mixRgb(warmLed, rgb, ledBlend);
  theme.ledGlowRgb = ledMid;
  theme.ledMidHex = rgbToHex(ledMid);
  theme.ledCoreHex = rgbToHex(mixRgb(ledMid, { r: 255, g: 244, b: 224 }, 0.46));
  theme.ledEdgeHex = rgbToHex(mixRgb(ledMid, { r: 18, g: 8, b: 12 }, 0.22));
}

function accentRgba(alpha) {
  return `rgba(${theme.rgb.r}, ${theme.rgb.g}, ${theme.rgb.b}, ${clamp(alpha, 0, 1).toFixed(4)})`;
}

function brightRgba(alpha) {
  return `rgba(${theme.brightRgb.r}, ${theme.brightRgb.g}, ${theme.brightRgb.b}, ${clamp(alpha, 0, 1).toFixed(4)})`;
}

function ledGlowRgba(alpha) {
  return `rgba(${theme.ledGlowRgb.r}, ${theme.ledGlowRgb.g}, ${theme.ledGlowRgb.b}, ${clamp(alpha, 0, 1).toFixed(4)})`;
}

/* ========================================================================
   State & Mode Metadata
   ======================================================================== */

let currentLang = getDemoAudioLang();
let currentMode = 'dictate';
let soundEnabled = true;
let hintState = 'idle';
let showcaseFlipped = false;

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const MODE_META = {
  dictate: {
    legend: 'Right Alt',
    glyph: 'mic',
    startMsg: 'announce-dictate-start',
    doneMsg: 'announce-dictate-done'
  },
  voice: {
    legend: 'Right Alt',
    glyph: 'translate',
    startMsg: 'announce-voice-start',
    doneMsg: 'announce-voice-done'
  },
  instant: {
    legend: 'Alt + W',
    glyph: 'translate',
    startMsg: 'announce-instant-start',
    doneMsg: 'announce-instant-done'
  }
};

/* ========================================================================
   Exact Normalized Visor & Face Geometry (Measured from 512x512 Sprites)
   ======================================================================== */

const VISOR_GEOM = {
  idle: {
    cx: 0.4619, cy: 0.3662, w: 0.4199, h: 0.3340, tilt: 0.052,
    eyeCx: 0.452, eyeCy: 0.348, eyeHalfSep: 0.098,
    mouthCx: 0.456, mouthCy: 0.434, gazeRangeX: 0.036, gazeRangeY: 0.025
  },
  speak: {
    cx: 0.4629, cy: 0.3955, w: 0.4023, h: 0.3184, tilt: 0.036,
    eyeCx: 0.453, eyeCy: 0.376, eyeHalfSep: 0.096,
    mouthCx: 0.474, mouthCy: 0.470, gazeRangeX: 0.034, gazeRangeY: 0.022,
    micCx: 0.3750, micCy: 0.5498, micR: 0.062
  },
  gg: {
    cx: 0.4639, cy: 0.3564, w: 0.4277, h: 0.3379, tilt: 0.026,
    eyeCx: 0.457, eyeCy: 0.338, eyeHalfSep: 0.104,
    mouthCx: 0.462, mouthCy: 0.442, gazeRangeX: 0.020, gazeRangeY: 0.015
  }
};

/* ========================================================================
   DOM References
   ======================================================================== */

const accentNameEl = document.getElementById('accent-name');
const accentChoiceBtns = Array.from(document.querySelectorAll('[data-accent-choice]'));
const soundToggleBtn = document.getElementById('soundToggle');
const modeButtons = Array.from(document.querySelectorAll('.ld-mode-switch__btn'));

const heroEl = document.getElementById('demo-stage');
const heroShow = document.getElementById('heroShow');
const mascotWrap = document.getElementById('lexiMascotWrap');
const mascotImg = document.getElementById('lexiMascotImg');
const demoKeycap = document.getElementById('demoKeycap');
const keycapLegend = document.getElementById('keycapLegend');
const keycapHint = document.getElementById('keycapHint');
const keycapGlyphMic = document.getElementById('keycapGlyphMic');
const keycapGlyphTranslate = document.getElementById('keycapGlyphTranslate');
const demoLiveStatus = document.getElementById('demoLiveStatus');
const jumpDemoBtn = document.getElementById('jumpDemoBtn');

const showcaseTabs = Array.from(document.querySelectorAll('.ld-showcase__tab'));
const showcasePanels = Array.from(document.querySelectorAll('.ld-showcase__panel'));
const mockFlipBtn = document.getElementById('mockFlipBtn');
const mockFlipLabel = document.getElementById('mockFlipLabel');
const mockFlipResult = document.getElementById('mockFlipResult');
const mockSelectionText = document.getElementById('mockSelectionText');

const canvas = document.getElementById('acousticCanvas');
const ctx = canvas ? canvas.getContext('2d') : null;
const glCanvas = document.getElementById('gl');
const inspect3dBtn = document.getElementById('btn-3d-inspect');

/* ========================================================================
   Reveal Observer (for shared <footer class="final"> .reveal elements)
   ======================================================================== */

function setupReveals() {
  const els = Array.from(document.querySelectorAll('.reveal'));
  if (!els.length) return;
  if (prefersReducedMotion.matches || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.05 }
  );
  els.forEach((el) => io.observe(el));
}

/* ========================================================================
   3D Multilingual Glyph Crystal (Lazy-imported /scene.js after load idle)
   ======================================================================== */

const crystal = {
  scene: null,
  inspect: false,
  scrollQueued: false,
  lastMood: null,
  voicePulseCooldown: 0,
  lastVoiceEnergy: 0,
  lastWheelPulseAt: 0
};

function afterLoadIdle() {
  return new Promise((resolve) => {
    let started = false;
    const go = () => {
      if (started) return;
      started = true;
      if ('requestIdleCallback' in window) window.requestIdleCallback(() => resolve(), { timeout: 1000 });
      else setTimeout(resolve, 50);
    };
    if (document.readyState === 'complete') go();
    else {
      window.addEventListener('load', go, { once: true });
      setTimeout(go, 4000);
    }
  });
}

function pulseCrystal(boost) {
  if (crystal.scene && typeof crystal.scene.pulse === 'function') {
    crystal.scene.pulse(boost);
  }
}

function measureCrystalBoxes() {
  if (!crystal.scene || typeof crystal.scene.setBoxes !== 'function') return;
  const w = window.innerWidth || 1;
  const h = window.innerHeight || 1;
  const narrow = w < 720;
  const stacked = narrow || w / h <= 1;
  const heroBox = {
    cx: w * 0.5,
    cy: narrow ? Math.min(h * 0.31, 255) : Math.min(h * 0.36, 330),
    hw: w * 0.48,
    hh: narrow ? h * 0.36 : h * 0.44,
    fit: narrow ? 2.35 : 3.15,
    dim: narrow ? 0.46 : 0.52
  };
  const endBox = stacked
    ? { cx: w * 0.5, cy: h * 0.25, hw: w * 0.5, hh: h * 0.26, fit: 2.0, dim: 0.72 }
    : { cx: w * 0.75, cy: h * 0.46, hw: w * 0.25, hh: h * 0.5 - 40, fit: 2.9, dim: 0.92 };
  crystal.scene.setBoxes(heroBox, endBox);
  crystal.lastMood = null;
}

function getCrystalSectionMoods() {
  return [
    [document.getElementById('features'), { dim: 0.30, x: 0, dolly: 0.6, roll: 0 }],
    [document.getElementById('showcase'), { dim: 0.27, x: -0.55, dolly: 2.0, roll: 0.03 }],
    [document.getElementById('setup'), { dim: 0.26, x: 0.35, dolly: 2.8, roll: -0.015 }],
    [document.getElementById('support'), { dim: 0.24, x: 0.45, dolly: 3.6, roll: -0.02 }],
    [document.getElementById('faq'), { dim: 0.22, x: 0, dolly: 4.8, roll: -0.04 }]
  ].filter(([el]) => Boolean(el));
}

function updateCrystalScroll() {
  if (!crystal.scene) return;
  const vh = window.innerHeight || 1;
  const y = window.scrollY || window.pageYOffset || 0;
  const max = Math.max(1, document.documentElement.scrollHeight - vh);
  const heroH = heroEl ? Math.max(heroEl.offsetHeight, vh * 0.85) : vh;
  const morphSpan = Math.max(360, heroH * 0.82);
  const p = clamp(y / morphSpan, 0, 1);

  crystal.scene.setProgress(p);
  crystal.scene.setReturn(clamp((y - (max - vh * 0.85)) / (vh * 0.85), 0, 1));

  const moods = getCrystalSectionMoods();
  if (!moods.length) return;
  let next = moods[0][1];
  for (let i = 0; i < moods.length; i++) {
    const [el, mood] = moods[i];
    if (el.getBoundingClientRect().top <= vh * 0.62) {
      next = mood;
    }
  }
  if (next !== crystal.lastMood) {
    crystal.lastMood = next;
    const isNarrow = window.innerWidth < 900;
    crystal.scene.setMood(
      isNarrow
        ? { dim: next.dim * 0.72, x: 0, dolly: next.dolly, roll: next.roll * 0.5 }
        : next
    );
  }
}

function setCrystalInspect(next) {
  if (!crystal.scene && next) return;
  const on = Boolean(next);
  crystal.inspect = on;
  htmlEl.classList.toggle('inspect-3d', on);
  if (inspect3dBtn) {
    inspect3dBtn.setAttribute('aria-pressed', String(on));
  }
  if (on) {
    menuCtrl.close();
  } else {
    document.body.classList.remove('is-grabbing-3d');
  }
  if (crystal.scene) {
    if (typeof crystal.scene.setInteractive === 'function') {
      crystal.scene.setInteractive(on);
    }
    if (typeof crystal.scene.setInspect === 'function') {
      crystal.scene.setInspect(on);
    }
  }
}

async function initCrystalScene() {
  let forceNoGl = false;
  try {
    forceNoGl = new URLSearchParams(window.location.search).has('nogl');
  } catch (err) { /* ignore */ }

  if (prefersReducedMotion.matches) {
    htmlEl.classList.add('reduced', 'no-gl');
    return;
  }
  if (forceNoGl || !glCanvas) {
    htmlEl.classList.add('no-gl');
    return;
  }

  await afterLoadIdle();
  if (prefersReducedMotion.matches) {
    htmlEl.classList.add('reduced', 'no-gl');
    return;
  }

  try {
    const mod = await import('/scene.js');
    const scene = await mod.createScene(glCanvas);
    if (!scene) {
      htmlEl.classList.add('no-gl');
      return;
    }
    crystal.scene = scene;
    htmlEl.classList.remove('no-gl');
    scene.setAccent(theme.hex);
    measureCrystalBoxes();
    updateCrystalScroll();
    scene.start();
  } catch (err) {
    htmlEl.classList.add('no-gl');
  }
}

/* ========================================================================
   Preload Transparent Lexi Sprites (Root-Relative Production Paths)
   ======================================================================== */

const sprites = {
  idle: new Image(),
  speak: new Image(),
  gg: new Image(),
  idleBlank: new Image(),
  speakBlank: new Image(),
  ggBlank: new Image(),
  speakMicTop: new Image()
};

function isSpriteReady(img) {
  return Boolean(img && img.complete && img.naturalWidth > 0);
}

function syncCanvasReady() {
  const ready = !prefersReducedMotion.matches && isSpriteReady(sprites.idleBlank);
  stage.canvasReady = ready;
  if (heroShow) {
    heroShow.dataset.canvasReady = ready ? 'true' : 'false';
  }
}

sprites.idleBlank.addEventListener('load', syncCanvasReady);
sprites.speakBlank.addEventListener('load', syncCanvasReady);
sprites.ggBlank.addEventListener('load', syncCanvasReady);

sprites.idle.src = ASSET_MASCOT + 'lexi-idle.png';
sprites.speak.src = ASSET_MASCOT + 'lexi-speak.png';
sprites.gg.src = ASSET_MASCOT + 'lexi-gg.png';
sprites.idleBlank.src = ASSET_MASCOT + 'lexi-idle-blank.png';
sprites.speakBlank.src = ASSET_MASCOT + 'lexi-speak-blank.png';
sprites.ggBlank.src = ASSET_MASCOT + 'lexi-gg-blank.png';
sprites.speakMicTop.src = ASSET_MASCOT + 'lexi-speak-mic-top.png';

/* ========================================================================
   Voice Player + Exact 30ms Envelope Lip-Sync Engine
   ======================================================================== */

const voice = {
  clipId: null,
  audio: null,
  startSimTime: 0,
  duration: 0,
  active: false,
  usingAudio: false,
  cache: Object.create(null)
};

function getAudioElement(clipId) {
  const meta = AUDIO_MANIFEST[clipId];
  if (!meta) return null;
  if (!voice.cache[clipId]) {
    const a = new Audio(meta.src);
    a.preload = 'auto';
    voice.cache[clipId] = a;
  }
  return voice.cache[clipId];
}

function stopVoiceClip() {
  if (voice.audio) {
    try {
      voice.audio.pause();
      voice.audio.currentTime = 0;
    } catch (err) { /* ignore */ }
  }
  voice.audio = null;
  voice.clipId = null;
  voice.active = false;
  voice.usingAudio = false;
}

function playVoiceClip(clipId) {
  stopVoiceClip();
  const meta = AUDIO_MANIFEST[clipId];
  if (!meta) return 0;

  voice.clipId = clipId;
  voice.startSimTime = stage.simTime;
  voice.duration = meta.duration;
  voice.active = true;
  voice.usingAudio = false;

  if (soundEnabled) {
    const a = getAudioElement(clipId);
    if (a) {
      voice.audio = a;
      try {
        a.currentTime = 0;
        a.volume = 0.92;
        const p = a.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (voice.audio === a && voice.active) {
              voice.usingAudio = true;
            }
          }).catch(() => {
            if (voice.audio === a) {
              voice.usingAudio = false;
            }
          });
        } else {
          voice.usingAudio = true;
        }
      } catch (err) {
        voice.usingAudio = false;
      }
    }
  }

  return meta.duration;
}

function sampleVoiceEnvelope() {
  if (!voice.active || !voice.clipId) {
    return { energy: 0, active: false, elapsed: 0 };
  }
  const meta = AUDIO_MANIFEST[voice.clipId];
  if (!meta || !meta.env || !meta.env.length) {
    return { energy: 0, active: false, elapsed: 0 };
  }

  let elapsed = stage.simTime - voice.startSimTime;
  if (
    voice.usingAudio &&
    voice.audio &&
    !voice.audio.paused &&
    !voice.audio.ended &&
    Number.isFinite(voice.audio.currentTime)
  ) {
    elapsed = voice.audio.currentTime;
  }

  if (elapsed < 0) elapsed = 0;
  if (elapsed >= meta.duration + 0.04) {
    voice.active = false;
    return { energy: 0, active: false, elapsed };
  }

  const pos = (elapsed * 1000) / (meta.stepMs || 30);
  const i0 = Math.floor(pos);
  const i1 = Math.min(meta.env.length - 1, i0 + 1);
  const frac = clamp(pos - i0, 0, 1);
  const v0 = meta.env[clamp(i0, 0, meta.env.length - 1)] || 0;
  const v1 = meta.env[i1] || 0;
  return {
    energy: clamp(v0 + (v1 - v0) * frac, 0, 1),
    active: true,
    elapsed
  };
}

/* ========================================================================
   Vowel & Syllable Viseme Shape Helper
   ======================================================================== */

function analyzeWordVisemes(wordText, isPulse) {
  const clean = String(wordText || '').trim();
  const hasExclaim = clean.includes('!') || Boolean(isPulse);
  const lower = clean.toLocaleLowerCase('tr-TR');
  const vowels = [];

  for (let i = 0; i < lower.length; i++) {
    const ch = lower[i];
    if ('aâ'.includes(ch)) {
      vowels.push({ open: 0.94, wide: 0.88, round: 0.14 });
    } else if ('oö'.includes(ch)) {
      vowels.push({ open: 0.86, wide: 0.40, round: 0.92 });
    } else if ('uü'.includes(ch)) {
      vowels.push({ open: 0.72, wide: 0.34, round: 0.96 });
    } else if (ch === 'e') {
      vowels.push({ open: 0.72, wide: 1.0, round: 0.10 });
    } else if ('iıîy'.includes(ch)) {
      vowels.push({ open: 0.58, wide: 0.94, round: 0.08 });
    }
  }

  const peaks = vowels.length
    ? vowels.slice(0, 3)
    : [{ open: 0.75, wide: 0.72, round: 0.35 }];

  return peaks.map((p, i) => ({
    dur: 0.14,
    open: p.open,
    wide: clamp(p.wide + (hasExclaim ? 0.08 : 0), 0.3, 1.08),
    round: p.round,
    skew: (i % 2 === 0 ? 1 : -1) * (hasExclaim ? 0.10 : 0.05),
    squint: hasExclaim ? 0.42 : 0.14
  }));
}

/* ========================================================================
   Web Audio Tactile Mechanical Keycap & Subtle Landing UI Clicks
   ======================================================================== */

let audioCtx = null;

function getAudioContext() {
  if (!soundEnabled) return null;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  if (!audioCtx) {
    try {
      audioCtx = new AudioCtor();
    } catch (err) {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playKeyDownSound() {
  const ac = getAudioContext();
  if (!ac) return;
  const now = ac.currentTime;

  const bufferSize = Math.floor(ac.sampleRate * 0.028);
  const noiseBuffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    const env = Math.pow(1 - i / bufferSize, 2.3);
    data[i] = (Math.random() * 2 - 1) * env * 0.34;
  }

  const noise = ac.createBufferSource();
  noise.buffer = noiseBuffer;

  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(980, now);
  filter.Q.setValueAtTime(1.3, now);

  const noiseGain = ac.createGain();
  noiseGain.gain.setValueAtTime(0.26, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ac.destination);
  noise.start(now);

  const osc = ac.createOscillator();
  const oscGain = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(205, now);
  osc.frequency.exponentialRampToValueAtTime(84, now + 0.05);

  oscGain.gain.setValueAtTime(0.14, now);
  oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.054);

  osc.connect(oscGain);
  oscGain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + 0.058);
}

function playWordHitSound(stepIndex) {
  const ac = getAudioContext();
  if (!ac) return;
  const now = ac.currentTime;
  const pitch = 560 + (stepIndex % 6) * 38;

  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(pitch, now);
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.76, now + 0.036);

  gain.gain.setValueAtTime(0.014, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + 0.046);
}

function playCardCompleteSound() {
  const ac = getAudioContext();
  if (!ac) return;
  const now = ac.currentTime;
  [587.33, 880].forEach((freq, idx) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const t0 = now + idx * 0.048;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t0);

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(0.018, t0 + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + 0.22);
  });
}

function playFinaleChime() {
  const ac = getAudioContext();
  if (!ac) return;
  const now = ac.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const t0 = now + idx * 0.04;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t0);

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(0.016, t0 + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + 0.30);
  });
}

/* ========================================================================
   Spring & Physics Primitives
   ======================================================================== */

function createSpring(initial) {
  return { val: initial, vel: 0, target: initial };
}

function stepSpring(s, stiffness, damping, dt) {
  const force = (s.target - s.val) * stiffness;
  s.vel = (s.vel + force * dt) * Math.exp(-damping * dt);
  s.val += s.vel * dt;
  return s.val;
}

/* ========================================================================
   Canvas Physics Stage & Live Procedural Face State (60 FPS Monotonic rAF)
   ======================================================================== */

const stage = {
  width: 0,
  height: 0,
  dpr: 1,
  rafId: 0,
  lastTime: 0,
  simTime: 0,
  canvasReady: false,
  phase: 'idle',
  liveMode: 'dictate',
  liveLang: currentLang,
  activeLevel: 0,
  activeTarget: 0,
  mascot: { cx: 0, cy: 0, size: 220 },
  keycap: { cx: 0, cy: 0 },
  pointer: {
    active: false,
    clientX: 0,
    clientY: 0,
    lastMoveAt: 0,
    keycapHover: false,
    mascotHover: false
  },
  lexi: {
    sprite: 'idle',
    scaleX: createSpring(1),
    scaleY: createSpring(1),
    rot: createSpring(0),
    offsetX: createSpring(0),
    offsetY: createSpring(0),
    recoilX: createSpring(0),
    recoilY: createSpring(0),
    glow: createSpring(0.38),
    perk: createSpring(0)
  },
  face: {
    gazeX: createSpring(0),
    gazeY: createSpring(0),
    saccadeX: 0,
    saccadeY: 0,
    nextSaccadeIn: 1.4,
    blinkAmount: 0,
    blinking: false,
    blinkElapsed: 0,
    nextBlinkIn: 2.6,
    doubleBlinkPending: false,
    eyeSquint: createSpring(0),
    smileBoost: createSpring(0),
    mouthOpen: createSpring(0),
    mouthWide: createSpring(0.56),
    mouthRound: createSpring(0.1),
    jawSkew: createSpring(0),
    visemeQueue: [],
    visemeTimer: 0,
    activeViseme: null,
    ggElapsed: 0
  },
  ambientParticles: [],
  shockwaves: [],
  soundRings: [],
  sparks: [],
  floatNotes: [],
  flyingWords: [],
  cards: [],
  micPill: {
    visible: false,
    alpha: 0,
    text: '',
    secondText: '',
    badge: 'TR → EN'
  },
  keycapReleaseAt: null,
  startCardBAt: null,
  ggAt: null,
  settleAt: null,
  idleAt: null,
  soundRingTimer: 0,
  noteSpawnTimer: 0,
  wordSeqCounter: 0,
  reducedMotionTimers: []
};

function clearReducedMotionTimers() {
  stage.reducedMotionTimers.forEach((id) => window.clearTimeout(id));
  stage.reducedMotionTimers = [];
}

function syncAnchors() {
  if (!canvas) return;
  const cRect = canvas.getBoundingClientRect();
  const anchorEl = mascotWrap || mascotImg;
  if (anchorEl) {
    const mRect = anchorEl.getBoundingClientRect();
    stage.mascot.cx = mRect.left - cRect.left + mRect.width * 0.5;
    stage.mascot.cy = mRect.top - cRect.top + mRect.height * 0.5;
    stage.mascot.size = mRect.width || 220;
  } else {
    stage.mascot.cx = stage.width * 0.5;
    stage.mascot.cy = 160;
    stage.mascot.size = 210;
  }
  if (demoKeycap) {
    const kRect = demoKeycap.getBoundingClientRect();
    stage.keycap.cx = kRect.left - cRect.left + kRect.width * 0.5;
    stage.keycap.cy = kRect.top - cRect.top + kRect.height * 0.5;
  } else {
    stage.keycap.cx = stage.mascot.cx;
    stage.keycap.cy = stage.mascot.cy + stage.mascot.size * 0.55;
  }
}

function getMicOrigin() {
  const s = stage.mascot.size * (stage.width < 600 ? 0.68 : 1);
  return {
    x: stage.mascot.cx + stage.lexi.offsetX.val + stage.lexi.recoilX.val - s * 0.08,
    y: stage.mascot.cy + stage.lexi.offsetY.val + stage.lexi.recoilY.val + s * 0.05
  };
}

function initAmbientParticles() {
  stage.ambientParticles = [];
  for (let i = 0; i < 30; i++) {
    stage.ambientParticles.push({
      x: Math.random(),
      y: Math.random(),
      r: 0.7 + Math.random() * 1.45,
      vx: (Math.random() - 0.5) * 0.011,
      vy: -0.008 - Math.random() * 0.014,
      phase: Math.random() * Math.PI * 2,
      warm: i % 3 === 0
    });
  }
}

function resizeStage() {
  if (!canvas || !ctx) return;
  const rect = canvas.getBoundingClientRect();
  stage.dpr = Math.min(window.devicePixelRatio || 1, 2);
  stage.width = Math.max(1, Math.floor(rect.width));
  stage.height = Math.max(1, Math.floor(rect.height));
  canvas.width = Math.floor(stage.width * stage.dpr);
  canvas.height = Math.floor(stage.height * stage.dpr);
  ctx.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
  syncAnchors();
  layoutCards();
  if (prefersReducedMotion.matches) {
    renderFrame(performance.now(), 0, true);
  }
}

/* ========================================================================
   Card Factory & Responsive Layout (Desktop / Tablet / Mobile)
   ======================================================================== */

function createCard(cfg) {
  const queue = cfg.wordQueue || [];
  return {
    id: cfg.id,
    clipId: cfg.clipId || null,
    slot: cfg.slot,
    appType: cfg.appType,
    title: cfg.title,
    badge: cfg.badge,
    incomingAuthor: cfg.incomingAuthor || '',
    incomingText: cfg.incomingText || '',
    highlightText: cfg.highlightText || '',
    replyText: cfg.initialReply || '',
    replyIsHighlight: Boolean(cfg.initialReplyHighlight),
    highlightWord: '',
    highlightWordGlow: 0,
    popupTranslation: '',
    popupDir: cfg.popupDir || 'EN → TR',
    popupAlpha: 0,
    popupVisible: false,
    fixBadge: '',
    fixBadgeAlpha: 0,
    undoBadge: '',
    undoBadgeAlpha: 0,
    showCaret: cfg.showCaret !== false,
    wordQueue: queue,
    wordSchedule: [],
    wordsLaunched: 0,
    wordsLanded: 0,
    totalWords: queue.length,
    active: false,
    clipEndAt: 0,
    pendingMorph: null,
    resolveAt: null,
    x: 0,
    y: 0,
    w: 280,
    h: 124,
    entry: createSpring(0),
    rx: createSpring(0),
    ry: createSpring(0),
    rot: createSpring(0),
    scale: createSpring(1),
    impactGlow: 0,
    done: false,
    doneAnim: 0,
    visible: false,
    mobileActive: cfg.slot === 'left'
  };
}

function startCardPlayback(card) {
  const startT = stage.simTime;
  const clipDur = card.clipId ? playVoiceClip(card.clipId) : 1.5;
  card.visible = true;
  card.mobileActive = true;
  card.active = true;
  card.entry.target = 1;
  card.clipEndAt = startT + clipDur;

  const n = card.wordQueue.length;
  card.wordSchedule = [];
  if (n === 1) {
    card.wordSchedule.push(startT + Math.min(0.28, clipDur * 0.24));
  } else if (n > 1) {
    const span = Math.max(0.45, clipDur - 0.34);
    for (let i = 0; i < n; i++) {
      card.wordSchedule.push(startT + 0.08 + (i / n) * span);
    }
  }
}

function layoutCards() {
  if (!stage.cards.length) return;
  const w = stage.width;
  const m = stage.mascot;
  const isDesktop = w >= 860;
  const isTablet = w >= 600 && w < 860;

  stage.cards.forEach((card) => {
    const hasIncoming = Boolean(card.incomingText || card.highlightText);
    const isAltQ = card.appType === 'altq';

    if (isDesktop) {
      const sideSpace = (w - m.size) * 0.5;
      card.w = Math.round(clamp(sideSpace - 58, 236, 308));
      card.h = isAltQ ? 132 : hasIncoming ? 124 : 106;
      const gap = clamp((sideSpace - card.w) * 0.34, 24, 52);
      if (card.slot === 'left') {
        card.x = clamp(
          m.cx - m.size * 0.5 - gap - card.w * 0.5,
          card.w * 0.5 + 16,
          m.cx - m.size * 0.5 - 16
        );
        card.y = Math.max(card.h * 0.5 + 88, m.cy - 6);
      } else {
        card.x = clamp(
          m.cx + m.size * 0.5 + gap + card.w * 0.5,
          m.cx + m.size * 0.5 + 16,
          w - card.w * 0.5 - 16
        );
        card.y = Math.max(card.h * 0.5 + 96, m.cy + 20);
      }
    } else if (isTablet) {
      const sideSpace = (w - m.size * 0.86) * 0.5;
      card.w = Math.round(clamp(sideSpace - 22, 192, 238));
      card.h = isAltQ ? 126 : hasIncoming ? 118 : 102;
      if (card.slot === 'left') {
        card.x = card.w * 0.5 + 14;
        card.y = Math.max(card.h * 0.5 + 84, m.cy - 12);
      } else {
        card.x = w - card.w * 0.5 - 14;
        card.y = Math.max(card.h * 0.5 + 90, m.cy + 14);
      }
    } else {
      card.w = Math.round(clamp(w - 28, 250, 344));
      card.h = isAltQ ? 108 : hasIncoming ? 98 : 84;
      card.x = w * 0.5;
      card.y = Math.max(card.h * 0.5 + 76, m.cy - m.size * 0.45);
    }
  });
}

function getCardLandingPoint(card) {
  const offsetY = card.incomingText || card.highlightText ? card.h * 0.21 : card.h * 0.14;
  return {
    x: card.x + card.rx.val,
    y: card.y + card.ry.val + offsetY
  };
}

/* ========================================================================
   Particles, Shockwaves, Flying Words & Celebration FX
   ======================================================================== */

function spawnShockwave(x, y, maxR, strong) {
  if (prefersReducedMotion.matches) return;
  stage.shockwaves.push({
    x,
    y,
    startR: strong ? 24 : 18,
    maxR: maxR || 195,
    life: 0,
    maxLife: strong ? 0.44 : 0.36,
    alpha: strong ? 0.55 : 0.32,
    lineWidth: strong ? 2.1 : 1.3
  });
}

function spawnImpactSparks(x, y, count, colorMode) {
  if (prefersReducedMotion.matches) return;
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 60 + Math.random() * 180;
    const isStar = colorMode === 'celebrate' && i % 4 === 0;
    stage.sparks.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - (colorMode === 'celebrate' ? 52 : 18),
      r: isStar ? 4.2 + Math.random() * 2.8 : 1.6 + Math.random() * 2.3,
      life: 0,
      maxLife: colorMode === 'celebrate' ? 0.65 + Math.random() * 0.45 : 0.30 + Math.random() * 0.24,
      colorMode:
        colorMode === 'emerald'
          ? 'emerald'
          : i % 3 === 0
            ? 'bright'
            : 'accent',
      star: isStar
    });
  }
}

function spawnFloatNote() {
  if (prefersReducedMotion.matches) return;
  const m = stage.mascot;
  const side = Math.random() < 0.5 ? -1 : 1;
  const symbols = ['♪', '♫', '◆'];
  stage.floatNotes.push({
    x: m.cx + side * (m.size * (0.28 + Math.random() * 0.2)),
    y: m.cy + stage.lexi.offsetY.val - m.size * (0.05 + Math.random() * 0.22),
    vx: side * (12 + Math.random() * 18),
    vy: -36 - Math.random() * 28,
    rot: (Math.random() - 0.5) * 0.35,
    vrot: (Math.random() - 0.5) * 0.7,
    sym: symbols[Math.floor(Math.random() * symbols.length)],
    size: 12 + Math.random() * 6,
    life: 0,
    maxLife: 1.05 + Math.random() * 0.55
  });
}

function queueWordVisemeShape(wordText, isPulse) {
  const frames = analyzeWordVisemes(wordText, isPulse);
  stage.face.visemeQueue = frames;
  stage.face.activeViseme = frames.shift() || null;
  stage.face.visemeTimer = stage.face.activeViseme ? stage.face.activeViseme.dur : 0;
}

function launchFlyingWord(card, wordSpec) {
  const seq = stage.wordSeqCounter++;
  const origin = getMicOrigin();
  const target = getCardLandingPoint(card);

  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = dx / dist;
  const ny = dy / dist;
  const dirX = nx >= 0 ? 1 : -1;
  const baseScale = stage.width < 600 ? 0.68 : 1;

  stage.lexi.recoilX.vel -= nx * 100;
  stage.lexi.recoilY.vel -= ny * 50 + 24;
  stage.lexi.scaleX.vel += 2.1 * baseScale;
  stage.lexi.scaleY.vel -= 1.8 * baseScale;
  stage.lexi.rot.vel += dirX * 0.85;

  const spokenLabel = wordSpec.pillLabel || wordSpec.text;
  queueWordVisemeShape(spokenLabel, wordSpec.isPulse);

  const midX = (origin.x + target.x) * 0.5;
  const lift = Math.min(110, 56 + Math.abs(target.x - origin.x) * 0.15);
  const ctrlX = midX + (Math.random() - 0.5) * 22;
  const ctrlY = Math.min(origin.y, target.y) - lift;

  stage.flyingWords.push({
    card,
    spec: wordSpec,
    display: spokenLabel,
    isPulse: Boolean(wordSpec.isPulse),
    seq,
    sx: origin.x,
    sy: origin.y,
    cx: ctrlX,
    cy: ctrlY,
    tx: target.x,
    ty: target.y,
    t: 0,
    duration: wordSpec.duration || 0.36
  });
}

function checkCardReadyToResolve(card) {
  if (card.done || card.resolveAt !== null) return;
  if (card.wordsLanded >= card.totalWords && !card.pendingMorph) {
    card.resolveAt = Math.max(stage.simTime + 0.16, card.clipEndAt + 0.08);
  }
}

function applyWordLanding(card, spec, seq, hitPt) {
  if (spec.onLand) {
    spec.onLand(card, stage.simTime);
  } else if (spec.text) {
    card.replyText = card.replyText ? `${card.replyText} ${spec.text}` : spec.text;
  }

  card.wordsLanded += 1;

  const origin = getMicOrigin();
  const dx = hitPt.x - origin.x;
  const dy = hitPt.y - origin.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = dx / len;
  const ny = dy / len;

  const power = spec.isPulse ? 195 : 138;
  card.rx.vel += nx * power;
  card.ry.vel += ny * (power * 0.72) + 28;
  card.rot.vel += (nx >= 0 ? 1 : -1) * (spec.isPulse ? 0.80 : 0.54);
  card.scale.vel += spec.isPulse ? 0.55 : 0.40;
  card.impactGlow = 1;

  playWordHitSound(seq);
  spawnImpactSparks(hitPt.x, hitPt.y, spec.isPulse ? 14 : 9, 'accent');

  checkCardReadyToResolve(card);
}

function completeCard(card) {
  if (card.done) return;
  card.done = true;
  card.showCaret = false;
  card.scale.vel += 0.46;
  playCardCompleteSound();
  spawnImpactSparks(card.x + card.w * 0.44, card.y - card.h * 0.42, 12, 'emerald');

  const cardA = stage.cards[0];
  const cardB = stage.cards[1];

  if (card === cardA && cardB && !cardB.active) {
    stage.startCardBAt = stage.simTime + 0.24;
  } else if (cardA && cardA.done && cardB && cardB.done && stage.flyingWords.length === 0) {
    stage.ggAt = stage.simTime + 0.26;
  }
}

/* ========================================================================
   3-Mode Event-Driven Choreography Builders (Wired to 14 MP3s)
   ======================================================================== */

function buildScenario(mode, lang) {
  const isTr = lang === 'tr';

  if (mode === 'dictate') {
    const queueA = isTr
      ? [
          { text: 'Evet,', duration: 0.34 },
          {
            text: "GitUp'a",
            duration: 0.36,
            onLand(c, nowSim) {
              c.replyText = c.replyText ? `${c.replyText} GitUp'a` : "GitUp'a";
              c.highlightWord = "GitUp'a";
              c.highlightWordGlow = 1;
              c.pendingMorph = {
                at: nowSim + 0.18,
                run(targetCard) {
                  targetCard.replyText = targetCard.replyText.replace("GitUp'a", "GitHub'a");
                  targetCard.highlightWord = "GitHub'a";
                  targetCard.highlightWordGlow = 1;
                  targetCard.fixBadge = '0 ms · GitUp → GitHub';
                  targetCard.fixBadgeAlpha = 1;
                  targetCard.impactGlow = 0.85;
                  targetCard.scale.vel += 0.24;
                }
              };
            }
          },
          { text: 'yükledim!', duration: 0.36 }
        ]
      : [
          { text: 'Yes,', duration: 0.34 },
          { text: 'pushed', duration: 0.34 },
          { text: 'to', duration: 0.34 },
          {
            text: 'GitUp!',
            duration: 0.36,
            onLand(c, nowSim) {
              c.replyText = c.replyText ? `${c.replyText} GitUp!` : 'GitUp!';
              c.highlightWord = 'GitUp!';
              c.highlightWordGlow = 1;
              c.pendingMorph = {
                at: nowSim + 0.18,
                run(targetCard) {
                  targetCard.replyText = targetCard.replyText.replace('GitUp!', 'GitHub!');
                  targetCard.highlightWord = 'GitHub!';
                  targetCard.highlightWordGlow = 1;
                  targetCard.fixBadge = '0 ms · GitUp → GitHub';
                  targetCard.fixBadgeAlpha = 1;
                  targetCard.impactGlow = 0.85;
                  targetCard.scale.vel += 0.24;
                }
              };
            }
          }
        ];

    const queueB = isTr
      ? [
          { text: 'Testler', duration: 0.34 },
          { text: 'geçti,', duration: 0.34 },
          { text: 'yayına', duration: 0.34 },
          { text: 'hazır.', duration: 0.36 }
        ]
      : [
          { text: 'Tests', duration: 0.34 },
          { text: 'passed,', duration: 0.34 },
          { text: 'ready', duration: 0.34 },
          { text: 'to ship.', duration: 0.36 }
        ];

    return {
      micPill: null,
      cardA: createCard({
        id: 'dictate-discord',
        clipId: isTr ? 'tr-dictate-1' : 'en-dictate-1',
        slot: 'left',
        appType: 'discord',
        title: isTr ? 'Discord · #proje-sohbet' : 'Discord · #project-chat',
        badge: isTr ? 'TR' : 'EN',
        incomingAuthor: 'alex',
        incomingText: isTr ? 'Yeni paket hazır mı?' : 'Is the new build ready?',
        wordQueue: queueA
      }),
      cardB: createCard({
        id: 'dictate-notes',
        clipId: isTr ? 'tr-dictate-2' : 'en-dictate-2',
        slot: 'right',
        appType: 'notes',
        title: isTr ? 'Notlar · Yayına Hazır' : 'Notes · Ship Log',
        badge: isTr ? 'Birebir' : 'Verbatim',
        incomingText: '',
        wordQueue: queueB
      })
    };
  }

  if (mode === 'voice') {
    const queueA = isTr
      ? [
          { text: "I'm", duration: 0.34 },
          { text: 'ready', duration: 0.34 },
          { text: 'for', duration: 0.34 },
          { text: "tomorrow's", duration: 0.36 },
          { text: '3 PM', duration: 0.34 },
          { text: 'meeting.', duration: 0.36 }
        ]
      : [
          { text: 'Yarın', duration: 0.34 },
          { text: 'saat', duration: 0.34 },
          { text: 'üçte', duration: 0.34 },
          { text: 'toplantıya', duration: 0.36 },
          { text: 'hazırım.', duration: 0.36 }
        ];

    const queueB = isTr
      ? [
          { text: 'Sending', duration: 0.34 },
          { text: 'the', duration: 0.34 },
          { text: 'build', duration: 0.34 },
          { text: 'right now!', duration: 0.36 }
        ]
      : [
          { text: 'Kurulum', duration: 0.34 },
          { text: 'paketini', duration: 0.34 },
          { text: 'şimdi', duration: 0.34 },
          { text: 'gönderiyorum!', duration: 0.36 }
        ];

    return {
      micPill: isTr
        ? {
            text: '“Yarın saat üçte toplantıya hazırım.”',
            secondText: '“Kurulum paketini şimdi gönderiyorum!”',
            badge: 'TR → EN'
          }
        : {
            text: "“I'm ready for tomorrow's 3 PM meeting.”",
            secondText: '“Sending the build right now!”',
            badge: 'EN → TR'
          },
      cardA: createCard({
        id: 'voice-discord',
        clipId: isTr ? 'tr-voice-1' : 'en-voice-1',
        slot: 'left',
        appType: 'discord',
        title: 'Discord · #global-team',
        badge: isTr ? 'TR → EN' : 'EN → TR',
        incomingAuthor: 'maya',
        incomingText: isTr ? 'Toplantıya ne zaman hazırsın?' : 'When can you sync?',
        wordQueue: queueA
      }),
      cardB: createCard({
        id: 'voice-slack',
        clipId: isTr ? 'tr-voice-2' : 'en-voice-2',
        slot: 'right',
        appType: 'slack',
        title: 'Slack · #releases',
        badge: isTr ? 'TR → EN' : 'EN → TR',
        incomingAuthor: 'sam',
        incomingText: isTr ? 'Yeni paket durumu?' : 'Build status?',
        wordQueue: queueB
      })
    };
  }

  // Mode 3: instant (Alt + Q Selection Translate + Alt + W Replace in Place)
  const queueA = [
    {
      text: '',
      pillLabel: 'Alt + Q',
      isPulse: true,
      duration: 0.38,
      onLand(c) {
        c.popupTranslation = isTr
          ? 'Saniye altı sesli dikte! ✓'
          : 'Sub-second voice dictation! ✓';
        c.popupVisible = true;
      }
    }
  ];

  const queueB = [
    {
      text: 'Hey,',
      duration: 0.34,
      onLand(c) {
        c.replyText = 'Hey,';
        c.replyIsHighlight = false;
        c.highlightWord = 'Hey,';
        c.highlightWordGlow = 0.9;
      }
    },
    { text: 'the new', duration: 0.34 },
    { text: 'update', duration: 0.34 },
    {
      text: 'is live!',
      duration: 0.36,
      onLand(c) {
        c.replyText = c.replyText ? `${c.replyText} is live!` : 'is live!';
        c.undoBadge = isTr ? 'Ctrl + Z · Geri Al' : 'Ctrl + Z · Undo';
        c.undoBadgeAlpha = 1;
      }
    }
  ];

  return {
    micPill: null,
    cardA: createCard({
      id: 'instant-altq',
      clipId: isTr ? 'tr-instant-1' : 'en-instant-1',
      slot: 'left',
      appType: 'altq',
      title: isTr ? 'Alt + Q · Seçim Çevirisi' : 'Alt + Q · Selection Translate',
      badge: isTr ? 'EN → TR' : 'TR → EN',
      highlightText: isTr ? 'Sub-second voice dictation' : 'Saniye altı sesli dikte',
      popupDir: isTr ? 'EN → TR · Alt + Q' : 'TR → EN · Alt + Q',
      showCaret: false,
      wordQueue: queueA
    }),
    cardB: createCard({
      id: 'instant-altw',
      clipId: isTr ? 'tr-instant-2' : 'en-instant-2',
      slot: 'right',
      appType: 'altw',
      title: isTr ? 'Alt + W · Yerinde Değiştir' : 'Alt + W · Replace in Place',
      badge: 'TR → EN',
      incomingAuthor: isTr ? 'Taslak' : 'Draft',
      incomingText: '',
      initialReply: 'Merhaba, yeni güncelleme çıktı!',
      initialReplyHighlight: true,
      showCaret: true,
      wordQueue: queueB
    })
  };
}

function resetToIdle(quiet) {
  clearReducedMotionTimers();
  stopVoiceClip();
  stage.phase = 'idle';
  stage.activeTarget = 0;
  stage.cards = [];
  stage.flyingWords = [];
  stage.keycapReleaseAt = null;
  stage.startCardBAt = null;
  stage.ggAt = null;
  stage.settleAt = null;
  stage.idleAt = null;
  stage.micPill.visible = false;
  stage.micPill.alpha = 0;
  stage.lexi.sprite = 'idle';
  stage.lexi.scaleX.target = 1;
  stage.lexi.scaleY.target = 1;
  stage.lexi.rot.target = 0;
  stage.lexi.offsetX.target = 0;
  stage.lexi.offsetY.target = 0;
  stage.lexi.recoilX.target = 0;
  stage.lexi.recoilY.target = 0;
  stage.lexi.glow.target = 0.42;

  stage.face.visemeQueue = [];
  stage.face.activeViseme = null;
  stage.face.visemeTimer = 0;
  stage.face.mouthOpen.target = 0;
  stage.face.mouthWide.target = 0.56;
  stage.face.mouthRound.target = 0.1;
  stage.face.jawSkew.target = 0;
  stage.face.eyeSquint.target = 0;

  if (heroShow) heroShow.dataset.live = 'false';
  if (demoKeycap) demoKeycap.classList.remove('is-active', 'is-pressed');
  if (!quiet) {
    updateKeycapHintText('idle');
  }
  if (prefersReducedMotion.matches) {
    renderFrame(performance.now(), 0, true);
  }
}

function triggerLiveDemo() {
  clearReducedMotionTimers();
  stopVoiceClip();
  syncAnchors();

  currentLang = getDemoAudioLang();
  stage.simTime = 0;
  stage.liveMode = currentMode;
  stage.liveLang = currentLang;
  stage.phase = 'speaking';
  stage.activeTarget = 1;
  stage.flyingWords = [];
  stage.soundRings = [];
  stage.wordSeqCounter = 0;
  stage.soundRingTimer = 0.25;
  stage.noteSpawnTimer = 0.18;
  stage.keycapReleaseAt = 0.15;
  stage.startCardBAt = null;
  stage.ggAt = null;
  stage.settleAt = null;
  stage.idleAt = null;

  stage.face.visemeQueue = [];
  stage.face.activeViseme = null;
  stage.face.visemeTimer = 0;
  stage.face.mouthOpen.target = 0.05;
  stage.face.mouthWide.target = 0.6;
  stage.face.mouthRound.target = 0.1;
  stage.face.jawSkew.target = 0;
  stage.face.eyeSquint.target = 0.08;
  stage.face.ggElapsed = 0;

  if (demoKeycap) {
    demoKeycap.classList.add('is-pressed', 'is-active');
  }
  playKeyDownSound();
  pulseCrystal(1.0);
  spawnShockwave(stage.keycap.cx, stage.keycap.cy, 195, true);

  if (heroShow) heroShow.dataset.live = 'true';
  updateKeycapHintText('playing');
  if (demoLiveStatus) {
    demoLiveStatus.textContent = msgText(MODE_META[currentMode].startMsg);
  }

  const isMobileLive = stage.width < 600;
  const baseScale = isMobileLive ? 0.68 : 1;
  stage.lexi.sprite = 'speak';
  stage.lexi.scaleX.val = baseScale * 1.18;
  stage.lexi.scaleY.val = baseScale * 0.84;
  stage.lexi.scaleX.vel = 0;
  stage.lexi.scaleY.vel = 0;
  stage.lexi.scaleX.target = baseScale;
  stage.lexi.scaleY.target = baseScale;
  stage.lexi.rot.target = isMobileLive ? 0 : -0.06;
  stage.lexi.offsetX.target = 0;
  stage.lexi.offsetY.target = isMobileLive ? 24 : 0;
  stage.lexi.recoilX.val = 0;
  stage.lexi.recoilY.val = 0;
  stage.lexi.glow.target = 1;

  const scenario = buildScenario(currentMode, currentLang);
  stage.cards = [scenario.cardA, scenario.cardB];
  layoutCards();

  if (scenario.micPill) {
    stage.micPill.visible = true;
    stage.micPill.text = scenario.micPill.text;
    stage.micPill.secondText = scenario.micPill.secondText || scenario.micPill.text;
    stage.micPill.badge = scenario.micPill.badge;
  } else {
    stage.micPill.visible = false;
  }

  if (prefersReducedMotion.matches) {
    if (demoKeycap) demoKeycap.classList.remove('is-pressed');
    scenario.cardA.visible = true;
    scenario.cardA.entry.val = 1;
    scenario.cardA.entry.target = 1;
    scenario.cardB.visible = true;
    scenario.cardB.entry.val = 1;
    scenario.cardB.entry.target = 1;

    if (currentMode === 'dictate') {
      scenario.cardA.replyText = currentLang === 'tr' ? "Evet, GitHub'a yükledim!" : 'Yes, pushed to GitHub!';
      scenario.cardA.fixBadge = '0 ms · GitUp → GitHub';
      scenario.cardA.fixBadgeAlpha = 1;
      scenario.cardB.replyText = currentLang === 'tr' ? 'Testler geçti, yayına hazır.' : 'Tests passed, ready to ship.';
    } else if (currentMode === 'voice') {
      scenario.cardA.replyText =
        currentLang === 'tr'
          ? "I'm ready for tomorrow's 3 PM meeting."
          : 'Yarın saat üçte toplantıya hazırım.';
      scenario.cardB.replyText =
        currentLang === 'tr'
          ? 'Sending the build right now!'
          : 'Kurulum paketini şimdi gönderiyorum!';
    } else {
      scenario.cardA.popupVisible = true;
      scenario.cardA.popupAlpha = 1;
      scenario.cardA.popupTranslation =
        currentLang === 'tr' ? 'Saniye altı sesli dikte! ✓' : 'Sub-second voice dictation! ✓';
      scenario.cardB.replyText = 'Hey, the new update is live!';
      scenario.cardB.replyIsHighlight = false;
      scenario.cardB.undoBadge = currentLang === 'tr' ? 'Ctrl + Z · Geri Al' : 'Ctrl + Z · Undo';
      scenario.cardB.undoBadgeAlpha = 1;
    }
    scenario.cardA.done = true;
    scenario.cardA.doneAnim = 1;
    scenario.cardB.done = true;
    scenario.cardB.doneAnim = 1;
    playVoiceClip(scenario.cardA.clipId);
    renderFrame(performance.now(), 0, true);

    stage.reducedMotionTimers.push(
      window.setTimeout(() => {
        stage.phase = 'gg';
        stage.lexi.sprite = 'gg';
        playVoiceClip(currentLang === 'tr' ? 'tr-gg' : 'en-gg');
        renderFrame(performance.now(), 0, true);
      }, 2200),
      window.setTimeout(() => {
        resetToIdle(true);
        updateKeycapHintText('replay');
        if (demoLiveStatus) {
          demoLiveStatus.textContent = msgText(MODE_META[currentMode].doneMsg);
        }
      }, 3800)
    );
    return;
  }

  startCardPlayback(scenario.cardA);
}

/* ========================================================================
   Canvas 2D Drawing Primitives
   ======================================================================== */

function roundRectPath(c, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  c.beginPath();
  c.moveTo(x + rad, y);
  c.arcTo(x + w, y, x + w, y + h, rad);
  c.arcTo(x + w, y + h, x, y + h, rad);
  c.arcTo(x, y + h, x, y, rad);
  c.arcTo(x, y, x + w, y, rad);
  c.closePath();
}

function wrapLines(c, text, maxW) {
  if (!text) return [''];
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (c.measureText(test).width > maxW && line) {
      lines.push(line);
      line = words[i];
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawFourPointStar(c, x, y, r, color, alpha) {
  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.quadraticCurveTo(x, y, x, y + r);
  c.quadraticCurveTo(x, y, x - r, y);
  c.quadraticCurveTo(x, y, x, y - r);
  c.closePath();
  c.fill();
  c.restore();
}

function drawRoundedFivePointStar(c, x, y, outerR, innerR, rot) {
  const pts = [];
  const total = 10;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot - Math.PI * 0.5 + (i * Math.PI) / 5;
    pts.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r });
  }
  c.beginPath();
  for (let i = 0; i < total; i++) {
    const prev = pts[(i - 1 + total) % total];
    const curr = pts[i];
    const next = pts[(i + 1) % total];
    const t = i % 2 === 0 ? 0.24 : 0.18;
    const sx = curr.x + (prev.x - curr.x) * t;
    const sy = curr.y + (prev.y - curr.y) * t;
    const ex = curr.x + (next.x - curr.x) * t;
    const ey = curr.y + (next.y - curr.y) * t;
    if (i === 0) c.moveTo(sx, sy);
    else c.lineTo(sx, sy);
    c.quadraticCurveTo(curr.x, curr.y, ex, ey);
  }
  c.closePath();
}

function drawAppBadgeIcon(c, type, x, y) {
  c.save();
  const s = 16;
  if (type === 'discord') {
    roundRectPath(c, x, y, s, s, 3);
    c.fillStyle = '#5865F2';
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(x + 5.6, y + 8.4, 1.55, 0, Math.PI * 2);
    c.arc(x + 10.4, y + 8.4, 1.55, 0, Math.PI * 2);
    c.fill();
  } else if (type === 'notes') {
    roundRectPath(c, x, y, s, s, 3);
    c.fillStyle = accentRgba(0.26);
    c.fill();
    c.strokeStyle = accentRgba(0.65);
    c.lineWidth = 1;
    c.stroke();
    c.strokeStyle = '#dfeaf1';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(x + 4, y + 5.5);
    c.lineTo(x + 12, y + 5.5);
    c.moveTo(x + 4, y + 8.5);
    c.lineTo(x + 12, y + 8.5);
    c.moveTo(x + 4, y + 11.5);
    c.lineTo(x + 9.2, y + 11.5);
    c.stroke();
  } else if (type === 'slack') {
    roundRectPath(c, x, y, s, s, 3);
    c.fillStyle = '#4A154B';
    c.fill();
    c.strokeStyle = '#36C5F0';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(x + 6, y + 4);
    c.lineTo(x + 5.2, y + 12);
    c.moveTo(x + 10.6, y + 4);
    c.lineTo(x + 9.8, y + 12);
    c.moveTo(x + 4, y + 6.4);
    c.lineTo(x + 12, y + 6.4);
    c.moveTo(x + 4, y + 9.8);
    c.lineTo(x + 12, y + 9.8);
    c.stroke();
  } else {
    roundRectPath(c, x, y, s, s, 3);
    c.fillStyle = accentRgba(0.22);
    c.fill();
    c.strokeStyle = brightRgba(0.65);
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = theme.brightHex;
    c.font = '600 9.5px "IBM Plex Mono", monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(type === 'altq' ? 'Q' : 'W', x + s * 0.5, y + s * 0.54);
  }
  c.restore();
}

function drawFloatingCard(c, card, now) {
  const isMobile = stage.width < 600;
  const visibilityScale = isMobile && !card.mobileActive ? 0 : 1;
  const rawAlpha = clamp(card.entry.val, 0, 1) * visibilityScale;
  if (rawAlpha <= 0.01) return;

  const w = card.w;
  const h = card.h;
  const cx = card.x + card.rx.val;
  const cy = card.y + card.ry.val + (1 - rawAlpha) * 14;
  const scl = (0.86 + 0.14 * rawAlpha) * card.scale.val;

  c.save();
  c.globalAlpha = rawAlpha;
  c.translate(cx, cy);
  c.rotate(card.rot.val);
  c.scale(scl, scl);

  const left = -w * 0.5;
  const top = -h * 0.5;

  c.save();
  c.shadowColor =
    card.impactGlow > 0.05
      ? accentRgba(0.2 + card.impactGlow * 0.3)
      : card.done
        ? 'rgba(88, 214, 141, 0.22)'
        : 'rgba(0, 0, 0, 0.72)';
  c.shadowBlur = card.impactGlow > 0.05 ? 30 : 24;
  c.shadowOffsetY = 12;

  roundRectPath(c, left, top, w, h, 6);
  const bodyGrad = c.createLinearGradient(0, top, 0, top + h);
  bodyGrad.addColorStop(0, '#0f141d');
  bodyGrad.addColorStop(1, '#070a0f');
  c.fillStyle = bodyGrad;
  c.fill();
  c.restore();

  if (card.impactGlow > 0.02) {
    c.save();
    roundRectPath(c, left, top, w, h, 6);
    c.fillStyle = accentRgba(card.impactGlow * 0.12);
    c.fill();
    c.restore();
  }

  roundRectPath(c, left, top, w, h, 6);
  let borderStroke = 'rgba(223, 234, 241, 0.16)';
  let borderW = 1;
  if (card.done) {
    borderStroke = `rgba(88, 214, 141, ${(0.38 + card.doneAnim * 0.44).toFixed(3)})`;
    borderW = 1.35;
  } else if (card.impactGlow > 0.04) {
    borderStroke = accentRgba(0.24 + card.impactGlow * 0.58);
    borderW = 1.25;
  }
  c.strokeStyle = borderStroke;
  c.lineWidth = borderW;
  c.stroke();

  c.beginPath();
  c.moveTo(left + 4, top + 0.8);
  c.lineTo(left + w - 4, top + 0.8);
  c.strokeStyle = card.done ? 'rgba(88, 214, 141, 0.65)' : accentRgba(0.55);
  c.lineWidth = 1.2;
  c.stroke();

  const headH = 31;
  drawAppBadgeIcon(c, card.appType, left + 11, top + 7.5);

  c.font = '500 9.5px "IBM Plex Mono", monospace';
  const badgeW = c.measureText(card.badge).width + 12;
  const badgeRightMargin = 14 + (card.done ? card.doneAnim * 14 : 0);
  const badgeX = left + w - badgeW - badgeRightMargin;
  const badgeY = top + 7.5;

  const titleMaxW = Math.max(60, badgeX - (left + 33) - 8);
  c.font = '500 11.5px "Instrument Sans", system-ui, sans-serif';
  c.fillStyle = '#dfeaf1';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(card.title, left + 33, top + headH * 0.5 + 0.5, titleMaxW);

  const badgeAlpha = w < 220 && card.done ? Math.max(0, 1 - card.doneAnim * 1.4) : 1;
  if (badgeAlpha > 0.02) {
    c.save();
    c.globalAlpha = rawAlpha * badgeAlpha;
    roundRectPath(c, badgeX, badgeY, badgeW, 16, 3);
    c.fillStyle = 'rgba(223, 234, 241, 0.05)';
    c.fill();
    c.strokeStyle = 'rgba(223, 234, 241, 0.14)';
    c.lineWidth = 0.8;
    c.stroke();
    c.font = '500 9.5px "IBM Plex Mono", monospace';
    c.fillStyle = '#8a98a3';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(card.badge, badgeX + badgeW * 0.5, badgeY + 8.5);
    c.restore();
  }

  c.beginPath();
  c.moveTo(left + 1, top + headH);
  c.lineTo(left + w - 1, top + headH);
  c.strokeStyle = 'rgba(223, 234, 241, 0.08)';
  c.lineWidth = 1;
  c.stroke();

  let cursorY = top + headH + 10;
  const padX = 12;
  const innerW = w - padX * 2;

  if (card.appType === 'altq') {
    c.font = '400 12px "Instrument Sans", system-ui, sans-serif';
    const selW = Math.min(innerW - 8, c.measureText(card.highlightText).width + 12);
    roundRectPath(c, left + padX, cursorY - 2, selW, 22, 3);
    c.fillStyle = accentRgba(0.22);
    c.fill();
    c.strokeStyle = accentRgba(0.48);
    c.lineWidth = 1;
    c.stroke();

    c.fillStyle = '#dfeaf1';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(card.highlightText, left + padX + 6, cursorY + 9, innerW - 14);

    if (card.popupAlpha > 0.02) {
      const popY = cursorY + 26 + (1 - card.popupAlpha) * 8;
      const popH = Math.max(42, top + h - popY - 10);
      c.save();
      c.globalAlpha = rawAlpha * card.popupAlpha;
      roundRectPath(c, left + padX, popY, innerW, popH, 4);
      c.fillStyle = '#06080d';
      c.fill();
      c.strokeStyle = accentRgba(0.52);
      c.lineWidth = 1;
      c.stroke();

      c.font = '500 9px "IBM Plex Mono", monospace';
      c.fillStyle = theme.brightHex;
      c.textAlign = 'left';
      c.textBaseline = 'top';
      c.fillText(card.popupDir, left + padX + 9, popY + 6);

      c.font = '500 12.5px "Instrument Sans", system-ui, sans-serif';
      c.fillStyle = '#dfeaf1';
      c.fillText(card.popupTranslation, left + padX + 9, popY + 21, innerW - 18);
      c.restore();
    }
  } else {
    if (card.incomingText) {
      c.beginPath();
      c.arc(left + padX + 4, cursorY + 6, 3.2, 0, Math.PI * 2);
      c.fillStyle = 'rgba(223, 234, 241, 0.28)';
      c.fill();

      c.font = '500 10.5px "IBM Plex Mono", monospace';
      c.fillStyle = '#65737f';
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      const authorTxt = card.incomingAuthor ? `${card.incomingAuthor}:` : '';
      let msgStartX = left + padX + 12;
      if (authorTxt) {
        c.fillText(authorTxt, msgStartX, cursorY + 6);
        msgStartX += c.measureText(authorTxt).width + 5;
      }

      c.font = '400 11.5px "Instrument Sans", system-ui, sans-serif';
      c.fillStyle = '#8a98a3';
      const maxIncW = left + w - padX - msgStartX;
      c.fillText(card.incomingText, msgStartX, cursorY + 6, maxIncW);
      cursorY += 22;
    }

    const boxH = Math.max(36, top + h - cursorY - 10);
    roundRectPath(c, left + padX, cursorY, innerW, boxH, 4);
    c.fillStyle = '#05070a';
    c.fill();
    c.strokeStyle =
      card.impactGlow > 0.08
        ? accentRgba(0.28 + card.impactGlow * 0.48)
        : 'rgba(223, 234, 241, 0.11)';
    c.lineWidth = 1;
    c.stroke();

    c.font = '500 13px "Instrument Sans", system-ui, sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'top';

    const textPadX = left + padX + 10;
    const lines = wrapLines(c, card.replyText, innerW - 22);
    const visibleLines = lines.slice(0, 2);
    const lineH = 17;
    const textBlockH = visibleLines.length * lineH;
    const textPadY = cursorY + Math.max(7, (boxH - textBlockH) * 0.5);

    if (card.replyIsHighlight && card.replyText) {
      const hlW = Math.min(innerW - 16, c.measureText(visibleLines[0]).width + 10);
      roundRectPath(c, textPadX - 4, textPadY - 2, hlW, 19, 3);
      c.fillStyle = accentRgba(0.24);
      c.fill();
    }

    if (card.highlightWord && card.highlightWordGlow > 0.02 && card.replyText) {
      visibleLines.forEach((ln, idx) => {
        const matchIdx = ln.indexOf(card.highlightWord);
        if (matchIdx !== -1) {
          const prefixW = c.measureText(ln.slice(0, matchIdx)).width;
          const wordW = c.measureText(card.highlightWord).width;
          roundRectPath(c, textPadX + prefixW - 3, textPadY + idx * lineH - 2, wordW + 6, 18, 3);
          c.fillStyle = accentRgba(0.14 + card.highlightWordGlow * 0.24);
          c.fill();
        }
      });
    }

    if (card.replyText) {
      c.fillStyle = '#dfeaf1';
      visibleLines.forEach((ln, idx) => {
        c.fillText(ln, textPadX, textPadY + idx * lineH);
      });
    }

    if (card.showCaret) {
      const lastLine = visibleLines[visibleLines.length - 1] || '';
      const caretX = textPadX + (card.replyText ? c.measureText(lastLine).width + 2 : 0);
      const caretY = textPadY + (visibleLines.length - 1) * lineH - 1;
      const blink = Math.sin(now * 0.009) > -0.2 ? 1 : 0.15;
      c.fillStyle = accentRgba(blink);
      c.fillRect(caretX, caretY, 2, 14);
    }
  }

  const pillText = card.fixBadge || card.undoBadge;
  const pillAlpha = card.fixBadge ? card.fixBadgeAlpha : card.undoBadgeAlpha;
  if (pillText && pillAlpha > 0.02) {
    c.save();
    c.globalAlpha = rawAlpha * pillAlpha;
    c.font = '500 9.5px "IBM Plex Mono", monospace';
    const pw = c.measureText(pillText).width + 14;
    const ph = 19;
    const px = left + w - pw - 8;
    const py = top + h - 8;
    roundRectPath(c, px, py, pw, ph, 3);
    c.fillStyle = '#090d14';
    c.fill();
    c.strokeStyle = accentRgba(0.64);
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = theme.brightHex;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(pillText, px + pw * 0.5, py + ph * 0.54);
    c.restore();
  }

  if (card.done && card.doneAnim > 0.01) {
    const bx = left + w - 2;
    const by = top + 2;
    const pop = clamp(card.doneAnim * 1.4, 0, 1);

    if (card.doneAnim < 0.95) {
      c.beginPath();
      c.arc(bx, by, 9 + card.doneAnim * 18, 0, Math.PI * 2);
      c.strokeStyle = `rgba(88, 214, 141, ${((1 - card.doneAnim) * 0.7).toFixed(3)})`;
      c.lineWidth = 1.6;
      c.stroke();
    }

    c.beginPath();
    c.arc(bx, by, 10 * pop, 0, Math.PI * 2);
    c.fillStyle = '#58d68d';
    c.fill();

    c.strokeStyle = '#05070a';
    c.lineWidth = 2;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(bx - 4 * pop, by + 0.3 * pop);
    c.lineTo(bx - 1.1 * pop, by + 3.2 * pop);
    c.lineTo(bx + 4.4 * pop, by - 3 * pop);
    c.stroke();
  }

  c.restore();
}

function drawMicPill(c, now) {
  if (stage.micPill.alpha <= 0.02 || !stage.micPill.text) return;
  const isMobile = stage.width < 600;
  const cx = stage.mascot.cx;
  const cy = isMobile
    ? stage.mascot.cy + stage.lexi.offsetY.val + stage.mascot.size * 0.42
    : Math.max(92, stage.mascot.cy - stage.mascot.size * 0.56);

  c.save();
  c.globalAlpha = stage.micPill.alpha;

  c.font = '500 11.5px "Instrument Sans", system-ui, sans-serif';
  const textW = c.measureText(stage.micPill.text).width;
  c.font = '500 9.5px "IBM Plex Mono", monospace';
  const chipW = c.measureText(stage.micPill.badge).width + 12;

  const totalW = Math.min(stage.width - 24, 34 + textW + 12 + chipW + 12);
  const totalH = 30;
  const x = cx - totalW * 0.5;
  const y = cy - totalH * 0.5;

  c.shadowColor = 'rgba(0, 0, 0, 0.62)';
  c.shadowBlur = 18;
  c.shadowOffsetY = 6;
  roundRectPath(c, x, y, totalW, totalH, 4);
  c.fillStyle = 'rgba(8, 11, 16, 0.96)';
  c.fill();
  c.shadowBlur = 0;
  c.strokeStyle = accentRgba(0.5);
  c.lineWidth = 1;
  c.stroke();

  const pulse = 0.65 + 0.35 * Math.sin(now * 0.01);
  c.beginPath();
  c.arc(x + 15, cy, 3.6, 0, Math.PI * 2);
  c.fillStyle = accentRgba(pulse);
  c.fill();

  c.font = '500 11.5px "Instrument Sans", system-ui, sans-serif';
  c.fillStyle = '#dfeaf1';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  const maxTxtW = totalW - chipW - 44;
  c.fillText(stage.micPill.text, x + 26, cy + 0.5, maxTxtW);

  const chX = x + totalW - chipW - 6;
  const chY = cy - 9;
  roundRectPath(c, chX, chY, chipW, 18, 3);
  c.fillStyle = accentRgba(0.18);
  c.fill();
  c.font = '500 9.5px "IBM Plex Mono", monospace';
  c.fillStyle = theme.brightHex;
  c.textAlign = 'center';
  c.fillText(stage.micPill.badge, chX + chipW * 0.5, cy + 0.5);

  c.restore();
}

function drawFlyingWords(c) {
  for (let i = 0; i < stage.flyingWords.length; i++) {
    const fw = stage.flyingWords[i];
    const steps = 4;
    for (let s = steps; s >= 0; s--) {
      const ts = clamp(fw.t - s * 0.042, 0, 1);
      const inv = 1 - ts;
      const x = inv * inv * fw.sx + 2 * inv * ts * fw.cx + ts * ts * fw.tx;
      const y = inv * inv * fw.sy + 2 * inv * ts * fw.cy + ts * ts * fw.ty;
      const alpha = s === 0 ? 1 : (1 - s / (steps + 1)) * 0.34;
      const scl = (0.74 + 0.30 * Math.sin(ts * Math.PI)) * (1 - s * 0.05);

      c.save();
      c.globalAlpha = alpha;
      c.translate(x, y);
      c.scale(scl, scl);

      c.font = fw.isPulse
        ? '600 11px "IBM Plex Mono", monospace'
        : '600 13px "Instrument Sans", system-ui, sans-serif';
      const tw = c.measureText(fw.display).width;
      const pw = tw + 16;
      const ph = 24;

      if (s === 0) {
        c.shadowColor = accentRgba(0.82);
        c.shadowBlur = 16;
      }
      roundRectPath(c, -pw * 0.5, -ph * 0.5, pw, ph, 4);
      c.fillStyle = s === 0 ? '#0b0f16' : accentRgba(0.28);
      c.fill();
      if (s === 0) {
        c.strokeStyle = brightRgba(0.88);
        c.lineWidth = 1.2;
        c.stroke();
      }

      c.shadowBlur = 0;
      c.fillStyle = s === 0 ? '#f4f8fb' : theme.brightHex;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(fw.display, 0, 0.5);
      c.restore();
    }
  }
}

/* ========================================================================
   Live Procedural Glowing LED Face Renderer (Synced to Real Audio + Accent)
   ======================================================================== */

function drawExpressiveLedEye(c, x, y, w, h, blinkAmt, happyArc, gazeX, gazeY, size) {
  c.save();
  c.translate(x, y);

  const openFactor = clamp(1 - blinkAmt * 0.94, 0.06, 1);

  c.shadowColor = ledGlowRgba(0.90);
  c.shadowBlur = size * 0.055;

  if (blinkAmt > 0.68) {
    const dashW = w * 1.12;
    const strokeW = Math.max(2, size * 0.017);
    c.strokeStyle = theme.ledMidHex;
    c.lineWidth = strokeW;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-dashW * 0.5, 0);
    c.quadraticCurveTo(0, -size * 0.005 * happyArc, dashW * 0.5, 0);
    c.stroke();

    c.shadowBlur = 0;
    c.strokeStyle = 'rgba(255, 224, 186, 0.72)';
    c.lineWidth = strokeW * 0.36;
    c.stroke();
    c.restore();
    return;
  }

  if (happyArc > 0.58) {
    const archW = w * 1.12;
    const archH = h * 0.52 * openFactor;
    const strokeW = Math.max(2.6, size * 0.025);
    c.strokeStyle = theme.ledMidHex;
    c.lineWidth = strokeW;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-archW * 0.5, archH * 0.42);
    c.quadraticCurveTo(0, -archH * 1.15, archW * 0.5, archH * 0.42);
    c.stroke();

    c.shadowBlur = 0;
    c.strokeStyle = 'rgba(255, 220, 178, 0.65)';
    c.lineWidth = strokeW * 0.34;
    c.beginPath();
    c.moveTo(-archW * 0.36, archH * 0.22);
    c.quadraticCurveTo(0, -archH * 0.86, archW * 0.36, archH * 0.22);
    c.stroke();
    c.restore();
    return;
  }

  const curW = w * (1 + (1 - openFactor) * 0.12);
  const curH = Math.max(size * 0.016, h * openFactor);
  const rx = curW * 0.5;
  const ry = curH * 0.5;
  const cheekLift = happyArc * ry * 0.62;

  c.beginPath();
  c.moveTo(-rx, 0);
  c.bezierCurveTo(-rx, -ry * 1.12, rx, -ry * 1.12, rx, 0);
  c.bezierCurveTo(
    rx,
    ry * (1.02 - cheekLift / Math.max(1, ry)),
    rx * 0.36,
    ry - cheekLift * 1.4,
    0,
    ry - cheekLift * 1.55
  );
  c.bezierCurveTo(
    -rx * 0.36,
    ry - cheekLift * 1.4,
    -rx,
    ry * (1.02 - cheekLift / Math.max(1, ry)),
    -rx,
    0
  );
  c.closePath();

  const eyeGrad = c.createRadialGradient(
    gazeX * rx * 0.22,
    -ry * 0.18 + gazeY * ry * 0.16,
    rx * 0.08,
    0,
    0,
    Math.max(rx, ry) * 1.25
  );
  eyeGrad.addColorStop(0, theme.ledCoreHex);
  eyeGrad.addColorStop(0.55, theme.ledMidHex);
  eyeGrad.addColorStop(1, theme.ledEdgeHex);
  c.fillStyle = eyeGrad;
  c.fill();

  c.shadowBlur = 0;
  const glintX = -rx * 0.22 + gazeX * rx * 0.18;
  const glintY = -ry * 0.28 + gazeY * ry * 0.14;
  c.beginPath();
  c.ellipse(glintX, glintY, rx * 0.24, Math.max(1, ry * 0.22), -0.35, 0, Math.PI * 2);
  c.fillStyle = 'rgba(255, 236, 210, 0.58)';
  c.fill();

  c.restore();
}

function drawLedMouth(c, mx, my, size, openVal, wideVal, roundVal, skewVal, smileLift) {
  const open = clamp(openVal, 0, 1.15);
  const wide = clamp(wideVal, 0.25, 1.15);
  const round = clamp(roundVal, 0, 1);

  c.save();
  c.translate(mx, my);
  c.rotate(skewVal * 0.42);

  c.shadowColor = ledGlowRgba(0.88);
  c.shadowBlur = size * (0.042 + open * 0.026);

  if (open < 0.11) {
    const halfW = size * (0.028 + wide * 0.024 + smileLift * 0.012);
    const curveY = size * (0.011 + smileLift * 0.015);
    const lineW = Math.max(2, size * 0.0145);

    c.strokeStyle = theme.ledMidHex;
    c.lineWidth = lineW;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-halfW, -curveY * 0.25);
    c.quadraticCurveTo(0, curveY, halfW, -curveY * 0.25);
    c.stroke();

    c.shadowBlur = 0;
    c.strokeStyle = 'rgba(255, 224, 180, 0.62)';
    c.lineWidth = lineW * 0.34;
    c.stroke();
    c.restore();
    return;
  }

  const rx = size * (0.026 + wide * 0.036) * (1 - round * 0.28);
  const ry = size * (0.012 + open * 0.044) * (0.86 + round * 0.26);
  const topArch = ry * (0.14 + round * 0.84);
  const botDip = ry * (1.18 - round * 0.12);

  c.beginPath();
  c.moveTo(-rx, -topArch * 0.25);
  c.bezierCurveTo(-rx * 0.65, -topArch, rx * 0.65, -topArch, rx, -topArch * 0.25);
  c.bezierCurveTo(rx * 1.04, botDip * 0.88, rx * 0.45, botDip, 0, botDip);
  c.bezierCurveTo(-rx * 0.45, botDip, -rx * 1.04, botDip * 0.88, -rx, -topArch * 0.25);
  c.closePath();

  const mouthGrad = c.createLinearGradient(0, -topArch, 0, botDip);
  mouthGrad.addColorStop(0, '#1e0b0a');
  mouthGrad.addColorStop(0.55, theme.deepHex);
  mouthGrad.addColorStop(1, theme.ledEdgeHex);
  c.fillStyle = mouthGrad;
  c.fill();

  const rimW = Math.max(2, size * 0.0135);
  c.strokeStyle = theme.ledMidHex;
  c.lineWidth = rimW;
  c.lineJoin = 'round';
  c.stroke();

  c.shadowBlur = 0;
  c.strokeStyle = 'rgba(255, 232, 196, 0.72)';
  c.lineWidth = rimW * 0.36;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-rx * 0.56, botDip * 0.58);
  c.quadraticCurveTo(0, botDip * 0.88, rx * 0.56, botDip * 0.58);
  c.stroke();

  c.restore();
}

function drawLexiVisorFace(c, spriteKey, size, now) {
  const geom = VISOR_GEOM[spriteKey] || VISOR_GEOM.idle;
  const face = stage.face;

  const vx = (geom.cx - 0.5) * size;
  const vy = (geom.cy - 0.5) * size;
  const vw = geom.w * size;
  const vh = geom.h * size;

  c.save();

  roundRectPath(c, vx - vw * 0.48, vy - vh * 0.48, vw * 0.96, vh * 0.96, vw * 0.20);
  c.clip();

  const screenEnergy = spriteKey === 'gg' ? 0.17 : 0.06 + clamp(face.mouthOpen.val, 0, 1) * 0.10;
  const scrGrad = c.createRadialGradient(vx, vy, vw * 0.05, vx, vy, vw * 0.62);
  scrGrad.addColorStop(0, accentRgba(screenEnergy));
  scrGrad.addColorStop(1, accentRgba(0));
  c.fillStyle = scrGrad;
  c.fillRect(vx - vw * 0.52, vy - vh * 0.52, vw * 1.04, vh * 1.04);

  const gx = clamp(face.gazeX.val + face.saccadeX, -1.15, 1.15);
  const gy = clamp(face.gazeY.val + face.saccadeY, -1.0, 1.0);
  const offX = gx * geom.gazeRangeX * size;
  const offY = gy * geom.gazeRangeY * size;

  const eyeCenterX = (geom.eyeCx - 0.5) * size + offX;
  const eyeCenterY = (geom.eyeCy - 0.5) * size + offY;
  const halfSep = geom.eyeHalfSep * size;

  const leftX = eyeCenterX - Math.cos(geom.tilt) * halfSep;
  const leftY = eyeCenterY - Math.sin(geom.tilt) * halfSep;
  const rightX = eyeCenterX + Math.cos(geom.tilt) * halfSep;
  const rightY = eyeCenterY + Math.sin(geom.tilt) * halfSep;

  if (spriteKey === 'gg') {
    const starPulse = 1 + 0.11 * Math.sin(now * 0.015);
    const starOuter = size * 0.066 * starPulse;
    const starInner = starOuter * 0.49;
    const spin = Math.sin(now * 0.0085) * 0.18;

    [
      { x: leftX, y: leftY, rot: geom.tilt + spin },
      { x: rightX, y: rightY, rot: geom.tilt - spin }
    ].forEach((st) => {
      c.save();
      c.shadowColor = ledGlowRgba(0.95);
      c.shadowBlur = size * 0.075;
      drawRoundedFivePointStar(c, st.x, st.y, starOuter, starInner, st.rot);
      const sg = c.createRadialGradient(st.x, st.y, starOuter * 0.08, st.x, st.y, starOuter);
      sg.addColorStop(0, '#fff2cc');
      sg.addColorStop(0.45, theme.ledCoreHex);
      sg.addColorStop(1, theme.ledMidHex);
      c.fillStyle = sg;
      c.fill();
      c.restore();
    });

    const mx = (geom.mouthCx - 0.5) * size + offX * 0.35;
    const my = (geom.mouthCy - 0.5) * size + offY * 0.25;
    drawLedMouth(c, mx, my, size, face.mouthOpen.val, face.mouthWide.val, 0.10, 0, 1);
  } else {
    const baseEyeW = size * (spriteKey === 'speak' ? 0.056 : 0.060);
    const baseEyeH = size * (spriteKey === 'speak' ? 0.056 : 0.064);

    const leftScaleW = 1 - Math.max(0, -gx) * 0.08;
    const rightScaleW = 1 - Math.max(0, gx) * 0.08;
    const happyArc = clamp(face.eyeSquint.val, 0, 1);

    drawExpressiveLedEye(c, leftX, leftY, baseEyeW * leftScaleW, baseEyeH, face.blinkAmount, happyArc, gx, gy, size);
    drawExpressiveLedEye(c, rightX, rightY, baseEyeW * rightScaleW, baseEyeH, face.blinkAmount, happyArc, gx, gy, size);

    const mx = (geom.mouthCx - 0.5) * size + offX * 0.45;
    const my = (geom.mouthCy - 0.5) * size + offY * 0.35;
    drawLedMouth(
      c,
      mx,
      my,
      size,
      face.mouthOpen.val,
      face.mouthWide.val,
      face.mouthRound.val,
      face.jawSkew.val,
      face.smileBoost.val
    );
  }

  c.restore();

  if (spriteKey === 'speak') {
    if (isSpriteReady(sprites.speakMicTop)) {
      c.drawImage(sprites.speakMicTop, -size * 0.5, -size * 0.5, size, size);
    }
    const micPulse = clamp(face.mouthOpen.val, 0, 1);
    if (micPulse > 0.04) {
      const mcx = (geom.micCx - 0.5) * size;
      const mcy = (geom.micCy - 0.5) * size;
      const mr = size * (geom.micR + micPulse * 0.038);
      const mg = c.createRadialGradient(mcx, mcy, mr * 0.1, mcx, mcy, mr);
      mg.addColorStop(0, brightRgba(0.46 * micPulse));
      mg.addColorStop(0.55, accentRgba(0.20 * micPulse));
      mg.addColorStop(1, accentRgba(0));
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = mg;
      c.beginPath();
      c.arc(mcx, mcy, mr, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  }
}

function drawLiveLexi(c, now, isStatic) {
  if (stage.phase === 'idle' && (!stage.canvasReady || isStatic)) return;

  const m = stage.mascot;
  const isIdle = stage.phase === 'idle';

  const breathY = isStatic ? 0 : Math.sin(now * 0.0023) * (isIdle ? 4.2 : 2.2);
  const breathScale = isStatic ? 1 : 1 + Math.sin(now * 0.0023) * (isIdle ? 0.012 : 0.008);

  const cx = m.cx + stage.lexi.offsetX.val + stage.lexi.recoilX.val;
  const cy = m.cy + stage.lexi.offsetY.val + stage.lexi.recoilY.val + breathY;
  const size = m.size;
  const glowLvl = clamp(stage.lexi.glow.val, 0.2, 1.35);

  const pulse = isStatic ? 1 : 1 + 0.055 * Math.sin(now * (isIdle ? 0.003 : 0.008));
  const auraR = size * (isIdle ? 0.68 : 0.78) * pulse;
  const grad = c.createRadialGradient(cx, cy, size * 0.06, cx, cy, auraR);
  grad.addColorStop(0, accentRgba(0.28 * glowLvl));
  grad.addColorStop(0.45, brightRgba(0.10 * glowLvl));
  grad.addColorStop(1, 'rgba(5, 7, 10, 0)');
  c.fillStyle = grad;
  c.beginPath();
  c.arc(cx, cy, auraR, 0, Math.PI * 2);
  c.fill();

  for (let i = 0; i < stage.soundRings.length; i++) {
    const sr = stage.soundRings[i];
    const prog = sr.r / sr.maxR;
    const a = (1 - prog) * 0.44;
    c.beginPath();
    c.arc(sr.x, sr.y, sr.r, 0, Math.PI * 2);
    c.strokeStyle = brightRgba(a);
    c.lineWidth = 1.5;
    c.stroke();
  }

  const spriteKey = stage.lexi.sprite || 'idle';
  const blankMap = { idle: sprites.idleBlank, speak: sprites.speakBlank, gg: sprites.ggBlank };
  const fullMap = { idle: sprites.idle, speak: sprites.speak, gg: sprites.gg };

  const useProcedural = !isStatic && isSpriteReady(blankMap[spriteKey]);
  const img = useProcedural ? blankMap[spriteKey] : fullMap[spriteKey] || sprites.idle;

  if (isSpriteReady(img)) {
    const perkBoost = isIdle ? stage.lexi.perk.val * 0.055 : 0;
    const sx = (stage.lexi.scaleX.val + perkBoost) * breathScale;
    const sy = (stage.lexi.scaleY.val + perkBoost) * breathScale;

    c.save();
    c.translate(cx, cy);
    c.rotate(stage.lexi.rot.val);
    c.scale(sx, sy);

    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.78)';
    c.shadowBlur = 24;
    c.shadowOffsetY = 12;
    c.drawImage(img, -size * 0.5, -size * 0.5, size, size);
    c.restore();

    if (useProcedural) {
      drawLexiVisorFace(c, spriteKey, size, now);
    }

    c.restore();
  }
}

/* ========================================================================
   Face AI: Gaze Tracking, Natural Blinking & Real-Audio RMS Lip-Sync
   ======================================================================== */

function updateFaceEngine(dt, now) {
  const face = stage.face;
  const isIdle = stage.phase === 'idle';
  const isSpeaking = stage.phase === 'speaking';
  const isGG = stage.phase === 'gg';

  if (isGG) {
    face.blinking = false;
    face.blinkAmount = 0;
    face.ggElapsed += dt;
  } else {
    if (face.blinking) {
      face.blinkElapsed += dt;
      const closeDur = 0.052;
      const openDur = 0.078;
      const totalDur = closeDur + openDur;
      if (face.blinkElapsed < closeDur) {
        const t = face.blinkElapsed / closeDur;
        face.blinkAmount = t * t;
      } else if (face.blinkElapsed < totalDur) {
        const t = (face.blinkElapsed - closeDur) / openDur;
        face.blinkAmount = 1 - (1 - Math.pow(1 - t, 3));
      } else {
        face.blinking = false;
        face.blinkElapsed = 0;
        face.blinkAmount = 0;
        if (face.doubleBlinkPending) {
          face.doubleBlinkPending = false;
          face.nextBlinkIn = 0.15;
        } else {
          face.nextBlinkIn = 2.4 + Math.random() * 2.2;
        }
      }
    } else {
      face.nextBlinkIn -= dt;
      const envNow = sampleVoiceEnvelope();
      const canBlinkNow = !isSpeaking || envNow.energy < 0.25;
      if (face.nextBlinkIn <= 0 && canBlinkNow) {
        face.blinking = true;
        face.blinkElapsed = 0;
        if (!face.doubleBlinkPending && Math.random() < 0.22) {
          face.doubleBlinkPending = true;
        }
      }
    }
  }

  face.nextSaccadeIn -= dt;
  if (face.nextSaccadeIn <= 0) {
    face.nextSaccadeIn = 0.9 + Math.random() * 1.7;
    if (isIdle && !stage.pointer.keycapHover) {
      const pointerIdle = now - stage.pointer.lastMoveAt > 900;
      const amp = pointerIdle ? 0.16 : 0.06;
      face.saccadeX = (Math.random() * 2 - 1) * amp;
      face.saccadeY = (Math.random() * 2 - 1) * amp * 0.75;
    } else if (isSpeaking) {
      face.saccadeX = (Math.random() * 2 - 1) * 0.05;
      face.saccadeY = (Math.random() * 2 - 1) * 0.04;
    } else {
      face.saccadeX = 0;
      face.saccadeY = 0;
    }
  }

  if (isIdle) {
    const perked = stage.pointer.keycapHover || stage.pointer.mascotHover;
    stage.lexi.perk.target = perked ? 1 : 0;
    stage.lexi.glow.target = perked ? 0.78 : 0.42;

    if (stage.pointer.keycapHover) {
      face.gazeX.target = 0;
      face.gazeY.target = 0.76;
      face.smileBoost.target = 1;
      face.eyeSquint.target = 0.68;
      stage.lexi.offsetX.target = 0;
      stage.lexi.offsetY.target = -4;
      stage.lexi.rot.target = 0;
    } else if (stage.pointer.active && canvas) {
      const cRect = canvas.getBoundingClientRect();
      const visorScreenX = cRect.left + stage.mascot.cx;
      const visorScreenY = cRect.top + stage.mascot.cy - stage.mascot.size * 0.12;
      const dx = stage.pointer.clientX - visorScreenX;
      const dy = stage.pointer.clientY - visorScreenY;
      const gx = Math.tanh(dx / 240);
      const gy = Math.tanh(dy / 220);

      face.gazeX.target = gx;
      face.gazeY.target = gy;
      face.smileBoost.target = stage.pointer.mascotHover ? 0.85 : 0.15;
      face.eyeSquint.target = stage.pointer.mascotHover ? 0.65 : 0;

      stage.lexi.offsetX.target = gx * 5.5;
      stage.lexi.offsetY.target = gy * 3.2;
      stage.lexi.rot.target = gx * 0.045;
    } else {
      face.gazeX.target = 0;
      face.gazeY.target = 0;
      face.smileBoost.target = 0.12;
      face.eyeSquint.target = 0;
      stage.lexi.offsetX.target = 0;
      stage.lexi.offsetY.target = 0;
      stage.lexi.rot.target = 0;
    }
  } else if (isSpeaking) {
    stage.lexi.perk.target = 0;
    const cardA = stage.cards[0];
    const cardB = stage.cards[1];
    let focusCard = null;
    if (cardB && cardB.active) focusCard = cardB;
    else if (cardA && cardA.active) focusCard = cardA;

    if (focusCard) {
      if (stage.width < 600) {
        face.gazeX.target = 0;
        face.gazeY.target = -0.78;
        stage.lexi.rot.target = 0;
      } else {
        const dx = focusCard.x - stage.mascot.cx;
        const dy = focusCard.y - (stage.mascot.cy - stage.mascot.size * 0.10);
        const gx = clamp(dx / (stage.mascot.size * 1.15), -0.92, 0.92);
        const gy = clamp(dy / (stage.mascot.size * 1.35), -0.65, 0.65);
        face.gazeX.target = gx;
        face.gazeY.target = gy;
        stage.lexi.rot.target = gx * 0.085;
      }
    }
    face.smileBoost.target = 0.45;
  } else if (isGG) {
    stage.lexi.perk.target = 0;
    face.gazeX.target = 0;
    face.gazeY.target = -0.06;
    const envGG = sampleVoiceEnvelope();
    face.mouthOpen.target = envGG.active ? clamp(0.32 + envGG.energy * 0.72, 0.25, 1.06) : 0.84;
    face.mouthWide.target = 1.04;
    face.mouthRound.target = envGG.active ? 0.16 : 0.10;
    face.jawSkew.target = 0;
    face.smileBoost.target = 1;
    face.eyeSquint.target = 0;
  } else {
    face.gazeX.target = 0;
    face.gazeY.target = 0;
    face.mouthOpen.target = 0;
    face.mouthWide.target = 0.56;
    face.mouthRound.target = 0.10;
    face.jawSkew.target = 0;
    face.eyeSquint.target = 0;
  }

  if (isSpeaking) {
    if (face.activeViseme) {
      face.visemeTimer -= dt;
      if (face.visemeTimer <= 0) {
        face.activeViseme = face.visemeQueue.shift() || null;
        face.visemeTimer = face.activeViseme ? face.activeViseme.dur : 0;
      }
    }

    const env = sampleVoiceEnvelope();
    if (env.active) {
      const energy = env.energy;
      const vis = face.activeViseme;
      face.mouthOpen.target = energy < 0.04 ? 0.03 : clamp(0.14 + energy * 0.94, 0, 1.08);
      face.mouthWide.target = vis ? vis.wide : 0.64 + energy * 0.28;
      face.mouthRound.target = vis ? vis.round : clamp(0.16 + Math.sin(now * 0.015) * 0.14, 0.06, 0.5);
      face.jawSkew.target = vis ? vis.skew * energy : 0;
      face.eyeSquint.target = clamp(0.08 + energy * 0.34, 0, 0.48);
    } else {
      face.mouthOpen.target = 0.04;
      face.mouthWide.target = 0.62;
      face.mouthRound.target = 0.10;
      face.jawSkew.target = 0;
      face.eyeSquint.target = 0.10;
    }
  }

  stepSpring(face.gazeX, 170, 16, dt);
  stepSpring(face.gazeY, 170, 16, dt);
  stepSpring(face.eyeSquint, 160, 15, dt);
  stepSpring(face.smileBoost, 140, 14, dt);
  stepSpring(face.mouthOpen, 520, 22, dt);
  stepSpring(face.mouthWide, 360, 19, dt);
  stepSpring(face.mouthRound, 360, 19, dt);
  stepSpring(face.jawSkew, 320, 18, dt);
}

/* ========================================================================
   Main Simulation & Monotonic Event-Driven Choreography Loop
   ======================================================================== */

function updatePhysics(dt, now) {
  stage.activeLevel += (stage.activeTarget - stage.activeLevel) * Math.min(1, dt * 6);
  syncAnchors();

  if (stage.phase !== 'idle') {
    stage.simTime += dt;
    layoutCards();
  }

  if (stage.keycapReleaseAt !== null && stage.simTime >= stage.keycapReleaseAt) {
    stage.keycapReleaseAt = null;
    if (demoKeycap) demoKeycap.classList.remove('is-pressed');
  }

  if (stage.startCardBAt !== null && stage.simTime >= stage.startCardBAt) {
    stage.startCardBAt = null;
    const cardA = stage.cards[0];
    const cardB = stage.cards[1];
    if (cardA) cardA.mobileActive = false;
    if (cardB) {
      if (stage.micPill.visible && stage.micPill.secondText) {
        stage.micPill.text = stage.micPill.secondText;
      }
      startCardPlayback(cardB);
    }
  }

  if (stage.phase === 'speaking') {
    for (let i = 0; i < stage.cards.length; i++) {
      const card = stage.cards[i];
      if (!card.active || card.done) continue;

      if (card.pendingMorph && stage.simTime >= card.pendingMorph.at) {
        const morph = card.pendingMorph;
        card.pendingMorph = null;
        morph.run(card);
        checkCardReadyToResolve(card);
      }

      if (
        card.wordsLaunched < card.totalWords &&
        card.wordSchedule[card.wordsLaunched] !== undefined &&
        stage.simTime >= card.wordSchedule[card.wordsLaunched]
      ) {
        const spec = card.wordQueue[card.wordsLaunched];
        card.wordsLaunched += 1;
        launchFlyingWord(card, spec);
      }

      if (card.resolveAt !== null && stage.simTime >= card.resolveAt && !card.done) {
        card.resolveAt = null;
        completeCard(card);
      }
    }
  }

  if (stage.ggAt !== null && stage.simTime >= stage.ggAt && stage.phase === 'speaking') {
    stage.ggAt = null;
    const mobileNow = stage.width < 600;
    const ggBase = mobileNow ? 0.76 : 1;
    stage.phase = 'gg';
    stage.micPill.visible = false;
    stage.lexi.sprite = 'gg';
    stage.lexi.scaleX.val = ggBase * 1.24;
    stage.lexi.scaleY.val = ggBase * 0.80;
    stage.lexi.scaleX.vel = 0;
    stage.lexi.scaleY.vel = 0;
    stage.lexi.scaleX.target = ggBase;
    stage.lexi.scaleY.target = ggBase;
    stage.lexi.offsetY.vel -= 70;
    stage.lexi.rot.target = 0;
    stage.face.visemeQueue = [];
    stage.face.activeViseme = null;
    stage.face.ggElapsed = 0;
    stage.face.mouthOpen.val = 0.25;
    stage.face.mouthOpen.target = 0.86;
    stage.face.mouthWide.target = 1.04;
    stage.face.mouthRound.target = 0.1;

    const ggDur = playVoiceClip(stage.liveLang === 'tr' ? 'tr-gg' : 'en-gg');
    playFinaleChime();
    pulseCrystal(0.95);
    spawnShockwave(stage.mascot.cx, stage.mascot.cy + stage.lexi.offsetY.val, 215, true);
    spawnImpactSparks(stage.mascot.cx, stage.mascot.cy + stage.lexi.offsetY.val - 12, 28, 'celebrate');
    const settleDelay = Math.max(1.45, ggDur + 0.32);
    stage.settleAt = stage.simTime + settleDelay;
    stage.idleAt = stage.settleAt + 0.48;
  }

  if (stage.settleAt !== null && stage.simTime >= stage.settleAt && stage.phase === 'gg') {
    stage.settleAt = null;
    stage.phase = 'settling';
    stage.activeTarget = 0;
    stage.lexi.glow.target = 0.42;
    stage.lexi.scaleX.target = 1;
    stage.lexi.scaleY.target = 1;
    stage.lexi.offsetY.target = 0;
    stage.cards.forEach((c) => { c.entry.target = 0; });
    if (demoKeycap) demoKeycap.classList.remove('is-active');
  }

  if (stage.idleAt !== null && stage.simTime >= stage.idleAt && stage.phase === 'settling') {
    stage.idleAt = null;
    resetToIdle(true);
    updateKeycapHintText('replay');
    if (demoLiveStatus) {
      demoLiveStatus.textContent = msgText(MODE_META[currentMode].doneMsg);
    }
    return;
  }

  updateFaceEngine(dt, now);

  if (crystal.voicePulseCooldown > 0) {
    crystal.voicePulseCooldown = Math.max(0, crystal.voicePulseCooldown - dt);
  }
  if (crystal.scene && (stage.phase === 'speaking' || stage.phase === 'gg')) {
    const envNow = sampleVoiceEnvelope();
    if (
      envNow.active &&
      envNow.energy > 0.38 &&
      crystal.voicePulseCooldown <= 0 &&
      envNow.energy >= crystal.lastVoiceEnergy - 0.04
    ) {
      pulseCrystal(0.26 + envNow.energy * 0.36);
      crystal.voicePulseCooldown = 0.38;
    }
    crystal.lastVoiceEnergy = envNow.active ? envNow.energy : 0;
  } else {
    crystal.lastVoiceEnergy = 0;
  }

  const speedBoost = 1 + stage.activeLevel * 2.5;
  for (let i = 0; i < stage.ambientParticles.length; i++) {
    const p = stage.ambientParticles[i];
    p.x += p.vx * speedBoost * dt;
    p.y += p.vy * speedBoost * dt;
    if (p.y < -0.02) {
      p.y = 1.02;
      p.x = Math.random();
    }
    if (p.x < -0.02) p.x = 1.02;
    if (p.x > 1.02) p.x = -0.02;
  }

  for (let i = stage.shockwaves.length - 1; i >= 0; i--) {
    const sw = stage.shockwaves[i];
    sw.life += dt;
    if (sw.life >= sw.maxLife) stage.shockwaves.splice(i, 1);
  }

  if (stage.phase === 'speaking') {
    stage.soundRingTimer += dt;
    if (stage.soundRingTimer >= 0.42) {
      stage.soundRingTimer = 0;
      const mic = getMicOrigin();
      stage.soundRings.push({
        x: mic.x,
        y: mic.y,
        r: 14,
        maxR: stage.mascot.size * 0.85,
        speed: 145
      });
    }

    stage.noteSpawnTimer += dt;
    if (stage.noteSpawnTimer >= 0.34) {
      stage.noteSpawnTimer = 0;
      spawnFloatNote();
    }
  }

  for (let i = stage.soundRings.length - 1; i >= 0; i--) {
    const sr = stage.soundRings[i];
    sr.r += sr.speed * dt;
    if (sr.r >= sr.maxR) stage.soundRings.splice(i, 1);
  }

  for (let i = stage.floatNotes.length - 1; i >= 0; i--) {
    const fn = stage.floatNotes[i];
    fn.life += dt;
    fn.x += fn.vx * dt + Math.sin(now * 0.006 + i) * 14 * dt;
    fn.y += fn.vy * dt;
    fn.rot += fn.vrot * dt;
    if (fn.life >= fn.maxLife) stage.floatNotes.splice(i, 1);
  }

  for (let i = stage.sparks.length - 1; i >= 0; i--) {
    const sp = stage.sparks[i];
    sp.life += dt;
    sp.vy += 170 * dt;
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
    sp.vx *= Math.exp(-2.4 * dt);
    if (sp.life >= sp.maxLife) stage.sparks.splice(i, 1);
  }

  stepSpring(stage.lexi.scaleX, 240, 14, dt);
  stepSpring(stage.lexi.scaleY, 240, 14, dt);
  stepSpring(stage.lexi.rot, 160, 12, dt);
  stepSpring(stage.lexi.offsetX, 140, 14, dt);
  stepSpring(stage.lexi.offsetY, 180, 14, dt);
  stepSpring(stage.lexi.recoilX, 290, 16, dt);
  stepSpring(stage.lexi.recoilY, 290, 16, dt);
  stepSpring(stage.lexi.glow, 90, 11, dt);
  stepSpring(stage.lexi.perk, 220, 15, dt);

  const micTarget = stage.micPill.visible ? 1 : 0;
  stage.micPill.alpha += (micTarget - stage.micPill.alpha) * Math.min(1, dt * 10);

  for (let i = 0; i < stage.cards.length; i++) {
    const card = stage.cards[i];
    stepSpring(card.entry, 210, 16, dt);
    stepSpring(card.rx, 240, 15, dt);
    stepSpring(card.ry, 240, 15, dt);
    stepSpring(card.rot, 180, 13, dt);
    stepSpring(card.scale, 260, 16, dt);

    if (card.impactGlow > 0) card.impactGlow = Math.max(0, card.impactGlow - dt * 2.8);
    if (card.highlightWordGlow > 0) card.highlightWordGlow = Math.max(0, card.highlightWordGlow - dt * 0.9);
    if (card.popupVisible) card.popupAlpha = Math.min(1, card.popupAlpha + dt * 6.5);
    if (card.done) card.doneAnim = Math.min(1, card.doneAnim + dt * 4.2);
  }

  for (let i = stage.flyingWords.length - 1; i >= 0; i--) {
    const fw = stage.flyingWords[i];
    const dest = getCardLandingPoint(fw.card);
    fw.tx = dest.x;
    fw.ty = dest.y;
    fw.t += dt / fw.duration;
    if (fw.t >= 1) {
      stage.flyingWords.splice(i, 1);
      applyWordLanding(fw.card, fw.spec, fw.seq, dest);
    }
  }
}

function renderFrame(now, dt, isStatic) {
  if (!ctx) return;
  if (!isStatic && dt > 0) {
    updatePhysics(dt, now);
  }

  const w = stage.width;
  const h = stage.height;
  ctx.clearRect(0, 0, w, h);

  const cx = stage.mascot.cx || w * 0.5;
  const cy = stage.mascot.cy || 170;
  const lvl = isStatic ? 0.12 : stage.activeLevel;

  for (let i = 0; i < 3; i++) {
    const baseR = stage.mascot.size * (0.64 + i * 0.36);
    const breathe = isStatic ? 0 : Math.sin(now * 0.0014 + i * 0.9) * (3 + lvl * 8);
    const alpha = (0.03 + lvl * 0.045) * (1 - i * 0.22);
    ctx.beginPath();
    ctx.arc(cx, cy, baseR + breathe, 0, Math.PI * 2);
    ctx.strokeStyle =
      lvl > 0.18
        ? accentRgba(alpha * 1.4)
        : `rgba(223, 234, 241, ${alpha.toFixed(4)})`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  for (let i = 0; i < stage.ambientParticles.length; i++) {
    const p = stage.ambientParticles[i];
    const twinkle = isStatic ? 0.6 : 0.42 + 0.58 * Math.sin(now * 0.0016 + p.phase);
    const pAlpha = (0.075 + lvl * 0.19) * twinkle;
    ctx.beginPath();
    ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.warm
      ? brightRgba(pAlpha)
      : `rgba(223, 234, 241, ${(pAlpha * 0.62).toFixed(4)})`;
    ctx.fill();
  }

  for (let i = 0; i < stage.shockwaves.length; i++) {
    const sw = stage.shockwaves[i];
    const prog = clamp(sw.life / sw.maxLife, 0, 1);
    const easedR = sw.startR + (sw.maxR - sw.startR) * (1 - Math.pow(1 - prog, 2.4));
    const a = sw.alpha * Math.pow(1 - prog, 1.8);
    if (a <= 0.004) continue;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, easedR, 0, Math.PI * 2);
    ctx.strokeStyle = accentRgba(a);
    ctx.lineWidth = sw.lineWidth * (1 - prog * 0.45);
    ctx.stroke();
  }

  drawLiveLexi(ctx, now, isStatic);

  for (let i = 0; i < stage.floatNotes.length; i++) {
    const fn = stage.floatNotes[i];
    const prog = fn.life / fn.maxLife;
    const a = Math.sin(prog * Math.PI) * 0.88;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(fn.x, fn.y);
    ctx.rotate(fn.rot);
    ctx.font = `600 ${fn.size.toFixed(0)}px "Instrument Sans", sans-serif`;
    ctx.fillStyle = fn.sym === '◆' ? theme.brightHex : theme.hex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fn.sym, 0, 0);
    ctx.restore();
  }

  for (let i = 0; i < stage.cards.length; i++) {
    drawFloatingCard(ctx, stage.cards[i], now);
  }

  drawMicPill(ctx, now);
  drawFlyingWords(ctx);

  for (let i = 0; i < stage.sparks.length; i++) {
    const sp = stage.sparks[i];
    const a = 1 - sp.life / sp.maxLife;
    if (a <= 0.01) continue;
    const col =
      sp.colorMode === 'emerald'
        ? '#58d68d'
        : sp.colorMode === 'bright'
          ? theme.brightHex
          : theme.hex;
    if (sp.star) {
      drawFourPointStar(ctx, sp.x, sp.y, sp.r * (0.6 + 0.5 * a), col, a);
    } else {
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r * a, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function startStageLoop() {
  if (!ctx) return;
  if (stage.rafId) {
    window.cancelAnimationFrame(stage.rafId);
    stage.rafId = 0;
  }
  syncCanvasReady();
  if (prefersReducedMotion.matches) {
    renderFrame(performance.now(), 0, true);
    return;
  }
  stage.lastTime = performance.now();
  const tick = (now) => {
    const dt = Math.min(0.05, Math.max(0, (now - stage.lastTime) / 1000));
    stage.lastTime = now;
    if (!document.hidden) {
      renderFrame(now, dt, false);
    }
    stage.rafId = window.requestAnimationFrame(tick);
  };
  stage.rafId = window.requestAnimationFrame(tick);
}

/* ========================================================================
   Accent Theme Switcher (Persisted in localStorage('lexi-accent'))
   ======================================================================== */

function applyAccent(key, persist) {
  const choice = ACCENTS[key] ? key : 'ember';
  const def = ACCENTS[choice];
  theme.key = choice;
  htmlEl.style.setProperty('--accent', def.hex);
  htmlEl.style.setProperty('--on-accent', def.on);
  htmlEl.setAttribute('data-accent', choice);

  if (accentNameEl) {
    accentNameEl.textContent = def.name;
  }
  accentChoiceBtns.forEach((btn) => {
    btn.classList.toggle('is-on', btn.dataset.accentChoice === choice);
  });

  if (persist) {
    try {
      localStorage.setItem('lexi-accent', choice);
    } catch (err) { /* storage off */ }
  }

  syncThemeFromCss();
  if (crystal.scene && typeof crystal.scene.setAccent === 'function') {
    crystal.scene.setAccent(def.hex);
    if (persist) pulseCrystal(0.72);
  }
  if (prefersReducedMotion.matches) {
    renderFrame(performance.now(), 0, true);
  }
}

accentChoiceBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    applyAccent(btn.dataset.accentChoice, true);
    if (document.activeElement && document.activeElement.blur) {
      document.activeElement.blur();
    }
  });
});

/* ========================================================================
   Localized Controls: Sound Button, Keycap Hint, Mode Switcher, Showcase
   ======================================================================== */

function updateSoundButtonLabels() {
  if (!soundToggleBtn) return;
  const isOn = soundEnabled;
  soundToggleBtn.setAttribute('aria-pressed', String(isOn));
  const label = msgText(isOn ? 'sound-mute' : 'sound-unmute');
  const title = msgText(isOn ? 'sound-on' : 'sound-off');
  if (label) soundToggleBtn.setAttribute('aria-label', label);
  if (title) soundToggleBtn.setAttribute('title', title);
}

function updateKeycapHintText(state) {
  hintState = state || 'idle';
  if (!keycapHint) return;
  const key = hintState === 'playing' ? 'hint-playing' : hintState === 'replay' ? 'hint-replay' : 'hint-idle';
  const spans = Array.from(keycapHint.children).filter((c) => c.hasAttribute('data-lang'));
  if (!spans.length) {
    const txt = msgText(key);
    if (txt) keycapHint.textContent = txt;
    return;
  }
  spans.forEach((sp) => {
    const txt = msgText(key, sp.getAttribute('data-lang'));
    if (txt) sp.textContent = txt;
  });
}

function updateKeycapForMode(mode) {
  const cfg = MODE_META[mode];
  if (!cfg) return;
  if (keycapLegend) keycapLegend.textContent = cfg.legend;
  const isMic = cfg.glyph === 'mic';
  if (keycapGlyphMic) keycapGlyphMic.toggleAttribute('hidden', !isMic);
  if (keycapGlyphTranslate) keycapGlyphTranslate.toggleAttribute('hidden', isMic);
}

function switchMode(mode) {
  if (!MODE_META[mode]) return;
  currentMode = mode;
  modeButtons.forEach((btn) => {
    const active = btn.dataset.mode === mode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  updateKeycapForMode(mode);
  resetToIdle(false);
  pulseCrystal(0.45);
}

function switchShowcaseTab(targetId) {
  showcaseTabs.forEach((tab) => {
    const active = tab.dataset.showcase === targetId;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  showcasePanels.forEach((panel) => {
    const active = panel.dataset.panel === targetId;
    panel.classList.toggle('is-active', active);
    panel.hidden = !active;
  });
}

function toggleMockFlip() {
  showcaseFlipped = !showcaseFlipped;
  if (!mockFlipLabel || !mockFlipResult || !mockSelectionText) return;
  const prevSel = mockSelectionText.innerHTML;
  const prevRes = mockFlipResult.innerHTML;
  mockSelectionText.innerHTML = prevRes;
  mockFlipResult.innerHTML = prevSel;
  mockFlipLabel.textContent = showcaseFlipped ? 'EN ↔ TR' : 'TR ↔ EN';
}

/* ========================================================================
   Live Cursor Gaze Tracking & Keycap / Mascot Perk-Up
   ======================================================================== */

window.addEventListener(
  'pointermove',
  (e) => {
    if (prefersReducedMotion.matches) return;
    stage.pointer.active = true;
    stage.pointer.clientX = e.clientX;
    stage.pointer.clientY = e.clientY;
    stage.pointer.lastMoveAt = performance.now();

    if (heroEl && mascotWrap && !stage.canvasReady && stage.phase === 'idle') {
      const rect = heroEl.getBoundingClientRect();
      const nx = clamp(((e.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
      const ny = clamp(((e.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1);
      mascotWrap.style.setProperty('--mx', nx.toFixed(3));
      mascotWrap.style.setProperty('--my', ny.toFixed(3));
    }
  },
  { passive: true }
);

document.addEventListener('pointerleave', () => {
  stage.pointer.active = false;
  stage.pointer.keycapHover = false;
  stage.pointer.mascotHover = false;
  if (mascotWrap) {
    mascotWrap.style.setProperty('--mx', '0');
    mascotWrap.style.setProperty('--my', '0');
  }
});

if (mascotWrap) {
  mascotWrap.addEventListener('pointerenter', () => {
    stage.pointer.mascotHover = true;
    if (stage.phase === 'idle') mascotWrap.dataset.perk = 'true';
  });
  mascotWrap.addEventListener('pointerleave', () => {
    stage.pointer.mascotHover = false;
    if (!stage.pointer.keycapHover) mascotWrap.dataset.perk = 'false';
  });
  mascotWrap.addEventListener('click', () => {
    triggerLiveDemo();
  });
}

if (demoKeycap && mascotWrap) {
  const perkOn = () => {
    stage.pointer.keycapHover = true;
    if (stage.phase === 'idle') mascotWrap.dataset.perk = 'true';
  };
  const perkOff = () => {
    stage.pointer.keycapHover = false;
    if (!stage.pointer.mascotHover) mascotWrap.dataset.perk = 'false';
  };
  demoKeycap.addEventListener('pointerenter', perkOn);
  demoKeycap.addEventListener('pointerleave', perkOff);
  demoKeycap.addEventListener('focus', perkOn);
  demoKeycap.addEventListener('blur', perkOff);
  demoKeycap.addEventListener('pointerdown', perkOn);
}

/* ========================================================================
   Event Wiring
   ======================================================================== */

if (soundToggleBtn) {
  soundToggleBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    updateSoundButtonLabels();
    if (!soundEnabled && voice.audio) {
      try { voice.audio.pause(); } catch (err) { /* ignore */ }
      voice.usingAudio = false;
    } else if (soundEnabled) {
      playKeyDownSound();
    }
  });
}

modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    switchMode(btn.dataset.mode);
  });
});

if (demoKeycap) {
  demoKeycap.addEventListener('click', () => {
    triggerLiveDemo();
  });
  demoKeycap.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      triggerLiveDemo();
    }
  });
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && crystal.inspect) {
    setCrystalInspect(false);
    return;
  }
  if (crystal.inspect) return;
  if (e.code !== 'Space' || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
  const tag = document.activeElement ? document.activeElement.tagName : '';
  if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SUMMARY') {
    return;
  }
  if (!heroEl) return;
  const rect = heroEl.getBoundingClientRect();
  if (rect.bottom > 120 && rect.top < window.innerHeight * 0.7) {
    e.preventDefault();
    triggerLiveDemo();
  }
});

if (jumpDemoBtn) {
  jumpDemoBtn.addEventListener('click', () => {
    if (heroEl) {
      heroEl.scrollIntoView({ behavior: prefersReducedMotion.matches ? 'auto' : 'smooth' });
    }
    window.setTimeout(() => {
      if (stage.phase === 'idle') triggerLiveDemo();
    }, 360);
  });
}

showcaseTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    switchShowcaseTab(tab.dataset.showcase);
  });
});

if (mockFlipBtn) {
  mockFlipBtn.addEventListener('click', () => {
    toggleMockFlip();
  });
}

if (inspect3dBtn) {
  inspect3dBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setCrystalInspect(!crystal.inspect);
  });
}

Array.from(document.querySelectorAll('.ld-faq__item')).forEach((el) => {
  el.addEventListener('toggle', () => {
    updateCrystalScroll();
  });
});

window.addEventListener(
  'wheel',
  (e) => {
    if (!crystal.inspect || !crystal.scene) return;
    e.preventDefault();
    const nowMs = performance.now();
    if (nowMs - crystal.lastWheelPulseAt > 150) {
      crystal.lastWheelPulseAt = nowMs;
      pulseCrystal(0.32);
    }
  },
  { passive: false }
);

window.addEventListener(
  'scroll',
  () => {
    if (!crystal.scene || crystal.scrollQueued) return;
    crystal.scrollQueued = true;
    window.requestAnimationFrame(() => {
      crystal.scrollQueued = false;
      updateCrystalScroll();
    });
  },
  { passive: true }
);

window.addEventListener(
  'resize',
  () => {
    resizeStage();
    measureCrystalBoxes();
    updateCrystalScroll();
  },
  { passive: true }
);

const onReducedChange = () => {
  htmlEl.classList.toggle('reduced', prefersReducedMotion.matches);
  if (prefersReducedMotion.matches) {
    setCrystalInspect(false);
    htmlEl.classList.add('no-gl');
  }
  syncCanvasReady();
  resizeStage();
  startStageLoop();
};
if (prefersReducedMotion.addEventListener) {
  prefersReducedMotion.addEventListener('change', onReducedChange);
} else if (prefersReducedMotion.addListener) {
  prefersReducedMotion.addListener(onReducedChange);
}

// Keep in sync when inline setLang() switches <html lang> on source preview
new MutationObserver(() => {
  const next = getDemoAudioLang();
  if (next !== currentLang) {
    currentLang = next;
    updateSoundButtonLabels();
    updateKeycapHintText(hintState);
    if (stage.phase !== 'idle') {
      triggerLiveDemo();
    }
  }
}).observe(htmlEl, { attributes: true, attributeFilter: ['lang'] });

/* ========================================================================
   Boot
   ======================================================================== */

const savedAccent = htmlEl.getAttribute('data-accent') || 'ember';
applyAccent(savedAccent, false);
setupReveals();
initAmbientParticles();
updateKeycapForMode(currentMode);
updateSoundButtonLabels();
updateKeycapHintText('idle');
syncCanvasReady();
resizeStage();
startStageLoop();
initCrystalScene();
