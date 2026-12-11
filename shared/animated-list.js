/* ==========================================================================
   Renoise v2 — Animated List Engine (动效列表)
   Zero-dependency vanilla ES6 port of local React Bits `components/animated-list`.

   Source parity audited from:
   - /Users/duomi/Library/Application Support/Nuyoah Desk/ui-lab-previews/
     react-bits/assets/v1/entry-components-animated-list-LPYOEBY5.js

   Exposed globally on `window.RenoiseAnimatedList`:
   - DEFAULTS
   - create(container, options) -> {
       element,
       setItems(items, opts?),
       setSelectedIndex(idx, opts?),
       getSelectedIndex(),
       setOptions(patch),
       getOptions(),
       scrollToIndex(idx),
       destroy()
     }
   ========================================================================== */

(function attachRenoiseAnimatedList(globalScope) {
  'use strict';

  const hasDOM = typeof window !== 'undefined' && typeof document !== 'undefined';
  const reducedMotionMQ =
    hasDOM && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

  function prefersReducedMotion() {
    return Boolean(reducedMotionMQ && reducedMotionMQ.matches);
  }

  let uidCounter = 1;

  const THEME_TOKENS = {
    dark: {
      '--al-frame': 'rgba(20, 24, 34, 0.72)',
      '--al-frame-edge': 'rgba(255, 255, 255, 0.085)',
      '--al-frame-highlight': 'rgba(255, 255, 255, 0.07)',
      '--al-frame-shadow': '0 22px 44px -20px rgba(0, 0, 0, 0.75), 0 6px 16px -8px rgba(0, 0, 0, 0.45)',
      '--al-tile': 'linear-gradient(180deg, rgba(38, 43, 58, 0.92) 0%, rgba(26, 30, 42, 0.95) 100%)',
      '--al-tile-edge': 'rgba(255, 255, 255, 0.075)',
      '--al-tile-highlight': 'rgba(255, 255, 255, 0.09)',
      '--al-tile-shadow': '0 4px 10px -4px rgba(0, 0, 0, 0.55)',
      '--al-well': 'rgba(255, 255, 255, 0.07)',
      '--al-ink': '#f4f6fa',
      '--al-muted': 'rgba(185, 193, 210, 0.72)',
      '--al-thumb': 'rgba(255, 255, 255, 0.16)',
      '--al-ring': 'rgba(244, 246, 250, 0.34)',
      '--al-ring-fill': 'rgba(244, 246, 250, 0.055)',
      '--al-hover': 'brightness(1.10)',
      '--al-press': 'brightness(0.88)',
      '--al-active': 'brightness(1.14)',
    },
    light: {
      '--al-frame': 'rgba(244, 246, 250, 0.84)',
      '--al-frame-edge': 'rgba(20, 22, 28, 0.08)',
      '--al-frame-highlight': 'rgba(255, 255, 255, 0.95)',
      '--al-frame-shadow': '0 20px 42px -22px rgba(20, 22, 28, 0.22), 0 6px 16px -10px rgba(20, 22, 28, 0.10)',
      '--al-tile': 'linear-gradient(180deg, #ffffff 0%, #f7f8fb 100%)',
      '--al-tile-edge': 'rgba(20, 22, 28, 0.08)',
      '--al-tile-highlight': 'rgba(255, 255, 255, 1)',
      '--al-tile-shadow': '0 4px 10px -5px rgba(20, 22, 28, 0.16)',
      '--al-well': 'rgba(20, 22, 28, 0.05)',
      '--al-ink': '#14161c',
      '--al-muted': 'rgba(62, 66, 79, 0.72)',
      '--al-thumb': 'rgba(20, 22, 28, 0.16)',
      '--al-ring': 'rgba(20, 22, 28, 0.28)',
      '--al-ring-fill': 'rgba(20, 22, 28, 0.025)',
      '--al-hover': 'brightness(0.975)',
      '--al-press': 'brightness(0.93)',
      '--al-active': 'none',
    },
  };

  const ANIM_OFFSETS = {
    pop: {
      above: 'translate3d(0, -12px, 0) scale(0.8)',
      below: 'translate3d(0, 12px, 0) scale(0.8)',
    },
    slide: {
      above: 'translate3d(0, -28px, 0) scale(0.98)',
      below: 'translate3d(0, 28px, 0) scale(0.98)',
    },
    fade: {
      above: 'translate3d(0, -4px, 0)',
      below: 'translate3d(0, 4px, 0)',
    },
  };

  const LINEAR_SPRING =
    'linear(0, 0.0603, 0.2033, 0.3821, 0.5633, 0.7258, 0.8584, 0.9574, 1.0242, 1.0634, 1.0809, 1.0828, 1.0747, 1.0613, 1.046, 1.0313, 1.0186, 1.0085, 1.0012, 0.9965, 0.994, 0.9931, 0.9933, 0.9941, 0.9953, 0.9966, 0.9978, 0.9988, 1)';

  function quinticSmooth(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  const EDGE_FADE_MASK = (() => {
    const stops = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1];
    const top = stops.map((s) => `rgba(0, 0, 0, ${quinticSmooth(s).toFixed(3)}) calc(var(--al-fade-top) * ${s})`);
    const bottom = [...stops]
      .reverse()
      .map((s) => `rgba(0, 0, 0, ${quinticSmooth(s).toFixed(3)}) calc(100% - var(--al-fade-bottom) * ${s})`);
    return `linear-gradient(to bottom, ${[...top, ...bottom].join(', ')})`;
  })();

  const DEFAULTS = Object.freeze({
    items: [],
    onItemSelect: null,
    onActiveChange: null,
    renderItem: null,
    initialSelectedIndex: -1,
    selectOnHover: true,
    enableArrowNavigation: true,
    loop: false,
    animation: 'pop',
    animateOnce: false,
    stagger: 0.05,
    showGradients: true,
    fadeSize: 56,
    displayScrollbar: true,
    frame: true,
    theme: 'dark',
    accentColor: '',
    radius: 14,
    gap: 8,
    width: 420,
    maxHeight: 440,
    className: '',
    itemClassName: '',
  });

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function toCssLen(v, fallback) {
    if (typeof v === 'number' && Number.isFinite(v)) return `${v}px`;
    if (typeof v === 'string' && v.trim()) return v.trim();
    return fallback;
  }

  function resolveElement(input) {
    if (!hasDOM || !input) return null;
    if (typeof input === 'string') return document.querySelector(input);
    return input instanceof Element ? input : null;
  }

  function supportsLinearTiming() {
    try {
      return typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('transition-timing-function', 'linear(0, 1)');
    } catch (_err) {
      return false;
    }
  }

  function sanitizeOptions(raw, fallback) {
    const base = fallback || DEFAULTS;
    const m = { ...base, ...(raw || {}) };
    const anim = m.animation === 'slide' || m.animation === 'fade' || m.animation === 'none' ? m.animation : 'pop';
    return {
      items: Array.isArray(m.items) ? m.items : [],
      onItemSelect: typeof m.onItemSelect === 'function' ? m.onItemSelect : null,
      onActiveChange: typeof m.onActiveChange === 'function' ? m.onActiveChange : null,
      renderItem: typeof m.renderItem === 'function' ? m.renderItem : null,
      initialSelectedIndex: Number.isFinite(Number(m.initialSelectedIndex)) ? Math.round(Number(m.initialSelectedIndex)) : -1,
      selectOnHover: m.selectOnHover !== false,
      enableArrowNavigation: m.enableArrowNavigation !== false,
      loop: Boolean(m.loop),
      animation: anim,
      animateOnce: Boolean(m.animateOnce),
      stagger: clamp(Number.isFinite(Number(m.stagger)) ? Number(m.stagger) : 0.05, 0, 0.3),
      showGradients: m.showGradients !== false,
      fadeSize: clamp(Number.isFinite(Number(m.fadeSize)) ? Number(m.fadeSize) : 56, 0, 160),
      displayScrollbar: m.displayScrollbar !== false,
      frame: m.frame !== false,
      theme: m.theme === 'light' ? 'light' : 'dark',
      accentColor: typeof m.accentColor === 'string' ? m.accentColor.trim() : '',
      radius: clamp(Number.isFinite(Number(m.radius)) ? Number(m.radius) : 14, 0, 28),
      gap: clamp(Number.isFinite(Number(m.gap)) ? Number(m.gap) : 8, 0, 32),
      width: m.width !== undefined && m.width !== null ? m.width : 420,
      maxHeight: m.maxHeight !== undefined && m.maxHeight !== null ? m.maxHeight : 440,
      className: typeof m.className === 'string' ? m.className : '',
      itemClassName: typeof m.itemClassName === 'string' ? m.itemClassName : '',
    };
  }

  function create(containerInput, initialOptions = {}) {
    const host = resolveElement(containerInput);
    if (!host) {
      return {
        element: null,
        setItems() {},
        setSelectedIndex() {},
        getSelectedIndex: () => -1,
        setOptions() {},
        getOptions: () => ({ ...DEFAULTS }),
        scrollToIndex() {},
        destroy() {},
      };
    }

    const idPrefix = `al-${uidCounter++}`;
    let opts = sanitizeOptions(initialOptions, DEFAULTS);
    let alive = true;
    let selected =
      opts.initialSelectedIndex >= 0 && opts.initialSelectedIndex < opts.items.length
        ? opts.initialSelectedIndex
        : -1;

    const itemTransition = `transform 620ms ${supportsLinearTiming() ? LINEAR_SPRING : 'cubic-bezier(0.34, 1.4, 0.64, 1)'}, opacity 300ms cubic-bezier(0.22, 1, 0.36, 1), filter 200ms ease`;

    /* --- Core DOM Shell --- */
    const root = document.createElement('div');
    const viewport = document.createElement('div');
    viewport.setAttribute('role', 'listbox');
    viewport.setAttribute('tabindex', '0');

    const track = document.createElement('div');
    track.className = 'animated-list__track';

    const indicator = document.createElement('span');
    indicator.className = 'animated-list__indicator';
    indicator.setAttribute('aria-hidden', 'true');
    const ring = document.createElement('span');
    ring.className = 'animated-list__ring';
    indicator.appendChild(ring);

    const frameRim = document.createElement('span');
    frameRim.className = 'animated-list__frame-rim';
    frameRim.setAttribute('aria-hidden', 'true');

    track.appendChild(indicator);
    viewport.appendChild(track);
    root.append(viewport, frameRim);
    host.innerHTML = '';
    host.appendChild(root);

    /* --- Runtime Motion & Layout State --- */
    let rowEls = [];
    let rowMetrics = [];
    let activeAnimMode = null;
    let entered = false;
    let isPointerInside = false;
    let suppressHover = false;
    let lastPtr = [0, 0];
    const fadeCache = { top: '', bottom: '' };

    const spring = {
      y: 0,
      h: 0,
      vy: 0,
      vh: 0,
      ty: 0,
      th: 0,
      ready: false,
      raf: 0,
      last: 0,
    };

    function effectiveAnimation() {
      if (opts.animation === 'none' || !ANIM_OFFSETS[opts.animation]) return 'none';
      return prefersReducedMotion() ? 'fade' : opts.animation;
    }

    function applyRowState(node, nextState) {
      node.dataset.state = nextState;
      const offset =
        activeAnimMode && activeAnimMode !== 'none' && nextState !== 'in'
          ? ANIM_OFFSETS[activeAnimMode][nextState]
          : '';
      node.style.transform = offset;
      node.style.opacity = offset ? '0' : '';
    }

    function syncRingState() {
      const selEl = rowEls[selected];
      if (!selEl) return;
      const st = selEl.dataset.state || 'in';
      if (st !== ring.dataset.state) {
        ring.style.transitionDelay = selEl.style.transitionDelay || '';
        applyRowState(ring, st);
      }
    }

    function paintIndicator() {
      indicator.style.transform = `translate3d(0, ${spring.y.toFixed(2)}px, 0)`;
      indicator.style.height = `${spring.h.toFixed(2)}px`;
    }

    function tickIndicator(now) {
      spring.raf = 0;
      if (!alive) return;
      const dt = Math.min(0.05, Math.max(0, (now - spring.last) / 1000) || 1 / 60);
      spring.last = now;

      const omega = 30;
      const zeta = 0.78;
      const substeps = Math.max(1, Math.ceil(dt / (1 / 240)));
      const h = dt / substeps;
      for (let s = 0; s < substeps; s += 1) {
        spring.vy += (omega * omega * (spring.ty - spring.y) - 2 * zeta * omega * spring.vy) * h;
        spring.vh += (omega * omega * (spring.th - spring.h) - 2 * zeta * omega * spring.vh) * h;
        spring.y += spring.vy * h;
        spring.h += spring.vh * h;
      }

      const moving =
        Math.abs(spring.ty - spring.y) > 0.05 ||
        Math.abs(spring.th - spring.h) > 0.05 ||
        Math.abs(spring.vy) + Math.abs(spring.vh) > 0.5;

      if (!moving) {
        spring.y = spring.ty;
        spring.h = spring.th;
        spring.vy = 0;
        spring.vh = 0;
      }
      paintIndicator();
      if (moving && alive) {
        spring.raf = window.requestAnimationFrame(tickIndicator);
      }
    }

    function placeIndicator(instant) {
      const selEl = rowEls[selected];
      if (!selEl) {
        indicator.style.opacity = '0';
        spring.ready = false;
        return;
      }
      indicator.style.opacity = '1';
      spring.ty = selEl.offsetTop || 0;
      spring.th = selEl.offsetHeight || 48;
      if (instant || prefersReducedMotion() || !spring.ready) {
        spring.y = spring.ty;
        spring.h = spring.th;
        spring.vy = 0;
        spring.vh = 0;
        spring.ready = true;
        paintIndicator();
        return;
      }
      if (!spring.raf) {
        spring.last = window.performance.now();
        spring.raf = window.requestAnimationFrame(tickIndicator);
      }
    }

    function updateFades() {
      const size = Math.max(1, opts.fadeSize);
      const scrollTop = viewport.scrollTop || 0;
      const scrollHeight = viewport.scrollHeight || 0;
      const clientHeight = viewport.clientHeight || 0;

      const topPx = opts.showGradients ? Math.min(size, Math.max(0, scrollTop)) : 0;
      const bottomPx = opts.showGradients ? Math.min(size, Math.max(0, scrollHeight - clientHeight - scrollTop)) : 0;
      const topStr = `${topPx.toFixed(1)}px`;
      const bottomStr = `${bottomPx.toFixed(1)}px`;

      if (topStr !== fadeCache.top) {
        fadeCache.top = topStr;
        viewport.style.setProperty('--al-fade-top', topStr);
      }
      if (bottomStr !== fadeCache.bottom) {
        fadeCache.bottom = bottomStr;
        viewport.style.setProperty('--al-fade-bottom', bottomStr);
      }
    }

    function measureRows() {
      const trackTop = track.offsetTop || 0;
      rowMetrics = rowEls.map((el) => (el ? [trackTop + (el.offsetTop || 0), el.offsetHeight || 48] : null));
    }

    function updateVisibility(staggerNew) {
      if (!entered) return;
      const scrollTop = viewport.scrollTop || 0;
      const clientHeight = viewport.clientHeight || 440;
      let revealIdx = 0;

      for (let i = 0; i < rowEls.length; i += 1) {
        const el = rowEls[i];
        const metric = rowMetrics[i];
        if (!el || !metric) continue;
        const relTop = metric[0] - scrollTop;
        const visOverlap = Math.min(clientHeight, relTop + metric[1]) - Math.max(0, relTop);
        const hidden =
          activeAnimMode !== 'none' &&
          visOverlap < Math.min(metric[1], clientHeight) * 0.5 &&
          !(opts.animateOnce && el.dataset.seen === 'true');
        const nextState = hidden ? (relTop + metric[1] / 2 < clientHeight / 2 ? 'above' : 'below') : 'in';

        if (nextState === el.dataset.state) continue;
        const delaySec = staggerNew && !hidden ? (revealIdx++ * Math.max(0, opts.stagger)).toFixed(3) : '';
        el.style.transitionDelay = delaySec ? `${delaySec}s, ${delaySec}s, 0s` : '';
        if (!hidden) el.dataset.seen = 'true';
        applyRowState(el, nextState);
      }
      syncRingState();
    }

    function syncAnimations() {
      const nextMode = effectiveAnimation();
      const modeChanged = nextMode !== activeAnimMode;
      const toPrep = modeChanged ? rowEls : rowEls.filter((el) => el && !el.dataset.state);
      activeAnimMode = nextMode;
      if (activeAnimMode === 'none') entered = true;

      if (toPrep.length) {
        const batch = modeChanged ? [...toPrep, ring] : toPrep;
        for (let i = 0; i < batch.length; i += 1) batch[i].style.transition = 'none';
        for (let i = 0; i < toPrep.length; i += 1) {
          applyRowState(toPrep[i], activeAnimMode === 'none' ? 'in' : toPrep[i].dataset.state || 'below');
        }
        if (modeChanged) {
          applyRowState(ring, (rowEls[selected] && rowEls[selected].dataset.state) || 'in');
        }
        void root.offsetHeight;
        for (let i = 0; i < batch.length; i += 1) batch[i].style.transition = itemTransition;
      }

      measureRows();
      updateVisibility(toPrep.length > 0);
    }

    function applyAppearance() {
      const tokens = THEME_TOKENS[opts.theme] || THEME_TOKENS.dark;
      for (const [k, v] of Object.entries(tokens)) {
        root.style.setProperty(k, v);
      }

      root.className = `animated-list${opts.frame ? ' animated-list--framed' : ''}${opts.className ? ` ${opts.className}` : ''}`;
      if (opts.animation !== 'none') root.setAttribute('data-animated', '');
      else root.removeAttribute('data-animated');

      root.style.setProperty('--al-radius', `${opts.radius}px`);
      root.style.setProperty('--al-gap', `${opts.gap}px`);
      root.style.setProperty('--al-width', toCssLen(opts.width, '420px'));
      root.style.setProperty('--al-accent', opts.accentColor || 'var(--al-ink)');
      if (opts.accentColor) {
        root.style.setProperty('--al-ring', opts.accentColor);
        root.style.setProperty('--al-ring-fill', `color-mix(in srgb, ${opts.accentColor} 8%, transparent)`);
      }

      viewport.className = `animated-list__viewport${opts.displayScrollbar ? '' : ' animated-list__viewport--bare'}`;
      viewport.style.maxHeight = toCssLen(opts.maxHeight, '440px');
      if (opts.showGradients) {
        viewport.style.maskImage = EDGE_FADE_MASK;
        viewport.style.webkitMaskImage = EDGE_FADE_MASK;
      } else {
        viewport.style.maskImage = '';
        viewport.style.webkitMaskImage = '';
      }
      frameRim.style.display = opts.frame ? '' : 'none';
    }

    function scrollToRow(idx) {
      const el = rowEls[idx];
      if (!el) return;
      const top = (track.offsetTop || 0) + (el.offsetTop || 0);
      const bottom = top + (el.offsetHeight || 48);
      const clientH = viewport.clientHeight || 440;
      const halfSlack = Math.max(0, (clientH - (el.offsetHeight || 48)) / 2);
      const margin = Math.min(opts.showGradients ? Math.max(12, opts.fadeSize) : 12, halfSlack);
      const curScroll = viewport.scrollTop || 0;

      if (top < curScroll + margin) {
        const dest = Math.max(0, top - margin);
        if (typeof viewport.scrollTo === 'function') {
          viewport.scrollTo({ top: dest, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        } else {
          viewport.scrollTop = dest;
        }
      } else if (bottom > curScroll + clientH - margin) {
        const dest = Math.max(0, bottom - clientH + margin);
        if (typeof viewport.scrollTo === 'function') {
          viewport.scrollTo({ top: dest, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        } else {
          viewport.scrollTop = dest;
        }
      }
    }

    function updateSelectionDom(prevIdx, nextIdx, { scroll = false, silent = false, instant = false } = {}) {
      if (prevIdx >= 0 && rowEls[prevIdx]) {
        rowEls[prevIdx].setAttribute('aria-selected', 'false');
        rowEls[prevIdx].removeAttribute('data-selected');
      }
      if (nextIdx >= 0 && rowEls[nextIdx]) {
        rowEls[nextIdx].setAttribute('aria-selected', 'true');
        rowEls[nextIdx].setAttribute('data-selected', '');
        viewport.setAttribute('aria-activedescendant', `${idPrefix}-${nextIdx}`);
      } else {
        viewport.removeAttribute('aria-activedescendant');
      }

      placeIndicator(instant);
      syncRingState();
      if (scroll && nextIdx >= 0) scrollToRow(nextIdx);
      if (!silent && nextIdx !== prevIdx && opts.onActiveChange) {
        opts.onActiveChange(nextIdx >= 0 ? opts.items[nextIdx] : null, nextIdx);
      }
    }

    function setSelectedIndex(nextIdx, changeOpts = {}) {
      if (!alive) return;
      const count = opts.items.length;
      const clamped = nextIdx < 0 || count === 0 ? -1 : clamp(Math.round(nextIdx), 0, count - 1);
      const prev = selected;
      selected = clamped;
      updateSelectionDom(prev, selected, changeOpts);
    }

    function buildRowContent(row, rawItem, idx, isSel) {
      if (opts.renderItem) {
        const rendered = opts.renderItem(rawItem, idx, isSel);
        if (rendered instanceof Element || (typeof Node !== 'undefined' && rendered instanceof Node)) {
          row.appendChild(rendered);
        } else if (typeof rendered === 'string') {
          const wrap = document.createElement('div');
          wrap.style.display = 'contents';
          wrap.innerHTML = rendered;
          row.appendChild(wrap);
        }
      } else {
        const item = rawItem !== null && typeof rawItem === 'object' ? rawItem : { title: String(rawItem ?? '') };
        if (item.image || item.icon) {
          const lead = document.createElement('span');
          lead.className = 'animated-list__lead';
          if (item.image) {
            const img = document.createElement('img');
            img.src = item.image;
            img.alt = '';
            img.draggable = false;
            lead.appendChild(img);
          } else if (item.icon instanceof Element || (typeof Node !== 'undefined' && item.icon instanceof Node)) {
            lead.appendChild(item.icon);
          } else if (typeof item.icon === 'string') {
            lead.innerHTML = item.icon;
          }
          row.appendChild(lead);
        }

        const text = document.createElement('span');
        text.className = 'animated-list__text';
        const title = document.createElement('span');
        title.className = 'animated-list__title';
        title.textContent = item.title !== undefined ? String(item.title) : '';
        text.appendChild(title);

        if (item.description) {
          const desc = document.createElement('span');
          desc.className = 'animated-list__description';
          desc.textContent = String(item.description);
          text.appendChild(desc);
        }
        row.appendChild(text);

        if (item.meta) {
          const meta = document.createElement('span');
          meta.className = 'animated-list__meta';
          meta.textContent = String(item.meta);
          row.appendChild(meta);
        }
      }

      const rim = document.createElement('span');
      rim.className = 'animated-list__rim';
      rim.setAttribute('aria-hidden', 'true');
      row.appendChild(rim);
    }

    function renderRows() {
      track.innerHTML = '';
      rowEls = [];

      opts.items.forEach((rawItem, idx) => {
        const isSel = idx === selected;
        const row = document.createElement('div');
        row.id = `${idPrefix}-${idx}`;
        row.className = `animated-list__item${opts.itemClassName ? ` ${opts.itemClassName}` : ''}`;
        row.setAttribute('role', 'option');
        row.setAttribute('aria-selected', isSel ? 'true' : 'false');
        row.dataset.index = String(idx);
        if (isSel) row.setAttribute('data-selected', '');

        buildRowContent(row, rawItem, idx, isSel);

        row.addEventListener('pointerenter', () => {
          if (!opts.selectOnHover || suppressHover) return;
          if (selected !== idx) setSelectedIndex(idx, { scroll: false });
        });

        row.addEventListener('click', () => {
          if (selected !== idx) setSelectedIndex(idx, { scroll: false });
          if (opts.onItemSelect) opts.onItemSelect(rawItem, idx);
        });

        track.appendChild(row);
        rowEls.push(row);
      });

      track.appendChild(indicator);
      if (selected >= 0 && selected < rowEls.length) {
        viewport.setAttribute('aria-activedescendant', `${idPrefix}-${selected}`);
      } else {
        viewport.removeAttribute('aria-activedescendant');
      }
    }

    /* --- Event Handlers --- */
    function onScroll() {
      updateFades();
      updateVisibility(false);
    }

    function onWindowKeyDown(event) {
      if (!alive || !opts.enableArrowNavigation || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      const activeEl = document.activeElement;
      const viewportFocused = activeEl === viewport;
      const bodyFocused = !activeEl || activeEl === document.body || activeEl === document.documentElement;
      if (!viewportFocused && !(isPointerInside && bodyFocused)) return;

      const count = opts.items.length;
      if (!count) return;

      let target = null;
      if (event.key === 'ArrowDown') target = selected < 0 ? 0 : selected + 1;
      else if (event.key === 'ArrowUp') target = selected < 0 ? count - 1 : selected - 1;
      else if (event.key === 'Home') target = 0;
      else if (event.key === 'End') target = count - 1;
      else if ((event.key === 'Enter' || (viewportFocused && event.key === ' ')) && selected >= 0 && selected < count) {
        event.preventDefault();
        if (opts.onItemSelect) opts.onItemSelect(opts.items[selected], selected);
        return;
      }

      if (target !== null) {
        event.preventDefault();
        target = opts.loop ? (target + count) % count : clamp(target, 0, count - 1);
        suppressHover = true;
        setSelectedIndex(target, { scroll: true });
      }
    }

    function onPointerMove(event) {
      const moved = event.clientX !== lastPtr[0] || event.clientY !== lastPtr[1];
      lastPtr = [event.clientX, event.clientY];
      if (!suppressHover || !moved) return;
      suppressHover = false;
      const row = event.target instanceof Element ? event.target.closest('[data-index]') : null;
      if (row && typeof root.contains === 'function' && root.contains(row) && opts.selectOnHover) {
        const idx = Number(row.dataset.index);
        if (Number.isFinite(idx)) setSelectedIndex(idx, { scroll: false });
      }
    }

    function onPointerEnter() {
      isPointerInside = true;
    }

    function onPointerLeave() {
      isPointerInside = false;
    }

    /* --- Initial Mount & Observers --- */
    applyAppearance();
    renderRows();
    syncAnimations();

    let io = null;
    if (!entered) {
      if (typeof window.IntersectionObserver === 'function') {
        io = new window.IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              io?.disconnect();
              io = null;
              if (!entered) {
                entered = true;
                measureRows();
                updateVisibility(true);
              }
            }
          },
          { rootMargin: '0px 0px -10% 0px' }
        );
        io.observe(root);
      } else {
        entered = true;
        updateVisibility(true);
      }
    }

    let ro = null;
    if (typeof window.ResizeObserver === 'function') {
      ro = new window.ResizeObserver(() => {
        placeIndicator(true);
        updateFades();
        measureRows();
        updateVisibility(false);
      });
      ro.observe(viewport);
      ro.observe(track);
    }

    viewport.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onWindowKeyDown);
    root.addEventListener('pointerenter', onPointerEnter);
    root.addEventListener('pointerleave', onPointerLeave);
    root.addEventListener('pointermove', onPointerMove);

    updateFades();
    placeIndicator(true);
    syncRingState();

    return {
      element: root,

      setItems(nextItems, itemOpts = {}) {
        if (!alive) return;
        opts.items = Array.isArray(nextItems) ? nextItems : [];
        const prev = selected;
        if (itemOpts && Number.isFinite(Number(itemOpts.selectedIndex))) {
          selected =
            Number(itemOpts.selectedIndex) < 0 || opts.items.length === 0
              ? -1
              : clamp(Math.round(Number(itemOpts.selectedIndex)), 0, opts.items.length - 1);
        } else if (selected >= opts.items.length) {
          selected = opts.items.length - 1;
        }
        renderRows();
        syncAnimations();
        updateFades();
        placeIndicator(true);
        syncRingState();
        if (selected !== prev && !itemOpts.silent && opts.onActiveChange) {
          opts.onActiveChange(selected >= 0 ? opts.items[selected] : null, selected);
        }
      },

      setSelectedIndex(idx, changeOpts) {
        setSelectedIndex(idx, changeOpts);
      },

      getSelectedIndex() {
        return selected;
      },

      scrollToIndex(idx) {
        if (!alive || !Number.isFinite(Number(idx))) return;
        scrollToRow(clamp(Math.round(Number(idx)), 0, opts.items.length - 1));
      },

      setOptions(patch = {}) {
        if (!alive || !patch || typeof patch !== 'object') return;
        const prevItems = opts.items;
        const prevRender = opts.renderItem;
        const prevItemCls = opts.itemClassName;
        const prevAnim = opts.animation;

        opts = sanitizeOptions(patch, opts);
        applyAppearance();

        const needsRowRebuild =
          (Object.prototype.hasOwnProperty.call(patch, 'items') && opts.items !== prevItems) ||
          opts.renderItem !== prevRender ||
          opts.itemClassName !== prevItemCls;

        if (needsRowRebuild) {
          if (selected >= opts.items.length) selected = opts.items.length - 1;
          renderRows();
        }
        if (needsRowRebuild || opts.animation !== prevAnim) {
          syncAnimations();
        }
        updateFades();
        placeIndicator(true);
        syncRingState();
      },

      getOptions() {
        return {
          initialSelectedIndex: opts.initialSelectedIndex,
          selectOnHover: opts.selectOnHover,
          enableArrowNavigation: opts.enableArrowNavigation,
          loop: opts.loop,
          animation: opts.animation,
          animateOnce: opts.animateOnce,
          stagger: opts.stagger,
          showGradients: opts.showGradients,
          fadeSize: opts.fadeSize,
          displayScrollbar: opts.displayScrollbar,
          frame: opts.frame,
          theme: opts.theme,
          accentColor: opts.accentColor,
          radius: opts.radius,
          gap: opts.gap,
          width: opts.width,
          maxHeight: opts.maxHeight,
          className: opts.className,
          itemClassName: opts.itemClassName,
        };
      },

      destroy() {
        if (!alive) return;
        alive = false;
        if (spring.raf) {
          window.cancelAnimationFrame(spring.raf);
          spring.raf = 0;
        }
        io?.disconnect();
        io = null;
        ro?.disconnect();
        ro = null;
        viewport.removeEventListener('scroll', onScroll);
        window.removeEventListener('keydown', onWindowKeyDown);
        root.removeEventListener('pointerenter', onPointerEnter);
        root.removeEventListener('pointerleave', onPointerLeave);
        root.removeEventListener('pointermove', onPointerMove);
        rowEls = [];
        rowMetrics = [];
        root.remove();
      },
    };
  }

  const RenoiseAnimatedList = {
    version: '1.0.0',
    DEFAULTS,
    create,
  };

  if (globalScope) {
    globalScope.RenoiseAnimatedList = RenoiseAnimatedList;
  }
})(typeof window !== 'undefined' ? window : globalThis);
