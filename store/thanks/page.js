// Lexi Store Confirmation & Code Recovery (/store/thanks/)
import { setupDropdowns, setupMenu } from '/dropdowns.js';

setupMenu();
setupDropdowns();

const API_BASE = 'https://api.lexiapps.dev';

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

function setMsg(el, name) {
  if (!el) return;
  const spans = Array.from(el.children).filter((c) => c.hasAttribute('data-lang'));
  if (!spans.length) {
    const m = msgEl(name);
    if (m) el.textContent = m.textContent.trim();
    return;
  }
  spans.forEach((sp) => {
    const m = msgEl(name, sp.getAttribute('data-lang'));
    if (m) sp.textContent = m.textContent.trim();
  });
}

function setupThanksPage() {
  const pickupCard = document.getElementById('pickup-card');
  const badgeEl = document.getElementById('pickup-badge');
  const titleEl = document.getElementById('pickup-title');
  const noteEl = document.getElementById('pickup-note');
  const codeBox = document.getElementById('code-box');
  const codeVal = document.getElementById('code-val');
  const copyBtn = document.getElementById('btn-copy-code');
  const retryPollBtn = document.getElementById('btn-retry-poll');
  const stepsPro = document.getElementById('steps-pro');
  const stepsBonus = document.getElementById('step-pro-bonus');
  const stepsBonusMonthly = document.getElementById('step-pro-bonus-monthly');
  const stepsCredits = document.getElementById('steps-credits');

  const recoverForm = document.getElementById('recover-form');
  const receiptInput = document.getElementById('recover-receipt');
  const emailInput = document.getElementById('recover-email');
  const recoverBtn = document.getElementById('recover-submit');
  const recoverStatus = document.getElementById('recover-status');

  let currentCode = '';

  const showCodeResult = (data) => {
    if (!pickupCard) return;
    currentCode = String(data.claim_code || '').trim();
    pickupCard.hidden = false;
    pickupCard.classList.add('tcard--ok');
    if (badgeEl) {
      badgeEl.className = 'tcard__badge tcard__badge--ok';
      setMsg(badgeEl, 'status-ready');
    }
    const isCredits = data.kind === 'credits';
    const isLifetime = data.kind === 'pro_lifetime';
    if (titleEl) {
      setMsg(titleEl, isCredits ? 'title-credits' : isLifetime ? 'title-pro-lifetime' : 'title-pro-monthly');
    }
    if (noteEl) {
      setMsg(noteEl, isCredits ? 'note-credits' : 'note-pro');
    }
    if (codeVal) codeVal.textContent = currentCode;
    if (codeBox) codeBox.hidden = false;
    if (retryPollBtn) retryPollBtn.hidden = true;
    if (stepsPro) stepsPro.hidden = isCredits;
    if (stepsBonus) stepsBonus.hidden = !isLifetime;
    if (stepsBonusMonthly) stepsBonusMonthly.hidden = isCredits || isLifetime;
    if (stepsCredits) stepsCredits.hidden = !isCredits;
    pickupCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const showPickupState = (badgeMsg, titleMsg, noteMsg, { warn = false, showRetry = false, pending = false } = {}) => {
    if (!pickupCard) return;
    pickupCard.hidden = false;
    pickupCard.classList.remove('tcard--ok');
    if (badgeEl) {
      badgeEl.className = 'tcard__badge' + (warn ? ' tcard__badge--warn' : '');
      badgeEl.innerHTML = (pending ? '<span class="tcard__spinner" aria-hidden="true"></span>' : '') + '<span></span>';
      const span = badgeEl.querySelector('span:last-child');
      if (span) span.textContent = msgText(badgeMsg);
    }
    if (titleEl) setMsg(titleEl, titleMsg);
    if (noteEl) setMsg(noteEl, noteMsg);
    if (codeBox) codeBox.hidden = true;
    if (stepsPro) stepsPro.hidden = true;
    if (stepsCredits) stepsCredits.hidden = true;
    if (retryPollBtn) retryPollBtn.hidden = !showRetry;
  };

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      if (!currentCode) return;
      try {
        await navigator.clipboard.writeText(currentCode);
      } catch (e) {
        const ta = document.createElement('textarea');
        ta.value = currentCode;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (err) { /* ignore */ }
        document.body.removeChild(ta);
      }
      const prev = copyBtn.textContent;
      copyBtn.textContent = msgText('copied') || 'Copied!';
      window.setTimeout(() => {
        copyBtn.textContent = msgText('copy-code') || prev;
      }, 2200);
    });
  }

  // 1. Automatic pickup mode when redirected back from Whop (?order=whp:...#t=...)
  const params = new URLSearchParams(window.location.search);
  const orderId = (params.get('order') || '').trim();
  const hashMatch = /(?:^|#|&)t=([0-9a-f]{32,128})/i.exec(window.location.hash || '');
  const pickupToken = hashMatch ? hashMatch[1] : '';

  // Scrub secret #t fragment from the URL bar immediately once read into memory.
  if (pickupToken && window.history && typeof window.history.replaceState === 'function') {
    try {
      const cleanUrl = window.location.pathname + (orderId ? '?order=' + encodeURIComponent(orderId) : '');
      window.history.replaceState(null, '', cleanUrl);
    } catch (e) { /* ignore */ }
  }

  let pollTimer = 0;
  const runPoll = async (attempt) => {
    if (!orderId || !pickupToken) return;
    if (attempt === 0) {
      showPickupState('status-pending', 'title-pending', 'note-pending', { pending: true });
    }
    try {
      const res = await fetch(API_BASE + '/v1/checkout/fulfillment?order=' + encodeURIComponent(orderId), {
        method: 'GET',
        headers: { Authorization: 'Bearer ' + pickupToken },
      });
      let data = null;
      try { data = await res.json(); } catch (e) { data = null; }

      if (res.ok && data && data.status === 'fulfilled' && data.claim_code) {
        showCodeResult(data);
        return;
      }
      if (res.ok && data && data.status === 'pending') {
        if (attempt < 28) {
          pollTimer = window.setTimeout(() => runPoll(attempt + 1), 2200);
        } else {
          showPickupState('status-slow', 'title-slow', 'note-slow', { warn: true, showRetry: true });
        }
        return;
      }
      if (res.ok && data && data.status === 'refunded') {
        showPickupState('status-refunded', 'title-refunded', 'note-refunded', { warn: true });
        return;
      }
      if (res.ok && data && data.status === 'expired') {
        showPickupState('status-expired', 'title-expired', 'note-expired', { warn: true });
        return;
      }
      showPickupState('status-error', 'title-error', 'note-error', { warn: true, showRetry: true });
    } catch (e) {
      showPickupState('status-error', 'title-error', 'note-error', { warn: true, showRetry: true });
    }
  };

  if (orderId && pickupToken) {
    runPoll(0);
  }

  if (retryPollBtn) {
    retryPollBtn.addEventListener('click', () => {
      if (pollTimer) window.clearTimeout(pollTimer);
      runPoll(0);
    });
  }

  // 2. Receipt recovery mode (#recover)
  const setRecoverStatus = (msgName, isInfo) => {
    if (!recoverStatus) return;
    recoverStatus.textContent = msgText(msgName);
    recoverStatus.className = 'rform__status' + (isInfo ? ' rform__status--info' : '');
    recoverStatus.hidden = false;
  };

  if (recoverForm) {
    recoverForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!receiptInput || !emailInput || !recoverBtn) return;
      const receiptId = receiptInput.value.trim();
      const email = emailInput.value.trim();
      if (!/^(?:pay|mem)_[A-Za-z0-9_-]{4,80}$/.test(receiptId)) {
        setRecoverStatus('err-bad-receipt', false);
        receiptInput.focus();
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setRecoverStatus('err-bad-email', false);
        emailInput.focus();
        return;
      }

      if (recoverStatus) recoverStatus.hidden = true;
      const origLabel = recoverBtn.textContent;
      recoverBtn.disabled = true;
      recoverBtn.textContent = msgText('recover-checking') || 'Checking...';

      try {
        const res = await fetch(API_BASE + '/v1/checkout/recover-whop', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ receipt_id: receiptId, email }),
        });
        let data = null;
        try { data = await res.json(); } catch (err) { data = null; }

        if (res.ok && data && data.status === 'fulfilled' && data.claim_code) {
          showCodeResult(data);
        } else if (res.ok && data && data.status === 'already_used') {
          setRecoverStatus('err-already-used', true);
        } else if (res.status === 409) {
          setRecoverStatus('err-pending', true);
        } else if (res.status === 403 && data && data.error === 'order_refunded') {
          setRecoverStatus('err-refunded', false);
        } else if (res.status === 400 && data && data.error === 'use_payment_id_for_pack') {
          setRecoverStatus('err-use-pay-id', false);
        } else if (res.status === 429) {
          setRecoverStatus('err-rate-limited', false);
        } else if (res.status === 404) {
          setRecoverStatus('err-not-found', false);
        } else {
          setRecoverStatus('err-generic', false);
        }
      } catch (err) {
        setRecoverStatus('err-generic', false);
      } finally {
        recoverBtn.disabled = false;
        recoverBtn.textContent = origLabel;
      }
    });
  }
}

setupThanksPage();
