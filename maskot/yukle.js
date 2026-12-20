// Lexi, the site companion: loader + the small "hidden" tab. Loaded on demand by /dropdowns.js (setupCompanion),
// and directly by /404.html (no header there). Nothing heavy lives here: when the visitor has hidden her, only this
// file + a 5 KB head picture load (a fox-head tab at the screen edge); the mascot itself (/maskot/kose.js + the
// engine + her parts) loads only when she is shown. Texts: the hidden <div hidden data-kose-msgs> block (shared
// header, written by araclar\_menu\menu.py; on /404.html a 9-language copy of the same texts, same script).

export const OFF_KEY = 'lexi-kose-off'; // localStorage '1': hidden -> only the tab shows (on every page)
export const POS_KEY = 'lexi-kose-pos'; // localStorage JSON: where the visitor put her (see kose.js)
const LANG_KEY = 'lexi-user-lang'; // the language the visitor picked (dropdowns.js)
const LANGS = ['en', 'tr', 'es', 'pt-br', 'ru', 'zh-hans', 'ja', 'ko', 'id'];
const LANG_RE = /^\/(tr|es|pt-br|ru|zh-hans|ja|ko|id)(?=\/)/;
const HEAD = '/maskot/v3/bas.webp';

export function store(key, val) {
  try {
    if (val === undefined) return localStorage.getItem(key);
    if (val === null) localStorage.removeItem(key);
    else localStorage.setItem(key, val);
  } catch (err) { /* storage off: the choice lasts for this page view */ }
  return null;
}

export const msgBox = () => document.querySelector('[data-kose-msgs]');
export const is404 = () => { const b = msgBox(); return !!(b && b.hasAttribute('data-kose-404')); };

// page language; the 404 page is one file for every address, so it reads the address / the saved choice / the browser
export function pageLang() {
  if (!is404()) return (document.documentElement.lang || 'en').toLowerCase();
  const m = location.pathname.match(LANG_RE);
  if (m) return m[1];
  let saved = null;
  try { saved = localStorage.getItem(LANG_KEY) || sessionStorage.getItem(LANG_KEY); } catch (err) { /* none */ }
  if (saved && LANGS.includes(saved)) return saved;
  let traditional = false;
  for (const l of navigator.languages || [navigator.language || 'en']) {
    const x = String(l).toLowerCase().replace(/_/g, '-');
    if (x === 'zh-tw' || x === 'zh-hk' || x === 'zh-mo' || x.startsWith('zh-hant')) { traditional = true; continue; }
    if (x === 'zh' && traditional) continue;
    if (x === 'zh' || x === 'zh-cn' || x === 'zh-sg' || x.startsWith('zh-hans')) return 'zh-hans';
    if (x.startsWith('zh-')) continue;
    if (x.startsWith('pt')) return 'pt-br';
    const b = x.split('-')[0];
    if (LANGS.includes(b)) return b;
  }
  return 'en';
}

// <span data-msg="kose-NAME"><span data-lang="xx">…</span>…</span>: the span of the page language, else English
// (on /404.html the language spans use data-kl: that page is not split per language by the builder)
export function msgNode(name) {
  const box = msgBox();
  const m = box && box.querySelector(`[data-msg="kose-${name}"]`);
  if (!m) return null;
  const spans = Array.from(m.children).filter((c) => c.hasAttribute('data-lang') || c.hasAttribute('data-kl'));
  if (!spans.length) return m;
  const lang = pageLang();
  const of = (c) => (c.getAttribute('data-lang') || c.getAttribute('data-kl') || '').toLowerCase();
  return spans.find((c) => of(c) === lang) || spans.find((c) => of(c) === lang.split('-')[0])
    || spans.find((c) => of(c) === 'en') || spans[0];
}
export const msgText = (name) => {
  const n = msgNode(name);
  return n ? n.textContent.replace(/\s+/g, ' ').trim() : '';
};

let tab = null;
let css = false;
const TAB_CSS = `
.lexi-tab{position:fixed;bottom:96px;z-index:45;width:46px;height:52px;padding:0;border:1.5px solid rgba(255,107,74,.75);
background:#0e1630;cursor:pointer;display:grid;place-items:center;box-shadow:0 6px 18px rgba(0,0,0,.45);
transition:transform .2s,background-color .2s;-webkit-tap-highlight-color:transparent}
.lexi-tab--r{right:0;border-right:0;border-radius:14px 0 0 14px;transform:translateX(4px)}
.lexi-tab--l{left:0;border-left:0;border-radius:0 14px 14px 0;transform:translateX(-4px)}
.lexi-tab:hover,.lexi-tab:focus-visible{transform:none;background:#16214a}
.lexi-tab:focus-visible{outline:2px solid #ff6b4a;outline-offset:2px}
.lexi-tab img{width:40px;height:40px;display:block;pointer-events:none}
html.menu-open .lexi-tab,html.search-open .lexi-tab,html.inspect-3d .lexi-tab{display:none}
@media print{.lexi-tab{display:none}}
@media (prefers-reduced-motion:reduce){.lexi-tab{transition:none}}`;

// the fox-head tab: one click (or Enter / Space) brings her back
export function showTab(opts = {}) {
  if (tab || document.querySelector('.lexi-kose')) return;
  if (!css) {
    const st = document.createElement('style');
    st.textContent = TAB_CSS;
    document.head.appendChild(st);
    css = true;
  }
  let side = 'r';
  try { side = JSON.parse(store(POS_KEY) || '{}').h === 'l' ? 'l' : 'r'; } catch (err) { /* default side */ }
  const label = msgText('show') || 'Show Lexi';
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `lexi-tab lexi-tab--${side}`;
  b.setAttribute('aria-label', label);
  b.title = label;
  const img = new Image(40, 40);
  img.alt = '';
  img.decoding = 'async';
  img.src = HEAD;
  b.appendChild(img);
  b.addEventListener('click', (e) => {
    store(OFF_KEY, null);
    b.remove();
    tab = null;
    load({ focus: e.detail === 0, back: true });
  });
  document.body.appendChild(b);
  tab = b;
  if (opts.focus) b.focus({ preventScroll: true });
}

function load(opts) {
  return import('./kose.js').then((m) => m.start(opts || {})).catch(() => { /* offline or blocked: no mascot */ });
}

export function boot(opts) {
  if (document.querySelector('.lexi-kose, .lexi-tab')) return;
  if (store(OFF_KEY) === '1') showTab();
  else load(opts);
}

// 404 page: no shared header / dropdowns.js there, so this file starts her itself (same skips as dropdowns.js)
const CRAWLER_RE = /\bbot\b|bot\/|crawl|spider|slurp|\badsbot\b|googleother|google-extended|inspectiontool|storebot-google|mediapartners-google|apis-google|feedfetcher-google|google-read-aloud|google-safety|googleproducer|duplexweb-google|google-cloudvertexbot|bingpreview|adidxbot|\byeti\b|naverbot|\bdaum(?:oa)?\b|yandex(?:bot|mobilebot|images|video|media|favicons|webmaster|direct|metrika|pagechecker|sitelinks|renderresourcesbot|accessibilitybot|turbo)|baiduspider|\bsogou\b|360spider|yisouspider|seznambot|petalbot|qwantify|qwantbot|duckduckbot|duckassistbot|applebot|chatgpt-user|oai-searchbot|gptbot|claudebot|claude-web|claude-user|claude-searchbot|anthropic-ai|perplexitybot|perplexity-user|amazonbot|bytespider|ccbot|meta-externalagent|meta-externalfetcher|facebookexternalhit|facebot|twitterbot|telegrambot|\bwhatsapp\b|discordbot|slackbot|slack-imgproxy|linkedinbot|pinterestbot|redditbot|vkshare|kakaotalk-scrap|ahrefsbot|semrushbot|mj12bot|dotbot|blexbot|dataforseobot|screaming frog|ia_archiver|archive\.org_bot/i;
if (is404() && !(navigator.connection && navigator.connection.saveData)
  && !CRAWLER_RE.test(navigator.userAgent || '')) {
  boot();
}
