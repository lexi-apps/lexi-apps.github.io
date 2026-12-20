// Game Engine & Translation Method Finder — 100% local filename matching (no uploads, filename-only, DOM textContent/createElement).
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

const LOCALE_PREFIX_RE = /^\/(tr|es|pt-br|ru|zh-hans|ja|ko|id|xx-ps)(?=\/|$)/i;
const KNOWN_LANG_CODES = new Set(['tr', 'es', 'pt-br', 'ru', 'zh-hans', 'ja', 'ko', 'id', 'xx-ps']);

function getLangPrefix() {
  const pathname = (typeof location !== 'undefined' && location.pathname) ? String(location.pathname) : '';
  const pathMatch = pathname.match(LOCALE_PREFIX_RE);
  if (pathMatch) return '/' + pathMatch[1].toLowerCase();
  const lang = (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang)
    ? String(document.documentElement.lang).trim().toLowerCase()
    : 'en';
  if (!lang || lang === 'en' || !KNOWN_LANG_CODES.has(lang)) return '';
  return '/' + lang;
}

function localizePath(path) {
  if (!path || typeof path !== 'string' || path.charAt(0) !== '/' || path.startsWith('//')) return path;
  if (LOCALE_PREFIX_RE.test(path)) return path;
  const prefix = getLangPrefix();
  return prefix ? prefix + path : path;
}

function getDlHref(platform) {
  const el = document.querySelector('[data-dl-src="' + platform + '"]');
  const href = el ? el.getAttribute('href') : '';
  return localizePath(href || '/download/');
}

// Ordered specifically so anti-cheat/online, Android APK, and specific engine markers beat generic names.
const ENGINES = {
  'encrypted-online': {
    nameKey: 'eng-online-name',
    methodKey: 'method-ocr',
    summaryKey: 'eng-online-sum',
    platWinKey: 'plat-win-ocr',
    platLinKey: 'plat-lin-ocr',
    platAndKey: 'plat-and-ocr',
    guideHref: '/live-ocr-image-studio-guide/',
    guideLabelKey: 'btn-guide-ocr',
    tipKey: 'eng-online-tip',
    links: [
      { href: '/live-ocr-image-studio-guide/', labelKey: 'lnk-live-ocr' },
      { href: '/android-game-translation-guide/', labelKey: 'lnk-android-guide' },
    ],
  },
  'renpy': {
    nameKey: 'eng-renpy-name',
    methodKey: 'method-patch',
    summaryKey: 'eng-renpy-sum',
    platWinKey: 'plat-win-patch',
    platLinKey: 'plat-lin-patch',
    platAndKey: 'plat-and-repack',
    guideHref: '/renpy-translation-guide/',
    guideLabelKey: 'btn-guide-engine',
    tipKey: 'eng-renpy-tip',
    links: [
      { href: '/joiplay-android-translation-guide/', labelKey: 'lnk-joiplay' },
      { href: '/android-game-translation-guide/', labelKey: 'lnk-android-guide' },
    ],
  },
  'rpgm-mv-mz': {
    nameKey: 'eng-rpgmmvmz-name',
    methodKey: 'method-patch',
    summaryKey: 'eng-rpgmmvmz-sum',
    platWinKey: 'plat-win-patch',
    platLinKey: 'plat-lin-patch',
    platAndKey: 'plat-and-repack',
    guideHref: '/rpg-maker-translation-guide/',
    guideLabelKey: 'btn-guide-engine',
    tipKey: 'eng-rpgmmvmz-tip',
    links: [
      { href: '/rpg-maker-playtest-helper-guide/', labelKey: 'lnk-f10-helper' },
      { href: '/joiplay-android-translation-guide/', labelKey: 'lnk-joiplay' },
    ],
  },
  'rpgm-classic': {
    nameKey: 'eng-rpgmclassic-name',
    methodKey: 'method-patch',
    summaryKey: 'eng-rpgmclassic-sum',
    platWinKey: 'plat-win-patch',
    platLinKey: 'plat-lin-patch',
    platAndKey: 'plat-and-ocr',
    guideHref: '/rpg-maker-translation-guide/',
    guideLabelKey: 'btn-guide-engine',
    tipKey: 'eng-rpgmclassic-tip',
    links: [
      { href: '/supported-engines/', labelKey: 'lnk-supported' },
      { href: '/live-ocr-image-studio-guide/', labelKey: 'lnk-live-ocr' },
    ],
  },
  'unity-il2cpp': {
    nameKey: 'eng-unity-il2cpp-name',
    methodKey: 'method-bridge-unity',
    summaryKey: 'eng-unity-il2cpp-sum',
    platWinKey: 'plat-win-bridge',
    platLinKey: 'plat-lin-bridge',
    platAndKey: 'plat-and-ocr',
    guideHref: '/unity-translation-guide/',
    guideLabelKey: 'btn-guide-engine',
    tipKey: 'eng-unity-il2cpp-tip',
    links: [
      { href: '/unity-tmp-font-guide/', labelKey: 'lnk-unity-tmp' },
      { href: '/bepinex-xunity-autotranslator-not-working/', labelKey: 'lnk-bepinex-fix' },
    ],
  },
  'unity-mono': {
    nameKey: 'eng-unity-mono-name',
    methodKey: 'method-bridge-unity',
    summaryKey: 'eng-unity-mono-sum',
    platWinKey: 'plat-win-bridge',
    platLinKey: 'plat-lin-bridge',
    platAndKey: 'plat-and-ocr',
    guideHref: '/unity-translation-guide/',
    guideLabelKey: 'btn-guide-engine',
    tipKey: 'eng-unity-mono-tip',
    links: [
      { href: '/unity-tmp-font-guide/', labelKey: 'lnk-unity-tmp' },
      { href: '/bepinex-xunity-autotranslator-not-working/', labelKey: 'lnk-bepinex-fix' },
    ],
  },
  'unreal': {
    nameKey: 'eng-unreal-name',
    methodKey: 'method-bridge-ue',
    summaryKey: 'eng-unreal-sum',
    platWinKey: 'plat-win-ue',
    platLinKey: 'plat-lin-ue',
    platAndKey: 'plat-and-ocr',
    guideHref: '/unreal-engine-translation-guide/',
    guideLabelKey: 'btn-guide-engine',
    tipKey: 'eng-unreal-tip',
    links: [
      { href: '/unreal-engine-translation-guide/', labelKey: 'lnk-unreal-guide' },
      { href: '/live-ocr-image-studio-guide/', labelKey: 'lnk-live-ocr' },
    ],
  },
  'godot': {
    nameKey: 'eng-godot-name',
    methodKey: 'method-patch',
    summaryKey: 'eng-godot-sum',
    platWinKey: 'plat-win-patch',
    platLinKey: 'plat-lin-patch',
    platAndKey: 'plat-and-ocr',
    guideHref: '/godot-translation-guide/',
    guideLabelKey: 'btn-guide-engine',
    tipKey: 'eng-godot-tip',
    links: [
      { href: '/live-ocr-image-studio-guide/', labelKey: 'lnk-live-ocr' },
      { href: '/supported-engines/', labelKey: 'lnk-supported' },
    ],
  },
  'wolf-rpg': {
    nameKey: 'eng-wolf-name',
    methodKey: 'method-patch',
    summaryKey: 'eng-wolf-sum',
    platWinKey: 'plat-win-patch',
    platLinKey: 'plat-lin-patch',
    platAndKey: 'plat-and-ocr',
    guideHref: '/wolf-rpg-translation-guide/',
    guideLabelKey: 'btn-guide-engine',
    tipKey: 'eng-wolf-tip',
    links: [
      { href: '/supported-engines/', labelKey: 'lnk-supported' },
      { href: '/steam-deck-game-translation-guide/', labelKey: 'lnk-deck-guide' },
    ],
  },
  'kirikiri': {
    nameKey: 'eng-kirikiri-name',
    methodKey: 'method-patch',
    summaryKey: 'eng-kirikiri-sum',
    platWinKey: 'plat-win-patch',
    platLinKey: 'plat-lin-patch',
    platAndKey: 'plat-and-ocr',
    guideHref: '/kirikiri-translation-guide/',
    guideLabelKey: 'btn-guide-engine',
    tipKey: 'eng-kirikiri-tip',
    links: [
      { href: '/live-ocr-image-studio-guide/', labelKey: 'lnk-live-ocr' },
      { href: '/supported-engines/', labelKey: 'lnk-supported' },
    ],
  },
  'tyrano': {
    nameKey: 'eng-tyrano-name',
    methodKey: 'method-patch',
    summaryKey: 'eng-tyrano-sum',
    platWinKey: 'plat-win-patch',
    platLinKey: 'plat-lin-patch',
    platAndKey: 'plat-and-repack',
    guideHref: '/tyrano-translation-guide/',
    guideLabelKey: 'btn-guide-engine',
    tipKey: 'eng-tyrano-tip',
    links: [
      { href: '/android-game-translation-guide/', labelKey: 'lnk-android-guide' },
      { href: '/supported-engines/', labelKey: 'lnk-supported' },
    ],
  },
  'twine-html': {
    nameKey: 'eng-twine-name',
    methodKey: 'method-patch',
    summaryKey: 'eng-twine-sum',
    platWinKey: 'plat-win-patch',
    platLinKey: 'plat-lin-patch',
    platAndKey: 'plat-and-repack',
    guideHref: '/twine-translation-guide/',
    guideLabelKey: 'btn-guide-engine',
    tipKey: 'eng-twine-tip',
    links: [
      { href: '/save-editor-guide/', labelKey: 'lnk-save-editor' },
      { href: '/android-game-translation-guide/', labelKey: 'lnk-android-guide' },
    ],
  },
  'gamemaker': {
    nameKey: 'eng-gamemaker-name',
    methodKey: 'method-patch',
    summaryKey: 'eng-gamemaker-sum',
    platWinKey: 'plat-win-patch',
    platLinKey: 'plat-lin-patch',
    platAndKey: 'plat-and-ocr',
    guideHref: '/gamemaker-translation-guide/',
    guideLabelKey: 'btn-guide-engine',
    tipKey: 'eng-gamemaker-tip',
    links: [
      { href: '/supported-engines/', labelKey: 'lnk-supported' },
      { href: '/steam-deck-game-translation-guide/', labelKey: 'lnk-deck-guide' },
    ],
  },
  'qsp': {
    nameKey: 'eng-qsp-name',
    methodKey: 'method-patch',
    summaryKey: 'eng-qsp-sum',
    platWinKey: 'plat-win-patch',
    platLinKey: 'plat-lin-patch',
    platAndKey: 'plat-and-ocr',
    guideHref: '/qsp-translation-guide/',
    guideLabelKey: 'btn-guide-engine',
    tipKey: 'eng-qsp-tip',
    links: [
      { href: '/supported-engines/', labelKey: 'lnk-supported' },
    ],
  },
  'srpg-studio': {
    nameKey: 'eng-srpg-name',
    methodKey: 'method-patch',
    summaryKey: 'eng-srpg-sum',
    platWinKey: 'plat-win-patch',
    platLinKey: 'plat-lin-patch',
    platAndKey: 'plat-and-ocr',
    guideHref: '/srpg-studio-translation-guide/',
    guideLabelKey: 'btn-guide-engine',
    tipKey: 'eng-srpg-tip',
    links: [
      { href: '/supported-engines/', labelKey: 'lnk-supported' },
    ],
  },
  'android-apk': {
    nameKey: 'eng-apk-name',
    methodKey: 'method-apk',
    summaryKey: 'eng-apk-sum',
    platWinKey: 'plat-win-apk',
    platLinKey: 'plat-lin-apk',
    platAndKey: 'plat-and-both',
    guideHref: '/android-game-translation-guide/',
    guideLabelKey: 'btn-guide-android',
    tipKey: 'eng-apk-tip',
    links: [
      { href: '/android-game-translation-guide/', labelKey: 'lnk-android-guide' },
      { href: '/install-help/', labelKey: 'lnk-install-help' },
    ],
  },
};

const MATCH_RULES = [
  { slug: 'encrypted-online', re: /(?:^|[\\/_\s-])(?:easyanticheat|eac_launcher|battleye|beclient|vanguard|nprotect|gameguard|xigncode)(?:[\\/._\s-]|$)/i },
  { slug: 'android-apk', re: /\.apk(?:\s|$)|\.xapk(?:\s|$)|\.apks(?:\s|$)|androidmanifest\.xml/i },
  { slug: 'renpy', re: /\.(?:rpa|rpy|rpyc|rpymc|rpyb)(?:\s|$)|(?:^|[\\/])renpy(?:[\\/]|$)/i },
  { slug: 'rpgm-mv-mz', re: /(?:^|[\\/])(?:www[\\/]+data[\\/]+(?:map\d+|system)\.json|rmmz_core\.js|rpg_core\.js|package\.nw)(?:\s|$)|(?:^|[\\/])(?:data[\\/]+)?map\d{3}\.json(?:\s|$)|(?:^|[\\/])system\.json(?:\s|$)/i },
  { slug: 'rpgm-classic', re: /\.(?:rgss3a|rgss2a|rgssad|rvdata2|rvdata|rxdata|ldb|lmt|lmu)(?:\s|$)|rpg_rt\.(?:exe|ini|ldb|lmt)/i },
  { slug: 'unity-il2cpp', re: /gameassembly\.dll|il2cpp_data|global-metadata\.dat|libil2cpp\.so/i },
  { slug: 'unity-mono', re: /assembly-csharp\.dll|unityplayer\.dll|(?:^|[\\/])managed[\\/]|_data(?:[\\/]|$)|\.assets(?:\s|$)|resources\.assets/i },
  { slug: 'unreal', re: /content[\\/]+paks|content[\\/]+localization|engine[\\/]+binaries|-win64-shipping\.exe|\.(?:pak|utoc|ucas|locres)(?:\s|$)/i },
  { slug: 'godot', re: /project\.godot|override\.cfg|\.pck(?:\s|$)|\.tscn(?:\s|$)|\.tres(?:\s|$)|\.translation(?:\s|$)/i },
  { slug: 'wolf-rpg', re: /\.wolf(?:\s|$)|data\.wolf|data[\\/]+(?:basicdata|mapdata)/i },
  { slug: 'kirikiri', re: /\.xp3(?:\s|$)|startup\.tjs|krkr[^\\/\s]*\.exe|config\.tjs/i },
  { slug: 'tyrano', re: /(?:^|[\\/])tyrano(?:[\\/]|$)|data[\\/]+scenario|app\.asar|\.(?:ks)(?:\s|$)/i },
  { slug: 'twine-html', re: /\btwine\b|\bsugarcube\b|\bharlowe\b|\.twee(?:\s|$)|\.html?(?:\s|$)/i },
  { slug: 'gamemaker', re: /(?:^|[\\/])(?:data\.win|game\.unx|game\.ios|game\.droid)(?:\s|$)|gamemaker/i },
  { slug: 'qsp', re: /\.(?:qsp|gam|qsps)(?:\s|$)/i },
  { slug: 'srpg-studio', re: /(?:^|[\\/])(?:data\.dts|runtime\.rts|project\.dat)(?:\s|$)|\.srpgs(?:\s|$)|(?:^|[\\/])localization[\\/]/i },
];

const state = {
  platform: 'windows',
  engine: null,
  matched: '',
  mode: 'drop',
};

function sanitizePath(raw) {
  return String(raw || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 180);
}

function detectFromPaths(paths) {
  const cleaned = paths.map(sanitizePath).filter(Boolean);
  if (!cleaned.length) return { slug: null, matched: '', count: 0 };

  // Evaluate anti-cheat first across all entries so online games are never misclassified as patchable.
  for (const rule of MATCH_RULES) {
    for (const p of cleaned) {
      if (rule.re.test(p)) {
        return { slug: rule.slug, matched: p, count: cleaned.length };
      }
    }
  }
  return { slug: null, matched: '', count: cleaned.length };
}

function splitInputLines(rawText) {
  return String(rawText || '')
    .split(/[\r\n,;]+/)
    .map((s) => sanitizePath(s))
    .filter(Boolean);
}

function collectDroppedEntries(dataTransfer) {
  const items = dataTransfer.items ? Array.from(dataTransfer.items) : [];
  const entries = items
    .map((it) => (typeof it.webkitGetAsEntry === 'function' ? it.webkitGetAsEntry() : null))
    .filter(Boolean);

  if (!entries.length) {
    const files = dataTransfer.files ? Array.from(dataTransfer.files) : [];
    return Promise.resolve(files.map((f) => f.webkitRelativePath || f.name).filter(Boolean));
  }

  const collected = [];
  const MAX_ENTRIES = 4000;
  const MAX_DEPTH = 5;

  function walk(entry, prefix, depth) {
    if (!entry || collected.length >= MAX_ENTRIES) return Promise.resolve();
    const rel = prefix ? prefix + '/' + entry.name : entry.name;
    if (entry.isFile) {
      collected.push(rel);
      return Promise.resolve();
    }
    if (!entry.isDirectory || depth >= MAX_DEPTH) return Promise.resolve();
    collected.push(rel + '/');
    const reader = entry.createReader();
    return new Promise((resolve) => {
      const readBatch = () => {
        if (collected.length >= MAX_ENTRIES) { resolve(); return; }
        reader.readEntries(
          (batch) => {
            if (!batch || !batch.length) { resolve(); return; }
            Promise.all(batch.map((child) => walk(child, rel, depth + 1))).then(readBatch, () => resolve());
          },
          () => resolve()
        );
      };
      readBatch();
    });
  }

  return Promise.all(entries.map((e) => walk(e, '', 0))).then(() => collected);
}

function makeEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (typeof text === 'string') el.textContent = text;
  return el;
}

function updateQueryUrl(slug) {
  try {
    const url = new URL(location.href);
    if (slug && ENGINES[slug]) url.searchParams.set('e', slug);
    else url.searchParams.delete('e');
    if (state.platform && state.platform !== 'windows') url.searchParams.set('p', state.platform);
    else url.searchParams.delete('p');
    history.replaceState(null, '', url.pathname + url.search + url.hash);
  } catch (err) { /* ignore history restrictions */ }
}

function getPlatformButtonLabel() {
  if (state.platform === 'linux') return msgText('btn-dl-linux');
  if (state.platform === 'android') return msgText('btn-dl-android');
  return msgText('btn-dl-windows');
}

function setStatus(text, kind) {
  const statusEl = document.getElementById('ef-status');
  if (!statusEl) return;
  statusEl.textContent = text || '';
  statusEl.classList.toggle('is-ok', kind === 'ok');
  statusEl.classList.toggle('is-warn', kind === 'warn');
}

function syncPickerAndPills() {
  document.querySelectorAll('[data-ef-platform]').forEach((btn) => {
    btn.setAttribute('aria-pressed', btn.getAttribute('data-ef-platform') === state.platform ? 'true' : 'false');
  });
  document.querySelectorAll('[data-ef-engine]').forEach((btn) => {
    btn.setAttribute('aria-pressed', btn.getAttribute('data-ef-engine') === state.engine ? 'true' : 'false');
  });
}

function renderResult(shouldScroll) {
  const box = document.getElementById('ef-result');
  if (!box) return;
  const spec = state.engine ? ENGINES[state.engine] : null;
  box.textContent = '';

  if (!spec) {
    if (!state.matched) {
      box.hidden = true;
      return;
    }
    // Unknown fallback card
    const head = makeEl('div', 'ef-res__head');
    const left = makeEl('div');
    left.append(
      makeEl('span', 'ef-res__eyebrow', msgText('res-unknown-eyebrow')),
      makeEl('h2', 'ef-res__title', msgText('res-unknown-title'))
    );
    head.append(left);
    const body = makeEl('div', 'ef-res__method');
    body.append(
      makeEl('span', 'ef-res__method-lbl', msgText('res-method-lbl')),
      makeEl('span', 'ef-res__method-val', msgText('method-ocr')),
      makeEl('p', 'ef-res__summary', msgText('res-unknown-sum'))
    );
    const actions = makeEl('div', 'ef-res__actions');
    const guideBtn = makeEl('a', 'btn btn--solid', msgText('btn-guide-ocr') + ' →');
    guideBtn.href = localizePath('/live-ocr-image-studio-guide/');
    const dlBtn = makeEl('a', 'btn', getPlatformButtonLabel() + ' ↓');
    dlBtn.href = getDlHref(state.platform);
    const supBtn = makeEl('a', 'btn', msgText('lnk-supported') + ' →');
    supBtn.href = localizePath('/supported-engines/');
    actions.append(guideBtn, dlBtn, supBtn);
    box.append(head, body, actions);
    box.hidden = false;
    if (shouldScroll) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    return;
  }

  const head = makeEl('div', 'ef-res__head');
  const titleWrap = makeEl('div');
  titleWrap.append(
    makeEl('span', 'ef-res__eyebrow', msgText('res-detected-eyebrow')),
    makeEl('h2', 'ef-res__title', msgText(spec.nameKey))
  );
  head.append(titleWrap);

  if (state.matched) {
    const sigBadge = makeEl('span', 'ef-sig-badge', msgText('res-matched-prefix') + ' ' + state.matched);
    head.append(sigBadge);
  }

  const methodBox = makeEl('div', 'ef-res__method');
  methodBox.append(
    makeEl('span', 'ef-res__method-lbl', msgText('res-method-lbl')),
    makeEl('span', 'ef-res__method-val', msgText(spec.methodKey)),
    makeEl('p', 'ef-res__summary', msgText(spec.summaryKey))
  );

  const platRow = makeEl('div', 'ef-plat-row');
  const plats = [
    { id: 'windows', label: msgText('plat-lbl-win'), val: msgText(spec.platWinKey) },
    { id: 'linux', label: msgText('plat-lbl-lin'), val: msgText(spec.platLinKey) },
    { id: 'android', label: msgText('plat-lbl-and'), val: msgText(spec.platAndKey) },
  ];
  plats.forEach((p) => {
    const chip = makeEl('div', 'ef-plat-chip' + (state.platform === p.id ? ' is-active' : ''));
    const kEl = makeEl('span', 'ef-plat-chip__k', p.label);
    kEl.setAttribute('lang', 'en');
    chip.append(
      kEl,
      makeEl('span', 'ef-plat-chip__v', p.val)
    );
    platRow.append(chip);
  });

  const callout = makeEl('div', 'ef-callout');
  callout.append(
    makeEl('span', 'ef-callout__lbl', msgText('res-tips-lbl')),
    makeEl('p', 'ef-callout__txt', msgText(spec.tipKey))
  );
  if (spec.links && spec.links.length) {
    const linkRow = makeEl('div', 'ef-callout__links');
    spec.links.forEach((item) => {
      const a = makeEl('a', '', msgText(item.labelKey) + ' →');
      a.href = localizePath(item.href);
      linkRow.append(a);
    });
    callout.append(linkRow);
  }

  const actions = makeEl('div', 'ef-res__actions');
  const guideBtn = makeEl('a', 'btn btn--solid', msgText(spec.guideLabelKey) + ' →');
  guideBtn.href = localizePath(spec.guideHref);
  const dlBtn = makeEl('a', 'btn', getPlatformButtonLabel() + ' ↓');
  dlBtn.href = getDlHref(state.platform);
  actions.append(guideBtn, dlBtn);

  const meta = makeEl('div', 'ef-res__meta-links');
  const copyBtn = makeEl('button', 'ef-copy-btn', msgText('btn-copy-link'));
  copyBtn.type = 'button';
  const copyState = makeEl('span', 'ef-copy-state', '');
  copyState.setAttribute('aria-live', 'polite');

  copyBtn.addEventListener('click', () => {
    const url = new URL(location.href);
    url.searchParams.set('e', state.engine);
    if (state.platform !== 'windows') url.searchParams.set('p', state.platform);
    else url.searchParams.delete('p');
    const shareText = url.pathname + url.search;
    const fullUrl = location.origin + shareText;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(fullUrl).then(
        () => { copyState.textContent = msgText('msg-copied'); },
        () => { copyState.textContent = fullUrl; }
      );
    } else {
      copyState.textContent = fullUrl;
    }
  });

  const creditsLink = makeEl('a', 'ef-credits-link', msgText('lnk-credits') + ' →');
  creditsLink.href = localizePath('/store/#credits');
  meta.append(copyBtn, copyState, creditsLink);

  box.append(head, methodBox, platRow, callout, actions, meta);
  box.hidden = false;
  if (shouldScroll) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function selectEngine(slug, matched, statusMsg, shouldScroll) {
  state.engine = slug && ENGINES[slug] ? slug : null;
  state.matched = matched || '';
  syncPickerAndPills();
  updateQueryUrl(state.engine);
  setStatus(statusMsg || '', state.engine ? 'ok' : (matched ? 'warn' : ''));
  renderResult(shouldScroll);
}

function switchTab(mode) {
  state.mode = mode;
  document.querySelectorAll('[data-ef-tab]').forEach((tab) => {
    const on = tab.getAttribute('data-ef-tab') === mode;
    tab.setAttribute('aria-selected', on ? 'true' : 'false');
    tab.tabIndex = on ? 0 : -1;
  });
  document.querySelectorAll('[data-ef-pane]').forEach((pane) => {
    pane.hidden = pane.getAttribute('data-ef-pane') !== mode;
  });
}

function applyFileList(paths, shouldScroll) {
  const res = detectFromPaths(paths);
  if (!res.count) {
    setStatus(msgText('status-empty'), 'warn');
    return;
  }
  if (res.slug) {
    const label = msgText('status-found').replace('{n}', String(res.count));
    selectEngine(res.slug, res.matched, label, shouldScroll);
  } else {
    const label = msgText('status-none').replace('{n}', String(res.count));
    selectEngine(null, 'none', label, shouldScroll);
  }
}

function init() {
  // Tab switching
  document.querySelectorAll('[data-ef-tab]').forEach((tab) => {
    tab.addEventListener('click', () => switchTab(tab.getAttribute('data-ef-tab')));
  });

  // Platform pills
  document.querySelectorAll('[data-ef-platform]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.platform = btn.getAttribute('data-ef-platform') || 'windows';
      syncPickerAndPills();
      if (state.engine) {
        updateQueryUrl(state.engine);
        renderResult(false);
      }
    });
  });

  // Visual picker cards
  document.querySelectorAll('[data-ef-engine]').forEach((card) => {
    card.addEventListener('click', () => {
      const slug = card.getAttribute('data-ef-engine');
      const sigEl = card.querySelector('.ef-card__sig');
      const sigText = sigEl ? sigEl.textContent.trim() : '';
      selectEngine(slug, sigText, msgText('status-picked'), true);
    });
  });

  // Mode A: Drop zone + folder picker (reads ONLY filename / webkitRelativePath)
  const dropZone = document.getElementById('ef-drop');
  const folderInput = document.getElementById('ef-folder-input');
  const pickBtn = document.getElementById('ef-pick-btn');
  const filesInput = document.getElementById('ef-files-input');
  const pickFilesBtn = document.getElementById('ef-pick-files-btn');

  if (pickBtn && folderInput) {
    pickBtn.addEventListener('click', () => folderInput.click());
    folderInput.addEventListener('change', () => {
      const names = Array.from(folderInput.files || []).map((f) => f.webkitRelativePath || f.name).filter(Boolean);
      applyFileList(names, true);
      folderInput.value = '';
    });
  }
  if (pickFilesBtn && filesInput) {
    pickFilesBtn.addEventListener('click', () => filesInput.click());
    filesInput.addEventListener('change', () => {
      const names = Array.from(filesInput.files || []).map((f) => f.name).filter(Boolean);
      applyFileList(names, true);
      filesInput.value = '';
    });
  }
  if (dropZone) {
    ['dragenter', 'dragover'].forEach((evt) => {
      dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropZone.classList.add('is-over');
      });
    });
    ['dragleave', 'drop'].forEach((evt) => {
      dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropZone.classList.remove('is-over');
      });
    });
    dropZone.addEventListener('drop', (e) => {
      if (!e.dataTransfer) return;
      collectDroppedEntries(e.dataTransfer).then((names) => applyFileList(names, true));
    });
  }

  // Mode B: Paste textarea + example chips
  const pasteBox = document.getElementById('ef-paste');
  const detectBtn = document.getElementById('ef-detect-btn');
  const clearBtn = document.getElementById('ef-clear-btn');

  if (detectBtn && pasteBox) {
    detectBtn.addEventListener('click', () => applyFileList(splitInputLines(pasteBox.value), true));
  }
  if (pasteBox) {
    pasteBox.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        applyFileList(splitInputLines(pasteBox.value), true);
      }
    });
  }
  if (clearBtn && pasteBox) {
    clearBtn.addEventListener('click', () => {
      pasteBox.value = '';
      selectEngine(null, '', '', false);
      pasteBox.focus();
    });
  }
  document.querySelectorAll('[data-ef-example]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const val = chip.getAttribute('data-ef-example') || '';
      if (pasteBox) pasteBox.value = val;
      // Avoid auto-scrolling on quick example clicks so the chip bar is not pushed under the fixed header.
      applyFileList(splitInputLines(val), false);
    });
  });

  // Restore ?e=<slug>&p=<platform> on page open (shareable link support)
  try {
    const params = new URLSearchParams(location.search);
    const p = (params.get('p') || '').toLowerCase();
    if (p === 'windows' || p === 'linux' || p === 'android') {
      state.platform = p;
    }
    const e = (params.get('e') || '').toLowerCase();
    if (e && ENGINES[e]) {
      selectEngine(e, msgText('status-shared-sig'), msgText('status-shared'), false);
    } else {
      syncPickerAndPills();
    }
  } catch (err) {
    syncPickerAndPills();
  }

  // Re-render localized strings when source preview language switches (EN <-> TR)
  document.querySelectorAll('[data-set-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setTimeout(() => {
        if (state.engine || state.matched) renderResult(false);
      }, 0);
    });
  });
}

init();
