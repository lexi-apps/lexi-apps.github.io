// Site-wide Command Palette Search (/search.js).
// Zero external dependencies, pure DOM nodes only, root-relative URLs only.
// Loads /search-index/<lang>.json lazily on trigger hover/focus or open.

(() => {
  const MODAL_ID = 'lexi-search-modal';
  const LIST_ID = 'lexi-search-listbox';
  const MAX_RESULTS = 10;
  const CJK_CHAR_RE = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g;
  const LANG_PREFIX_RE = /^\/(tr|es|pt-br|ru|zh-hans|ja|ko|id|xx-ps)(?=\/|$)/;
  const COMBINING_RE = /[\u0300-\u036f]/g;
  const COMPACT_STRIP_RE = /[\s'’‘"“”\-_./:+()[\]{},;!?]+/g;
  const SEP_BETWEEN_RE = "['’\\-._/\\s]*";
  const TOKEN_SPLIT_RE = /[\s]+/;
  const REGEXP_ESC_RE = /[.*+?^${}()|[\]\\]/g;
  const BAD_HASH_RE = /[\s<>"]/;

  const CAT_ORDER = { app: 6, engine: 4, store: 3, guide: 2, help: 1, legal: 0 };

  const FALLBACK_UI = {
    label: 'Search',
    placeholder: 'Search guides, engines, features, or pages...',
    clear: 'Clear',
    close: 'Close',
    minHint: 'Type at least 3 characters to search',
    moreChars: 'Type {n} more characters for results...',
    countOne: '1 result',
    countMany: '{n} results',
    noResults: 'No results found for “{q}”',
    noResultsHint: 'Try another engine name or keyword:',
    popular: 'Popular searches',
    loadError: 'Search index could not be loaded.',
    retry: 'Retry',
    navHint: 'Navigate',
    openHint: 'Open',
    escHint: 'Close',
    allGuides: 'All 32 guides',
    download: 'Download',
    pricing: 'Pricing',
    cats: {
      app: 'App',
      engine: 'Engine',
      guide: 'Guide',
      store: 'Store',
      help: 'Help',
      legal: 'Legal',
    },
    chips: ['Android APK', "Ren'Py", 'RPG Maker', 'Unity', 'Steam Deck', 'Live OCR', 'Ollama', 'Pricing'],
  };

  function foldChar(ch) {
    switch (ch) {
      case 'İ': case 'I': case 'ı': case 'i': return 'i';
      case 'Ş': case 'ş': return 's';
      case 'Ğ': case 'ğ': return 'g';
      case 'Ü': case 'ü': return 'u';
      case 'Ö': case 'ö': return 'o';
      case 'Ç': case 'ç': return 'c';
      case 'Ё': case 'ё': return 'е'; // Cyrillic е (U+0435), not Latin e
      default: {
        const lower = ch.toLowerCase();
        const cleaned = lower.normalize('NFD').replace(COMBINING_RE, '').normalize('NFC');
        return cleaned || lower;
      }
    }
  }

  function foldText(str) {
    const s = String(str || '');
    let out = '';
    for (const ch of s) out += foldChar(ch);
    return out;
  }

  function compactText(str) {
    return foldText(str).replace(COMPACT_STRIP_RE, '');
  }

  // Build folded string plus original UTF-16 [start, end] span for each folded code unit.
  function foldWithMap(str) {
    const s = String(str || '');
    let folded = '';
    const starts = [];
    const ends = [];
    let offset = 0;
    for (const ch of s) {
      const len = ch.length;
      const f = foldChar(ch);
      for (let i = 0; i < f.length; i += 1) {
        folded += f[i];
        starts.push(offset);
        ends.push(offset + len);
      }
      offset += len;
    }
    return { folded, starts, ends };
  }

  // Fast bounded Optimal String Alignment distance <= 1 (handles 1 typo or adjacent swap).
  function isWithinEdit1(a, b) {
    const la = a.length;
    const lb = b.length;
    if (a === b) return true;
    const diff = la - lb;
    if (diff > 1 || diff < -1) return false;
    let i = 0;
    let j = 0;
    if (diff === 0) {
      while (i < la && a[i] === b[i]) i += 1;
      if (i === la) return true;
      // Adjacent transposition check (e.g. unrela -> unreal, renyp -> renpy)
      if (i + 1 < la && a[i] === b[i + 1] && a[i + 1] === b[i]) {
        i += 2;
        while (i < la && a[i] === b[i]) i += 1;
        return i === la;
      }
      // Single substitution check
      i += 1;
      while (i < la && a[i] === b[i]) i += 1;
      return i === la;
    }
    // Insertion / deletion of 1 character (e.g. olama -> ollama)
    const shorter = diff < 0 ? a : b;
    const longer = diff < 0 ? b : a;
    while (i < shorter.length && j < longer.length) {
      if (shorter[i] === longer[j]) {
        i += 1;
        j += 1;
      } else {
        if (j > i) return false;
        j += 1;
      }
    }
    return true;
  }

  function isSafeUrl(u) {
    return typeof u === 'string' && u.startsWith('/') && !u.startsWith('//') && !/[\s<>"\\]/.test(u);
  }

  function safeResultHref(u, anchor) {
    if (!isSafeUrl(u)) return '/';
    if (typeof anchor !== 'string' || !anchor || BAD_HASH_RE.test(anchor)) return u;
    const base = u.split('#')[0];
    return `${base}#${encodeURIComponent(anchor)}`;
  }

  function requiredChars(trimmed, indexData) {
    const min = (indexData && Number(indexData.minChars) > 0) ? Number(indexData.minChars) : 3;
    const cjkMin = (indexData && Number(indexData.cjkMinChars) > 0) ? Number(indexData.cjkMinChars) : 0;
    if (cjkMin > 0) {
      const hits = trimmed.match(CJK_CHAR_RE);
      if (hits && hits.length >= cjkMin) return cjkMin;
    }
    return min;
  }

  function tokenizeWords(folded) {
    return folded.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  }

  function prepareItems(items) {
    if (!Array.isArray(items)) return [];
    const out = [];
    for (const raw of items) {
      if (!raw || !isSafeUrl(raw.u) || typeof raw.t !== 'string') continue;
      const t = raw.t;
      const d = typeof raw.d === 'string' ? raw.d : '';
      const c = typeof raw.c === 'string' ? raw.c : 'guide';
      const a = typeof raw.a === 'string' ? raw.a : '';
      const k = typeof raw.k === 'string' ? raw.k : '';
      const headings = Array.isArray(raw.h)
        ? raw.h
          .filter((pair) => Array.isArray(pair) && typeof pair[0] === 'string' && pair[0].trim())
          .map((pair) => {
            const ht = pair[0].trim();
            const ha = typeof pair[1] === 'string' ? pair[1].trim() : '';
            const hf = foldText(ht);
            return { text: ht, anchor: ha, folded: hf, compact: hf.replace(COMPACT_STRIP_RE, ''), words: tokenizeWords(hf) };
          })
        : [];
      const tf = foldText(t);
      const df = foldText(d);
      const af = foldText(a);
      const kf = foldText(k);
      const uf = foldText(raw.u.replace(LANG_PREFIX_RE, '').replace(/\//g, ' '));
      out.push({
        u: raw.u,
        t,
        d,
        c,
        tf,
        tc: tf.replace(COMPACT_STRIP_RE, ''),
        tw: tokenizeWords(tf),
        df,
        dc: df.replace(COMPACT_STRIP_RE, ''),
        dw: tokenizeWords(df),
        af,
        ac: af.replace(COMPACT_STRIP_RE, ''),
        aw: tokenizeWords(af),
        kf,
        kc: kf.replace(COMPACT_STRIP_RE, ''),
        kw: tokenizeWords(kf),
        uf,
        uc: uf.replace(COMPACT_STRIP_RE, ''),
        uw: tokenizeWords(uf),
        headings,
      });
    }
    return out;
  }

  function matchWordsScore(words, tok, exactPts, prefixPts, fuzzyPts, allowFuzzy) {
    let best = 0;
    for (let i = 0; i < words.length; i += 1) {
      const w = words[i];
      if (w === tok) return exactPts;
      if (w.startsWith(tok)) {
        if (prefixPts > best) best = prefixPts;
      } else if (allowFuzzy && w.length >= 4 && isWithinEdit1(tok, w)) {
        if (fuzzyPts > best) best = fuzzyPts;
      }
    }
    return best;
  }

  function scoreToken(item, tok, tokCompact, headingHits) {
    const allowFuzzy = tok.length >= 4 && !/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(tok);
    let titlePts = matchWordsScore(item.tw, tok, 42, 30, 12, allowFuzzy);
    if (titlePts < 20 && (item.tf.includes(tok) || (tokCompact.length >= 2 && item.tc.includes(tokCompact)))) {
      titlePts = 20;
    }

    let urlPts = matchWordsScore(item.uw, tok, 24, 18, 9, allowFuzzy);
    if (urlPts < 16 && (item.uf.includes(tok) || (tokCompact.length >= 3 && item.uc.includes(tokCompact)))) {
      urlPts = 16;
    }

    let headBest = 0;
    for (let i = 0; i < item.headings.length; i += 1) {
      const h = item.headings[i];
      let hp = matchWordsScore(h.words, tok, 28, 22, 9, allowFuzzy);
      if (hp < 15 && (h.folded.includes(tok) || (tokCompact.length >= 2 && h.compact.includes(tokCompact)))) {
        hp = 15;
      }
      if (hp > 0) {
        headingHits[i] = (headingHits[i] || 0) + hp;
        if (hp > headBest) headBest = hp;
      }
    }

    let aliasPts = 0;
    if (item.af) {
      aliasPts = matchWordsScore(item.aw, tok, 45, 34, 14, allowFuzzy);
      if (aliasPts < 26 && (item.af.includes(tok) || (tokCompact.length >= 2 && item.ac.includes(tokCompact)))) {
        aliasPts = 26;
      }
    }

    let keyPts = matchWordsScore(item.kw, tok, 22, 16, 6, allowFuzzy);
    if (keyPts < 10 && (item.kf.includes(tok) || (tokCompact.length >= 2 && item.kc.includes(tokCompact)))) {
      keyPts = 10;
    }

    let descPts = matchWordsScore(item.dw, tok, 10, 8, 3, allowFuzzy);
    if (descPts < 6 && (item.df.includes(tok) || (tokCompact.length >= 3 && item.dc.includes(tokCompact)))) {
      descPts = 6;
    }

    const total = titlePts + aliasPts + urlPts + headBest + keyPts + descPts;
    return { total, titlePts, headBest };
  }

  function searchItems(prepared, query, limit = MAX_RESULTS) {
    const qRaw = String(query || '').trim();
    if (!qRaw) return [];
    const qFold = foldText(qRaw);
    const qCompact = qFold.replace(COMPACT_STRIP_RE, '');
    const tokens = qFold.split(TOKEN_SPLIT_RE).filter(Boolean);
    if (!tokens.length) return [];

    const results = [];
    for (let i = 0; i < prepared.length; i += 1) {
      const item = prepared[i];
      const headingHits = Object.create(null);
      let matchedAll = true;
      let score = 0;
      let titleTotal = 0;
      let headTotal = 0;

      for (let t = 0; t < tokens.length; t += 1) {
        const tok = tokens[t];
        const tokC = tok.replace(COMPACT_STRIP_RE, '');
        const s = scoreToken(item, tok, tokC, headingHits);
        if (s.total <= 0) {
          matchedAll = false;
          break;
        }
        score += s.total;
        titleTotal += s.titlePts;
        headTotal += s.headBest;
      }
      if (!matchedAll) continue;

      if (item.tf === qFold || (qCompact && item.tc === qCompact)) score += 220;
      else if (item.tf.startsWith(qFold) || (qCompact.length >= 2 && item.tc.startsWith(qCompact))) score += 140;
      else if (item.tf.includes(qFold) || (qCompact.length >= 3 && item.tc.includes(qCompact))) score += 95;

      if (item.af && (item.af.includes(qFold) || (qCompact.length >= 3 && item.ac.includes(qCompact)))) score += 105;

      if (item.uf.includes(qFold) || (qCompact.length >= 3 && item.uc.includes(qCompact))) score += 65;

      let bestHead = null;
      let bestHeadScore = 0;
      for (const idxKey of Object.keys(headingHits)) {
        const idx = Number(idxKey);
        const hs = headingHits[idxKey];
        if (hs > bestHeadScore) {
          bestHeadScore = hs;
          bestHead = item.headings[idx];
        }
      }

      score += CAT_ORDER[item.c] || 0;

      const showHead = !!(
        bestHead
        && bestHead.anchor
        && bestHead.folded !== item.tf
        && (headTotal > titleTotal || !item.tf.includes(qFold))
      );
      results.push({
        u: item.u,
        t: item.t,
        d: item.d,
        c: item.c,
        score,
        heading: showHead ? bestHead.text : '',
        anchor: showHead ? bestHead.anchor : '',
      });
    }

    results.sort((a, b) => (b.score - a.score) || a.t.localeCompare(b.t));
    return results.slice(0, limit);
  }

  function highlightRanges(text, query) {
    const src = String(text || '');
    if (!src || !query) return [];
    const tokens = foldText(query).split(TOKEN_SPLIT_RE).filter(Boolean);
    if (!tokens.length) return [];
    const { folded, starts, ends } = foldWithMap(src);
    if (!folded) return [];

    const ranges = [];
    for (const rawTok of tokens) {
      if (rawTok.length < 2) continue;
      let foundDirect = false;
      let pos = 0;
      while (pos < folded.length) {
        const idx = folded.indexOf(rawTok, pos);
        if (idx === -1) break;
        foundDirect = true;
        ranges.push([starts[idx], ends[idx + rawTok.length - 1]]);
        pos = idx + rawTok.length;
      }
      if (!foundDirect) {
        const c = rawTok.replace(COMPACT_STRIP_RE, '');
        if (c.length >= 2 && c.length <= 24) {
          const pattern = c.split('').map((ch) => ch.replace(REGEXP_ESC_RE, '\\$&')).join(SEP_BETWEEN_RE);
          try {
            const rx = new RegExp(pattern, 'g');
            let m;
            let guard = 0;
            while ((m = rx.exec(folded)) !== null && guard < 12) {
              if (!m[0]) break;
              ranges.push([starts[m.index], ends[m.index + m[0].length - 1]]);
              guard += 1;
            }
          } catch (err) { /* ignore regex edge case */ }
        }
      }
    }
    if (!ranges.length) return [];
    ranges.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const merged = [ranges[0]];
    for (let i = 1; i < ranges.length; i += 1) {
      const prev = merged[merged.length - 1];
      const cur = ranges[i];
      if (cur[0] <= prev[1]) prev[1] = Math.max(prev[1], cur[1]);
      else merged.push(cur);
    }
    return merged;
  }

  // Expose pure helpers as read-only for automated verification without touching DOM.
  try {
    Object.defineProperty(globalThis, '__LEXI_SEARCH_CORE__', {
      value: Object.freeze({ foldText, compactText, isWithinEdit1, requiredChars, prepareItems, searchItems, highlightRanges, isSafeUrl, safeResultHref }),
      configurable: false,
      enumerable: false,
      writable: false,
    });
  } catch (err) { /* ignore if already defined */ }

  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return;

  function detectLang() {
    if (document.querySelector('[data-kose-404]')) {
      const m = String(location.pathname || '').match(LANG_PREFIX_RE);
      if (m) return m[1];
    }
    return (document.documentElement.lang || 'en').toLowerCase() || 'en';
  }

  function langPrefix(lang) {
    return lang === 'en' ? '' : `/${lang}`;
  }

  function isApplePlatform() {
    try {
      if (navigator.userAgentData && navigator.userAgentData.platform) {
        return /mac|ios|iphone|ipad/i.test(navigator.userAgentData.platform);
      }
    } catch (err) { /* ignore */ }
    return /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
  }

  function isEditableTarget(el) {
    if (!el || typeof el !== 'object') return false;
    const tag = String(el.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (el.isContentEditable) return true;
    return !!(el.closest && el.closest('[contenteditable="true"], [contenteditable=""]'));
  }

  function el(tag, className, attrs) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v !== null && v !== undefined) node.setAttribute(k, String(v));
      }
    }
    return node;
  }

  function svgEl(tag, attrs, parent) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function makeSearchIcon(className, size) {
    const s = svgEl('svg', {
      class: className,
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
    });
    svgEl('circle', { cx: '11', cy: '11', r: '7.5' }, s);
    svgEl('path', { d: 'm20 20-3.8-3.8' }, s);
    return s;
  }

  function appendHighlighted(parent, text, query) {
    const src = String(text || '');
    const ranges = highlightRanges(src, query);
    if (!ranges.length) {
      parent.appendChild(document.createTextNode(src));
      return;
    }
    let cursor = 0;
    for (const [s, e] of ranges) {
      if (s > cursor) parent.appendChild(document.createTextNode(src.slice(cursor, s)));
      const mark = el('mark', 'smodal__hl');
      mark.appendChild(document.createTextNode(src.slice(s, e)));
      parent.appendChild(mark);
      cursor = e;
    }
    if (cursor < src.length) parent.appendChild(document.createTextNode(src.slice(cursor)));
  }

  const indexCache = new Map();
  let lang = detectLang();
  let indexData = null;
  let prepared = [];
  let loadState = 'idle'; // idle | loading | ready | error
  let modal = null;
  let panel = null;
  let input = null;
  let clearBtn = null;
  let closeBtn = null;
  let closeMobEl = null;
  let body = null;
  let statusEl = null;
  let footerEl = null;
  let navHintEl = null;
  let openHintEl = null;
  let escHintEl = null;
  let isOpen = false;
  let activeIndex = -1;
  let optionEls = [];
  let returnFocusEl = null;
  let apple = isApplePlatform();

  function getUI() {
    const u = indexData && indexData.ui && typeof indexData.ui === 'object' ? indexData.ui : null;
    if (!u) return FALLBACK_UI;
    return {
      ...FALLBACK_UI,
      ...u,
      cats: { ...FALLBACK_UI.cats, ...(u.cats || {}) },
      chips: Array.isArray(u.chips) && u.chips.length ? u.chips : FALLBACK_UI.chips,
    };
  }

  function getTrigger() {
    return document.querySelector('.top__search');
  }

  function syncTriggerAttrs() {
    const btn = getTrigger();
    if (!btn) return;
    btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    if (modal) btn.setAttribute('aria-controls', MODAL_ID);
    const kbd = btn.querySelector('.top__search-k');
    if (kbd) kbd.textContent = apple ? '⌘K' : 'Ctrl K';
  }

  function applyUIStrings() {
    if (!modal) return;
    const ui = getUI();
    modal.setAttribute('aria-label', ui.label);
    input.setAttribute('placeholder', ui.placeholder);
    input.setAttribute('aria-label', ui.label);
    clearBtn.setAttribute('aria-label', ui.clear);
    clearBtn.title = ui.clear;
    closeBtn.setAttribute('aria-label', ui.close);
    closeBtn.title = ui.close;
    if (closeMobEl) closeMobEl.textContent = ui.close;
    navHintEl.textContent = ui.navHint;
    openHintEl.textContent = ui.openHint;
    escHintEl.textContent = ui.escHint;
  }

  function loadIndex(targetLang) {
    if (indexCache.has(targetLang)) return indexCache.get(targetLang);
    loadState = 'loading';
    const url = `/search-index/${encodeURIComponent(targetLang)}.json`;
    const p = fetch(url, { credentials: 'same-origin' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (!data || !Array.isArray(data.items)) throw new Error('Invalid search index');
        indexData = data;
        prepared = prepareItems(data.items);
        loadState = 'ready';
        if (modal) {
          applyUIStrings();
          if (isOpen) render();
        }
        return data;
      })
      .catch((err) => {
        indexCache.delete(targetLang);
        if (targetLang === lang) {
          loadState = 'error';
          if (isOpen) render();
        }
        throw err;
      });
    indexCache.set(targetLang, p);
    return p;
  }

  function setActive(nextIdx, scrollIntoView) {
    if (!optionEls.length) {
      activeIndex = -1;
      input.removeAttribute('aria-activedescendant');
      return;
    }
    const clamped = ((nextIdx % optionEls.length) + optionEls.length) % optionEls.length;
    if (activeIndex >= 0 && optionEls[activeIndex]) {
      optionEls[activeIndex].setAttribute('aria-selected', 'false');
      optionEls[activeIndex].classList.remove('is-active');
    }
    activeIndex = clamped;
    const node = optionEls[activeIndex];
    node.setAttribute('aria-selected', 'true');
    node.classList.add('is-active');
    input.setAttribute('aria-activedescendant', node.id);
    if (scrollIntoView && node.scrollIntoView) {
      node.scrollIntoView({ block: 'nearest' });
    }
  }

  function makeChipRow(chips) {
    const row = el('div', 'smodal__chips');
    for (const chip of chips) {
      const btn = el('button', 'smodal__chip', { type: 'button' });
      btn.textContent = chip;
      btn.addEventListener('click', () => {
        input.value = chip;
        input.focus({ preventScroll: true });
        render();
      });
      row.appendChild(btn);
    }
    return row;
  }

  function renderEmptyState(ui) {
    const wrap = el('div', 'smodal__state');
    const hint = el('p', 'smodal__hint');
    hint.textContent = ui.minHint;
    wrap.appendChild(hint);

    const popHead = el('p', 'smodal__eyebrow');
    popHead.textContent = ui.popular;
    wrap.appendChild(popHead);
    wrap.appendChild(makeChipRow(ui.chips));

    const prefix = langPrefix(lang);
    const quick = el('nav', 'smodal__quick', { 'aria-label': ui.label });
    const links = [
      [`${prefix}/guides/`, ui.allGuides],
      [`${prefix}/download/`, ui.download],
      [`${prefix}/store/`, ui.pricing],
    ];
    for (const [href, label] of links) {
      const a = el('a', 'smodal__quick-a', { href });
      const span = el('span');
      span.textContent = label;
      const arr = el('span', 'smodal__arr', { 'aria-hidden': 'true' });
      arr.textContent = '→';
      a.appendChild(span);
      a.appendChild(arr);
      a.addEventListener('click', () => close(false));
      quick.appendChild(a);
    }
    wrap.appendChild(quick);
    body.appendChild(wrap);
    statusEl.textContent = ui.minHint;
  }

  function renderMinCharsState(ui, curChars, req) {
    const wrap = el('div', 'smodal__state smodal__state--gate');
    const dots = el('div', 'smodal__dots', { 'aria-hidden': 'true' });
    for (let i = 0; i < req; i += 1) {
      dots.appendChild(el('i', i < curChars ? 'smodal__dot is-on' : 'smodal__dot'));
    }
    wrap.appendChild(dots);
    const rem = Math.max(1, req - curChars);
    const msg = String(ui.moreChars || '').replace('{n}', String(rem));
    const hint = el('p', 'smodal__hint');
    hint.textContent = msg;
    wrap.appendChild(hint);
    body.appendChild(wrap);
    statusEl.textContent = msg;
  }

  function renderErrorState(ui) {
    const wrap = el('div', 'smodal__state smodal__state--gate');
    const msg = el('p', 'smodal__hint smodal__hint--err');
    msg.textContent = ui.loadError;
    wrap.appendChild(msg);
    const retry = el('button', 'smodal__retry', { type: 'button' });
    retry.textContent = ui.retry;
    retry.addEventListener('click', () => {
      loadIndex(lang).catch(() => {});
      render();
      input.focus({ preventScroll: true });
    });
    wrap.appendChild(retry);
    body.appendChild(wrap);
    statusEl.textContent = ui.loadError;
  }

  function renderLoadingState() {
    const wrap = el('div', 'smodal__state smodal__state--gate');
    const dots = el('div', 'smodal__dots smodal__dots--pulse', { 'aria-hidden': 'true' });
    for (let i = 0; i < 3; i += 1) dots.appendChild(el('i', 'smodal__dot is-on'));
    wrap.appendChild(dots);
    body.appendChild(wrap);
  }

  function render() {
    if (!modal) return;
    const ui = getUI();
    const raw = input.value;
    const trimmed = raw.trim();
    clearBtn.hidden = !raw.length;
    body.textContent = '';
    optionEls = [];
    activeIndex = -1;
    input.removeAttribute('aria-activedescendant');

    if (!trimmed) {
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-controls');
      renderEmptyState(ui);
      return;
    }

    const req = requiredChars(trimmed, indexData);
    const curChars = Array.from(trimmed).length;
    if (curChars < req) {
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-controls');
      renderMinCharsState(ui, curChars, req);
      return;
    }

    if (loadState === 'error') {
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-controls');
      renderErrorState(ui);
      return;
    }
    if (loadState !== 'ready') {
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-controls');
      renderLoadingState();
      if (loadState === 'idle') loadIndex(lang).catch(() => {});
      return;
    }

    const hits = searchItems(prepared, trimmed, MAX_RESULTS);
    if (!hits.length) {
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-controls');
      const wrap = el('div', 'smodal__state smodal__state--empty');
      const title = el('p', 'smodal__nores');
      title.textContent = String(ui.noResults || '').replace('{q}', trimmed);
      wrap.appendChild(title);
      const sub = el('p', 'smodal__hint');
      sub.textContent = ui.noResultsHint;
      wrap.appendChild(sub);
      wrap.appendChild(makeChipRow(ui.chips));
      body.appendChild(wrap);
      statusEl.textContent = title.textContent;
      return;
    }

    const countText = hits.length === 1
      ? ui.countOne
      : String(ui.countMany || '{n}').replace('{n}', String(hits.length));
    const head = el('div', 'smodal__res-head');
    const countNode = el('span', 'smodal__status');
    countNode.textContent = countText;
    head.appendChild(countNode);
    body.appendChild(head);

    const list = el('div', 'smodal__list', { id: LIST_ID, role: 'listbox', 'aria-label': ui.label });
    hits.forEach((hit, idx) => {
      const href = safeResultHref(hit.u, hit.anchor);
      const itemEl = el('a', 'smodal__item', {
        id: `${LIST_ID}-opt-${idx}`,
        role: 'option',
        href,
        'aria-selected': 'false',
      });
      itemEl.dataset.cat = hit.c;

      const main = el('span', 'smodal__item-main');
      const meta = el('span', 'smodal__item-meta');
      const cat = el('span', `smodal__cat smodal__cat--${hit.c}`);
      cat.textContent = ui.cats[hit.c] || hit.c;
      meta.appendChild(cat);
      if (hit.heading) {
        const sec = el('span', 'smodal__sec');
        sec.textContent = `#${hit.heading.trim().replace(/[.。]+$/, '')}`;
        meta.appendChild(sec);
      }
      main.appendChild(meta);

      const titleEl = el('span', 'smodal__item-t');
      appendHighlighted(titleEl, hit.t, trimmed);
      main.appendChild(titleEl);

      if (hit.d) {
        const descEl = el('span', 'smodal__item-d');
        appendHighlighted(descEl, hit.d, trimmed);
        main.appendChild(descEl);
      }

      const arr = el('span', 'smodal__item-arr', { 'aria-hidden': 'true' });
      arr.textContent = '→';

      itemEl.appendChild(main);
      itemEl.appendChild(arr);

      itemEl.addEventListener('pointermove', () => {
        if (activeIndex !== idx) setActive(idx, false);
      });
      itemEl.addEventListener('click', () => close(false));

      list.appendChild(itemEl);
      optionEls.push(itemEl);
    });

    body.appendChild(list);
    input.setAttribute('aria-controls', LIST_ID);
    input.setAttribute('aria-expanded', 'true');
    setActive(0, false);
    statusEl.textContent = countText;
  }

  function makeFootHint(keys, labelEl) {
    const item = el('span', 'smodal__fhint');
    for (const k of keys) {
      const kbd = el('kbd');
      kbd.textContent = k;
      item.appendChild(kbd);
    }
    item.appendChild(labelEl);
    return item;
  }

  function ensureModal() {
    if (modal) return;
    modal = el('div', 'smodal', {
      id: MODAL_ID,
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': FALLBACK_UI.label,
      'data-lenis-prevent': '',
      hidden: '',
    });

    const backdrop = el('div', 'smodal__backdrop', { 'aria-hidden': 'true' });
    backdrop.addEventListener('click', () => close(true));

    panel = el('div', 'smodal__panel');

    const head = el('div', 'smodal__head');
    head.appendChild(makeSearchIcon('smodal__ic', 18));

    input = el('input', 'smodal__input', {
      type: 'search',
      autocomplete: 'off',
      autocorrect: 'off',
      autocapitalize: 'off',
      spellcheck: 'false',
      role: 'combobox',
      'aria-autocomplete': 'list',
      'aria-expanded': 'false',
      enterkeyhint: 'go',
    });
    input.addEventListener('input', render);
    input.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      if (e.key === 'ArrowDown') {
        if (!optionEls.length) return;
        e.preventDefault();
        setActive(activeIndex + 1, true);
      } else if (e.key === 'ArrowUp') {
        if (!optionEls.length) return;
        e.preventDefault();
        setActive(activeIndex - 1, true);
      } else if (e.key === 'Home' && optionEls.length && input.selectionStart === 0 && input.selectionEnd === 0) {
        e.preventDefault();
        setActive(0, true);
      } else if (e.key === 'End' && optionEls.length && input.selectionStart === input.value.length) {
        e.preventDefault();
        setActive(optionEls.length - 1, true);
      } else if (e.key === 'Enter' && activeIndex >= 0 && optionEls[activeIndex]) {
        e.preventDefault();
        const targetHref = optionEls[activeIndex].getAttribute('href');
        if (targetHref && isSafeUrl(targetHref.split('#')[0])) {
          close(false);
          location.assign(targetHref);
        }
      }
    });
    head.appendChild(input);

    clearBtn = el('button', 'smodal__clear', { type: 'button', hidden: '' });
    clearBtn.textContent = '×';
    clearBtn.addEventListener('click', () => {
      input.value = '';
      render();
      input.focus({ preventScroll: true });
    });
    head.appendChild(clearBtn);

    closeBtn = el('button', 'smodal__close', { type: 'button' });
    const closeDesk = el('span', 'smodal__close-d', { 'aria-hidden': 'true' });
    closeDesk.textContent = 'Esc';
    closeMobEl = el('span', 'smodal__close-m', { 'aria-hidden': 'true' });
    closeMobEl.textContent = FALLBACK_UI.close;
    closeBtn.appendChild(closeDesk);
    closeBtn.appendChild(closeMobEl);
    closeBtn.addEventListener('click', () => close(true));
    head.appendChild(closeBtn);

    body = el('div', 'smodal__body', { 'data-lenis-prevent': '' });

    statusEl = el('div', 'vh', { 'aria-live': 'polite', 'aria-atomic': 'true' });

    footerEl = el('div', 'smodal__foot');
    navHintEl = el('span');
    openHintEl = el('span');
    escHintEl = el('span');
    footerEl.appendChild(makeFootHint(['↑', '↓'], navHintEl));
    footerEl.appendChild(makeFootHint(['↵'], openHintEl));
    footerEl.appendChild(makeFootHint(['Esc'], escHintEl));

    panel.appendChild(head);
    panel.appendChild(body);
    panel.appendChild(footerEl);
    panel.appendChild(statusEl);

    modal.appendChild(backdrop);
    modal.appendChild(panel);
    document.body.appendChild(modal);

    applyUIStrings();
    syncTriggerAttrs();
  }

  function getFocusableInPanel() {
    if (!panel) return [];
    return Array.from(panel.querySelectorAll('a[href], button:not([disabled]):not([hidden]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'))
      .filter((node) => !node.hidden && node.getClientRects().length > 0);
  }

  function closeMobileMenuIfOpen() {
    if (!document.documentElement.classList.contains('menu-open')) return;
    const menuBtn = document.querySelector('.top .menu-btn, .burger');
    if (menuBtn && typeof menuBtn.click === 'function') menuBtn.click();
  }

  function open(opts) {
    if (isOpen) {
      if (input) input.focus({ preventScroll: true });
      return;
    }
    lang = detectLang();
    returnFocusEl = getTrigger() || document.activeElement;
    closeMobileMenuIfOpen();
    ensureModal();
    isOpen = true;
    modal.hidden = false;
    document.documentElement.classList.add('search-open');
    syncTriggerAttrs();
    // Force layout frame so CSS entrance animation runs cleanly from initial transform
    void panel.offsetWidth;
    modal.classList.add('is-open');
    if (loadState === 'idle') loadIndex(lang).catch(() => {});
    render();
    const focusInput = () => {
      if (isOpen && input) input.focus({ preventScroll: true });
    };
    if (opts && opts.deferFocus && typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(focusInput);
    } else {
      focusInput();
    }
  }

  function close(restoreFocus) {
    if (!isOpen || !modal) return;
    isOpen = false;
    modal.classList.remove('is-open');
    modal.hidden = true;
    document.documentElement.classList.remove('search-open');
    syncTriggerAttrs();
    if (restoreFocus) {
      const target = getTrigger() || returnFocusEl;
      if (target && typeof target.focus === 'function') {
        target.focus({ preventScroll: true });
      }
    }
  }

  function onGlobalKeyDown(e) {
    if (e.isComposing) return;
    if (isOpen) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close(true);
        return;
      }
      if (e.key === 'Tab') {
        const list = getFocusableInPanel();
        if (!list.length) return;
        const idx = list.indexOf(document.activeElement);
        if (e.shiftKey && idx <= 0) {
          e.preventDefault();
          e.stopPropagation();
          list[list.length - 1].focus();
        } else if (!e.shiftKey && (idx === -1 || idx === list.length - 1)) {
          e.preventDefault();
          e.stopPropagation();
          list[0].focus();
        }
      }
      return;
    }

    const key = String(e.key || '').toLowerCase();
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && key === 'k') {
      e.preventDefault();
      open();
      return;
    }
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && !isEditableTarget(e.target)) {
      e.preventDefault();
      e.stopPropagation();
      // Defer focus past this keydown/beforeinput cycle so '/' is never typed into the newly opened input.
      open({ deferFocus: true });
    }
  }

  function init() {
    if (document.documentElement.dataset && document.documentElement.dataset.searchReady === '1') return;
    if (document.documentElement.dataset) document.documentElement.dataset.searchReady = '1';
    lang = detectLang();
    apple = isApplePlatform();

    const prefetch = () => {
      if (loadState === 'idle') loadIndex(lang).catch(() => {});
    };

    document.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('.top__search') : null;
      if (!btn) return;
      e.preventDefault();
      open();
    });
    document.addEventListener('pointerenter', (e) => {
      if (e.target && e.target.closest && e.target.closest('.top__search')) prefetch();
    }, true);
    document.addEventListener('focus', (e) => {
      if (e.target && e.target.closest && e.target.closest('.top__search')) prefetch();
    }, true);
    document.addEventListener('keydown', onGlobalKeyDown, true);

    syncTriggerAttrs();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
