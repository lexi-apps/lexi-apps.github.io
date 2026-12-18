// Lexi Store (/store/) — live hosted checkout redirect via api.lexiapps.dev (Whop MoR).
import { setupDropdowns, setupMenu, setupShowAll } from '/dropdowns.js';

setupMenu();
setupDropdowns();
setupShowAll();

const API_BASE = 'https://api.lexiapps.dev';

function currentLangCode() {
  const raw = (document.documentElement.lang || 'en').trim().toLowerCase();
  const map = {
    en: 'en',
    tr: 'tr',
    es: 'es',
    'pt-br': 'pt-br',
    pt: 'pt-br',
    ru: 'ru',
    'zh-hans': 'zh-hans',
    'zh-cn': 'zh-hans',
    zh: 'zh-hans',
    ja: 'ja',
    ko: 'ko',
    id: 'id',
  };
  return map[raw] || map[raw.slice(0, 2)] || 'en';
}

function msgEl(name, lang) {
  const m = document.querySelector('[data-msg="' + name + '"]');
  if (!m) return null;
  const spans = Array.from(m.children).filter((c) => c.hasAttribute('data-lang'));
  if (!spans.length) return m;
  const want = lang || (document.documentElement.lang || '').slice(0, 2).toLowerCase();
  return spans.find((s) => s.getAttribute('data-lang') === want) || spans[0];
}

function msgText(name) {
  const el = msgEl(name);
  return el ? el.textContent.trim() : '';
}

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

function setupLiveCheckout() {
  const modal = document.getElementById('checkout-modal');
  const triggers = Array.from(document.querySelectorAll('[data-checkout-plan]'));
  if (!triggers.length) return;

  const PLANS = {
    'pro-monthly': {
      sku: 'pro_monthly',
      price: '$6 / mo',
      eyebrowMsg: 'plan-eyebrow-pro-monthly',
      titleMsg: 'plan-title-pro-monthly',
      metaMsg: 'plan-meta-pro-monthly',
    },
    'pro-lifetime': {
      sku: 'pro_lifetime',
      price: '$19.99',
      eyebrowMsg: 'plan-eyebrow-pro-lifetime',
      titleMsg: 'plan-title-pro-lifetime',
      metaMsg: 'plan-meta-pro-lifetime',
    },
    'credits-starter': {
      sku: 'credits_starter',
      price: '$4.99',
      eyebrowMsg: 'plan-eyebrow-credits-starter',
      titleMsg: 'plan-title-credits-starter',
      metaMsg: 'plan-meta-credits',
    },
    'credits-popular': {
      sku: 'credits_popular',
      price: '$9.99',
      eyebrowMsg: 'plan-eyebrow-credits-popular',
      titleMsg: 'plan-title-credits-popular',
      metaMsg: 'plan-meta-credits',
    },
    'credits-studio': {
      sku: 'credits_studio',
      price: '$19.99',
      eyebrowMsg: 'plan-eyebrow-credits-studio',
      titleMsg: 'plan-title-credits-studio',
      metaMsg: 'plan-meta-credits',
    },
  };

  const closeEls = modal ? Array.from(modal.querySelectorAll('[data-checkout-close]')) : [];
  const eyebrowEl = document.getElementById('cmodal-eyebrow');
  const titleEl = document.getElementById('cmodal-title');
  const priceEl = document.getElementById('cmodal-price');
  const metaEl = document.getElementById('cmodal-meta');
  const errorEl = document.getElementById('cmodal-error');
  const retryBtn = document.getElementById('cmodal-retry');

  let inFlight = false;
  let activePlanKey = 'pro-lifetime';
  let activeTrigger = null;
  let savedHtml = '';
  let lastFocused = null;

  const restoreTrigger = () => {
    inFlight = false;
    triggers.forEach((b) => {
      b.disabled = false;
      b.removeAttribute('aria-busy');
    });
    if (activeTrigger && savedHtml) {
      activeTrigger.innerHTML = savedHtml;
    }
    activeTrigger = null;
    savedHtml = '';
  };

  const openErrorModal = (planKey, errMsgName) => {
    if (!modal) return;
    const cfg = PLANS[planKey] || PLANS['pro-lifetime'];
    activePlanKey = planKey;
    lastFocused = document.activeElement;
    setLocalizedContent(eyebrowEl, cfg.eyebrowMsg);
    setLocalizedContent(titleEl, cfg.titleMsg);
    setLocalizedContent(metaEl, cfg.metaMsg);
    setLocalizedContent(errorEl, errMsgName || 'checkout-unavailable');
    if (priceEl) priceEl.textContent = cfg.price;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    const closeBtn = modal.querySelector('.cmodal__close');
    if (closeBtn) closeBtn.focus();
  };

  const closeModal = () => {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  };

  const startCheckout = async (planKey, triggerBtn) => {
    const cfg = PLANS[planKey];
    if (!cfg || inFlight) return;
    inFlight = true;
    activePlanKey = planKey;
    if (modal && !modal.hidden) closeModal();

    activeTrigger = triggerBtn || null;
    savedHtml = activeTrigger ? activeTrigger.innerHTML : '';
    const loadingText = msgText('checkout-loading') || 'Opening secure checkout...';
    triggers.forEach((b) => {
      b.disabled = true;
    });
    if (activeTrigger) {
      activeTrigger.setAttribute('aria-busy', 'true');
      activeTrigger.textContent = loadingText;
    }

    // Open the tab synchronously inside the click gesture so popup blockers allow it.
    let checkoutWin = null;
    try {
      checkoutWin = window.open('about:blank', '_blank');
      if (checkoutWin && checkoutWin.document) {
        checkoutWin.document.title = loadingText;
        checkoutWin.document.body.style.cssText =
          'margin:0;min-height:100vh;display:grid;place-items:center;background:#05070a;color:#dfeaf1;font:500 15px/1.5 system-ui,-apple-system,sans-serif;';
        const msg = checkoutWin.document.createElement('p');
        msg.textContent = loadingText;
        checkoutWin.document.body.appendChild(msg);
      }
    } catch (e) {
      checkoutWin = null;
    }

    const closePendingTab = () => {
      if (checkoutWin && !checkoutWin.closed) {
        try { checkoutWin.close(); } catch (e) {}
      }
      checkoutWin = null;
    };

    try {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? window.setTimeout(() => controller.abort(), 16000) : 0;
      const res = await fetch(API_BASE + '/v1/checkout/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sku: cfg.sku, lang: currentLangCode() }),
        ...(controller ? { signal: controller.signal } : {}),
      });
      if (timer) window.clearTimeout(timer);

      if (res.status === 429) {
        closePendingTab();
        restoreTrigger();
        openErrorModal(planKey, 'checkout-rate-limited');
        return;
      }

      let data = null;
      try {
        data = await res.json();
      } catch (e) {
        data = null;
      }

      if (res.ok && data && data.ok && typeof data.checkout_url === 'string' && data.checkout_url.startsWith('https://')) {
        if (checkoutWin && !checkoutWin.closed) {
          try { checkoutWin.opener = null; } catch (e) {}
          checkoutWin.location.replace(data.checkout_url);
          restoreTrigger();
        } else {
          window.location.assign(data.checkout_url);
        }
        return;
      }

      closePendingTab();
      restoreTrigger();
      openErrorModal(planKey, 'checkout-unavailable');
    } catch (e) {
      closePendingTab();
      restoreTrigger();
      openErrorModal(planKey, 'checkout-unavailable');
    }
  };

  triggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      startCheckout(btn.getAttribute('data-checkout-plan') || 'pro-lifetime', btn);
    });
  });

  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      const btn = triggers.find((b) => b.getAttribute('data-checkout-plan') === activePlanKey) || null;
      startCheckout(activePlanKey, btn);
    });
  }

  closeEls.forEach((el) => el.addEventListener('click', closeModal));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.hidden) closeModal();
  });

  // Restore button labels if buyer presses Browser Back from Whop checkout (bfcache).
  window.addEventListener('pageshow', () => {
    if (inFlight) restoreTrigger();
  });
}

setupLiveCheckout();
