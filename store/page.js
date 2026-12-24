// Lexi Store (/store/) — live hosted checkout redirect via api.lexiapps.dev (Whop MoR).
import { setupDropdowns, setupMenu, setupShowAll, getAttribution } from '/dropdowns.js';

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

  const statusEls = Array.from(document.querySelectorAll('[data-checkout-status]'));
  const showStatus = (text, trigger) => {
    statusEls.forEach((el) => {
      el.textContent = '';
      el.hidden = true;
    });
    if (!text || !statusEls.length) return;
    let target = statusEls[0];
    if (trigger) {
      const sec = trigger.closest('section');
      const scoped = sec ? sec.querySelector('[data-checkout-status]') : null;
      if (scoped) target = scoped;
    }
    target.textContent = text;
    target.hidden = false;
  };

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
    showStatus('', null);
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
    showStatus(loadingText, activeTrigger);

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
      let attr = null;
      try {
        attr = typeof getAttribution === 'function' ? getAttribution() : null;
      } catch (e) {
        attr = null;
      }
      const payload = { sku: cfg.sku, lang: currentLangCode() };
      if (attr && attr.utm && attr.utm.source) payload.utm = attr.utm;
      if (attr && attr.landing_path) payload.landing_path = attr.landing_path;

      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? window.setTimeout(() => controller.abort(), 16000) : 0;
      const res = await fetch(API_BASE + '/v1/checkout/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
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

function setupCalculator() {
  const root = document.getElementById('calculator');
  if (!root) return;

  const slider = document.getElementById('calc-lines');
  const linesVal = document.getElementById('calc-lines-val');
  const creditsVal = document.getElementById('calc-credits-val');
  const gameEquiv = document.getElementById('calc-game-equiv');
  const recName = document.getElementById('calc-rec-name');
  const recNote = document.getElementById('calc-rec-note');
  const packCta = document.getElementById('calc-pack-cta');
  const bonusMsg = document.getElementById('calc-bonus-msg');
  const netWrap = document.getElementById('calc-net-wrap');
  const netVal = document.getElementById('calc-net-val');
  const comboWrap = document.getElementById('calc-combo-wrap');
  const presetBtns = Array.from(root.querySelectorAll('[data-calc-preset]'));
  const tierBtns = Array.from(root.querySelectorAll('[data-calc-tier]'));
  const scaleSpans = Array.from(root.querySelectorAll('.calc__scale span'));
  const packCards = Array.from(document.querySelectorAll('[data-pack-card]'));

  const PRO_BONUS = 10000;
  const SCALE_TICKS = [1000, 80000, 160000, 240000];
  // Uygulamanın tahminiyle aynı: uzun satırlar için %15 pay, 100'e yukarı yuvarlama.
  const estimateCredits = (n, rate) => Math.ceil((n * rate * 115) / 10000) * 100;
  let lines = slider ? Number(slider.value) || 20000 : 20000;
  let tier = 'fast';

  const formatCount = (n) => {
    try {
      return new Intl.NumberFormat(document.documentElement.lang || 'en').format(n);
    } catch (e) {
      return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }
  };

  const render = () => {
    const rate = tier === 'quality' ? 2 : 1;
    const credits = estimateCredits(lines, rate);

    if (slider && Number(slider.value) !== lines) slider.value = String(lines);
    if (linesVal) linesVal.textContent = formatCount(lines);
    presetBtns.forEach((btn) => {
      const num = btn.querySelector('b');
      if (num) num.textContent = formatCount(Number(btn.getAttribute('data-calc-preset')));
    });
    if (creditsVal) creditsVal.textContent = formatCount(credits);

    let equivMsg = 'calc-equiv-short';
    if (lines <= 10000) equivMsg = 'calc-equiv-short';
    else if (lines <= 30000) equivMsg = 'calc-equiv-indie';
    else if (lines <= 80000) equivMsg = 'calc-equiv-rpg';
    else if (lines <= 160000) equivMsg = 'calc-equiv-multi';
    else equivMsg = 'calc-equiv-studio';
    setLocalizedContent(gameEquiv, equivMsg);

    let planKey = 'credits-starter';
    let recMsg = 'calc-rec-starter';
    let ctaMsg = 'calc-cta-starter';
    let noteMsg = 'calc-note-single';

    if (credits <= 50000) {
      planKey = 'credits-starter';
      recMsg = 'calc-rec-starter';
      ctaMsg = 'calc-cta-starter';
      noteMsg = credits <= PRO_BONUS ? 'calc-note-bonus-fit' : 'calc-note-single';
    } else if (credits <= 130000) {
      planKey = 'credits-popular';
      recMsg = 'calc-rec-popular';
      ctaMsg = 'calc-cta-popular';
      noteMsg = 'calc-note-single';
    } else if (credits <= 300000) {
      planKey = 'credits-studio';
      recMsg = 'calc-rec-studio';
      ctaMsg = 'calc-cta-studio';
      noteMsg = 'calc-note-single';
    } else {
      planKey = 'credits-studio';
      recMsg = 'calc-rec-studio-multi';
      ctaMsg = 'calc-cta-studio';
      noteMsg = 'calc-note-multi';
    }

    setLocalizedContent(recName, recMsg);
    setLocalizedContent(recNote, noteMsg);

    if (packCta && !packCta.disabled) {
      packCta.setAttribute('data-checkout-plan', planKey);
      const labelEl = packCta.querySelector('.calc__cta-label');
      if (labelEl) setLocalizedContent(labelEl, ctaMsg);
    }

    if (credits <= PRO_BONUS) {
      setLocalizedContent(bonusMsg, 'calc-bonus-covered');
      if (netWrap) netWrap.hidden = true;
      if (comboWrap) comboWrap.hidden = true;
    } else {
      setLocalizedContent(bonusMsg, 'calc-bonus-reduces');
      if (netWrap) netWrap.hidden = false;
      const remaining = credits - PRO_BONUS;
      if (netVal) netVal.textContent = formatCount(remaining);
      if (comboWrap) {
        comboWrap.hidden = false;
        let comboMsg = 'calc-combo-starter';
        if (remaining <= 50000) comboMsg = 'calc-combo-starter';
        else if (remaining <= 130000) comboMsg = 'calc-combo-popular';
        else if (remaining <= 300000) comboMsg = 'calc-combo-studio';
        else comboMsg = 'calc-combo-multi';
        setLocalizedContent(comboWrap, comboMsg);
      }
    }

    presetBtns.forEach((btn) => {
      const val = Number(btn.getAttribute('data-calc-preset'));
      const numEl = btn.querySelector('b');
      if (numEl && Number.isFinite(val)) numEl.textContent = formatCount(val);
      const active = val === lines;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    scaleSpans.forEach((sp, idx) => {
      if (idx < SCALE_TICKS.length) sp.textContent = formatCount(SCALE_TICKS[idx]);
    });

    tierBtns.forEach((btn) => {
      const active = btn.getAttribute('data-calc-tier') === tier;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    packCards.forEach((card) => {
      card.classList.toggle('is-recommended', card.getAttribute('data-pack-card') === planKey);
    });
  };

  if (slider) {
    slider.addEventListener('input', () => {
      const raw = Number(slider.value);
      if (Number.isFinite(raw)) {
        lines = Math.min(240000, Math.max(1000, Math.round(raw / 1000) * 1000));
        render();
      }
    });
  }

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = Number(btn.getAttribute('data-calc-preset'));
      if (Number.isFinite(val)) {
        lines = val;
        render();
      }
    });
  });

  tierBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-calc-tier');
      if (next === 'fast' || next === 'quality') {
        tier = next;
        render();
      }
    });
  });

  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(render).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['lang'],
    });
  }

  render();
}

function setupPlanQueryHighlight() {
  let plan = '';
  try {
    plan = (new URLSearchParams(window.location.search).get('plan') || '').trim().toLowerCase();
  } catch (e) {
    return;
  }
  const VALID = new Set(['pro-monthly', 'pro-lifetime', 'credits-starter', 'credits-popular', 'credits-studio']);
  if (!VALID.has(plan)) return;

  const targetCard = plan.startsWith('credits-')
    ? document.querySelector('[data-pack-card="' + plan + '"]')
    : null;
  const targetBtn = targetCard
    ? targetCard.querySelector('[data-checkout-plan="' + plan + '"]')
    : document.querySelector('.pcmp__t [data-checkout-plan="' + plan + '"]') ||
      document.querySelector('[data-checkout-plan="' + plan + '"]');

  const highlightEl = targetCard || targetBtn;
  if (!highlightEl) return;

  highlightEl.classList.add('is-selected');
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.requestAnimationFrame(() => {
    highlightEl.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
  });
}

setupCalculator();
setupLiveCheckout();
setupPlanQueryHighlight();
