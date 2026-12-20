// Lexi, the site companion (mascot). Loaded on demand by /maskot/yukle.js, never up front.
// - Corner: fixed, transparent, ~270 px tall (toolbar: 190 / 270 / 390 px), ~170 px on phones (130 / 170 / 225 px).
// - Drag & drop: mouse (move > 6 px) or touch (hold ~350 ms, so page scrolling is never blocked). She dangles while
//   carried and lands with a small bounce; the place is remembered (localStorage, relative to the nearest corner).
// - Stage spots: explicit boxes ([data-kose-zone]) plus auto-discovered empty pockets across all pages (guide headers,
//   prose margins, 2-col FAQ left voids, final CTA right halves, etc., skipping interactive demos & Dictate's mascot).
//   When a spot is in view she flies into it and grows (one engine, one WebGL canvas); when it leaves the view she
//   flies straight to the next visible spot or back to her corner. Every spot is checked against live text lines and
//   content boxes (outlineFree) so she never covers page content.
// - Texts: <div hidden data-kose-msgs> (araclar\_menu\menu.py; 9 languages through the site's catalogs).
// - Reduced motion: still picture, no flying (instant moves), still draggable. Nothing is drawn while she is hidden
//   (display:none) or off screen (the engine pauses itself).
import { OFF_KEY, POS_KEY, store, msgNode, msgText, pageLang, is404 } from './yukle.js';
import { createVoice } from './ses.js';
import './lexi-maskot.js';

const HI_KEY = 'lexi-kose-hi'; // sessionStorage '1': the greeting was shown in this browser session
const SOC_SES_KEY = 'lexi-kose-soc'; // sessionStorage '1': social follow reminder already shown this session
const SOC_CLICK_KEY = 'lexi-kose-soc-clicked'; // localStorage unix ms: 7-day cooldown only after clicking a social icon
const SOC_CLICK_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // if visitor clicked a social link, wait 7 days
const SOC_AFTER_GREET_MS = 11500; // 10-15 s after greeting finishes (even if scrolling down)
const DL_HREF_RE = /\/get\/[a-z-]+\/?(?:[?#]|$)|\.(?:exe|AppImage|tar\.gz|apk)(?:[?#]|$)|\/releases\/latest\/?(?:[?#]|$)/i;
const SIZE_KEY = 'lexi-kose-size'; // localStorage '0' | '1' | '2'
// Parts: v3 = 1.5x full-pose rig (534 x 968 logical canvas, 6 right-arm poses, 2 left-arm poses, split legs/shoes,
// 13 expressions, 371 KB WebP total, cached 1 year immutable via _headers).
const BASE3 = '/maskot/v3/';
const AR = 534 / 968; // width / height of her box (v3 rig canvas, includes left reach room for point_arm)
const SIZES = [190, 270, 390, 540];
const PHONE_SIZES = [130, 165, 220, 260];
const DEF_SIZE = 1;
const SPOT_MIN = 290; // desktop: stage spot must let her stand clearly large
const PHONE_SPOT_MIN = 160; // phones: use genuine obstacle-free hero / CTA / 404 pockets
const MAX_TIPS = 4;
const LANG_RE = /^\/(?:tr|es|pt-br|ru|zh-hans|ja|ko|id|xx-ps)(?=\/)/;
const TIPS = {
  home: ['tip-free', 'tip-social', 'tip-drag', 'tip-guides'],
  gt: ['tip-free', 'tip-social', 'tip-help', 'tip-drag'],
  altos: ['tip-free', 'tip-social', 'tip-guides', 'tip-drag'],
  help: ['tip-guides', 'tip-social', 'tip-drag'],
  other: ['tip-social', 'tip-help', 'tip-guides', 'tip-drag'],
  nf: [],
};
const SAY_POSE = {
  'hi-home': 'wave',
  hi: 'wave',
  dl: 'celebrate',
  lost: 'panic',
  'tip-free': 'vsign',
  'tip-social': 'vsign',
  'tip-help': 'think',
  'tip-guides': 'point',
  'tip-drag': 'laugh',
};
const SVG_NS = 'http://www.w3.org/2000/svg';
// Official Simple Icons (CC0) paths rendered inside the social follow bubble
const SOCIAL_LINKS = [
  {
    key: 'tiktok',
    name: 'TikTok',
    href: 'https://www.tiktok.com/@lexi.apps',
    d: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z',
  },
  {
    key: 'youtube',
    name: 'YouTube',
    href: 'https://www.youtube.com/@Lexiapps',
    d: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
  },
  {
    key: 'instagram',
    name: 'Instagram',
    href: 'https://www.instagram.com/lexiapps/',
    d: 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077',
  },
  {
    key: 'x',
    name: 'X',
    href: 'https://x.com/lexi_apps',
    d: 'M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z',
  },
  {
    key: 'discord',
    name: 'Discord',
    href: 'https://discord.gg/HN9eWThUn2',
    d: 'M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z',
  },
];
function mkSocialRow(onPick) {
  const wrap = document.createElement('div');
  wrap.className = 'lexi-kose__socials';
  wrap.setAttribute('role', 'group');
  wrap.setAttribute('aria-label', 'Lexi Apps');
  for (const item of SOCIAL_LINKS) {
    const a = document.createElement('a');
    a.className = `lexi-kose__soc lexi-kose__soc--${item.key}`;
    a.href = item.href;
    a.target = '_blank';
    a.rel = 'noopener';
    a.setAttribute('aria-label', item.name);
    a.title = item.name;
    a.lang = 'en';
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', item.d);
    svg.appendChild(path);
    a.appendChild(svg);
    a.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (typeof onPick === 'function') onPick(item);
    });
    wrap.appendChild(a);
  }
  return wrap;
}
function mkSpeakerSvg() {
  const s = document.createElementNS(SVG_NS, 'svg');
  s.setAttribute('viewBox', '0 0 16 16');
  s.setAttribute('width', '15');
  s.setAttribute('height', '15');
  s.setAttribute('aria-hidden', 'true');
  const cone = document.createElementNS(SVG_NS, 'path');
  cone.setAttribute('d', 'M2.5 6h2.6L8.8 3.2v9.6L5.1 10H2.5z');
  cone.setAttribute('fill', 'currentColor');
  const w1 = document.createElementNS(SVG_NS, 'path');
  w1.setAttribute('class', 'spk-wave');
  w1.setAttribute('d', 'M10.7 5.5a3.3 3.3 0 0 1 0 5M12.5 3.6a5.8 5.8 0 0 1 0 8.8');
  w1.setAttribute('fill', 'none');
  w1.setAttribute('stroke', 'currentColor');
  w1.setAttribute('stroke-width', '1.45');
  w1.setAttribute('stroke-linecap', 'round');
  const slash = document.createElementNS(SVG_NS, 'path');
  slash.setAttribute('class', 'spk-mute');
  slash.setAttribute('d', 'M10.8 5.6l3.6 4.8M14.4 5.6l-3.6 4.8');
  slash.setAttribute('fill', 'none');
  slash.setAttribute('stroke', 'currentColor');
  slash.setAttribute('stroke-width', '1.5');
  slash.setAttribute('stroke-linecap', 'round');
  s.append(cone, w1, slash);
  return s;
}
// her outline (from v3 rest composite, 24 horizontal bands): [left, right] as fractions of box width.
const BANDS = [null, [0.347, 0.607], [0.292, 0.618], [0.298, 0.648], [0.302, 0.727], [0.3, 0.724], [0.276, 0.698],
  [0.198, 0.719], [0.18, 0.763], [0.171, 0.788], [0.185, 0.794], [0.215, 0.77], [0.203, 0.945], [0.186, 0.936],
  [0.181, 0.931], [0.251, 0.945], [0.305, 0.923], [0.316, 0.881], [0.311, 0.688], [0.313, 0.695], [0.33, 0.727],
  [0.33, 0.749], [0.326, 0.75], [0.33, 0.737]];
const HEAD_X = 0.464; // her head centre / top as fractions of the box
const HEAD_Y = 0.208;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const vw = () => document.documentElement.clientWidth;
const vh = () => window.innerHeight;
function sess(key, val) {
  try {
    if (val === undefined) return sessionStorage.getItem(key);
    sessionStorage.setItem(key, val);
  } catch (err) { /* storage off */ }
  return null;
}

function pageKind() {
  if (is404()) return 'nf';
  const path = location.pathname.replace(LANG_RE, '') || '/';
  if (document.body.classList.contains('home') || path === '/' || path === '/index.html') return 'home';
  if (/^\/(?:android-game-translation-guide|steam-deck-game-translation-guide)\//.test(path)) return 'altos';
  if (/^\/(?:store|download|lexi-game-translator)\//.test(path)) return 'gt';
  if (path.startsWith('/install-help/')) return 'help';
  return 'other';
}

// the fixed top bar: she never goes under it
function topLimit() {
  const bar = document.querySelector('header.top');
  if (!bar) return 6;
  const r = bar.getBoundingClientRect();
  return r.height && r.top <= 1 && r.bottom > 0 ? Math.ceil(r.bottom) + 6 : 6;
}
// fixed UI already in the bottom-right corner (3D view pill, scene HUD): the default place is just above it
function bottomGap() {
  let gap = 16;
  for (const el of document.querySelectorAll('.hud-3d, .hud__right')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.right < vw() - 240 || r.bottom < vh() - 220) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    gap = Math.max(gap, Math.ceil(vh() - r.top + 10));
  }
  return gap;
}

// ------------------------------------------------------------------ stage spots
const AUTO_BLOCKS = 'img, svg:not(.vh), video, canvas, iframe, button, a.btn, a.more, a.eng-chip, a.eng-tile, '
  + 'a.eng-big__tile, a.store-pill, a.gx-jump, a.gx, .g-toc a, input, select, textarea, table, pre, figure, details, '
  + '.card, .pcmp, .yt-facade, .compare, .app, .g-step, .g-card, .g-note, .g-code, .g-engine-card, .g-mini-engine, '
  + '.dm-card, .dm-demo, .ld-card, .plan, .tier, .pack, .home-engines, .eng-grid-wrap, .final__list, .foot';
const EXPLICIT_UI = 'img, svg:not(.vh), video, button, a.btn, a.more, a.eng-chip, a.store-pill, input, select';
const EXCLUDED_HOST = '#demo-stage, .ld-hero, .dm-hero, .hero';

// text lines (not whole blocks) of the elements she must not cover, plus whole boxes, in viewport px
function obstacles(zone, Z) {
  const auto = zone.hasAttribute('data-kose-auto');
  const pad = auto ? 14 : 10;
  const scope = zone._scope || zone.closest('section, footer, .gx-wrap, main') || document.body;
  const out = [];
  const add = (r, upPad = 0) => {
    if (r.width <= 0 || r.height <= 0) return;
    if (Z && (r.right + pad <= Z.left || r.left - pad >= Z.right || r.bottom + pad <= Z.top || r.top - pad - upPad >= Z.bottom)) return;
    out.push([r.left - pad, r.top - pad - upPad, r.right + pad, r.bottom + pad]);
  };
  const shiftUp = (el) => {
    const a = el && el.closest('.reveal, .r');
    if (!a) return 0;
    const tf = getComputedStyle(a).transform;
    if (!tf || tf === 'none') return 0;
    try { return Math.max(0, Math.ceil(new DOMMatrix(tf).m42)); } catch (err) { return 28; }
  };
  const scanText = (root) => {
    const rg = document.createRange();
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const p = n.parentElement;
        if (!p || p.closest('.lexi-kose, .kose-zone, .vh, [hidden], script, style, noscript')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const p = n.parentElement;
      const up = shiftUp(p);
      if (Z) {
        const pr = p.getBoundingClientRect();
        if (!pr.width || !pr.height || pr.bottom + pad < Z.top || pr.top - pad - up > Z.bottom || pr.right + pad < Z.left || pr.left - pad > Z.right) continue;
      }
      const cs = getComputedStyle(p);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      rg.selectNodeContents(n);
      for (const r of rg.getClientRects()) add(r, up);
    }
  };
  if (auto) {
    scanText(scope);
    for (const el of scope.querySelectorAll(AUTO_BLOCKS)) {
      if (el.closest('.lexi-kose, .kose-zone, [hidden]')) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const up = shiftUp(el);
      if (Z && (r.bottom + pad < Z.top || r.top - pad - up > Z.bottom || r.right + pad < Z.left || r.left - pad > Z.right)) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      add(r, up);
    }
  } else {
    const tsel = zone.getAttribute('data-kose-avoid');
    if (tsel) {
      for (const el of scope.querySelectorAll(tsel)) {
        scanText(el);
        for (const e of el.querySelectorAll(EXPLICIT_UI)) add(e.getBoundingClientRect(), shiftUp(e));
      }
    }
    const bsel = zone.getAttribute('data-kose-block');
    if (bsel) for (const el of scope.querySelectorAll(bsel)) add(el.getBoundingClientRect(), shiftUp(el));
  }
  // never cover the floating 3D view pill on product pages
  for (const el of document.querySelectorAll('.hud-3d')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    add(el.getBoundingClientRect());
  }
  return out;
}
function outlineFree(x, y, w, h, obs) {
  for (let i = 0; i < BANDS.length; i++) {
    const b = BANDS[i];
    if (!b) continue;
    const l = x + b[0] * w;
    const r = x + b[1] * w;
    const t = y + (h * i) / BANDS.length;
    const bt = y + (h * (i + 1)) / BANDS.length;
    for (const o of obs) if (l < o[2] && r > o[0] && t < o[3] && bt > o[1]) return false;
  }
  return true;
}
// biggest figure (<= data-kose-h) inside the zone box that touches none of the obstacles; null = does not fit
function fitZone(zone, minH = SPOT_MIN) {
  const Z = zone.getBoundingClientRect();
  // v3 box has ~16% transparent reach padding on the left for point_arm; rest body occupies ~79% of box width
  const bodyAR = AR * 0.82;
  if (Z.width < minH * bodyAR || Z.height < minH) return null;
  const obs = obstacles(zone, Z);
  const top = (zone.getAttribute('data-kose-align') || 'bottom') === 'top';
  const halign = zone.getAttribute('data-kose-halign') || 'right';
  const cap = Number(zone.getAttribute('data-kose-h')) || 520;
  const maxH = Math.min(cap, Z.height, Math.floor(Z.width / bodyAR));
  if (maxH < minH) return null;
  for (let h = Math.floor(maxH); h >= minH; h -= 6) {
    const w = h * AR;
    const padL = w * 0.15; // empty left reach room may extend slightly left of Z.left if clear of obstacles & viewport
    const minX = Math.max(4 - padL, Z.left - padL);
    const maxX = Math.min(vw() - w - 4, Z.right - w);
    if (maxX < minX) continue;
    const slack = Math.max(0, maxX - minX);
    const xs = halign === 'left'
      ? [minX, minX + slack * 0.35, minX + slack * 0.5]
      : halign === 'center'
        ? [minX + slack * 0.5, maxX, minX]
        : [maxX, maxX - Math.min(28, slack * 0.35), minX + slack * 0.5];
    const span = Z.height - h;
    const steps = Math.max(1, Math.ceil(span / 8));
    for (const rawX of xs) {
      const x = clamp(rawX, minX, maxX);
      if (x + w * 0.16 < 4 || x + w * 0.96 > vw() - 4) continue;
      for (let k = 0; k <= steps; k++) {
        const y = top ? Z.top + (span * k) / steps : Z.bottom - h - (span * k) / steps;
        if (outlineFree(x, y, w, h, obs)) return { h, x: x - Z.left, y: y - Z.top };
      }
    }
  }
  return null;
}

export function start(opts = {}) {
  if (document.querySelector('.lexi-kose') || !window.LexiMaskot) return;
  const label = msgText('label');
  const hideText = msgText('close');
  if (!label || !hideText) return;
  const kind = pageKind();
  const home = kind === 'home';
  const nf = kind === 'nf';
  const mm = (q) => window.matchMedia(q);
  const phoneMq = mm('(max-width: 699.98px)');
  const spotMq = mm('(min-width: 960px) and (min-height: 540px)');
  const reduced = mm('(prefers-reduced-motion: reduce)').matches;
  const phone = () => phoneMq.matches;
  const desktopSpots = () => !phone() && spotMq.matches;

  // discover empty pockets across all pages (guides, FAQ left columns, final CTA right halves, wide margins)
  const autoZones = [];
  const mkAuto = (host, id, attrs, layoutFn, scope) => {
    if (!host || host.matches(EXCLUDED_HOST)) return null;
    if (getComputedStyle(host).position === 'static') host.classList.add('kose-host');
    const z = document.createElement('div');
    z.className = 'kose-zone kose-zone--auto';
    z.setAttribute('data-kose-zone', id);
    z.setAttribute('data-kose-auto', '1');
    z.setAttribute('aria-hidden', 'true');
    for (const [k, v] of Object.entries(attrs)) z.setAttribute(k, String(v));
    z._scope = scope || host;
    host.appendChild(z);
    autoZones.push({ z, host, layout: layoutFn });
    return z;
  };
  if (!nf) {
    // 1. Final CTA footer (Home, GT, Dictate): huge starry right half on desktop + open top sky on phones
    const fin = document.querySelector('footer.final');
    if (fin && !fin.querySelector('[data-kose-zone]')) {
      mkAuto(fin, 'auto-final', { 'data-kose-h': 560, 'data-kose-align': 'bottom', 'data-kose-mobile': '1' }, (z) => {
        if (phone()) {
          z.setAttribute('data-kose-h', '250');
          z.setAttribute('data-kose-halign', 'center');
          z.style.cssText = 'left:12px;right:12px;top:76px;height:50%;bottom:auto;width:auto;';
        } else if (desktopSpots()) {
          const cap = Math.min(560, Math.round(vh() * 0.66));
          z.setAttribute('data-kose-h', String(cap));
          z.setAttribute('data-kose-halign', 'right');
          z.style.cssText = 'left:auto;right:clamp(20px,3.8vw,72px);top:104px;bottom:clamp(88px,13vh,136px);width:min(44vw,560px);height:auto;';
        } else {
          z.style.cssText = 'display:none;';
        }
      }, fin);
    }
    // 2. 2-column FAQ: empty left column below the sticky FAQ heading (hosted on section.faq to use bottom breathing room)
    let faqIdx = 0;
    for (const faq of document.querySelectorAll('.faq')) {
      const grid = faq.querySelector('.faq__grid');
      const head = grid && grid.querySelector('.sec__head');
      const list = grid && grid.querySelector('.faq__list');
      if (!grid || !head || !list || faq.querySelector('[data-kose-zone]')) continue;
      mkAuto(faq, `auto-faq-${faqIdx++}`, {
        'data-kose-h': 480, 'data-kose-align': 'bottom', 'data-kose-halign': 'left', 'data-kose-sticky': '.sec__head',
      }, (z) => {
        if (!desktopSpots()) { z.style.cssText = 'display:none;'; return; }
        const fr = faq.getBoundingClientRect();
        const gr = grid.getBoundingClientRect();
        const hr = head.getBoundingClientRect();
        const lr = list.getBoundingClientRect();
        if (lr.left - hr.right < 16) { z.style.cssText = 'display:none;'; return; }
        const leftPx = Math.max(16, Math.round(hr.left - fr.left));
        const topPx = Math.ceil(gr.top - fr.top + head.offsetHeight + 12);
        const wPx = Math.max(0, Math.floor(lr.left - fr.left - leftPx - 24));
        const maxHPx = Math.max(0, Math.min(500, faq.offsetHeight - topPx));
        if (wPx < SPOT_MIN * AR || maxHPx < SPOT_MIN) { z.style.cssText = 'display:none;'; return; }
        z.style.cssText = `left:${leftPx}px;right:auto;top:${topPx}px;width:${wPx}px;height:${maxHPx}px;bottom:auto;`;
      }, faq);
    }
    // 3. Guides hub header (/guides/): anchored on main.gx-page so top-right void above the 2-col list is fully usable
    const gxPage = document.querySelector('main.gx-page');
    const gxWrap = gxPage && gxPage.querySelector('.gx-wrap');
    if (gxPage && gxWrap && gxWrap.querySelector('.gx-head') && !gxPage.querySelector('[data-kose-zone]')) {
      const firstList = gxWrap.querySelector('.gx-list') || gxWrap.querySelector('.gx-sec');
      mkAuto(gxPage, 'auto-gx-head', { 'data-kose-h': 440, 'data-kose-align': 'bottom', 'data-kose-halign': 'right' }, (z) => {
        if (!desktopSpots()) { z.style.cssText = 'display:none;'; return; }
        const pr = gxPage.getBoundingClientRect();
        const lr = firstList ? firstList.getBoundingClientRect() : null;
        const h = lr ? Math.min(440, Math.max(0, Math.round(lr.top - pr.top) - 96)) : 380;
        if (h < SPOT_MIN) { z.style.cssText = 'display:none;'; return; }
        z.style.cssText = `left:auto;right:clamp(16px,3vw,56px);top:84px;width:min(38vw,440px);height:${h}px;bottom:auto;`;
      }, gxPage);
    }
    // 4. Guide / subpage top hero section (all 29 guides, /supported-engines/, /install-help/, comparisons)
    const topSec = document.querySelector('main > section.sec:first-of-type, main > .deep > section.sec:first-of-type');
    if (topSec && !topSec.querySelector('[data-kose-zone]') && !topSec.matches(EXCLUDED_HOST)) {
      mkAuto(topSec, 'auto-top', { 'data-kose-h': 520, 'data-kose-align': 'top', 'data-kose-halign': 'right' }, (z) => {
        if (!desktopSpots()) { z.style.cssText = 'display:none;'; return; }
        const padTop = Math.max(96, parseFloat(getComputedStyle(topSec).paddingTop) - 24);
        const h = Math.min(540, Math.max(0, topSec.offsetHeight - padTop - 12));
        if (h < SPOT_MIN) { z.style.cssText = 'display:none;'; return; }
        z.style.cssText = `left:auto;right:clamp(16px,2.5vw,56px);top:${padTop}px;width:min(40vw,480px);height:${h}px;bottom:auto;`;
      }, topSec);
    }
    // 5. Remaining mid-page & CTA sections across all pages (guide .g-block prose margins, .g-cta, Store/Product sections)
    for (const a of autoZones) a.layout(a.z);
    const placedY = Array.from(document.querySelectorAll('[data-kose-zone]')).map((z) => {
      const r = z.getBoundingClientRect();
      return r.height ? r.top + window.scrollY : -1e9;
    });
    const cands = document.querySelectorAll(
      'section.g-cta, section.g-block, section.store-sec, section.sec, section.dm-sec, section.ld-stack, section.flow-sec, section.engines-band',
    );
    let secIdx = 0;
    for (const sec of cands) {
      if (sec.matches(EXCLUDED_HOST)) continue;
      if (sec === topSec || sec.querySelector(':scope > [data-kose-zone], :scope > .faq__grid > [data-kose-zone]')) continue;
      if (sec.offsetHeight < 300) continue;
      const isCta = sec.classList.contains('g-cta');
      const isGBlock = sec.classList.contains('g-block');
      const secDocTop = sec.getBoundingClientRect().top + window.scrollY;
      if (!isCta && placedY.some((y) => Math.abs(secDocTop - y) < 420)) continue;
      // .g-block lives inside narrow .wrap: anchor to its full-width parent section.sec so right-margin space is usable
      const host = isGBlock ? (sec.closest('section.sec') || sec) : sec;
      if (!isGBlock && host.querySelector('[data-kose-zone]')) continue;
      placedY.push(secDocTop);
      mkAuto(host, `auto-sec-${secIdx++}`, {
        'data-kose-h': isCta ? 480 : 500, 'data-kose-align': isCta ? 'bottom' : 'top', 'data-kose-halign': 'right',
      }, (z) => {
        if (!desktopSpots()) { z.style.cssText = 'display:none;'; return; }
        const hR = host.getBoundingClientRect();
        const sR = sec.getBoundingClientRect();
        const padT = isGBlock ? 8 : Math.min(84, Math.max(16, parseFloat(getComputedStyle(sec).paddingTop) || 24));
        const padB = isGBlock ? 8 : Math.min(64, Math.max(16, parseFloat(getComputedStyle(sec).paddingBottom) || 24));
        const avail = sec.offsetHeight - padT - padB;
        if (avail < SPOT_MIN) { z.style.cssText = 'display:none;'; return; }
        const h = Math.min(520, avail);
        const relTop = Math.round(sR.top - hR.top);
        const top = isCta ? Math.max(12, relTop + sec.offsetHeight - padB - h) : Math.max(0, relTop + padT);
        z.style.cssText = `left:auto;right:clamp(14px,2.2vw,52px);top:${top}px;width:min(46vw,540px);height:${h}px;bottom:auto;`;
      }, isGBlock ? host : sec);
    }
  }
  const layoutAutoZones = () => { for (const a of autoZones) a.layout(a.z); };
  const zones = Array.from(document.querySelectorAll('[data-kose-zone]'));

  const savedSize = store(SIZE_KEY);
  let sizeIdx = savedSize == null ? DEF_SIZE : Number(savedSize);
  if (!(sizeIdx >= 0 && sizeIdx < SIZES.length)) sizeIdx = DEF_SIZE;
  let customH = null; // preserves dragged size (e.g. hero 522-600 px) until user clicks -/+ or Reset
  let pos = null; // {h:'l'|'r', v:'t'|'b', x, y}: distances to the nearest edges; null = default corner
  try {
    const p = JSON.parse(store(POS_KEY) || 'null');
    if (p && (p.h === 'l' || p.h === 'r') && (p.v === 't' || p.v === 'b') && Number.isFinite(p.x) && Number.isFinite(p.y)) pos = p;
  } catch (err) { pos = null; }
  const spotsOn = () => (desktopSpots() || phone()) && zones.length > 0;
  const maxFreeH = () => Math.round((vh() - topLimit() - 8) * 0.86);
  const defaultCornerH = () => (phone() ? 120 : (vw() <= 1440 ? SIZES[0] : SIZES[DEF_SIZE]));
  const freeH = () => Math.round(Math.min(customH || (savedSize == null ? defaultCornerH() : (phone() ? PHONE_SIZES[sizeIdx] : SIZES[sizeIdx])), maxFreeH()));
  const minSpotH = () => (phone() ? PHONE_SPOT_MIN : SPOT_MIN);

  // ---------------------------------------------------------------- DOM
  const box = document.createElement('div');
  box.className = 'lexi-kose';
  box.hidden = true;
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', label);
  const bubble = document.createElement('div');
  bubble.className = 'lexi-kose__say';
  bubble.setAttribute('role', 'status');
  bubble.setAttribute('aria-live', 'polite');
  const body = document.createElement('div');
  body.className = 'lexi-kose__body';
  const fig = document.createElement('div');
  fig.className = 'lexi-kose__fig';
  const hit = document.createElement('button');
  hit.type = 'button';
  hit.className = 'lexi-kose__hit';
  hit.setAttribute('aria-label', label);
  const hintText = msgText('move-hint');
  const hint = document.createElement('span');
  hint.className = 'lexi-kose__vh';
  hint.id = 'lexi-kose-hint';
  hint.textContent = hintText;
  if (hintText) hit.setAttribute('aria-describedby', hint.id);
  const pts = [];
  BANDS.forEach((b, i) => { if (b) pts.push(`${(b[0] * 100).toFixed(1)}% ${((i / BANDS.length) * 100).toFixed(1)}%`, `${(b[0] * 100).toFixed(1)}% ${(((i + 1) / BANDS.length) * 100).toFixed(1)}%`); });
  for (let i = BANDS.length - 1; i >= 0; i--) {
    const b = BANDS[i];
    if (b) pts.push(`${(b[1] * 100).toFixed(1)}% ${(((i + 1) / BANDS.length) * 100).toFixed(1)}%`, `${(b[1] * 100).toFixed(1)}% ${((i / BANDS.length) * 100).toFixed(1)}%`);
  }
  hit.style.clipPath = `polygon(${pts.join(', ')})`;
  fig.appendChild(hit);
  body.appendChild(fig);
  const bar = document.createElement('div');
  bar.className = 'lexi-kose__bar';
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', msgText('tools') || label);
  const mkBtn = (cls, name, glyph) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `lexi-kose__btn lexi-kose__btn--${cls}`;
    const t = msgText(name) || name;
    b.setAttribute('aria-label', t);
    b.title = t;
    const g = document.createElement('span');
    g.setAttribute('aria-hidden', 'true');
    g.textContent = glyph;
    b.appendChild(g);
    bar.appendChild(b);
    return b;
  };
  const bSmall = mkBtn('small', 'smaller', '−');
  const bBig = mkBtn('big', 'bigger', '+');
  const bReset = mkBtn('reset', 'reset', '⟲');
  const bSound = document.createElement('button');
  bSound.type = 'button';
  bSound.className = 'lexi-kose__btn lexi-kose__btn--sound';
  bSound.appendChild(mkSpeakerSvg());
  bar.appendChild(bSound);
  const volLabel = msgText('volume') || "Lexi's voice volume";
  const volWrap = document.createElement('div');
  volWrap.className = 'lexi-kose__vol';
  const volRange = document.createElement('input');
  volRange.type = 'range';
  volRange.className = 'lexi-kose__vol-in';
  volRange.min = '0';
  volRange.max = '100';
  volRange.step = '5';
  volRange.setAttribute('aria-label', volLabel);
  volRange.title = volLabel;
  const volPct = document.createElement('span');
  volPct.className = 'lexi-kose__vol-pct';
  volPct.setAttribute('aria-hidden', 'true');
  volWrap.append(volRange, volPct);
  bar.appendChild(volWrap);
  const bHide = mkBtn('hide', 'close', '✕');
  bHide.setAttribute('aria-label', hideText);
  bHide.title = hideText;
  box.append(body, bubble, bar, hint);

  let inst = null;
  let lastSpoken = '';
  let petAlt = 0;
  let playBtn = null;
  const soundOnText = msgText('sound-on') || "Turn Lexi's voice on";
  const soundOffText = msgText('sound-off') || "Mute Lexi's voice";
  const syncVolUi = (v01, isMuted) => {
    const pct = isMuted ? 0 : Math.round(v01 * 100);
    volRange.value = String(pct);
    volRange.style.setProperty('--vol', `${pct}%`);
    volRange.setAttribute('aria-valuetext', `${pct}%`);
    volPct.textContent = `${pct}%`;
    volWrap.classList.toggle('is-muted', isMuted || pct === 0);
  };
  const voice = createVoice({
    onState: (st) => {
      bSound.classList.toggle('is-muted', st.muted);
      bSound.classList.toggle('is-speaking', st.playing);
      bSound.setAttribute('aria-pressed', String(!st.muted));
      const lbl = st.muted ? soundOnText : soundOffText;
      bSound.setAttribute('aria-label', lbl);
      bSound.title = lbl;
      syncVolUi(st.volume, st.muted);
      if (playBtn) {
        playBtn.classList.toggle('is-playing', st.playing && st.key === lastSpoken);
        playBtn.classList.toggle('is-autoplay-hint', !!st.blocked);
      }
    },
  });
  {
    const m0 = voice.isMuted();
    bSound.classList.toggle('is-muted', m0);
    bSound.setAttribute('aria-pressed', String(!m0));
    const lbl0 = m0 ? soundOnText : soundOffText;
    bSound.setAttribute('aria-label', lbl0);
    bSound.title = lbl0;
    syncVolUi(voice.getVolume(), m0);
  }
  let shown = false;
  let gone = false;
  let where = 'free'; // 'free' | 'spot' | 'fly' | 'drag'
  let spot = null; // {zone, fit} while in a spot (or flying to one)
  const dismissed = new Set(); // spots the visitor moved her out of (until they leave the view)
  let curH = freeH();
  let raf = 0;
  let lastT = 0;
  let fl = null; // flight
  let afterLand = ''; // a message to say once the flight ends
  let drag = null;
  let suppressClick = false;
  let kbNav = !!opts.focus; // show the dashed focus ring only for real keyboard navigation, never pointer/drag
  const onModKey = (e) => {
    if (e.key === 'Tab' || e.key.startsWith('Arrow') || e.key === 'Enter' || e.key === ' ') kbNav = true;
  };
  const onModPtr = () => {
    kbNav = false;
    box.classList.remove('is-focus');
  };
  const pend = { a: 0, v: 0, ox: 0.5, oy: 0.12 }; // body swing (radians), pivot as box fractions
  const motion = { x: 0, y: 0, vx: 0, vy: 0, has: false };

  // ---------------------------------------------------------------- placing the box
  const setSize = (h) => {
    box.style.width = `${(h * AR).toFixed(2)}px`;
    box.style.height = `${h.toFixed(2)}px`;
  };
  const keepFocus = (fn) => {
    const f = kbNav && box.contains(document.activeElement) ? document.activeElement : null;
    fn();
    if (f && document.activeElement !== f) f.focus({ preventScroll: true });
  };
  function placeFixed(x, y, h, s = 1) {
    if (box.parentElement !== document.body || box.classList.contains('in-spot')) {
      keepFocus(() => {
        box.classList.remove('in-spot');
        box.style.left = '';
        box.style.top = '';
        document.body.appendChild(box);
      });
    }
    if (h !== curH || !box.style.height) { curH = h; setSize(h); }
    box.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)${s !== 1 ? ` scale(${s.toFixed(4)})` : ''}`;
  }
  function placeInZone(zone, fit) {
    keepFocus(() => {
      if (box.parentElement !== zone) zone.appendChild(box);
      box.classList.add('in-spot');
    });
    box.style.transform = 'none';
    box.style.left = `${fit.x.toFixed(2)}px`;
    box.style.top = `${fit.y.toFixed(2)}px`;
    if (fit.h !== curH || !box.style.height) { curH = fit.h; setSize(fit.h); }
  }
  // where she sits when she is not in a spot (viewport px, clamped to the screen)
  function clampRect(x, y, h) {
    const w = h * AR;
    const t = topLimit();
    return { x: clamp(x, 4, Math.max(4, vw() - w - 4)), y: clamp(y, t, Math.max(t, vh() - h - 4)), h };
  }
  const INTERACTIVE_SEL = 'a[href], button, summary, input, select, textarea, [role="button"]';
  function cornerOverlapsUi(x, y, w, h) {
    const l = x + w * 0.14;
    const r = x + w * 0.88;
    const t = y + h * 0.06;
    const b = y + h * 0.96;
    for (const el of document.querySelectorAll(INTERACTIVE_SEL)) {
      if (el.closest('.lexi-kose, .kose-zone, [hidden], header.top, .subnav')) continue;
      const er = el.getBoundingClientRect();
      if (!er.width || !er.height || er.bottom <= 0 || er.top >= vh() || er.right <= 0 || er.left >= vw()) continue;
      if (er.left < r && er.right > l && er.top < b && er.bottom > t) {
        const cs = getComputedStyle(el);
        if (cs.display !== 'none' && cs.visibility !== 'hidden' && cs.pointerEvents !== 'none') return true;
      }
    }
    return false;
  }
  function freeRect() {
    const h = freeH();
    const w = h * AR;
    if (!pos) {
      const gap = bottomGap();
      const br = clampRect(vw() - w - 18, vh() - h - gap, h);
      if (!cornerOverlapsUi(br.x, br.y, w, h)) return br;
      const bl = clampRect(18, vh() - h - gap, h);
      if (!cornerOverlapsUi(bl.x, bl.y, w, h)) return bl;
      return br;
    }
    return clampRect(pos.h === 'l' ? pos.x : vw() - w - pos.x, pos.v === 't' ? pos.y : vh() - h - pos.y, h);
  }
  function syncCornerYield() {
    if (!shown || gone || where !== 'free' || pos || fl || talking() || box.classList.contains('is-tools')) {
      box.classList.remove('is-yielding');
      return;
    }
    const r = viewRect();
    box.classList.toggle('is-yielding', cornerOverlapsUi(r.x, r.y, r.h * AR, r.h));
  }
  function savePos(x, y, h) {
    const w = h * AR;
    const p = { h: x + w / 2 < vw() / 2 ? 'l' : 'r', v: y + h / 2 < vh() / 2 ? 't' : 'b' };
    p.x = Math.round(p.h === 'l' ? x : vw() - w - x);
    p.y = Math.round(p.v === 't' ? y : vh() - h - y);
    pos = p;
    store(POS_KEY, JSON.stringify(p));
  }
  const boxRect = () => box.getBoundingClientRect();
  function viewRect() { // current box place in viewport px (unscaled height)
    const r = boxRect();
    return { x: r.left, y: r.top, h: curH * (fl ? fl.s : 1) };
  }
  const spotRect = (s) => {
    const Z = s.zone.getBoundingClientRect();
    return { x: Z.left + s.fit.x, y: Z.top + s.fit.y, h: s.fit.h };
  };
  function visFrac(r) {
    const w = r.h * AR;
    const t = Math.max(r.y, topLimit());
    const b = Math.min(r.y + r.h, vh());
    const l = Math.max(r.x, 0);
    const rr = Math.min(r.x + w, vw());
    if (b <= t || rr <= l) return 0;
    return ((b - t) * (rr - l)) / (r.h * w);
  }

  // ---------------------------------------------------------------- the animation loop (flight, drag, swing)
  function startLoop() {
    if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function swing(dt, ax) {
    if (reduced) return;
    pend.v += (-60 * pend.a - 9 * pend.v + ax * 0.00032) * dt;
    pend.a = clamp(pend.a + pend.v * dt, -0.38, 0.38);
    body.style.transformOrigin = `${(pend.ox * 100).toFixed(1)}% ${(pend.oy * 100).toFixed(1)}%`;
    body.style.transform = Math.abs(pend.a) > 0.0005 ? `rotate(${pend.a.toFixed(4)}rad)` : '';
  }
  // velocity of the box on screen -> engine (hair / tail inertia) and the body swing
  function feed(x, y, dt) {
    let ax = 0;
    if (motion.has && dt > 0) {
      const vx = (x - motion.x) / dt;
      const vy = (y - motion.y) / dt;
      const svx = lerp(motion.vx, vx, 0.5);
      ax = (svx - motion.vx) / dt;
      motion.vx = svx;
      motion.vy = lerp(motion.vy, vy, 0.5);
    }
    motion.x = x;
    motion.y = y;
    motion.has = true;
    if (inst) inst.motion(motion.vx, motion.vy);
    return clamp(ax, -40000, 40000);
  }
  function tick(now) {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    let ax = 0;
    let busy = false;
    if (fl) {
      busy = true;
      fl.e += Math.min(dt, 0.025) * 1000;
      const t = clamp(fl.e / fl.dur, 0, 1);
      const e = ease(t);
      const B = fl.target.kind === 'spot' ? spotRect(fl.target) : freeRect();
      const h = lerp(fl.from.h, B.h, e);
      const x = lerp(fl.from.x, B.x, e);
      const y = lerp(fl.from.y, B.y, e) - fl.hop * Math.sin(Math.PI * t);
      fl.s = h / fl.hmax;
      placeFixed(x, y, fl.hmax, fl.s);
      ax = feed(x, y, dt);
      if (t >= 1) land();
    } else if (drag && drag.active) {
      busy = true;
      const r = clampRect(drag.x - drag.gx, drag.y - drag.gy, curH);
      placeFixed(r.x, r.y, curH);
      ax = feed(r.x, r.y, dt);
    } else if (motion.has) {
      motion.has = false;
      motion.vx = 0;
      motion.vy = 0;
      if (inst) inst.motion(0, 0);
    }
    swing(dt, ax);
    if (busy || Math.abs(pend.a) > 0.002 || Math.abs(pend.v) > 0.02) raf = requestAnimationFrame(tick);
    else { pend.a = 0; pend.v = 0; body.style.transform = ''; }
  }

  // ---------------------------------------------------------------- flights
  function flyTo(target) { // target: {kind:'spot', zone, fit} | {kind:'free'}
    if (!shown || gone) return;
    if (talking() && lastSpoken === 'tip-social' && performance.now() - socialShownAt < 2500 && !afterLand) {
      afterLand = 'tip-social-resume'; // scroll interrupted a fresh social bubble: re-open it right after landing
    }
    bubbleOff();
    toolsOff(0);
    const from = viewRect();
    if (fl) { from.h = curH * fl.s; fl = null; }
    // carried far off screen with her spot (a jump to the page end, a link to #…): start just outside the edge
    from.x = clamp(from.x, -from.h * AR, vw());
    from.y = clamp(from.y, -from.h, vh());
    const B = target.kind === 'spot' ? spotRect(target) : freeRect();
    spot = target.kind === 'spot' ? target : null;
    if (reduced) { // no flying: she is simply there
      if (spot) placeInZone(spot.zone, spot.fit);
      else placeFixed(B.x, B.y, B.h);
      where = spot ? 'spot' : 'free';
      return;
    }
    const hmax = Math.max(from.h, B.h);
    const dist = Math.hypot(B.x - from.x, B.y - from.y);
    fl = {
      e: 0, from, target, hmax, s: from.h / hmax,
      dur: clamp(520 + dist * 0.42, 560, 1050),
      hop: dist < 40 ? Math.max(0, dist * 0.3) : clamp(30 + dist * 0.14, 30, 140),
    };
    where = 'fly';
    pend.ox = 0.5;
    pend.oy = 0.12;
    placeFixed(from.x, from.y, hmax, fl.s);
    if (inst) { inst.fly(true); inst.react('startle'); }
    startLoop();
  }
  let lastLandT = 0;
  let reopenTools = false;
  function spotReact(zone) {
    if (!inst || !zone) return;
    const zid = (zone.getAttribute('data-kose-zone') || '').toLowerCase();
    if (nf) { inst.pose('panic', 4.0); return; }
    if (zid.startsWith('auto-faq') || zone.closest('.faq')) { inst.pose('think', 4.0); return; }
    if (zid === 'auto-final' || zid === 'store' || zid === 'hero') { inst.pose('point', 3.6); return; }
    if (zid.startsWith('auto-top') || zid.startsWith('auto-sec') || zid.startsWith('auto-gx')) { inst.pose('think', 3.6); }
  }
  function land() {
    const target = fl.target;
    fl = null;
    lastLandT = performance.now();
    if (target.kind === 'spot') {
      placeInZone(target.zone, target.fit);
      where = 'spot';
    } else {
      const r = freeRect();
      placeFixed(r.x, r.y, r.h);
      where = 'free';
    }
    if (inst) inst.land(0.9);
    pend.v += 0.6;
    syncButtons();
    if (reopenTools) {
      reopenTools = false;
      toolsOn();
      toolsOff(2400);
    } else if (matchMedia('(hover: hover)').matches && (hit.matches(':hover') || bar.matches(':hover'))) toolsOn();
    if (afterLand) {
      const n = afterLand;
      afterLand = '';
      setTimeout(() => {
        if (n === 'tip-social') speak('tip-social', { auto: true });
        else if (n === 'tip-social-resume') speak('tip-social', { auto: true, resumeBubble: true });
        else speak(n);
      }, 250);
    } else if (where === 'spot' && spot) {
      const landedZone = spot.zone;
      setTimeout(() => { if (!gone && where === 'spot' && spot && spot.zone === landedZone && !fl) spotReact(landedZone); }, 420);
    }
    if (where === 'spot' && (visFrac(spotRect(spot)) < 0.38 || !liveClear(spot))) {
      requestAnimationFrame(evaluate);
    } else if (where === 'free') {
      setTimeout(() => { if (!gone && where === 'free' && !fl) evaluate(); }, 460);
    }
  }
  const goFree = (instant) => {
    if (instant || reduced) {
      fl = null;
      spot = null;
      const r = freeRect();
      placeFixed(r.x, r.y, r.h);
      where = 'free';
      placeUi();
      return;
    }
    flyTo({ kind: 'free' });
  };

  // spots: fits are cached for a moment (text layout is stable; window size changes clear the cache)
  const fits = new Map();
  function getFit(zone) {
    const mh = minSpotH();
    const key = `${vw()}x${vh()}:${mh}`;
    const c = fits.get(zone);
    const now = performance.now();
    if (c && c.key === key && now - c.t < (c.fit ? 2500 : 350)) return c.fit;
    const fit = fitZone(zone, mh);
    fits.set(zone, { key, t: now, fit });
    return fit;
  }
  function liveClear(s) {
    const ssel = s.zone.getAttribute('data-kose-sticky');
    if (!ssel) return true;
    const scope = s.zone._scope || s.zone.closest('section') || document.body;
    const el = scope.querySelector(ssel);
    if (!el) return true;
    const er = el.getBoundingClientRect();
    let dy = 0;
    const tf = getComputedStyle(el).transform;
    if (tf && tf !== 'none' && el.closest('.reveal, .r')) {
      try { dy = Math.max(0, Math.ceil(new DOMMatrix(tf).m42)); } catch (err) { dy = 28; }
    }
    const sr = spotRect(s);
    return outlineFree(sr.x, sr.y, sr.h * AR, sr.h, [[er.left - 10, er.top - dy - 10, er.right + 10, er.bottom - dy + 10]]);
  }
  function bestSpot(minVis, excludeZone = null) {
    if (!spotsOn()) return null;
    const isPhone = phone();
    let best = null;
    for (const zone of zones) {
      if (zone === excludeZone) continue;
      if (isPhone && !zone.hasAttribute('data-kose-mobile')) continue;
      const Z = zone.getBoundingClientRect();
      if (!Z.width || !Z.height || Z.bottom < 0 || Z.top > vh()) {
        dismissed.delete(zone);
        continue;
      }
      const fit = getFit(zone);
      if (!fit) continue;
      const s = { zone, fit };
      if (!liveClear(s)) continue;
      const v = visFrac({ x: Z.left + fit.x, y: Z.top + fit.y, h: fit.h });
      if (dismissed.has(zone)) {
        if (v < 0.05) dismissed.delete(zone);
        continue;
      }
      // prefer fully visible spots over partially clipped ones below the fold, and explicit spots when heights tie
      const score = fit.h * (v * v * v) + (v >= 0.98 ? 90 : 0) + (zone.hasAttribute('data-kose-auto') ? 0 : 24);
      if (v >= minVis && (!best || score > best.score)) best = { zone, fit, v, score };
    }
    return best;
  }
  function evaluate() {
    if (!shown || gone || where === 'drag' || fl) return;
    if (where === 'spot') {
      box.classList.remove('is-yielding');
      if (!spotsOn() || visFrac(spotRect(spot)) < 0.38 || !liveClear(spot)) {
        const next = bestSpot(0.68, spot.zone);
        if (next) flyTo({ kind: 'spot', zone: next.zone, fit: next.fit });
        else goFree(false);
      }
      return;
    }
    if (performance.now() - lastLandT < 350) { syncCornerYield(); return; }
    const b = bestSpot(0.76);
    if (b) { box.classList.remove('is-yielding'); flyTo({ kind: 'spot', zone: b.zone, fit: b.fit }); return; }
    if (!pos) {
      const r = freeRect();
      const cur = viewRect();
      if (Math.abs(r.x - cur.x) > 40 && !talking() && !box.classList.contains('is-tools')) {
        placeFixed(r.x, r.y, r.h);
      }
    }
    syncCornerYield();
  }
  const leaveSpot = () => { // the visitor took her out of the spot: it stays free until it leaves the view
    if (spot) dismissed.add(spot.zone);
    spot = null;
  };

  // ---------------------------------------------------------------- toolbar + speech bubble placement
  function placeUi() {
    if (!shown || fl) return;
    const R = boxRect();
    const W = vw();
    const H = vh();
    const t0 = topLimit();
    if (box.classList.contains('is-tools')) {
      const bw = bar.offsetWidth;
      const bh = bar.offsetHeight;
      let x = R.left + R.width * HEAD_X - bw / 2;
      let y = R.top + R.height * 0.03 - bh - 4;
      if (y < t0) y = R.bottom + 6;
      if (y + bh > H - 4) y = Math.max(t0, R.top + 4);
      x = clamp(x, 6, W - bw - 6);
      bar.style.left = `${(x - R.left).toFixed(1)}px`;
      bar.style.top = `${(y - R.top).toFixed(1)}px`;
    }
    if (box.classList.contains('is-talking')) {
      bubble.style.maxWidth = `${Math.min(280, W - 16)}px`;
      const bw = bubble.offsetWidth;
      const bh = bubble.offsetHeight;
      const hx = R.left + R.width * HEAD_X;
      const hy = R.top + R.height * HEAD_Y;
      const lx = R.left + R.width * 0.24; // bubble edge when it opens to her left
      const rx = R.left + R.width * 0.7; // ... to her right
      const roomL = lx - 8;
      const roomR = W - rx - 8;
      const inward = hx > W / 2 ? 'l' : 'r';
      let side;
      if ((inward === 'l' ? roomL : roomR) >= bw) side = inward;
      else if ((inward === 'l' ? roomR : roomL) >= bw) side = inward === 'l' ? 'r' : 'l';
      else side = R.top - t0 > bh + 12 ? 't' : 'b';
      let x;
      let y;
      if (side === 'l' || side === 'r') {
        x = side === 'l' ? lx - bw : rx;
        y = hy - bh * 0.7;
      } else {
        x = hx - bw / 2;
        y = side === 't' ? R.top + R.height * 0.02 - bh - 10 : R.bottom + 10;
      }
      x = clamp(x, 8, Math.max(8, W - bw - 8));
      y = clamp(y, t0, Math.max(t0, H - bh - 8));
      if (box.classList.contains('is-tools')) { // keep the toolbar free (small screens: both want the space above her)
        const B = bar.getBoundingClientRect();
        if (x < B.right + 4 && x + bw > B.left - 4 && y < B.bottom + 4 && y + bh > B.top - 4) {
          const up = B.top - bh - 12;
          y = up >= t0 ? up : Math.min(B.bottom + 12, Math.max(t0, H - bh - 8));
        }
      }
      bubble.dataset.side = side;
      bubble.style.left = `${(x - R.left).toFixed(1)}px`;
      bubble.style.top = `${(y - R.top).toFixed(1)}px`;
      if (side === 'l' || side === 'r') bubble.style.setProperty('--tail', `${clamp(hy - y, 14, bh - 14).toFixed(1)}px`);
      else bubble.style.setProperty('--tail', `${clamp(hx - x, 16, bw - 16).toFixed(1)}px`);
    }
  }

  // ---------------------------------------------------------------- talking & voice reactions
  let bubTimer = 0;
  let clearTimer = 0;
  let socTimer = 0;
  let socVisFn = null;
  let socialShownAt = 0;
  let lastScrollAt = 0;
  let bubHover = false;
  const tips = (TIPS[kind] || TIPS.other).filter((n) => msgNode(n)).slice(0, MAX_TIPS);
  const clearSocTimer = () => {
    clearTimeout(socTimer);
    socTimer = 0;
    if (socVisFn) { document.removeEventListener('visibilitychange', socVisFn); socVisFn = null; }
  };
  const canAutoSocial = () => !nf && shown && !gone && !!msgNode('tip-social')
    && sess(SOC_SES_KEY) !== '1' && Date.now() >= Number(store(SOC_CLICK_KEY) || 0);
  const talking = () => box.classList.contains('is-talking');
  function bubbleOff() {
    clearTimeout(bubTimer);
    if (!talking()) return;
    const closedKey = lastSpoken;
    box.classList.remove('is-talking');
    clearTimeout(clearTimer);
    clearTimer = setTimeout(() => { if (!talking()) { bubble.replaceChildren(); playBtn = null; } }, 300);
    if ((closedKey === 'hi-home' || closedKey === 'hi') && !socTimer && !socVisFn) {
      scheduleSocial(SOC_AFTER_GREET_MS);
    }
  }
  // If browser autoplay policy blocks the initial greeting, arm a one-shot first-gesture unlocker
  // so the very first click, tap, or keypress anywhere on the page synchronously plays the greeting.
  const GREET_KEYS = new Set(['hi-home', 'hi', 'lost']);
  let pendingGreet = '';
  let pendingInFlight = false;
  let pendingExpire = 0;

  function disarmPendingGreet() {
    if (!pendingGreet && !pendingExpire) return;
    pendingGreet = '';
    pendingInFlight = false;
    clearTimeout(pendingExpire);
    pendingExpire = 0;
    window.removeEventListener('pointerdown', onFirstGesture, true);
    window.removeEventListener('click', onFirstGesture, true);
    window.removeEventListener('keydown', onFirstGesture, true);
  }

  function armPendingGreet(name) {
    if (gone || !shown || voice.isMuted() || !GREET_KEYS.has(name)) return;
    disarmPendingGreet();
    pendingGreet = name;
    pendingExpire = setTimeout(disarmPendingGreet, 60000);
    window.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('click', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onFirstGesture, { capture: true, passive: true });
  }

  function onFirstGesture(e) {
    if (!pendingGreet || pendingInFlight || gone || !shown || voice.isMuted()) {
      if (gone || voice.isMuted()) disarmPendingGreet();
      return;
    }
    if (e.type === 'keydown') {
      if (e.key === 'Escape' || e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;
    }
    const t = e.target && e.target.nodeType === 1 ? e.target : null;
    if (t) {
      if (t.closest('.lexi-kose__bar, .lexi-kose__play, .lexi-kose__hit, .lexi-kose__soc')) {
        if (t.closest('.lexi-kose__btn--sound, .lexi-kose__btn--hide, .lexi-kose__play, .lexi-kose__soc')) disarmPendingGreet();
        return;
      }
      const a = t.closest('a[href]');
      if (a) {
        const href = a.getAttribute('href') || '';
        if (DL_HREF_RE.test(href)) {
          disarmPendingGreet();
          return;
        }
        const isBlank = a.getAttribute('target') === '_blank';
        const isHash = href.startsWith('#');
        if (!isBlank && !isHash && !e.ctrlKey && !e.metaKey && !e.shiftKey && (e.button === undefined || e.button === 0)) {
          sess(HI_KEY, '');
          disarmPendingGreet();
          return;
        }
      }
    }
    const key = pendingGreet;
    pendingInFlight = true;
    const ok = speak(key, {
      fromUnlock: true,
      onUnlockFail: (retry) => {
        if (retry) pendingInFlight = false;
        else disarmPendingGreet();
      },
    });
    if (!ok) pendingInFlight = false;
  }

  function playRx(key, poseName, cdKey, cdMs, ifIdle) {
    if (!shown || gone) return;
    voice.play(key, {
      cooldownKey: cdKey || key,
      cooldownMs: cdMs || 0,
      ifIdle: !!ifIdle,
      onStart: (durMs) => {
        disarmPendingGreet();
        if (inst && poseName) inst.holdPose(poseName, durMs / 1000 + 0.45);
      },
      onEnd: () => {
        if (inst) inst.finishTalk();
      },
    });
  }
  function speak(name, sOpts = {}) {
    const n = msgNode(name);
    if (!n || !shown || gone || fl) return false;
    if (!sOpts.fromUnlock && pendingGreet && pendingGreet !== name) disarmPendingGreet();
    clearTimeout(bubTimer);
    clearTimeout(clearTimer);
    lastSpoken = name;
    const row = document.createElement('div');
    row.className = 'lexi-kose__row';
    const p = document.createElement('p');
    p.className = 'lexi-kose__txt';
    p.append(...Array.from(n.childNodes, (c) => c.cloneNode(true)));
    const lang = pageLang();
    p.lang = lang;
    if (nf && lang !== 'en') { // the 404 page is the same file for every language: send links to that language
      for (const a of p.querySelectorAll('a[href^="/"]')) {
        const h = a.getAttribute('href');
        if (!LANG_RE.test(h)) a.setAttribute('href', `/${lang}${h}`);
      }
    }
    const text = p.textContent.replace(/\s+/g, ' ').trim();
    const pb = document.createElement('button');
    pb.type = 'button';
    pb.className = 'lexi-kose__play';
    pb.setAttribute('aria-label', soundOnText);
    pb.title = soundOnText;
    pb.appendChild(mkSpeakerSvg());
    pb.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (voice.isMuted()) voice.setMuted(false);
      speak(name, { forcePlay: true });
    });
    playBtn = pb;
    row.append(p, pb);
    const isSocial = name === 'tip-social';
    if (isSocial) {
      clearSocTimer();
      sess(SOC_SES_KEY, '1');
      if (!sOpts.resumeBubble) socialShownAt = performance.now();
      if (sOpts.auto) {
        const idx = tips.indexOf('tip-social');
        if (idx !== -1) tips.push(tips.splice(idx, 1)[0]); // keep manual clicks fresh first
      }
      const socRow = mkSocialRow(() => {
        sess(SOC_SES_KEY, '1');
        store(SOC_CLICK_KEY, String(Date.now() + SOC_CLICK_COOLDOWN_MS));
        if (inst) inst.pose('celebrate', 2.4);
        playRx('rx-poke', 'celebrate', 'soc-click', 1200, false);
      });
      bubble.replaceChildren(row, socRow);
    } else {
      bubble.replaceChildren(row);
    }
    box.classList.add('is-talking');
    placeUi();

    const poseName = SAY_POSE[name] || '';
    const knownDur = voice.clipDurMs(name);
    const postTail = isSocial ? 5500 : 1450;
    const minVisible = isSocial ? 9000 : 4500;
    let ms = Math.max(minVisible, knownDur ? knownDur + postTail : 0);
    if (inst) {
      ms = Math.max(ms, inst.say(text, knownDur || 0) + postTail);
      if (poseName) inst.holdPose(poseName, (knownDur ? knownDur / 1000 : Math.min(4.5, ms / 1000 - 1.2)) + 0.5);
    }
    bubTimer = setTimeout(bubbleOff, ms);

    if ((!voice.isMuted() || sOpts.forcePlay) && !(sOpts.resumeBubble && voice.isPlaying())) {
      voice.play(name, {
        onStart: (durMs) => {
          disarmPendingGreet();
          if (inst && poseName) inst.holdPose(poseName, durMs / 1000 + 0.55);
          if (!bubHover) {
            clearTimeout(bubTimer);
            bubTimer = setTimeout(bubbleOff, Math.max(isSocial ? 8000 : 3600, durMs + postTail));
          }
        },
        onBlocked: () => {
          if (sOpts.fromUnlock) {
            if (typeof sOpts.onUnlockFail === 'function') sOpts.onUnlockFail(true);
            return;
          }
          if (GREET_KEYS.has(name)) {
            armPendingGreet(name);
            if (!bubHover) {
              clearTimeout(bubTimer);
              bubTimer = setTimeout(bubbleOff, 10500);
            }
          } else if (isSocial && !bubHover) {
            clearTimeout(bubTimer);
            bubTimer = setTimeout(bubbleOff, 10500);
          }
        },
        onEnd: (reason) => {
          if (inst) inst.finishTalk();
          if (reason === 'ended' && (name === 'hi-home' || name === 'hi')) {
            scheduleSocial(SOC_AFTER_GREET_MS);
          }
          if (reason === 'ended' && talking() && !bubHover) {
            clearTimeout(bubTimer);
            bubTimer = setTimeout(bubbleOff, postTail);
          }
        },
      }).then((res) => {
        if (sOpts.fromUnlock && res && !res.played && res.reason !== 'autoplay') {
          if (typeof sOpts.onUnlockFail === 'function') sOpts.onUnlockFail(false);
        }
      });
    }
    return true;
  }
  const holdLater = () => { bubHover = false; if (talking()) { clearTimeout(bubTimer); bubTimer = setTimeout(bubbleOff, 2500); } };
  bubble.addEventListener('pointerenter', () => { bubHover = true; clearTimeout(bubTimer); });
  bubble.addEventListener('pointerleave', holdLater);
  bubble.addEventListener('focusin', () => { bubHover = true; clearTimeout(bubTimer); });
  bubble.addEventListener('focusout', (e) => { if (!bubble.contains(e.relatedTarget)) holdLater(); });

  // ---------------------------------------------------------------- toolbar
  let toolsTimer = 0;
  const syncButtons = () => {
    const sizes = phone() ? PHONE_SIZES : SIZES;
    const h = curH || freeH();
    bSmall.disabled = h <= sizes[0] + 6;
    bBig.disabled = h >= Math.min(sizes[sizes.length - 1], maxFreeH()) - 6;
    box.classList.toggle('is-phone', phone());
  };
  function toolsOn() {
    if (!shown || gone || where === 'drag') return;
    clearTimeout(toolsTimer);
    if (!box.classList.contains('is-tools')) {
      box.classList.add('is-tools');
      placeUi();
    }
  }
  function toolsOff(ms) {
    clearTimeout(toolsTimer);
    const off = () => {
      const keep = kbNav && box.contains(document.activeElement);
      if (!keep || ms === 0) box.classList.remove('is-tools');
    };
    if (ms === 0) off();
    else toolsTimer = setTimeout(off, ms);
  }
  for (const el of [hit, bar]) {
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') toolsOn(); });
    el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') toolsOff(700); });
  }
  box.addEventListener('focusin', () => {
    if (where !== 'drag') toolsOn();
    box.classList.toggle('is-focus', kbNav && where !== 'drag' && document.activeElement === hit && hit.matches(':focus-visible'));
  });
  box.addEventListener('focusout', (e) => {
    box.classList.remove('is-focus');
    if (!box.contains(e.relatedTarget)) toolsOff(250);
  });
  function resize(delta) {
    const sizes = phone() ? PHONE_SIZES : SIZES;
    const cur = curH || freeH();
    let n = sizeIdx;
    if (delta < 0) {
      n = 0;
      for (let i = sizes.length - 1; i >= 0; i--) {
        if (sizes[i] < cur - 10) { n = i; break; }
      }
    } else {
      n = sizes.length - 1;
      for (let i = 0; i < sizes.length; i++) {
        if (sizes[i] > cur + 10) { n = i; break; }
      }
    }
    const targetH = Math.min(sizes[n], maxFreeH());
    if (Math.abs(targetH - cur) < 4) return;
    const before = viewRect();
    sizeIdx = n;
    customH = null;
    store(SIZE_KEY, String(n));
    reopenTools = true;
    if (where === 'spot') {
      leaveSpot();
      const c = clampRect(before.x + ((before.h - targetH) * AR) / 2, before.y + (before.h - targetH), targetH);
      savePos(c.x, c.y, targetH);
      syncButtons();
      flyTo({ kind: 'free' });
      return;
    }
    if (!pos) { syncButtons(); goFree(false); return; }
    // keep the corner she is anchored to: she grows away from it
    savePos(before.x, before.y, before.h);
    syncButtons();
    goFree(false);
  }
  bSmall.addEventListener('click', () => resize(-1));
  bBig.addEventListener('click', () => resize(1));
  bReset.addEventListener('click', () => {
    pos = null;
    customH = null;
    sizeIdx = DEF_SIZE;
    dismissed.clear();
    store(POS_KEY, null);
    store(SIZE_KEY, null);
    if (where === 'spot') spot = null;
    const b = bestSpot(0.5);
    if (b) flyTo({ kind: 'spot', zone: b.zone, fit: b.fit });
    else goFree(false);
    syncButtons();
  });
  bSound.addEventListener('click', () => {
    const unmuted = voice.toggleMute();
    if (!unmuted) {
      if (inst) inst.finishTalk();
      return;
    }
    if (talking() && lastSpoken) speak(lastSpoken, { forcePlay: true });
    else playRx('rx-poke', 'laugh', 'poke', 800, false);
  });
  volRange.addEventListener('pointerdown', (e) => { e.stopPropagation(); clearTimeout(toolsTimer); });
  volRange.addEventListener('input', () => {
    clearTimeout(toolsTimer);
    const v = Number(volRange.value) / 100;
    voice.setVolume(v);
    if (v <= 0 && inst) inst.finishTalk();
  });
  volRange.addEventListener('change', () => {
    const v = Number(volRange.value) / 100;
    if (v > 0 && !voice.isPlaying()) playRx('rx-poke', 'laugh', 'vol-preview', 600, false);
    if (!matchMedia('(hover: hover)').matches) toolsOff(4000);
  });
  bHide.addEventListener('click', () => hideByUser());

  // ---------------------------------------------------------------- drag & drop
  hit.addEventListener('pointerdown', (e) => {
    kbNav = false;
    box.classList.remove('is-focus');
    if (!shown || gone || fl || e.button !== 0 || drag) return;
    drag = { id: e.pointerId, type: e.pointerType, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, active: false, timer: 0 };
    if (e.pointerType === 'touch') drag.timer = setTimeout(beginDrag, 350); // hold still = pick her up
  });
  function beginDrag() {
    if (!drag || drag.active || gone) return;
    const r = viewRect();
    drag.active = true;
    drag.gx = clamp(drag.sx - r.x, 0, r.h * AR);
    drag.gy = clamp(drag.sy - r.y, 0, r.h);
    kbNav = false;
    box.classList.remove('is-focus');
    if (document.activeElement === hit) hit.blur();
    if (where === 'spot') leaveSpot();
    where = 'drag';
    try { hit.setPointerCapture(drag.id); } catch (err) { /* pointer already gone */ }
    placeFixed(r.x, r.y, curH);
    pend.ox = drag.gx / (r.h * AR);
    pend.oy = Math.min(drag.gy / r.h, 0.35);
    suppressClick = true;
    box.classList.add('is-drag');
    bubbleOff();
    toolsOff(0);
    if (inst) inst.hold(true);
    playRx('rx-drag', '', 'drag', 2200, false);
    if (drag.type === 'touch' && navigator.vibrate) { try { navigator.vibrate(12); } catch (err) { /* no vibration */ } }
    startLoop();
  }
  function endDrag(cancel) {
    if (!drag) return;
    clearTimeout(drag.timer);
    const was = drag.active;
    const wasType = drag.type;
    const movedDist = Math.hypot(drag.x - drag.sx, drag.y - drag.sy);
    try { if (hit.hasPointerCapture(drag.id)) hit.releasePointerCapture(drag.id); } catch (err) { /* gone */ }
    drag = null;
    if (!was) return;
    box.classList.remove('is-drag', 'is-focus');
    if (document.activeElement === hit) hit.blur();
    const r = viewRect();
    // Preserve her current size on drop (e.g., dragged out of a big 522-600 px Hero spot) so she never unexpectedly shrinks
    const h = Math.round(Math.min(curH, maxFreeH()));
    customH = h;
    const c = clampRect(r.x, r.y, h);
    placeFixed(c.x, c.y, h);
    savePos(c.x, c.y, h);
    where = 'free';
    syncButtons();
    if (inst) { inst.hold(false); inst.land(cancel ? 0.4 : 0.8); }
    if (!cancel && movedDist > 24) playRx('rx-land', 'laugh', 'land', 1800, false);
    pend.v += 0.5;
    if (!cancel && wasType === 'mouse' && hit.matches(':hover')) toolsOn();
    startLoop();
    setTimeout(() => { suppressClick = false; }, 400);
  }
  const onDragMove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (drag.active) return;
    const d = Math.hypot(drag.x - drag.sx, drag.y - drag.sy);
    if (drag.type === 'touch') { if (d > 10) endDrag(true); } // a swipe: the page scrolls, she stays
    else if (d > 6) beginDrag();
  };
  const onDragUp = (e) => { if (drag && e.pointerId === drag.id) endDrag(false); };
  const onDragCancel = (e) => { if (drag && e.pointerId === drag.id) endDrag(true); };
  window.addEventListener('pointermove', onDragMove, { passive: true });
  window.addEventListener('pointerup', onDragUp);
  window.addEventListener('pointercancel', onDragCancel);
  // carried on a touch screen: the finger moves her, not the page
  hit.addEventListener('touchmove', (e) => { if (drag && drag.active && e.cancelable) e.preventDefault(); }, { passive: false });
  hit.addEventListener('contextmenu', (e) => { if (drag || where === 'drag' || suppressClick) e.preventDefault(); });
  // the click that ends a drag is not a click on her
  box.addEventListener('click', (e) => {
    if (suppressClick && hit.contains(e.target)) { e.stopPropagation(); e.preventDefault(); suppressClick = false; }
  }, true);

  // keyboard: arrows move her (Shift = bigger steps), Escape closes the bubble
  hit.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 80 : 20;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (e.key === 'Escape') { bubbleOff(); return; }
    if (!d || fl) return;
    e.preventDefault();
    const r = viewRect();
    if (where === 'spot') leaveSpot();
    const h = Math.round(Math.min(curH, maxFreeH()));
    customH = h;
    const c = clampRect(r.x + d[0], r.y + d[1], h);
    placeFixed(c.x, c.y, c.h);
    savePos(c.x, c.y, c.h);
    where = 'free';
    syncButtons();
    placeUi();
  });

  // a click / tap on her: the engine laughs or winks; the first clicks also bring a short tip
  let lastTip = 0;
  hit.addEventListener('click', (e) => {
    if (e.pointerType === 'touch' || (e.pointerType === undefined && drag === null && matchMedia('(hover: none)').matches)) {
      toolsOn();
      toolsOff(4000);
    }
    const now = Date.now();
    if (now - lastTip < 1500) return;
    lastTip = now;
    if (nf) { speak('lost'); return; }
    if (tips.length) { speak(tips.shift()); return; }
    const inGuideOrFaq = where === 'spot' && spot && /^(auto-faq|auto-top|auto-sec|auto-gx)/.test((spot.zone.getAttribute('data-kose-zone') || '').toLowerCase());
    if (inGuideOrFaq && Math.random() < 0.45) playRx('rx-think', 'think', 'poke', 1400, false);
    else playRx('rx-poke', '', 'poke', 1400, false);
  });

  // the download page (and any page): a click on a real file download (/get/… or an .exe mirror link)
  const onDl = (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.button) return;
    if (!DL_HREF_RE.test(a.getAttribute('href') || '')) return;
    if (!shown || gone) return;
    setTimeout(() => {
      if (where === 'drag') return;
      if (fl) { afterLand = 'dl'; return; } // the click scrolled the page and she is on her way: after landing
      speak('dl');
    }, 120);
  };
  document.addEventListener('click', onDl);

  // ---------------------------------------------------------------- show / hide
  let greetTimer = 0;
  let heroPresentTimer = 0;
  function scheduleSocial(delayMs) {
    clearSocTimer();
    if (!canAutoSocial()) return;
    socTimer = setTimeout(() => {
      socTimer = 0;
      if (!canAutoSocial()) return;
      if (document.hidden) {
        socVisFn = () => {
          if (!document.hidden) {
            clearSocTimer();
            scheduleSocial(1500);
          }
        };
        document.addEventListener('visibilitychange', socVisFn);
        return;
      }
      if (fl) {
        afterLand = 'tip-social';
        return;
      }
      if (talking() || where === 'drag') {
        scheduleSocial(2500);
        return;
      }
      const sinceScroll = performance.now() - lastScrollAt;
      if (sinceScroll < 650) {
        scheduleSocial(Math.max(250, 720 - sinceScroll));
        return;
      }
      speak('tip-social', { auto: true });
    }, delayMs);
  }
  function greet() {
    clearTimeout(greetTimer);
    clearTimeout(heroPresentTimer);
    clearSocTimer();
    if (nf) {
      greetTimer = setTimeout(() => {
        if (inst) inst.pose('panic', 4.5);
        speak('lost');
      }, 900);
      return;
    }
    if (home && where === 'spot') {
      heroPresentTimer = setTimeout(() => {
        if (!gone && where === 'spot' && !fl && inst) inst.pose('point', 3.8);
      }, 6500);
    }
    if (sess(HI_KEY) === '1') {
      scheduleSocial(SOC_AFTER_GREET_MS);
      return;
    }
    // on the home page first view, wait for the intro loader to fade before showing the greeting bubble
    const loading = document.documentElement.classList.contains('js') && !document.documentElement.classList.contains('is-ready');
    const delay = loading ? 1350 : 950;
    greetTimer = setTimeout(() => {
      if (shown && !fl && speak(home ? 'hi-home' : 'hi')) sess(HI_KEY, '1');
      else scheduleSocial(SOC_AFTER_GREET_MS);
    }, delay);
  }
  let hideTimer = 0;
  function show() {
    if (shown || gone) return;
    shown = true;
    clearTimeout(hideTimer);
    layoutAutoZones();
    syncButtons();
    box.hidden = false;
    // first appearance: straight into a stage spot that is already in view, else her own place
    const b = bestSpot(0.75);
    if (b) { spot = { kind: 'spot', zone: b.zone, fit: b.fit }; placeInZone(b.zone, b.fit); where = 'spot'; }
    else { const r = freeRect(); placeFixed(r.x, r.y, r.h); where = 'free'; }
    void box.offsetWidth;
    box.classList.add('is-in');
    if (!inst) {
      inst = window.LexiMaskot.mount(fig, {
        base: BASE3,
        alt: '',
        bubble: false,
        autoWave: !nf,
        onEvent: (type) => {
          if (!shown || gone || where === 'drag') return;
          if (type === 'pet') {
            const k = (petAlt++ % 2 === 0) ? 'rx-pet' : 'rx-pet2';
            playRx(k, 'pet', 'pet', 3600, false);
          } else if (type === 'surprise') {
            playRx('rx-surp', 'surprise', 'surp', 6500, true);
          } else if (type === 'wake') {
            playRx('rx-wake', 'surprise', 'wake', 4000, true);
          }
        },
      });
      inst.syncVoice(voice.getSync);
    }
    greet();
    if (opts.focus) hit.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- page events
  let queued = false;
  function onFrame() {
    queued = false;
    if (gone) return;
    evaluate();
    if (where === 'spot') placeUi();
  }
  const onScroll = () => { lastScrollAt = performance.now(); if (!queued) { queued = true; requestAnimationFrame(onFrame); } };
  let rzQueued = false;
  const onResize = () => {
    if (rzQueued) return;
    rzQueued = true;
    requestAnimationFrame(() => {
      rzQueued = false;
      if (gone || !shown) return;
      layoutAutoZones();
      fits.clear();
      syncButtons();
      if (where === 'spot' && spot) {
        const allow = spotsOn() && (!phone() || spot.zone.hasAttribute('data-kose-mobile'));
        const fit = allow ? fitZone(spot.zone, minSpotH()) : null;
        if (fit && liveClear({ zone: spot.zone, fit })) { spot.fit = fit; placeInZone(spot.zone, fit); } else goFree(true);
      } else if (where === 'free') {
        const r = freeRect();
        placeFixed(r.x, r.y, r.h);
      }
      placeUi();
      evaluate();
    });
  };
  const mo = new MutationObserver(() => { if (shown && where === 'free') onResize(); });
  const onKey = (e) => { if (e.key === 'Escape' && talking() && box.contains(document.activeElement)) bubbleOff(); };

  function hideByUser() {
    if (gone) return;
    gone = true;
    disarmPendingGreet();
    store(OFF_KEY, '1');
    shown = false;
    clearTimeout(greetTimer);
    clearTimeout(heroPresentTimer);
    clearSocTimer();
    clearTimeout(hideTimer);
    clearTimeout(bubTimer);
    fl = null;
    drag = null;
    box.classList.remove('is-in', 'is-talking', 'is-tools', 'is-focus');
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('keydown', onModKey, true);
    window.removeEventListener('pointerdown', onModPtr, true);
    window.removeEventListener('pointermove', onDragMove);
    window.removeEventListener('pointerup', onDragUp);
    window.removeEventListener('pointercancel', onDragCancel);
    document.removeEventListener('click', onDl);
    document.removeEventListener('keydown', onKey);
    mo.disconnect();
    voice.destroy();
    if (inst) { inst.destroy(); inst = null; } // frees the WebGL context
    setTimeout(() => {
      box.remove();
      for (const a of autoZones) a.z.remove();
      import('./yukle.js').then((m) => m.showTab({ focus: kbNav }));
    }, reduced ? 0 : 300);
  }

  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = '/maskot/kose.css';
  css.addEventListener('load', () => {
    if (gone) return;
    document.body.appendChild(box);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onModKey, true);
    window.addEventListener('pointerdown', onModPtr, true);
    document.addEventListener('keydown', onKey);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    show();
    onFrame();
  }, { once: true });
  document.head.appendChild(css);
}
