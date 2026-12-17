// Lexi voice controller: lazy-loads ONLY the active page's language manifest (~4 KB) + MP3 clips on demand.
// Zero initial page weight, zero Web Audio CORS/suspend issues, O(1) zero-allocation 240 FPS sync to lexi-maskot.js.
import { store, pageLang } from './yukle.js';

export const MUTE_KEY = 'lexi-kose-mute'; // localStorage '1' = muted; unset/'0' = sound on (default)
export const VOL_KEY = 'lexi-kose-vol'; // localStorage '0'..'1' (default 0.2 = 20%)
const DEF_VOL = 0.2;
const BASE = '/maskot/ses/v1/';
const SUPPORTED = new Set(['en', 'tr', 'es', 'pt-br', 'ru', 'zh-hans', 'ja', 'ko', 'id']);
const VALID_KEYS = new Set([
  'hi-home', 'hi', 'dl', 'lost', 'tip-free', 'tip-social', 'tip-help', 'tip-guides', 'tip-drag',
  'rx-drag', 'rx-land', 'rx-pet', 'rx-pet2', 'rx-poke', 'rx-surp', 'rx-think', 'rx-wake',
]);

function resolveLang() {
  const raw = (pageLang() || 'en').toLowerCase();
  if (SUPPORTED.has(raw)) return raw;
  const base = raw.split('-')[0];
  if (SUPPORTED.has(base)) return base;
  return 'en';
}

function hexVal(str, idx) {
  if (!str || idx < 0 || idx >= str.length) return 0;
  const c = str.charCodeAt(idx);
  if (c >= 48 && c <= 57) return (c - 48) / 15;
  if (c >= 97 && c <= 102) return (c - 87) / 15;
  if (c >= 65 && c <= 70) return (c - 55) / 15;
  return 0;
}

export function createVoice(opts = {}) {
  const lang = resolveLang();
  const onState = typeof opts.onState === 'function' ? opts.onState : () => {};
  let muted = store(MUTE_KEY) === '1';
  let vol = DEF_VOL;
  {
    const savedV = parseFloat(store(VOL_KEY) || '');
    if (Number.isFinite(savedV) && savedV >= 0 && savedV <= 1) vol = savedV;
  }
  let lastVol = vol > 0.01 ? vol : DEF_VOL;
  if (vol <= 0.005) muted = true;
  let manifest = null;
  let manifestP = null;
  let destroyed = false;
  let playing = false;
  let activeKey = '';
  let activeClip = null;
  let activeOnEnd = null;
  let runId = 0;
  let beatIdx = 0;
  let lastBlockedKey = '';
  const cooldowns = new Map();

  // Single reused HTMLAudioElement (prevents overlapping voices & leaks)
  const audio = new Audio();
  audio.preload = 'auto';
  audio.volume = muted ? 0 : vol;

  // Pre-allocated hot-path return object (0 allocations/frame at 240 FPS)
  const syncOut = { playing: false, amp: 0, vis: 0, energy: 0, beat: 0 };

  function loadManifest() {
    if (manifest) return Promise.resolve(manifest);
    if (!manifestP) {
      manifestP = fetch(`${BASE}${lang}/manifest-2.json`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d && d.clips) manifest = d;
          return manifest;
        })
        .catch(() => null);
    }
    return manifestP;
  }

  function emitState(blocked = false) {
    onState({ muted, volume: muted ? 0 : vol, savedVolume: lastVol, playing, key: activeKey, blocked });
  }

  function finish(reason) {
    const cb = activeOnEnd;
    playing = false;
    activeKey = '';
    activeClip = null;
    activeOnEnd = null;
    emitState(false);
    if (cb) {
      try { cb(reason); } catch (err) { /* ignore */ }
    }
  }

  audio.addEventListener('ended', () => { if (playing) finish('ended'); });
  audio.addEventListener('error', () => { if (playing) finish('error'); });

  const onVis = () => { if (document.hidden && playing) stop(); };
  document.addEventListener('visibilitychange', onVis);

  function stop() {
    if (!playing && audio.paused) return;
    runId += 1;
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch (err) { /* ignore */ }
    finish('stopped');
  }

  function setMuted(on) {
    muted = !!on;
    store(MUTE_KEY, muted ? '1' : '0');
    if (muted) {
      lastBlockedKey = '';
      audio.volume = 0;
      stop();
    } else {
      if (vol <= 0.005) {
        vol = lastVol > 0.01 ? lastVol : DEF_VOL;
        store(VOL_KEY, vol.toFixed(2));
      }
      audio.volume = vol;
    }
    emitState(false);
  }

  function setVolume(v) {
    const nv = Math.max(0, Math.min(1, Number.isFinite(v) ? v : DEF_VOL));
    vol = nv;
    if (nv > 0.005) {
      lastVol = nv;
      muted = false;
      store(MUTE_KEY, '0');
      store(VOL_KEY, nv.toFixed(2));
      audio.volume = nv;
    } else {
      muted = true;
      store(MUTE_KEY, '1');
      store(VOL_KEY, '0');
      audio.volume = 0;
      stop();
    }
    emitState(false);
    return vol;
  }

  function clipInfo(key) {
    return (manifest && manifest.clips && manifest.clips[key]) || null;
  }

  function clipDurMs(key) {
    const c = clipInfo(key);
    return c ? c.d : 0;
  }

  function play(key, pOpts = {}) {
    if (destroyed || !key || !VALID_KEYS.has(key)) return Promise.resolve({ played: false, reason: 'invalid', dur: 0 });
    if (muted) return Promise.resolve({ played: false, reason: 'muted', dur: clipDurMs(key) });

    const cdKey = pOpts.cooldownKey || key;
    const cdMs = pOpts.cooldownMs || 0;
    const now = performance.now();
    if (cdMs > 0 && now - (cooldowns.get(cdKey) || -1e9) < cdMs) {
      return Promise.resolve({ played: false, reason: 'cooldown', dur: clipDurMs(key) });
    }
    if (pOpts.ifIdle && playing) {
      return Promise.resolve({ played: false, reason: 'busy', dur: clipDurMs(key) });
    }

    const myRun = ++runId;
    if (playing) {
      try { audio.pause(); } catch (err) { /* ignore */ }
      const prevEnd = activeOnEnd;
      activeOnEnd = null;
      if (prevEnd) { try { prevEnd('interrupted'); } catch (err) { /* ignore */ } }
    }

    if (cdMs > 0) cooldowns.set(cdKey, now);
    activeKey = key;
    activeClip = clipInfo(key);
    activeOnEnd = typeof pOpts.onEnd === 'function' ? pOpts.onEnd : null;
    beatIdx = 0;
    lastBlockedKey = '';

    const url = `${BASE}${lang}/${key}.mp3`;
    if (audio.src !== new URL(url, location.href).href) audio.src = url;
    audio.volume = muted ? 0 : vol;
    try { audio.currentTime = 0; } catch (err) { /* not ready yet */ }

    // Fetch lip-sync manifest in parallel so audio.play() runs synchronously inside the user gesture stack
    if (!activeClip) {
      loadManifest().then((man) => {
        if (destroyed || myRun !== runId || !man || !man.clips) return;
        activeClip = man.clips[key] || null;
      });
    }

    const p = audio.play();
    return Promise.resolve(p).then(() => {
      if (destroyed || muted || myRun !== runId) {
        try { audio.pause(); } catch (err) { /* ignore */ }
        return { played: false, reason: 'cancelled', dur: clipDurMs(key) };
      }
      playing = true;
      emitState(false);
      const fireStart = (dur) => {
        if (typeof pOpts.onStart === 'function') {
          try { pOpts.onStart(dur); } catch (err) { /* ignore */ }
        }
      };
      if (activeClip) {
        fireStart(activeClip.d);
        return { played: true, reason: 'ok', dur: activeClip.d };
      }
      return loadManifest().then(() => {
        const d = clipDurMs(key) || (Number.isFinite(audio.duration) && audio.duration > 0 ? Math.round(audio.duration * 1000) : 3000);
        if (!destroyed && myRun === runId && playing) {
          activeClip = clipInfo(key);
          fireStart(d);
        }
        return { played: true, reason: 'ok', dur: d };
      });
    }).catch((err) => {
      if (myRun !== runId) return { played: false, reason: 'cancelled', dur: clipDurMs(key) };
      playing = false;
      activeKey = '';
      activeClip = null;
      activeOnEnd = null;
      const isAutoplay = err && (err.name === 'NotAllowedError' || /not allowed|gesture|interact/i.test(String(err.message || '')));
      if (isAutoplay) lastBlockedKey = key;
      emitState(isAutoplay);
      if (isAutoplay && typeof pOpts.onBlocked === 'function') {
        try { pOpts.onBlocked(key, clipDurMs(key)); } catch (e2) { /* ignore */ }
      }
      return { played: false, reason: isAutoplay ? 'autoplay' : 'error', dur: clipDurMs(key) };
    });
  }

  function getSync() {
    if (!playing || !activeClip || audio.paused || audio.ended) {
      syncOut.playing = false;
      syncOut.amp = 0;
      syncOut.vis = 0;
      syncOut.energy = 0;
      syncOut.beat = 0;
      return syncOut;
    }
    const fps = (manifest && manifest.fps) || 30;
    const t = audio.currentTime;
    const fPos = t * fps;
    const idx = Math.floor(fPos);
    const frac = fPos - idx;
    const eStr = activeClip.e || '';
    const vStr = activeClip.v || '';

    // Smooth fractional interpolation between 30 fps samples -> silky 240 FPS lip-sync
    const a0 = hexVal(eStr, idx);
    const a1 = hexVal(eStr, idx + 1);
    const amp = a0 + (a1 - a0) * frac;

    // 5-frame neighborhood rolling energy -> smooth gesture & tail speed scaling
    const en = (
      hexVal(eStr, idx - 2) + hexVal(eStr, idx - 1) + a0 + a1 + hexVal(eStr, idx + 2)
    ) * 0.2;

    const vc = idx >= 0 && idx < vStr.length ? vStr.charCodeAt(idx) - 48 : 0;

    // Advance vocal emphasis beat trigger
    const beats = activeClip.b;
    const tMs = t * 1000;
    let beatTok = 0;
    if (beats && beats.length) {
      while (beatIdx < beats.length && tMs >= beats[beatIdx]) {
        beatTok = runId * 1000 + beatIdx + 1;
        beatIdx += 1;
      }
    }

    syncOut.playing = true;
    syncOut.amp = amp;
    syncOut.vis = vc;
    syncOut.energy = en;
    syncOut.beat = beatTok;
    return syncOut;
  }

  // Start prefetching tiny manifest (~4 KB) immediately when Lexi mounts
  loadManifest();

  return {
    lang,
    play,
    stop,
    getSync,
    clipDurMs,
    isMuted: () => muted,
    isPlaying: () => playing,
    getVolume: () => (muted ? 0 : vol),
    setVolume,
    blockedKey: () => lastBlockedKey,
    setMuted,
    toggleMute: () => { setMuted(!muted); return !muted; },
    destroy: () => {
      destroyed = true;
      stop();
      document.removeEventListener('visibilitychange', onVis);
      try { audio.removeAttribute('src'); audio.load(); } catch (err) { /* ignore */ }
    },
  };
}
