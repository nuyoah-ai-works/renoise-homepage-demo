/* ==========================================================================
   Renoise v2 — Silky 60fps Vanilla ES6 Motion Engine
   Exposed globally on `window.RenoiseMotion` (zero dependencies).

   Motion primitives synthesized from:
   - Nuyoah Desk: AppleGlider, motion-spring-list (240Hz spring integrator),
     motion-magnetic (neutral-center guard), use-masonry-motion (clamped stagger)
   - React Bits: RubberSegment, GlideSelect, AnimatedContent (directional wipe),
     SpotlightCard (Gaussian+smoothstep falloff & proximity spillover),
     Magnet (120Hz spring + smoothstep falloff + exclusive owner), CountUp

   Public API on window.RenoiseMotion:
   - initSlidingTabs(containerSelector, options)
   - wipeSwap(element, renderFn, direction, options)
   - animateNumber(el, from, to, formatFn, duration)
   - initMagnetic(selector, strength, options)
   - initHairlineSpotlight(selector, options)
   - initScrollReveal(selector, options)
   - flipGrid(container, updateFn, options)
   - prefersReducedMotion()
   ========================================================================== */

(function attachRenoiseMotion(globalScope) {
  'use strict';

  const hasDOM = typeof window !== 'undefined' && typeof document !== 'undefined';
  const reducedMotionMQ =
    hasDOM && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

  function prefersReducedMotion() {
    return Boolean(reducedMotionMQ && reducedMotionMQ.matches);
  }

  const supportsIndependentTranslate =
    hasDOM &&
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('translate', '1px 1px');

  /* ------------------------------------------------------------------------
     Shared Utilities
     ------------------------------------------------------------------------ */
  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function smoothstep(edge0, edge1, x) {
    if (edge1 === edge0) return x < edge0 ? 0 : 1;
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function resolveElements(input, root) {
    if (!hasDOM || !input) return [];
    const scope = root && typeof root.querySelectorAll === 'function' ? root : document;
    if (typeof input === 'string') {
      return Array.from(scope.querySelectorAll(input));
    }
    if (input instanceof Element) {
      return [input];
    }
    if (typeof input.length === 'number') {
      return Array.from(input).filter((node) => node instanceof Element);
    }
    return [];
  }

  function resolveSingle(input) {
    const list = resolveElements(input);
    return list[0] || null;
  }

  function isElementDisabled(el) {
    if (!el || !(el instanceof Element)) return true;
    return Boolean(
      el.hasAttribute('disabled') ||
        el.getAttribute('aria-disabled') === 'true' ||
        el.classList.contains('is-disabled') ||
        el.closest('[disabled], [aria-disabled="true"], .is-disabled')
    );
  }

  function stepHarmonicSpring(spring, target, omega, zeta, dt) {
    const accel = omega * omega * (target - spring.value) - 2 * zeta * omega * spring.velocity;
    spring.velocity += accel * dt;
    spring.value += spring.velocity * dt;
  }

  function springSettled(spring, target, posEps, velEps) {
    return Math.abs(spring.value - target) < posEps && Math.abs(spring.velocity) < velEps;
  }

  function resolveOpaqueBackground(el) {
    let node = el;
    while (node && node instanceof Element) {
      const bg = window.getComputedStyle(node).backgroundColor;
      if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') {
        return bg;
      }
      node = node.parentElement;
    }
    const isLight =
      document.documentElement.getAttribute('data-theme') === 'light' ||
      document.documentElement.classList.contains('theme-light');
    return isLight ? '#F6F5F1' : '#090B10';
  }

  /* ------------------------------------------------------------------------
     1. initSlidingTabs(containerSelector, options)
        Continuous spring-sliding highlight / underline thumb with zero-jump
        initial paint, ResizeObserver stability, and automatic MutationObserver
        sync on active state changes.
     ------------------------------------------------------------------------ */
  const tabControllers = new WeakMap();

  function measureBoxInContainer(node, container) {
    // Walk offsetParents first so transforms (e.g. active press scale) do not corrupt coordinates.
    let x = node.offsetLeft;
    let y = node.offsetTop;
    let parent = node.offsetParent;
    while (parent && parent instanceof HTMLElement && parent !== container) {
      x += parent.offsetLeft + parent.clientLeft;
      y += parent.offsetTop + parent.clientTop;
      parent = parent.offsetParent;
    }
    if (parent === container) {
      return { x, y, width: node.offsetWidth, height: node.offsetHeight };
    }
    const containerRect = container.getBoundingClientRect();
    const nodeRect = node.getBoundingClientRect();
    return {
      x: nodeRect.left - containerRect.left - container.clientLeft + container.scrollLeft,
      y: nodeRect.top - containerRect.top - container.clientTop + container.scrollTop,
      width: nodeRect.width,
      height: nodeRect.height,
    };
  }

  function mountSingleSlidingTabs(container, options) {
    if (tabControllers.has(container)) {
      tabControllers.get(container).destroy();
    }

    const opts = {
      tabSelector: '[role="tab"], [data-tab], button, a',
      activeSelector:
        '.is-active, .is-selected, .active, [aria-selected="true"], [aria-pressed="true"], [aria-checked="true"], [aria-current="true"], [data-active="true"]',
      variant: 'surface', // 'surface' | 'underline'
      underlineHeight: 2,
      underlineInsetX: 0,
      spring: true,
      omega: 26, // Nuyoah Desk spring feel — brisk, silky, near-critical
      zeta: 0.88,
      thumbClass: '',
      onChange: null,
      ...options,
    };

    const hadAttr = container.hasAttribute('data-rm-tabs');
    container.setAttribute('data-rm-tabs', opts.variant);

    const thumb = document.createElement('span');
    thumb.className = opts.thumbClass ? `rm-tab-thumb ${opts.thumbClass}` : 'rm-tab-thumb';
    thumb.setAttribute('aria-hidden', 'true');
    thumb.setAttribute('data-rm-variant', opts.variant);
    thumb.setAttribute('data-rm-spring', opts.spring ? 'true' : 'false');
    container.prepend(thumb);

    const substep = 1 / 240;
    const sx = { value: 0, velocity: 0 };
    const sy = { value: 0, velocity: 0 };
    const sw = { value: 0, velocity: 0 };
    const sh = { value: 0, velocity: 0 };

    let targetBox = null;
    let activeTab = null;
    let hasPainted = false;
    let rafId = 0;
    let lastTime = 0;
    let carry = 0;
    let destroyed = false;

    function cancelFrame() {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastTime = 0;
      carry = 0;
    }

    function paintThumb(x, y, width, height) {
      thumb.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      thumb.style.width = `${Math.max(0, width).toFixed(2)}px`;
      thumb.style.height = `${Math.max(0, height).toFixed(2)}px`;
    }

    function snapTo(box) {
      cancelFrame();
      sx.value = box.x;
      sy.value = box.y;
      sw.value = box.width;
      sh.value = box.height;
      sx.velocity = sy.velocity = sw.velocity = sh.velocity = 0;
      paintThumb(box.x, box.y, box.width, box.height);
    }

    function computeTargetBox(tab) {
      if (!tab || !container.contains(tab)) return null;
      const raw = measureBoxInContainer(tab, container);
      if (raw.width <= 0 || raw.height <= 0) return null;
      if (opts.variant === 'underline') {
        const inset = Math.max(0, opts.underlineInsetX || 0);
        const h = Math.max(1, opts.underlineHeight || 2);
        return {
          x: raw.x + inset,
          y: raw.y + raw.height - h,
          width: Math.max(0, raw.width - inset * 2),
          height: h,
        };
      }
      return raw;
    }

    function getTabs() {
      return Array.from(container.querySelectorAll(opts.tabSelector)).filter(
        (el) => el !== thumb && !thumb.contains(el) && el.offsetParent !== null
      );
    }

    function findActiveTab() {
      const tabs = getTabs();
      return (
        tabs.find((el) => el.matches(opts.activeSelector) || Boolean(el.querySelector(opts.activeSelector))) ||
        null
      );
    }

    function tick(now) {
      rafId = 0;
      if (destroyed || !targetBox) return;
      const elapsed = lastTime ? clamp((now - lastTime) / 1000, 0, 0.05) : 1 / 60;
      lastTime = now;
      carry += elapsed;

      while (carry >= substep) {
        stepHarmonicSpring(sx, targetBox.x, opts.omega, opts.zeta, substep);
        stepHarmonicSpring(sy, targetBox.y, opts.omega, opts.zeta, substep);
        stepHarmonicSpring(sw, targetBox.width, opts.omega, opts.zeta, substep);
        stepHarmonicSpring(sh, targetBox.height, opts.omega, opts.zeta, substep);
        carry -= substep;
      }

      if (
        springSettled(sx, targetBox.x, 0.08, 0.4) &&
        springSettled(sy, targetBox.y, 0.08, 0.4) &&
        springSettled(sw, targetBox.width, 0.08, 0.4) &&
        springSettled(sh, targetBox.height, 0.08, 0.4)
      ) {
        snapTo(targetBox);
        return;
      }

      paintThumb(sx.value, sy.value, sw.value, sh.value);
      rafId = window.requestAnimationFrame(tick);
    }

    function update(explicitTab, immediate) {
      if (destroyed) return;
      const nextTab = explicitTab !== undefined ? explicitTab : findActiveTab();
      const box = computeTargetBox(nextTab);
      if (!box) {
        cancelFrame();
        targetBox = null;
        thumb.removeAttribute('data-rm-visible');
        return;
      }

      const tabChanged = nextTab !== activeTab;
      activeTab = nextTab;
      targetBox = box;

      const shouldSnap = Boolean(immediate || !hasPainted || prefersReducedMotion());
      if (shouldSnap || !opts.spring) {
        if (shouldSnap) {
          thumb.removeAttribute('data-rm-ready');
          snapTo(box);
          // Force layout flush before enabling CSS transitions so first paint never flies from (0,0)
          void thumb.offsetWidth;
          thumb.setAttribute('data-rm-visible', 'true');
          if (!opts.spring) {
            window.requestAnimationFrame(() => {
              if (!destroyed) thumb.setAttribute('data-rm-ready', 'true');
            });
          }
        } else {
          thumb.setAttribute('data-rm-visible', 'true');
          thumb.setAttribute('data-rm-ready', 'true');
          paintThumb(box.x, box.y, box.width, box.height);
        }
        hasPainted = true;
      } else {
        thumb.setAttribute('data-rm-visible', 'true');
        if (!rafId) {
          lastTime = window.performance.now();
          rafId = window.requestAnimationFrame(tick);
        }
      }

      if (tabChanged && typeof opts.onChange === 'function') {
        opts.onChange(activeTab, box);
      }
    }

    function sync(immediate) {
      update(undefined, immediate);
    }

    function onResize() {
      sync(true);
    }

    function onClick() {
      // Allow consumer click listeners to toggle classes/aria first
      window.requestAnimationFrame(() => {
        if (!destroyed) sync(false);
      });
    }

    const resizeObserver =
      typeof window.ResizeObserver === 'function'
        ? new window.ResizeObserver(() => sync(true))
        : null;

    function observeGeometry() {
      if (!resizeObserver || destroyed) return;
      resizeObserver.disconnect();
      resizeObserver.observe(container);
      for (const tab of getTabs()) {
        resizeObserver.observe(tab);
      }
    }

    const mutationObserver =
      typeof window.MutationObserver === 'function'
        ? new window.MutationObserver((records) => {
            const relevant = records.some((rec) => rec.target !== thumb && !thumb.contains(rec.target));
            if (!relevant) return;
            if (records.some((rec) => rec.type === 'childList')) {
              observeGeometry();
            }
            sync(false);
          })
        : null;

    observeGeometry();
    sync(true);

    if (mutationObserver) {
      mutationObserver.observe(container, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: [
          'class',
          'aria-selected',
          'aria-pressed',
          'aria-checked',
          'aria-current',
          'data-active',
          'hidden',
        ],
      });
    }

    container.addEventListener('click', onClick, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!destroyed) sync(true);
      });
    }

    const controller = {
      container,
      thumb,
      update: (tabEl, immediate = false) => update(tabEl, immediate),
      sync: (immediate = false) => sync(immediate),
      destroy() {
        if (destroyed) return;
        destroyed = true;
        cancelFrame();
        resizeObserver?.disconnect();
        mutationObserver?.disconnect();
        container.removeEventListener('click', onClick);
        window.removeEventListener('resize', onResize);
        thumb.remove();
        if (!hadAttr) container.removeAttribute('data-rm-tabs');
        tabControllers.delete(container);
      },
    };

    tabControllers.set(container, controller);
    return controller;
  }

  function initSlidingTabs(containerSelector, options = {}) {
    const containers = resolveElements(containerSelector);
    const controllers = containers.map((el) => mountSingleSlidingTabs(el, options));

    if (controllers.length === 1) {
      return controllers[0];
    }
    return {
      controllers,
      update(tabEl, immediate = false) {
        controllers.forEach((ctrl) => {
          if (!tabEl || ctrl.container.contains(tabEl)) ctrl.update(tabEl, immediate);
        });
      },
      sync(immediate = false) {
        controllers.forEach((ctrl) => ctrl.sync(immediate));
      },
      destroy() {
        controllers.forEach((ctrl) => ctrl.destroy());
      },
    };
  }

  /* ------------------------------------------------------------------------
     2. wipeSwap(element, renderFn, direction = 'left', options = {})
        Coherent directional clip-path erase/wipe + subtle micro-translate
        transition with zero abrupt DOM blinking.
        Works seamlessly on both panel containers AND <img> media nodes.
     ------------------------------------------------------------------------ */
  const activeWipes = new WeakMap();

  function getWipeVectors(direction, distance) {
    const dir = direction === 'next' ? 'left' : direction === 'prev' ? 'right' : direction || 'left';
    switch (dir) {
      case 'right':
        return {
          clipOutEnd: 'inset(0 0 0 100%)',
          clipInStart: 'inset(0 100% 0 0)',
          outX: distance * 0.7,
          outY: 0,
          inX: -distance,
          inY: 0,
        };
      case 'up':
        return {
          clipOutEnd: 'inset(0 0 100% 0)',
          clipInStart: 'inset(100% 0 0 0)',
          outX: 0,
          outY: -distance * 0.7,
          inX: 0,
          inY: distance,
        };
      case 'down':
        return {
          clipOutEnd: 'inset(100% 0 0 0)',
          clipInStart: 'inset(0 0 100% 0)',
          outX: 0,
          outY: distance * 0.7,
          inX: 0,
          inY: -distance,
        };
      case 'left':
      default:
        return {
          clipOutEnd: 'inset(0 100% 0 0)',
          clipInStart: 'inset(0 0 0 100%)',
          outX: -distance * 0.7,
          outY: 0,
          inX: distance,
          inY: 0,
        };
    }
  }

  function stripDuplicateIds(root) {
    if (root.hasAttribute && root.hasAttribute('id')) {
      root.removeAttribute('id');
    }
    const keyed = root.querySelectorAll ? root.querySelectorAll('[id]') : [];
    for (let i = 0; i < keyed.length; i += 1) {
      keyed[i].removeAttribute('id');
    }
  }

  function awaitImageDecode(img, timeoutMs) {
    if (!img || img.tagName !== 'IMG') return Promise.resolve();
    if (img.complete && img.naturalWidth > 0) return Promise.resolve();
    const decodePromise =
      typeof img.decode === 'function'
        ? img.decode().catch(() => {})
        : new Promise((resolve) => {
            img.addEventListener('load', resolve, { once: true });
            img.addEventListener('error', resolve, { once: true });
          });
    return Promise.race([
      decodePromise,
      new Promise((resolve) => window.setTimeout(resolve, timeoutMs)),
    ]);
  }

  function wipeSwap(target, renderFn, direction = 'left', options = {}) {
    const el = resolveSingle(target);
    if (!el) return Promise.resolve();

    // Cancel any previous in-flight wipe cleanly before starting a new one.
    const cancelPrev = activeWipes.get(el);
    if (cancelPrev) {
      cancelPrev();
      activeWipes.delete(el);
    }

    const opts = {
      duration: 340,
      distance: 10,
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      mode: 'auto', // 'auto' (seamless ghost cross-wipe) | 'two-phase'
      scale: 1.022,
      ...options,
    };

    const runRender = () => Promise.resolve(typeof renderFn === 'function' ? renderFn(el) : undefined);

    if (prefersReducedMotion() || typeof el.animate !== 'function') {
      return runRender();
    }

    const vec = getWipeVectors(direction, opts.distance);
    const rect = el.getBoundingClientRect();

    // Fallback to clean two-phase wipe if element is currently collapsed or explicitly requested.
    const isCollapsed = rect.width < 2 || rect.height < 2;
    if (opts.mode === 'two-phase' || isCollapsed) {
      return runTwoPhaseWipe(el, runRender, vec, opts, isCollapsed);
    }

    // Specialized zero-flash cinema cross-wipe for <img> elements.
    if (el.tagName === 'IMG' && el.parentElement) {
      return runImageCrossWipe(el, runRender, vec, opts);
    }

    return runContainerCrossWipe(el, runRender, vec, opts);
  }

  function runTwoPhaseWipe(el, runRender, vec, opts, skipOut) {
    const outDur = Math.max(40, Math.round(opts.duration * 0.42));
    const inDur = Math.max(60, Math.round(opts.duration * 0.65));
    const prevClipPath = el.style.clipPath;
    const prevOpacity = el.style.opacity;
    const prevTransform = el.style.transform;
    let cancelled = false;
    let outAnim = null;
    let inAnim = null;

    const restoreStyles = () => {
      el.style.clipPath = prevClipPath;
      el.style.opacity = prevOpacity;
      el.style.transform = prevTransform;
    };

    const cleanup = () => {
      cancelled = true;
      if (outAnim) {
        outAnim.cancel();
        outAnim = null;
      }
      if (inAnim) {
        inAnim.cancel();
        inAnim = null;
      }
      restoreStyles();
    };
    activeWipes.set(el, cleanup);

    let phaseOne = Promise.resolve();
    if (!skipOut) {
      outAnim = el.animate(
        [
          { clipPath: 'inset(0 0 0 0)', transform: 'translate3d(0, 0, 0)', opacity: 1 },
          {
            clipPath: vec.clipOutEnd,
            transform: `translate3d(${vec.outX.toFixed(1)}px, ${vec.outY.toFixed(1)}px, 0)`,
            opacity: 0.72,
          },
        ],
        { duration: outDur, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' }
      );
      phaseOne = outAnim.finished.catch(() => {});
    }

    return phaseOne
      .then(() => {
        if (cancelled) return;
        return runRender();
      })
      .then(() => {
        if (cancelled) return;
        // Cancel outAnim BEFORE starting inAnim so its fill:'forwards' clipPath
        // can never re-assert after inAnim (fill:'none') completes.
        if (outAnim) {
          outAnim.cancel();
          outAnim = null;
        }
        inAnim = el.animate(
          [
            {
              clipPath: vec.clipInStart,
              transform: `translate3d(${vec.inX.toFixed(1)}px, ${vec.inY.toFixed(1)}px, 0)`,
              opacity: 0.85,
            },
            { clipPath: 'inset(0 0 0 0)', transform: 'translate3d(0, 0, 0)', opacity: 1 },
          ],
          { duration: inDur, easing: opts.easing, fill: 'none' }
        );
        return inAnim.finished.catch(() => {});
      })
      .finally(() => {
        if (!cancelled && activeWipes.get(el) === cleanup) {
          activeWipes.delete(el);
          if (outAnim) {
            outAnim.cancel();
            outAnim = null;
          }
          if (inAnim) {
            inAnim.cancel();
            inAnim = null;
          }
          restoreStyles();
        }
      });
  }

  function runImageCrossWipe(img, runRender, vec, opts) {
    const parent = img.parentElement;
    const oldSrc = img.currentSrc || img.getAttribute('src') || '';
    const computedImg = window.getComputedStyle(img);
    const computedParent = window.getComputedStyle(parent);

    const prevParentPosition = parent.style.position;
    const prevParentOverflow = parent.style.overflow;
    if (computedParent.position === 'static') {
      parent.style.position = 'relative';
    }
    if (computedParent.overflow === 'visible') {
      parent.style.overflow = 'hidden';
    }

    const box = measureBoxInContainer(img, parent);
    const ghost = document.createElement('img');
    ghost.src = oldSrc;
    ghost.alt = '';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.className = 'rm-wipe-ghost';
    ghost.style.position = 'absolute';
    ghost.style.left = `${box.x}px`;
    ghost.style.top = `${box.y}px`;
    ghost.style.width = `${box.width}px`;
    ghost.style.height = `${box.height}px`;
    ghost.style.inset = 'auto';
    ghost.style.objectFit = computedImg.objectFit || 'cover';
    ghost.style.objectPosition = computedImg.objectPosition || '50% 50%';
    ghost.style.borderRadius = computedImg.borderRadius;
    ghost.style.display = 'block';

    parent.appendChild(ghost);

    let cancelled = false;
    let ghostAnim = null;
    let imgAnim = null;

    const cleanup = () => {
      cancelled = true;
      ghostAnim?.cancel();
      imgAnim?.cancel();
      ghost.remove();
      parent.style.position = prevParentPosition;
      parent.style.overflow = prevParentOverflow;
    };
    activeWipes.set(img, cleanup);

    return runRender()
      .then(() => awaitImageDecode(img, 95))
      .then(() => {
        if (cancelled) return;
        ghostAnim = ghost.animate(
          [
            { clipPath: 'inset(0 0 0 0)', transform: 'translate3d(0, 0, 0)', opacity: 1 },
            {
              clipPath: vec.clipOutEnd,
              transform: `translate3d(${vec.outX.toFixed(1)}px, ${vec.outY.toFixed(1)}px, 0)`,
              opacity: 0.92,
            },
          ],
          { duration: opts.duration, easing: opts.easing, fill: 'forwards' }
        );

        imgAnim = img.animate(
          [
            {
              transform: `translate3d(${vec.inX.toFixed(1)}px, ${vec.inY.toFixed(1)}px, 0) scale(${opts.scale})`,
              opacity: 0.92,
            },
            { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
          ],
          { duration: Math.round(opts.duration * 1.05), easing: opts.easing, fill: 'none' }
        );

        return Promise.all([
          ghostAnim.finished.catch(() => {}),
          imgAnim.finished.catch(() => {}),
        ]);
      })
      .finally(() => {
        if (!cancelled && activeWipes.get(img) === cleanup) {
          activeWipes.delete(img);
          ghostAnim?.cancel();
          imgAnim?.cancel();
          ghost.remove();
          parent.style.position = prevParentPosition;
          parent.style.overflow = prevParentOverflow;
        }
      });
  }

  function runContainerCrossWipe(el, runRender, vec, opts) {
    const computed = window.getComputedStyle(el);
    const resolvedBg = resolveOpaqueBackground(el);
    const prevPosition = el.style.position;
    const prevOverflow = el.style.overflow;

    // Clone the container itself so flex/grid/padding rules in the erasing curtain match 1:1.
    const ghost = el.cloneNode(true);
    stripDuplicateIds(ghost);
    ghost
      .querySelectorAll('.rm-wipe-ghost, .rm-spotlight-surface, .rm-spotlight-edge')
      .forEach((node) => node.remove());
    ghost.setAttribute('aria-hidden', 'true');
    ghost.setAttribute('inert', '');
    ghost.classList.add('rm-wipe-ghost');
    ghost.style.position = 'absolute';
    ghost.style.inset = '0';
    ghost.style.width = '100%';
    ghost.style.height = '100%';
    ghost.style.margin = '0';
    ghost.style.border = '0';
    ghost.style.boxShadow = 'none';
    ghost.style.transition = 'none';
    ghost.style.animation = 'none';
    ghost.style.borderRadius = computed.borderRadius;
    ghost.style.backgroundColor = resolvedBg;

    let cancelled = false;
    let ghostAnim = null;
    const childAnims = [];

    const cleanup = () => {
      cancelled = true;
      ghostAnim?.cancel();
      childAnims.forEach((anim) => anim.cancel());
      ghost.remove();
      el.style.position = prevPosition;
      el.style.overflow = prevOverflow;
    };
    activeWipes.set(el, cleanup);

    if (computed.position === 'static') {
      el.style.position = 'relative';
    }
    if (computed.overflow === 'visible') {
      el.style.overflow = 'hidden';
    }

    return runRender()
      .then(() => {
        if (cancelled) return;
        const firstImg = el.querySelector('img');
        if (firstImg) return awaitImageDecode(firstImg, 85);
      })
      .then(() => {
        if (cancelled) return;

        // Collect live incoming children before mounting ghost curtain on top.
        const liveChildren = Array.from(el.children).filter(
          (child) =>
            !child.classList.contains('rm-wipe-ghost') &&
            !child.classList.contains('rm-spotlight-surface') &&
            !child.classList.contains('rm-spotlight-edge')
        );

        el.appendChild(ghost);

        ghostAnim = ghost.animate(
          [
            { clipPath: 'inset(0 0 0 0)', transform: 'translate3d(0, 0, 0)', opacity: 1 },
            {
              clipPath: vec.clipOutEnd,
              transform: `translate3d(${vec.outX.toFixed(1)}px, ${vec.outY.toFixed(1)}px, 0)`,
              opacity: 0.88,
            },
          ],
          { duration: opts.duration, easing: opts.easing, fill: 'forwards' }
        );

        for (let i = 0; i < liveChildren.length; i += 1) {
          const child = liveChildren[i];
          if (typeof child.animate !== 'function') continue;
          const anim = child.animate(
            [
              {
                transform: `translate3d(${vec.inX.toFixed(1)}px, ${vec.inY.toFixed(1)}px, 0)`,
                opacity: 0.86,
              },
              { transform: 'translate3d(0, 0, 0)', opacity: 1 },
            ],
            {
              duration: Math.round(opts.duration * 1.04),
              easing: opts.easing,
              fill: 'none',
            }
          );
          childAnims.push(anim);
        }

        return Promise.all([
          ghostAnim.finished.catch(() => {}),
          ...childAnims.map((anim) => anim.finished.catch(() => {})),
        ]);
      })
      .finally(() => {
        if (!cancelled && activeWipes.get(el) === cleanup) {
          activeWipes.delete(el);
          ghostAnim?.cancel();
          childAnims.forEach((anim) => anim.cancel());
          ghost.remove();
          el.style.position = prevPosition;
          el.style.overflow = prevOverflow;
        }
      });
  }

  /* ------------------------------------------------------------------------
     3. animateNumber(el, from, to, formatFn, duration = 420)
        Silky rAF cubic-out numeric transition with tabular-nums, zero
        vertical clipping, and seamless mid-flight re-targeting.
     ------------------------------------------------------------------------ */
  const numberAnimations = new WeakMap();

  function inferDecimals(num) {
    const str = String(num);
    if (!str.includes('.')) return 0;
    return str.split('.')[1].length;
  }

  function animateNumber(target, from, to, formatFn, duration = 420) {
    const el = resolveSingle(target);
    if (!el) return { cancel() {} };

    const prev = numberAnimations.get(el);
    if (prev && prev.rafId) {
      window.cancelAnimationFrame(prev.rafId);
    }

    const numericTo = Number(to);
    let numericFrom = Number(from);
    if (from === null || from === undefined || Number.isNaN(numericFrom)) {
      if (prev && Number.isFinite(prev.current)) {
        numericFrom = prev.current;
      } else {
        const parsed = parseFloat(String(el.textContent || '').replace(/[^\d.-]/g, ''));
        numericFrom = Number.isFinite(parsed) ? parsed : 0;
      }
    }

    const decimals = Math.max(inferDecimals(numericFrom), inferDecimals(numericTo));
    const formatter =
      typeof formatFn === 'function'
        ? formatFn
        : (val) =>
            decimals > 0
              ? val.toLocaleString(undefined, {
                  minimumFractionDigits: decimals,
                  maximumFractionDigits: decimals,
                })
              : Math.round(val).toLocaleString();

    el.style.fontVariantNumeric = 'tabular-nums';
    el.style.fontFeatureSettings = '"tnum" 1';

    if (prefersReducedMotion() || duration <= 0 || numericFrom === numericTo || !Number.isFinite(numericTo)) {
      el.textContent = formatter(numericTo);
      numberAnimations.set(el, { rafId: 0, current: numericTo });
      return { cancel() {} };
    }

    const state = { rafId: 0, current: numericFrom, cancelled: false };
    numberAnimations.set(el, state);

    const startTime = window.performance.now();
    const totalMs = Math.max(16, Number(duration) || 420);

    function frame(now) {
      if (state.cancelled) return;
      const progress = clamp((now - startTime) / totalMs, 0, 1);
      // Cubic-out curve matching React Bits CountUp crisp deceleration
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = numericFrom + (numericTo - numericFrom) * eased;
      state.current = value;
      el.textContent = formatter(progress >= 1 ? numericTo : value);

      if (progress < 1) {
        state.rafId = window.requestAnimationFrame(frame);
      } else {
        state.rafId = 0;
        state.current = numericTo;
      }
    }

    state.rafId = window.requestAnimationFrame(frame);

    return {
      cancel() {
        state.cancelled = true;
        if (state.rafId) {
          window.cancelAnimationFrame(state.rafId);
          state.rafId = 0;
        }
      },
    };
  }

  /* ------------------------------------------------------------------------
     4. initMagnetic(selector, strength = 0.22, options = {})
        Ultra-restrained tactile micro-pull driven by a 120Hz-substepped
        2nd-order spring (React Bits Magnet + Nuyoah Desk motion-magnetic).
        Uses independent CSS `translate` so it never clashes with `:active`
        scale transforms or hover styles.
     ------------------------------------------------------------------------ */
  const magneticPool = new Set();
  const magneticState = {
    pointer: null,
    owner: null,
    rafId: 0,
    lastTime: 0,
    listenersBound: false,
  };

  function distanceToRect(rect, point, offsetX, offsetY) {
    // Reconstruct neutral center independently of current magnetic translation.
    const cx = rect.left + rect.width / 2 - offsetX;
    const cy = rect.top + rect.height / 2 - offsetY;
    const dx = point.x - cx;
    const dy = point.y - cy;
    const outside = Math.hypot(
      Math.max(0, Math.abs(dx) - rect.width / 2),
      Math.max(0, Math.abs(dy) - rect.height / 2)
    );
    return { dx, dy, outside };
  }

  function applyMagneticOffset(item) {
    const x = item.x;
    const y = item.y;
    const isZero = Math.abs(x) < 0.01 && Math.abs(y) < 0.01;
    if (supportsIndependentTranslate) {
      item.el.style.translate = isZero ? '' : `${x.toFixed(2)}px ${y.toFixed(2)}px`;
    } else {
      item.el.style.transform = isZero ? '' : `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    }
  }

  function resolveMagneticOwner() {
    let best = null;
    let bestOutside = Infinity;
    let bestCenter = Infinity;

    for (const item of magneticPool) {
      if (!item.el.isConnected || isElementDisabled(item.el) || item.pressed || prefersReducedMotion()) {
        continue;
      }
      if (!magneticState.pointer) continue;
      const rect = item.el.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      const { dx, dy, outside } = distanceToRect(rect, magneticState.pointer, item.x, item.y);
      if (outside > item.padding) continue;
      if (!item.exclusive) continue;
      const centerDist = Math.hypot(dx, dy);
      if (outside < bestOutside || (outside === bestOutside && centerDist < bestCenter)) {
        best = item;
        bestOutside = outside;
        bestCenter = centerDist;
      }
    }
    magneticState.owner = best;
  }

  function tickMagnetic(now) {
    magneticState.rafId = 0;
    const dt = magneticState.lastTime ? clamp((now - magneticState.lastTime) / 1000, 0.001, 1 / 30) : 1 / 60;
    magneticState.lastTime = now;

    const reduce = prefersReducedMotion();
    let keepRunning = false;

    for (const item of magneticPool) {
      if (!item.el.isConnected) continue;

      let targetX = 0;
      let targetY = 0;

      const blocked = reduce || item.pressed || isElementDisabled(item.el);
      if (!blocked && magneticState.pointer && (!item.exclusive || magneticState.owner === item)) {
        const rect = item.el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const { dx, dy, outside } = distanceToRect(rect, magneticState.pointer, item.x, item.y);
          if (outside <= item.padding) {
            const falloff = item.padding > 0 ? 1 - smoothstep(item.padding * 0.45, item.padding, outside) : 1;
            let tx = dx * item.strength * falloff;
            let ty = dy * item.strength * falloff;
            const mag = Math.hypot(tx, ty);
            if (mag > item.maxOffset && mag > 0) {
              tx = (tx / mag) * item.maxOffset;
              ty = (ty / mag) * item.maxOffset;
            }
            targetX = tx;
            targetY = ty;
          }
        }
      }

      if (reduce) {
        item.x = item.y = item.vx = item.vy = 0;
        applyMagneticOffset(item);
        continue;
      }

      const substeps = Math.max(1, Math.ceil(dt / (1 / 120)));
      const h = dt / substeps;
      for (let i = 0; i < substeps; i += 1) {
        const fx = item.stiffness * (targetX - item.x) - item.damping * item.vx;
        const fy = item.stiffness * (targetY - item.y) - item.damping * item.vy;
        item.vx += (fx / item.mass) * h;
        item.vy += (fy / item.mass) * h;
        item.x += item.vx * h;
        item.y += item.vy * h;
      }

      const settled =
        Math.abs(targetX - item.x) < 0.03 &&
        Math.abs(targetY - item.y) < 0.03 &&
        Math.abs(item.vx) < 0.06 &&
        Math.abs(item.vy) < 0.06;

      if (settled) {
        item.x = targetX;
        item.y = targetY;
        item.vx = 0;
        item.vy = 0;
      } else {
        keepRunning = true;
      }

      applyMagneticOffset(item);
    }

    if (keepRunning) {
      magneticState.rafId = window.requestAnimationFrame(tickMagnetic);
    } else {
      magneticState.lastTime = 0;
    }
  }

  function wakeMagnetic() {
    if (!magneticPool.size) return;
    resolveMagneticOwner();
    if (!magneticState.rafId) {
      magneticState.lastTime = window.performance.now();
      magneticState.rafId = window.requestAnimationFrame(tickMagnetic);
    }
  }

  function onMagneticPointerMove(event) {
    if (event.pointerType === 'touch') return;
    magneticState.pointer = { x: event.clientX, y: event.clientY };
    wakeMagnetic();
  }

  function onMagneticPointerClear() {
    magneticState.pointer = null;
    wakeMagnetic();
  }

  function bindMagneticGlobalListeners() {
    if (magneticState.listenersBound || !hasDOM) return;
    magneticState.listenersBound = true;
    window.addEventListener('pointermove', onMagneticPointerMove, { passive: true });
    window.addEventListener('scroll', wakeMagnetic, { passive: true, capture: true });
    window.addEventListener('blur', onMagneticPointerClear);
    document.documentElement.addEventListener('pointerleave', onMagneticPointerClear, { passive: true });
  }

  function unbindMagneticGlobalListenersIfEmpty() {
    if (magneticPool.size > 0 || !magneticState.listenersBound) return;
    magneticState.listenersBound = false;
    window.removeEventListener('pointermove', onMagneticPointerMove);
    window.removeEventListener('scroll', wakeMagnetic, true);
    window.removeEventListener('blur', onMagneticPointerClear);
    document.documentElement.removeEventListener('pointerleave', onMagneticPointerClear);
    if (magneticState.rafId) {
      window.cancelAnimationFrame(magneticState.rafId);
      magneticState.rafId = 0;
    }
    magneticState.pointer = null;
    magneticState.owner = null;
  }

  function initMagnetic(selector, strength = 0.22, options = {}) {
    const resolvedOpts =
      typeof strength === 'object' && strength !== null
        ? { strength: 0.22, ...strength }
        : { strength: Number.isFinite(Number(strength)) ? Number(strength) : 0.22, ...options };

    const cfg = {
      strength: clamp(resolvedOpts.strength, 0.02, 0.5),
      maxOffset: Number.isFinite(resolvedOpts.maxOffset) ? resolvedOpts.maxOffset : 5,
      padding: Number.isFinite(resolvedOpts.padding) ? resolvedOpts.padding : 44,
      stiffness: Number.isFinite(resolvedOpts.stiffness) ? resolvedOpts.stiffness : 190,
      damping: Number.isFinite(resolvedOpts.damping) ? resolvedOpts.damping : 20,
      mass: Number.isFinite(resolvedOpts.mass) ? resolvedOpts.mass : 1,
      exclusive: resolvedOpts.exclusive !== false,
    };

    const elements = resolveElements(selector);
    const created = [];

    for (const el of elements) {
      // Remove any existing binding on the same element first.
      for (const existing of magneticPool) {
        if (existing.el === el) {
          existing.cleanup();
          break;
        }
      }

      const item = {
        el,
        ...cfg,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        pressed: false,
        cleanup: null,
      };

      const onDown = () => {
        item.pressed = true;
        wakeMagnetic();
      };
      const onUp = () => {
        if (!item.pressed) return;
        item.pressed = false;
        wakeMagnetic();
      };

      el.addEventListener('pointerdown', onDown, { passive: true });
      window.addEventListener('pointerup', onUp, { passive: true });
      window.addEventListener('pointercancel', onUp, { passive: true });

      item.cleanup = () => {
        el.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        item.x = item.y = item.vx = item.vy = 0;
        applyMagneticOffset(item);
        magneticPool.delete(item);
        if (magneticState.owner === item) magneticState.owner = null;
      };

      magneticPool.add(item);
      created.push(item);
    }

    if (created.length) {
      bindMagneticGlobalListeners();
    }

    return {
      destroy() {
        created.forEach((item) => item.cleanup());
        unbindMagneticGlobalListenersIfEmpty();
      },
    };
  }

  /* ------------------------------------------------------------------------
     5. initHairlineSpotlight(selector, options = {})
        Ultra-restrained pointer hairline sheen adapted directly from
        React Bits SpotlightCard (smoothstep + Gaussian gradient stops,
        1px XOR-masked perimeter edge, gentle proximity spillover, zero glare).
     ------------------------------------------------------------------------ */
  const spotlightPool = new Set();
  const spotlightState = {
    pointer: { x: 0, y: 0, active: false },
    rafId: 0,
    lastTime: 0,
    listenersBound: false,
  };

  function buildSoftGradientStops(color, softness) {
    const s = clamp(softness, 0, 1);
    const core = Math.pow(1 - s, 1.5) * 0.8;
    const stop = (alpha, pos) =>
      `color-mix(in srgb, ${color} ${(alpha * 100).toFixed(1)}%, transparent) ${(pos * 100).toFixed(1)}%`;
    const parts = [stop(1, 0)];
    for (let i = 0; i <= 10; i += 1) {
      const g = core + ((1 - core) * i) / 10;
      const b = (g - core) / Math.max(0.0001, 1 - core);
      const smooth = 1 - b * b * (3 - 2 * b);
      const gauss = Math.exp(-4.6 * b * b) * (1 - Math.pow(b, 6));
      parts.push(stop(smooth + (gauss - smooth) * s, g));
    }
    return parts.join(', ');
  }

  function readSpotlightTheme(item) {
    const cs = window.getComputedStyle(item.el);
    const color = item.color || cs.getPropertyValue('--spotlight-color').trim() || '#FFFFFF';
    const edgeAlpha =
      item.edgeAlpha !== null
        ? item.edgeAlpha
        : parseFloat(cs.getPropertyValue('--spotlight-edge-alpha')) || 0.28;
    const fillAlpha =
      item.fillAlpha !== null
        ? item.fillAlpha
        : parseFloat(cs.getPropertyValue('--spotlight-fill-alpha')) || 0.05;

    if (color !== item.cachedColor) {
      item.cachedColor = color;
      item.fillStops = buildSoftGradientStops(color, item.softness);
      item.edgeStops = buildSoftGradientStops(color, 0.92);
    }
    item.resolvedEdgeAlpha = clamp(edgeAlpha, 0, 1);
    item.resolvedFillAlpha = clamp(fillAlpha, 0, 1);
  }

  function paintSpotlightItem(item) {
    const size = item.size;
    const edgeSize = size * 0.65;
    const x = item.x.toFixed(1);
    const y = item.y.toFixed(1);

    const fillGrad = `radial-gradient(circle ${size.toFixed(0)}px at ${x}px ${y}px, ${item.fillStops})`;
    const edgeGrad = `radial-gradient(circle ${edgeSize.toFixed(0)}px at ${x}px ${y}px, ${item.edgeStops})`;

    if (fillGrad !== item.lastFillGrad) {
      item.lastFillGrad = fillGrad;
      item.surfaceEl.style.background = fillGrad;
    }
    if (edgeGrad !== item.lastEdgeGrad) {
      item.lastEdgeGrad = edgeGrad;
      item.edgeEl.style.background = edgeGrad;
    }

    const fillOp = clamp(item.presence * item.resolvedFillAlpha, 0, 1);
    const edgeOp = clamp(item.presence * item.resolvedEdgeAlpha, 0, 1);
    item.surfaceEl.style.opacity = fillOp < 0.002 ? '0' : fillOp.toFixed(3);
    item.edgeEl.style.opacity = edgeOp < 0.002 ? '0' : edgeOp.toFixed(3);
  }

  function tickSpotlight(now) {
    spotlightState.rafId = 0;
    const dt = spotlightState.lastTime
      ? clamp((now - spotlightState.lastTime) / 1000, 0.001, 0.05)
      : 1 / 60;
    spotlightState.lastTime = now;

    const reduce = prefersReducedMotion();
    let keepRunning = false;

    for (const item of spotlightPool) {
      if (!item.el.isConnected || !item.visible) continue;

      if (reduce || isElementDisabled(item.el)) {
        if (item.presence !== 0) {
          item.presence = 0;
          item.surfaceEl.style.opacity = '0';
          item.edgeEl.style.opacity = '0';
        }
        continue;
      }

      readSpotlightTheme(item);

      const rect = item.el.getBoundingClientRect();
      let targetX = item.x;
      let targetY = item.y;
      let targetPresence = 0;

      if (spotlightState.pointer.active && rect.width > 0 && rect.height > 0) {
        targetX = spotlightState.pointer.x - rect.left;
        targetY = spotlightState.pointer.y - rect.top;
        const outside = Math.hypot(
          Math.max(0, -targetX, targetX - rect.width),
          Math.max(0, -targetY, targetY - rect.height)
        );
        if (outside === 0) {
          targetPresence = 1;
        } else if (item.proximity > 0 && outside < item.proximity) {
          const factor = 1 - outside / item.proximity;
          targetPresence = factor * factor;
        }
      }

      if (item.presence < 0.02 && targetPresence > 0) {
        item.x = targetX;
        item.y = targetY;
      }

      // React Bits SpotlightCard exponential smoothing constants (faster fade-in, silky fade-out)
      const posBlend =
        item.smoothing <= 0 ? 1 : 1 - Math.exp(-dt / (0.015 + item.smoothing * 0.22));
      item.x += (targetX - item.x) * posBlend;
      item.y += (targetY - item.y) * posBlend;

      const presenceTau = targetPresence > item.presence ? 0.1 : 0.3;
      const presenceBlend = 1 - Math.exp(-dt / presenceTau);
      item.presence += (targetPresence - item.presence) * presenceBlend;
      if (Math.abs(targetPresence - item.presence) < 0.002) {
        item.presence = targetPresence;
      }

      paintSpotlightItem(item);

      if (
        item.presence !== targetPresence ||
        (item.presence > 0 && (Math.abs(targetX - item.x) > 0.15 || Math.abs(targetY - item.y) > 0.15))
      ) {
        keepRunning = true;
      }
    }

    if (keepRunning) {
      spotlightState.rafId = window.requestAnimationFrame(tickSpotlight);
    } else {
      spotlightState.lastTime = 0;
    }
  }

  function wakeSpotlight() {
    if (!spotlightPool.size || prefersReducedMotion()) return;
    if (!spotlightState.rafId) {
      spotlightState.lastTime = window.performance.now();
      spotlightState.rafId = window.requestAnimationFrame(tickSpotlight);
    }
  }

  function onSpotlightMove(event) {
    if (event.pointerType === 'touch') return;
    spotlightState.pointer.x = event.clientX;
    spotlightState.pointer.y = event.clientY;
    spotlightState.pointer.active = true;
    wakeSpotlight();
  }

  function onSpotlightLeave(event) {
    if (event && event.relatedTarget) return;
    spotlightState.pointer.active = false;
    wakeSpotlight();
  }

  function onSpotlightScroll() {
    if (spotlightState.pointer.active) wakeSpotlight();
  }

  function bindSpotlightGlobalListeners() {
    if (spotlightState.listenersBound || !hasDOM) return;
    spotlightState.listenersBound = true;
    window.addEventListener('pointermove', onSpotlightMove, { passive: true });
    window.addEventListener('scroll', onSpotlightScroll, { passive: true, capture: true });
    window.addEventListener('blur', onSpotlightLeave);
    document.addEventListener('pointerout', onSpotlightLeave, { passive: true });
  }

  function unbindSpotlightGlobalListenersIfEmpty() {
    if (spotlightPool.size > 0 || !spotlightState.listenersBound) return;
    spotlightState.listenersBound = false;
    window.removeEventListener('pointermove', onSpotlightMove);
    window.removeEventListener('scroll', onSpotlightScroll, true);
    window.removeEventListener('blur', onSpotlightLeave);
    document.removeEventListener('pointerout', onSpotlightLeave);
    if (spotlightState.rafId) {
      window.cancelAnimationFrame(spotlightState.rafId);
      spotlightState.rafId = 0;
    }
    spotlightState.pointer.active = false;
  }

  function initHairlineSpotlight(selector, options = {}) {
    const cfg = {
      size: Number.isFinite(options.size) ? options.size : 240,
      proximity: Number.isFinite(options.proximity) ? options.proximity : 72,
      smoothing: Number.isFinite(options.smoothing) ? clamp(options.smoothing, 0, 1) : 0.28,
      softness: Number.isFinite(options.softness) ? clamp(options.softness, 0, 1) : 0.72,
      color: options.color || null,
      edgeAlpha: Number.isFinite(options.edgeAlpha) ? options.edgeAlpha : null,
      fillAlpha: Number.isFinite(options.fillAlpha) ? options.fillAlpha : null,
    };

    const elements = resolveElements(selector);
    const created = [];

    for (const el of elements) {
      for (const existing of spotlightPool) {
        if (existing.el === el) {
          existing.cleanup();
          break;
        }
      }

      const hadAttr = el.hasAttribute('data-rm-spotlight');
      el.setAttribute('data-rm-spotlight', '');

      const surfaceEl = document.createElement('span');
      surfaceEl.className = 'rm-spotlight-surface';
      surfaceEl.setAttribute('aria-hidden', 'true');

      const edgeEl = document.createElement('span');
      edgeEl.className = 'rm-spotlight-edge';
      edgeEl.setAttribute('aria-hidden', 'true');

      el.prepend(surfaceEl);
      el.appendChild(edgeEl);

      const item = {
        el,
        surfaceEl,
        edgeEl,
        ...cfg,
        x: 0,
        y: 0,
        presence: 0,
        visible: true,
        cachedColor: '',
        fillStops: '',
        edgeStops: '',
        lastFillGrad: '',
        lastEdgeGrad: '',
        resolvedEdgeAlpha: 0.28,
        resolvedFillAlpha: 0.05,
        observer: null,
        cleanup: null,
      };

      if (typeof window.IntersectionObserver === 'function') {
        item.observer = new window.IntersectionObserver((entries) => {
          item.visible = entries.some((entry) => entry.isIntersecting);
          if (item.visible && spotlightState.pointer.active) wakeSpotlight();
        });
        item.observer.observe(el);
      }

      item.cleanup = () => {
        item.observer?.disconnect();
        surfaceEl.remove();
        edgeEl.remove();
        if (!hadAttr) el.removeAttribute('data-rm-spotlight');
        spotlightPool.delete(item);
      };

      spotlightPool.add(item);
      created.push(item);
    }

    if (created.length) {
      bindSpotlightGlobalListeners();
    }

    return {
      destroy() {
        created.forEach((item) => item.cleanup());
        unbindSpotlightGlobalListenersIfEmpty();
      },
    };
  }

  /* ------------------------------------------------------------------------
     6. initScrollReveal(selector, options = {})
        Subtle, fast, non-distracting viewport entrance choreography.
        Clamps stagger delays and clears transform layers once settled.
     ------------------------------------------------------------------------ */
  function initScrollReveal(selector, options = {}) {
    const elements = resolveElements(selector);
    if (!elements.length) {
      return { revealAll() {}, destroy() {} };
    }

    const opts = {
      distance: Number.isFinite(options.distance) ? options.distance : 14,
      stagger: Number.isFinite(options.stagger) ? options.stagger : 45,
      maxStaggerIndex: Number.isFinite(options.maxStaggerIndex) ? options.maxStaggerIndex : 6,
      threshold: Number.isFinite(options.threshold) ? options.threshold : 0.08,
      rootMargin: options.rootMargin || '0px 0px -28px 0px',
      duration: Number.isFinite(options.duration) ? options.duration : 440,
      once: options.once !== false,
    };

    const timers = new Set();
    let observer = null;

    function finalizeNode(el) {
      el.setAttribute('data-rm-revealed', 'true');
      el.setAttribute('data-rm-reveal-done', 'true');
      el.style.removeProperty('--rm-reveal-delay');
      el.style.removeProperty('--rm-reveal-y');
    }

    function revealBatch(nodes) {
      nodes.forEach((el, index) => {
        const delayMs = Math.min(index, opts.maxStaggerIndex) * opts.stagger;
        el.style.setProperty('--rm-reveal-delay', `${delayMs}ms`);
        el.setAttribute('data-rm-revealed', 'true');

        if (opts.once) {
          observer?.unobserve(el);
          const tid = window.setTimeout(() => {
            timers.delete(tid);
            finalizeNode(el);
          }, delayMs + opts.duration + 60);
          timers.add(tid);
        }
      });
    }

    if (prefersReducedMotion() || typeof window.IntersectionObserver !== 'function') {
      elements.forEach(finalizeNode);
      return { revealAll() {}, destroy() {} };
    }

    const immediateBatch = [];
    const deferred = [];
    const viewHeight = window.innerHeight || document.documentElement.clientHeight || 900;

    for (const el of elements) {
      if (el.getAttribute('data-rm-reveal-done') === 'true') continue;
      el.style.setProperty('--rm-reveal-y', `${opts.distance}px`);
      el.setAttribute('data-rm-reveal-armed', 'true');

      const rect = el.getBoundingClientRect();
      if (rect.top < viewHeight * 0.94 && rect.bottom > 0) {
        immediateBatch.push(el);
      } else {
        deferred.push(el);
      }
    }

    if (immediateBatch.length) {
      window.requestAnimationFrame(() => revealBatch(immediateBatch));
    }

    if (deferred.length) {
      observer = new window.IntersectionObserver(
        (entries) => {
          const entering = [];
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entering.push(entry.target);
            } else if (!opts.once && entry.target.getAttribute('data-rm-revealed') === 'true') {
              entry.target.removeAttribute('data-rm-revealed');
              entry.target.removeAttribute('data-rm-reveal-done');
            }
          }
          if (entering.length) {
            revealBatch(entering);
          }
        },
        { threshold: opts.threshold, rootMargin: opts.rootMargin }
      );
      deferred.forEach((el) => observer.observe(el));
    }

    return {
      revealAll() {
        elements.forEach(finalizeNode);
        observer?.disconnect();
      },
      destroy() {
        observer?.disconnect();
        timers.forEach((id) => window.clearTimeout(id));
        timers.clear();
        elements.forEach(finalizeNode);
      },
    };
  }

  /* ------------------------------------------------------------------------
     7. flipGrid(container, updateFn, options = {})
        Smooth FLIP positional glide when filtering video walls or model
        catalogs. Matches persisting items by BOTH DOM reference AND logical
        key attributes so it works whether updateFn toggles hidden states or
        re-renders innerHTML.
     ------------------------------------------------------------------------ */
  const defaultFlipKeys = [
    'data-flip-key',
    'data-id',
    'data-model-id',
    'data-work-id',
    'data-video-id',
    'data-video-card',
    'data-card-id',
    'id',
  ];

  function readFlipKey(el, customKeyAttr) {
    if (customKeyAttr) {
      const explicit = el.getAttribute(customKeyAttr);
      if (explicit) return explicit;
    }
    for (let i = 0; i < defaultFlipKeys.length; i += 1) {
      const val = el.getAttribute(defaultFlipKeys[i]);
      if (val) return val;
    }
    return null;
  }

  function isVisibleRect(rect) {
    return rect && rect.width > 0.5 && rect.height > 0.5;
  }

  function flipGrid(containerInput, updateFn, options = {}) {
    const container = resolveSingle(containerInput);
    const runUpdate = () => Promise.resolve(typeof updateFn === 'function' ? updateFn(container) : undefined);

    if (!container || prefersReducedMotion() || typeof Element.prototype.animate !== 'function') {
      return runUpdate();
    }

    const opts = {
      itemSelector: ':scope > *',
      duration: Number.isFinite(options.duration) ? options.duration : 360,
      easing: options.easing || 'cubic-bezier(0.16, 1, 0.3, 1)',
      stagger: Number.isFinite(options.stagger) ? options.stagger : 28,
      maxStaggerIndex: Number.isFinite(options.maxStaggerIndex) ? options.maxStaggerIndex : 8,
      enterOffsetY: Number.isFinite(options.enterOffsetY) ? options.enterOffsetY : 12,
      keyAttr: options.keyAttr || null,
    };

    const queryItems = () => {
      try {
        return Array.from(container.querySelectorAll(opts.itemSelector));
      } catch (_err) {
        return Array.from(container.children);
      }
    };

    // Cancel any existing FLIP animations on children before measuring First rects.
    const beforeItems = queryItems();
    const firstByEl = new Map();
    const firstByKey = new Map();

    for (const item of beforeItems) {
      if (item.__rmFlipAnim) {
        item.__rmFlipAnim.cancel();
        item.__rmFlipAnim = null;
      }
      if (item.hidden || window.getComputedStyle(item).display === 'none') continue;
      const rect = item.getBoundingClientRect();
      if (!isVisibleRect(rect)) continue;
      firstByEl.set(item, rect);
      const key = readFlipKey(item, opts.keyAttr);
      if (key && !firstByKey.has(key)) {
        firstByKey.set(key, rect);
      }
    }

    return runUpdate().then(() => {
      const afterItems = queryItems();
      const animations = [];
      let enterIndex = 0;

      for (const item of afterItems) {
        if (item.hidden || window.getComputedStyle(item).display === 'none') continue;
        const lastRect = item.getBoundingClientRect();
        if (!isVisibleRect(lastRect)) continue;

        const key = readFlipKey(item, opts.keyAttr);
        const firstRect = firstByEl.get(item) || (key ? firstByKey.get(key) : null);

        if (firstRect) {
          const dx = firstRect.left - lastRect.left;
          const dy = firstRect.top - lastRect.top;
          if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
            const anim = item.animate(
              [
                { transform: `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)` },
                { transform: 'translate3d(0, 0, 0)' },
              ],
              { duration: opts.duration, easing: opts.easing, fill: 'none' }
            );
            item.__rmFlipAnim = anim;
            animations.push(
              anim.finished
                .catch(() => {})
                .finally(() => {
                  if (item.__rmFlipAnim === anim) item.__rmFlipAnim = null;
                })
            );
          }
        } else {
          // Newly visible item glides in with tight clamped stagger
          const delay = Math.min(enterIndex, opts.maxStaggerIndex) * opts.stagger;
          enterIndex += 1;
          const anim = item.animate(
            [
              {
                opacity: 0,
                transform: `translate3d(0, ${opts.enterOffsetY}px, 0) scale(0.985)`,
              },
              { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
            ],
            {
              duration: Math.round(opts.duration * 0.92),
              delay,
              easing: opts.easing,
              fill: 'backwards',
            }
          );
          item.__rmFlipAnim = anim;
          animations.push(
            anim.finished
              .catch(() => {})
              .finally(() => {
                if (item.__rmFlipAnim === anim) item.__rmFlipAnim = null;
              })
          );
        }
      }

      return Promise.all(animations);
    });
  }

  /* ------------------------------------------------------------------------
     Expose Public Namespace
     ------------------------------------------------------------------------ */
  const RenoiseMotion = {
    version: '2.0.0',
    prefersReducedMotion,
    initSlidingTabs,
    wipeSwap,
    animateNumber,
    initMagnetic,
    initHairlineSpotlight,
    initScrollReveal,
    flipGrid,
  };

  if (globalScope) {
    globalScope.RenoiseMotion = RenoiseMotion;
  }
})(typeof window !== 'undefined' ? window : globalThis);
