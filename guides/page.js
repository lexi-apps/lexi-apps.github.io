// /guides/ instant category & platform filter pills (DOM textContent only, 9-language data-msg templates).
import { setupDropdowns, setupMenu } from '/dropdowns.js';

setupMenu();
setupDropdowns();

function msgText(name) {
  const host = document.querySelector('[data-msg="' + name + '"]');
  if (!host) return '';
  const spans = Array.from(host.children).filter((c) => c.hasAttribute('data-lang'));
  if (!spans.length) return host.textContent.trim();
  const raw = (document.documentElement.lang || 'en').trim().toLowerCase();
  const want = raw.slice(0, 2);
  const hit = spans.find((s) => s.getAttribute('data-lang') === raw)
    || spans.find((s) => s.getAttribute('data-lang') === want)
    || spans[0];
  return hit ? hit.textContent.trim() : '';
}

function setupFilters() {
  const bar = document.querySelector('.gx-filters');
  if (!bar) return;
  const pills = Array.from(bar.querySelectorAll('.gx-pill[data-filter]'));
  const items = Array.from(document.querySelectorAll('.gx-list > li'));
  const sections = Array.from(document.querySelectorAll('.gx-sec'));
  const countEl = document.getElementById('gx-count');
  const emptyEl = document.getElementById('gx-empty');
  const jumps = Array.from(document.querySelectorAll('.gx-jump[href^="#"]'));
  const total = items.length;
  const validFilters = new Set(pills.map((p) => p.getAttribute('data-filter')));

  function matches(li, filterKey) {
    if (!filterKey || filterKey === 'all') return true;
    const sep = filterKey.indexOf(':');
    if (sep === -1) return true;
    const axis = filterKey.slice(0, sep);
    const val = filterKey.slice(sep + 1);
    const attr = axis === 'os' ? 'data-os' : 'data-cat';
    const raw = (li.getAttribute(attr) || '').trim();
    if (!raw) return false;
    return raw.split(/\s+/).includes(val);
  }

  let activeKey = 'all';
  function apply(filterKey, syncUrl) {
    const key = validFilters.has(filterKey) ? filterKey : 'all';
    activeKey = key;
    pills.forEach((pill) => {
      const on = pill.getAttribute('data-filter') === key;
      pill.classList.toggle('is-on', on);
      pill.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    let visible = 0;
    items.forEach((li) => {
      const show = matches(li, key);
      li.hidden = !show;
      if (show) visible += 1;
    });

    sections.forEach((sec) => {
      const lists = Array.from(sec.querySelectorAll('.gx-list'));
      let secHas = false;
      lists.forEach((ul) => {
        const listHas = Array.from(ul.children).some((li) => !li.hidden);
        const prev = ul.previousElementSibling;
        if (prev && prev.classList.contains('gx-sub')) {
          prev.hidden = !listHas;
        }
        ul.hidden = !listHas;
        if (listHas) secHas = true;
      });
      sec.hidden = !secHas;
    });

    if (emptyEl) emptyEl.hidden = visible > 0;
    if (countEl) {
      if (visible === 0) {
        const emptyTpl = msgText('count-empty');
        if (emptyTpl) countEl.textContent = emptyTpl;
      } else {
        const tpl = msgText('count-tpl');
        if (tpl) {
          countEl.textContent = tpl.replace('{x}', String(visible)).replace('{total}', String(total));
        }
      }
    }

    if (syncUrl && window.history && typeof window.history.replaceState === 'function') {
      const url = new URL(window.location.href);
      if (key === 'all') {
        url.searchParams.delete('filter');
      } else {
        url.searchParams.set('filter', key);
      }
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  }

  bar.addEventListener('click', (ev) => {
    const pill = ev.target.closest('.gx-pill[data-filter]');
    if (!pill) return;
    apply(pill.getAttribute('data-filter'), true);
  });

  jumps.forEach((a) => {
    a.addEventListener('click', () => {
      const targetId = (a.getAttribute('href') || '').slice(1);
      const sec = targetId ? document.getElementById(targetId) : null;
      if (sec && sec.hidden) apply('all', true);
    });
  });

  const initial = new URLSearchParams(window.location.search).get('filter') || 'all';
  apply(initial, false);

  if (typeof MutationObserver === 'function') {
    new MutationObserver(() => apply(activeKey, false)).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['lang'],
    });
  }
}

setupFilters();
