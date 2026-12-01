// Lexi Ren'Py Translator — sayfaya ozel kod. /main.js'den ONCE yuklenir; /main.js bu fonksiyonlari
// eski sirasinda cagirir (setupLightbox -> setupPromoVideo -> setupCompare -> boot).
const $$ = (s) => Array.from(document.querySelectorAll(s));
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  ja: {
    before: '/img/compare/once_font_ja.webp',
    after: '/img/compare/diyalog_ja.webp',
    beforeBadge: { en: 'Before — Missing glyphs', tr: 'Önce — Kırık kutular' },
    afterBadge: { en: 'With Lexi — Auto Font Patch', tr: 'Lexi ile — Otomatik Font Yaması' },
    beforeAlt: 'Japanese dialogue showing empty boxes without font patch',
    afterAlt: 'Japanese dialogue rendered cleanly with Lexi Auto Font Patch',
    beforeAltTr: 'Font yaması olmadan boş kutular gösteren Japonca diyalog',
    afterAltTr: 'Lexi Otomatik Font Yaması ile düzgün görünen Japonca diyalog',
    defaultPos: 38,
  },
  ko: {
    before: '/img/compare/once_font_ko.webp',
    after: '/img/compare/diyalog_ko.webp',
    beforeBadge: { en: 'Before — Missing glyphs', tr: 'Önce — Kırık kutular' },
    afterBadge: { en: 'With Lexi — Auto Font Patch', tr: 'Lexi ile — Otomatik Font Yaması' },
    beforeAlt: 'Korean dialogue showing empty boxes without font patch',
    afterAlt: 'Korean dialogue rendered cleanly with Lexi Auto Font Patch',
    beforeAltTr: 'Font yaması olmadan boş kutular gösteren Korece diyalog',
    afterAltTr: 'Lexi Otomatik Font Yaması ile düzgün görünen Korece diyalog',
    defaultPos: 38,
  },
  names: {
    before: '/img/compare/once_ad_tr.webp',
    after: '/img/compare/sonra_ad_tr.webp',
    beforeBadge: { en: 'Without protection — "Gül"', tr: 'Korumasız — "Gül"' },
    afterBadge: { en: 'With Lexi — "Rose" kept intact', tr: 'Lexi ile — "Rose" korundu' },
    beforeAlt: 'Dialogue without name protection where character name Rose was translated as Gül',
    afterAlt: 'Dialogue with Lexi name protection keeping character name Rose intact',
    beforeAltTr: 'İsim koruması olmadan karakter adı Rose\'un Gül olarak çevrildiği diyalog',
    afterAltTr: 'Lexi İsim Koruması ile karakter adı Rose\'un olduğu gibi korunduğu diyalog',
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

    const setBadge = (el, textObj) => {
      if (!el || !textObj) return;
      const en = el.querySelector('[data-lang="en"]');
      const tr = el.querySelector('[data-lang="tr"]');
      if (en) en.textContent = textObj.en;
      if (tr) {
        // the brand name "Lexi" gets lang="en": the badge is uppercase, and Turkish rules would print "LEXİ"
        tr.textContent = '';
        textObj.tr.split(/(\bLexi\b)/).forEach((part) => {
          if (!part) return;
          if (part !== 'Lexi') { tr.appendChild(document.createTextNode(part)); return; }
          const s = document.createElement('span');
          s.lang = 'en';
          s.textContent = part;
          tr.appendChild(s);
        });
      }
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
      const isTr = /^tr/i.test(document.documentElement.lang);
      beforeImg.alt = isTr ? sc.beforeAltTr : sc.beforeAlt;
      afterImg.src = sc.after;
      afterImg.alt = isTr ? sc.afterAltTr : sc.afterAlt;
      setBadge(beforeBadge, sc.beforeBadge);
      setBadge(afterBadge, sc.afterBadge);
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
    window.addEventListener('load', () => {
      Object.values(COMPARE_SCENES).forEach((sc) => {
        const a = new Image(); a.src = sc.before;
        const b = new Image(); b.src = sc.after;
      });
    });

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

  const isTr = () => /^tr/i.test(document.documentElement.lang);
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
        const en = copyBtn.querySelector('[data-lang="en"]');
        const tr = copyBtn.querySelector('[data-lang="tr"]');
        if (en) en.textContent = 'Copied!';
        if (tr) tr.textContent = 'Kopyalandı!';
        setTimeout(() => {
          if (en) en.textContent = 'Copy';
          if (tr) tr.textContent = 'Kopyala';
        }, 1800);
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
            showError(isTr()
              ? 'Çok fazla ödeme isteği gönderildi. Lütfen biraz bekleyip tekrar deneyin.'
              : 'Too many checkout requests. Please wait a bit and try again.');
          } else {
            showError(isTr()
              ? 'Kripto ödeme bağlantısı şu anda oluşturulamadı. Lütfen biraz sonra tekrar deneyin veya itch.io / Buy Me a Coffee kullanın.'
              : 'Could not create a crypto invoice right now. Please try again shortly or use itch.io / Buy Me a Coffee.');
          }
          createBtn.disabled = false;
          return;
        }
        saveOrder(data);
        showInvoiceState(data);
      } catch {
        showError(isTr()
          ? 'Ödeme sunucusuna ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.'
          : 'Could not reach the checkout server. Check your connection and try again.');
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

window.__lexiPage = {
  setupPromoVideo,
  setupExtras: () => {
    setupCompare();
    setupCryptoCheckout();
  },
};
