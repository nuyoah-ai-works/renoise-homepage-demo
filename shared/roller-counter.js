/* ==========================================================================
   Renoise v2 — Roller Counter & Odometer Countdown Engine (滚轮计数器)
   Zero-dependency vanilla ES6 port of local React Bits `components/counter`.

   Source parity audited from:
   - /Users/duomi/Library/Application Support/Nuyoah Desk/ui-lab-previews/
     react-bits/assets/v1/entry-components-counter-3HCS3FIC.js

   Exposed globally on `window.RenoiseRollerCounter`:
   - COUNTER_DEFAULTS
   - COUNTDOWN_DEFAULTS
   - createCounter(container, options) -> {
       element, setValue(val), getValue(), setOptions(patch), replayIntro(), destroy()
     }
   - createCountdown(container, options) -> {
       element, setSeconds(sec), tick(), getSeconds(), setOptions(patch), counters, destroy()
     }
   ========================================================================== */

(function attachRenoiseRollerCounter(globalScope) {
  'use strict';

  const hasDOM = typeof window !== 'undefined' && typeof document !== 'undefined';
  const reducedMotionMQ =
    hasDOM && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

  function prefersReducedMotion() {
    return Boolean(reducedMotionMQ && reducedMotionMQ.matches);
  }

  const TWO_PI = Math.PI * 2;
  const NUMERIC_PART_TYPES = new Set(['integer', 'group', 'decimal', 'fraction']);
  const VALID_DIRECTIONS = new Set(['auto', 'up', 'down', 'shortest']);
  const FADE_MASK =
    'linear-gradient(to bottom, rgba(0, 0, 0, 0) 0, rgba(0, 0, 0, 0.0355) calc(var(--rc-fade, 0em) * 0.1667), rgba(0, 0, 0, 0.2099) calc(var(--rc-fade, 0em) * 0.3333), rgba(0, 0, 0, 0.5) calc(var(--rc-fade, 0em) * 0.5), rgba(0, 0, 0, 0.7901) calc(var(--rc-fade, 0em) * 0.6667), rgba(0, 0, 0, 0.9645) calc(var(--rc-fade, 0em) * 0.8333), #000 var(--rc-fade, 0em), #000 calc(100% - var(--rc-fade, 0em)), rgba(0, 0, 0, 0.9645) calc(100% - var(--rc-fade, 0em) * 0.8333), rgba(0, 0, 0, 0.7901) calc(100% - var(--rc-fade, 0em) * 0.6667), rgba(0, 0, 0, 0.5) calc(100% - var(--rc-fade, 0em) * 0.5), rgba(0, 0, 0, 0.2099) calc(100% - var(--rc-fade, 0em) * 0.3333), rgba(0, 0, 0, 0.0355) calc(100% - var(--rc-fade, 0em) * 0.1667), rgba(0, 0, 0, 0) 100%)';

  let uidCounter = 1;

  const COUNTER_DEFAULTS = Object.freeze({
    value: 0,
    locale: 'en-US',
    format: null,
    decimals: undefined,
    minDigits: 1,
    prefix: '',
    suffix: '',
    direction: 'auto',
    duration: 0.7,
    bounce: 0.2,
    stagger: 0.04,
    motionBlur: true,
    intro: true,
    fade: 0.3,
    fontSize: 'inherit',
    fontWeight: 'inherit',
    textColor: 'inherit',
    gap: 0,
    padding: 0,
    tabular: true,
    digitStyle: null,
    className: '',
  });

  const COUNTDOWN_DEFAULTS = Object.freeze({
    seconds: 0,
    fontSize: 'inherit',
    fontWeight: 600,
    textColor: 'inherit',
    showUnits: true,
    unitLabels: ['d', 'h', 'm', 's'],
    showDays: true,
    separator: undefined,
    compact: true,
    direction: 'down',
    duration: 0.48,
    bounce: 0.16,
    stagger: 0.03,
    fade: 0.24,
    motionBlur: true,
    intro: false,
    autoTick: false,
    gap: 0,
    padding: 0,
    digitStyle: null,
    className: '',
  });

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function mod(x, n) {
    return ((x % n) + n) % n;
  }

  function wrapSigned(offset) {
    return mod(offset + 5, 10) - 5;
  }

  function stepDelta(fromDigit, toDigit, direction) {
    const raw = mod(toDigit - fromDigit, 10);
    if (direction === 'up') return raw;
    if (direction === 'down') return raw === 0 ? 0 : raw - 10;
    return raw > 5 ? raw - 10 : raw;
  }

  function resolveElement(input) {
    if (!hasDOM || !input) return null;
    if (typeof input === 'string') return document.querySelector(input);
    return input instanceof Element ? input : null;
  }

  function createFormatter(locale, formatOpts, decimals, minDigits) {
    const merged = formatOpts && typeof formatOpts === 'object' ? { ...formatOpts } : {};
    if (decimals !== undefined && decimals !== null && Number.isFinite(Number(decimals))) {
      const d = clamp(Math.round(Number(decimals)), 0, 20);
      merged.minimumFractionDigits = d;
      merged.maximumFractionDigits = d;
    }
    if (minDigits > 1) {
      merged.minimumIntegerDigits = clamp(Math.round(minDigits), 1, 21);
    }
    try {
      return new Intl.NumberFormat(locale || 'en-US', merged);
    } catch (_err) {
      return new Intl.NumberFormat('en-US');
    }
  }

  function getLocaleDigits(formatter) {
    try {
      const { locale, numberingSystem } = formatter.resolvedOptions();
      const plain = new Intl.NumberFormat(locale, { numberingSystem, useGrouping: false });
      return Array.from({ length: 10 }, (_, d) => plain.format(d));
    } catch (_err) {
      return ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    }
  }

  function tokenizeValue(formatter, digits, value) {
    const parts = formatter.formatToParts(value);
    let firstNumIdx = -1;
    let lastNumIdx = -1;
    let intLen = 0;

    for (let i = 0; i < parts.length; i += 1) {
      const part = parts[i];
      if (NUMERIC_PART_TYPES.has(part.type)) {
        if (firstNumIdx < 0) firstNumIdx = i;
        lastNumIdx = i;
        if (part.type === 'integer') intLen += [...part.value].length;
      }
    }

    let fracIdx = 0;
    const symCounts = Object.create(null);
    const tokens = [];

    for (let i = 0; i < parts.length; i += 1) {
      const part = parts[i];
      if (part.type === 'integer' || part.type === 'fraction') {
        const chars = [...part.value];
        for (let c = 0; c < chars.length; c += 1) {
          const digit = Math.max(0, digits.indexOf(chars[c]));
          if (part.type === 'integer') {
            intLen -= 1;
            tokens.push({ key: `i${intLen}`, kind: 'digit', digit, text: '', rank: -2 * intLen });
          } else {
            tokens.push({ key: `f${fracIdx}`, kind: 'digit', digit, text: '', rank: 1 + fracIdx });
            fracIdx += 1;
          }
        }
      } else if (part.type === 'group') {
        tokens.push({ key: `g${intLen}`, kind: 'symbol', digit: 0, text: part.value, rank: 1 - 2 * intLen });
      } else if (part.type === 'decimal') {
        tokens.push({ key: 'd', kind: 'symbol', digit: 0, text: part.value, rank: 0.5 });
      } else {
        const isPrefix = firstNumIdx < 0 || i < firstNumIdx;
        const baseKey = `${isPrefix ? 'p' : 's'}-${part.type}`;
        symCounts[baseKey] = (symCounts[baseKey] || 0) + 1;
        tokens.push({
          key: `${baseKey}-${symCounts[baseKey]}`,
          kind: 'symbol',
          digit: 0,
          text: part.value,
          rank: isPrefix ? -1e4 - (firstNumIdx - i) : 1e4 + (i - lastNumIdx),
        });
      }
    }

    return tokens;
  }

  function applyInlineStyle(node, styleObj) {
    if (!node || !styleObj || typeof styleObj !== 'object') return;
    for (const [k, v] of Object.entries(styleObj)) {
      if (v === undefined || v === null) continue;
      if (k.startsWith('--')) node.style.setProperty(k, String(v));
      else node.style[k] = String(v);
    }
  }

  function sanitizeCounterOptions(raw, fallback) {
    const base = fallback || COUNTER_DEFAULTS;
    const m = { ...base, ...(raw || {}) };
    const rawVal = typeof m.value === 'number' ? (Object.is(m.value, -0) ? 0 : m.value) : Number(m.value);
    return {
      value: Number.isFinite(rawVal) ? rawVal : 0,
      locale: typeof m.locale === 'string' && m.locale ? m.locale : 'en-US',
      format: m.format && typeof m.format === 'object' ? { ...m.format } : null,
      decimals: m.decimals !== undefined && m.decimals !== null ? clamp(Math.round(Number(m.decimals)), 0, 20) : undefined,
      minDigits: clamp(Math.round(Number.isFinite(Number(m.minDigits)) ? Number(m.minDigits) : 1), 1, 21),
      prefix: m.prefix != null && m.prefix !== false ? String(m.prefix) : '',
      suffix: m.suffix != null && m.suffix !== false ? String(m.suffix) : '',
      direction: VALID_DIRECTIONS.has(m.direction) ? m.direction : 'auto',
      duration: Math.max(0.05, Number.isFinite(Number(m.duration)) ? Number(m.duration) : 0.7),
      bounce: clamp(Number.isFinite(Number(m.bounce)) ? Number(m.bounce) : 0.2, 0, 0.9),
      stagger: Math.max(0, Number.isFinite(Number(m.stagger)) ? Number(m.stagger) : 0.04),
      motionBlur: m.motionBlur !== false,
      intro: m.intro !== false,
      fade:
        m.fade === true
          ? 0.26
          : m.fade === false
            ? 0
            : Math.max(0, Number.isFinite(Number(m.fade)) ? Number(m.fade) : 0.3),
      fontSize: m.fontSize !== undefined && m.fontSize !== null ? m.fontSize : 'inherit',
      fontWeight: m.fontWeight !== undefined && m.fontWeight !== null ? m.fontWeight : 'inherit',
      textColor: m.textColor ? String(m.textColor) : 'inherit',
      gap: Math.max(0, Number.isFinite(Number(m.gap)) ? Number(m.gap) : 0),
      padding: Math.max(0, Number.isFinite(Number(m.padding)) ? Number(m.padding) : 0),
      tabular: m.tabular !== false,
      digitStyle: m.digitStyle && typeof m.digitStyle === 'object' ? { ...m.digitStyle } : null,
      className: typeof m.className === 'string' ? m.className : '',
    };
  }

  /* ========================================================================
     1. Core Factory: createCounter(container, options)
     ======================================================================== */
  function createCounter(containerInput, initialOptions = {}) {
    const host = resolveElement(containerInput);
    if (!host) {
      return {
        element: null,
        setValue() {},
        getValue: () => 0,
        setOptions() {},
        replayIntro() {},
        destroy() {},
      };
    }

    const instanceId = `rc${uidCounter++}`;
    let opts = sanitizeCounterOptions(initialOptions, COUNTER_DEFAULTS);
    let alive = true;
    let formatter = createFormatter(opts.locale, opts.format, opts.decimals, opts.minDigits);
    let localeDigits = getLocaleDigits(formatter);

    const root = document.createElement('span');
    const srEl = document.createElement('span');
    srEl.className = 'rc-counter__sr';

    const rowEl = document.createElement('span');
    rowEl.className = 'rc-counter__row';
    rowEl.setAttribute('aria-hidden', 'true');

    const prefixEl = document.createElement('span');
    prefixEl.className = 'rc-counter__affix';
    const suffixEl = document.createElement('span');
    suffixEl.className = 'rc-counter__affix';

    const measureEl = document.createElement('span');
    measureEl.className = 'rc-counter__measure';
    measureEl.setAttribute('aria-hidden', 'true');

    root.append(srEl, rowEl, measureEl);
    host.innerHTML = '';
    host.appendChild(root);

    const state = {
      items: new Map(),
      raf: 0,
      last: 0,
      value: opts.value,
      widths: [],
      em: 16,
    };

    function rebuildMeasure() {
      measureEl.innerHTML = '';
      for (let i = 0; i < localeDigits.length; i += 1) {
        const span = document.createElement('span');
        span.textContent = localeDigits[i];
        measureEl.appendChild(span);
      }
      measureDigits();
    }

    function measureDigits() {
      if (!alive) return;
      state.widths = Array.from(measureEl.children, (ch) => ch.getBoundingClientRect().width || 0);
      const fs = typeof window.getComputedStyle === 'function' ? parseFloat(window.getComputedStyle(root).fontSize) : 16;
      state.em = Number.isFinite(fs) && fs > 0 ? fs : 16;
    }

    function syncRootStyles() {
      root.className = `rc-counter${opts.className ? ` ${opts.className}` : ''}`;
      root.style.fontSize = typeof opts.fontSize === 'number' ? `${opts.fontSize}px` : String(opts.fontSize);
      root.style.fontWeight = String(opts.fontWeight);
      root.style.color = opts.textColor;
      root.style.fontVariantNumeric = opts.tabular ? 'tabular-nums' : '';
      root.style.setProperty('--rc-fade', `${opts.fade}em`);
      root.style.setProperty('--rc-gap', `${opts.gap}px`);
      root.style.setProperty('--rc-padding', `${opts.padding}px`);

      prefixEl.textContent = opts.prefix;
      prefixEl.style.display = opts.prefix ? '' : 'none';
      suffixEl.textContent = opts.suffix;
      suffixEl.style.display = opts.suffix ? '' : 'none';
    }

    function createSlotDom(slot) {
      if (slot.kind === 'digit') {
        const el = document.createElement('span');
        el.className = 'rc-counter__digit';
        el.setAttribute('data-slot', slot.key);
        if (opts.digitStyle) applyInlineStyle(el, opts.digitStyle);

        const sizer = document.createElement('span');
        sizer.className = 'rc-counter__sizer';
        sizer.textContent = localeDigits[mod(Math.round(slot.target), 10)] || '0';

        const win = document.createElement('span');
        win.className = 'rc-counter__window';
        if (opts.fade > 0) {
          win.style.maskImage = FADE_MASK;
          win.style.webkitMaskImage = FADE_MASK;
        }

        const strip = document.createElement('span');
        strip.className = 'rc-counter__strip';
        strip.setAttribute('data-strip', '');

        const numerals = [];
        for (let d = 0; d < 10; d += 1) {
          const num = document.createElement('span');
          num.className = 'rc-counter__numeral';
          num.setAttribute('data-numeral', String(d));
          num.textContent = localeDigits[d];
          num.style.transform = `translateY(${(wrapSigned(d - slot.pos) * 100).toFixed(3)}%)`;
          strip.appendChild(num);
          numerals.push(num);
        }
        win.appendChild(strip);
        el.append(sizer, win);

        let blurNode = null;
        let filterId = '';
        if (opts.motionBlur && typeof document.createElementNS === 'function') {
          filterId = `${instanceId}-${slot.key}`;
          const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          svg.setAttribute('class', 'rc-counter__blur');
          svg.setAttribute('aria-hidden', 'true');
          const filter = document.createElementNS('http://www.w3.org/2000/svg', 'filter');
          filter.setAttribute('id', filterId);
          filter.setAttribute('x', '-10%');
          filter.setAttribute('y', '-50%');
          filter.setAttribute('width', '120%');
          filter.setAttribute('height', '200%');
          filter.setAttribute('color-interpolation-filters', 'sRGB');
          blurNode = document.createElementNS('http://www.w3.org/2000/svg', 'feGaussianBlur');
          blurNode.setAttribute('stdDeviation', '0 0');
          filter.appendChild(blurNode);
          svg.appendChild(filter);
          el.appendChild(svg);
        }

        slot.el = el;
        slot.sizer = sizer;
        slot.win = win;
        slot.strip = strip;
        slot.numerals = numerals;
        slot.blur = blurNode;
        slot.filter = filterId;
        slot.blurred = false;
      } else {
        const el = document.createElement('span');
        el.className = 'rc-counter__symbol';
        el.setAttribute('data-slot', slot.key);
        const textSpan = document.createElement('span');
        textSpan.className = 'rc-counter__symbol-text';
        textSpan.textContent = slot.text;
        el.appendChild(textSpan);
        slot.el = el;
        slot.textSpan = textSpan;
        slot.natural = 0;
      }
      return slot.el;
    }

    function paintSlot(slot) {
      const el = slot.el;
      if (!el) return;
      const shown = clamp(slot.shown, 0, 1);
      const atRest = slot.pos === slot.target && slot.vel === 0;

      if (slot.kind === 'digit') {
        for (let d = 0; d < slot.numerals.length; d += 1) {
          slot.numerals[d].style.transform = `translateY(${(wrapSigned(d - slot.pos) * 100).toFixed(3)}%)`;
        }
        if (shown >= 1 && (opts.tabular || atRest)) {
          el.style.width = '';
        } else {
          const wrapped = mod(slot.pos, 10);
          const idx = Math.floor(wrapped);
          const w0 = state.widths[idx % 10] || 0;
          const w1 = state.widths[(idx + 1) % 10] || w0;
          if (w0 > 0 || w1 > 0) {
            el.style.width = `${((w0 + (w1 - w0) * (wrapped - idx)) * shown).toFixed(2)}px`;
          }
        }

        if (slot.blur && slot.strip) {
          const blurPx =
            opts.motionBlur && !prefersReducedMotion()
              ? clamp((Math.abs(slot.vel) - 3) * 0.006, 0, 0.09) * state.em
              : 0;
          if (blurPx > 0.25) {
            slot.blur.setAttribute('stdDeviation', `0 ${blurPx.toFixed(2)}`);
            if (!slot.blurred) {
              slot.strip.style.filter = `url(#${slot.filter})`;
              slot.blurred = true;
            }
          } else if (slot.blurred) {
            slot.strip.style.filter = '';
            slot.blurred = false;
          }
        }
      } else {
        if (shown >= 1) {
          el.style.width = '';
        } else if (slot.natural > 0) {
          el.style.width = `${(slot.natural * shown).toFixed(2)}px`;
        }
      }

      el.style.setProperty('--rc-shown', shown >= 1 ? '' : shown.toFixed(3));
    }

    function syncRowOrder() {
      const ordered = [...state.items.values()].sort((a, b) => a.rank - b.rank);
      if (prefixEl.parentNode !== rowEl) rowEl.appendChild(prefixEl);
      for (let i = 0; i < ordered.length; i += 1) {
        const slot = ordered[i];
        if (!slot.el) createSlotDom(slot);
        rowEl.appendChild(slot.el);
      }
      rowEl.appendChild(suffixEl);

      // Measure natural width for entering/exiting symbols
      for (let i = 0; i < ordered.length; i += 1) {
        const slot = ordered[i];
        if (slot.kind === 'symbol' && (slot.shown < 1 || slot.shownTarget < 1) && slot.textSpan) {
          slot.natural = slot.textSpan.getBoundingClientRect().width || slot.natural;
        }
        paintSlot(slot);
      }
    }

    function tick(now) {
      state.raf = 0;
      if (!alive) return;

      const dt = clamp((now - state.last) / 1000, 0, 1 / 20);
      state.last = now;

      const reduced = prefersReducedMotion();
      const omega = TWO_PI / opts.duration;
      const zeta = 1 - opts.bounce;
      const shownOmega = TWO_PI / (opts.duration * 0.85);
      const removedKeys = [];
      let keepRunning = false;

      state.items.forEach((slot, key) => {
        if (reduced) {
          slot.wait = 0;
          slot.pos = slot.target;
          slot.vel = 0;
          slot.shown = slot.shownTarget;
          slot.shownVel = 0;
        } else {
          let rem = dt;
          if (slot.wait > 0) {
            const consumed = Math.min(slot.wait, rem);
            slot.wait -= consumed;
            rem -= consumed;
          }
          if (rem > 0) {
            const substeps = Math.max(1, Math.ceil(rem * 240));
            const h = rem / substeps;
            for (let s = 0; s < substeps; s += 1) {
              slot.vel += (-omega * omega * (slot.pos - slot.target) - 2 * zeta * omega * slot.vel) * h;
              slot.pos += slot.vel * h;
              slot.shownVel +=
                (-shownOmega * shownOmega * (slot.shown - slot.shownTarget) - 2 * shownOmega * slot.shownVel) * h;
              slot.shown += slot.shownVel * h;
            }
          }
        }

        const settled =
          slot.wait <= 0 &&
          Math.abs(slot.pos - slot.target) < 0.002 &&
          Math.abs(slot.vel) < 0.02 &&
          Math.abs(slot.shown - slot.shownTarget) < 0.002 &&
          Math.abs(slot.shownVel) < 0.02;

        if (settled) {
          slot.target = mod(Math.round(slot.target), 10);
          slot.pos = slot.target;
          slot.vel = 0;
          slot.shown = slot.shownTarget;
          slot.shownVel = 0;
          if (slot.exiting) removedKeys.push(key);
        } else {
          keepRunning = true;
        }

        paintSlot(slot);
      });

      if (removedKeys.length) {
        for (let i = 0; i < removedKeys.length; i += 1) {
          const slot = state.items.get(removedKeys[i]);
          if (slot && slot.el) slot.el.remove();
          state.items.delete(removedKeys[i]);
        }
      }

      if (keepRunning && alive) {
        state.raf = window.requestAnimationFrame(tick);
      }
    }

    function wake() {
      if (!alive || state.raf) return;
      state.last = window.performance.now();
      state.raf = window.requestAnimationFrame(tick);
    }

    function applyTokens(nextValue, initialMount) {
      const prevValue = state.value;
      state.value = nextValue;
      opts.value = nextValue;

      const tokens = tokenizeValue(formatter, localeDigits, nextValue);
      srEl.textContent = `${opts.prefix}${formatter.format(nextValue)}${opts.suffix}`;

      if (initialMount) {
        state.items.clear();
        rowEl.innerHTML = '';
        for (let i = 0; i < tokens.length; i += 1) {
          const tk = tokens[i];
          const initPos = tk.kind === 'digit' ? tk.digit : 0;
          state.items.set(tk.key, {
            key: tk.key,
            kind: tk.kind,
            rank: tk.rank,
            text: tk.text,
            pos: initPos,
            vel: 0,
            target: initPos,
            shown: 1,
            shownVel: 0,
            shownTarget: 1,
            wait: 0,
            exiting: false,
            natural: 0,
            el: null,
            sizer: null,
            win: null,
            strip: null,
            numerals: null,
            blur: null,
            filter: '',
            blurred: false,
            textSpan: null,
          });
        }
        syncRowOrder();
        return;
      }

      const dir =
        opts.direction !== 'auto'
          ? opts.direction
          : Math.abs(nextValue) > Math.abs(prevValue)
            ? 'up'
            : Math.abs(nextValue) < Math.abs(prevValue)
              ? 'down'
              : 'shortest';

      const nextKeys = new Set();
      const animated = [];

      for (let i = 0; i < tokens.length; i += 1) {
        const tk = tokens[i];
        nextKeys.add(tk.key);
        let slot = state.items.get(tk.key);
        if (!slot) {
          slot = {
            key: tk.key,
            kind: tk.kind,
            rank: tk.rank,
            text: tk.text,
            pos: 0,
            vel: 0,
            target: 0,
            shown: 0,
            shownVel: 0,
            shownTarget: 1,
            wait: 0,
            exiting: false,
            natural: 0,
            el: null,
            sizer: null,
            win: null,
            strip: null,
            numerals: null,
            blur: null,
            filter: '',
            blurred: false,
            textSpan: null,
          };
          state.items.set(tk.key, slot);
        }
        slot.exiting = false;
        slot.shownTarget = 1;
        slot.rank = tk.rank;
        if (tk.kind === 'symbol') {
          slot.text = tk.text;
          if (slot.textSpan) slot.textSpan.textContent = tk.text;
        } else {
          if (slot.sizer) slot.sizer.textContent = localeDigits[tk.digit] || '0';
          const delta = stepDelta(mod(Math.round(slot.target), 10), tk.digit, dir);
          if (delta !== 0 || slot.shown < 1) {
            slot.target += delta;
            animated.push(slot);
          }
        }
      }

      state.items.forEach((slot, key) => {
        if (!nextKeys.has(key) && !slot.exiting) {
          slot.exiting = true;
          slot.shownTarget = 0;
          if (slot.kind === 'digit') {
            slot.target += stepDelta(mod(Math.round(slot.target), 10), 0, dir);
            animated.push(slot);
          }
        }
      });

      animated.sort((a, b) => b.rank - a.rank);
      for (let i = 0; i < animated.length; i += 1) {
        animated[i].wait = i * opts.stagger;
      }

      state.items.forEach((slot, key) => {
        if (slot.kind === 'symbol' && key[0] === 'g') {
          const companion = state.items.get(`i${key.slice(1)}`);
          if (companion && (companion.shown < 1 || companion.shownTarget < 1)) {
            slot.wait = companion.wait;
          }
        }
      });

      syncRowOrder();
      wake();
    }

    function runIntroSpin() {
      if (!alive || prefersReducedMotion()) return;
      const rev = opts.direction === 'down' ? -10 : 10;
      const digits = [...state.items.values()]
        .filter((slot) => slot.kind === 'digit' && !slot.exiting)
        .sort((a, b) => a.rank - b.rank);
      for (let i = 0; i < digits.length; i += 1) {
        digits[i].target += rev;
        digits[i].wait = i * opts.stagger;
      }
      wake();
    }

    /* --- Initial Mount --- */
    syncRootStyles();
    rebuildMeasure();
    applyTokens(opts.value, true);

    let ro = null;
    if (typeof window.ResizeObserver === 'function') {
      ro = new window.ResizeObserver(measureDigits);
      ro.observe(measureEl);
    }

    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
      document.fonts.ready.then(measureDigits).catch(() => {});
    }

    let io = null;
    if (opts.intro && !prefersReducedMotion()) {
      if (typeof window.IntersectionObserver === 'function') {
        io = new window.IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              io?.disconnect();
              io = null;
              runIntroSpin();
            }
          },
          { threshold: 0.5 }
        );
        io.observe(root);
      } else {
        runIntroSpin();
      }
    }

    return {
      element: root,

      setValue(nextVal) {
        if (!alive) return;
        const num = typeof nextVal === 'number' ? (Object.is(nextVal, -0) ? 0 : nextVal) : Number(nextVal);
        if (!Number.isFinite(num)) return;
        applyTokens(num, false);
      },

      getValue() {
        return state.value;
      },

      setOptions(patch = {}) {
        if (!alive || !patch || typeof patch !== 'object') return;
        const prevLocale = opts.locale;
        const prevFormat = JSON.stringify(opts.format || null);
        const prevDecimals = opts.decimals;
        const prevMinDigits = opts.minDigits;
        const prevFade = opts.fade;
        const prevVal = opts.value;

        opts = sanitizeCounterOptions(patch, opts);
        syncRootStyles();

        const formatChanged =
          opts.locale !== prevLocale ||
          JSON.stringify(opts.format || null) !== prevFormat ||
          opts.decimals !== prevDecimals ||
          opts.minDigits !== prevMinDigits;

        if (formatChanged) {
          formatter = createFormatter(opts.locale, opts.format, opts.decimals, opts.minDigits);
          localeDigits = getLocaleDigits(formatter);
          rebuildMeasure();
        }

        if (opts.fade !== prevFade) {
          state.items.forEach((slot) => {
            if (slot.win) {
              slot.win.style.maskImage = opts.fade > 0 ? FADE_MASK : '';
              slot.win.style.webkitMaskImage = opts.fade > 0 ? FADE_MASK : '';
            }
          });
        }

        if (patch.digitStyle) {
          state.items.forEach((slot) => {
            if (slot.kind === 'digit' && slot.el) applyInlineStyle(slot.el, opts.digitStyle);
          });
        }

        if (formatChanged || opts.value !== prevVal) {
          applyTokens(opts.value, false);
        } else {
          state.items.forEach(paintSlot);
        }
      },

      replayIntro() {
        runIntroSpin();
      },

      destroy() {
        if (!alive) return;
        alive = false;
        if (state.raf) {
          window.cancelAnimationFrame(state.raf);
          state.raf = 0;
        }
        io?.disconnect();
        io = null;
        ro?.disconnect();
        ro = null;
        state.items.clear();
        root.remove();
      },
    };
  }

  /* ========================================================================
     2. Odometer Countdown Factory: createCountdown(container, options)
     ======================================================================== */
  function normalizeUnitLabels(raw) {
    if (Array.isArray(raw) && raw.length >= 4) {
      return {
        days: String(raw[0]),
        hours: String(raw[1]),
        minutes: String(raw[2]),
        seconds: String(raw[3]),
      };
    }
    if (raw && typeof raw === 'object') {
      return {
        days: String(raw.days ?? raw.d ?? 'd'),
        hours: String(raw.hours ?? raw.h ?? 'h'),
        minutes: String(raw.minutes ?? raw.m ?? 'm'),
        seconds: String(raw.seconds ?? raw.s ?? 's'),
      };
    }
    return { days: 'd', hours: 'h', minutes: 'm', seconds: 's' };
  }

  function splitSeconds(totalSec) {
    const s = Math.max(0, Math.floor(Number.isFinite(Number(totalSec)) ? Number(totalSec) : 0));
    return {
      total: s,
      days: Math.floor(s / 86400),
      hours: Math.floor(s / 3600) % 24,
      minutes: Math.floor(s / 60) % 60,
      seconds: s % 60,
    };
  }

  function createCountdown(containerInput, initialOptions = {}) {
    const host = resolveElement(containerInput);
    if (!host) {
      return {
        element: null,
        setSeconds() {},
        tick: () => 0,
        getSeconds: () => 0,
        setOptions() {},
        counters: {},
        destroy() {},
      };
    }

    let opts = { ...COUNTDOWN_DEFAULTS, ...(initialOptions || {}) };
    let alive = true;
    let remaining = splitSeconds(opts.seconds).total;
    let intervalId = 0;

    const root = document.createElement('span');
    const keys = ['days', 'hours', 'minutes', 'seconds'];
    const groups = Object.create(null);
    const counters = Object.create(null);
    const unitEls = Object.create(null);
    const sepEls = [];

    function resolvedSeparator() {
      if (opts.separator !== undefined && opts.separator !== null) return String(opts.separator);
      return opts.showUnits ? '' : ':';
    }

    const initParts = splitSeconds(remaining);

    keys.forEach((key, idx) => {
      if (idx > 0) {
        const sep = document.createElement('span');
        sep.className = 'rc-countdown__sep';
        sep.setAttribute('aria-hidden', 'true');
        sepEls.push(sep);
        root.appendChild(sep);
      }

      const group = document.createElement('span');
      group.className = `rc-countdown__group rc-countdown__group--${key}`;

      const slotHost = document.createElement('span');
      slotHost.className = 'rc-countdown__digits';

      const unitLabel = document.createElement('span');
      unitLabel.className = 'rc-countdown__unit';

      group.append(slotHost, unitLabel);
      root.appendChild(group);

      groups[key] = group;
      unitEls[key] = unitLabel;
      counters[key] = createCounter(slotHost, {
        value: initParts[key],
        minDigits: 2,
        tabular: true,
        direction: opts.direction,
        duration: opts.duration,
        bounce: opts.bounce,
        stagger: opts.stagger,
        fade: opts.fade,
        motionBlur: opts.motionBlur,
        intro: opts.intro,
        fontSize: opts.fontSize,
        fontWeight: opts.fontWeight,
        textColor: opts.textColor,
        gap: opts.gap,
        padding: opts.padding,
        digitStyle: opts.digitStyle,
      });
    });

    host.innerHTML = '';
    host.appendChild(root);

    function syncAppearance() {
      const compact = opts.compact !== false;
      root.className = `rc-countdown ${compact ? 'rc-countdown--compact' : 'rc-countdown--stacked'}${opts.className ? ` ${opts.className}` : ''}`;
      root.style.fontSize = typeof opts.fontSize === 'number' ? `${opts.fontSize}px` : String(opts.fontSize);
      root.style.fontWeight = String(opts.fontWeight);
      root.style.color = opts.textColor ? String(opts.textColor) : 'inherit';

      const labels = normalizeUnitLabels(opts.unitLabels);
      const sepText = resolvedSeparator();
      const parts = splitSeconds(remaining);
      const hideDays = opts.showDays === false || (opts.showDays === 'auto' && parts.days <= 0);

      groups.days.hidden = hideDays;
      keys.forEach((key) => {
        unitEls[key].textContent = labels[key];
        unitEls[key].hidden = !opts.showUnits;
      });
      sepEls.forEach((sep, idx) => {
        sep.textContent = sepText;
        sep.hidden = !sepText || (idx === 0 && hideDays);
      });
    }

    function applySeconds(sec) {
      if (!alive) return;
      const parts = splitSeconds(sec);
      remaining = parts.total;
      counters.days.setValue(parts.days);
      counters.hours.setValue(parts.hours);
      counters.minutes.setValue(parts.minutes);
      counters.seconds.setValue(parts.seconds);
      if (opts.showDays === 'auto') syncAppearance();
    }

    function syncAutoTick() {
      if (intervalId) {
        window.clearInterval(intervalId);
        intervalId = 0;
      }
      if (opts.autoTick && alive) {
        intervalId = window.setInterval(() => {
          if (remaining > 0) applySeconds(remaining - 1);
        }, 1000);
      }
    }

    syncAppearance();
    syncAutoTick();

    return {
      element: root,
      counters,

      setSeconds(sec) {
        applySeconds(sec);
      },

      tick() {
        if (!alive) return remaining;
        if (remaining > 0) applySeconds(remaining - 1);
        return remaining;
      },

      getSeconds() {
        return remaining;
      },

      setOptions(patch = {}) {
        if (!alive || !patch || typeof patch !== 'object') return;
        opts = { ...opts, ...patch };
        syncAppearance();
        const counterPatch = {};
        const forwardKeys = [
          'direction',
          'duration',
          'bounce',
          'stagger',
          'fade',
          'motionBlur',
          'fontSize',
          'fontWeight',
          'textColor',
          'gap',
          'padding',
          'digitStyle',
        ];
        for (let i = 0; i < forwardKeys.length; i += 1) {
          const k = forwardKeys[i];
          if (Object.prototype.hasOwnProperty.call(patch, k)) counterPatch[k] = patch[k];
        }
        if (Object.keys(counterPatch).length) {
          keys.forEach((key) => counters[key].setOptions(counterPatch));
        }
        if (Object.prototype.hasOwnProperty.call(patch, 'seconds')) {
          applySeconds(patch.seconds);
        }
        if (Object.prototype.hasOwnProperty.call(patch, 'autoTick')) {
          syncAutoTick();
        }
      },

      destroy() {
        if (!alive) return;
        alive = false;
        if (intervalId) {
          window.clearInterval(intervalId);
          intervalId = 0;
        }
        keys.forEach((key) => counters[key].destroy());
        root.remove();
      },
    };
  }

  const RenoiseRollerCounter = {
    version: '1.0.0',
    COUNTER_DEFAULTS,
    COUNTDOWN_DEFAULTS,
    createCounter,
    createCountdown,
  };

  if (globalScope) {
    globalScope.RenoiseRollerCounter = RenoiseRollerCounter;
  }
})(typeof window !== 'undefined' ? window : globalThis);
