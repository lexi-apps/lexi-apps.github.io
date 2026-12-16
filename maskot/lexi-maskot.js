/*! Lexi maskot 2.1 - dependency-free 2.5D mesh rig (WebGL) + audio-synced lip/gesture engine.
 *  Usage: var m = LexiMaskot.mount(element, { base: '/maskot/v3/', onEvent: fn })
 *  Instance: destroy(), react(name), pose(name, sec), holdPose(name, sec), finishTalk(), syncVoice(fn),
 *            say(text, ms) -> ms, wave(), motion(vx, vy), hold(on), fly(on), land(k), stats
 *  Reactions: 'laugh' | 'wink' | 'surprise' | 'startle' | 'yawn' | 'wave' | 'vsign' | 'celebrate' |
 *             'think' | 'point' | 'panic' | 'swish' | 'spin' | 'stretch' | 'hum' | 'pet'
 */
(function (global) {
  'use strict';

  // ------------------------------------------------------------------ math helpers
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function sstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function hash(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function vnoise(x) { var i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i) + (hash(i + 1) - hash(i)) * u; }
  function fbm(x, seed) { return (vnoise(x + seed * 17.13) - 0.5) * 1.3 + (vnoise(x * 2.07 + seed * 5.71) - 0.5) * 0.7; }
  var DEG = Math.PI / 180, R = Math.random;

  function Spring(freq, damp, x) { this.f = freq; this.d = damp; this.x = x || 0; this.v = 0; this.t = this.x; }
  Spring.prototype.step = function (dt) {
    var w = 2 * Math.PI * this.f, n = Math.ceil(dt / 0.008), h = dt / n;
    for (var i = 0; i < n; i++) { this.v += (-w * w * (this.x - this.t) - 2 * this.d * w * this.v) * h; this.x += this.v * h; }
    return this.x;
  };

  // 2D affine [a,b,c,d,e,f]: x' = a x + c y + e ; y' = b x + d y + f
  function amul(m, n) {
    return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
      m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  }
  function ainv(m) {
    var det = m[0] * m[3] - m[1] * m[2], a = m[3] / det, b = -m[1] / det, c = -m[2] / det, d = m[0] / det;
    return [a, b, c, d, -(a * m[4] + c * m[5]), -(b * m[4] + d * m[5])];
  }
  function arot(ang, px, py) { var c = Math.cos(ang), s = Math.sin(ang); return [c, s, -s, c, px - c * px + s * py, py - s * px - c * py]; }
  function amove(dx, dy) { return [1, 0, 0, 1, dx, dy]; }
  function ascale(sx, sy, px, py) { return [sx, 0, 0, sy, px - sx * px, py - sy * py]; }
  function ascaleY(s, py) { return [1, 0, 0, s, 0, py - s * py]; }
  function apply(m, x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  function rotAbout(p, piv, ang) {
    var c = Math.cos(ang), s = Math.sin(ang), dx = p[0] - piv[0], dy = p[1] - piv[1];
    return [piv[0] + dx * c - dy * s, piv[1] + dx * s + dy * c];
  }

  // ------------------------------------------------------------------ shaders
  var VS = 'attribute vec2 aPos;attribute vec2 aUV;uniform vec4 uView;uniform mat3 uMask;varying vec2 vUV;varying vec2 vM;' +
    'void main(){vUV=aUV;vM=(uMask*vec3(aPos,1.0)).xy;gl_Position=vec4(aPos.x*uView.x+uView.z,aPos.y*uView.y+uView.w,0.0,1.0);}';
  var FS = 'precision mediump float;uniform sampler2D uTex;uniform sampler2D uMaskTex;uniform float uAlpha;uniform float uUseMask;uniform float uBright;' +
    'varying vec2 vUV;varying vec2 vM;void main(){vec4 c=texture2D(uTex,vUV);c.rgb*=1.0+uBright;' +
    'if(uUseMask>0.5){vec2 m=vM;float inside=step(0.0,m.x)*step(m.x,1.0)*step(0.0,m.y)*step(m.y,1.0);c*=texture2D(uMaskTex,m).a*inside;}' +
    'gl_FragColor=c*uAlpha;}';

  // Procedural zero-KB particle shader: aP=(x,y,size,alpha), aMeta=(kind,phase)
  // kind: 0=ember, 1=heart, 2=4-pt sparkle star, 3=sleep bubble/orb, 4=confetti diamond, 5=alert pop
  var PVS = 'attribute vec4 aP;attribute vec2 aMeta;uniform vec4 uView;uniform float uPx;varying float vA;varying float vK;varying float vPh;' +
    'void main(){vA=aP.w;vK=aMeta.x;vPh=aMeta.y;gl_PointSize=max(2.0,aP.z*uPx);gl_Position=vec4(aP.x*uView.x+uView.z,aP.y*uView.y+uView.w,0.0,1.0);}';
  var PFS = 'precision mediump float;varying float vA;varying float vK;varying float vPh;' +
    'void main(){vec2 p=gl_PointCoord*2.0-1.0;float a=0.0;vec3 col=vec3(1.0,0.58,0.24);' +
    'if(vK<0.5){float d=length(p);a=clamp(1.0-d,0.0,1.0);a=a*a;}' +
    'else if(vK<1.5){vec2 q=vec2(abs(p.x),-p.y+0.15);q.y-=sqrt(max(q.x,0.0))*0.42;float d=length(q*vec2(1.05,1.25));a=1.0-smoothstep(0.52,0.72,d);col=vec3(1.0,0.42,0.58);}' +
    'else if(vK<2.5){vec2 q=abs(p);float s=min(q.x*0.36+q.y,q.y*0.36+q.x);float c=length(p);a=max(1.0-smoothstep(0.28,0.42,s),clamp(1.0-c*1.4,0.0,1.0)*0.75);col=mix(vec3(1.0,0.82,0.34),vec3(1.0,0.96,0.78),clamp(1.0-c,0.0,1.0));}' +
    'else if(vK<3.5){float d=length(p);float ring=smoothstep(0.42,0.68,d)*(1.0-smoothstep(0.75,0.96,d));float hi=1.0-smoothstep(0.08,0.32,length(p-vec2(-0.28,-0.28)));a=clamp(ring*0.85+hi*0.55+(1.0-smoothstep(0.0,0.92,d))*0.16,0.0,1.0);col=vec3(0.68,0.86,1.0);}' +
    'else if(vK<4.5){float ca=cos(vPh),sa=sin(vPh);vec2 r=vec2(p.x*ca-p.y*sa,p.x*sa+p.y*ca);float d=abs(r.x)*1.3+abs(r.y)*0.85;a=1.0-smoothstep(0.55,0.78,d);float h=fract(vPh*0.37);col=h<0.33?vec3(1.0,0.46,0.28):h<0.66?vec3(1.0,0.84,0.32):vec3(0.42,0.86,1.0);}' +
    'else{float d=length(p);float ring=smoothstep(0.45,0.66,d)*(1.0-smoothstep(0.74,0.95,d));float core=1.0-smoothstep(0.0,0.38,d);a=max(ring,core*0.85);col=vec3(1.0,0.74,0.32);}' +
    'a*=vA;if(a<0.004)discard;gl_FragColor=vec4(col*a,a);}';

  function compile(gl, vs, fs) {
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
    var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }

  // ------------------------------------------------------------------ mesh density per part (cells)
  var GRID = {
    tail: [12, 10], topwear: [10, 12], neck: [3, 4], back_hair_low: [4, 4],
    ear_r: [8, 10], ear_l: [8, 10],
    front_hair: [14, 10], back_hair: [10, 8], face: [8, 8],
    crystal: [4, 3], crystal_glow: [1, 1],
    legwear: [4, 12], leg_r: [6, 12], leg_l: [6, 12], shoe_r: [4, 4], shoe_l: [4, 4], skirt: [10, 8],
    arm_l: [8, 10], panic_arm_l: [10, 12],
    arm_r: [12, 16], wave_arm: [12, 16], vsign_arm: [12, 16], think_arm: [12, 14], point_arm: [12, 14], panic_arm_r: [12, 16],
    eyewhite_r: [4, 4], eyewhite_l: [4, 4], iris_r: [3, 3], iris_l: [3, 3], lash_r: [4, 3], lash_l: [4, 3],
    brow_r: [4, 2], brow_l: [4, 2], mouth: [4, 3],
    blink_r: [4, 3], blink_l: [4, 3], happy_eyes: [6, 4], happy_mouth: [4, 3],
    talk_s: [4, 3], talk: [4, 3], talk_o: [4, 3],
    surprise: [6, 6], yawn: [6, 6], starry: [6, 6], curious: [6, 6], smug: [6, 6], flustered: [6, 6], blush_pet: [6, 6],
  };

  var BUSY = ['laugh', 'wink', 'surprise', 'yawn', 'stretch', 'hum', 'swish', 'spin', 'wave', 'vsign', 'think', 'point', 'panic'];
  var IDLE = [['glance', 2], ['swish', 2], ['ear', 2.2], ['spin', 1.1], ['stretch', 1], ['hum', 1], ['shift', 1.6], ['smug_gl', 0.7]];
  var IDLE_ACTIVE = [['ear', 2], ['shift', 1.5], ['swish', 1]];
  var DUR = {
    laugh: 1.65, wink: 0.78, surprise: 1.1, yawn: 2.8, stretch: 2.6, hum: 3.8, swish: 2.0, spin: 2.3,
    wave: 3.1, vsign: 2.9, think: 3.8, point: 3.6, panic: 3.2,
  };

  function prefersReduced() { return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches); }

  // ------------------------------------------------------------------ mount
  function mount(el, opts) {
    opts = opts || {};
    var base = opts.base || 'varliklar/';
    var data = opts.data || global.LEXI_MASKOT_DATA || null;
    var inst = {
      stats: { fps: 0, kb: 0, mode: 'loading' },
      destroy: destroy,
      react: function (name) { if (S) react(name); },
      pose: function (name, sec) { if (S) setPose(name, sec); },
      holdPose: function (name, sec) { if (S) holdPose(name, sec); },
      finishTalk: function () { if (S) finishTalk(); },
      syncVoice: function (provider) { if (S) S.voice = typeof provider === 'function' ? provider : null; else pendingVoice = typeof provider === 'function' ? provider : null; },
      say: say,
      wave: function () { if (S) react('wave'); },
      motion: function (vx, vy) { if (S) { S.extIn = [vx || 0, vy || 0]; S.extT = S.t; } },
      hold: function (on) { if (S) hold(!!on); },
      fly: function (on) { if (S) { S.flying = !!on; if (on) poke(); } },
      land: function (k) {
        if (S) {
          poke();
          var kk = k == null ? 1 : k;
          S.flying = false;
          S.bounce.v += 85 * kk;
          S.hairY.v -= 34 * kk;
          S.kneeBend.v += 16 * kk;
        }
      },
    };
    var destroyed = false, S = null, io = null, io2 = null, raf = 0, visible = false, started = false, seenWave = false;
    var pendingVoice = null;
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.style.userSelect = 'none'; el.style.webkitUserSelect = 'none'; el.style.webkitTapHighlightColor = 'transparent';

    function url(f) { return data && data.files && data.files[f] ? data.files[f] : base + f; }
    function stat() { if (opts.onStats) opts.onStats(inst.stats); }

    var img = document.createElement('img');
    img.alt = opts.alt != null ? opts.alt : 'Lexi';
    img.decoding = 'async'; img.draggable = false;
    img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;transition:opacity .35s;pointer-events:none';
    el.appendChild(img);
    var still = opts.still || 'lexi_sabit.webp';
    function showStill() { if (!img.src) img.src = url(still); img.style.opacity = '1'; }

    var bub = null, bubTxt = null, bubTimer = 0;
    if (opts.bubble) {
      bub = document.createElement('div');
      bub.setAttribute('role', 'status'); bub.setAttribute('aria-live', 'polite');
      bub.style.cssText = 'position:absolute;z-index:2;left:56%;bottom:84%;max-width:min(240px,90vw);width:max-content;' +
        'padding:8px 13px;border-radius:14px;background:#0e1630;color:#eef3f8;border:1.5px solid #ff6b4a;' +
        'font:600 14px/1.35 system-ui,"Segoe UI",sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.35);pointer-events:none;' +
        'opacity:0;transform:translateY(6px) scale(.96);transform-origin:0 100%;transition:opacity .2s,transform .2s';
      bubTxt = document.createElement('span');
      var tip = document.createElement('i');
      tip.setAttribute('aria-hidden', 'true');
      tip.style.cssText = 'position:absolute;left:14px;bottom:-7px;width:12px;height:12px;background:#0e1630;' +
        'border-right:1.5px solid #ff6b4a;border-bottom:1.5px solid #ff6b4a;transform:rotate(45deg)';
      bub.appendChild(bubTxt); bub.appendChild(tip); el.appendChild(bub);
    }
    function bubble(text, ms) {
      if (!bub) return;
      clearTimeout(bubTimer);
      bubTxt.textContent = text;
      bub.style.opacity = '1'; bub.style.transform = 'none';
      bubTimer = setTimeout(function () {
        bub.style.opacity = '0'; bub.style.transform = 'translateY(6px) scale(.96)';
        bubTimer = setTimeout(function () { bubTxt.textContent = ''; }, 260);
      }, ms);
    }

    var reduced = opts.reducedMotion === true || (opts.reducedMotion !== false && prefersReduced());
    if (reduced) { inst.stats.mode = 'still'; showStill(); stat(); return inst; }

    var lazy = opts.lazy !== false && 'IntersectionObserver' in global;
    if (lazy) {
      io = new IntersectionObserver(function (es) {
        var e = es[es.length - 1]; visible = e.isIntersecting;
        if (visible && !started) { started = true; showStill(); start(); }
        if (visible) loop(); else stopLoop();
      }, { rootMargin: '250px' });
      io.observe(el);
    } else { visible = true; started = true; showStill(); start(); }
    if (opts.autoWave !== false) {
      if ('IntersectionObserver' in global) {
        io2 = new IntersectionObserver(function (es) {
          var e = es[es.length - 1];
          if (e.isIntersecting && e.intersectionRatio >= 0.55 && !seenWave) { seenWave = true; if (S) S.autoWaveAt = S.t + 0.6; io2.disconnect(); }
        }, { threshold: [0, 0.55, 1] });
        io2.observe(el);
      } else seenWave = true;
    }

    function onVis() { if (document.hidden) stopLoop(); else loop(); }
    document.addEventListener('visibilitychange', onVis);

    function start() {
      var rigP = data && data.rig ? Promise.resolve(data.rig) : fetch(base + 'rig.json').then(function (r) { if (!r.ok) throw new Error('rig ' + r.status); return r.json(); });
      rigP.then(function (rig) {
        if (destroyed) return;
        var kb = 0; rig.parts.forEach(function (p) { kb += p.bytes || 0; });
        inst.stats.kb = Math.round(kb / 1024);
        return Promise.all(rig.parts.map(function (p) {
          return new Promise(function (res, rej) {
            var tries = 0;
            function loadImg() {
              var im = new Image(); im.decoding = 'async';
              im.onload = function () { res(im); };
              im.onerror = function () {
                if (tries++ < 1) setTimeout(loadImg, 160);
                else rej(new Error('img ' + p.file));
              };
              im.src = url(p.file);
            }
            loadImg();
          });
        })).then(function (ims) { if (!destroyed) init(rig, ims); });
      }).catch(function (err) { fallback(err); });
    }

    function fallback(err) {
      if (global.console && err) console.warn('LexiMaskot: still image fallback -', err.message || err);
      inst.stats.mode = 'still'; showStill(); stat();
      if (S && S.canvas) S.canvas.style.display = 'none';
      stopLoop(); S = null;
    }

    // ---------------------------------------------------------------- init WebGL
    function init(rig, ims) {
      var canvas = document.createElement('canvas');
      canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .35s;touch-action:pan-y pinch-zoom';
      canvas.setAttribute('aria-hidden', 'true');
      var attrs = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' };
      var gl = null, gl2 = false;
      try { gl = canvas.getContext('webgl2', attrs); gl2 = !!gl; if (!gl) gl = canvas.getContext('webgl', attrs) || canvas.getContext('experimental-webgl', attrs); } catch (e) { gl = null; }
      if (!gl) return fallback(new Error('no WebGL'));
      var prog, pprog;
      try { prog = compile(gl, VS, FS); pprog = compile(gl, PVS, PFS); } catch (e) { return fallback(e); }
      el.insertBefore(canvas, bub || null);

      var RW = rig.canvas[0], RH = rig.canvas[1], A = rig.anchors;
      A.feet = A.feet || [A.waist[0] + 35, RH - 123];
      A.hip_y = A.hip_y || A.waist[1] + 56;
      A.arm_r_wrist = A.arm_r_wrist || [164, 301];
      A.arm_r_elbow = A.arm_r_elbow || [123, 392];
      A.shoulder_r = A.shoulder_r || [A.chest[0] - 48, A.chest[1] + 4];
      A.shoulder_l = A.shoulder_l || [A.chest[0] + 88, A.chest[1] + 12];
      A.head_box = A.head_box || [A.head[0] - 80, A.ear_l_tip_y, A.head[0] + 72, A.head[1] - 13];
      A.face_center = A.face_center || [A.head[0] - 8, A.head[1] - 48];
      var parts = rig.parts.map(function (p, i) { return { d: p, img: ims[i], id: p.id }; });
      // Draw talk viseme patches right after full-face overlays (before front_hair) so lip-sync stays visible
      // during starry, curious, smug, flustered, surprise, and blush_pet expressions (suppressed only during yawn).
      var talkIds = { talk_s: 1, talk: 1, talk_o: 1 }, movedTalk = [], baseParts = [];
      parts.forEach(function (p) { if (talkIds[p.id]) movedTalk.push(p); else baseParts.push(p); });
      if (movedTalk.length) {
        var ins = -1;
        for (var pi = 0; pi < baseParts.length; pi++) if (baseParts[pi].id === 'front_hair') { ins = pi; break; }
        if (ins >= 0) parts = baseParts.slice(0, ins).concat(movedTalk, baseParts.slice(ins));
      }
      var byId = {}; parts.forEach(function (p) { byId[p.id] = p; });

      // Normalize right ankle Y cleanly against left ankle if shoe_r has a higher cuff sliver
      if (A.ankle_r && A.ankle_l && A.ankle_r[1] < A.ankle_l[1] - 25) {
        A.ankle_r = [A.ankle_r[0], A.ankle_l[1] - 4];
      }

      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      parts.forEach(function (p) {
        var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p.img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        if (gl2) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
        else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        p.tex = t; p.img = null;
      });

      var nv = 0, ni = 0;
      parts.forEach(function (p) {
        var g = GRID[p.id] || [1, 1]; p.nx = g[0]; p.ny = g[1];
        p.v0 = nv; p.i0 = ni; nv += (p.nx + 1) * (p.ny + 1); ni += p.nx * p.ny * 6;
      });
      var pos = new Float32Array(nv * 2), uv = new Float32Array(nv * 2), rest = new Float32Array(nv * 2), idx = new Uint16Array(ni);
      parts.forEach(function (p) {
        var d = p.d, k = p.v0, q = p.i0;
        for (var j = 0; j <= p.ny; j++) for (var i = 0; i <= p.nx; i++) {
          var u = i / p.nx, v = j / p.ny, o = (k + j * (p.nx + 1) + i) * 2;
          uv[o] = u; uv[o + 1] = v; rest[o] = d.x + u * d.w; rest[o + 1] = d.y + v * d.h;
        }
        for (j = 0; j < p.ny; j++) for (i = 0; i < p.nx; i++) {
          var a = k + j * (p.nx + 1) + i, b = a + 1, c = a + p.nx + 1, e = c + 1;
          idx[q++] = a; idx[q++] = b; idx[q++] = c; idx[q++] = b; idx[q++] = e; idx[q++] = c;
        }
      });
      pos.set(rest);
      var bPos = gl.createBuffer(), bUV = gl.createBuffer(), bIdx = gl.createBuffer(), bP = gl.createBuffer(), bPM = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, bUV); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, bPos); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      var MAXP = 48, pdata = new Float32Array(MAXP * 4), pmeta = new Float32Array(MAXP * 2);
      gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferData(gl.ARRAY_BUFFER, pdata, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, bPM); gl.bufferData(gl.ARRAY_BUFFER, pmeta, gl.DYNAMIC_DRAW);

      var L = {
        aPos: gl.getAttribLocation(prog, 'aPos'), aUV: gl.getAttribLocation(prog, 'aUV'),
        uView: gl.getUniformLocation(prog, 'uView'), uMask: gl.getUniformLocation(prog, 'uMask'),
        uTex: gl.getUniformLocation(prog, 'uTex'), uMaskTex: gl.getUniformLocation(prog, 'uMaskTex'),
        uAlpha: gl.getUniformLocation(prog, 'uAlpha'), uUseMask: gl.getUniformLocation(prog, 'uUseMask'),
        uBright: gl.getUniformLocation(prog, 'uBright'),
        paP: gl.getAttribLocation(pprog, 'aP'), paMeta: gl.getAttribLocation(pprog, 'aMeta'),
        puView: gl.getUniformLocation(pprog, 'uView'), puPx: gl.getUniformLocation(pprog, 'uPx'),
      };

      function sp(f, d, x) { return new Spring(f, d, x); }
      S = {
        gl: gl, canvas: canvas, prog: prog, pprog: pprog, L: L, parts: parts, byId: byId, rig: rig, RW: RW, RH: RH, A: A,
        pos: pos, rest: rest, ni: ni, bPos: bPos, bUV: bUV, bIdx: bIdx, bP: bP, bPM: bPM, pdata: pdata, pmeta: pmeta, MAXP: MAXP,
        view: [1, 1, 0, 0], pxScale: 1, cssScale: 1, w: 0, h: 0,
        t: 0, last: 0, frames: 0, fpsT: 0,
        has: {
          talk: !!byId.talk, talkS: !!byId.talk_s, talkO: !!byId.talk_o,
          surprise: !!byId.surprise, yawn: !!byId.yawn,
          wave: !!byId.wave_arm, vsign: !!byId.vsign_arm, think: !!byId.think_arm,
          point: !!byId.point_arm, panicR: !!byId.panic_arm_r, panicL: !!byId.panic_arm_l,
          starry: !!byId.starry, curious: !!byId.curious, smug: !!byId.smug,
          flustered: !!byId.flustered, blushPet: !!byId.blush_pet,
          splitLegs: !!(byId.leg_r && byId.leg_l),
        },
        // springs
        breathPh: R() * 6, look: sp(1.6, 0.88), lookY: sp(1.6, 0.88),
        eye: sp(7, 0.85), eyeY: sp(7, 0.85),
        hair: sp(1.7, 0.18), hairB: sp(1.15, 0.22), hairY: sp(1.8, 0.3), bounce: sp(3.2, 0.32),
        earR: sp(7, 0.3), earL: sp(7, 0.3), perk: sp(3, 0.6), wag: sp(1.3, 1), flat: sp(2.6, 0.8),
        happy: sp(4, 1), crys: sp(2.2, 0.45), crysY: sp(2.2, 0.45),
        pet: sp(2.2, 1), surp: sp(3.8, 0.8), yawn: sp(1.8, 1), hum: sp(1.2, 1),
        mouth: sp(7.5, 0.82), visO: sp(6.5, 0.9),
        voiceE: sp(6.0, 0.85), voiceNod: sp(8.5, 0.65),
        // crisp shoulder-locked arm pose springs (0..1)
        waveL: sp(3.0, 0.92), waveA: sp(1.8, 1),
        vsignL: sp(3.2, 0.92), thinkL: sp(2.8, 0.94), pointL: sp(3.0, 0.92), panicL: sp(3.6, 0.88),
        // new expression springs
        starry: sp(4.0, 0.95), curious: sp(3.4, 0.95), smug: sp(3.4, 0.95), flust: sp(4.0, 0.9),
        // body & dual-leg springs
        tilt: sp(1.6, 0.85), lean: sp(0.85, 0.8), nod: sp(0.32, 1),
        droop: sp(0.8, 1), headDy: sp(1.6, 0.9), headDx: sp(1.6, 0.9),
        rootA: sp(0.35, 0.9), hip: sp(0.35, 0.9), skA: sp(1.05, 0.32), skH: sp(1.05, 0.32),
        legR: sp(2.1, 0.28), legL: sp(1.85, 0.28), kneeR: sp(2.4, 0.35), kneeL: sp(2.2, 0.35),
        kneeBend: sp(3.6, 0.42), flyL: sp(2.6, 0.9), heldL: sp(2.8, 0.88),
        sw: [sp(1.25, 0.5), sp(1.9, 0.6), sp(1.9, 0.55), sp(1.9, 0.5)],
        tailPh: 0, humPh: 0, wavePh: 0, vsignPh: 0, pointPh: 0, panicPh: 0, ra: 0, rh: 0, rise: 0, shrug: 0,
        blink: 0, blinkT: -1, nextBlink: 1.5 + R() * 2, dbl: false, blinkDur: null,
        nextTwitch: 3 + R() * 5, nextGlance: 0, idleTarget: [0, 0], nextIdle: 4 + R() * 3, lastIdle: '',
        nextWink: 35 + R() * 40, hipTgt: 0, pulses: [], earSw: [0, 0], earSwEnd: 0,
        acts: {}, actT: 0, sleepSt: 0, sleepT: 0, sleepAfter: opts.sleepAfter || 25,
        ptr: null, ptrT: -100, touch: false, hover: false, lastClick: -10, clickIdx: 0, eyeFastEnd: 0,
        rub: 0, revs: [], rubDir: 0, rubRun: 0, inHeadT: -10, petting: false, petX: 0, lastRig: null,
        pHist: [], wasNear: false, lastSurprise: -20, glanceEnd: 0, glanceY: 0,
        scrollT: -10, elTop: null, ev: 0, talk: null, talkPose: null,
        voice: pendingVoice, lastBeat: -1, onEvent: typeof opts.onEvent === 'function' ? opts.onEvent : null,
        prevHead: null, embers: [], emberAcc: 0, emoteAcc: 0, autoWaveAt: seenWave ? 0.8 : 0,
        extIn: [0, 0], extT: -10, extV: [0, 0], mov: sp(2.5, 1), held: false, heldT: 0, flying: false,
      };
      S.look.x = S.look.t = 0;

      canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); fallback(new Error('context lost')); });
      el.addEventListener('pointerenter', onEnter);
      el.addEventListener('pointerleave', onLeave);
      el.addEventListener('click', onClick);
      global.addEventListener('pointermove', onMove, { passive: true });
      global.addEventListener('pointerdown', onDown, { passive: true });
      document.addEventListener('pointerleave', onDocLeave);
      document.addEventListener('scroll', onScroll, { passive: true, capture: true });
      if ('ResizeObserver' in global) { S.ro = new ResizeObserver(resize); S.ro.observe(el); }
      global.addEventListener('resize', resize);
      resize();
      inst.stats.mode = gl2 ? 'webgl2' : 'webgl'; stat();
      S.last = performance.now();
      frame(S.last, true);
      requestAnimationFrame(function () { canvas.style.opacity = '1'; img.style.opacity = '0'; });
      loop();
    }

    function resize() {
      if (!S) return;
      var r = el.getBoundingClientRect(), dpr = Math.min(global.devicePixelRatio || 1, opts.maxDpr || 2);
      if (el.clientWidth && el.clientHeight) r = { width: el.clientWidth, height: el.clientHeight };
      var w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
      if (w !== S.w || h !== S.h) { S.canvas.width = S.w = w; S.canvas.height = S.h = h; }
      var rw = Math.max(1, r.width), rh = Math.max(1, r.height), s = Math.min(rw / S.RW, rh / S.RH);
      var ox = (rw - S.RW * s) / 2, oy = (rh - S.RH * s) / 2;
      S.view = [2 * s / rw, -2 * s / rh, 2 * ox / rw - 1, 1 - 2 * oy / rh];
      S.pxScale = s * w / rw; S.cssScale = s;
      if (bub) { bub.style.left = ((ox + 265 * s) / rw * 100) + '%'; bub.style.bottom = ((rh - oy - 118 * s) / rh * 100) + '%'; }
      if (!raf) frame(performance.now(), true);
    }

    // ---------------------------------------------------------------- input
    function toRig(e) {
      var r = el.getBoundingClientRect(), s = Math.min(r.width / S.RW, r.height / S.RH);
      return [(e.clientX - r.left - (r.width - S.RW * s) / 2) / s, (e.clientY - r.top - (r.height - S.RH * s) / 2) / s, r, s];
    }
    function emit(type, info) {
      if (S && S.onEvent) { try { S.onEvent(type, info); } catch (e) { /* listener error */ } }
    }
    function poke() {
      S.actT = S.t;
      if (S.sleepSt) {
        var deep = S.sleepSt; S.sleepSt = 0; delete S.acts.yawn;
        startAct('surprise', 0.8, deep === 2 ? 0.8 : 0.55);
        if (Math.abs(S.bounce.v) < 60) S.bounce.v -= 55;
        S.nextBlink = S.t + 0.9; S.nextIdle = S.t + 4;
        emit('wake', { deep: deep });
      }
    }
    function onMove(e) {
      if (!S) return;
      var q = toRig(e), rx = q[0], ry = q[1], r = q[2], s = q[3], t = S.t;
      if (!(s > 0) || !isFinite(rx) || !isFinite(ry)) return;
      poke();
      rubTrack(rx, ry);
      if (e.pointerType === 'touch') { S.touch = true; return; }
      S.touch = false; S.ptrT = t;
      var A = S.A;
      var nx = (rx - A.head[0]) * s / (S.RH * s * 0.5 + 100), ny = (ry - A.head[1] + 55) * s / (S.RH * s * 0.5 + 100);
      S.ptr = [clamp(nx / (0.4 + Math.abs(nx)) * 1.35, -1, 1), clamp(ny / (0.4 + Math.abs(ny)) * 1.25, -0.85, 0.9)];
      var H = S.pHist, now = e.timeStamp || performance.now();
      H.push([now, e.clientX, e.clientY]); while (H.length > 2 && now - H[0][0] > 60) H.shift();
      var spd = 0;
      if (H.length > 1 && now - H[0][0] > 12) spd = Math.hypot(e.clientX - H[0][1], e.clientY - H[0][2]) / ((now - H[0][0]) / 1000);
      var m = r.height * 0.3, near = e.clientX > r.left - m && e.clientX < r.right + m && e.clientY > r.top - m && e.clientY < r.bottom + m;
      if (near && !S.wasNear && spd > 1700 && t - S.lastSurprise > 8 && !S.petting && !S.acts.surprise && !S.acts.panic) {
        S.lastSurprise = t; react('surprise'); emit('surprise', { spd: spd });
      }
      S.wasNear = near;
    }
    function rubTrack(rx, ry) {
      var t = S.t, B = S.A.head_box, hd = S.headT || [0, 0];
      var cx = (B[0] + B[2]) / 2 + hd[0], cy = (B[1] + B[3]) / 2 + hd[1], ex = (rx - cx) / ((B[2] - B[0]) / 2), ey = (ry - cy) / ((B[3] - B[1]) / 2);
      var inside = ex * ex + ey * ey < 1, L0 = S.lastRig;
      S.lastRig = [rx, ry];
      if (!inside || !L0) return;
      var dx = rx - L0[0], dy = ry - L0[1];
      S.inHeadT = t; S.petX = rx - cx;
      S.rub += Math.min(40, Math.abs(dx) + 0.4 * Math.abs(dy));
      var sg = dx > 0.5 ? 1 : dx < -0.5 ? -1 : 0;
      if (sg && sg !== S.rubDir) { if (S.rubRun > 8) S.revs.push(t); S.rubDir = sg; S.rubRun = 0; }
      S.rubRun += Math.abs(dx);
      if (S.revs.length > 6) S.revs.shift();
    }
    function onDown(e) {
      if (!S || e.pointerType !== 'touch') return;
      var q = toRig(e);
      if (!(q[3] > 0)) return;
      S.touch = true; S.ptrT = -100; S.lastRig = q.slice(0, 2); poke();
    }
    function onDocLeave() { if (S) S.ptrT = -100; }
    function onEnter(e) { if (!S || e.pointerType === 'touch') return; S.hover = true; S.eyeFastEnd = S.t + 0.35; }
    function onLeave() { if (S) S.hover = false; }
    function onScroll() { if (S) { S.scrollT = S.t; poke(); } }
    function onClick() { if (S && !(S.pet.x > 0.25 || S.petting)) click(); }
    function click() {
      var t = S.t;
      if (S.sleepSt) { poke(); return; }
      poke();
      if (t - S.lastClick < 0.35) { S.lastClick = t; return; }
      S.lastClick = t;
      var cycle = S.has.vsign ? ['laugh', 'vsign', 'wink', 'point', 'laugh'] : ['laugh', 'wink', 'laugh'];
      var pick = cycle[S.clickIdx % cycle.length];
      S.clickIdx++;
      react(pick);
      emit('click_react', { pick: pick });
    }

    // ---------------------------------------------------------------- particle spawners
    function spawnEmote(kind, count, spreadX, yOff) {
      if (!S) return;
      var A = S.A, E = S.embers, fc = A.face_center, hd = S.headT || [0, 0];
      var bx = fc[0] + hd[0], by = fc[1] - 32 + (yOff || 0) + hd[1];
      for (var i = 0; i < count; i++) {
        if (E.length >= S.MAXP) E.shift();
        var ang = (R() - 0.5) * 1.6, spd = kind === 4 ? (38 + R() * 58) : (10 + R() * 16);
        // keep hearts/stars/alerts flanking the head cleanly so they pop visibly beside her ears/cheeks
        var sideX = (R() - 0.5) * (spreadX || 165);
        if (kind !== 4 && Math.abs(sideX) < 34) sideX = (sideX < 0 ? -1 : 1) * (42 + R() * 48);
        E.push({
          k: kind,
          x: bx + sideX,
          y: Math.max(24, by + (R() - 0.5) * 52),
          vx: kind === 4 ? Math.sin(ang) * spd : (R() - 0.5) * 12,
          vy: kind === 4 ? (-46 - R() * 48) : (-11 - R() * 13),
          g: kind === 4 ? 68 : 0,
          life: 0,
          max: kind === 4 ? (1.4 + R() * 0.9) : kind === 5 ? (0.85 + R() * 0.35) : (1.7 + R() * 0.9),
          s: kind === 1 ? (9.0 + R() * 3.2) : kind === 2 ? (8.5 + R() * 3.5) : kind === 3 ? (7.5 + R() * 3.0) : kind === 4 ? (5.5 + R() * 2.8) : (7.8 + R() * 2.2),
          ph: R() * 6.28,
        });
      }
    }

    // ---------------------------------------------------------------- actions & poses
    var ARM_ACTS = ['wave', 'vsign', 'think', 'point', 'panic'];
    function clearArmActs(except) {
      for (var i = 0; i < ARM_ACTS.length; i++) if (ARM_ACTS[i] !== except) delete S.acts[ARM_ACTS[i]];
    }
    function startAct(n, d, k) {
      if (ARM_ACTS.indexOf(n) >= 0) clearArmActs(n);
      S.acts[n] = { t0: S.t, d: d || DUR[n] || 2.0, k: k === undefined ? 1 : k };
    }
    function aE(n) {
      var a = S.acts[n]; if (!a) return -1;
      var e = S.t - a.t0; if (e > a.d) { delete S.acts[n]; return -1; } return e;
    }
    function win(n, a, b) { var e = aE(n); return e >= a && e < S.acts[n].d - b ? 1 : 0; }
    function busy() { for (var i = 0; i < BUSY.length; i++) if (aE(BUSY[i]) >= 0) return true; return !!(S.talk || (S.voiceE && S.voiceE.t > 0.04)); }
    function holdPose(name, sec) {
      if (!name) return;
      var d = clamp(sec || DUR[name] || 2.8, 1.25, 11.0);
      if (name === 'laugh') {
        poke();
        startAct('laugh', Math.min(d, 4.6)); delete S.acts.wink;
        if (Math.abs(S.bounce.v) < 60) S.bounce.v -= 85;
        S.blinkT = -1; S.blink = 0; S.nextBlink = S.t + 1.9 + R();
        S.talkPose = 'laugh';
        return;
      }
      if (name === 'pet') {
        poke();
        startAct('pet_pulse', Math.min(d, 4.0));
        spawnEmote(1, 3, 110, 6);
        S.talkPose = 'pet_pulse';
        return;
      }
      if (name === 'surprise') {
        poke();
        startAct('surprise', Math.min(d, 2.2), 1);
        if (Math.abs(S.bounce.v) < 60) S.bounce.v -= 70;
        S.sw[0].v -= 85; S.eyeFastEnd = S.t + 0.4;
        spawnEmote(5, 2, 110, -4);
        S.talkPose = 'surprise';
        return;
      }
      setPose(name, d);
      S.talkPose = name === 'celebrate' ? 'vsign' : name;
    }
    function finishTalk() {
      S.talk = null;
      S.lastBeat = -1;
      if (S.talkPose && S.acts[S.talkPose]) {
        var a = S.acts[S.talkPose], elapsed = S.t - a.t0;
        a.d = Math.min(a.d, elapsed + 0.55);
      }
      S.talkPose = null;
    }
    function setPose(name, sec) {
      poke();
      if (!name || name === 'rest') { clearArmActs(''); delete S.acts.smug_gl; return; }
      var d = sec || DUR[name] || 3.4;
      if (name === 'celebrate') {
        startAct('vsign', d);
        if (Math.abs(S.bounce.v) < 60) S.bounce.v -= 88;
        spawnEmote(2, 6, 150, 12);
        spawnEmote(4, 14, 170, 26);
        return;
      }
      if (ARM_ACTS.indexOf(name) >= 0) {
        startAct(name, d);
        if (name === 'vsign') { if (Math.abs(S.bounce.v) < 60) S.bounce.v -= 75; spawnEmote(2, 5, 130, 12); }
        else if (name === 'panic') { if (Math.abs(S.bounce.v) < 60) S.bounce.v -= 70; spawnEmote(5, 3, 120, -4); }
        else if (name === 'think') { spawnEmote(5, 2, 90, -8); }
        return;
      }
      react(name);
    }
    function react(name) {
      var t = S.t;
      if (name !== 'yawn') poke(); else S.actT = t;
      switch (name || 'click') {
        case 'click': click(); break;
        case 'laugh':
          startAct('laugh'); delete S.acts.wink;
          if (Math.abs(S.bounce.v) < 60) S.bounce.v -= 95;
          S.blinkT = -1; S.blink = 0; S.nextBlink = t + 1.9 + R();
          break;
        case 'wink':
          if (aE('wink') >= 0) break;
          startAct('wink', DUR.wink, R() < 0.6 ? 1 : -1);
          pulse(S.acts.wink.k > 0 ? 'l' : 'r', 5, 0.08, 0.1);
          break;
        case 'surprise': case 'startle':
          startAct('surprise', name === 'startle' ? 0.8 : DUR.surprise, name === 'startle' ? 0.6 : 1);
          if (Math.abs(S.bounce.v) < 60) S.bounce.v -= 75;
          S.sw[0].v -= 90; S.eyeFastEnd = t + 0.4; S.blinkT = -1; S.nextBlink = t + 1.2;
          if (name === 'surprise') spawnEmote(5, 2, 110, -4);
          break;
        case 'yawn': if (aE('yawn') < 0) startAct('yawn'); break;
        case 'wave': startAct('wave'); break;
        case 'vsign':
          startAct('vsign');
          if (Math.abs(S.bounce.v) < 60) S.bounce.v -= 78;
          spawnEmote(2, 5, 130, 12);
          break;
        case 'celebrate':
          setPose('celebrate', 3.4);
          break;
        case 'think':
          startAct('think');
          spawnEmote(5, 2, 80, -8);
          break;
        case 'point':
          startAct('point');
          break;
        case 'panic':
          startAct('panic');
          if (Math.abs(S.bounce.v) < 60) S.bounce.v -= 75;
          S.sw[0].v -= 95; S.eyeFastEnd = t + 0.5;
          spawnEmote(5, 3, 130, -4);
          break;
        case 'pet':
          startAct('pet_pulse', 2.2);
          spawnEmote(1, 3, 110, 6);
          break;
        case 'smug_gl':
          startAct('smug_gl', 2.2);
          break;
        case 'swish': if (aE('swish') < 0) startAct('swish', DUR.swish, R() < 0.5 ? 1 : -1); break;
        case 'spin': if (aE('spin') < 0) startAct('spin'); break;
        case 'stretch': if (aE('stretch') < 0) startAct('stretch', DUR.stretch, R() < 0.5 ? 1 : -1); break;
        case 'hum': if (aE('hum') < 0) startAct('hum'); break;
        case 'ear': earIdle(); break;
        case 'shift': S.hipTgt = -(S.hipTgt >= 0 ? 1 : -1) * (0.5 + R() * 0.5); break;
        case 'glance':
          S.idleTarget = [(R() < 0.5 ? -1 : 1) * (0.8 + R() * 0.2), R() * 0.4 - 0.1]; S.nextGlance = t + 1.8 + R(); break;
      }
    }
    function hold(on) {
      poke();
      if (on === S.held) return;
      S.held = on; S.heldT = S.t;
      if (on) {
        delete S.acts.laugh; clearArmActs('');
        react('startle');
        S.legR.v += 45; S.legL.v -= 35;
      } else {
        S.bounce.v += 65; S.kneeBend.v += 14;
      }
    }
    function pulse(ear, amp, dur, delay) { S.pulses.push({ e: ear, a: amp, t0: S.t + (delay || 0), t1: S.t + (delay || 0) + dur }); }
    function earIdle() {
      var k = R(), ear = R() < 0.5 ? 'r' : 'l', s = ear === 'r' ? -1 : 1;
      if (k < 0.4) pulse(ear, 6 * s, 0.07);
      else if (k < 0.7) { pulse(ear, 6 * s, 0.07); pulse(ear, 5 * s, 0.07, 0.2); }
      else { var d = R() < 0.5 ? 1 : -1; S.earSw = [7 * d, 7 * d]; S.earSwEnd = S.t + 1.4 + R(); }
    }
    function director() {
      var t = S.t, keep = S.actT;
      if (t > S.nextWink) { S.nextWink = t + 40 + R() * 60; if (!S.sleepSt && !busy() && !S.petting) { react('wink'); S.actT = keep; } }
      if (t < S.nextIdle) return;
      if (S.sleepSt || S.petting || busy()) { S.nextIdle = t + 1 + R(); return; }
      var ptrIdle = t - S.ptrT > 3.5 || S.touch, pool = ptrIdle ? IDLE : IDLE_ACTIVE, tot = 0, i, name = '';
      for (i = 0; i < pool.length; i++) if (pool[i][0] !== S.lastIdle) tot += pool[i][1];
      var x = R() * tot;
      for (i = 0; i < pool.length; i++) {
        if (pool[i][0] === S.lastIdle) continue;
        x -= pool[i][1]; if (x <= 0) { name = pool[i][0]; break; }
      }
      if (!name) name = pool[0][0];
      react(name); S.actT = keep;
      S.lastIdle = name;
      S.nextIdle = t + (DUR[name] || 1.4) + (ptrIdle ? 2.2 + R() * 5 : 6 + R() * 8);
    }

    // ---------------------------------------------------------------- talk (3-viseme vowel lip-sync!)
    function plan(text, ms) {
      var out = [], s = String(text || '');
      var VO = /[oöuüôûóúòùоуおおうゆよ오우]/i;
      var VA = /[aeâáéàèäаеяあえ아에]/i;
      var V = /[aeıioöuüâîûyáéíóúàèìòùäëаеиоуыэюяあいうえお야여요유아어오우으이]/i;
      var P = /[.,!?;:…、。！？]/, i = 0, n = s.length;
      while (i < n) {
        var c = s.charAt(i);
        if (V.test(c)) {
          var vType = VO.test(c) ? 2 : VA.test(c) ? 1 : 0; // 2=O, 1=A, 0=soft
          while (i < n && V.test(s.charAt(i))) { if (VO.test(s.charAt(i))) vType = 2; i++; }
          out.push({ d: 0.11 + R() * 0.08, a: vType === 0 ? (0.45 + R() * 0.3) : (0.65 + R() * 0.35), v: vType });
          continue;
        }
        if (P.test(c)) out.push({ d: 0.25, a: 0, v: 0 });
        else if (/\s/.test(c)) out.push({ d: 0.045, a: 0, v: 0 });
        i++;
      }
      if (!out.some(function (x) { return x.a > 0; })) {
        out = []; var k = Math.max(3, Math.round((ms || 1200) / 170));
        for (i = 0; i < k; i++) out.push({ d: 0.12 + R() * 0.09, a: 0.55 + R() * 0.45, v: i % 3 });
      }
      var tot = 0; out.forEach(function (x) { tot += x.d; });
      if (ms) { var f = clamp(ms / 1000 / tot, 0.55, 1.8); out.forEach(function (x) { x.d *= f; }); tot *= f; }
      out.push({ d: 0.18, a: 0, v: 0 });
      return { syl: out, i: 0, e: 0, tot: tot };
    }
    function say(text, ms) {
      text = text == null ? '' : String(text);
      var dur = ms || clamp(500 + text.length * 65, 1200, 9000);
      if (S) {
        poke();
        S.talk = plan(text, ms || 0);
        dur = Math.max(dur, S.talk.tot * 1000 + 500);
      }
      if (text) bubble(text, dur);
      return dur;
    }

    // ---------------------------------------------------------------- loop
    function loop() {
      if (!S || raf || destroyed || document.hidden || (lazy && !visible)) return;
      S.last = performance.now();
      raf = requestAnimationFrame(tick);
    }
    function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
    function tick(now) {
      raf = 0;
      if (!S) return;
      var dt = (now - S.last) / 1000;
      if (dt < 1 / 62) { raf = requestAnimationFrame(tick); return; }
      S.last = now;
      frame(now, false, Math.min(dt, 0.05));
      S.frames++;
      if (now - S.fpsT > 1000) { inst.stats.fps = Math.round(S.frames * 1000 / (now - S.fpsT)); S.frames = 0; S.fpsT = now; stat(); }
      loop();
    }

    // ---------------------------------------------------------------- animation state update
    function trackScroll(dt) {
      var raw = 0;
      if (S.t - S.scrollT < 0.4 && dt > 0) {
        var top = el.getBoundingClientRect().top;
        if (S.elTop !== null) raw = (top - S.elTop) / dt / (S.cssScale || 1);
        S.elTop = top;
      } else S.elTop = null;
      var prev = S.ev;
      S.ev += (raw - S.ev) * Math.min(1, dt * 14);
      var dv = clamp(S.ev - prev, -400, 400);
      if (dv) { S.hairY.v -= dv * 0.05; S.crysY.v -= dv * 0.06; S.sw[0].v -= dv * 0.03; }
      if (Math.abs(S.ev) > 60) { S.glanceY = S.ev < 0 ? 0.55 : -0.45; S.glanceEnd = S.t + 0.8; }
    }

    function trackMotion(dt) {
      var sc = S.cssScale || 1, fresh = S.t - S.extT < 0.15;
      var tx = fresh ? clamp(S.extIn[0] / sc, -6000, 6000) : 0, ty = fresh ? clamp(S.extIn[1] / sc, -6000, 6000) : 0;
      var k = Math.min(1, dt * 18), px = S.extV[0], py = S.extV[1];
      S.extV[0] += (tx - px) * k; S.extV[1] += (ty - py) * k;
      var dvx = clamp(S.extV[0] - px, -500, 500), dvy = clamp(S.extV[1] - py, -500, 500);
      if (dvx || dvy) {
        S.hair.v -= dvx * 0.055; S.hairB.v -= dvx * 0.045; S.hairY.v -= dvy * 0.055;
        S.sw[0].v -= dvx * 0.12 - dvy * 0.03; S.crys.v -= dvx * 0.055; S.crysY.v -= dvy * 0.06;
        if (S.held || S.flying) {
          S.legR.v -= dvx * 0.045; S.legL.v -= dvx * 0.038;
          S.kneeR.v -= dvx * 0.035; S.kneeL.v -= dvx * 0.032;
        }
      }
      S.mov.t = clamp(Math.hypot(S.extV[0], S.extV[1]) / 900, 0, 1); S.mov.step(dt);
    }

    function update(dt) {
      var t = (S.t += dt), A = S.A, i;
      trackScroll(dt);
      trackMotion(dt);
      if (S.autoWaveAt && t > S.autoWaveAt) { S.autoWaveAt = 0; if (!S.sleepSt && !busy()) react('wave'); }

      // sleep cycle
      if (S.sleepSt === 0 && t - S.actT > S.sleepAfter && !busy() && !S.petting) { startAct('yawn'); S.sleepSt = 1; S.sleepT = t; }
      else if (S.sleepSt === 1 && t - S.sleepT > 14 && !busy()) S.sleepSt = 2;

      // petting
      S.rub *= Math.exp(-dt * (t - S.inHeadT < 0.15 ? 1.6 : 7));
      var revs = 0; for (i = 0; i < S.revs.length; i++) if (t - S.revs[i] < 1.6) revs++;
      if (!S.petting && S.rub > 90 && revs >= 2) {
        S.petting = true; if (S.sleepSt) { S.sleepSt = 0; delete S.acts.yawn; } delete S.acts.laugh; S.actT = t;
        spawnEmote(1, 2, 90, 4);
        emit('pet', {});
      } else if (S.petting && (S.rub < 30 || t - S.inHeadT > 0.5)) S.petting = false;
      director();

      // action levels
      var pet = S.pet, eW = aE('wink'), eSw = aE('swish'), eSp = aE('spin');
      pet.t = (S.petting || win('pet_pulse', 0, 0.35)) ? 1 : 0;

      S.waveL.t = win('wave', 0, 0.42);
      S.waveA.t = win('wave', 0.28, 0.55);
      S.vsignL.t = win('vsign', 0, 0.4);
      S.thinkL.t = win('think', 0, 0.42);
      S.pointL.t = win('point', 0, 0.42);
      // Both arms wave/flail cutely while dragged/carried (like 404 panic!) or during fast flights
      var carryFlail = S.held ? 1 : (S.flying && S.mov.x > 0.22 ? 1 : 0);
      S.panicL.t = Math.max(win('panic', 0, 0.42), carryFlail);

      // expression targets (mutually clean)
      S.starry.t = S.vsignL.t ? 1 : 0;
      S.curious.t = S.thinkL.t ? 1 : 0;
      S.smug.t = (S.pointL.t || win('smug_gl', 0, 0.35)) ? 1 : 0;
      var holdFlust = S.held && (t - S.heldT < 0.9 || S.mov.x > 0.4) ? 1 : 0;
      S.flust.t = Math.max(win('panic', 0, 0.42), holdFlust);
      var anyNewExpr = Math.max(S.starry.t, S.curious.t, S.smug.t, S.flust.t);
      S.happy.t = (pet.t || anyNewExpr) ? 0 : Math.max(win('laugh', 0, 0.3), win('wave', 0.2, 0.5), S.held && !holdFlust ? 1 : 0);
      S.surp.t = S.flust.t ? 0 : win('surprise', 0, 0.4) * (S.acts.surprise ? S.acts.surprise.k : 0);
      S.yawn.t = win('yawn', 0, 0.9);
      S.hum.t = win('hum', 0, 0.7);
      S.lean.t = win('stretch', 0, 0.9) * (S.acts.stretch ? S.acts.stretch.k : 0);
      S.nod.t = S.sleepSt === 2 ? 1 : 0;
      S.heldL.t = S.held ? 1 : 0;
      S.flyL.t = S.flying ? 1 : 0;

      var hoverLvl = S.hover && !S.touch ? 1 : 0;
      var wv = S.waveL.x, vs = S.vsignL.x, th = S.thinkL.x, pt = S.pointL.x, pn = S.panicL.x;
      S.perk.t = Math.max(win('laugh', 0, 0.3), wv * 0.85, vs * 1.0, pt * 0.65, pn * 1.35, S.surp.x * 1.3, hoverLvl * 0.35, Math.abs(S.lean.x) * 0.6, S.held ? 0.7 : 0);
      S.wag.t = Math.max(win('laugh', 0, 0), wv * 0.85, vs * 1.05, pt * 0.55, hoverLvl * 0.45, pet.x * 0.65, S.hum.x * 0.35, S.held ? 0.5 : 0);
      S.flat.t = Math.max(pet.x * 0.85, S.yawn.x * 0.5, S.nod.x * 0.35, pn * 0.45);
      S.droop.t = (S.sleepSt ? 0.3 : 0) + S.hum.x * 0.35 + th * 0.12;
      S.hip.t = S.hipTgt * 3.2 - pt * 2.4 + vs * 1.6;
      S.rootA.t = (fbm(t * 0.09, 51) * 0.6 - S.hipTgt * 0.25 + pt * 0.7 - th * 0.5) * DEG;

      var wk = eW >= 0 ? S.acts.wink.k : 0, wEnv = eW >= 0 ? sstep(0, 0.09, eW) * (1 - sstep(0.42, 0.6, eW)) : 0;
      S.tilt.t = (S.petting ? clamp(S.petX / 70, -1, 1) * 3.8 : 0) + wk * 2.5 * (eW >= 0 ? 1 : 0) - wv * 3.2 -
        vs * 4.0 + th * 5.2 - pt * 2.6 + pn * 2.0 * Math.sin(t * 9) - S.lean.x * 1.5 + S.yawn.x * 2 + S.nod.x * 4;
      S.headDy.t = -pet.x * 1.8 - S.yawn.x * 2.5 + S.nod.x * 4.2 - S.surp.x * 1.5 - vs * 1.4 - pn * 1.8;
      S.headDx.t = (S.petting ? clamp(S.petX / 70, -1, 1) * 1.8 : 0) - pt * 1.4 + th * 1.2;

      // tail 4-spring follow-through
      var swT = 0;
      if (eSw >= 0) { var sk = S.acts.swish.k; swT = eSw < 0.35 ? -19 * sk : eSw < 0.9 ? 12 * sk : 0; }
      S.sw[0].t = swT - S.hip.v * 1.5 - clamp(S.extV[0] * 0.025, -24, 24);
      for (i = 0; i < 4; i++) { if (i) S.sw[i].t = S.sw[i - 1].x; S.sw[i].step(dt); S.sw[i].x = clamp(S.sw[i].x, -40, 40); }
      S.spin = eSp >= 0 ? 2 * Math.PI * sstep(0, DUR.spin, eSp) : 0;
      S.spinGlow = eSp >= 0 ? Math.sin(Math.PI * eSp / DUR.spin) : 0;
      S.winkR = wk < 0 ? wEnv : 0; S.winkL = wk > 0 ? wEnv : 0;

      // talking: real-time 30fps audio sync (when voice plays) or 3-viseme syllable fallback
      var mT = 0, vOT = 0, vE = 0, voiceOn = false;
      if (S.voice) {
        var vsync = null;
        try { vsync = S.voice(); } catch (err) { vsync = null; }
        if (vsync && vsync.playing) {
          voiceOn = true;
          S.talk = null;
          S.actT = t;
          mT = clamp(vsync.amp || 0, 0, 1.15);
          vOT = vsync.vis === 2 ? 1 : 0;
          vE = clamp(vsync.energy != null ? vsync.energy : mT, 0, 1);
          if (vsync.beat && vsync.beat !== S.lastBeat) {
            S.lastBeat = vsync.beat;
            if (Math.abs(S.bounce.v) < 70) S.bounce.v -= 18 * (0.65 + 0.55 * vE);
            S.voiceNod.v += 2.4 * (0.6 + 0.5 * vE);
            pulse(R() < 0.5 ? 'r' : 'l', (R() < 0.5 ? -1 : 1) * 3.5, 0.08);
          }
        } else {
          S.lastBeat = -1;
        }
      }
      if (!voiceOn && S.talk) {
        var tk = S.talk;
        tk.e += dt;
        var sy = tk.syl[tk.i];
        while (sy && tk.e > sy.d) { tk.e -= sy.d; tk.i++; sy = tk.syl[tk.i]; }
        if (!sy) S.talk = null;
        else {
          mT = sy.a * Math.pow(Math.sin(Math.PI * clamp(tk.e / sy.d, 0, 1)), 0.7);
          vOT = sy.v === 2 ? 1 : 0;
          vE = mT * 0.65;
        }
      }
      S.mouth.f = voiceOn ? 14.0 : 7.5;
      S.mouth.d = voiceOn ? 0.85 : 0.82;
      S.visO.f = voiceOn ? 11.0 : 6.5;
      S.mouth.t = mT;
      S.visO.t = vOT;
      S.voiceE.t = vE;
      S.voiceNod.t = 0;

      // voice-driven dynamic perk, tail wag & lively head emphasis (matching Aday 3 Genki tempo!)
      var ve = clamp(S.voiceE.x, 0, 1);
      S.perk.t = Math.max(S.perk.t, ve * 0.58);
      S.wag.t = Math.max(S.wag.t, ve * 0.68);
      S.tilt.t += Math.sin(t * 2.7) * 1.45 * ve;
      S.headDy.t += S.voiceNod.x * 1.15;

      // dual-leg physics targets (dangling when held, softly tucked when flying, grounded otherwise)
      if (S.held) {
        var lag = clamp(-S.extV[0] * 0.0085, -9, 9);
        S.legR.t = clamp(lag + Math.sin(t * 4.2) * 4.2 + 1.5, -10, 10);
        S.legL.t = clamp(lag * 0.92 + Math.sin(t * 3.7 + 1.4) * 4.2 - 1.5, -10, 10);
        S.kneeR.t = clamp(8 + Math.sin(t * 4.2 - 0.8) * 5, -6, 14);
        S.kneeL.t = clamp(10 + Math.sin(t * 3.7 + 0.6) * 5, -6, 14);
      } else if (S.flying) {
        var fLag = clamp(-S.extV[0] * 0.0065, -8, 8);
        S.legR.t = clamp(fLag + 2.5, -9, 9);
        S.legL.t = clamp(fLag + 4.5, -9, 9);
        S.kneeR.t = 9;
        S.kneeL.t = 12;
      } else {
        S.legR.t = 0; S.legL.t = 0; S.kneeR.t = 0; S.kneeL.t = 0;
      }
      S.kneeBend.t = 0;

      // gaze target
      var ptrActive = !S.touch && S.ptr && t - S.ptrT < 3.5, tx = 0, ty = 0;
      if (ptrActive) { tx = S.ptr[0]; ty = S.ptr[1]; } else {
        if (t > S.nextGlance) {
          S.nextGlance = t + 1.3 + R() * 2.8;
          S.idleTarget = R() < 0.35 ? [0, 0] : [(R() * 2 - 1) * 0.75, (R() * 2 - 1) * 0.35 + 0.05];
        }
        tx = S.idleTarget[0]; ty = S.idleTarget[1];
      }
      if (t < S.glanceEnd) { tx *= 0.5; ty = S.glanceY; }
      if (S.talk || ve > 0.1 || wv > 0.3 || vs > 0.3) { tx *= 0.3; ty *= 0.3; }
      if (th > 0.3) { tx = tx * 0.35 - 0.35 * th; ty = ty * 0.35 - 0.25 * th; }
      if (pt > 0.3) { tx = tx * 0.35 - 0.45 * pt; ty = ty * 0.35; }
      if (S.happy.t) { tx *= 0.4; ty = ty * 0.4 - 0.1; }
      if (S.petting) { tx *= 0.2; ty = -0.3; }
      ty = ty * (1 - S.yawn.x) - 0.5 * S.yawn.x;
      ty = ty * (1 - S.nod.x) + 0.6 * S.nod.x;
      var fast = t < S.eyeFastEnd ? 12 : 7; S.eye.f = S.eyeY.f = fast;
      S.eye.t = tx; S.eyeY.t = ty; S.look.t = tx * 0.9; S.lookY.t = ty * 0.85;

      // step springs
      var SPR = [
        'eye', 'eyeY', 'look', 'lookY', 'happy', 'perk', 'wag', 'flat', 'pet', 'surp', 'yawn', 'hum', 'mouth', 'visO',
        'voiceE', 'voiceNod',
        'waveL', 'waveA', 'vsignL', 'thinkL', 'pointL', 'panicL', 'starry', 'curious', 'smug', 'flust',
        'tilt', 'lean', 'nod', 'droop', 'headDy', 'headDx', 'rootA', 'hip', 'bounce',
        'legR', 'legL', 'kneeR', 'kneeL', 'kneeBend', 'flyL', 'heldL',
      ];
      for (i = 0; i < SPR.length; i++) S[SPR[i]].step(dt);
      S.skA.t = S.rootA.x + S.lean.x * 2.4 * DEG; S.skH.t = S.hip.x; S.skA.step(dt); S.skH.step(dt);
      S.ra = S.rootA.x + S.lean.x * 2.4 * DEG; S.rh = S.hip.x;
      S.rise = Math.abs(S.lean.x) * 4 + S.yawn.x * 2.5 + S.vsignL.x * 2.2;
      S.shrug = S.panicL.x * 3.4 + S.surp.x * 2.0;

      // breathing
      var period = (3.9 + fbm(t * 0.07, 3) * 0.6) * (1 + 0.4 * S.nod.x);
      S.breathPh += dt * 2 * Math.PI / period;
      var b = 0.5 - 0.5 * Math.cos(S.breathPh); b = b * b * (3 - 2 * b) * 0.85 + b * 0.15;
      S.br = b;
      S.humPh += dt * 2 * Math.PI * 1.35;
      S.sway = (fbm(t * 0.13, 1) * 0.55 + Math.sin(t * 0.37) * 0.15) * DEG + S.hum.x * 1.1 * DEG * Math.sin(S.humPh * 0.5);

      // blink
      var bl = 0;
      var exprCoversEyes = Math.max(S.happy.x, S.starry.x, S.curious.x, S.smug.x, S.flust.x, S.pet.x);
      if (S.blinkT < 0 && t > S.nextBlink && exprCoversEyes < 0.25) {
        S.blinkT = t; S.blinkDur = S.sleepSt ? [0.16, 0.22, 0.3] : [0.065, 0.045, 0.12];
      }
      if (S.blinkT >= 0) {
        var e = t - S.blinkT, D = S.blinkDur;
        if (e < D[0]) bl = sstep(0, 1, e / D[0]);
        else if (e < D[0] + D[1]) bl = 1;
        else if (e < D[0] + D[1] + D[2]) bl = 1 - sstep(0, 1, (e - D[0] - D[1]) / D[2]);
        else {
          S.blinkT = -1;
          var dbl = !S.dbl && R() < 0.18;
          S.dbl = dbl;
          S.nextBlink = t + (dbl ? 0.12 : (S.sleepSt ? 2.5 + R() * 3 : 2 + R() * 4));
        }
      }
      bl *= 1 - clamp(exprCoversEyes, 0, 1);
      var both = Math.max(bl, S.has.blushPet ? 0 : sstep(0.1, 0.8, S.pet.x), sstep(0.1, 0.6, S.yawn.x), sstep(0.3, 0.9, S.nod.x), Math.abs(S.lean.x) * 0.45);
      S.blink = both; S.cR = Math.max(both, S.winkR); S.cL = Math.max(both, S.winkL);

      // ears
      if (t > S.nextTwitch) { S.nextTwitch = t + 3 + R() * 6; var w2 = R(); if (w2 < 0.45) pulse('r', -5); else if (w2 < 0.9) pulse('l', 5); else { pulse('r', -4); pulse('l', 4); } }
      var er = t < S.earSwEnd ? S.earSw[0] : 0, elv = t < S.earSwEnd ? S.earSw[1] : 0;
      for (i = S.pulses.length - 1; i >= 0; i--) {
        var pz = S.pulses[i];
        if (t > pz.t1) { S.pulses.splice(i, 1); continue; }
        if (t >= pz.t0) { if (pz.e === 'r') er += pz.a; else elv += pz.a; }
      }
      S.earR.t = er; S.earL.t = elv;
      S.earR.step(dt); S.earL.step(dt);
      var ve2 = clamp(S.voiceE.x, 0, 1);
      S.tailPh += dt * (1.7 + clamp(S.wag.x, 0, 1.2) * 5.2 + ve2 * 1.4) * (1 - 0.5 * S.nod.x);
      S.wavePh += dt * 2 * Math.PI * (1.45 + ve2 * 0.85);
      S.vsignPh += dt * (4.1 + ve2 * 2.5);
      S.pointPh += dt * (2.0 + ve2 * 1.6);
      S.panicPh += dt * 2 * Math.PI * (S.held ? (4.1 + S.mov.x * 1.5 + ve2 * 1.1) : (3.3 + ve2 * 1.5));

      // head pose
      var hp = A.head, bd = bodyDisp(hp[0], hp[1]);
      var headAng = S.look.x * 2.8 * DEG + fbm(t * 0.21, 7) * 0.7 * DEG + S.sway * 0.6 - S.lookY.x * S.look.x * 0.8 * DEG;
      headAng += S.bounce.x * 0.0012 + S.tilt.x * DEG + S.hum.x * 2.6 * DEG * Math.sin(S.humPh);
      S.headAng = headAng;
      S.headT = [bd[0] - hp[0] + S.look.x * 1.5 + S.headDx.x, bd[1] - hp[1] + S.lookY.x * 1.6 + S.headDy.x + S.mouth.x * 0.5];
      S.par = [S.look.x * 4.2, S.lookY.x * 2.7];

      // hair inertia
      var hx2 = S.headT[0] + S.par[0] * 0.75 + headAng * 120, vx = 0;
      if (S.prevHead !== null && dt > 0.001) vx = (hx2 - S.prevHead) / dt;
      if (dt > 0.001) S.prevHead = hx2;
      S.hvx = S.hvx === undefined ? 0 : S.hvx + (vx - S.hvx) * Math.min(1, dt * 12);
      var ex = clamp(-S.extV[0] * 0.0065, -7, 7), ey = clamp(-S.extV[1] * 0.0045, -5, 5), mv = S.mov.x;
      S.hair.t = clamp(-S.hvx * 0.095, -3.5, 3.5) + fbm(t * 0.4, 11) * 0.65 + ex;
      S.hairB.t = clamp(-S.hvx * 0.075, -3.0, 3.0) + fbm(t * 0.3, 13) * 0.55 + ex * 0.85;
      S.hairY.t = ey;
      S.hair.step(dt); S.hairB.step(dt); S.hairY.step(dt);
      S.hair.x = clamp(S.hair.x, -4.5 - 6.5 * mv, 4.5 + 6.5 * mv);
      S.hairB.x = clamp(S.hairB.x, -3.5 - 5.5 * mv, 3.5 + 5.5 * mv);
      S.hairY.x = clamp(S.hairY.x, -5.5 - 4.5 * mv, 5.5 + 4.5 * mv);

      // crystal float
      var cp = apply(headAff(0.3), A.crystal[0], A.crystal[1]);
      S.crys.t = cp[0] - A.crystal[0]; S.crysY.t = cp[1] - A.crystal[1];
      S.crys.step(dt); S.crysY.step(dt);
      S.crysY.x = clamp(S.crysY.x, cp[1] - A.crystal[1] - 14, cp[1] - A.crystal[1] + 14);

      // wave arm swing (degrees -> rad)
      S.waveRot = S.waveA.x * (S.has.wave ? 11 : 9) * DEG * Math.sin(S.wavePh);
      S.waveWristRot = S.waveA.x * 6.5 * DEG * Math.sin(S.wavePh - 0.58);

      // ambient + contextual emote particles
      S.emoteAcc += dt;
      if (S.emoteAcc > 0.72) {
        S.emoteAcc = 0;
        if (S.pet.x > 0.55) spawnEmote(1, 1, 95, 6);
        else if (S.sleepSt === 2) spawnEmote(3, 1, 55, -6);
        else if (S.starry.x > 0.65) spawnEmote(2, 1, 125, 14);
      }
      embers(dt);
    }

    function bodyW(y) { return sstep(S.A.waist[1], S.A.chest[1], y); }
    function rootDisp(x, y, a, h) {
      var A = S.A, fx = A.feet[0], fy = A.feet[1] - 8;
      var wl = sstep(fy, fy - 110, y);
      var hb = y > A.hip_y ? sstep(fy, A.hip_y, y) : 1 - 0.55 * sstep(A.hip_y, A.chest[1], y);
      return [-(y - fy) * a * wl + h * hb, (x - fx) * a * wl];
    }
    function bodyDisp(x, y) {
      var A = S.A, w = bodyW(y), a = S.sway * w, px = A.waist[0], py = A.waist[1];
      var dx = x - px, dy = y - py;
      var nx = px + dx - dy * a, ny = py + dy + dx * a;
      var b = S.br, up = sstep(A.waist[1], A.head[1] + 40, y);
      ny -= (b * 1.4 + 0.15) * w * (0.6 + 0.4 * up);
      nx += (x - px) * b * 0.006 * w;
      // 2.5D gentle upper-torso yaw turn + shoulder shrug
      var tYaw = S.look.x * 0.24 * w;
      var sideN = clamp((x - px) / 95, -1.2, 1.2);
      nx += tYaw * 2.8 * (1 - 0.25 * sideN * sideN) - (x - px) * tYaw * sideN * 0.028;
      ny -= S.shrug * sstep(A.chest[1] + 35, A.chest[1] - 35, y);
      ny += S.bounce.x * 0.11 * w + S.kneeBend.x * 0.28 * sstep(A.feet[1], A.hip_y, y);
      ny -= S.rise * sstep(A.hip_y, A.chest[1], y);
      var r = rootDisp(x, y, S.ra, S.rh);
      return [nx + r[0], ny + r[1]];
    }
    function headAff(z) {
      var hp = S.A.head, m = arot(S.headAng, hp[0], hp[1]);
      return amul(amove(S.headT[0] + S.par[0] * z, S.headT[1] + S.par[1] * z), m);
    }

    // True 2.5D spherical/cylindrical perspective warp on head-group vertices (consistent across face + patches!)
    function warp25D(x, y, z) {
      var fc = S.A.face_center, yaw = S.look.x, pitch = S.lookY.x;
      var dx = x - fc[0], dy = y - fc[1];
      var nx = clamp(dx / 76, -1.45, 1.45), ny = clamp(dy / 80, -1.45, 1.45);
      // Cylindrical foreshortening: turning right compresses right cheek slightly & reveals left cheek
      var sx = 1 - yaw * nx * 0.055;
      var sy = 1 - pitch * ny * 0.04;
      var bulgeX = yaw * (2.2 * (1 - 0.38 * nx * nx) + 1.8 * z);
      var bulgeY = pitch * (1.7 * (1 - 0.35 * ny * ny) + 1.3 * z) + yaw * nx * ny * 0.9;
      return [fc[0] + dx * sx + bulgeX, fc[1] + dy * sy + bulgeY];
    }

    // Unified anatomical limb deformer: shoulder cap is ALWAYS 100% locked to bodyDisp (zero detachment!)
    function deformArm(p, v0, cnt, sh, el, wr, cfg) {
      var pos = S.pos, rest = S.rest;
      var shB = bodyDisp(sh[0], sh[1]);
      var elB = bodyDisp(el[0], el[1]);
      var wrB = bodyDisp(wr[0], wr[1]);
      var shAng = cfg.shAng || 0, elAng = cfg.elAng || 0, wrAng = cfg.wrAng || 0;
      var isLeft = !!cfg.isLeft, mode = cfg.mode || 'up_r';
      var hdShift = cfg.hdShift || null;
      // Rotate elbow & wrist anchors through shoulder angle so downstream pivots stay exact
      var elP = shAng ? rotAbout(elB, shB, shAng) : elB;
      var wrP = shAng ? rotAbout(wrB, shB, shAng) : wrB;
      if (elAng) wrP = rotAbout(wrP, elP, elAng);

      for (var i = 0; i < cnt; i++) {
        var o = v0 + i * 2, ax = rest[o], ay = rest[o + 1];
        var q = bodyDisp(ax, ay);

        // 1. Shoulder-locked upper-arm weight: strictly 0 inside shoulder socket & inner torso overlap!
        var dSh = Math.hypot(ax - sh[0], ay - sh[1]);
        var wSh = sstep(22, 68, dSh);
        if (isLeft) wSh *= sstep(sh[0] - 6, sh[0] + 28, ax);
        else wSh *= sstep(sh[0] + 6, sh[0] - 28, ax);

        if (shAng && wSh > 0) q = rotAbout(q, shB, shAng * wSh);

        // 2. Forearm rotation around elbow (isolated from shoulder cap!)
        var wEl = 0;
        if (mode === 'up_r') {
          wEl = sstep(el[1] + 6, el[1] - 42, ay) * sstep(sh[0] - 12, sh[0] - 44, ax);
        } else if (mode === 'point_r') {
          wEl = sstep(el[0] + 10, el[0] - 44, ax) * sstep(sh[0] - 18, sh[0] - 48, ax);
        } else if (mode === 'think_r') {
          wEl = sstep(el[1] - 6, el[1] - 60, ay) * sstep(el[0] + 10, el[0] + 55, ax);
        } else if (mode === 'up_l') {
          wEl = sstep(el[1] + 6, el[1] - 44, ay) * sstep(el[0] - 2, el[0] - 34, ax);
        } else if (mode === 'rest_l') {
          wEl = sstep(sh[1] + 30, el[1] + 10, ay);
        }
        if (elAng && wEl > 0) q = rotAbout(q, elP, elAng * wEl);

        // 3. Wrist overlapping action (hand/fingers only)
        if (wrAng) {
          var wWr = 0;
          if (mode === 'up_r' || mode === 'up_l') wWr = sstep(wr[1] + 8, wr[1] - 22, ay) * (wEl > 0.2 ? 1 : 0);
          else if (mode === 'point_r') wWr = sstep(wr[0] + 10, wr[0] - 20, ax);
          if (wWr > 0) q = rotAbout(q, wrP, wrAng * wWr);
        }

        // 4. Optional subtle head-chin coupling for think_arm fingertips
        if (hdShift && wEl > 0) {
          q[0] += hdShift[0] * wEl;
          q[1] += hdShift[1] * wEl;
        }
        pos[o] = q[0]; pos[o + 1] = q[1];
      }
    }

    // Unified independent leg + shoe deformer (zero ankle gap!)
    function legDisp(side, x, y) {
      var A = S.A, q = bodyDisp(x, y);
      var air = Math.max(S.heldL.x, S.flyL.x);
      var hip = side === 'r' ? A.hip_r : A.hip_l;
      var knee = side === 'r' ? A.knee_r : A.knee_l;
      var ankle = side === 'r' ? A.ankle_r : A.ankle_l;
      if (!hip || !knee) return q;

      // Subtle grounded knee-cushion bend on bounce/land
      var kb = S.kneeBend.x * (1 - air);
      if (Math.abs(kb) > 0.01 && ankle) {
        var wk = Math.sin(Math.PI * clamp((y - hip[1]) / Math.max(40, ankle[1] - hip[1]), 0, 1));
        q[0] += (side === 'r' ? -1 : 1) * kb * 0.25 * wk;
        q[1] += kb * 0.16 * sstep(ankle[1], hip[1], y);
      }

      if (air > 0.002) {
        var hAng = clamp(side === 'r' ? S.legR.x : S.legL.x, -11, 11) * DEG * air;
        var kAng = clamp(side === 'r' ? S.kneeR.x : S.kneeL.x, -8, 15) * DEG * air;
        var hpB = bodyDisp(hip[0], hip[1]);
        var knB = bodyDisp(knee[0], knee[1]);
        // keep upper thigh anchored smoothly under the pleated skirt hem (zero peeking corner!)
        var wHip = sstep(hip[1] + 18, hip[1] + 74, y);
        if (wHip > 0 && hAng) q = rotAbout(q, hpB, hAng * wHip);
        var knP = hAng ? rotAbout(knB, hpB, hAng * sstep(hip[1] + 18, hip[1] + 74, knee[1])) : knB;
        var wKnee = sstep(knee[1] - 10, knee[1] + 32, y);
        if (wKnee > 0 && kAng) q = rotAbout(q, knP, kAng * wKnee);
      }
      return q;
    }

    function embers(dt) {
      var E = S.embers, A = S.A, tr = rootDisp(A.tail[0], A.tail[1], S.ra, S.rh);
      S.emberAcc += dt * (1.1 + S.wag.x * 1.5 + S.spinGlow * 3) * (1 - 0.6 * S.nod.x);
      while (S.emberAcc > 1 && E.length < S.MAXP) {
        S.emberAcc -= 1;
        var fromCrystal = R() < 0.32 + S.spinGlow * 0.5;
        var x, y;
        if (fromCrystal) { x = A.crystal[0] + S.crys.x + (R() - 0.5) * 60; y = A.crystal[1] + S.crysY.x + (R() - 0.3) * 30; }
        else { x = A.tail_tip[0] + tr[0] - 30 + (R() - 0.3) * 80; y = A.tail_tip[1] + tr[1] + 10 + (R() - 0.2) * 70; }
        E.push({ k: 0, x: x, y: y, vx: (R() - 0.5) * 8, vy: -8 - R() * 14, g: 0, life: 0, max: 2.2 + R() * 2.6, s: 1.7 + R() * 2.2, ph: R() * 10 });
      }
      for (var i = E.length - 1; i >= 0; i--) {
        var p = E[i]; p.life += dt;
        if (p.life > p.max) { E.splice(i, 1); continue; }
        if (p.g) p.vy += p.g * dt;
        if (p.k === 4) p.ph += dt * 7.5;
        p.vx += (fbm(S.t * 0.8 + p.ph, 5) * (p.k === 0 ? 10 : 6) - p.vx * 0.6) * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
      }
    }

    // ---------------------------------------------------------------- deform + draw
    function eyeLocal(eid) {
      var E = S.rig.eyes[eid], c = eid === 'r' ? S.cR : S.cL;
      var sq = 1 - 0.82 * sstep(0, 1, c) - S.droop.x * (1 - c);
      var wd = 1 + (S.has.surprise ? 0.04 : 0.13) * clamp(S.surp.x, 0, 1.2);
      // 2.5D eye perspective: translate to spherical warped eye center + foreshorten horizontally on far side
      var ec = E.center, fc = S.A.face_center, yaw = S.look.x;
      var nx = clamp((ec[0] - fc[0]) / 76, -1.2, 1.2);
      var wp = warp25D(ec[0], ec[1], 0.48);
      var fx = clamp(1 - yaw * nx * 0.07, 0.86, 1.14);
      var persp = amul(amove(wp[0] - ec[0], wp[1] - ec[1]), ascale(fx, 1, ec[0], ec[1]));
      return amul(persp, amul(ascale(wd, wd, ec[0], ec[1]), ascaleY(sq, E.lid)));
    }

    function frame(now, still, dt) {
      if (!S) return;
      if (!still) update(dt);
      else if (S.headAng === undefined) update(0.0001);

      var gl = S.gl, L = S.L, A = S.A, pos = S.pos, rest = S.rest, t = S.t;
      var parts = S.parts, i, n, o, q;

      var happy = clamp(S.happy.x, 0, 1), surp = clamp(S.surp.x, 0, 1.2), yawn = clamp(S.yawn.x, 0, 1);
      var starry = clamp(S.starry.x, 0, 1), curious = clamp(S.curious.x, 0, 1);
      var smug = clamp(S.smug.x, 0, 1), flust = clamp(S.flust.x, 0, 1), petB = clamp(S.pet.x, 0, 1);
      var wv = clamp(S.waveL.x, 0, 1), vs = clamp(S.vsignL.x, 0, 1), th = clamp(S.thinkL.x, 0, 1);
      var pt = clamp(S.pointL.x, 0, 1), pn = clamp(S.panicL.x, 0, 1);

      var maxAltR = Math.max(S.has.wave ? wv : 0, S.has.vsign ? vs : 0, S.has.think ? th : 0, S.has.point ? pt : 0, S.has.panicR ? pn : 0);
      var fullFace = Math.max(
        S.has.starry ? starry : 0, S.has.curious ? curious : 0, S.has.smug ? smug : 0,
        S.has.flustered ? flust : 0, S.has.blushPet ? petB : 0,
        S.has.surprise ? sstep(0.15, 0.55, surp) : 0, S.has.yawn ? sstep(0.15, 0.65, yawn) : 0
      );

      var mo = clamp(S.mouth.x, 0, 1.2), mOpen = sstep(0.05, 0.52, mo) * (1 - sstep(0.1, 0.45, yawn)), vo = clamp(S.visO.x, 0, 1);
      var mw = [[happy * (1 - mOpen * 0.9), 1, 1]], talkPart = S.has.talk ? 'talk' : 'happy_mouth';
      if (!S.has.talk) mw.push([mOpen, 1, 0.8 + 0.2 * mo]);
      if (!S.has.yawn) mw.push([yawn, 0.92, 1.35]);
      if (!S.has.surprise) mw.push([0.85 * clamp(surp, 0, 1), 0.62, 0.85]);
      var ma = 0, msx = 0, msy = 0, mws = 0;
      for (i = 0; i < mw.length; i++) { ma = Math.max(ma, mw[i][0]); msx += mw[i][0] * mw[i][1]; msy += mw[i][0] * mw[i][2]; mws += mw[i][0]; }
      if (mws > 1e-3) { msx /= mws; msy /= mws; } else { msx = 1; msy = 1; }
      var mp = S.byId.mouth ? S.byId.mouth.d : { x: 230, y: 223, w: 34, h: 26 }, mcx = mp.x + mp.w / 2, mcy = mp.y + mp.h * 0.3;
      var wr = S.waveRot, W = A.arm_r_wrist, EL = A.arm_r_elbow, hmArm = null, pw = null;
      var fc = A.face_center;

      for (n = 0; n < parts.length; n++) {
        var p = parts[n], id = p.id, d = p.d, cnt = (p.nx + 1) * (p.ny + 1), v0 = p.v0 * 2;
        p.alpha = 1; p.bright = 0; p.mask = null;
        var grp = d.group, m = null;

        // ---- skirt + jacket-hem inertia
        if (id === 'skirt') {
          for (i = 0; i < cnt; i++) {
            o = v0 + i * 2; var sx = rest[o], sy = rest[o + 1], u0 = sstep(d.y + 8, d.y + d.h, sy);
            q = bodyDisp(sx, sy); var r1 = rootDisp(sx, sy, S.ra, S.rh), r2 = rootDisp(sx, sy, S.skA.x, S.skH.x);
            pos[o] = q[0] + (r2[0] - r1[0]) * u0; pos[o + 1] = q[1] + (r2[1] - r1[1]) * u0;
          }
          continue;
        }
        // ---- independent split legs & shoes (v3)
        if (grp === 'leg_r' || grp === 'shoe_r') {
          for (i = 0; i < cnt; i++) { o = v0 + i * 2; q = legDisp('r', rest[o], rest[o + 1]); pos[o] = q[0]; pos[o + 1] = q[1]; }
          continue;
        }
        if (grp === 'leg_l' || grp === 'shoe_l') {
          for (i = 0; i < cnt; i++) { o = v0 + i * 2; q = legDisp('l', rest[o], rest[o + 1]); pos[o] = q[0]; pos[o + 1] = q[1]; }
          continue;
        }
        if (grp === 'static' && id !== 'legwear') { for (i = 0; i < cnt * 2; i++) pos[v0 + i] = rest[v0 + i]; continue; }
        // ---- body (topwear with lower jacket-tail cloth inertia!)
        if (grp === 'body' || id === 'legwear') {
          if (id === 'topwear') {
            var wx = A.waist[0], wy = A.waist[1];
            for (i = 0; i < cnt; i++) {
              o = v0 + i * 2; var tx2 = rest[o], ty2 = rest[o + 1];
              q = bodyDisp(tx2, ty2);
              var flap = sstep(wy - 6, wy + 78, ty2) * sstep(22, 54, Math.abs(tx2 - wx));
              if (flap > 0) {
                var rr1 = rootDisp(tx2, ty2, S.ra, S.rh), rr2 = rootDisp(tx2, ty2, S.skA.x, S.skH.x);
                q[0] += (rr2[0] - rr1[0]) * flap * 0.85 + clamp(-S.extV[0] * 0.004, -5, 5) * flap;
                q[1] += (rr2[1] - rr1[1]) * flap * 0.5;
              }
              pos[o] = q[0]; pos[o + 1] = q[1];
            }
          } else {
            for (i = 0; i < cnt; i++) { o = v0 + i * 2; q = bodyDisp(rest[o], rest[o + 1]); pos[o] = q[0]; pos[o + 1] = q[1]; }
          }
          continue;
        }

        // ---- LEFT ARMS (arm_l <-> panic_arm_l, shoulder-locked!)
        if (grp === 'arm_l') {
          var lBreath = (S.br - 0.5) * 1.8 * DEG - S.hip.x * 0.4 * DEG - pn * 6 * DEG;
          if (A.arm_l_elbow && A.arm_l_wrist) {
            deformArm(p, v0, cnt, A.shoulder_l, A.arm_l_elbow, A.arm_l_wrist, { isLeft: true, mode: 'rest_l', shAng: lBreath * 0.5, elAng: lBreath });
          } else {
            for (i = 0; i < cnt; i++) { o = v0 + i * 2; q = bodyDisp(rest[o], rest[o + 1]); pos[o] = q[0]; pos[o + 1] = q[1]; }
          }
          if (S.has.panicL) p.alpha = 1 - sstep(0.32, 0.56, pn);
          continue;
        }
        if (grp === 'panic_arm_l') {
          p.alpha = sstep(0.38, 0.62, pn);
          if (p.alpha > 0.003) {
            var fAmpL = S.held ? (1.25 + S.mov.x * 0.5) : 1.0;
            var pAngL = Math.sin(S.panicPh + 0.9) * 5.8 * fAmpL * DEG - (1 - pn) * 7 * DEG;
            var pWrL = Math.sin(S.panicPh + 0.3) * 6.2 * fAmpL * DEG;
            deformArm(p, v0, cnt, A.shoulder_l, A.panic_l_elbow || A.shoulder_l, A.panic_l_wrist || A.shoulder_l,
              { isLeft: true, mode: 'up_l', shAng: 0, elAng: pAngL, wrAng: pWrL });
          }
          continue;
        }

        // ---- RIGHT ARMS (rest arm_r + 5 shoulder-locked alt poses, crisp ghost-free swap!)
        if (grp === 'arm_r') {
          p.alpha = 1 - sstep(0.32, 0.56, maxAltR);
          if (p.alpha > 0.003) {
            hmArm = headAff(0.15);
            var hwW = 0.6 * sstep(A.arm_r_elbow_y, A.arm_r_hand_y, W[1]), qa = bodyDisp(W[0], W[1]), qb = apply(hmArm, W[0], W[1]);
            pw = [qa[0] + (qb[0] - qa[0]) * hwW, qa[1] + (qb[1] - qa[1]) * hwW];
            var pe = bodyDisp(EL[0], EL[1]), antic = -6.5 * DEG * sstep(0, 0.45, maxAltR);
            for (i = 0; i < cnt; i++) {
              o = v0 + i * 2; var x = rest[o], y = rest[o + 1];
              var q1 = bodyDisp(x, y), q2 = apply(hmArm, x, y), hw = 0.6 * sstep(A.arm_r_elbow_y, A.arm_r_hand_y, y);
              var pp = [q1[0] + (q2[0] - q1[0]) * hw, q1[1] + (q2[1] - q1[1]) * hw];
              if (!S.has.wave && wr) {
                var wh = sstep(W[1] - 2, W[1] - 14, y) * sstep(W[0] - 22, W[0] - 8, x);
                if (wh > 0) pp = rotAbout(pp, pw, wr * wh);
              }
              if (antic) { var wl2 = sstep(EL[1] - 4, EL[1] - 46, y) * sstep(A.shoulder_r[0] - 8, A.shoulder_r[0] - 40, x); if (wl2 > 0) pp = rotAbout(pp, pe, antic * wl2); }
              pos[o] = pp[0]; pos[o + 1] = pp[1];
            }
          }
          continue;
        }
        if (grp === 'wave') {
          p.alpha = sstep(0.38, 0.62, wv);
          if (p.alpha > 0.003) {
            var wEl = A.wave_elbow || A.wave_pivot || [d.x + d.w * 0.38, d.y + d.h * 0.78];
            var wWr = A.wave_wrist || [wEl[0] + 10, wEl[1] - 70];
            var wSettle = (1 - wv) * 9 * DEG;
            deformArm(p, v0, cnt, A.shoulder_r, wEl, wWr, {
              mode: 'up_r',
              shAng: wr * 0.16,
              elAng: wr + wSettle,
              wrAng: S.waveWristRot,
            });
          }
          continue;
        }
        if (grp === 'vsign') {
          p.alpha = sstep(0.38, 0.62, vs);
          if (p.alpha > 0.003) {
            var vBob = Math.sin(S.vsignPh) * (3.2 + clamp(S.voiceE.x, 0, 1) * 1.8) * DEG * vs + (1 - vs) * 9 * DEG;
            var vWr = Math.sin(S.vsignPh - 0.6) * (3.8 + clamp(S.voiceE.x, 0, 1) * 1.8) * DEG * vs;
            deformArm(p, v0, cnt, A.shoulder_r, A.vsign_elbow, A.vsign_wrist, {
              mode: 'up_r', shAng: vBob * 0.14, elAng: vBob, wrAng: vWr,
            });
          }
          continue;
        }
        if (grp === 'think') {
          p.alpha = sstep(0.38, 0.62, th);
          if (p.alpha > 0.003) {
            var tTap = Math.sin(t * 2.2) * 1.8 * DEG * th - (1 - th) * 5 * DEG;
            deformArm(p, v0, cnt, A.shoulder_r, A.think_elbow, A.think_wrist, {
              mode: 'think_r', shAng: 0, elAng: tTap,
              hdShift: [S.headT[0] * 0.25 + S.par[0] * 0.15, S.headT[1] * 0.25 + S.par[1] * 0.15],
            });
          }
          continue;
        }
        if (grp === 'point') {
          p.alpha = sstep(0.38, 0.62, pt);
          if (p.alpha > 0.003) {
            var pFlourish = Math.sin(S.pointPh) * (2.2 + clamp(S.voiceE.x, 0, 1) * 1.4) * DEG * pt + (1 - pt) * 8 * DEG;
            var pWr2 = Math.sin(S.pointPh - 0.5) * (3.4 + clamp(S.voiceE.x, 0, 1) * 1.6) * DEG * pt;
            deformArm(p, v0, cnt, A.shoulder_r, A.point_elbow, A.point_wrist, {
              mode: 'point_r', shAng: pFlourish * 0.22, elAng: pFlourish, wrAng: pWr2,
            });
          }
          continue;
        }
        if (grp === 'panic_arm_r') {
          p.alpha = sstep(0.38, 0.62, pn);
          if (p.alpha > 0.003) {
            var fAmpR = S.held ? (1.25 + S.mov.x * 0.5) : 1.0;
            var pAngR = Math.sin(S.panicPh) * 6.4 * fAmpR * DEG + (1 - pn) * 8 * DEG;
            var pWrR = Math.sin(S.panicPh - 0.5) * 6.5 * fAmpR * DEG;
            deformArm(p, v0, cnt, A.shoulder_r, A.panic_r_elbow, A.panic_r_wrist, {
              mode: 'up_r', shAng: pAngR * 0.14, elAng: pAngR, wrAng: pWrR,
            });
          }
          continue;
        }
        if (grp === 'tail') { deformTail(p, v0, cnt); continue; }

        // ---- HEAD GROUP (with true 2.5D perspective mesh warp!)
        m = headAff(d.z || 0);
        var local = null, use25D = true, z25 = d.z || 0;
        if (id === 'ear_r' || id === 'ear_l') {
          // Flexible root-locked fox ear mesh + exact 2.5D head perspective lockstep -> ZERO hairline separation!
          var root = A[id], sgn = id === 'ear_r' ? -1 : 1, fl = S.flat.x;
          var tip = A[id + '_tip'] || [root[0] + sgn * 36, A[id + '_tip_y'] || root[1] - 58];
          var edx = tip[0] - root[0], edy = tip[1] - root[1], elen2 = Math.max(100, edx * edx + edy * edy);
          var ang = (id === 'ear_r' ? S.earR.x : S.earL.x) * DEG - sgn * S.perk.x * 3.4 * DEG + sgn * fl * 10.5 * DEG;
          var mEar = headAff(0.15);
          for (i = 0; i < cnt; i++) {
            o = v0 + i * 2; var ex = rest[o], ey = rest[o + 1];
            // u <= 0.14 (ear base tucked behind front_hair crown) stays 100% locked; tip curves organically!
            var u = clamp(((ex - root[0]) * edx + (ey - root[1]) * edy) / elen2, 0, 1);
            var w = Math.pow(sstep(0.14, 1.0, u), 1.35);
            var qE = w > 0 ? rotAbout([ex, ey], root, ang * w) : [ex, ey];
            var stE = (S.perk.x * 0.055 - fl * 0.045) * w;
            qE[0] += edx * stE; qE[1] += edy * stE;
            var wpE = warp25D(qE[0], qE[1], 0.15);
            var rE = apply(mEar, wpE[0], wpE[1]);
            pos[o] = rE[0]; pos[o + 1] = rE[1];
          }
          continue;
        } else if (/^(eyewhite|iris|lash)_/.test(id)) {
          use25D = false; // eyeLocal already bakes exact 2.5D spherical offset + horizontal foreshortening!
          var eid = id.slice(-1), c = eid === 'r' ? S.cR : S.cL;
          local = eyeLocal(eid);
          if (id.indexOf('iris') === 0) {
            var fz = 1 - Math.max(happy, surp * 0.5, fullFace);
            local = amul(local, amove(S.eye.x * 2.8 * fz, S.eyeY.x * 1.6 * fz));
            p.bright = 0.045 + 0.035 * Math.sin(t * 3.1 + (eid === 'r' ? 0 : 1.1)) + happy * 0.06;
            var ew = S.byId['eyewhite_' + eid].d, inv = ainv(amul(m, eyeLocal(eid)));
            p.mask = amul([1 / ew.w, 0, 0, 1 / ew.h, -ew.x / ew.w, -ew.y / ew.h], inv); p.maskTex = S.byId['eyewhite_' + eid].tex;
          }
          p.alpha = (1 - sstep(0.72, 1, c)) * (1 - sstep(0.35, 0.72, fullFace));
        } else if (id === 'brow_r' || id === 'brow_l') {
          z25 = 0.54;
          var cb = id === 'brow_r' ? S.cR : S.cL;
          local = amove(0, cb * 1.2 + S.droop.x * 1.5 - happy * 0.6 - surp * 2.4 - yawn * 1.2);
          p.alpha = 1 - sstep(0.3, 0.68, fullFace);
        } else if (id === 'mouth') {
          z25 = 0.48;
          p.alpha = (1 - sstep(0.3, 0.68, Math.max(fullFace, happy))) * (1 - sstep(0.15, 0.5, mOpen));
        } else if (id === 'blink_r' || id === 'blink_l') {
          z25 = 0.48;
          p.alpha = sstep(0.5, 0.92, id === 'blink_r' ? S.cR : S.cL) * (1 - Math.max(happy, fullFace));
        } else if (id === 'happy_eyes') {
          z25 = 0.48;
          p.alpha = happy * (1 - fullFace);
        } else if (id === talkPart || id === 'happy_mouth') {
          z25 = 0.48;
          if (id === talkPart && id !== 'happy_mouth') {
            var aVis = mOpen * (S.has.talkS ? sstep(0.45, 0.78, mo) : 1) * (1 - (S.has.talkO ? vo : 0));
            p.alpha = aVis;
            local = ascale(1, 0.85 + 0.15 * mo, mcx, mcy);
          } else {
            p.alpha = ma * (1 - fullFace);
            local = ascale(msx, msy, mcx, mcy);
          }
        } else if (id === 'talk_s') {
          z25 = 0.48;
          p.alpha = mOpen * (1 - sstep(0.45, 0.78, mo)) * (1 - (S.has.talkO ? vo * 0.85 : 0));
          local = ascale(1, 0.9 + 0.1 * mo, mcx, mcy);
        } else if (id === 'talk_o') {
          z25 = 0.48;
          p.alpha = mOpen * vo;
          local = ascale(0.95 + 0.1 * mo, 0.88 + 0.18 * mo, mcx, mcy);
        } else if (id === 'surprise') {
          z25 = 0.48; p.alpha = sstep(0.12, 0.52, surp) * (1 - flust);
        } else if (id === 'yawn') {
          z25 = 0.48; p.alpha = sstep(0.12, 0.68, yawn);
        } else if (id === 'starry') {
          z25 = 0.48; p.alpha = sstep(0.12, 0.55, starry);
          p.bright = 0.05 + 0.055 * Math.sin(t * 7.5);
        } else if (id === 'curious') {
          z25 = 0.48; p.alpha = sstep(0.12, 0.55, curious);
        } else if (id === 'smug') {
          z25 = 0.48; p.alpha = sstep(0.12, 0.55, smug);
        } else if (id === 'flustered') {
          z25 = 0.48; p.alpha = sstep(0.12, 0.52, flust);
        } else if (id === 'blush_pet') {
          z25 = 0.48; p.alpha = sstep(0.12, 0.62, petB);
        } else if (id === 'crystal' || id === 'crystal_glow') {
          use25D = false;
          var cx = A.crystal[0], cy = A.crystal[1];
          var bob = Math.sin(t * 1.55) * 2.4 + fbm(t * 0.5, 21) * 1.2;
          var rot = fbm(t * 0.35, 23) * 3.2 * DEG, spinX = Math.cos(S.spin || 0);
          m = amove(S.crys.x, S.crysY.x + bob);
          local = amul(arot(rot, cx, cy), ascale(spinX, 1, cx, cy));
          var pulse2 = 0.5 + 0.5 * Math.sin(t * 2.1) * 0.7 + fbm(t * 0.9, 29) * 0.3;
          var vg = clamp(S.voiceE.x, 0, 1);
          if (id === 'crystal') p.bright = 0.1 * pulse2 + Math.max(happy, starry) * 0.16 + S.spinGlow * 0.28 + vg * 0.14;
          else p.alpha = 0.45 + 0.55 * pulse2 + Math.max(happy, starry) * 0.35 + S.spinGlow * 0.5 + vg * 0.25;
        }
        if (p.alpha <= 0.003) continue;
        if (local) m = amul(m, local);

        // Multi-zone phased hair physics + 2.5D warp
        if (id === 'front_hair' || id === 'back_hair') {
          var sw = id === 'front_hair' ? S.hair.x : S.hairB.x, top = A.hair_top, bot = d.y + d.h, cxh = d.x + d.w / 2;
          var flare = (S.heldL.x + S.flyL.x) * 3.2;
          for (i = 0; i < cnt; i++) {
            o = v0 + i * 2; var hx = rest[o], hy = rest[o + 1];
            var u = clamp((hy - top) / (bot - top), 0, 1), wgt = Math.pow(u, 1.55);
            var side = clamp((hx - cxh) / (d.w * 0.5), -1, 1);
            // Left sidelock / center bangs / right sidelock phased motion
            var lockAmp = id === 'front_hair' ? (0.68 + 0.58 * side * side) : (0.85 + 0.35 * Math.abs(side));
            var phaseShift = side * 0.65;
            var dxh = sw * wgt * lockAmp + fbm(t * 0.58 + phaseShift, 31) * 0.75 * wgt * lockAmp + side * flare * wgt;
            var dyh = -Math.abs(sw) * 0.16 * wgt + S.hairY.x * wgt;
            var wp = warp25D(hx + dxh, hy + dyh, z25);
            var r2 = apply(m, wp[0], wp[1]);
            pos[o] = r2[0]; pos[o + 1] = r2[1];
          }
          continue;
        }
        // Face mesh: smooth radial z from jaw (0.20) to center features (0.48) so patches stay 100% locked!
        if (id === 'face') {
          for (i = 0; i < cnt; i++) {
            o = v0 + i * 2; var fx = rest[o], fy = rest[o + 1];
            var rDist = Math.hypot((fx - fc[0]) / 68, (fy - fc[1]) / 72);
            var zf = 0.48 - 0.28 * sstep(0.45, 1.15, rDist);
            var wpf = warp25D(fx, fy, zf);
            var rf = apply(m, wpf[0], wpf[1]);
            pos[o] = rf[0]; pos[o + 1] = rf[1];
          }
          continue;
        }
        if (use25D) {
          for (i = 0; i < cnt; i++) {
            o = v0 + i * 2;
            var wp3 = warp25D(rest[o], rest[o + 1], z25);
            var r3 = apply(m, wp3[0], wp3[1]);
            pos[o] = r3[0]; pos[o + 1] = r3[1];
          }
        } else {
          for (i = 0; i < cnt; i++) {
            o = v0 + i * 2;
            var r4 = apply(m, rest[o], rest[o + 1]);
            pos[o] = r4[0]; pos[o + 1] = r4[1];
          }
        }
      }

      // ---- draw parts
      gl.viewport(0, 0, S.w, S.h);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(S.prog);
      gl.uniform4fv(L.uView, S.view);
      gl.uniform1i(L.uTex, 0); gl.uniform1i(L.uMaskTex, 1);
      gl.bindBuffer(gl.ARRAY_BUFFER, S.bPos); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
      gl.enableVertexAttribArray(L.aPos); gl.vertexAttribPointer(L.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, S.bUV);
      gl.enableVertexAttribArray(L.aUV); gl.vertexAttribPointer(L.aUV, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, S.bIdx);
      var I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
      for (n = 0; n < parts.length; n++) {
        var pp2 = parts[n];
        if (pp2.alpha <= 0.003) continue;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pp2.tex);
        if (pp2.mask) {
          var mm = pp2.mask;
          gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, pp2.maskTex);
          gl.uniformMatrix3fv(L.uMask, false, [mm[0], mm[1], 0, mm[2], mm[3], 0, mm[4], mm[5], 1]);
          gl.uniform1f(L.uUseMask, 1);
        } else { gl.uniformMatrix3fv(L.uMask, false, I3); gl.uniform1f(L.uUseMask, 0); }
        gl.uniform1f(L.uAlpha, Math.min(1, pp2.alpha)); gl.uniform1f(L.uBright, pp2.bright);
        gl.drawElements(gl.TRIANGLES, pp2.nx * pp2.ny * 6, gl.UNSIGNED_SHORT, pp2.i0 * 2);
      }
      gl.disableVertexAttribArray(L.aUV);

      // ---- draw embers + procedural emote particles
      var E = S.embers;
      if (E.length) {
        var pd = S.pdata, pm = S.pmeta;
        for (i = 0; i < E.length; i++) {
          var e = E[i], a = sstep(0, e.k === 0 ? 0.4 : 0.16, e.life) * (1 - sstep(e.max * 0.58, e.max, e.life));
          if (e.k === 0) a *= 0.65 + 0.35 * Math.sin(S.t * 9 + e.ph * 3);
          else if (e.k === 2) a *= 0.72 + 0.28 * Math.sin(S.t * 14 + e.ph);
          pd[i * 4] = e.x; pd[i * 4 + 1] = e.y; pd[i * 4 + 2] = e.s * 2.3; pd[i * 4 + 3] = clamp(a, 0, 1);
          pm[i * 2] = e.k || 0; pm[i * 2 + 1] = e.ph || 0;
        }
        gl.useProgram(S.pprog);
        gl.uniform4fv(L.puView, S.view); gl.uniform1f(L.puPx, S.pxScale);
        gl.disableVertexAttribArray(L.aPos);
        gl.bindBuffer(gl.ARRAY_BUFFER, S.bP); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pd.subarray(0, E.length * 4));
        gl.enableVertexAttribArray(L.paP); gl.vertexAttribPointer(L.paP, 4, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, S.bPM); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pm.subarray(0, E.length * 2));
        gl.enableVertexAttribArray(L.paMeta); gl.vertexAttribPointer(L.paMeta, 2, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.POINTS, 0, E.length);
        gl.disableVertexAttribArray(L.paP);
        gl.disableVertexAttribArray(L.paMeta);
      }
    }

    function deformTail(p, v0, cnt) {
      var A = S.A, pos = S.pos, rest = S.rest, t = S.t, C = S.sw;
      var px = A.tail[0], py = A.tail[1], Rr = Math.hypot(A.tail_tip[0] - px, A.tail_tip[1] - py);
      var wag = clamp(S.wag.x, 0, 1.2), calm = 1 - 0.6 * S.nod.x;
      var lazy = (fbm(t * 0.22, 41) * 3.2 + Math.sin(t * 0.8) * 1.6) * DEG * calm;
      var wavA = (1.6 + wag * 5.5) * DEG * calm, ph = S.tailPh;
      var c0 = C[0].x, c1 = C[1].x, c2 = C[2].x, c3 = C[3].x, tr = rootDisp(px, py, S.ra, S.rh);
      for (var i = 0; i < cnt; i++) {
        var o = v0 + i * 2, x = rest[o], y = rest[o + 1];
        var dx = x - px, dy = y - py, r = Math.sqrt(dx * dx + dy * dy), u = clamp(r / Rr, 0, 1.3);
        var swA = c0 * sstep(0, 0.45, u) + (c1 - c0) * sstep(0.25, 0.7, u) + (c2 - c1) * sstep(0.45, 0.9, u) + (c3 - c2) * sstep(0.65, 1.1, u);
        var ang = Math.pow(u, 1.25) * lazy + Math.pow(u, 1.7) * wavA * Math.sin(ph - u * 2.4) + swA * DEG + S.ra * u;
        var c = Math.cos(ang), s = Math.sin(ang);
        pos[o] = px + dx * c - dy * s + tr[0]; pos[o + 1] = py + dx * s + dy * c + tr[1];
      }
    }

    function destroy() {
      destroyed = true; stopLoop();
      if (io) io.disconnect(); if (io2) io2.disconnect();
      clearTimeout(bubTimer);
      document.removeEventListener('visibilitychange', onVis);
      global.removeEventListener('pointermove', onMove); global.removeEventListener('pointerdown', onDown);
      global.removeEventListener('resize', resize);
      document.removeEventListener('pointerleave', onDocLeave);
      document.removeEventListener('scroll', onScroll, { capture: true });
      el.removeEventListener('pointerenter', onEnter); el.removeEventListener('pointerleave', onLeave); el.removeEventListener('click', onClick);
      if (S) {
        if (S.ro) S.ro.disconnect();
        var ext = S.gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext();
        if (S.canvas.parentNode) S.canvas.parentNode.removeChild(S.canvas);
      }
      if (img.parentNode) img.parentNode.removeChild(img);
      if (bub && bub.parentNode) bub.parentNode.removeChild(bub);
      S = null;
    }

    return inst;
  }

  global.LexiMaskot = { mount: mount, version: '2.1' };
})(typeof window !== 'undefined' ? window : this);
