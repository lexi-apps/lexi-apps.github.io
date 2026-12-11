// Lexi Ren'Py Translator — sayfaya ozel kod. /main.js'den ONCE yuklenir; /main.js bu fonksiyonlari
// eski sirasinda cagirir (setupLightbox -> setupPromoVideo -> setupCompare -> boot).
const $$ = (s) => Array.from(document.querySelectorAll(s));
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Hidden DOM messages: <span hidden data-msg="name"><span data-lang="en">..</span>...</span>.
   Source preview holds every language span (pick the one matching <html lang>); a built page holds one. */
function msgEl(name, lang) {
  const m = document.querySelector('[data-msg="' + name + '"]');
  if (!m) return null;
  const spans = Array.from(m.children).filter((c) => c.hasAttribute('data-lang'));
  if (!spans.length) return m;
  const want = lang || (document.documentElement.lang || '').slice(0, 2).toLowerCase();
  return spans.find((s) => s.getAttribute('data-lang') === want) || spans[0];
}
const msgText = (name, lang) => {
  const e = msgEl(name, lang);
  return e ? e.textContent.trim() : '';
};

/* Promo video: player cubugu yok; ekrana girince otomatik oynar, cikinca otomatik durur. */
function setupPromoVideo() {
  const v = document.querySelector('.promo video');
  if (!v) return;
  v.controls = false;
  v.removeAttribute('controls');
  v.muted = true;
  v.loop = true;
  v.playsInline = true;

  if (reduced) {
    v.pause();
    v.style.cursor = 'pointer';
    v.addEventListener('click', () => {
      if (v.paused) v.play().catch(() => {});
      else v.pause();
    });
    return;
  }

  let inView = false;
  const tryPlay = () => {
    if (!inView || document.hidden) return;
    v.play().catch(() => {});
  };

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting && en.intersectionRatio >= 0.25) {
            inView = true;
            tryPlay();
          } else if (!en.isIntersecting || en.intersectionRatio < 0.2) {
            inView = false;
            if (!v.paused) v.pause();
          }
        }
      },
      { threshold: [0, 0.2, 0.25, 0.5] }
    );
    io.observe(v);
  } else {
    inView = true;
    tryPlay();
  }

  v.addEventListener('canplay', () => {
    if (inView && !document.hidden && v.paused) tryPlay();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (!v.paused) v.pause();
    } else if (inView) {
      tryPlay();
    }
  });
}

/* Interaktif Once / Sonra suruklenebilir karsilastirma slider'i ([data-compare]). */
const COMPARE_SCENES = {
  jaen: {
    before: '/img/compare/once_ja_en.webp',
    after: '/img/compare/sonra_ja_en.webp',
    defaultPos: 44,
  },
  ja: {
    before: '/img/compare/once_font_ja.webp',
    after: '/img/compare/diyalog_ja.webp',
    defaultPos: 38,
  },
  ko: {
    before: '/img/compare/once_font_ko.webp',
    after: '/img/compare/diyalog_ko.webp',
    defaultPos: 38,
  },
  names: {
    before: '/img/compare/once_ad_tr.webp',
    after: '/img/compare/sonra_ad_tr.webp',
    defaultPos: 22,
  },
};

function setupCompare() {
  $$('[data-compare]').forEach((wrap) => {
    const stage = wrap.querySelector('[data-cmp-stage]');
    const beforeImg = wrap.querySelector('[data-cmp-before]');
    const afterImg = wrap.querySelector('[data-cmp-after]');
    const beforeBadge = wrap.querySelector('[data-cmp-badge-before]');
    const afterBadge = wrap.querySelector('[data-cmp-badge-after]');
    const tabs = Array.from(wrap.querySelectorAll('[data-cmp-scene]'));
    if (!stage || !beforeImg || !afterImg) return;

    let pos = 50;
    let dragging = false;
    let activePointer = null;
    let hintRaf = 0;
    let userInteracted = false;

    const setPos = (next) => {
      pos = Math.min(100, Math.max(0, next));
      wrap.style.setProperty('--pos', `${pos.toFixed(2)}%`);
      stage.setAttribute('aria-valuenow', String(Math.round(pos)));
    };

    const cancelHint = () => {
      userInteracted = true;
      if (hintRaf) {
        cancelAnimationFrame(hintRaf);
        hintRaf = 0;
      }
    };

    const updateFromClientX = (clientX) => {
      const rect = stage.getBoundingClientRect();
      if (!rect.width) return;
      setPos(((clientX - rect.left) / rect.width) * 100);
    };

    stage.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      cancelHint();
      dragging = true;
      activePointer = e.pointerId;
      stage.classList.add('is-dragging');
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      updateFromClientX(e.clientX);
    });

    stage.addEventListener('pointermove', (e) => {
      if (!dragging || (activePointer !== null && e.pointerId !== activePointer)) return;
      updateFromClientX(e.clientX);
    });

    const endDrag = (e) => {
      if (!dragging || (activePointer !== null && e.pointerId !== activePointer)) return;
      dragging = false;
      activePointer = null;
      stage.classList.remove('is-dragging');
      try {
        if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId);
      } catch (err) { /* ignore */ }
    };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    stage.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 10 : 2;
      if (e.key === 'ArrowLeft') { e.preventDefault(); cancelHint(); setPos(pos - step); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); cancelHint(); setPos(pos + step); }
      else if (e.key === 'Home') { e.preventDefault(); cancelHint(); setPos(0); }
      else if (e.key === 'End') { e.preventDefault(); cancelHint(); setPos(100); }
    });

    const setBadge = (el, name) => {
      if (!el) return;
      const spans = Array.from(el.children).filter((c) => c.hasAttribute('data-lang'));
      if (!spans.length) {
        const m = msgEl(name);
        if (m) el.innerHTML = m.innerHTML;
        return;
      }
      spans.forEach((s) => {
        const m = msgEl(name, s.getAttribute('data-lang'));
        if (m) s.innerHTML = m.innerHTML;
      });
    };

    const selectScene = (key, focusTab) => {
      const sc = COMPARE_SCENES[key];
      if (!sc) return;
      tabs.forEach((t) => {
        const on = t.getAttribute('data-cmp-scene') === key;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        if (on && focusTab) t.focus();
      });
      beforeImg.src = sc.before;
      beforeImg.alt = msgText('cmp-' + key + '-before-alt');
      afterImg.src = sc.after;
      afterImg.alt = msgText('cmp-' + key + '-after-alt');
      setBadge(beforeBadge, 'cmp-' + key + '-before-badge');
      setBadge(afterBadge, 'cmp-' + key + '-after-badge');
      if (typeof sc.defaultPos === 'number') setPos(sc.defaultPos);
    };

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => {
        cancelHint();
        selectScene(tab.getAttribute('data-cmp-scene'), false);
      });
      tab.addEventListener('keydown', (e) => {
        let j = -1;
        if (e.key === 'ArrowRight') j = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') j = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = tabs.length - 1;
        if (j < 0) return;
        e.preventDefault();
        cancelHint();
        selectScene(tabs[j].getAttribute('data-cmp-scene'), true);
      });
    });

    // Silently preload other compare scenes after load for instant tab switching.
    // Only when the slider is close to the viewport (saves ~1 MB on first load).
    const preloadScenes = () => {
      Object.values(COMPARE_SCENES).forEach((sc) => {
        const a = new Image(); a.src = sc.before;
        const b = new Image(); b.src = sc.after;
      });
    };
    if ('IntersectionObserver' in window) {
      const preIo = new IntersectionObserver((entries) => {
        if (!entries.some((en) => en.isIntersecting)) return;
        preIo.disconnect();
        preloadScenes();
      }, { rootMargin: '600px 0px' });
      preIo.observe(wrap);
    } else {
      window.addEventListener('load', preloadScenes);
    }

    // Subtle 1-time hint animation (50 -> 36 -> 62 -> 50) when entering viewport.
    if (!reduced && 'IntersectionObserver' in window) {
      const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      const runHint = () => {
        if (userInteracted) return;
        const start = performance.now();
        const dur = 1550;
        const kf = [
          [0.0, 50],
          [0.3, 36],
          [0.72, 62],
          [1.0, 50],
        ];
        const step = (now) => {
          if (userInteracted) return;
          const u = Math.min(1, (now - start) / dur);
          for (let i = 0; i < kf.length - 1; i++) {
            const [t0k, v0] = kf[i];
            const [t1k, v1] = kf[i + 1];
            if (u >= t0k && u <= t1k) {
              const local = (u - t0k) / (t1k - t0k);
              setPos(v0 + (v1 - v0) * ease(local));
              break;
            }
          }
          if (u < 1) hintRaf = requestAnimationFrame(step);
          else { hintRaf = 0; setPos(50); }
        };
        hintRaf = requestAnimationFrame(step);
      };
      const io = new IntersectionObserver(
        (entries) => {
          for (const en of entries) {
            if (en.isIntersecting) {
              io.unobserve(stage);
              setTimeout(runHint, 280);
            }
          }
        },
        { threshold: 0.35 }
      );
      io.observe(stage);
    }

    setPos(50);
  });
}

/* Doğrudan Kripto Ödeme (NOWPayments + 3 kademeli PPP, lexi-lisans Worker) */
function setupCryptoCheckout() {
  const openBtn = document.getElementById('btn-crypto-open');
  const modal = document.getElementById('crypto-modal');
  if (!openBtn || !modal) return;

  const API_BASE = 'https://lexi-lisans.lexi-apps-dm.workers.dev';
  const STORAGE_KEY = 'lexi-crypto-last-order-v1';
  const priceBtnEl = document.getElementById('crypto-btn-price');
  const priceEl = document.getElementById('cmodal-price');
  const tierBadge = document.getElementById('cmodal-tier-badge');
  const savedBox = document.getElementById('cmodal-saved');
  const codeEl = document.getElementById('cmodal-code');
  const copyBtn = document.getElementById('cmodal-copy');
  const errEl = document.getElementById('cmodal-err');
  const createBtn = document.getElementById('cmodal-create');
  const payLink = document.getElementById('cmodal-pay-link');
  const newBtn = document.getElementById('cmodal-new');
  const closeEls = Array.from(modal.querySelectorAll('[data-crypto-close]'));

  let quoteLoaded = false;
  let lastFocused = null;

  const formatUsd = (n) => `$${Number(n).toFixed(2)}`;

  const showError = (msg) => {
    if (!errEl) return;
    if (!msg) {
      errEl.hidden = true;
      errEl.textContent = '';
    } else {
      errEl.textContent = msg;
      errEl.hidden = false;
    }
  };

  const applyQuote = (q) => {
    if (!q || typeof q.amount_usd !== 'number') return;
    const txt = formatUsd(q.amount_usd);
    if (priceEl) priceEl.textContent = txt;
    if (priceBtnEl) priceBtnEl.textContent = `(${txt})`;
    if (tierBadge) tierBadge.hidden = q.tier_group === 'tier1';
  };

  const fetchQuote = async () => {
    if (quoteLoaded) return;
    quoteLoaded = true;
    try {
      const res = await fetch(`${API_BASE}/v1/crypto/quote`, { method: 'GET', mode: 'cors' });
      if (!res.ok) return;
      const data = await res.json();
      if (data && typeof data.amount_usd === 'number') applyQuote(data);
    } catch {
      quoteLoaded = false;
    }
  };

  const readSaved = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (!obj || typeof obj.claim_code !== 'string' || typeof obj.pay_url !== 'string') return null;
      // 48 saatten eski taslakları gösterme
      if (typeof obj.ts === 'number' && Date.now() - obj.ts > 48 * 3600 * 1000) return null;
      return obj;
    } catch {
      return null;
    }
  };

  const saveOrder = (order) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...order, ts: Date.now() }));
    } catch { /* ignore */ }
  };

  const showInvoiceState = (order) => {
    if (codeEl) codeEl.textContent = order.claim_code;
    if (savedBox) savedBox.hidden = false;
    if (payLink) {
      payLink.href = order.pay_url;
      payLink.hidden = false;
    }
    if (createBtn) createBtn.hidden = true;
    if (newBtn) newBtn.hidden = false;
    if (typeof order.amount_usd === 'number') applyQuote(order);
  };

  const showInitialState = () => {
    if (savedBox) savedBox.hidden = true;
    if (payLink) payLink.hidden = true;
    if (newBtn) newBtn.hidden = true;
    if (createBtn) {
      createBtn.hidden = false;
      createBtn.disabled = false;
    }
    showError('');
  };

  const openModal = () => {
    lastFocused = document.activeElement;
    showError('');
    const prev = readSaved();
    if (prev && prev.pay_url.startsWith('https://')) showInvoiceState(prev);
    else showInitialState();
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    fetchQuote();
    const closeBtn = modal.querySelector('.cmodal__close');
    if (closeBtn) closeBtn.focus();
  };

  const closeModal = () => {
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  };

  openBtn.addEventListener('click', openModal);
  closeEls.forEach((el) => el.addEventListener('click', closeModal));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });

  if (newBtn) {
    newBtn.addEventListener('click', () => {
      try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
      showInitialState();
    });
  }

  if (copyBtn && codeEl) {
    copyBtn.addEventListener('click', async () => {
      const text = codeEl.textContent || '';
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        const spans = Array.from(copyBtn.children).filter((c) => c.hasAttribute('data-lang'));
        const orig = spans.length ? spans.map((sp) => sp.innerHTML) : [copyBtn.innerHTML];
        const setAll = (fn) => {
          if (spans.length) spans.forEach((sp, i) => fn(sp, i));
          else fn(copyBtn, 0);
        };
        setAll((sp) => {
          const m = msgEl('copied', sp === copyBtn ? undefined : sp.getAttribute('data-lang'));
          if (m) sp.innerHTML = m.innerHTML;
        });
        setTimeout(() => setAll((sp, i) => { sp.innerHTML = orig[i]; }), 1800);
      } catch { /* fallback: code is user-select:all */ }
    });
  }

  if (createBtn) {
    createBtn.addEventListener('click', async () => {
      showError('');
      createBtn.disabled = true;
      try {
        const res = await fetch(`${API_BASE}/v1/crypto/checkout`, {
          method: 'POST',
          mode: 'cors',
          headers: { 'Content-Type': 'application/json' },
          body: '{}',
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data || !data.ok || !data.pay_url || !data.claim_code) {
          const code = data && data.error ? String(data.error) : '';
          if (res.status === 429 || code === 'rate_limited') {
            showError(msgText('err-rate'));
          } else {
            showError(msgText('err-create'));
          }
          createBtn.disabled = false;
          return;
        }
        saveOrder(data);
        showInvoiceState(data);
      } catch {
        showError(msgText('err-network'));
        createBtn.disabled = false;
      }
    });
  }

  // Planlar bölümüne gelinince bölgesel kripto fiyatını sessizce yükle.
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          fetchQuote();
        }
      },
      { rootMargin: '200px' },
    );
    io.observe(openBtn);
  }
}

/* ?ref=KOD arkadas davet seridi (CSP uyumlu, tamamen istemci tarafi) */
function setupReferralBanner() {
  const banner = document.getElementById('ref-banner');
  const codeEl = document.getElementById('ref-banner-code');
  const copyBtn = document.getElementById('ref-banner-copy');
  if (!banner || !codeEl) return;
  let ref = '';
  try {
    ref = (new URLSearchParams(window.location.search).get('ref') || '').trim().toUpperCase();
  } catch { /* ignore */ }
  if (!/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/.test(ref)) return;
  codeEl.textContent = ref;
  banner.hidden = false;
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(ref);
        const spans = Array.from(copyBtn.children).filter((c) => c.hasAttribute('data-lang'));
        const orig = spans.length ? spans.map((sp) => sp.innerHTML) : [copyBtn.innerHTML];
        const setAll = (fn) => {
          if (spans.length) spans.forEach((sp, i) => fn(sp, i));
          else fn(copyBtn, 0);
        };
        setAll((sp) => {
          const m = msgEl('copied', sp === copyBtn ? undefined : sp.getAttribute('data-lang'));
          if (m) sp.innerHTML = m.innerHTML;
        });
        setTimeout(() => setAll((sp, i) => { sp.innerHTML = orig[i]; }), 1800);
      } catch { /* fallback: code has user-select:all */ }
    });
  }
}

/* Hero Live Workbench, 18-Engine Inspector & 3D Crystal Inspect Toggle */
let activeSceneRef = null;

function pulseScene(boost) {
  if (activeSceneRef && typeof activeSceneRef.pulse === 'function') {
    activeSceneRef.pulse(boost || 0.9);
  }
}

function setupHeroWorkbench() {
  const wb = document.querySelector('[data-workbench]');
  if (!wb) return;

  // 1. Top mode tabs (Live Demo / Before-After / Real App)
  const modeBtns = Array.from(wb.querySelectorAll('[data-wb-mode]'));
  const panels = Array.from(wb.querySelectorAll('[data-wb-panel]'));
  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-wb-mode');
      modeBtns.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
      panels.forEach((p) => { p.hidden = p.getAttribute('data-wb-panel') !== mode; });
      pulseScene(0.65);
    });
  });

  // 2. Live Demo engine switcher, Original <-> Lexi toggle & line advancement
  const gameWin = wb.querySelector('[data-game-win]');
  const engBtns = Array.from(wb.querySelectorAll('[data-demo-engine]'));
  const panes = Array.from(wb.querySelectorAll('[data-demo-pane]'));
  const stateBtns = Array.from(wb.querySelectorAll('[data-demo-state]'));
  const telPanes = Array.from(wb.querySelectorAll('[data-demo-tel]'));
  const exeSpans = Array.from(wb.querySelectorAll('[data-demo-exe]'));
  const nextBtn = wb.querySelector('[data-demo-next]');

  let curEng = 'renpy';
  let curLine = 0;
  let translated = true;

  const sweep = () => {
    if (!gameWin || reduced) return;
    gameWin.classList.remove('is-sweeping');
    void gameWin.offsetWidth;
    gameWin.classList.add('is-sweeping');
  };

  const renderDemo = (doSweep) => {
    if (!gameWin) return;
    gameWin.setAttribute('data-engine', curEng);
    gameWin.setAttribute('data-state', translated ? 'tr' : 'orig');
    engBtns.forEach((b) => b.setAttribute('aria-selected', String(b.getAttribute('data-demo-engine') === curEng)));
    stateBtns.forEach((b) => {
      const want = b.getAttribute('data-demo-state') === 'tr';
      b.setAttribute('aria-pressed', String(want === translated));
    });
    exeSpans.forEach((el) => { el.hidden = el.getAttribute('data-demo-exe') !== curEng; });
    telPanes.forEach((el) => { el.hidden = el.getAttribute('data-demo-tel') !== curEng; });
    panes.forEach((pane) => {
      const match = pane.getAttribute('data-demo-pane') === curEng;
      pane.hidden = !match;
      if (match) {
        const lines = Array.from(pane.querySelectorAll('[data-demo-line]'));
        lines.forEach((ln, idx) => { ln.hidden = idx !== (curLine % Math.max(lines.length, 1)); });
      }
    });
    if (doSweep) {
      sweep();
      pulseScene(0.95);
    }
  };

  engBtns.forEach((b) => {
    b.addEventListener('click', () => {
      curEng = b.getAttribute('data-demo-engine') || 'renpy';
      curLine = 0;
      translated = true;
      renderDemo(true);
    });
  });

  stateBtns.forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      translated = b.getAttribute('data-demo-state') === 'tr';
      renderDemo(true);
    });
  });

  if (nextBtn) {
    nextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      curLine = (curLine + 1) % 2;
      renderDemo(true);
    });
  }

  if (gameWin) {
    gameWin.addEventListener('click', (e) => {
      if (e.target.closest('.game-choice')) {
        curLine = (curLine + 1) % 2;
        renderDemo(true);
        return;
      }
      if (e.target.closest('button, a')) return;
      translated = !translated;
      renderDemo(true);
    });
  }

  renderDemo(false);

  // 3. Real App quick screen switcher inside workbench
  const appBtns = Array.from(wb.querySelectorAll('[data-wb-app]'));
  const appFigs = Array.from(wb.querySelectorAll('[data-wb-app-fig]'));
  const appCaps = Array.from(wb.querySelectorAll('[data-wb-app-cap]'));
  appBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-wb-app');
      appBtns.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
      appFigs.forEach((f) => { f.hidden = f.getAttribute('data-wb-app-fig') !== key; });
      appCaps.forEach((c) => { c.hidden = c.getAttribute('data-wb-app-cap') !== key; });
    });
  });
}

function setupEngineStrip() {
  const pills = $$('[data-eng-pill]');
  const panels = $$('[data-eng-panel]');
  if (!pills.length || !panels.length) return;
  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const id = pill.getAttribute('data-eng-pill');
      pills.forEach((p) => p.setAttribute('aria-selected', String(p === pill)));
      panels.forEach((panel) => { panel.hidden = panel.getAttribute('data-eng-panel') !== id; });
      pulseScene(0.55);
    });
  });
}

function setupInspect3D() {
  const btn = document.getElementById('btn-3d-inspect');
  if (!btn) return;
  let on = false;
  const setInspect = (next) => {
    on = !!next;
    document.documentElement.classList.toggle('inspect-3d', on);
    btn.setAttribute('aria-pressed', String(on));
    if (activeSceneRef && typeof activeSceneRef.setInspect === 'function') {
      activeSceneRef.setInspect(on);
    }
  };
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    setInspect(!on);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && on) setInspect(false);
  });
}

function setupWorkflowDiagram() {
  const wrap = document.querySelector('[data-flow]');
  if (!wrap) return;
  const steps = Array.from(wrap.querySelectorAll('[data-flow-step]'));
  if (!steps.length) return;
  const select = (idx, pulse) => {
    const clamped = Math.max(0, Math.min(steps.length - 1, idx));
    steps.forEach((el, i) => el.classList.toggle('is-active', i === clamped));
    wrap.style.setProperty('--flow-p', ((clamped + 1) / steps.length).toFixed(4));
    if (pulse) pulseScene(0.45);
  };
  steps.forEach((el, idx) => {
    el.addEventListener('click', () => select(idx, true));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        select(idx, true);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        const next = (idx + 1) % steps.length;
        select(next, true);
        steps[next].focus();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev = (idx - 1 + steps.length) % steps.length;
        select(prev, true);
        steps[prev].focus();
      }
    });
  });
  select(0, false);
}

window.__lexiPage = {
  setupPromoVideo,
  onSceneReady: (scene) => {
    activeSceneRef = scene;
    if (scene && typeof scene.setInteractive === 'function') {
      scene.setInteractive(true);
    }
  },
  setupExtras: () => {
    setupHeroWorkbench();
    setupWorkflowDiagram();
    setupEngineStrip();
    setupInspect3D();
    setupCompare();
    setupCryptoCheckout();
    setupReferralBanner();
  },
};
