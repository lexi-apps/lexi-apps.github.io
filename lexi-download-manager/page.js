// Lexi Download Manager (/lexi-download-manager/page.js)
// Shared header/dropdowns, accent sync, interactive download preview, flow highlight, screens showcase, lightbox,
// and the shared lazy 3D glyph crystal background (/scene.js) with the 3D View inspect toggle.
import { setupDropdowns, setupMenu } from '/dropdowns.js';

const root = document.documentElement;
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const menuCtrl = setupMenu();
setupDropdowns();
root.classList.add('is-ready');

/* ---------- localized hidden messages ---------- */
function msgText(name) {
  const host = document.querySelector('[data-msg="' + name + '"]');
  if (!host) return '';
  const lang = (root.getAttribute('lang') || 'en').toLowerCase();
  const spans = Array.from(host.children).filter((c) => c.hasAttribute('data-lang'));
  if (!spans.length) return host.textContent.trim();
  const match = spans.find((s) => s.getAttribute('data-lang') === (lang.startsWith('tr') ? 'tr' : 'en'));
  return (match || spans[0]).textContent.trim();
}

/* ---------- accent selector ---------- */
function setupAccent() {
  const A = window.__lexiAccents || { ember: ['#ff5a36', '#0a0605'] };
  const apply = (key, save) => {
    const pair = A[key] || A.ember;
    root.style.setProperty('--accent', pair[0]);
    root.style.setProperty('--on-accent', pair[1]);
    root.setAttribute('data-accent', key);
    const out = $('#accent-name');
    if (out) out.textContent = key.charAt(0).toUpperCase() + key.slice(1);
    $$('[data-accent-choice]').forEach((btn) => {
      btn.classList.toggle('is-on', btn.getAttribute('data-accent-choice') === key);
    });
    if (save) {
      try { localStorage.setItem('lexi-accent', key); } catch (e) {}
    }
  };
  const current = root.getAttribute('data-accent') || 'ember';
  $$('[data-accent-choice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      apply(btn.getAttribute('data-accent-choice'), true);
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    });
  });
  apply(current, false);
}

/* ---------- interactive download manager preview ---------- */
function setupDownloadDemo() {
  const win = $('#dm-demo-win');
  if (!win) return;

  const badge = $('#dm-demo-state');
  const badgeText = $('#dm-demo-state-text');
  const toggleBtn = $('#dm-demo-toggle');
  const dropBtn = $('#dm-demo-drop');
  const limitBtn = $('#dm-demo-limit');

  const fill1 = $('#dm-fill-1');
  const pct1 = $('#dm-pct-1');
  const speed1 = $('#dm-speed-1');
  const eta1 = $('#dm-eta-1');
  const segsWrap = $('#dm-segs-1');
  const segNodes = segsWrap ? Array.from(segsWrap.querySelectorAll('i')) : [];

  const fill2 = $('#dm-fill-2');
  const pct2 = $('#dm-pct-2');
  const speed2 = $('#dm-speed-2');

  const totalSpeedEl = $('#dm-total-speed');
  const sparkLine = $('#dm-spark-line');
  const sparkArea = $('#dm-spark-area');

  let running = !reduced;
  let dropped = false;
  let limited = false;
  let dropTimer = null;

  let p1 = 58.4;
  let p2 = 34.0;
  const segs = segNodes.map((_, i) => Math.min(1, 0.35 + ((i * 19) % 55) / 100));
  const history = Array.from({ length: 28 }, (_, i) => 22 + Math.sin(i * 0.45) * 6 + (i > 12 ? 12 : 0));

  function updateSpark() {
    if (!sparkLine || !sparkArea) return;
    const w = 320;
    const h = 44;
    const maxV = 60;
    const pts = history.map((v, i) => {
      const x = (i / (history.length - 1)) * w;
      const y = h - Math.max(2, Math.min(h - 3, (v / maxV) * (h - 6) + 2));
      return [x.toFixed(1), y.toFixed(1)];
    });
    const d = 'M' + pts.map((p) => p[0] + ',' + p[1]).join(' L');
    sparkLine.setAttribute('d', d);
    sparkArea.setAttribute('d', d + ' L' + w + ',' + h + ' L0,' + h + ' Z');
  }

  function render(s1, s2) {
    const doneAll = p1 >= 100 && p2 >= 100;
    let state = 'active';
    if (doneAll) state = 'done';
    else if (dropped) state = 'dropped';
    else if (!running) state = 'paused';

    if (badge) badge.setAttribute('data-state', state);
    if (badgeText) {
      if (state === 'done') badgeText.textContent = msgText('demo-done');
      else if (state === 'dropped') badgeText.textContent = msgText('demo-reconnecting');
      else if (state === 'paused') badgeText.textContent = msgText('demo-paused');
      else badgeText.textContent = msgText('demo-downloading');
    }

    if (toggleBtn) {
      if (doneAll) toggleBtn.textContent = msgText('demo-restart');
      else toggleBtn.textContent = running ? msgText('demo-pause') : msgText('demo-resume');
    }

    if (limitBtn) {
      limitBtn.setAttribute('aria-pressed', String(limited));
      limitBtn.textContent = limited ? msgText('demo-limit-on') : msgText('demo-limit-off');
    }

    if (fill1) {
      fill1.style.width = Math.min(100, p1).toFixed(1) + '%';
      fill1.classList.toggle('dm-bar__fill--done', p1 >= 100);
      fill1.classList.toggle('dm-bar__fill--warn', dropped && p1 < 100);
    }
    if (segsWrap) segsWrap.setAttribute('data-warn', String(dropped && p1 < 100));
    segNodes.forEach((node, i) => {
      node.style.setProperty('--p', Math.min(1, p1 >= 100 ? 1 : segs[i]).toFixed(2));
    });

    if (pct1) {
      pct1.textContent = Math.min(100, p1).toFixed(0) + '%';
      pct1.className = 'dm-task__meta ' + (p1 >= 100 ? 'dm-task__meta--done' : dropped ? 'dm-task__meta--warn' : 'dm-task__meta--live');
    }
    if (speed1) {
      if (p1 >= 100) speed1.textContent = msgText('demo-done');
      else if (dropped) speed1.textContent = msgText('demo-reconnecting');
      else if (!running) speed1.textContent = msgText('demo-paused');
      else speed1.textContent = s1.toFixed(1) + ' MB/s';
    }
    if (eta1) {
      if (p1 >= 100) eta1.textContent = '5.7 / 5.7 GB';
      else {
        const dl = (5.7 * (p1 / 100)).toFixed(2);
        const remSec = s1 > 0.1 ? Math.max(1, Math.round(((5.7 * (100 - p1) / 100) * 1024) / s1)) : 0;
        const etaStr = remSec > 0 ? Math.floor(remSec / 60) + 'm ' + String(remSec % 60).padStart(2, '0') + 's' : '--';
        eta1.textContent = dl + ' / 5.7 GB · ' + etaStr;
      }
    }

    if (fill2) {
      fill2.style.width = Math.min(100, p2).toFixed(1) + '%';
      fill2.classList.toggle('dm-bar__fill--done', p2 >= 100);
      fill2.classList.toggle('dm-bar__fill--warn', dropped && p2 < 100);
    }
    if (pct2) {
      pct2.textContent = Math.min(100, p2).toFixed(0) + '%';
      pct2.className = 'dm-task__meta ' + (p2 >= 100 ? 'dm-task__meta--done' : dropped ? 'dm-task__meta--warn' : 'dm-task__meta--live');
    }
    if (speed2) {
      if (p2 >= 100) speed2.textContent = msgText('demo-done');
      else if (dropped) speed2.textContent = msgText('demo-reconnecting');
      else if (!running) speed2.textContent = msgText('demo-paused');
      else speed2.textContent = s2.toFixed(1) + ' MB/s';
    }

    const total = (running && !dropped && !doneAll) ? (s1 + s2) : 0;
    if (totalSpeedEl) totalSpeedEl.textContent = total.toFixed(1) + ' MB/s';
    history.push(total);
    if (history.length > 28) history.shift();
    updateSpark();
  }

  function resetDemo() {
    p1 = 22.0;
    p2 = 12.0;
    for (let i = 0; i < segs.length; i++) segs[i] = 0.14 + ((i * 11) % 24) / 100;
    dropped = false;
    running = true;
  }

  let tickPhase = 0;
  function tick() {
    tickPhase += 1;
    let s1 = 0;
    let s2 = 0;
    if (running && !dropped) {
      const cap = limited ? 2.0 : 48.0;
      if (p1 < 100) {
        s1 = limited ? 1.3 : 30.5 + Math.sin(tickPhase * 0.5) * 4.2;
        p1 = Math.min(100, p1 + (limited ? 0.22 : 1.15));
        for (let i = 0; i < segs.length; i++) {
          segs[i] = Math.min(1, segs[i] + (limited ? 0.006 : 0.018 + ((i + tickPhase) % 4) * 0.005));
        }
      }
      if (p2 < 100) {
        s2 = limited ? 0.7 : 13.8 + Math.cos(tickPhase * 0.4) * 2.1;
        p2 = Math.min(100, p2 + (limited ? 0.14 : 0.72));
      }
      if (s1 + s2 > cap && limited) {
        s1 = 1.3;
        s2 = p2 < 100 ? 0.7 : 0;
      }
    }
    render(s1, s2);
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      if (p1 >= 100 && p2 >= 100) {
        resetDemo();
      } else {
        running = !running;
        if (running) dropped = false;
      }
      tick();
    });
  }

  if (dropBtn) {
    dropBtn.addEventListener('click', () => {
      if (p1 >= 100 && p2 >= 100) resetDemo();
      running = true;
      dropped = true;
      if (dropTimer) clearTimeout(dropTimer);
      render(0, 0);
      dropTimer = setTimeout(() => {
        dropped = false;
        tick();
      }, 1400);
    });
  }

  if (limitBtn) {
    limitBtn.addEventListener('click', () => {
      limited = !limited;
      if (!running && !(p1 >= 100 && p2 >= 100)) running = true;
      tick();
    });
  }

  // Re-render labels when source preview toggles EN/TR
  $$('[data-set-lang]').forEach((btn) => {
    btn.addEventListener('click', () => setTimeout(() => render(running && !dropped ? (limited ? 1.3 : 32.4) : 0, running && !dropped ? (limited ? 0.7 : 14.1) : 0), 20));
  });

  render(running ? 32.4 : 0, running ? 14.1 : 0);
  setInterval(() => {
    if (!document.hidden && running) tick();
  }, 420);
}

/* ---------- 5-step flow diagram highlight ---------- */
function setupFlowHighlight() {
  const steps = $$('.dm-flow__step');
  if (!steps.length) return;
  let active = 0;
  let manual = false;

  const setActive = (idx) => {
    active = idx;
    steps.forEach((el, i) => el.classList.toggle('is-active', i === idx));
  };

  steps.forEach((el, i) => {
    el.addEventListener('click', () => {
      manual = true;
      setActive(i);
    });
  });

  setActive(0);
  if (!reduced) {
    setInterval(() => {
      if (!manual && !document.hidden) setActive((active + 1) % steps.length);
    }, 2400);
  }
}

/* ---------- collapsible promo video ---------- */
function setupVideoBox() {
  const box = $('#dm-video-details');
  const video = box ? box.querySelector('video') : null;
  if (!box || !video) return;

  box.addEventListener('toggle', () => {
    if (!box.open) {
      video.pause();
    } else if (!reduced) {
      const p = video.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  });

  const openIfHash = () => {
    if (location.hash === '#dm-video') box.open = true;
  };
  window.addEventListener('hashchange', openIfHash);
  openIfHash();
}

/* ---------- lightweight screenshot lightbox ---------- */
function setupLightbox() {
  const links = $$('a[data-lightbox]');
  if (!links.length) return;

  const overlay = document.createElement('div');
  overlay.className = 'dm-lightbox';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.hidden = true;

  const img = document.createElement('img');
  img.className = 'dm-lightbox__img';
  img.alt = '';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'dm-lightbox__close';
  closeBtn.textContent = msgText('close') || 'Close';

  overlay.append(img, closeBtn);
  document.body.appendChild(overlay);

  let opener = null;
  const close = () => {
    overlay.hidden = true;
    img.src = '';
    if (opener && opener.focus) opener.focus();
  };

  links.forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      opener = a;
      const thumb = a.querySelector('img');
      img.src = a.getAttribute('href') || '';
      img.alt = thumb ? (thumb.getAttribute('alt') || '') : '';
      closeBtn.textContent = msgText('close') || 'Close';
      overlay.hidden = false;
      closeBtn.focus();
    });
  });

  closeBtn.addEventListener('click', close);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !overlay.hidden) close();
  });
}

/* ---------- real screens showcase: step tabs + one framed stage ---------- */
// All six screenshots stay in the HTML (stacked list without JS). With JS: one stage, tabs swap the
// image, and the active tab's bar auto-advances (paused on hover/focus/off-screen, stopped for good
// after the first user interaction, never with reduced motion).
function setupShowcase() {
  const box = document.getElementById('dm-show');
  if (!box) return;
  const tablist = box.querySelector('[role="tablist"]');
  const tabs = Array.from(box.querySelectorAll('[role="tab"]'));
  const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls') || ''));
  if (!tablist || !tabs.length || panels.some((p) => !p)) return;

  const countEl = box.querySelector('.dm-show__count b');
  const capEl = box.querySelector('.dm-show__cap');
  const screen = box.querySelector('.dm-show__screen');
  const narrowQuery = window.matchMedia('(max-width: 860px)');
  const n = tabs.length;
  let cur = 0;
  let auto = !reduced;
  const pause = { hover: false, focus: false, offscreen: true, hidden: document.hidden };

  const eager = (i) => {
    const img = panels[i] && panels[i].querySelector('img');
    if (img && img.loading === 'lazy') img.loading = 'eager';
  };

  const syncPaused = () => {
    box.classList.toggle('is-paused', pause.hover || pause.focus || pause.offscreen || pause.hidden);
  };

  const stopAuto = () => {
    if (!auto) return;
    auto = false;
    box.classList.remove('is-auto', 'is-paused');
  };

  const restartBar = () => {
    const fill = tabs[cur].querySelector('.dm-show__bar i');
    if (!fill) return;
    fill.style.animation = 'none';
    void fill.offsetWidth; // reflow so the CSS animation starts again from 0
    fill.style.animation = '';
  };

  const centerChip = (tab) => {
    if (!narrowQuery.matches || tablist.scrollWidth <= tablist.clientWidth) return;
    const left = tab.offsetLeft - (tablist.clientWidth - tab.offsetWidth) / 2;
    tablist.scrollTo({ left: Math.max(0, left), behavior: reduced ? 'auto' : 'smooth' });
  };

  function show(next, opts) {
    const i = ((next % n) + n) % n;
    cur = i;
    tabs.forEach((t, k) => {
      const on = k === i;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach((p, k) => {
      const on = k === i;
      p.classList.toggle('is-on', on);
      p.style.setProperty('--dm-off', k < i ? '-1' : '1');
      p.inert = !on;
      if (on) p.removeAttribute('aria-hidden');
      else p.setAttribute('aria-hidden', 'true');
    });
    eager(i);
    eager((i + 1) % n);
    if (countEl) countEl.textContent = String(i + 1).padStart(2, '0');
    if (capEl) {
      const desc = tabs[i].querySelector('.dm-show__desc-in');
      capEl.replaceChildren(...(desc ? Array.from(desc.childNodes).map((c) => c.cloneNode(true)) : []));
    }
    if (opts && opts.focus) tabs[i].focus({ preventScroll: true });
    centerChip(tabs[i]);
    if (auto) restartBar();
  }

  const syncOrientation = () => {
    tablist.setAttribute('aria-orientation', narrowQuery.matches ? 'horizontal' : 'vertical');
  };

  box.classList.add('is-live');
  if (auto) box.classList.add('is-auto');
  syncOrientation();
  syncPaused();
  show(0);

  tabs.forEach((t, k) => {
    t.addEventListener('click', () => {
      stopAuto();
      show(k);
    });
  });

  tablist.addEventListener('keydown', (e) => {
    let next = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = cur + 1;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = cur - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = n - 1;
    if (next === null) return;
    e.preventDefault();
    stopAuto();
    show(next, { focus: true });
  });

  // auto-advance: the active tab's bar animation ends -> next step
  box.addEventListener('animationend', (e) => {
    if (!auto || e.animationName !== 'dm-show-fill') return;
    if (!tabs[cur].contains(e.target)) return;
    show(cur + 1);
  });

  // opening the full-size image counts as interaction
  panels.forEach((p) => {
    const link = p.querySelector('a');
    if (link) link.addEventListener('click', stopAuto);
  });

  // swipe the stage on touch screens
  if (screen) {
    let sx = 0;
    let sy = 0;
    let tracking = false;
    screen.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) { tracking = false; return; }
      tracking = true;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
    }, { passive: true });
    screen.addEventListener('touchend', (e) => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - sx;
      const dy = t.clientY - sy;
      if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      stopAuto();
      show(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  box.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') { pause.hover = true; syncPaused(); }
  });
  box.addEventListener('pointerleave', () => { pause.hover = false; syncPaused(); });
  box.addEventListener('focusin', () => { pause.focus = true; syncPaused(); });
  box.addEventListener('focusout', (e) => {
    if (!box.contains(e.relatedTarget)) { pause.focus = false; syncPaused(); }
  });
  document.addEventListener('visibilitychange', () => { pause.hidden = document.hidden; syncPaused(); });

  if ('IntersectionObserver' in window) {
    let primed = false;
    new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        pause.offscreen = !(entry.isIntersecting && entry.intersectionRatio >= 0.35);
        if (entry.isIntersecting && !primed) {
          primed = true;
          panels.forEach((_, k) => eager(k));
        }
      });
      syncPaused();
    }, { threshold: [0, 0.35, 0.6] }).observe(box);
  } else {
    pause.offscreen = false;
    syncPaused();
  }

  const onNarrowChange = () => { syncOrientation(); centerChip(tabs[cur]); };
  if (narrowQuery.addEventListener) narrowQuery.addEventListener('change', onNarrowChange);
}

/* ---------- 3D glyph crystal (shared /scene.js, lazy-loaded after load idle) ---------- */
// Same background as the LexiDictate and Lexi Game Translator pages. The crystal uses the
// Download Manager app accent (#60cdff, nexload globals.css --accent). In the wide hero it sits
// behind the opaque download-list preview, so the headline and the list stay readable.
const CRYSTAL_ACCENT = '#60cdff';
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const glCanvas = document.getElementById('gl');
const inspectBtn = document.getElementById('btn-3d-inspect');
const crystal = { scene: null, inspect: false, scrollQueued: false, lastMood: null, lastWheelPulseAt: 0 };

const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);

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
  if (crystal.scene && typeof crystal.scene.pulse === 'function') crystal.scene.pulse(boost);
}

// Boxes are in CSS pixels of the first screen (scroll position 0), as on the Dictate page.
function measureCrystalBoxes() {
  if (!crystal.scene || typeof crystal.scene.setBoxes !== 'function') return;
  const w = window.innerWidth || 1;
  const h = window.innerHeight || 1;
  const sy = window.scrollY || window.pageYOffset || 0;
  const copy = document.querySelector('.dm-hero__copy');
  const r = copy ? copy.getBoundingClientRect() : null;
  const twoCol = w > 1024; // page.css stacks the hero grid at max-width: 1024px
  let heroBox;
  if (twoCol && r && r.width > 0) {
    // left side, behind the headline column, so the download-list preview on the right stays clear
    const cx = Math.max(r.left + r.width * 0.42, 220);
    const cy = clamp(r.top + sy + r.height * 0.5, h * 0.3, h * 0.66);
    heroBox = {
      cx,
      cy,
      hw: Math.max(150, Math.min(r.width * 0.55, cx)),
      hh: Math.min(h * 0.46, cy - 40, h - cy),
      fit: 2.0,
      dim: 0.5
    };
  } else {
    // stacked hero: low and dim, under the copy, so the headline and Download button keep full contrast
    const narrow = w < 720;
    const cy = narrow ? h * 0.74 : h * 0.7;
    heroBox = {
      cx: w * 0.5,
      cy,
      hw: w * 0.48,
      hh: Math.min(h * 0.3, h - cy + 60),
      fit: narrow ? 2.2 : 2.6,
      dim: narrow ? 0.4 : 0.44
    };
  }
  const stacked = w < 720 || w / h <= 1;
  const endBox = stacked
    ? { cx: w * 0.5, cy: h * 0.25, hw: w * 0.5, hh: h * 0.26, fit: 2.0, dim: 0.6 }
    : { cx: w * 0.75, cy: h * 0.46, hw: w * 0.25, hh: h * 0.5 - 40, fit: 2.9, dim: 0.85 };
  crystal.scene.setBoxes(heroBox, endBox);
  crystal.lastMood = null;
}

// Section moods: a little dimmer than Dictate because these sections are text- and card-heavy.
function getCrystalSectionMoods() {
  return [
    [document.getElementById('how-it-works'), { dim: 0.24, x: 0, dolly: 0.6, roll: 0 }],
    [document.getElementById('screens'), { dim: 0.2, x: -0.55, dolly: 2.0, roll: 0.03 }],
    [document.getElementById('apps'), { dim: 0.2, x: 0.35, dolly: 2.8, roll: -0.015 }],
    [document.getElementById('support'), { dim: 0.22, x: 0.45, dolly: 3.6, roll: -0.02 }],
    [document.getElementById('faq'), { dim: 0.18, x: 0, dolly: 4.8, roll: -0.04 }]
  ].filter(([el]) => Boolean(el));
}

function updateCrystalScroll() {
  if (!crystal.scene) return;
  const vh = window.innerHeight || 1;
  const y = window.scrollY || window.pageYOffset || 0;
  const max = Math.max(1, document.documentElement.scrollHeight - vh);
  const heroEl = document.querySelector('.dm-hero');
  const heroH = heroEl ? Math.max(heroEl.offsetHeight, vh * 0.85) : vh;
  const morphSpan = Math.max(360, heroH * 0.82);
  crystal.scene.setProgress(clamp(y / morphSpan, 0, 1));
  crystal.scene.setReturn(clamp((y - (max - vh * 0.85)) / (vh * 0.85), 0, 1));

  const moods = getCrystalSectionMoods();
  if (!moods.length) return;
  let next = moods[0][1];
  for (let i = 0; i < moods.length; i++) {
    const [el, mood] = moods[i];
    if (el.getBoundingClientRect().top <= vh * 0.62) next = mood;
  }
  if (next !== crystal.lastMood) {
    crystal.lastMood = next;
    const isNarrow = window.innerWidth < 900;
    crystal.scene.setMood(isNarrow ? { dim: next.dim * 0.72, x: 0, dolly: next.dolly, roll: next.roll * 0.5 } : next);
  }
}

function setCrystalInspect(next) {
  if (!crystal.scene && next) return;
  const on = Boolean(next);
  crystal.inspect = on;
  root.classList.toggle('inspect-3d', on);
  if (inspectBtn) inspectBtn.setAttribute('aria-pressed', String(on));
  if (on) {
    if (menuCtrl && typeof menuCtrl.close === 'function') menuCtrl.close();
  } else {
    document.body.classList.remove('is-grabbing-3d');
  }
  if (crystal.scene) {
    if (typeof crystal.scene.setInteractive === 'function') crystal.scene.setInteractive(on);
    if (typeof crystal.scene.setInspect === 'function') crystal.scene.setInspect(on);
  }
}

async function initCrystalScene() {
  let forceNoGl = false;
  try {
    forceNoGl = new URLSearchParams(window.location.search).has('nogl');
  } catch (err) { /* ignore */ }

  if (motionQuery.matches) {
    root.classList.add('reduced', 'no-gl');
    return;
  }
  if (forceNoGl || !glCanvas) {
    root.classList.add('no-gl');
    return;
  }

  await afterLoadIdle();
  if (motionQuery.matches) {
    root.classList.add('reduced', 'no-gl');
    return;
  }

  try {
    const mod = await import('/scene.js');
    const scene = await mod.createScene(glCanvas);
    if (!scene) {
      root.classList.add('no-gl');
      return;
    }
    crystal.scene = scene;
    root.classList.remove('no-gl');
    scene.setAccent(CRYSTAL_ACCENT);
    measureCrystalBoxes();
    updateCrystalScroll();
    scene.start();
  } catch (err) {
    root.classList.add('no-gl');
  }
}

function setupCrystal() {
  if (inspectBtn) {
    inspectBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setCrystalInspect(!crystal.inspect);
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && crystal.inspect) setCrystalInspect(false);
  });

  // while inspecting, the wheel pulses the crystal instead of scrolling the hidden page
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
      measureCrystalBoxes();
      updateCrystalScroll();
    },
    { passive: true }
  );

  // opening a FAQ item or the video box changes the page height (end-of-page return point)
  $$('.dm-main details').forEach((el) => {
    el.addEventListener('toggle', () => updateCrystalScroll());
  });

  const onReducedChange = () => {
    root.classList.toggle('reduced', motionQuery.matches);
    if (motionQuery.matches) {
      setCrystalInspect(false);
      root.classList.add('no-gl');
    }
  };
  if (motionQuery.addEventListener) motionQuery.addEventListener('change', onReducedChange);
  else if (motionQuery.addListener) motionQuery.addListener(onReducedChange);

  initCrystalScene();
}

setupAccent();
setupDownloadDemo();
setupFlowHighlight();
setupVideoBox();
setupShowcase();
setupLightbox();
setupCrystal();
