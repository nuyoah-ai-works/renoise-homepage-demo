/* ==========================================================================
   Renoise v2 — Animated Content Engine (内容入场 · 滚动编排)
   Zero-dependency vanilla ES6 port of local React Bits `animations/animated-content`.

   Source parity audited from:
   - /Users/duomi/Library/Application Support/Nuyoah Desk/ui-lab-previews/
     react-bits/assets/v1/entry-animations-animated-content-SAE6E3XF.js

   Exposed globally on `window.RenoiseAnimatedContent`:
   - observe(targetOrSelector, options) -> { replay(), trigger(), reset(), destroy() }
   - initAll(root?) -> { instances, replayAll(), destroyAll() }
   - DEFAULT_OPTIONS
   - PRESETS
   - parseEase(nameOrFn)
   - computeStaggerOffsets(count, stagger, from)
   ========================================================================== */

(function attachRenoiseAnimatedContent(globalScope) {
  'use strict';

  const hasDOM = typeof window !== 'undefined' && typeof document !== 'undefined';
  const reducedMotionMQ =
    hasDOM && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

  function prefersReducedMotion() {
    return Boolean(reducedMotionMQ && reducedMotionMQ.matches);
  }

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  /* ========================================================================
     1. Exact GSAP-Compatible Easing Library
        Supports: power1/2/3/4.(in|out|inOut), expo.(in|out|inOut),
        circ.(in|out|inOut), sine.(in|out|inOut), back.(in|out|inOut)(s),
        elastic.(in|out|inOut)(a, p), bounce.(in|out|inOut), none/linear.
     ======================================================================== */
  function makePower(exp, mode) {
    if (mode === 'in') return (t) => Math.pow(t, exp);
    if (mode === 'inOut') {
      return (t) => (t < 0.5 ? Math.pow(2 * t, exp) / 2 : 1 - Math.pow(-2 * t + 2, exp) / 2);
    }
    return (t) => 1 - Math.pow(1 - t, exp);
  }

  function bounceOut(t) {
    const n1 = 7.5625;
    const d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  }

  function parseEase(spec) {
    if (typeof spec === 'function') return spec;
    const raw = String(spec || 'power3.out').trim();
    const lower = raw.toLowerCase();

    if (lower === 'none' || lower === 'linear') return (t) => t;

    // power1..4 (GSAP mapping: power1=quad^2, power2=cubic^3, power3=quart^4, power4=quint^5)
    const powMatch = lower.match(/^power([1-4])\.(in|out|inout)$/);
    if (powMatch) {
      const exp = Number(powMatch[1]) + 1;
      const mode = powMatch[2] === 'inout' ? 'inOut' : powMatch[2];
      return makePower(exp, mode);
    }

    if (lower === 'expo.in') return (t) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10));
    if (lower === 'expo.out') return (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
    if (lower === 'expo.inout') {
      return (t) =>
        t <= 0
          ? 0
          : t >= 1
            ? 1
            : t < 0.5
              ? Math.pow(2, 20 * t - 10) / 2
              : (2 - Math.pow(2, -20 * t + 10)) / 2;
    }

    if (lower === 'circ.in') return (t) => 1 - Math.sqrt(Math.max(0, 1 - t * t));
    if (lower === 'circ.out') return (t) => Math.sqrt(Math.max(0, 1 - Math.pow(t - 1, 2)));
    if (lower === 'circ.inout') {
      return (t) =>
        t < 0.5
          ? (1 - Math.sqrt(Math.max(0, 1 - Math.pow(2 * t, 2)))) / 2
          : (Math.sqrt(Math.max(0, 1 - Math.pow(-2 * t + 2, 2))) + 1) / 2;
    }

    if (lower === 'sine.in') return (t) => 1 - Math.cos((t * Math.PI) / 2);
    if (lower === 'sine.out') return (t) => Math.sin((t * Math.PI) / 2);
    if (lower === 'sine.inout') return (t) => -(Math.cos(Math.PI * t) - 1) / 2;

    const backMatch = lower.match(/^back\.(in|out|inout)(?:\(([^)]+)\))?$/);
    if (backMatch) {
      const mode = backMatch[1];
      const s = backMatch[2] !== undefined && Number.isFinite(Number(backMatch[2])) ? Number(backMatch[2]) : 1.70158;
      if (mode === 'in') return (t) => (s + 1) * t * t * t - s * t * t;
      if (mode === 'inout') {
        const c2 = s * 1.525;
        return (t) =>
          t < 0.5
            ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
            : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
      }
      return (t) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
    }

    const elasticMatch = lower.match(/^elastic\.(in|out|inout)(?:\(([^)]+)\))?$/);
    if (elasticMatch) {
      const mode = elasticMatch[1];
      const parts = elasticMatch[2] ? elasticMatch[2].split(',').map((n) => Number(n.trim())) : [];
      const amp = Math.max(1, Number.isFinite(parts[0]) ? parts[0] : 1);
      const period = Math.max(0.05, Number.isFinite(parts[1]) ? parts[1] : 0.3);
      const s = (period / (2 * Math.PI)) * Math.asin(1 / amp);
      if (mode === 'in') {
        return (t) =>
          t <= 0 || t >= 1
            ? t
            : -(amp * Math.pow(2, 10 * (t - 1)) * Math.sin(((t - 1 - s) * 2 * Math.PI) / period));
      }
      if (mode === 'inout') {
        const p2 = period * 1.5;
        const s2 = (p2 / (2 * Math.PI)) * Math.asin(1 / amp);
        return (t) => {
          if (t <= 0 || t >= 1) return t;
          const u = t * 2 - 1;
          return u < 0
            ? -0.5 * amp * Math.pow(2, 10 * u) * Math.sin(((u - s2) * 2 * Math.PI) / p2)
            : 0.5 * amp * Math.pow(2, -10 * u) * Math.sin(((u - s2) * 2 * Math.PI) / p2) + 1;
        };
      }
      return (t) =>
        t <= 0 || t >= 1
          ? t
          : amp * Math.pow(2, -10 * t) * Math.sin(((t - s) * 2 * Math.PI) / period) + 1;
    }

    if (lower === 'bounce.out') return bounceOut;
    if (lower === 'bounce.in') return (t) => 1 - bounceOut(1 - t);
    if (lower === 'bounce.inout') {
      return (t) => (t < 0.5 ? (1 - bounceOut(1 - 2 * t)) / 2 : (1 + bounceOut(2 * t - 1)) / 2);
    }

    // Default fallback: GSAP power3.out
    return makePower(4, 'out');
  }

  /* ========================================================================
     2. Soft-Edge Wipe Mask Builder (Exact upstream React Bits 40% feather band)
     ======================================================================== */
  function buildWipeMask(wipe, progress) {
    if (!wipe || wipe === 'none') return '';
    const p = clamp(progress, 0, 1);
    const lead = (p * 140).toFixed(2);
    const solid = (p * 140 - 40).toFixed(2);
    switch (wipe) {
      case 'up':
        return `linear-gradient(to top, #000 ${solid}%, transparent ${lead}%)`;
      case 'down':
        return `linear-gradient(to bottom, #000 ${solid}%, transparent ${lead}%)`;
      case 'left':
        return `linear-gradient(to left, #000 ${solid}%, transparent ${lead}%)`;
      case 'right':
        return `linear-gradient(to right, #000 ${solid}%, transparent ${lead}%)`;
      case 'center':
        return `radial-gradient(farthest-corner at 50% 50%, #000 ${solid}%, transparent ${lead}%)`;
      default:
        return '';
    }
  }

  /* ========================================================================
     3. Stagger Ordering (start | end | center | edges | random)
     ======================================================================== */
  function computeStaggerOffsets(count, staggerSec, from) {
    const n = Math.max(0, count | 0);
    const offsets = new Array(n).fill(0);
    if (n <= 1 || !(staggerSec > 0)) return offsets;

    const mode = String(from || 'start').toLowerCase();
    const mid = (n - 1) / 2;

    if (mode === 'end') {
      for (let i = 0; i < n; i += 1) offsets[i] = (n - 1 - i) * staggerSec;
    } else if (mode === 'center') {
      for (let i = 0; i < n; i += 1) offsets[i] = Math.abs(i - mid) * staggerSec;
    } else if (mode === 'edges') {
      for (let i = 0; i < n; i += 1) offsets[i] = (mid - Math.abs(i - mid)) * staggerSec;
    } else if (mode === 'random') {
      const order = Array.from({ length: n }, (_, idx) => idx);
      for (let i = n - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = order[i];
        order[i] = order[j];
        order[j] = tmp;
      }
      for (let rank = 0; rank < n; rank += 1) {
        offsets[order[rank]] = rank * staggerSec;
      }
    } else {
      for (let i = 0; i < n; i += 1) offsets[i] = i * staggerSec;
    }

    return offsets;
  }

  /* ========================================================================
     4. Defaults & Presets
     ======================================================================== */
  const DEFAULT_OPTIONS = Object.freeze({
    container: null,
    direction: 'vertical',
    distance: 100,
    reverse: false,
    duration: 0.8,
    ease: 'power3.out',
    initialOpacity: 0,
    animateOpacity: true,
    scale: 1,
    blur: 0,
    rotate: 0,
    tilt: 0,
    wipe: 'none',
    stagger: 0,
    staggerFrom: 'start',
    childSelector: null,
    trigger: 'scroll',
    threshold: 0.1,
    delay: 0,
    once: true,
    scrub: false,
    disappearAfter: 0,
    disappearDuration: 0.5,
    disappearEase: 'power3.in',
    onStart: null,
    onComplete: null,
    onDisappearanceComplete: null,
  });

  const PRESETS = Object.freeze({
    rise: Object.freeze({
      direction: 'vertical',
      distance: 100,
      reverse: false,
      duration: 0.8,
      ease: 'power3.out',
      initialOpacity: 0,
      animateOpacity: true,
      scale: 1,
      blur: 0,
      rotate: -3,
      tilt: 0,
      wipe: 'none',
      stagger: 0.08,
      staggerFrom: 'start',
      threshold: 0.1,
      once: true,
    }),
    wipeUp: Object.freeze({
      direction: 'vertical',
      distance: 0,
      duration: 1.0,
      ease: 'power2.out',
      wipe: 'up',
      initialOpacity: 0,
      animateOpacity: true,
      threshold: 0.1,
      once: true,
    }),
    tilt: Object.freeze({
      direction: 'vertical',
      distance: 48,
      duration: 0.9,
      ease: 'power3.out',
      tilt: 14,
      initialOpacity: 0,
      animateOpacity: true,
      threshold: 0.1,
      once: true,
    }),
    blur: Object.freeze({
      direction: 'vertical',
      distance: 40,
      duration: 0.9,
      ease: 'power3.out',
      blur: 10,
      initialOpacity: 0,
      animateOpacity: true,
      threshold: 0.1,
      once: true,
    }),
    slideLeft: Object.freeze({
      direction: 'horizontal',
      distance: 120,
      reverse: false,
      duration: 0.9,
      ease: 'expo.out',
      blur: 4,
      initialOpacity: 0,
      animateOpacity: true,
      threshold: 0.1,
      once: true,
    }),
  });

  function sanitizeOptions(raw) {
    const presetName = raw && typeof raw.preset === 'string' ? raw.preset : null;
    const preset = presetName && PRESETS[presetName] ? PRESETS[presetName] : null;
    const merged = { ...DEFAULT_OPTIONS, ...(preset || {}), ...(raw || {}) };
    const validWipes = new Set(['none', 'up', 'down', 'left', 'right', 'center']);

    return {
      container: merged.container || null,
      direction: merged.direction === 'horizontal' ? 'horizontal' : 'vertical',
      distance: Number.isFinite(Number(merged.distance)) ? Number(merged.distance) : 100,
      reverse: Boolean(merged.reverse),
      duration: Math.max(0.05, Number.isFinite(Number(merged.duration)) ? Number(merged.duration) : 0.8),
      ease: merged.ease || 'power3.out',
      initialOpacity: clamp(
        Number.isFinite(Number(merged.initialOpacity)) ? Number(merged.initialOpacity) : 0,
        0,
        1
      ),
      animateOpacity: merged.animateOpacity !== false,
      scale: Number.isFinite(Number(merged.scale)) ? Number(merged.scale) : 1,
      blur: Math.max(0, Number.isFinite(Number(merged.blur)) ? Number(merged.blur) : 0),
      rotate: Number.isFinite(Number(merged.rotate)) ? Number(merged.rotate) : 0,
      tilt: Number.isFinite(Number(merged.tilt)) ? Number(merged.tilt) : 0,
      wipe: validWipes.has(merged.wipe) ? merged.wipe : 'none',
      stagger: Math.max(0, Number.isFinite(Number(merged.stagger)) ? Number(merged.stagger) : 0),
      staggerFrom: String(merged.staggerFrom || 'start'),
      childSelector: typeof merged.childSelector === 'string' && merged.childSelector.trim() ? merged.childSelector : null,
      trigger: merged.trigger === 'mount' ? 'mount' : 'scroll',
      threshold: clamp(Number.isFinite(Number(merged.threshold)) ? Number(merged.threshold) : 0.1, 0, 0.95),
      delay: Math.max(0, Number.isFinite(Number(merged.delay)) ? Number(merged.delay) : 0),
      once: merged.once !== false,
      scrub:
        merged.scrub === true
          ? true
          : typeof merged.scrub === 'number' && merged.scrub > 0
            ? merged.scrub
            : false,
      disappearAfter: Math.max(
        0,
        Number.isFinite(Number(merged.disappearAfter)) ? Number(merged.disappearAfter) : 0
      ),
      disappearDuration: Math.max(
        0.05,
        Number.isFinite(Number(merged.disappearDuration)) ? Number(merged.disappearDuration) : 0.5
      ),
      disappearEase: merged.disappearEase || 'power3.in',
      onStart: typeof merged.onStart === 'function' ? merged.onStart : null,
      onComplete: typeof merged.onComplete === 'function' ? merged.onComplete : null,
      onDisappearanceComplete:
        typeof merged.onDisappearanceComplete === 'function' ? merged.onDisappearanceComplete : null,
    };
  }

  function resolveElements(input, root) {
    if (!hasDOM || !input) return [];
    const scope = root && typeof root.querySelectorAll === 'function' ? root : document;
    if (typeof input === 'string') return Array.from(scope.querySelectorAll(input));
    if (input instanceof Element) return [input];
    if (typeof input.length === 'number') {
      return Array.from(input).filter((node) => node instanceof Element);
    }
    return [];
  }

  function resolveScrollContainer(spec) {
    if (!hasDOM || !spec || spec === window) return null;
    if (typeof spec === 'string') return document.querySelector(spec);
    return spec instanceof Element ? spec : null;
  }

  /* ========================================================================
     5. Style Painting & Pristine `clearProps` Teardown
     ======================================================================== */
  function clearProps(node) {
    if (!node || !node.style) return;
    node.style.transform = '';
    node.style.filter = '';
    node.style.maskImage = '';
    node.style.webkitMaskImage = '';
    node.style.willChange = '';
    node.style.opacity = '';
    node.style.visibility = '';
  }

  function paintEnterFrame(node, eased, opts) {
    const k = 1 - eased;
    const isHoriz = opts.direction === 'horizontal';
    const sign = opts.reverse ? -1 : 1;

    const tx = isHoriz ? opts.distance * sign * k : 0;
    const ty = isHoriz ? 0 : opts.distance * sign * k;
    const sc = 1 + (opts.scale - 1) * k;
    const rot = opts.rotate * sign * k;
    const tiltDeg = opts.tilt ? (isHoriz ? -opts.tilt * sign * k : opts.tilt * sign * k) : 0;

    let transform = '';
    if (opts.tilt) transform += 'perspective(1000px) ';
    transform += `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
    if (opts.tilt) transform += isHoriz ? ` rotateY(${tiltDeg.toFixed(2)}deg)` : ` rotateX(${tiltDeg.toFixed(2)}deg)`;
    if (opts.rotate) transform += ` rotate(${rot.toFixed(2)}deg)`;
    if (opts.scale !== 1) transform += ` scale(${sc.toFixed(4)})`;

    node.style.visibility = 'visible';
    node.style.transform = transform;
    node.style.willChange = opts.blur > 0 ? 'transform, opacity, filter' : 'transform, opacity';

    if (opts.animateOpacity) {
      const op = clamp(opts.initialOpacity + (1 - opts.initialOpacity) * eased, 0, 1);
      node.style.opacity = op.toFixed(3);
    } else {
      node.style.opacity = '';
    }

    if (opts.blur > 0) {
      const blurPx = Math.max(0, opts.blur * k);
      node.style.filter = blurPx > 0.05 ? `blur(${blurPx.toFixed(2)}px)` : '';
    }

    if (opts.wipe !== 'none') {
      const mask = buildWipeMask(opts.wipe, eased);
      node.style.maskImage = mask;
      node.style.webkitMaskImage = mask;
    }

    return ty;
  }

  function paintDisappearFrame(node, eased, opts) {
    const isHoriz = opts.direction === 'horizontal';
    const sign = opts.reverse ? -1 : 1;
    const tx = isHoriz ? -opts.distance * sign * eased : 0;
    const ty = isHoriz ? 0 : -opts.distance * sign * eased;
    const sc = 1 + (0.8 - 1) * eased;

    node.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
    node.style.willChange = opts.blur > 0 ? 'transform, opacity, filter' : 'transform, opacity';

    const targetOp = opts.animateOpacity ? opts.initialOpacity : 0;
    node.style.opacity = clamp(1 + (targetOp - 1) * eased, 0, 1).toFixed(3);

    if (opts.blur > 0) {
      const blurPx = Math.max(0, opts.blur * eased);
      node.style.filter = blurPx > 0.05 ? `blur(${blurPx.toFixed(2)}px)` : '';
    }
  }

  /* ========================================================================
     6. Per-Root Controller
     ======================================================================== */
  const activeInstances = new WeakMap();

  function mountSingle(rootEl, rawOptions) {
    if (activeInstances.has(rootEl)) {
      activeInstances.get(rootEl).destroy();
    }

    const opts = sanitizeOptions(rawOptions);
    const easeEnter = parseEase(opts.ease);
    const easeExit = parseEase(opts.disappearEase);
    const scrollEl = resolveScrollContainer(opts.container);
    const scrollerTarget = scrollEl || window;

    let targets = [];
    let offsets = [];
    let destroyed = false;
    let rafId = 0;
    let delayTimer = 0;
    let disappearTimer = 0;
    let hasPlayed = false;
    let stateMode = 'idle'; // 'idle' | 'entering' | 'entered' | 'reversing' | 'exiting'
    let timelineTime = 0;
    let lastFrameTime = 0;
    let scrubTarget = 0;
    let scrubCurrent = 0;
    let appliedRootTy = 0;
    let intersectionObserver = null;
    let bottomScrollBound = false;

    function collectTargets() {
      if (opts.childSelector) {
        const matched = Array.from(rootEl.querySelectorAll(opts.childSelector)).filter(
          (node) => !node.hidden
        );
        if (matched.length) return matched;
      }
      if (opts.stagger > 0 && rootEl.children && rootEl.children.length > 0) {
        const visibleChildren = Array.from(rootEl.children).filter((node) => !node.hidden);
        if (visibleChildren.length) return visibleChildren;
      }
      return [rootEl];
    }

    function refreshTargets() {
      const next = collectTargets();
      const nextSet = new Set(next);
      for (let i = 0; i < targets.length; i += 1) {
        if (!nextSet.has(targets[i])) clearProps(targets[i]);
      }
      targets = next;
      offsets = computeStaggerOffsets(targets.length, opts.stagger, opts.staggerFrom);
    }

    function totalEnterDuration() {
      let maxOffset = 0;
      for (let i = 0; i < offsets.length; i += 1) {
        if (offsets[i] > maxOffset) maxOffset = offsets[i];
      }
      return maxOffset + opts.duration;
    }

    function totalExitDuration() {
      let maxOffset = 0;
      for (let i = 0; i < offsets.length; i += 1) {
        if (offsets[i] > maxOffset) maxOffset = offsets[i];
      }
      return maxOffset + opts.disappearDuration;
    }

    function stopTimersAndRaf() {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (delayTimer) {
        window.clearTimeout(delayTimer);
        delayTimer = 0;
      }
      if (disappearTimer) {
        window.clearTimeout(disappearTimer);
        disappearTimer = 0;
      }
      lastFrameTime = 0;
    }

    function clearAllTargets() {
      targets.forEach(clearProps);
      appliedRootTy = 0;
    }

    function renderAtEnterTime(sec, clearWhenDone) {
      const total = totalEnterDuration();
      for (let i = 0; i < targets.length; i += 1) {
        const local = clamp((sec - offsets[i]) / opts.duration, 0, 1);
        if (local >= 1 && clearWhenDone) {
          clearProps(targets[i]);
          if (targets[i] === rootEl) appliedRootTy = 0;
        } else {
          const ty = paintEnterFrame(targets[i], easeEnter(local), opts);
          if (targets[i] === rootEl) appliedRootTy = ty;
        }
      }
      return sec >= total;
    }

    function renderAtExitTime(sec) {
      const total = totalExitDuration();
      for (let i = 0; i < targets.length; i += 1) {
        const local = clamp((sec - offsets[i]) / opts.disappearDuration, 0, 1);
        paintDisappearFrame(targets[i], easeExit(local), opts);
      }
      return sec >= total;
    }

    function scheduleDisappear() {
      if (!(opts.disappearAfter > 0) || !opts.once || opts.scrub || destroyed) return;
      disappearTimer = window.setTimeout(() => {
        disappearTimer = 0;
        if (destroyed) return;
        stateMode = 'exiting';
        timelineTime = 0;
        lastFrameTime = 0;
        rafId = window.requestAnimationFrame(stepTimeline);
      }, opts.disappearAfter * 1000);
    }

    function stepTimeline(now) {
      rafId = 0;
      if (destroyed) return;

      const dt = lastFrameTime ? clamp((now - lastFrameTime) / 1000, 0, 0.05) : 1 / 60;
      lastFrameTime = now;

      if (stateMode === 'entering') {
        timelineTime += dt;
        const done = renderAtEnterTime(timelineTime, true);
        if (done) {
          clearAllTargets();
          stateMode = 'entered';
          lastFrameTime = 0;
          opts.onComplete?.();
          scheduleDisappear();
          return;
        }
        rafId = window.requestAnimationFrame(stepTimeline);
      } else if (stateMode === 'reversing') {
        timelineTime = Math.max(0, timelineTime - dt);
        renderAtEnterTime(timelineTime, false);
        if (timelineTime <= 0) {
          stateMode = 'idle';
          lastFrameTime = 0;
          return;
        }
        rafId = window.requestAnimationFrame(stepTimeline);
      } else if (stateMode === 'exiting') {
        timelineTime += dt;
        const done = renderAtExitTime(timelineTime);
        if (done) {
          lastFrameTime = 0;
          opts.onDisappearanceComplete?.();
          return;
        }
        rafId = window.requestAnimationFrame(stepTimeline);
      }
    }

    function primeHiddenState() {
      refreshTargets();
      appliedRootTy = 0;
      for (let i = 0; i < targets.length; i += 1) {
        const ty = paintEnterFrame(targets[i], 0, opts);
        if (targets[i] === rootEl) appliedRootTy = ty;
      }
    }

    function unbindBottomGuard() {
      if (!bottomScrollBound) return;
      bottomScrollBound = false;
      scrollerTarget.removeEventListener('scroll', onBottomCheck);
    }

    function startEnter(ignoreDelay) {
      if (destroyed) return;
      stopTimersAndRaf();
      if (opts.once) unbindBottomGuard();

      if (prefersReducedMotion()) {
        refreshTargets();
        clearAllTargets();
        stateMode = 'entered';
        hasPlayed = true;
        opts.onStart?.();
        opts.onComplete?.();
        return;
      }

      if (stateMode === 'idle') {
        refreshTargets();
      }

      const begin = () => {
        if (destroyed) return;
        hasPlayed = true;
        stateMode = 'entering';
        lastFrameTime = 0;
        opts.onStart?.();
        rafId = window.requestAnimationFrame(stepTimeline);
      };

      if (!ignoreDelay && opts.delay > 0 && timelineTime === 0) {
        delayTimer = window.setTimeout(() => {
          delayTimer = 0;
          begin();
        }, opts.delay * 1000);
      } else {
        begin();
      }
    }

    function startReverse() {
      if (destroyed || opts.once || prefersReducedMotion()) return;
      stopTimersAndRaf();
      if (stateMode === 'entered') {
        timelineTime = totalEnterDuration();
      }
      stateMode = 'reversing';
      lastFrameTime = 0;
      rafId = window.requestAnimationFrame(stepTimeline);
    }

    /* --- Scrub Mode --- */
    function readScrubProgress() {
      const containerHeight = scrollEl
        ? scrollEl.clientHeight
        : window.innerHeight || document.documentElement.clientHeight || 900;
      const containerTop = scrollEl ? scrollEl.getBoundingClientRect().top : 0;
      // Subtract rootEl's own applied vertical translation to prevent self-feedback drift.
      const rectTop = rootEl.getBoundingClientRect().top - appliedRootTy - containerTop;
      const startY = containerHeight * (1 - opts.threshold);
      const endY = containerHeight * (Math.max((1 - opts.threshold) * 100 - 45, 5) / 100);
      if (startY === endY) return rectTop <= startY ? 1 : 0;
      return clamp((startY - rectTop) / (startY - endY), 0, 1);
    }

    function stepScrub(now) {
      rafId = 0;
      if (destroyed) return;
      const dt = lastFrameTime ? clamp((now - lastFrameTime) / 1000, 0, 0.05) : 1 / 60;
      lastFrameTime = now;

      if (typeof opts.scrub === 'number' && opts.scrub > 0) {
        const blend = 1 - Math.exp(-dt / Math.max(0.01, opts.scrub));
        scrubCurrent += (scrubTarget - scrubCurrent) * blend;
        if (Math.abs(scrubTarget - scrubCurrent) < 0.001) {
          scrubCurrent = scrubTarget;
        }
      } else {
        scrubCurrent = scrubTarget;
      }

      const sec = scrubCurrent * totalEnterDuration();
      renderAtEnterTime(sec, false);

      if (Math.abs(scrubTarget - scrubCurrent) >= 0.001) {
        rafId = window.requestAnimationFrame(stepScrub);
      } else {
        lastFrameTime = 0;
      }
    }

    function onScrubScroll() {
      if (destroyed || prefersReducedMotion()) return;
      scrubTarget = readScrubProgress();
      if (!rafId) {
        lastFrameTime = 0;
        rafId = window.requestAnimationFrame(stepScrub);
      }
    }

    function onReducedMotionChange() {
      if (prefersReducedMotion()) {
        stopTimersAndRaf();
        unbindBottomGuard();
        clearAllTargets();
        stateMode = 'entered';
      }
    }

    function onBottomCheck() {
      if (destroyed || stateMode !== 'idle') return;
      const scrollTop = scrollEl ? scrollEl.scrollTop : window.scrollY || document.documentElement.scrollTop || 0;
      const clientH = scrollEl ? scrollEl.clientHeight : window.innerHeight || document.documentElement.clientHeight || 0;
      const scrollH = scrollEl ? scrollEl.scrollHeight : document.documentElement.scrollHeight || 0;
      if (scrollH > 0 && scrollTop + clientH >= scrollH - 28) {
        intersectionObserver?.unobserve(rootEl);
        unbindBottomGuard();
        startEnter(false);
      }
    }

    /* --- Boot --- */
    if (prefersReducedMotion()) {
      refreshTargets();
      clearAllTargets();
      stateMode = 'entered';
      hasPlayed = true;
      opts.onComplete?.();
    } else if (opts.trigger === 'mount') {
      primeHiddenState();
      startEnter(false);
    } else if (opts.scrub) {
      primeHiddenState();
      scrubTarget = scrubCurrent = readScrubProgress();
      renderAtEnterTime(scrubCurrent * totalEnterDuration(), false);
      scrollerTarget.addEventListener('scroll', onScrubScroll, { passive: true });
      window.addEventListener('resize', onScrubScroll, { passive: true });
    } else {
      // Measure true untransformed layout position BEFORE priming translate3d offset.
      const viewH = scrollEl
        ? scrollEl.clientHeight
        : window.innerHeight || document.documentElement.clientHeight || 900;
      const rootTop = scrollEl
        ? rootEl.getBoundingClientRect().top - scrollEl.getBoundingClientRect().top
        : rootEl.getBoundingClientRect().top;

      primeHiddenState();

      if (rootTop <= viewH * (1 - opts.threshold)) {
        startEnter(false);
      } else if (typeof window.IntersectionObserver === 'function') {
        const marginBottomPct = Math.round(opts.threshold * 100);
        intersectionObserver = new window.IntersectionObserver(
          (entries) => {
            for (let i = 0; i < entries.length; i += 1) {
              const entry = entries[i];
              if (entry.isIntersecting) {
                if (opts.once) {
                  intersectionObserver?.unobserve(rootEl);
                  unbindBottomGuard();
                }
                if (stateMode === 'idle' || stateMode === 'reversing') {
                  startEnter(false);
                }
              } else if (!opts.once && hasPlayed && entry.boundingClientRect.top > (entry.rootBounds?.bottom ?? viewH)) {
                startReverse();
              }
            }
          },
          {
            root: scrollEl || null,
            rootMargin: `0px 0px -${marginBottomPct}% 0px`,
            threshold: 0.01,
          }
        );
        intersectionObserver.observe(rootEl);
        // Bottom-of-page safety net so low-page sections shifted by distance never stay hidden.
        scrollerTarget.addEventListener('scroll', onBottomCheck, { passive: true });
        bottomScrollBound = true;
      } else {
        startEnter(false);
      }
    }

    reducedMotionMQ?.addEventListener?.('change', onReducedMotionChange);

    const controller = {
      element: rootEl,
      options: opts,

      trigger() {
        if (destroyed) return;
        intersectionObserver?.disconnect();
        startEnter(true);
      },

      replay() {
        if (destroyed) return;
        stopTimersAndRaf();
        timelineTime = 0;
        stateMode = 'idle';
        if (prefersReducedMotion()) {
          refreshTargets();
          clearAllTargets();
          stateMode = 'entered';
          return;
        }
        primeHiddenState();
        startEnter(false);
      },

      reset() {
        if (destroyed) return;
        stopTimersAndRaf();
        timelineTime = 0;
        hasPlayed = false;
        stateMode = 'idle';
        if (prefersReducedMotion()) {
          clearAllTargets();
        } else {
          primeHiddenState();
        }
      },

      destroy() {
        if (destroyed) return;
        destroyed = true;
        stopTimersAndRaf();
        unbindBottomGuard();
        intersectionObserver?.disconnect();
        intersectionObserver = null;
        if (opts.scrub) {
          scrollerTarget.removeEventListener('scroll', onScrubScroll);
          window.removeEventListener('resize', onScrubScroll);
        }
        reducedMotionMQ?.removeEventListener?.('change', onReducedMotionChange);
        clearAllTargets();
        activeInstances.delete(rootEl);
      },
    };

    activeInstances.set(rootEl, controller);
    return controller;
  }

  /* ========================================================================
     7. Public API: observe & initAll
     ======================================================================== */
  function observe(targetOrSelector, options = {}) {
    const elements = resolveElements(targetOrSelector);
    if (!elements.length) {
      return {
        instances: [],
        replay() {},
        trigger() {},
        reset() {},
        destroy() {},
      };
    }

    const instances = elements.map((el) => mountSingle(el, options));
    if (instances.length === 1) {
      return instances[0];
    }

    return {
      instances,
      replay() {
        instances.forEach((inst) => inst.replay());
      },
      trigger() {
        instances.forEach((inst) => inst.trigger());
      },
      reset() {
        instances.forEach((inst) => inst.reset());
      },
      destroy() {
        instances.forEach((inst) => inst.destroy());
      },
    };
  }

  function parseBoolAttr(val) {
    if (val === '' || val === 'true' || val === '1') return true;
    if (val === 'false' || val === '0') return false;
    return undefined;
  }

  function readDataOptions(el) {
    let opts = {};
    const raw = (el.getAttribute('data-anim-content') || '').trim();
    if (raw.startsWith('{')) {
      try {
        opts = JSON.parse(raw);
      } catch (_err) {
        opts = {};
      }
    } else if (raw && PRESETS[raw]) {
      opts.preset = raw;
    }

    const numAttrs = [
      ['data-anim-distance', 'distance'],
      ['data-anim-duration', 'duration'],
      ['data-anim-initial-opacity', 'initialOpacity'],
      ['data-anim-scale', 'scale'],
      ['data-anim-blur', 'blur'],
      ['data-anim-rotate', 'rotate'],
      ['data-anim-tilt', 'tilt'],
      ['data-anim-stagger', 'stagger'],
      ['data-anim-threshold', 'threshold'],
      ['data-anim-delay', 'delay'],
      ['data-anim-disappear-after', 'disappearAfter'],
      ['data-anim-disappear-duration', 'disappearDuration'],
    ];

    for (let i = 0; i < numAttrs.length; i += 1) {
      const [attr, key] = numAttrs[i];
      if (el.hasAttribute(attr)) {
        const n = Number(el.getAttribute(attr));
        if (Number.isFinite(n)) opts[key] = n;
      }
    }

    const strAttrs = [
      ['data-anim-preset', 'preset'],
      ['data-anim-direction', 'direction'],
      ['data-anim-ease', 'ease'],
      ['data-anim-wipe', 'wipe'],
      ['data-anim-stagger-from', 'staggerFrom'],
      ['data-anim-trigger', 'trigger'],
      ['data-anim-child-selector', 'childSelector'],
      ['data-anim-disappear-ease', 'disappearEase'],
      ['data-anim-container', 'container'],
    ];

    for (let i = 0; i < strAttrs.length; i += 1) {
      const [attr, key] = strAttrs[i];
      if (el.hasAttribute(attr)) {
        opts[key] = el.getAttribute(attr);
      }
    }

    const boolAttrs = [
      ['data-anim-reverse', 'reverse'],
      ['data-anim-animate-opacity', 'animateOpacity'],
      ['data-anim-once', 'once'],
    ];

    for (let i = 0; i < boolAttrs.length; i += 1) {
      const [attr, key] = boolAttrs[i];
      if (el.hasAttribute(attr)) {
        const parsed = parseBoolAttr(el.getAttribute(attr));
        if (parsed !== undefined) opts[key] = parsed;
      }
    }

    if (el.hasAttribute('data-anim-scrub')) {
      const sv = el.getAttribute('data-anim-scrub');
      const b = parseBoolAttr(sv);
      if (b !== undefined) opts.scrub = b;
      else if (Number.isFinite(Number(sv))) opts.scrub = Number(sv);
    }

    return opts;
  }

  function initAll(root) {
    const scope = root && typeof root.querySelectorAll === 'function' ? root : document;
    const nodes = hasDOM ? Array.from(scope.querySelectorAll('[data-anim-content]')) : [];
    const instances = nodes.map((el) => mountSingle(el, readDataOptions(el)));

    return {
      instances,
      replayAll() {
        instances.forEach((inst) => inst.replay());
      },
      destroyAll() {
        instances.forEach((inst) => inst.destroy());
      },
    };
  }

  const RenoiseAnimatedContent = {
    version: '1.0.0',
    DEFAULT_OPTIONS,
    PRESETS,
    parseEase,
    computeStaggerOffsets,
    buildWipeMask,
    observe,
    initAll,
  };

  if (globalScope) {
    globalScope.RenoiseAnimatedContent = RenoiseAnimatedContent;
  }
})(typeof window !== 'undefined' ? window : globalThis);
