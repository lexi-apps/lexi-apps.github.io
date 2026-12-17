// Lexi Store (/store/) — pre-approval direct checkout modal for Lexi Pro & Cloud Translation Usage Packs.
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

function setupPreApprovalCheckoutModal() {
  const modal = document.getElementById('checkout-modal');
  if (!modal) return;

  const PLANS = {
    'pro-monthly': {
      price: '$6 / mo',
      eyebrowMsg: 'plan-eyebrow-pro-monthly',
      titleMsg: 'plan-title-pro-monthly',
      metaMsg: 'plan-meta-pro-monthly',
    },
    'pro-lifetime': {
      price: '$19.99',
      eyebrowMsg: 'plan-eyebrow-pro-lifetime',
      titleMsg: 'plan-title-pro-lifetime',
      metaMsg: 'plan-meta-pro-lifetime',
    },
    'credits-starter': {
      price: '$4.99',
      eyebrowMsg: 'plan-eyebrow-credits-starter',
      titleMsg: 'plan-title-credits-starter',
      metaMsg: 'plan-meta-credits',
    },
    'credits-popular': {
      price: '$9.99',
      eyebrowMsg: 'plan-eyebrow-credits-popular',
      titleMsg: 'plan-title-credits-popular',
      metaMsg: 'plan-meta-credits',
    },
    'credits-studio': {
      price: '$19.99',
      eyebrowMsg: 'plan-eyebrow-credits-studio',
      titleMsg: 'plan-title-credits-studio',
      metaMsg: 'plan-meta-credits',
    },
  };

  const triggers = Array.from(document.querySelectorAll('[data-checkout-plan]'));
  const closeEls = Array.from(modal.querySelectorAll('[data-checkout-close]'));
  const eyebrowEl = document.getElementById('cmodal-eyebrow');
  const titleEl = document.getElementById('cmodal-title');
  const priceEl = document.getElementById('cmodal-price');
  const metaEl = document.getElementById('cmodal-meta');

  let lastFocused = null;

  const openModal = (planKey) => {
    const cfg = PLANS[planKey] || PLANS['pro-lifetime'];
    lastFocused = document.activeElement;
    setLocalizedContent(eyebrowEl, cfg.eyebrowMsg);
    setLocalizedContent(titleEl, cfg.titleMsg);
    setLocalizedContent(metaEl, cfg.metaMsg);
    if (priceEl) priceEl.textContent = cfg.price;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    const closeBtn = modal.querySelector('.cmodal__close');
    if (closeBtn) closeBtn.focus();
  };

  const closeModal = () => {
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  };

  triggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      openModal(btn.getAttribute('data-checkout-plan') || 'pro-lifetime');
    });
  });

  closeEls.forEach((el) => el.addEventListener('click', closeModal));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });
}

setupPreApprovalCheckoutModal();
