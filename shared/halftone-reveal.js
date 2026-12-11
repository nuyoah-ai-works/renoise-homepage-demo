/* ==========================================================================
   Renoise v2 — Halftone Reveal Engine (半色调显影)
   Zero-dependency vanilla ES6 port of local React Bits `animations/halftone-reveal`
   with WebGL2 primary renderer, WebGL1 secondary renderer, and Canvas2D fallback.

   Source parity audited from:
   - /Users/duomi/Library/Application Support/Nuyoah Desk/ui-lab-previews/
     react-bits/assets/v1/entry-animations-halftone-reveal-VMIJ22ND.js

   Exposed globally on `window.RenoiseHalftone`:
   - create(container, options) -> {
       setOptions(partialOpts),
       setImage(newSrc, { replayIntro = true }),
       triggerBurst(clientX?, clientY?),
       reset(defaultOpts?),
       getOptions(),
       destroy()
     }
   - DEFAULT_OPTIONS
   - PRESETS
   ========================================================================== */

(function attachRenoiseHalftone(globalScope) {
  'use strict';

  const hasDOM = typeof window !== 'undefined' && typeof document !== 'undefined';
  const reducedMotionMQ =
    hasDOM && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

  function prefersReducedMotion() {
    return Boolean(reducedMotionMQ && reducedMotionMQ.matches);
  }

  const MODE_MAP = { mono: 0, duotone: 1, color: 2 };
  const SHAPE_MAP = { dot: 0, ellipse: 1, square: 2, diamond: 3, line: 4, cross: 5 };
  const MAX_BURSTS = 4;
  const BURST_DURATION = 1.3;
  const INTRO_DURATION = 1.4;
  const MASK_SCALE = 0.5;
  const MIN_BYTE_FADE = 1.5 / 255;

  const DEFAULT_OPTIONS = Object.freeze({
    src: '',
    fit: 'cover',
    mode: 'mono',
    shape: 'dot',
    cellSize: 6,
    angle: 45,
    dotScale: 0.95,
    contrast: 1.1,
    brightness: 0,
    invert: false,
    roughness: 0,
    misregistration: 0,
    inkColor: '#120f17',
    accentColor: '#ff4f2a',
    paperColor: '#ffffff',
    revealRadius: 160,
    revealOpacity: 1,
    burstOpacity: 1,
    softness: 0.6,
    linger: 1.2,
    reverse: false,
    wander: false,
    clickBurst: true,
    intro: true,
    listenTarget: null,
    ignoreSelector: '',
    hoverIgnoreSelector: '',
  });

  const PRESETS = Object.freeze({
    newsprint: Object.freeze({
      mode: 'mono',
      shape: 'dot',
      cellSize: 6,
      angle: 45,
      dotScale: 0.95,
      contrast: 1.1,
      brightness: 0,
      invert: false,
      roughness: 0,
      misregistration: 0,
    }),
    riso: Object.freeze({
      mode: 'duotone',
      shape: 'dot',
      cellSize: 7,
      angle: 22,
      dotScale: 0.95,
      contrast: 1.1,
      brightness: 0,
      invert: false,
      roughness: 0.35,
      misregistration: 0.4,
    }),
    process: Object.freeze({
      mode: 'color',
      shape: 'dot',
      cellSize: 7,
      angle: 45,
      dotScale: 0.95,
      contrast: 1.1,
      brightness: 0,
      invert: false,
      roughness: 0,
      misregistration: 0,
    }),
    engraving: Object.freeze({
      mode: 'mono',
      shape: 'line',
      cellSize: 5,
      angle: 30,
      dotScale: 0.95,
      contrast: 1.1,
      brightness: 0,
      invert: false,
      roughness: 0,
      misregistration: 0,
    }),
    pop: Object.freeze({
      mode: 'color',
      shape: 'dot',
      cellSize: 14,
      angle: 45,
      dotScale: 1.05,
      contrast: 1.25,
      brightness: 0,
      invert: false,
      roughness: 0,
      misregistration: 0,
    }),
    grit: Object.freeze({
      mode: 'mono',
      shape: 'ellipse',
      cellSize: 7,
      angle: 60,
      dotScale: 0.95,
      contrast: 1.1,
      brightness: 0,
      invert: false,
      roughness: 0.7,
      misregistration: 0,
    }),
  });

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function resolveElement(input) {
    if (!hasDOM || !input) return null;
    if (typeof input === 'string') return document.querySelector(input);
    return input instanceof Element ? input : null;
  }

  function resolveEventTarget(input) {
    if (!hasDOM || !input) return null;
    if (input === window || input === 'window') return window;
    if (input === document || input === 'document') return document;
    if (typeof input === 'string') return document.querySelector(input);
    if (typeof input.addEventListener === 'function' && typeof input.removeEventListener === 'function') {
      return input;
    }
    return null;
  }

  function isCrossOriginUrl(url) {
    if (!hasDOM || !url || !/^https?:\/\//i.test(url)) return false;
    try {
      const parsed = new URL(url, window.location.href);
      return parsed.origin !== window.location.origin;
    } catch (_err) {
      return false;
    }
  }

  function wanderPoint(seconds, width, height) {
    return [
      width * (0.5 + 0.32 * Math.sin(seconds * 0.53) + 0.08 * Math.sin(seconds * 1.31 + 0.6)),
      height * (0.5 + 0.27 * Math.sin(seconds * 0.71 + 1.1) + 0.07 * Math.cos(seconds * 1.57)),
    ];
  }

  function sanitizeOptions(raw, fallback) {
    const base = fallback || DEFAULT_OPTIONS;
    const presetPatch = raw && raw.preset && PRESETS[raw.preset] ? PRESETS[raw.preset] : null;
    const merged = { ...base, ...(presetPatch || {}), ...(raw || {}) };

    const modeKey = Object.prototype.hasOwnProperty.call(MODE_MAP, merged.mode) ? merged.mode : 'mono';
    const shapeKey = Object.prototype.hasOwnProperty.call(SHAPE_MAP, merged.shape) ? merged.shape : 'dot';
    const fitKey = merged.fit === 'contain' ? 'contain' : 'cover';

    return {
      src: typeof merged.src === 'string' ? merged.src : '',
      fit: fitKey,
      mode: modeKey,
      shape: shapeKey,
      cellSize: clamp(Number.isFinite(Number(merged.cellSize)) ? Number(merged.cellSize) : 6, 2, 80),
      angle: Number.isFinite(Number(merged.angle)) ? Number(merged.angle) : 45,
      dotScale: clamp(Number.isFinite(Number(merged.dotScale)) ? Number(merged.dotScale) : 0.95, 0.05, 2),
      contrast: clamp(Number.isFinite(Number(merged.contrast)) ? Number(merged.contrast) : 1.1, 0.2, 3),
      brightness: clamp(Number.isFinite(Number(merged.brightness)) ? Number(merged.brightness) : 0, -1, 1),
      invert: Boolean(merged.invert),
      roughness: clamp(Number.isFinite(Number(merged.roughness)) ? Number(merged.roughness) : 0, 0, 1),
      misregistration: clamp(
        Number.isFinite(Number(merged.misregistration)) ? Number(merged.misregistration) : 0,
        0,
        1
      ),
      inkColor: String(merged.inkColor || '#120f17'),
      accentColor: String(merged.accentColor || '#ff4f2a'),
      paperColor: String(merged.paperColor || '#ffffff'),
      revealRadius: Math.max(0, Number.isFinite(Number(merged.revealRadius)) ? Number(merged.revealRadius) : 160),
      revealOpacity: clamp(
        Number.isFinite(Number(merged.revealOpacity)) ? Number(merged.revealOpacity) : 1,
        0,
        1
      ),
      burstOpacity: clamp(
        Number.isFinite(Number(merged.burstOpacity)) ? Number(merged.burstOpacity) : 1,
        0,
        1
      ),
      softness: clamp(Number.isFinite(Number(merged.softness)) ? Number(merged.softness) : 0.6, 0, 1),
      linger: Math.max(0, Number.isFinite(Number(merged.linger)) ? Number(merged.linger) : 1.2),
      reverse: Boolean(merged.reverse),
      wander: Boolean(merged.wander),
      clickBurst: merged.clickBurst !== false,
      intro: merged.intro !== false,
      listenTarget: merged.listenTarget || null,
      ignoreSelector: typeof merged.ignoreSelector === 'string' ? merged.ignoreSelector : '',
      hoverIgnoreSelector: typeof merged.hoverIgnoreSelector === 'string' ? merged.hoverIgnoreSelector : '',
    };
  }

  function detectMatte(img) {
    if (!hasDOM) return { matte: [0, 0, 0], plain: false };
    const tmpCanvas = document.createElement('canvas');
    tmpCanvas.width = 32;
    tmpCanvas.height = 32;
    const ctx2d = tmpCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx2d) return { matte: [0, 0, 0], plain: false };
    ctx2d.clearRect(0, 0, 32, 32);
    ctx2d.drawImage(img, 0, 0, 32, 32);
    const data = ctx2d.getImageData(0, 0, 32, 32).data;
    const sum = [0, 0, 0];
    const sumSq = [0, 0, 0];
    let count = 0;
    let translucent = 0;

    for (let y = 0; y < 32; y += 1) {
      for (let x = 0; x < 32; x += 1) {
        if (x > 0 && y > 0 && x < 31 && y < 31) continue;
        const idx = (y * 32 + x) * 4;
        if (data[idx + 3] < 250) translucent += 1;
        for (let c = 0; c < 3; c += 1) {
          const v = data[idx + c] / 255;
          sum[c] += v;
          sumSq[c] += v * v;
        }
        count += 1;
      }
    }

    const matte = [sum[0] / count, sum[1] / count, sum[2] / count];
    const avgStd =
      matte.reduce((acc, mean, idx) => acc + Math.sqrt(Math.max(0, sumSq[idx] / count - mean * mean)), 0) / 3;
    return { matte, plain: translucent < count * 0.5 && avgStd < 0.06 };
  }

  function createColorParser() {
    const cache = new Map();
    const canvas = hasDOM ? document.createElement('canvas') : null;
    if (canvas) {
      canvas.width = 1;
      canvas.height = 1;
    }
    const ctx = canvas ? canvas.getContext('2d', { willReadFrequently: true }) : null;

    function parse(colorStr) {
      const key = String(colorStr || '').trim();
      if (cache.has(key)) return cache.get(key);
      let rgb = [0, 0, 0];
      if (ctx && key) {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = '#000000';
        ctx.fillStyle = /^[0-9a-f]{3,8}$/i.test(key) ? `#${key}` : key;
        ctx.fillRect(0, 0, 1, 1);
        const px = ctx.getImageData(0, 0, 1, 1).data;
        rgb = [px[0] / 255, px[1] / 255, px[2] / 255];
      } else if (/^#?[0-9a-f]{6}$/i.test(key)) {
        const hex = key.replace('#', '');
        rgb = [
          parseInt(hex.slice(0, 2), 16) / 255,
          parseInt(hex.slice(2, 4), 16) / 255,
          parseInt(hex.slice(4, 6), 16) / 255,
        ];
      }
      cache.set(key, rgb);
      return rgb;
    }

    return { parse, ctx };
  }

  /* ========================================================================
     WebGL2 Shaders (Exact upstream React Bits GLSL 300 es + crisp burst rim)
     ======================================================================== */
  const VERT_300 = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

  const TRAIL_FRAG_300 = `#version 300 es
precision highp float;
uniform sampler2D uPrevious;
uniform vec2 uTexture;
uniform vec2 uView;
uniform vec2 uFrom;
uniform vec2 uTo;
uniform float uRadius;
uniform float uSoftness;
uniform float uStrength;
uniform float uFade;
out vec4 outColor;

float segment(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float h = clamp(dot(p - a, ab) / max(dot(ab, ab), 0.0001), 0.0, 1.0);
  return length(p - a - ab * h);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uTexture;
  vec2 p = vec2(uv.x, 1.0 - uv.y) * uView;
  float trail = max(texture(uPrevious, uv).r - uFade, 0.0);
  float band = max(uRadius * uSoftness, 1.0);
  float brush = clamp((uRadius - segment(p, uFrom, uTo)) / band, 0.0, 1.0);
  brush = brush * brush * (3.0 - 2.0 * brush);
  outColor = vec4(max(trail, brush * uStrength), 0.0, 0.0, 1.0);
}`;

  const HALFTONE_FRAG_300 = `#version 300 es
precision highp float;
uniform sampler2D uImage;
uniform sampler2D uMask;
uniform vec2 uResolution;
uniform vec2 uView;
uniform float uDpr;
uniform vec4 uFrame;
uniform float uTexels;
uniform float uMode;
uniform float uShape;
uniform float uCell;
uniform float uAngle;
uniform float uScale;
uniform vec3 uInk;
uniform vec3 uAccent;
uniform vec3 uPaper;
uniform float uContrast;
uniform float uBrightness;
uniform float uInvert;
uniform float uRough;
uniform float uShift;
uniform vec3 uMatte;
uniform float uKey;
uniform float uReverse;
uniform float uIntro;
uniform vec4 uBursts[4];
uniform float uBurstWidth;
uniform float uRevealOpacity;
uniform float uBurstOpacity;
out vec4 outColor;

const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
const vec3 CYAN = vec3(0.0, 0.64, 0.93);
const vec3 MAGENTA = vec3(0.92, 0.07, 0.56);
const vec3 YELLOW = vec3(1.0, 0.91, 0.0);
const vec3 KEY = vec3(0.11, 0.1, 0.12);
const vec3 RED = vec3(1.0, 0.16, 0.12);
const vec3 GREEN = vec3(0.12, 1.0, 0.3);
const vec3 BLUE = vec3(0.16, 0.32, 1.0);

mat2 rotate(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

vec4 photo(vec2 p, float lod, float margin) {
  vec2 uv = (p - uFrame.xy) / uFrame.zw;
  vec4 c = textureLod(uImage, clamp(uv, 0.0, 1.0), lod);
  vec2 slack = margin * uCell / uFrame.zw;
  vec2 inside = step(-slack, uv) * step(uv, 1.0 + slack);
  float keep = inside.x * inside.y * c.a;
  keep *= mix(1.0, smoothstep(0.05, 0.2, distance(c.rgb, uMatte)), uKey);
  return vec4(c.rgb, keep);
}

float grade(float v) {
  v = clamp((v - 0.5) * uContrast + 0.5 + uBrightness, 0.0, 1.0);
  return mix(v, 1.0 - v, uInvert);
}

vec3 gradeColor(vec3 c) {
  return vec3(grade(c.r), grade(c.g), grade(c.b));
}

vec3 tone(vec3 c) {
  return pow(max(c, 0.0), vec3(1.5));
}

float press(float t, float alpha) {
  return (0.05 + clamp(t, 0.0, 1.0) * 0.89) * alpha;
}

float plate(float t, float alpha) {
  return (0.02 + clamp(t, 0.0, 1.0) * 0.92) * alpha;
}

vec3 decode(vec3 c) {
  return pow(max(c, 0.0), vec3(2.2));
}

vec4 separate(vec3 color) {
  vec3 target = clamp(tone(gradeColor(color)) / max(tone(uPaper), vec3(0.02)), 0.0, 1.0);
  vec3 absorbC = 1.0 - decode(CYAN);
  vec3 absorbM = 1.0 - decode(MAGENTA);
  vec3 absorbY = 1.0 - decode(YELLOW);
  float bright = pow(max(max(target.r, target.g), target.b), 0.4545);
  float key = pow(clamp(1.0 - bright / 0.62, 0.0, 1.0), 1.4) * 0.95;
  vec3 rest = clamp(target / max(1.0 - key * (1.0 - decode(KEY)), vec3(0.03)), 0.0, 1.0);
  vec3 a = 1.0 - rest;
  for (int i = 0; i < 3; i++) {
    vec3 tc = 1.0 - a.x * absorbC;
    vec3 tm = 1.0 - a.y * absorbM;
    vec3 ty = 1.0 - a.z * absorbY;
    mat3 slope = mat3(-absorbC * tm * ty, -absorbM * tc * ty, -absorbY * tc * tm);
    if (abs(determinant(slope)) < 1e-6) break;
    a = clamp(a - inverse(slope) * (tc * tm * ty - rest), 0.0, 1.0);
  }
  return vec4(a, key);
}

vec3 emitLight(vec3 color) {
  vec3 target = max(tone(gradeColor(color)) - tone(uPaper), 0.0);
  mat3 lights = mat3(decode(RED), decode(GREEN), decode(BLUE));
  return clamp(inverse(lights) * target, 0.0, 1.0);
}

float metric(vec2 f) {
  if (uShape < 0.5) return length(f);
  if (uShape < 1.5) return length(f * vec2(0.8, 1.15));
  if (uShape < 2.5) return max(abs(f.x), abs(f.y));
  if (uShape < 3.5) return abs(f.x) + abs(f.y);
  if (uShape < 4.5) return abs(f.y);
  return min(abs(f.x), abs(f.y));
}

float reach(float t) {
  t = clamp(t, 0.0, 1.0);
  if (uShape < 0.5) return t < 0.785 ? sqrt(t / 3.14159) : mix(0.5, 0.72, (t - 0.785) / 0.215);
  if (uShape < 1.5) return t < 0.7 ? sqrt(t * 0.92 / 3.14159) : mix(0.4497, 0.72, (t - 0.7) / 0.3);
  if (uShape < 2.5) return 0.5 * sqrt(t) + 0.02 * t;
  if (uShape < 3.5) return t < 0.5 ? sqrt(t * 0.5) : 1.0 - sqrt((1.0 - t) * 0.5);
  if (uShape < 4.5) return 0.52 * t;
  return (1.0 - sqrt(1.0 - t)) * 0.5 + 0.02 * t;
}

vec2 center(vec2 p, float angle) {
  vec2 q = rotate(angle) * p / uCell;
  vec2 c = floor(q) + 0.5;
  if (uShape > 3.5 && uShape < 4.5) c.x = q.x;
  return rotate(-angle) * c * uCell;
}

float dots(vec2 p, float angle, float t, float seed, float grow) {
  vec2 q = rotate(angle) * p / uCell;
  float d = metric(fract(q) - 0.5);
  d += (noise(p * 0.42 + seed * 17.0) - 0.5) * uRough * 0.18;
  float r = reach(t) * uScale * grow;
  float w = max(fwidth(d), 0.0001) * 0.75;
  return smoothstep(r + w, r - w, d) * clamp(r / (w * 2.0), 0.0, 1.0);
}

float coverage(vec4 image) {
  float shade = dot(tone(gradeColor(image.rgb)), LUMA);
  float paper = dot(tone(uPaper), LUMA);
  float span = dot(tone(uInk), LUMA) - paper;
  float t = abs(span) < 0.02 ? 1.0 - shade : (shade - paper) / span;
  return press(t, image.a);
}

vec2 burstInfo(vec2 p) {
  float value = 0.0;
  float crest = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 b = uBursts[i];
    if (b.w <= 0.0) continue;
    float offset = distance(p, b.xy) - b.z;
    float edge = offset > 0.0 ? offset / (uBurstWidth * 0.35) : -offset / uBurstWidth;
    value = max(value, clamp(1.0 - edge, 0.0, 1.0) * b.w);
    float band = max(uBurstWidth * 0.14, 8.0);
    float rim = exp(-(offset * offset) / (2.0 * band * band)) * b.w;
    crest = max(crest, rim);
  }
  return vec2(value, crest);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) / uDpr;
  float lod = log2(max(uCell * uTexels, 1.0));
  float base = uAngle;
  vec2 drift = vec2(uShift, uShift * -0.6);

  vec2 field = p / max(uView.x, uView.y) - uView / max(uView.x, uView.y) * 0.5;
  float delay = length(field) * 1.15 + hash(floor(p / uCell)) * 0.06;
  float grow = smoothstep(0.0, 1.0, clamp((uIntro * 1.7 - delay) / 0.45, 0.0, 1.0));

  vec3 print = uPaper;
  if (uMode < 0.5) {
    float k = dots(p, base, coverage(photo(center(p, base), lod, 0.5)), 0.0, grow);
    print = mix(uPaper, uInk, k);
  } else if (uMode < 1.5) {
    float second = base + 0.5236;
    float tA = coverage(photo(center(p, base), lod, 0.5));
    float tB = coverage(photo(center(p + drift, second) - drift, lod, 0.5));
    float kA = dots(p, base, pow(tA, 1.9), 0.0, grow);
    float kB = dots(p + drift, second, clamp(tB * 1.3, 0.0, 1.0) * 0.8, 1.0, grow);
    if (dot(uPaper, LUMA) > 0.5) {
      print = uPaper * mix(vec3(1.0), uAccent, kB) * mix(vec3(1.0), uInk, kA);
    } else {
      print = min(uPaper + uAccent * kB + uInk * kA, vec3(1.0));
    }
  } else if (dot(uPaper, LUMA) > 0.5) {
    float ac = base - 0.5236;
    float am = base + 0.5236;
    float ay = base - 0.7854;
    vec4 sc = photo(center(p + drift, ac) - drift, lod, 0.5);
    vec4 sm = photo(center(p - drift, am) + drift, lod, 0.5);
    vec4 sy = photo(center(p + drift.yx, ay) - drift.yx, lod, 0.5);
    vec4 sk = photo(center(p, base), lod, 0.5);
    float kc = sc.a > 0.0 ? dots(p + drift, ac, plate(separate(sc.rgb).x, sc.a), 1.0, grow) : 0.0;
    float km = sm.a > 0.0 ? dots(p - drift, am, plate(separate(sm.rgb).y, sm.a), 2.0, grow) : 0.0;
    float ky = sy.a > 0.0 ? dots(p + drift.yx, ay, plate(separate(sy.rgb).z, sy.a), 3.0, grow) : 0.0;
    float kk = sk.a > 0.0 ? dots(p, base, plate(separate(sk.rgb).w, sk.a), 4.0, grow) : 0.0;
    print = uPaper;
    print *= mix(vec3(1.0), CYAN, kc);
    print *= mix(vec3(1.0), MAGENTA, km);
    print *= mix(vec3(1.0), YELLOW, ky);
    print *= mix(vec3(1.0), KEY, kk);
  } else {
    float ar = base - 0.5236;
    float ag = base + 0.5236;
    vec4 sr = photo(center(p + drift, ar) - drift, lod, 0.5);
    vec4 sg = photo(center(p - drift, ag) + drift, lod, 0.5);
    vec4 sb = photo(center(p, base), lod, 0.5);
    float kr = dots(p + drift, ar, plate(emitLight(sr.rgb).x, sr.a), 1.0, grow);
    float kg = dots(p - drift, ag, plate(emitLight(sg.rgb).y, sg.a), 2.0, grow);
    float kb = dots(p, base, plate(emitLight(sb.rgb).z, sb.a), 3.0, grow);
    print = min(uPaper + RED * kr + GREEN * kg + BLUE * kb, vec3(1.0));
  }

  vec2 maskUv = vec2(p.x / uView.x, 1.0 - p.y / uView.y);
  vec2 bInfo = burstInfo(p);
  float shown = max(texture(uMask, maskUv).r, bInfo.x);
  shown = mix(shown, 1.0 - shown, uReverse);
  shown = shown * shown * (3.0 - 2.0 * shown);
  vec2 q = rotate(base) * p / uCell;
  float d = metric(fract(q) - 0.5);
  float r = reach(1.0) * 1.08 * shown;
  float w = max(fwidth(d), 0.0001) * 0.75;
  float k = smoothstep(r + w, r - w, d) * clamp(r / (w * 2.0), 0.0, 1.0);
  vec4 sharp = photo(p, 0.0, 0.0);
  vec3 real = mix(uPaper, sharp.rgb, sharp.a * uRevealOpacity);
  vec3 finalRgb = mix(print, real, k);
  finalRgb = mix(finalRgb, uAccent, clamp(bInfo.y * 0.26 * uBurstOpacity, 0.0, 0.30));
  outColor = vec4(finalRgb, 1.0);
}`;

  /* ========================================================================
     WebGL1 Fallback Shaders (GLSL ES 1.00 — zero WebGL2-only builtins)
     ======================================================================== */
  const VERT_100 = `attribute vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

  const TRAIL_FRAG_100 = `precision highp float;
uniform sampler2D uPrevious;
uniform vec2 uTexture;
uniform vec2 uView;
uniform vec2 uFrom;
uniform vec2 uTo;
uniform float uRadius;
uniform float uSoftness;
uniform float uStrength;
uniform float uFade;

float segment(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float h = clamp(dot(p - a, ab) / max(dot(ab, ab), 0.0001), 0.0, 1.0);
  return length(p - a - ab * h);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uTexture;
  vec2 p = vec2(uv.x, 1.0 - uv.y) * uView;
  float trail = max(texture2D(uPrevious, uv).r - uFade, 0.0);
  float band = max(uRadius * uSoftness, 1.0);
  float brush = clamp((uRadius - segment(p, uFrom, uTo)) / band, 0.0, 1.0);
  brush = brush * brush * (3.0 - 2.0 * brush);
  gl_FragColor = vec4(max(trail, brush * uStrength), 0.0, 0.0, 1.0);
}`;

  function buildHalftoneFrag100(hasDeriv) {
    return `${hasDeriv ? '#extension GL_OES_standard_derivatives : enable\n' : ''}precision highp float;
uniform sampler2D uImage;
uniform sampler2D uMask;
uniform vec2 uResolution;
uniform vec2 uView;
uniform float uDpr;
uniform vec4 uFrame;
uniform float uMode;
uniform float uShape;
uniform float uCell;
uniform float uAngle;
uniform float uScale;
uniform vec3 uInk;
uniform vec3 uAccent;
uniform vec3 uPaper;
uniform float uContrast;
uniform float uBrightness;
uniform float uInvert;
uniform float uRough;
uniform float uShift;
uniform vec3 uMatte;
uniform float uKey;
uniform float uReverse;
uniform float uIntro;
uniform vec4 uBursts[4];
uniform float uBurstWidth;
uniform float uRevealOpacity;
uniform float uBurstOpacity;

const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
const vec3 CYAN = vec3(0.0, 0.64, 0.93);
const vec3 MAGENTA = vec3(0.92, 0.07, 0.56);
const vec3 YELLOW = vec3(1.0, 0.91, 0.0);
const vec3 KEY = vec3(0.11, 0.1, 0.12);
const vec3 RED = vec3(1.0, 0.16, 0.12);
const vec3 GREEN = vec3(0.12, 1.0, 0.3);
const vec3 BLUE = vec3(0.16, 0.32, 1.0);

mat2 rotate(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

vec4 photo(vec2 p, float margin) {
  vec2 uv = (p - uFrame.xy) / uFrame.zw;
  vec4 c = texture2D(uImage, clamp(uv, 0.0, 1.0));
  vec2 slack = margin * uCell / uFrame.zw;
  vec2 inside = step(-slack, uv) * step(uv, 1.0 + slack);
  float keep = inside.x * inside.y * c.a;
  keep *= mix(1.0, smoothstep(0.05, 0.2, distance(c.rgb, uMatte)), uKey);
  return vec4(c.rgb, keep);
}

float grade(float v) {
  v = clamp((v - 0.5) * uContrast + 0.5 + uBrightness, 0.0, 1.0);
  return mix(v, 1.0 - v, uInvert);
}

vec3 gradeColor(vec3 c) { return vec3(grade(c.r), grade(c.g), grade(c.b)); }
vec3 tone(vec3 c) { return pow(max(c, 0.0), vec3(1.5)); }
float press(float t, float alpha) { return (0.05 + clamp(t, 0.0, 1.0) * 0.89) * alpha; }
float plate(float t, float alpha) { return (0.02 + clamp(t, 0.0, 1.0) * 0.92) * alpha; }

vec4 separateFast(vec3 color) {
  vec3 target = clamp(tone(gradeColor(color)) / max(tone(uPaper), vec3(0.02)), 0.0, 1.0);
  float bright = pow(max(max(target.r, target.g), target.b), 0.4545);
  float key = pow(clamp(1.0 - bright / 0.62, 0.0, 1.0), 1.4) * 0.95;
  vec3 rest = clamp(target / max(1.0 - key * 0.96, 0.04), 0.0, 1.0);
  return vec4(1.0 - rest, key);
}

vec3 emitFast(vec3 color) {
  return clamp(max(tone(gradeColor(color)) - tone(uPaper), 0.0), 0.0, 1.0);
}

float metric(vec2 f) {
  if (uShape < 0.5) return length(f);
  if (uShape < 1.5) return length(f * vec2(0.8, 1.15));
  if (uShape < 2.5) return max(abs(f.x), abs(f.y));
  if (uShape < 3.5) return abs(f.x) + abs(f.y);
  if (uShape < 4.5) return abs(f.y);
  return min(abs(f.x), abs(f.y));
}

float reach(float t) {
  t = clamp(t, 0.0, 1.0);
  if (uShape < 0.5) return t < 0.785 ? sqrt(t / 3.14159) : mix(0.5, 0.72, (t - 0.785) / 0.215);
  if (uShape < 1.5) return t < 0.7 ? sqrt(t * 0.92 / 3.14159) : mix(0.4497, 0.72, (t - 0.7) / 0.3);
  if (uShape < 2.5) return 0.5 * sqrt(t) + 0.02 * t;
  if (uShape < 3.5) return t < 0.5 ? sqrt(t * 0.5) : 1.0 - sqrt((1.0 - t) * 0.5);
  if (uShape < 4.5) return 0.52 * t;
  return (1.0 - sqrt(1.0 - t)) * 0.5 + 0.02 * t;
}

vec2 center(vec2 p, float angle) {
  vec2 q = rotate(angle) * p / uCell;
  vec2 c = floor(q) + 0.5;
  if (uShape > 3.5 && uShape < 4.5) c.x = q.x;
  return rotate(-angle) * c * uCell;
}

float aaWidth(float d) {
  ${hasDeriv ? 'return max(fwidth(d), 0.0001) * 0.75;' : 'return max(1.0 / max(uCell * uDpr, 1.0), 0.015);'}
}

float dots(vec2 p, float angle, float t, float seed, float grow) {
  vec2 q = rotate(angle) * p / uCell;
  float d = metric(fract(q) - 0.5);
  d += (noise(p * 0.42 + seed * 17.0) - 0.5) * uRough * 0.18;
  float r = reach(t) * uScale * grow;
  float w = aaWidth(d);
  return smoothstep(r + w, r - w, d) * clamp(r / (w * 2.0), 0.0, 1.0);
}

float coverage(vec4 image) {
  float shade = dot(tone(gradeColor(image.rgb)), LUMA);
  float paper = dot(tone(uPaper), LUMA);
  float span = dot(tone(uInk), LUMA) - paper;
  float t = abs(span) < 0.02 ? 1.0 - shade : (shade - paper) / span;
  return press(t, image.a);
}

vec2 burstInfo(vec2 p) {
  float value = 0.0;
  float crest = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 b = uBursts[i];
    if (b.w <= 0.0) continue;
    float offset = distance(p, b.xy) - b.z;
    float edge = offset > 0.0 ? offset / (uBurstWidth * 0.35) : -offset / uBurstWidth;
    value = max(value, clamp(1.0 - edge, 0.0, 1.0) * b.w);
    float band = max(uBurstWidth * 0.14, 8.0);
    float rim = exp(-(offset * offset) / (2.0 * band * band)) * b.w;
    crest = max(crest, rim);
  }
  return vec2(value, crest);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) / uDpr;
  float base = uAngle;
  vec2 drift = vec2(uShift, uShift * -0.6);

  vec2 field = p / max(uView.x, uView.y) - uView / max(uView.x, uView.y) * 0.5;
  float delay = length(field) * 1.15 + hash(floor(p / uCell)) * 0.06;
  float grow = smoothstep(0.0, 1.0, clamp((uIntro * 1.7 - delay) / 0.45, 0.0, 1.0));

  vec3 print = uPaper;
  if (uMode < 0.5) {
    float k = dots(p, base, coverage(photo(center(p, base), 0.5)), 0.0, grow);
    print = mix(uPaper, uInk, k);
  } else if (uMode < 1.5) {
    float second = base + 0.5236;
    float tA = coverage(photo(center(p, base), 0.5));
    float tB = coverage(photo(center(p + drift, second) - drift, 0.5));
    float kA = dots(p, base, pow(tA, 1.9), 0.0, grow);
    float kB = dots(p + drift, second, clamp(tB * 1.3, 0.0, 1.0) * 0.8, 1.0, grow);
    if (dot(uPaper, LUMA) > 0.5) {
      print = uPaper * mix(vec3(1.0), uAccent, kB) * mix(vec3(1.0), uInk, kA);
    } else {
      print = min(uPaper + uAccent * kB + uInk * kA, vec3(1.0));
    }
  } else if (dot(uPaper, LUMA) > 0.5) {
    float ac = base - 0.5236;
    float am = base + 0.5236;
    float ay = base - 0.7854;
    vec4 sc = photo(center(p + drift, ac) - drift, 0.5);
    vec4 sm = photo(center(p - drift, am) + drift, 0.5);
    vec4 sy = photo(center(p + drift.yx, ay) - drift.yx, 0.5);
    vec4 sk = photo(center(p, base), 0.5);
    float kc = sc.a > 0.0 ? dots(p + drift, ac, plate(separateFast(sc.rgb).x, sc.a), 1.0, grow) : 0.0;
    float km = sm.a > 0.0 ? dots(p - drift, am, plate(separateFast(sm.rgb).y, sm.a), 2.0, grow) : 0.0;
    float ky = sy.a > 0.0 ? dots(p + drift.yx, ay, plate(separateFast(sy.rgb).z, sy.a), 3.0, grow) : 0.0;
    float kk = sk.a > 0.0 ? dots(p, base, plate(separateFast(sk.rgb).w, sk.a), 4.0, grow) : 0.0;
    print = uPaper;
    print *= mix(vec3(1.0), CYAN, kc);
    print *= mix(vec3(1.0), MAGENTA, km);
    print *= mix(vec3(1.0), YELLOW, ky);
    print *= mix(vec3(1.0), KEY, kk);
  } else {
    float ar = base - 0.5236;
    float ag = base + 0.5236;
    vec4 sr = photo(center(p + drift, ar) - drift, 0.5);
    vec4 sg = photo(center(p - drift, ag) + drift, 0.5);
    vec4 sb = photo(center(p, base), 0.5);
    float kr = dots(p + drift, ar, plate(emitFast(sr.rgb).x, sr.a), 1.0, grow);
    float kg = dots(p - drift, ag, plate(emitFast(sg.rgb).y, sg.a), 2.0, grow);
    float kb = dots(p, base, plate(emitFast(sb.rgb).z, sb.a), 3.0, grow);
    print = min(uPaper + RED * kr + GREEN * kg + BLUE * kb, vec3(1.0));
  }

  vec2 maskUv = vec2(p.x / uView.x, 1.0 - p.y / uView.y);
  vec2 bInfo = burstInfo(p);
  float shown = max(texture2D(uMask, maskUv).r, bInfo.x);
  shown = mix(shown, 1.0 - shown, uReverse);
  shown = shown * shown * (3.0 - 2.0 * shown);
  vec2 q = rotate(base) * p / uCell;
  float d = metric(fract(q) - 0.5);
  float r = reach(1.0) * 1.08 * shown;
  float w = aaWidth(d);
  float k = smoothstep(r + w, r - w, d) * clamp(r / (w * 2.0), 0.0, 1.0);
  vec4 sharp = photo(p, 0.0);
  vec3 real = mix(uPaper, sharp.rgb, sharp.a * uRevealOpacity);
  vec3 finalRgb = mix(print, real, k);
  finalRgb = mix(finalRgb, uAccent, clamp(bInfo.y * 0.26 * uBurstOpacity, 0.0, 0.30));
  gl_FragColor = vec4(finalRgb, 1.0);
}`;
  }

  /* ========================================================================
     WebGL Compiler & Renderer Helpers
     ======================================================================== */
  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function createProgram(gl, vertSrc, fragSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      if (prog) gl.deleteProgram(prog);
      return null;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.bindAttribLocation(prog, 0, 'aPosition');
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
    return prog;
  }

  function locateUniforms(gl, prog, names) {
    const out = {};
    for (let i = 0; i < names.length; i += 1) {
      out[names[i]] = gl.getUniformLocation(prog, names[i]);
    }
    return out;
  }

  function createWebGLRenderer(canvas, colorParser) {
    const attrs = { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false };
    let gl = canvas.getContext('webgl2', attrs);
    let isWebGL2 = Boolean(gl);

    if (!gl) {
      gl = canvas.getContext('webgl', attrs) || canvas.getContext('experimental-webgl', attrs);
      isWebGL2 = false;
    }
    if (!gl) return null;

    const hasDeriv = isWebGL2 || Boolean(gl.getExtension('OES_standard_derivatives'));
    const hasFloatRT = isWebGL2 && Boolean(gl.getExtension('EXT_color_buffer_float'));

    const trailProg = createProgram(
      gl,
      isWebGL2 ? VERT_300 : VERT_100,
      isWebGL2 ? TRAIL_FRAG_300 : TRAIL_FRAG_100
    );
    const halftoneProg = createProgram(
      gl,
      isWebGL2 ? VERT_300 : VERT_100,
      isWebGL2 ? HALFTONE_FRAG_300 : buildHalftoneFrag100(hasDeriv)
    );

    if (!trailProg || !halftoneProg) {
      if (trailProg) gl.deleteProgram(trailProg);
      if (halftoneProg) gl.deleteProgram(halftoneProg);
      return null;
    }

    const trailUniforms = locateUniforms(gl, trailProg, [
      'uPrevious',
      'uTexture',
      'uView',
      'uFrom',
      'uTo',
      'uRadius',
      'uSoftness',
      'uStrength',
      'uFade',
    ]);

    const mainUniforms = locateUniforms(gl, halftoneProg, [
      'uImage',
      'uMask',
      'uResolution',
      'uView',
      'uDpr',
      'uFrame',
      'uTexels',
      'uMode',
      'uShape',
      'uCell',
      'uAngle',
      'uScale',
      'uInk',
      'uAccent',
      'uPaper',
      'uContrast',
      'uBrightness',
      'uInvert',
      'uRough',
      'uShift',
      'uMatte',
      'uKey',
      'uReverse',
      'uIntro',
      'uBursts',
      'uBurstWidth',
      'uRevealOpacity',
      'uBurstOpacity',
    ]);

    const buffer = gl.createBuffer();
    let vao = null;
    if (isWebGL2) {
      vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
    } else {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    }

    const imageTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, imageTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    function createTarget(w, h) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (hasFloatRT) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      } else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { texture: tex, framebuffer: fbo, width: w, height: h };
    }

    function destroyTarget(t) {
      gl.deleteFramebuffer(t.framebuffer);
      gl.deleteTexture(t.texture);
    }

    let targets = [createTarget(2, 2), createTarget(2, 2)];

    function bindTriangle() {
      if (isWebGL2) {
        gl.bindVertexArray(vao);
      } else {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      }
    }

    function unbindTriangle() {
      if (isWebGL2) gl.bindVertexArray(null);
    }

    return {
      backend: isWebGL2 ? 'webgl2' : 'webgl1',

      resize(width, height, dpr) {
        canvas.width = Math.max(1, Math.round(width * dpr));
        canvas.height = Math.max(1, Math.round(height * dpr));
        const mw = Math.max(2, Math.round(width * MASK_SCALE));
        const mh = Math.max(2, Math.round(height * MASK_SCALE));
        if (mw !== targets[0].width || mh !== targets[0].height) {
          const prev = targets;
          targets = [createTarget(mw, mh), createTarget(mw, mh)];
          if (isWebGL2) {
            gl.bindFramebuffer(gl.READ_FRAMEBUFFER, prev[0].framebuffer);
            gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, targets[0].framebuffer);
            gl.blitFramebuffer(
              0,
              0,
              prev[0].width,
              prev[0].height,
              0,
              0,
              mw,
              mh,
              gl.COLOR_BUFFER_BIT,
              gl.NEAREST
            );
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          }
          prev.forEach(destroyTarget);
        }
      },

      clearTrail() {
        for (let i = 0; i < targets.length; i += 1) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, targets[i].framebuffer);
          gl.clearColor(0, 0, 0, 1);
          gl.clear(gl.COLOR_BUFFER_BIT);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      },

      uploadImage(img) {
        gl.bindTexture(gl.TEXTURE_2D, imageTex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        if (isWebGL2) {
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        } else {
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        }
      },

      stepTrail(opts, state, brush, dt) {
        const minFade = hasFloatRT ? 0 : MIN_BYTE_FADE;
        gl.bindFramebuffer(gl.FRAMEBUFFER, targets[1].framebuffer);
        gl.viewport(0, 0, targets[1].width, targets[1].height);
        gl.useProgram(trailProg);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, targets[0].texture);
        gl.uniform1i(trailUniforms.uPrevious, 0);
        gl.uniform2f(trailUniforms.uTexture, targets[1].width, targets[1].height);
        gl.uniform2f(trailUniforms.uView, state.width, state.height);
        gl.uniform2f(trailUniforms.uFrom, brush.px, brush.py);
        gl.uniform2f(trailUniforms.uTo, brush.x, brush.y);
        gl.uniform1f(trailUniforms.uRadius, opts.revealRadius * (0.45 + 0.55 * state.presence));
        gl.uniform1f(trailUniforms.uSoftness, opts.softness);
        gl.uniform1f(trailUniforms.uStrength, state.presence);
        gl.uniform1f(trailUniforms.uFade, Math.max(opts.linger > 0 ? dt / opts.linger : 1, minFade));
        bindTriangle();
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        unbindTriangle();
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        targets.reverse();
      },

      renderFrame(opts, state, frameRect, introProgress, burstArray) {
        const [fx, fy, fw, fh] = frameRect;
        const img = state.image;
        const introEased = 1 - (1 - introProgress) * (1 - introProgress);

        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(halftoneProg);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, imageTex);
        gl.uniform1i(mainUniforms.uImage, 0);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, targets[0].texture);
        gl.uniform1i(mainUniforms.uMask, 1);

        gl.uniform2f(mainUniforms.uResolution, canvas.width, canvas.height);
        gl.uniform2f(mainUniforms.uView, state.width, state.height);
        gl.uniform1f(mainUniforms.uDpr, canvas.width / Math.max(1, state.width));
        gl.uniform4f(mainUniforms.uFrame, fx, fy, fw, fh);
        if (mainUniforms.uTexels) {
          gl.uniform1f(mainUniforms.uTexels, img ? img.naturalWidth / Math.max(1, fw) : 1);
        }
        gl.uniform1f(mainUniforms.uMode, MODE_MAP[opts.mode] ?? 0);
        gl.uniform1f(mainUniforms.uShape, SHAPE_MAP[opts.shape] ?? 0);
        gl.uniform1f(mainUniforms.uCell, opts.cellSize);
        gl.uniform1f(mainUniforms.uAngle, (opts.angle * Math.PI) / 180);
        gl.uniform1f(mainUniforms.uScale, opts.dotScale);
        gl.uniform3fv(mainUniforms.uInk, colorParser.parse(opts.inkColor));
        gl.uniform3fv(mainUniforms.uAccent, colorParser.parse(opts.accentColor));
        gl.uniform3fv(mainUniforms.uPaper, colorParser.parse(opts.paperColor));
        gl.uniform1f(mainUniforms.uContrast, opts.contrast);
        gl.uniform1f(mainUniforms.uBrightness, opts.brightness);
        gl.uniform1f(mainUniforms.uInvert, opts.invert ? 1 : 0);
        gl.uniform1f(mainUniforms.uRough, opts.roughness);
        gl.uniform1f(mainUniforms.uShift, opts.misregistration * opts.cellSize * 0.35);
        gl.uniform3fv(mainUniforms.uMatte, state.matte);
        gl.uniform1f(mainUniforms.uKey, state.key);
        gl.uniform1f(mainUniforms.uReverse, opts.reverse ? 1 : 0);
        gl.uniform1f(mainUniforms.uIntro, introEased);
        gl.uniform4fv(mainUniforms.uBursts, burstArray);
        gl.uniform1f(mainUniforms.uBurstWidth, Math.max(60, opts.revealRadius * 0.9));
        gl.uniform1f(mainUniforms.uRevealOpacity, opts.revealOpacity);
        gl.uniform1f(mainUniforms.uBurstOpacity, opts.burstOpacity);

        bindTriangle();
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        unbindTriangle();
      },

      destroy() {
        targets.forEach(destroyTarget);
        gl.deleteTexture(imageTex);
        gl.deleteBuffer(buffer);
        if (isWebGL2 && vao) gl.deleteVertexArray(vao);
        gl.deleteProgram(trailProg);
        gl.deleteProgram(halftoneProg);
      },
    };
  }

  /* ========================================================================
     Graceful Canvas2D Fallback Renderer (Zero-WebGL environments)
     ======================================================================== */
  function createCanvas2DRenderer(canvas, colorParser) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const sampleCanvas = document.createElement('canvas');
    const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
    const revealCanvas = document.createElement('canvas');
    const revealCtx = revealCanvas.getContext('2d');
    const maskCanvas = document.createElement('canvas');
    const maskCtx = maskCanvas.getContext('2d');
    let samplePixels = null;
    let sampleW = 0;
    let sampleH = 0;
    let cachedSrc = null;
    let trailPoints = [];

    function refreshSample(img, width, height, frameRect) {
      if (!sampleCtx || !img) {
        samplePixels = null;
        return;
      }
      const scale = Math.min(1, 240 / Math.max(width, height, 1));
      sampleW = Math.max(16, Math.round(width * scale));
      sampleH = Math.max(16, Math.round(height * scale));
      sampleCanvas.width = sampleW;
      sampleCanvas.height = sampleH;
      sampleCtx.clearRect(0, 0, sampleW, sampleH);
      sampleCtx.drawImage(
        img,
        frameRect[0] * scale,
        frameRect[1] * scale,
        frameRect[2] * scale,
        frameRect[3] * scale
      );
      try {
        samplePixels = sampleCtx.getImageData(0, 0, sampleW, sampleH).data;
      } catch (_err) {
        samplePixels = null;
      }
    }

    function drawShape(c, shape, x, y, r) {
      if (r <= 0.2) return;
      if (shape === 'square') {
        c.fillRect(x - r, y - r, r * 2, r * 2);
      } else if (shape === 'diamond') {
        c.beginPath();
        c.moveTo(x, y - r * 1.25);
        c.lineTo(x + r * 1.25, y);
        c.lineTo(x, y + r * 1.25);
        c.lineTo(x - r * 1.25, y);
        c.closePath();
        c.fill();
      } else if (shape === 'line') {
        c.fillRect(x - r * 1.4, y - r * 0.45, r * 2.8, r * 0.9);
      } else if (shape === 'cross') {
        const t = r * 0.48;
        c.fillRect(x - r, y - t, r * 2, t * 2);
        c.fillRect(x - t, y - r, t * 2, r * 2);
      } else if (shape === 'ellipse') {
        c.beginPath();
        c.ellipse(x, y, r * 1.12, r * 0.78, 0, 0, Math.PI * 2);
        c.fill();
      } else {
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
      }
    }

    return {
      backend: 'canvas2d',

      resize(width, height, dpr) {
        canvas.width = Math.max(1, Math.round(width * dpr));
        canvas.height = Math.max(1, Math.round(height * dpr));
        revealCanvas.width = canvas.width;
        revealCanvas.height = canvas.height;
        samplePixels = null;
      },

      clearTrail() {
        trailPoints = [];
      },

      uploadImage(img) {
        cachedSrc = img;
        samplePixels = null;
      },

      stepTrail(opts, state, brush, dt) {
        const decay = opts.linger > 0 ? dt / opts.linger : 1;
        for (let i = trailPoints.length - 1; i >= 0; i -= 1) {
          trailPoints[i].a -= decay;
          if (trailPoints[i].a <= 0.01) trailPoints.splice(i, 1);
        }
        if (state.presence > 0.02) {
          trailPoints.push({ x: brush.x, y: brush.y, a: state.presence });
          if (trailPoints.length > 36) trailPoints.shift();
        }
      },

      renderFrame(opts, state, frameRect, introProgress, burstArray) {
        const { width, height, dpr } = state;
        const img = state.image || cachedSrc;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = opts.paperColor;
        ctx.fillRect(0, 0, width, height);

        if (!img) return;
        if (!samplePixels) refreshSample(img, width, height, frameRect);

        const paperRgb = colorParser.parse(opts.paperColor);
        const inkRgb = colorParser.parse(opts.inkColor);
        const paperLuma = 0.2126 * paperRgb[0] + 0.7152 * paperRgb[1] + 0.0722 * paperRgb[2];
        const inkLuma = 0.2126 * inkRgb[0] + 0.7152 * inkRgb[1] + 0.0722 * inkRgb[2];
        const span = inkLuma - paperLuma;
        const cell = Math.max(4, opts.cellSize);
        const angleRad = (opts.angle * Math.PI) / 180;
        const cosA = Math.cos(angleRad);
        const sinA = Math.sin(angleRad);
        const diag = Math.hypot(width, height);
        const cx = width / 2;
        const cy = height / 2;
        const maxDim = Math.max(width, height, 1);
        const introEased = 1 - (1 - introProgress) * (1 - introProgress);

        ctx.fillStyle = opts.inkColor;
        const steps = Math.ceil(diag / cell);
        const half = steps / 2;

        for (let gy = -half; gy <= half; gy += 1) {
          for (let gx = -half; gx <= half; gx += 1) {
            const px = cx + (gx * cosA - gy * sinA) * cell;
            const py = cy + (gx * sinA + gy * cosA) * cell;
            if (px < -cell || px > width + cell || py < -cell || py > height + cell) continue;

            const distNorm = Math.hypot(px - cx, py - cy) / maxDim;
            const grow = clamp((introEased * 1.7 - distNorm * 1.15) / 0.45, 0, 1);
            if (grow <= 0.01) continue;

            let shade = 0.5;
            let rVal = 128;
            let gVal = 128;
            let bVal = 128;
            if (samplePixels) {
              const sx = clamp(Math.floor((px / width) * sampleW), 0, sampleW - 1);
              const sy = clamp(Math.floor((py / height) * sampleH), 0, sampleH - 1);
              const idx = (sy * sampleW + sx) * 4;
              if (samplePixels[idx + 3] < 12) continue;
              rVal = samplePixels[idx];
              gVal = samplePixels[idx + 1];
              bVal = samplePixels[idx + 2];
              const l = (0.2126 * rVal + 0.7152 * gVal + 0.0722 * bVal) / 255;
              shade = clamp((l - 0.5) * opts.contrast + 0.5 + opts.brightness, 0, 1);
              if (opts.invert) shade = 1 - shade;
            }

            const t = Math.abs(span) < 0.02 ? 1 - shade : clamp((shade - paperLuma) / span, 0, 1);
            const cov = 0.05 + t * 0.89;
            const rad = Math.sqrt(cov / Math.PI) * cell * opts.dotScale * grow;

            if (opts.mode === 'color') {
              ctx.fillStyle = `rgb(${rVal},${gVal},${bVal})`;
            } else if (opts.mode === 'duotone' && t > 0.35 && t < 0.72) {
              ctx.fillStyle = opts.accentColor;
            } else {
              ctx.fillStyle = opts.inkColor;
            }
            drawShape(ctx, opts.shape, px, py, rad);
          }
        }

        // Composite revealed full-color image through lingering pointer trail & click bursts
        if (revealCtx && maskCtx && (trailPoints.length || opts.reverse || burstArray.some((v) => v > 0))) {
          revealCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          revealCtx.globalCompositeOperation = 'source-over';
          revealCtx.clearRect(0, 0, width, height);
          revealCtx.fillStyle = opts.paperColor;
          revealCtx.fillRect(0, 0, width, height);
          revealCtx.save();
          revealCtx.globalAlpha = clamp(opts.revealOpacity, 0, 1);
          revealCtx.drawImage(img, frameRect[0], frameRect[1], frameRect[2], frameRect[3]);
          revealCtx.restore();

          revealCtx.globalCompositeOperation = opts.reverse ? 'destination-out' : 'destination-in';
          const mw = Math.max(1, Math.round(width));
          const mh = Math.max(1, Math.round(height));
          if (maskCanvas.width !== mw || maskCanvas.height !== mh) {
            maskCanvas.width = mw;
            maskCanvas.height = mh;
          }
          maskCtx.clearRect(0, 0, mw, mh);

          for (let i = 0; i < trailPoints.length; i += 1) {
            const pt = trailPoints[i];
            const rad = Math.max(8, opts.revealRadius * (0.45 + 0.55 * pt.a));
            const grad = maskCtx.createRadialGradient(pt.x, pt.y, rad * (1 - opts.softness), pt.x, pt.y, rad);
            grad.addColorStop(0, `rgba(0,0,0,${clamp(pt.a, 0, 1).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            maskCtx.fillStyle = grad;
            maskCtx.beginPath();
            maskCtx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
            maskCtx.fill();
          }

          const burstWidth = Math.max(60, opts.revealRadius * 0.9);
          for (let i = 0; i < MAX_BURSTS; i += 1) {
            const bx = burstArray[i * 4];
            const by = burstArray[i * 4 + 1];
            const br = burstArray[i * 4 + 2];
            const ba = burstArray[i * 4 + 3];
            if (ba <= 0.01) continue;
            maskCtx.strokeStyle = `rgba(0,0,0,${clamp(ba, 0, 1).toFixed(3)})`;
            maskCtx.lineWidth = burstWidth;
            maskCtx.beginPath();
            maskCtx.arc(bx, by, Math.max(1, br), 0, Math.PI * 2);
            maskCtx.stroke();
          }

          revealCtx.drawImage(maskCanvas, 0, 0, width, height);
          ctx.drawImage(revealCanvas, 0, 0, width, height);

          // Subtle accent filament on burst leading edge
          for (let i = 0; i < MAX_BURSTS; i += 1) {
            const bx = burstArray[i * 4];
            const by = burstArray[i * 4 + 1];
            const br = burstArray[i * 4 + 2];
            const ba = burstArray[i * 4 + 3];
            if (ba <= 0.01) continue;
            ctx.save();
            ctx.strokeStyle = opts.accentColor;
            ctx.globalAlpha = clamp(ba * 0.26 * opts.burstOpacity, 0, 0.3);
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(bx, by, Math.max(1, br), 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }
      },

      destroy() {
        trailPoints = [];
        samplePixels = null;
        cachedSrc = null;
      },
    };
  }

  /* ========================================================================
     Public Factory: RenoiseHalftone.create(container, options)
     ======================================================================== */
  function create(containerInput, initialOptions = {}) {
    const container = resolveElement(containerInput);
    if (!container) {
      return {
        backend: 'noop',
        setOptions() {},
        setImage() {},
        triggerBurst() {},
        reset() {},
        getOptions: () => ({ ...DEFAULT_OPTIONS }),
        destroy() {},
      };
    }

    const baseDefaults = sanitizeOptions(initialOptions, DEFAULT_OPTIONS);
    let opts = { ...baseDefaults };
    const colorParser = createColorParser();

    const prevContainerPos = container.style.position;
    const prevContainerOverflow = container.style.overflow;
    const computedContainer = window.getComputedStyle(container);
    if (computedContainer.position === 'static') {
      container.style.position = 'relative';
    }
    if (computedContainer.overflow === 'visible') {
      container.style.overflow = 'hidden';
    }

    const canvas = document.createElement('canvas');
    canvas.className = 'halftone-reveal-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    container.appendChild(canvas);

    const renderer = createWebGLRenderer(canvas, colorParser) || createCanvas2DRenderer(canvas, colorParser);
    if (!renderer) {
      canvas.remove();
      container.style.position = prevContainerPos;
      container.style.overflow = prevContainerOverflow;
      return {
        backend: 'none',
        setOptions() {},
        setImage() {},
        triggerBurst() {},
        reset() {},
        getOptions: () => ({ ...opts }),
        destroy() {},
      };
    }

    const bursts = [];
    const burstArray = new Float32Array(MAX_BURSTS * 4);
    const pointer = { x: 0, y: 0, inside: false, fresh: true, placed: false };
    const brush = { x: 0, y: 0, px: 0, py: 0 };
    const state = {
      width: 1,
      height: 1,
      dpr: 1,
      image: null,
      matte: [0, 0, 0],
      key: 0,
      introStart: 0,
      introActive: false,
      presence: 0,
      drift: 0,
      trailUntil: 0,
    };

    let rafId = 0;
    let lastTime = 0;
    let isVisible = true;
    let alive = true;
    let needsResize = true;
    let loadToken = 0;
    let activeImg = null;
    let boundListenTarget = null;
    let boundWindowLeave = false;

    function isFixedBackdrop() {
      return window.getComputedStyle(container).position === 'fixed';
    }

    function computeFrameRect() {
      const { image, width, height } = state;
      if (!image || !image.naturalWidth || !image.naturalHeight) {
        return [0, 0, width, height];
      }
      const scale =
        opts.fit === 'cover'
          ? Math.max(width / image.naturalWidth, height / image.naturalHeight)
          : Math.min(width / image.naturalWidth, height / image.naturalHeight);
      const rw = image.naturalWidth * scale;
      const rh = image.naturalHeight * scale;
      return [(width - rw) / 2, (height - rh) / 2, rw, rh];
    }

    function applyResize() {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      state.width = w;
      state.height = h;
      state.dpr = dpr;
      renderer.resize(w, h, dpr);
      if (!pointer.placed) {
        pointer.x = w / 2;
        pointer.y = h / 2;
      }
    }

    function computeIntroProgress(now) {
      if (!state.image) return 0;
      if (!opts.intro || prefersReducedMotion() || !state.introActive) return 1;
      const p = clamp((now - state.introStart) / 1000 / INTRO_DURATION, 0, 1);
      if (p >= 1) state.introActive = false;
      return p;
    }

    function renderStaticFrame(now) {
      if (!alive) return;
      if (needsResize) {
        needsResize = false;
        applyResize();
      }
      burstArray.fill(0);
      renderer.renderFrame(opts, state, computeFrameRect(), 1, burstArray);
    }

    function tick(now) {
      rafId = 0;
      if (needsResize) {
        needsResize = false;
        applyResize();
      }
      if (!alive || !isVisible || document.hidden) return;

      const reduced = prefersReducedMotion();
      if (reduced) {
        bursts.length = 0;
        state.presence = 0;
        state.introActive = false;
        renderer.clearTrail();
        renderStaticFrame(now);
        lastTime = 0;
        return;
      }

      const dt = lastTime ? clamp((now - lastTime) / 1000, 0, 0.05) : 1 / 60;
      lastTime = now;

      const wandering = opts.wander && !reduced;
      let targetX = pointer.x;
      let targetY = pointer.y;

      if (!pointer.inside && wandering) {
        state.drift = Math.min(1, state.drift + dt / 1.2);
        const [wx, wy] = wanderPoint(now / 1000, state.width, state.height);
        const blend = state.drift * state.drift * (3 - 2 * state.drift);
        targetX += (wx - targetX) * blend;
        targetY += (wy - targetY) * blend;
      } else {
        state.drift = 0;
      }

      const engaged = pointer.inside || wandering;
      state.presence += ((engaged ? 1 : 0) - state.presence) * (1 - Math.exp(-dt / 0.16));

      if (pointer.fresh) {
        brush.x = brush.px = targetX;
        brush.y = brush.py = targetY;
        pointer.fresh = false;
      } else {
        const follow = 1 - Math.exp(-dt / 0.035);
        brush.x += (targetX - brush.x) * follow;
        brush.y += (targetY - brush.y) * follow;
      }

      burstArray.fill(0);
      for (let i = bursts.length - 1; i >= 0; i -= 1) {
        if ((now - bursts[i].start) / 1000 >= BURST_DURATION) {
          bursts.splice(i, 1);
        }
      }
      for (let i = 0; i < bursts.length; i += 1) {
        const b = bursts[i];
        const progress = Math.max(0, (now - b.start) / 1000 / BURST_DURATION);
        const maxDist =
          Math.hypot(Math.max(b.x, state.width - b.x), Math.max(b.y, state.height - b.y)) + 80;
        burstArray[i * 4] = b.x;
        burstArray[i * 4 + 1] = b.y;
        burstArray[i * 4 + 2] = maxDist * Math.sin((progress * Math.PI) / 2);
        burstArray[i * 4 + 3] = 1 - progress * progress * progress;
      }

      if (state.presence > 0.002) {
        state.trailUntil = now + opts.linger * 1000 + 220;
      }

      renderer.stepTrail(opts, state, brush, dt);
      brush.px = brush.x;
      brush.py = brush.y;

      const introProgress = computeIntroProgress(now);
      renderer.renderFrame(opts, state, computeFrameRect(), introProgress, burstArray);

      const keepRunning =
        engaged ||
        state.presence > 0.002 ||
        bursts.length > 0 ||
        now < state.trailUntil ||
        Boolean(state.image && introProgress < 1);

      if (keepRunning) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        lastTime = 0;
      }
    }

    function wake() {
      if (!alive || !isVisible || document.hidden) return;
      if (prefersReducedMotion()) {
        if (!rafId) rafId = window.requestAnimationFrame(tick);
        return;
      }
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    function updatePointerFromEvent(event) {
      const rect = canvas.getBoundingClientRect();
      const lx = event.clientX - rect.left;
      const ly = event.clientY - rect.top;
      pointer.x = lx;
      pointer.y = ly;
      pointer.placed = true;
      return rect.width > 0 && rect.height > 0 && lx >= 0 && lx <= rect.width && ly >= 0 && ly <= rect.height;
    }

    function shouldIgnoreHoverTarget(target) {
      if (!opts.hoverIgnoreSelector || !target || typeof target.closest !== 'function') return false;
      try {
        return Boolean(target.closest(opts.hoverIgnoreSelector));
      } catch (_err) {
        return false;
      }
    }

    function onPointerMove(event) {
      if (!alive || prefersReducedMotion()) return;
      if (shouldIgnoreHoverTarget(event.target)) {
        if (pointer.inside) {
          pointer.inside = false;
          wake();
        }
        return;
      }
      const within = updatePointerFromEvent(event);
      if (within) {
        if (!pointer.inside) {
          pointer.inside = true;
          pointer.fresh = true;
        }
      } else if (pointer.inside) {
        pointer.inside = false;
      }
      wake();
    }

    function onPointerLeave(event) {
      if (!alive) return;
      if (event && event.type === 'pointerout' && event.relatedTarget) return;
      pointer.inside = false;
      wake();
    }

    function shouldIgnoreTarget(target) {
      if (!opts.ignoreSelector || !(target instanceof Element)) return false;
      try {
        return Boolean(target.closest(opts.ignoreSelector));
      } catch (_err) {
        return false;
      }
    }

    function pushBurstAtLocal(lx, ly) {
      if (!alive || prefersReducedMotion()) return;
      bursts.push({ x: lx, y: ly, start: window.performance.now() });
      if (bursts.length > MAX_BURSTS) bursts.shift();
      wake();
    }

    function onPointerDown(event) {
      if (!alive || prefersReducedMotion()) return;
      if (shouldIgnoreTarget(event.target)) return;
      const within = updatePointerFromEvent(event);
      if (!within) return;
      if (!shouldIgnoreHoverTarget(event.target) && !pointer.inside) {
        pointer.inside = true;
        pointer.fresh = true;
      }
      if (!opts.clickBurst) {
        wake();
        return;
      }
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      pushBurstAtLocal(pointer.x, pointer.y);
    }

    function onWindowResize() {
      needsResize = true;
      wake();
    }

    function onVisibilityChange() {
      lastTime = 0;
      if (!document.hidden) wake();
    }

    function onReducedMotionChange() {
      lastTime = 0;
      wake();
    }

    function unbindTargetListeners() {
      if (boundListenTarget) {
        boundListenTarget.removeEventListener('pointermove', onPointerMove);
        boundListenTarget.removeEventListener('pointerenter', onPointerMove);
        boundListenTarget.removeEventListener('pointerdown', onPointerDown);
        boundListenTarget.removeEventListener('pointerleave', onPointerLeave);
        boundListenTarget.removeEventListener('pointercancel', onPointerLeave);
        boundListenTarget = null;
      }
      if (boundWindowLeave) {
        document.documentElement?.removeEventListener('pointerleave', onPointerLeave);
        document.removeEventListener('pointerout', onPointerLeave);
        window.removeEventListener('blur', onPointerLeave);
        boundWindowLeave = false;
      }
    }

    function bindTargetListeners(nextTarget) {
      const resolved = resolveEventTarget(nextTarget) || container;
      if (resolved === boundListenTarget) return;
      unbindTargetListeners();
      boundListenTarget = resolved;
      boundListenTarget.addEventListener('pointermove', onPointerMove, { passive: true });
      boundListenTarget.addEventListener('pointerenter', onPointerMove, { passive: true });
      boundListenTarget.addEventListener('pointerdown', onPointerDown, { passive: true });
      boundListenTarget.addEventListener('pointerleave', onPointerLeave, { passive: true });
      boundListenTarget.addEventListener('pointercancel', onPointerLeave, { passive: true });
      if (resolved === window || resolved === document || !(resolved instanceof Element)) {
        document.documentElement?.addEventListener('pointerleave', onPointerLeave, { passive: true });
        document.addEventListener('pointerout', onPointerLeave, { passive: true });
        window.addEventListener('blur', onPointerLeave);
        boundWindowLeave = true;
      }
    }

    function loadImage(src, { replayIntro = true } = {}) {
      opts.src = typeof src === 'string' ? src : '';
      const myToken = ++loadToken;
      if (activeImg) {
        activeImg.onload = null;
        activeImg.onerror = null;
        activeImg = null;
      }
      if (!opts.src) {
        state.image = null;
        wake();
        return;
      }

      const img = new Image();
      if (isCrossOriginUrl(opts.src)) {
        img.crossOrigin = 'anonymous';
      }
      img.decoding = 'async';
      activeImg = img;

      img.onload = () => {
        if (!alive || myToken !== loadToken) return;
        renderer.uploadImage(img);
        try {
          const info = detectMatte(img);
          state.matte = info.matte;
          state.key = info.plain ? 1 : 0;
        } catch (_err) {
          state.key = 0;
        }
        state.image = img;
        if (replayIntro && opts.intro && !prefersReducedMotion()) {
          state.introStart = window.performance.now();
          state.introActive = true;
        } else {
          state.introActive = false;
        }
        lastTime = 0;
        wake();
      };

      img.onerror = () => {
        if (!alive || myToken !== loadToken) return;
        wake();
      };

      img.src = opts.src;
    }

    const resizeObserver =
      typeof window.ResizeObserver === 'function'
        ? new window.ResizeObserver(() => {
            needsResize = true;
            wake();
          })
        : null;
    resizeObserver?.observe(container);

    const intersectionObserver =
      typeof window.IntersectionObserver === 'function'
        ? new window.IntersectionObserver((entries) => {
            if (isFixedBackdrop()) {
              isVisible = true;
              return;
            }
            isVisible = entries.some((entry) => entry.isIntersecting);
            if (isVisible) {
              lastTime = 0;
              wake();
            } else if (rafId) {
              window.cancelAnimationFrame(rafId);
              rafId = 0;
            }
          })
        : null;
    if (!isFixedBackdrop()) {
      intersectionObserver?.observe(container);
    }

    bindTargetListeners(opts.listenTarget);
    window.addEventListener('resize', onWindowResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    reducedMotionMQ?.addEventListener?.('change', onReducedMotionChange);

    applyResize();
    wake();
    if (opts.src) {
      loadImage(opts.src, { replayIntro: opts.intro });
    }

    return {
      backend: renderer.backend,

      setOptions(partialOpts = {}) {
        if (!alive || !partialOpts || typeof partialOpts !== 'object') return;
        const prevSrc = opts.src;
        const next = sanitizeOptions(partialOpts, opts);
        const listenChanged =
          Object.prototype.hasOwnProperty.call(partialOpts, 'listenTarget') &&
          partialOpts.listenTarget !== opts.listenTarget;
        opts = next;
        if (listenChanged) {
          bindTargetListeners(opts.listenTarget);
        }
        if (partialOpts.replayIntro && opts.intro && !prefersReducedMotion()) {
          state.introStart = window.performance.now();
          state.introActive = true;
        }
        if (opts.src && opts.src !== prevSrc) {
          loadImage(opts.src, { replayIntro: partialOpts.replayIntro !== false && opts.intro });
          return;
        }
        wake();
      },

      setImage(newSrc, imageOpts = {}) {
        if (!alive) return;
        const replayIntro = imageOpts && imageOpts.replayIntro !== undefined ? Boolean(imageOpts.replayIntro) : true;
        loadImage(newSrc, { replayIntro });
      },

      triggerBurst(clientX, clientY) {
        if (!alive || prefersReducedMotion()) return;
        if (needsResize) {
          needsResize = false;
          applyResize();
        }
        let lx = state.width / 2;
        let ly = state.height / 2;
        if (Number.isFinite(Number(clientX)) && Number.isFinite(Number(clientY))) {
          const rect = canvas.getBoundingClientRect();
          lx = Number(clientX) - rect.left;
          ly = Number(clientY) - rect.top;
        }
        pushBurstAtLocal(lx, ly);
      },

      reset(defaultOpts) {
        if (!alive) return;
        const currentSrc = opts.src;
        const nextDefaults = defaultOpts
          ? sanitizeOptions({ src: currentSrc, ...defaultOpts }, baseDefaults)
          : { ...baseDefaults, src: currentSrc || baseDefaults.src };
        const prevListen = opts.listenTarget;
        opts = nextDefaults;
        if (opts.listenTarget !== prevListen) {
          bindTargetListeners(opts.listenTarget);
        }
        bursts.length = 0;
        renderer.clearTrail();
        if (opts.src && opts.src !== currentSrc) {
          loadImage(opts.src, { replayIntro: opts.intro });
        } else {
          wake();
        }
      },

      getOptions() {
        return {
          src: opts.src,
          fit: opts.fit,
          mode: opts.mode,
          shape: opts.shape,
          cellSize: opts.cellSize,
          angle: opts.angle,
          dotScale: opts.dotScale,
          contrast: opts.contrast,
          brightness: opts.brightness,
          invert: opts.invert,
          roughness: opts.roughness,
          misregistration: opts.misregistration,
          inkColor: opts.inkColor,
          accentColor: opts.accentColor,
          paperColor: opts.paperColor,
          revealRadius: opts.revealRadius,
          revealOpacity: opts.revealOpacity,
          burstOpacity: opts.burstOpacity,
          softness: opts.softness,
          linger: opts.linger,
          reverse: opts.reverse,
          wander: opts.wander,
          clickBurst: opts.clickBurst,
          intro: opts.intro,
          ignoreSelector: opts.ignoreSelector,
          hoverIgnoreSelector: opts.hoverIgnoreSelector,
        };
      },

      destroy() {
        if (!alive) return;
        alive = false;
        loadToken += 1;
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (activeImg) {
          activeImg.onload = null;
          activeImg.onerror = null;
          activeImg = null;
        }
        resizeObserver?.disconnect();
        intersectionObserver?.disconnect();
        unbindTargetListeners();
        window.removeEventListener('resize', onWindowResize);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        reducedMotionMQ?.removeEventListener?.('change', onReducedMotionChange);
        renderer.destroy();
        canvas.remove();
        container.style.position = prevContainerPos;
        container.style.overflow = prevContainerOverflow;
      },
    };
  }

  const RenoiseHalftone = {
    version: '1.0.0',
    DEFAULT_OPTIONS,
    PRESETS,
    create,
  };

  if (globalScope) {
    globalScope.RenoiseHalftone = RenoiseHalftone;
  }
})(typeof window !== 'undefined' ? window : globalThis);
