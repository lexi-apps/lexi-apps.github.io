// Lexi Store (/store/) — unified live Crypto Checkout for Lexi Pro Lifetime (PPP) and all 3 Lexi AI Credit Packs.
import { setupDropdowns, setupMenu, setupShowAll } from '/dropdowns.js';

setupMenu();
setupDropdowns();
setupShowAll();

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

function setLocalizedContent(el, msgName) {
  if (!el) return;
  const spans = Array.from(el.children).filter((c) => c.hasAttribute('data-lang'));
  if (!spans.length) {
    const m = msgEl(msgName);
    if (m) el.innerHTML = m.innerHTML;
    return;
  }
  spans.forEach((sp) => {
    const m = msgEl(msgName, sp.getAttribute('data-lang'));
    if (m) sp.innerHTML = m.innerHTML;
  });
}

function setupStoreCryptoCheckout() {
  const modal = document.getElementById('crypto-modal');
  if (!modal) return;

  const API_BASE = 'https://lexi-lisans.lexi-apps-dm.workers.dev';
  const PRO_STORAGE_KEY = 'lexi-crypto-last-order-v1';
  const CREDIT_STORAGE_PREFIX = 'lexi-credit-crypto-order-v1-';

  const PACKS = {
    pro: {
      kind: 'pro',
      amountUsd: 19.99,
      eyebrowMsg: 'modal-eyebrow-pro',
      metaMsg: 'modal-meta-pro',
      hintMsg: 'modal-hint-pro',
    },
    starter: {
      kind: 'credits',
      packId: 'starter',
      amountUsd: 4.99,
      eyebrowMsg: 'modal-eyebrow-starter',
      metaMsg: 'modal-meta-credits',
      hintMsg: 'modal-hint-credits',
    },
    popular: {
      kind: 'credits',
      packId: 'popular',
      amountUsd: 9.99,
      eyebrowMsg: 'modal-eyebrow-popular',
      metaMsg: 'modal-meta-credits',
      hintMsg: 'modal-hint-credits',
    },
    studio: {
      kind: 'credits',
      packId: 'studio',
      amountUsd: 19.99,
      eyebrowMsg: 'modal-eyebrow-studio',
      metaMsg: 'modal-meta-credits',
      hintMsg: 'modal-hint-credits',
    },
  };

  const proOpenBtn = document.getElementById('btn-crypto-open');
  const priceBtnEl = document.getElementById('crypto-btn-price');
  const creditBtns = Array.from(document.querySelectorAll('[data-credit-crypto]'));

  const eyebrowEl = document.getElementById('cmodal-eyebrow');
  const priceEl = document.getElementById('cmodal-price');
  const tierBadge = document.getElementById('cmodal-tier-badge');
  const metaEl = document.getElementById('cmodal-meta');
  const savedBox = document.getElementById('cmodal-saved');
  const codeEl = document.getElementById('cmodal-code');
  const copyBtn = document.getElementById('cmodal-copy');
  const hintEl = document.getElementById('cmodal-hint');
  const errEl = document.getElementById('cmodal-err');
  const createBtn = document.getElementById('cmodal-create');
  const payLink = document.getElementById('cmodal-pay-link');
  const newBtn = document.getElementById('cmodal-new');
  const closeEls = Array.from(modal.querySelectorAll('[data-crypto-close]'));

  let activeKey = 'pro';
  let proQuote = null;
  let quoteLoaded = false;
  let lastFocused = null;

  const formatUsd = (n) => `$${Number(n).toFixed(2)}`;
  const storageKeyFor = (key) => (key === 'pro' ? PRO_STORAGE_KEY : CREDIT_STORAGE_PREFIX + key);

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

  const applyProQuote = (q) => {
    if (!q || typeof q.amount_usd !== 'number') return;
    proQuote = q;
    const txt = formatUsd(q.amount_usd);
    if (priceBtnEl) priceBtnEl.textContent = `(${txt})`;
    if (activeKey === 'pro') {
      if (priceEl) priceEl.textContent = txt;
      if (tierBadge) tierBadge.hidden = q.tier_group === 'tier1';
    }
  };

  const fetchProQuote = async () => {
    if (quoteLoaded) return;
    quoteLoaded = true;
    try {
      const res = await fetch(`${API_BASE}/v1/crypto/quote`, { method: 'GET', mode: 'cors' });
      if (!res.ok) return;
      const data = await res.json();
      if (data && typeof data.amount_usd === 'number') applyProQuote(data);
    } catch {
      quoteLoaded = false;
    }
  };

  const readSaved = (key) => {
    try {
      const raw = localStorage.getItem(storageKeyFor(key));
      if (!raw) return null;
      const obj = JSON.parse(raw);
      const url = obj && (obj.pay_url || obj.invoice_url);
      if (!obj || typeof obj.claim_code !== 'string' || typeof url !== 'string') return null;
      if (typeof obj.ts === 'number' && Date.now() - obj.ts > 48 * 3600 * 1000) return null;
      return { ...obj, pay_url: url };
    } catch {
      return null;
    }
  };

  const saveOrder = (key, order) => {
    try {
      const url = order.pay_url || order.invoice_url || '';
      localStorage.setItem(storageKeyFor(key), JSON.stringify({ ...order, pay_url: url, ts: Date.now() }));
    } catch { /* ignore */ }
  };

  const renderProductHeader = (key) => {
    const cfg = PACKS[key] || PACKS.pro;
    setLocalizedContent(eyebrowEl, cfg.eyebrowMsg);
    setLocalizedContent(metaEl, cfg.metaMsg);
    setLocalizedContent(hintEl, cfg.hintMsg);
    if (key === 'pro') {
      if (proQuote && typeof proQuote.amount_usd === 'number') {
        if (priceEl) priceEl.textContent = formatUsd(proQuote.amount_usd);
        if (tierBadge) tierBadge.hidden = proQuote.tier_group === 'tier1';
      } else {
        if (priceEl) priceEl.textContent = formatUsd(cfg.amountUsd);
        if (tierBadge) tierBadge.hidden = true;
      }
    } else {
      if (priceEl) priceEl.textContent = formatUsd(cfg.amountUsd);
      if (tierBadge) tierBadge.hidden = true;
    }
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
    if (activeKey === 'pro' && typeof order.amount_usd === 'number') {
      applyProQuote(order);
    } else if (typeof order.amount_usd === 'number' && priceEl) {
      priceEl.textContent = formatUsd(order.amount_usd);
    }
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

  const openModal = (key) => {
    activeKey = Object.prototype.hasOwnProperty.call(PACKS, key) ? key : 'pro';
    lastFocused = document.activeElement;
    renderProductHeader(activeKey);
    showError('');
    const prev = readSaved(activeKey);
    if (prev && prev.pay_url.startsWith('https://')) showInvoiceState(prev);
    else showInitialState();
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (activeKey === 'pro') fetchProQuote();
    const closeBtn = modal.querySelector('.cmodal__close');
    if (closeBtn) closeBtn.focus();
  };

  const closeModal = () => {
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  };

  if (proOpenBtn) proOpenBtn.addEventListener('click', () => openModal('pro'));
  creditBtns.forEach((btn) => {
    btn.addEventListener('click', () => openModal(btn.getAttribute('data-credit-crypto') || 'starter'));
  });
  closeEls.forEach((el) => el.addEventListener('click', closeModal));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });

  if (newBtn) {
    newBtn.addEventListener('click', () => {
      try { localStorage.removeItem(storageKeyFor(activeKey)); } catch { /* ignore */ }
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
      const cfg = PACKS[activeKey] || PACKS.pro;
      showError('');
      createBtn.disabled = true;
      try {
        const endpoint = cfg.kind === 'pro'
          ? `${API_BASE}/v1/crypto/checkout`
          : `${API_BASE}/v1/credits/crypto/create`;
        const payload = cfg.kind === 'pro' ? {} : { pack_id: cfg.packId };
        const res = await fetch(endpoint, {
          method: 'POST',
          mode: 'cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        const payUrl = data && (data.pay_url || data.invoice_url);
        if (!res.ok || !data || !data.ok || !payUrl || !data.claim_code) {
          const code = data && data.error ? String(data.error) : '';
          if (res.status === 429 || code === 'rate_limited') showError(msgText('err-rate'));
          else showError(msgText('err-create'));
          createBtn.disabled = false;
          return;
        }
        const normalized = { ...data, pay_url: payUrl };
        saveOrder(activeKey, normalized);
        showInvoiceState(normalized);
      } catch {
        showError(msgText('err-network'));
        createBtn.disabled = false;
      }
    });
  }

  if (proOpenBtn && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          fetchProQuote();
        }
      },
      { rootMargin: '200px' },
    );
    io.observe(proOpenBtn);
  }
}

setupStoreCryptoCheckout();
