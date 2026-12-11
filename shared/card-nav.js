/* ==========================================================================
   Renoise v2 — Card Nav Engine (卡片导航)
   Zero-dependency vanilla ES6 port of local React Bits `components/card-nav`.

   Source parity audited from:
   - /Users/duomi/Library/Application Support/Nuyoah Desk/ui-lab-previews/
     react-bits/assets/v1/entry-components-card-nav-6FCMRWXP.js

   Exposed globally on `window.RenoiseCardNav`:
   - DEFAULTS
   - PRESETS
   - create(container, options) -> {
       element,
       open(),
       close(),
       toggle(),
       isOpen(),
       setOptions(patch),
       getOptions(),
       destroy()
     }
   ========================================================================== */

(function attachRenoiseCardNav(globalScope) {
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
  const NARROW_BREAKPOINT = 560;
  const INTRO_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

  const THEME_TOKENS = {
    dark: {
      '--cn-panel': 'rgba(26, 30, 42, 0.78)',
      '--cn-solid': '#1a1e2a',
      '--cn-edge': 'rgba(255, 255, 255, 0.09)',
      '--cn-highlight': 'rgba(255, 255, 255, 0.08)',
      '--cn-shadow': '0 24px 48px -20px rgba(0, 0, 0, 0.8), 0 6px 16px -8px rgba(0, 0, 0, 0.5)',
      '--cn-text': '#f4f4f5',
      '--cn-muted': 'rgba(244, 244, 245, 0.58)',
      '--cn-hover': 'rgba(255, 255, 255, 0.06)',
      '--cn-ring': 'rgba(244, 244, 245, 0.55)',
      '--cn-tile': 'linear-gradient(180deg, #252b3b 0%, #1c212e 100%)',
      '--cn-tile-rim':
        'inset 0 0 0 1px rgba(255, 255, 255, 0.07), inset 0 1px 0 rgba(255, 255, 255, 0.10), 0 4px 10px -4px rgba(0, 0, 0, 0.55)',
      '--cn-cta': 'linear-gradient(180deg, #ffffff 0%, #ebebf0 100%)',
      '--cn-cta-ink': '#121016',
      '--cn-cta-shadow': 'inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 6px 16px -6px rgba(0, 0, 0, 0.55)',
      '--cn-cta-hover': 'brightness(0.94)',
    },
    light: {
      '--cn-panel': 'rgba(250, 251, 253, 0.86)',
      '--cn-solid': '#f8f9fb',
      '--cn-edge': 'rgba(24, 24, 27, 0.08)',
      '--cn-highlight': 'rgba(255, 255, 255, 0.96)',
      '--cn-shadow': '0 24px 48px -24px rgba(24, 24, 27, 0.24), 0 6px 16px -10px rgba(24, 24, 27, 0.12)',
      '--cn-text': '#18181b',
      '--cn-muted': 'rgba(24, 24, 27, 0.56)',
      '--cn-hover': 'rgba(24, 24, 27, 0.05)',
      '--cn-ring': 'rgba(24, 24, 27, 0.45)',
      '--cn-tile': 'linear-gradient(180deg, #ffffff 0%, #f6f7fa 100%)',
      '--cn-tile-rim':
        'inset 0 0 0 1px rgba(24, 24, 27, 0.075), inset 0 1px 0 rgba(255, 255, 255, 1), 0 4px 10px -5px rgba(24, 24, 27, 0.16)',
      '--cn-cta': 'linear-gradient(180deg, #2c2c31 0%, #18181b 100%)',
      '--cn-cta-ink': '#ffffff',
      '--cn-cta-shadow': 'inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 6px 14px -6px rgba(24, 24, 27, 0.4)',
      '--cn-cta-hover': 'brightness(1.2)',
    },
  };

  const PRESETS = Object.freeze({
    classic: Object.freeze({}),
    accent: Object.freeze({ accentColor: '#e04526', accentCard: true }),
    unfold: Object.freeze({ cardEffect: 'unfold', stagger: 0.16, bounce: 0.1 }),
    hover: Object.freeze({ openOn: 'hover' }),
    solid: Object.freeze({ surface: 'solid', cardEffect: 'fade', menuLabel: false, bounce: 0 }),
  });

  const DEFAULT_ITEMS = Object.freeze([
    {
      label: 'About',
      description: 'The people and the story behind the studio.',
      links: [
        { label: 'Company', href: '#' },
        { label: 'Careers', href: '#' },
      ],
    },
    {
      label: 'Projects',
      description: 'Selected work from the last few years.',
      links: [
        { label: 'Featured', href: '#' },
        { label: 'Case studies', href: '#' },
      ],
    },
    {
      label: 'Contact',
      description: 'Say hello, we read everything.',
      links: [
        { label: 'Email', href: '#' },
        { label: 'LinkedIn', href: '#' },
      ],
    },
  ]);

  const DEFAULTS = Object.freeze({
    preset: 'classic',
    items: DEFAULT_ITEMS,
    logo: null,
    logoAlt: 'Logo',
    logoHref: '#',
    leftExtra: null,
    rightExtra: null,
    cta: null,
    showCta: true,
    theme: 'dark',
    surface: 'glass',
    openOn: 'click',
    cardEffect: 'rise',
    stagger: 0.12,
    bounce: 0.2,
    speed: 1,
    cardHeight: 176,
    maxWidth: 800,
    accentColor: '',
    accentCard: false,
    menuLabel: true,
    menuOpenText: '菜单',
    menuCloseText: '关闭',
    descriptions: true,
    intro: true,
    defaultOpen: false,
    onOpenChange: null,
    onLinkClick: null,
    ariaLabel: 'Main',
    className: '',
  });

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function contrastInk(hexColor, threshold = 0.36) {
    const raw = String(hexColor || '').trim().replace('#', '');
    if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(raw)) return null;
    const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
    const lin = (offset) => {
      const s = parseInt(full.slice(offset, offset + 2), 16) / 255;
      return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    const lum = 0.2126 * lin(0) + 0.7152 * lin(2) + 0.0722 * lin(4);
    return lum > threshold ? '#121016' : '#ffffff';
  }

  function resolveElement(input) {
    if (!hasDOM || !input) return null;
    if (typeof input === 'string') return document.querySelector(input);
    return input instanceof Element ? input : null;
  }

  function isImageUrl(str) {
    if (typeof str !== 'string') return false;
    const trimmed = str.trim();
    if (!trimmed || trimmed.startsWith('<')) return false;
    return /^(https?:\/\/|data:image\/|\.{0,2}\/)/i.test(trimmed) || /\.(svg|png|jpe?g|webp|gif|avif)(\?.*)?$/i.test(trimmed);
  }

  function mountSlotContent(slotEl, content) {
    slotEl.innerHTML = '';
    if (!content) return;
    if (typeof content === 'function') {
      const produced = content();
      if (produced) mountSlotContent(slotEl, produced);
      return;
    }
    if (content instanceof Element || (typeof Node !== 'undefined' && content instanceof Node)) {
      slotEl.appendChild(content);
      return;
    }
    if (typeof content === 'string') {
      slotEl.innerHTML = content;
    }
  }

  function makeArrowSvg(className) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', className);
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    const p1 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p1.setAttribute('d', 'M7 17L17 7');
    const p2 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p2.setAttribute('d', 'M8 7h9v9');
    svg.append(p1, p2);
    return svg;
  }

  function sanitizeOptions(raw, fallback) {
    const base = fallback || DEFAULTS;
    const presetKey = raw && typeof raw.preset === 'string' && PRESETS[raw.preset] ? raw.preset : null;
    const presetPatch = presetKey && (!fallback || raw.preset !== fallback.preset) ? PRESETS[presetKey] : null;
    const m = { ...base, ...(presetPatch || {}), ...(raw || {}) };
    return {
      preset: typeof m.preset === 'string' && PRESETS[m.preset] ? m.preset : 'classic',
      items: Array.isArray(m.items) && m.items.length ? m.items : DEFAULT_ITEMS,
      logo: m.logo !== undefined ? m.logo : null,
      logoAlt: typeof m.logoAlt === 'string' ? m.logoAlt : 'Logo',
      logoHref: typeof m.logoHref === 'string' && m.logoHref ? m.logoHref : '#',
      leftExtra: m.leftExtra !== undefined ? m.leftExtra : null,
      rightExtra: m.rightExtra !== undefined ? m.rightExtra : null,
      cta: m.cta && typeof m.cta === 'object' ? { ...m.cta } : null,
      showCta: m.showCta !== false,
      theme: m.theme === 'light' ? 'light' : 'dark',
      surface: m.surface === 'solid' ? 'solid' : 'glass',
      openOn: m.openOn === 'hover' ? 'hover' : 'click',
      cardEffect: m.cardEffect === 'unfold' || m.cardEffect === 'fade' ? m.cardEffect : 'rise',
      stagger: clamp(Number.isFinite(Number(m.stagger)) ? Number(m.stagger) : 0.12, 0, 0.3),
      bounce: clamp(Number.isFinite(Number(m.bounce)) ? Number(m.bounce) : 0.2, 0, 1),
      speed: clamp(Number.isFinite(Number(m.speed)) ? Number(m.speed) : 1, 0.2, 3),
      cardHeight: clamp(Number.isFinite(Number(m.cardHeight)) ? Number(m.cardHeight) : 176, 80, 420),
      maxWidth:
        typeof m.maxWidth === 'string' && !Number.isFinite(Number(m.maxWidth)) && m.maxWidth.trim()
          ? m.maxWidth.trim()
          : clamp(Number.isFinite(Number(m.maxWidth)) ? Number(m.maxWidth) : 800, 320, 1600),
      accentColor: typeof m.accentColor === 'string' ? m.accentColor.trim() : '',
      accentCard: Boolean(m.accentCard),
      menuLabel: m.menuLabel !== false,
      menuOpenText: typeof m.menuOpenText === 'string' && m.menuOpenText ? m.menuOpenText : '菜单',
      menuCloseText: typeof m.menuCloseText === 'string' && m.menuCloseText ? m.menuCloseText : '关闭',
      descriptions: m.descriptions !== false,
      intro: m.intro !== false,
      defaultOpen: Boolean(m.defaultOpen),
      onOpenChange: typeof m.onOpenChange === 'function' ? m.onOpenChange : null,
      onLinkClick: typeof m.onLinkClick === 'function' ? m.onLinkClick : null,
      ariaLabel: typeof m.ariaLabel === 'string' && m.ariaLabel ? m.ariaLabel : 'Main',
      className: typeof m.className === 'string' ? m.className : '',
    };
  }

  function create(containerInput, initialOptions = {}) {
    const host = resolveElement(containerInput);
    if (!host) {
      return {
        element: null,
        open() {},
        close() {},
        toggle() {},
        isOpen: () => false,
        setOptions() {},
        getOptions: () => ({ ...DEFAULTS }),
        destroy() {},
      };
    }

    const contentId = `card-nav-content-${uidCounter++}`;
    let opts = sanitizeOptions(initialOptions, DEFAULTS);
    let alive = true;
    let isOpen = Boolean(opts.defaultOpen);
    let isShown = isOpen;
    let isNarrow = false;
    let hoverCloseTimer = 0;

    /* --- Build Core Shell --- */
    const root = document.createElement('div');
    const panel = document.createElement('nav');
    panel.className = 'card-nav__panel';

    const bar = document.createElement('div');
    bar.className = 'card-nav__bar';

    const leftGroup = document.createElement('div');
    leftGroup.className = 'card-nav__left';

    const menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.className = 'card-nav__menu';
    menuBtn.setAttribute('aria-controls', contentId);

    const burger = document.createElement('span');
    burger.className = 'card-nav__burger';
    burger.setAttribute('aria-hidden', 'true');
    const lineTop = document.createElement('span');
    lineTop.className = 'card-nav__line card-nav__line--top';
    const lineBottom = document.createElement('span');
    lineBottom.className = 'card-nav__line card-nav__line--bottom';
    burger.append(lineTop, lineBottom);

    const menuLabelWrap = document.createElement('span');
    menuLabelWrap.className = 'card-nav__menu-label';
    const openWord = document.createElement('span');
    openWord.className = 'card-nav__word card-nav__word--open';
    const closeWord = document.createElement('span');
    closeWord.className = 'card-nav__word card-nav__word--close';
    menuLabelWrap.append(openWord, closeWord);
    menuBtn.append(burger, menuLabelWrap);

    const leftSlot = document.createElement('div');
    leftSlot.className = 'card-nav__slot card-nav__slot--left';
    leftGroup.append(menuBtn, leftSlot);

    const logoLink = document.createElement('a');
    logoLink.className = 'card-nav__logo';

    const rightGroup = document.createElement('div');
    rightGroup.className = 'card-nav__right';
    const rightSlot = document.createElement('div');
    rightSlot.className = 'card-nav__slot card-nav__slot--right';
    const ctaSlotBar = document.createElement('span');
    ctaSlotBar.className = 'card-nav__cta-slot';
    rightGroup.append(rightSlot, ctaSlotBar);

    bar.append(leftGroup, logoLink, rightGroup);

    const content = document.createElement('div');
    content.id = contentId;
    content.className = 'card-nav__content';

    const cardsWrap = document.createElement('div');
    cardsWrap.className = 'card-nav__cards';

    const footerCtaWrap = document.createElement('div');
    footerCtaWrap.className = 'card-nav__footer-cta';

    content.append(cardsWrap, footerCtaWrap);

    const rim = document.createElement('span');
    rim.className = 'card-nav__rim';
    rim.setAttribute('aria-hidden', 'true');

    panel.append(bar, content, rim);
    root.appendChild(panel);
    host.innerHTML = '';
    host.appendChild(root);

    let animatedNodes = [];
    let focusableMenuLinks = [];

    /* --- 240Hz Spring State --- */
    const spring = {
      p: isOpen ? 1 : 0,
      v: 0,
      height: 0,
      bar: 60,
      raf: 0,
      last: 0,
    };

    function createActionEl(cfg, wide) {
      const node = cfg.href ? document.createElement('a') : document.createElement('button');
      if (cfg.href) {
        node.href = cfg.href;
        if (cfg.target) node.target = cfg.target;
        if (cfg.rel) node.rel = cfg.rel;
      } else {
        node.type = 'button';
      }
      node.className = wide ? 'card-nav__cta card-nav__cta--wide' : 'card-nav__cta';
      node.textContent = cfg.label || '';
      if (cfg.ariaLabel) node.setAttribute('aria-label', cfg.ariaLabel);
      node.addEventListener('click', (event) => {
        if (typeof cfg.onClick === 'function') cfg.onClick(event);
        if (wide) setOpenState(false);
      });
      return node;
    }

    function syncMenuAccessibility() {
      root.className = `card-nav${opts.className ? ` ${opts.className}` : ''}`;
      if (isOpen) root.setAttribute('data-open', '');
      else root.removeAttribute('data-open');

      if (isShown || isOpen) root.setAttribute('data-shown', '');
      else root.removeAttribute('data-shown');

      if (isNarrow) root.setAttribute('data-narrow', '');
      else root.removeAttribute('data-narrow');

      panel.setAttribute('aria-label', opts.ariaLabel);
      menuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (opts.menuLabel) {
        menuBtn.removeAttribute('data-icon-only');
        menuBtn.removeAttribute('aria-label');
        menuLabelWrap.style.display = '';
      } else {
        menuBtn.setAttribute('data-icon-only', '');
        menuBtn.setAttribute('aria-label', isOpen ? opts.menuCloseText : opts.menuOpenText);
        menuLabelWrap.style.display = 'none';
      }
      openWord.textContent = opts.menuOpenText;
      closeWord.textContent = opts.menuCloseText;
      openWord.setAttribute('aria-hidden', isOpen ? 'true' : 'false');
      closeWord.setAttribute('aria-hidden', isOpen ? 'false' : 'true');

      content.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
      content.inert = !isOpen;
      if (!isOpen) content.setAttribute('inert', '');
      else content.removeAttribute('inert');

      for (let i = 0; i < focusableMenuLinks.length; i += 1) {
        const lnk = focusableMenuLinks[i];
        if (isOpen) lnk.removeAttribute('tabindex');
        else lnk.setAttribute('tabindex', '-1');
      }
    }

    function applyThemeAndVars() {
      const tokens = THEME_TOKENS[opts.theme] || THEME_TOKENS.dark;
      for (const [k, v] of Object.entries(tokens)) {
        root.style.setProperty(k, v);
      }

      root.style.setProperty('--cn-max', typeof opts.maxWidth === 'number' ? `${opts.maxWidth}px` : String(opts.maxWidth));
      root.style.setProperty('--cn-bar', '60px');
      root.style.setProperty('--cn-inset', '8px');
      root.style.setProperty('--cn-gap', '8px');
      root.style.setProperty('--cn-radius', '18px');
      root.style.setProperty('--cn-logo', '24px');
      root.style.setProperty('--cn-card', `${opts.cardHeight}px`);

      if (opts.surface === 'solid') {
        root.style.setProperty('--cn-panel', tokens['--cn-solid']);
        root.style.setProperty('--cn-blur', 'none');
      } else {
        root.style.setProperty('--cn-blur', 'blur(20px) saturate(1.6)');
      }

      if (opts.accentColor) {
        root.style.setProperty('--cn-cta', opts.accentColor);
        root.style.setProperty('--cn-cta-ink', contrastInk(opts.accentColor, 0.36) || '#ffffff');
        root.style.setProperty('--cn-cta-shadow', 'inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 6px 16px -6px rgba(0, 0, 0, 0.45)');
        root.style.setProperty('--cn-cta-hover', 'brightness(1.08)');
      }
    }

    function renderLogo() {
      logoLink.href = opts.logoHref;
      logoLink.setAttribute('aria-label', opts.logoAlt);
      logoLink.innerHTML = '';
      if (!opts.logo) {
        logoLink.style.display = 'none';
        return;
      }
      logoLink.style.display = '';
      if (typeof opts.logo === 'string') {
        if (isImageUrl(opts.logo)) {
          const img = document.createElement('img');
          img.src = opts.logo;
          img.alt = '';
          img.draggable = false;
          logoLink.appendChild(img);
        } else {
          logoLink.innerHTML = opts.logo;
        }
      } else if (opts.logo instanceof Element || (typeof Node !== 'undefined' && opts.logo instanceof Node)) {
        logoLink.appendChild(opts.logo);
      }
    }

    function renderCta() {
      ctaSlotBar.innerHTML = '';
      footerCtaWrap.innerHTML = '';
      const hasCta = Boolean(opts.showCta && opts.cta && opts.cta.label);
      if (!hasCta) {
        ctaSlotBar.style.display = 'none';
        footerCtaWrap.hidden = true;
        return null;
      }
      if (isNarrow) {
        ctaSlotBar.style.display = 'none';
        footerCtaWrap.hidden = false;
        const wideBtn = createActionEl(opts.cta, true);
        footerCtaWrap.appendChild(wideBtn);
        return wideBtn;
      }
      ctaSlotBar.style.display = '';
      footerCtaWrap.hidden = true;
      ctaSlotBar.appendChild(createActionEl(opts.cta, false));
      return null;
    }

    function renderCards() {
      cardsWrap.innerHTML = '';
      animatedNodes = [];
      focusableMenuLinks = [];

      const fallbackAccent = opts.accentColor || (opts.theme === 'light' ? '#18181b' : '#f4f4f5');

      opts.items.forEach((rawItem, idx) => {
        const item = rawItem || {};
        const card = document.createElement('div');
        card.className = 'card-nav__card';

        const tintBg = item.bgColor || (opts.accentCard && idx === 0 ? fallbackAccent : '');
        if (tintBg) {
          card.setAttribute('data-tinted', '');
          card.style.background = tintBg;
          card.style.color = item.textColor || contrastInk(tintBg, 0.5) || '#ffffff';
        }

        const head = document.createElement('div');
        head.className = 'card-nav__card-head';
        const lbl = document.createElement('span');
        lbl.className = 'card-nav__label';
        lbl.textContent = item.label || '';
        head.appendChild(lbl);

        if (opts.descriptions && item.description) {
          const desc = document.createElement('p');
          desc.className = 'card-nav__description';
          desc.textContent = item.description;
          head.appendChild(desc);
        }

        const ul = document.createElement('ul');
        ul.className = 'card-nav__links';
        const links = Array.isArray(item.links) ? item.links : [];

        links.forEach((lnk) => {
          if (!lnk) return;
          const li = document.createElement('li');
          const el = lnk.href ? document.createElement('a') : document.createElement('button');
          if (lnk.href) {
            el.href = lnk.href;
            if (lnk.target) el.target = lnk.target;
            if (lnk.rel) el.rel = lnk.rel;
          } else {
            el.type = 'button';
          }
          el.className = 'card-nav__link';
          if (lnk.ariaLabel) el.setAttribute('aria-label', lnk.ariaLabel);

          const arrowWrap = document.createElement('span');
          arrowWrap.className = 'card-nav__arrow';
          arrowWrap.setAttribute('aria-hidden', 'true');
          arrowWrap.append(
            makeArrowSvg('card-nav__arrow-icon card-nav__arrow-icon--out'),
            makeArrowSvg('card-nav__arrow-icon card-nav__arrow-icon--in')
          );

          const textSpan = document.createElement('span');
          textSpan.className = 'card-nav__link-label';
          textSpan.textContent = lnk.label || '';
          el.append(arrowWrap, textSpan);

          if (lnk.badge) {
            const badge = document.createElement('span');
            badge.className = 'card-nav__link-badge';
            badge.textContent = String(lnk.badge);
            el.appendChild(badge);
          }
          if (lnk.meta) {
            const meta = document.createElement('span');
            meta.className = 'card-nav__link-meta';
            meta.textContent = String(lnk.meta);
            el.appendChild(meta);
          }

          el.addEventListener('click', (event) => {
            if (typeof lnk.onClick === 'function') lnk.onClick(event, lnk, item);
            if (typeof opts.onLinkClick === 'function') opts.onLinkClick(lnk, item, event);
            setOpenState(false);
          });

          focusableMenuLinks.push(el);
          li.appendChild(el);
          ul.appendChild(li);
        });

        card.append(head, ul);
        cardsWrap.appendChild(card);
        animatedNodes.push(card);
      });

      const wideCta = renderCta();
      if (wideCta) {
        focusableMenuLinks.push(wideCta);
        animatedNodes.push(footerCtaWrap);
      }

      syncMenuAccessibility();
    }

    function measureHeight() {
      const h = content.offsetHeight || content.scrollHeight || opts.cardHeight + 16;
      spring.height = h;
    }

    function paintFrame() {
      const barH = parseFloat(
        typeof window.getComputedStyle === 'function' ? window.getComputedStyle(panel).getPropertyValue('--cn-bar') : '60'
      );
      spring.bar = Number.isFinite(barH) && barH > 0 ? barH : 60;
      panel.style.height = `${(spring.bar + Math.max(0, spring.p) * spring.height).toFixed(2)}px`;

      const count = animatedNodes.length;
      const effStagger = count > 1 ? Math.min(opts.stagger, 0.7 / (count - 1)) : 0;
      const span = Math.max(0.05, 1 - effStagger * (count - 1));

      for (let i = 0; i < count; i += 1) {
        const node = animatedNodes[i];
        const raw = clamp((spring.p - i * effStagger) / span, 0, 1);
        const eased = easeOutCubic(raw);

        if (opts.cardEffect === 'unfold') {
          node.style.transform = `translateY(${((1 - eased) * -10).toFixed(2)}px) rotateX(${((1 - eased) * -72).toFixed(2)}deg)`;
          node.style.opacity = clamp(raw * 1.8, 0, 1).toFixed(3);
          node.style.filter = '';
        } else if (opts.cardEffect === 'fade') {
          node.style.transform = `translateY(${((1 - eased) * 6).toFixed(2)}px)`;
          node.style.opacity = eased.toFixed(3);
          node.style.filter = eased < 0.999 ? `blur(${((1 - eased) * 6).toFixed(2)}px)` : '';
        } else {
          node.style.transform = `translateY(${((1 - eased) * 26).toFixed(2)}px) scale(${(0.97 + 0.03 * eased).toFixed(4)})`;
          node.style.opacity = eased.toFixed(3);
          node.style.filter = '';
        }
      }
    }

    function tick(now) {
      spring.raf = 0;
      if (!alive) return;

      const dt = spring.last ? Math.min(0.05, (now - spring.last) / 1000) : 1 / 60;
      spring.last = now;
      const target = isOpen ? 1 : 0;

      if (prefersReducedMotion()) {
        spring.p = target;
        spring.v = 0;
      } else {
        const stiffness = 160 * opts.speed * opts.speed;
        const dampingRatio = isOpen ? 1 - 0.68 * opts.bounce : 1;
        const omega = Math.sqrt(stiffness);
        const substeps = Math.max(1, Math.ceil(dt / (1 / 240)));
        const h = dt / substeps;
        for (let s = 0; s < substeps; s += 1) {
          spring.v += (-stiffness * (spring.p - target) - 2 * dampingRatio * omega * spring.v) * h;
          spring.p += spring.v * h;
        }
      }

      const settled = Math.abs(spring.p - target) < 5e-4 && Math.abs(spring.v) < 0.002;
      if (settled) {
        spring.p = target;
        spring.v = 0;
      }

      paintFrame();

      if (settled && target === 0) {
        isShown = false;
        syncMenuAccessibility();
      }

      if (!settled && alive) {
        spring.raf = window.requestAnimationFrame(tick);
      } else {
        spring.last = 0;
      }
    }

    function wake() {
      if (!alive || spring.raf) return;
      spring.last = 0;
      spring.raf = window.requestAnimationFrame(tick);
    }

    function onDocumentPointerDown(event) {
      if (!isOpen) return;
      const target = event.target;
      if (target && typeof root.contains === 'function' && root.contains(target)) return;
      setOpenState(false);
    }

    function onDocumentKeyDown(event) {
      if (!isOpen || event.key !== 'Escape') return;
      event.preventDefault();
      setOpenState(false);
      if (typeof menuBtn.focus === 'function') menuBtn.focus();
    }

    function bindOpenDocListeners(active) {
      if (active) {
        document.addEventListener('pointerdown', onDocumentPointerDown);
        document.addEventListener('keydown', onDocumentKeyDown);
      } else {
        document.removeEventListener('pointerdown', onDocumentPointerDown);
        document.removeEventListener('keydown', onDocumentKeyDown);
      }
    }

    function setOpenState(next, silent = false) {
      const target = Boolean(next);
      if (target === isOpen) return;
      isOpen = target;
      if (isOpen) isShown = true;
      bindOpenDocListeners(isOpen);
      syncMenuAccessibility();
      measureHeight();
      wake();
      if (!silent && opts.onOpenChange) {
        opts.onOpenChange(isOpen);
      }
    }

    function onMenuClick() {
      setOpenState(!isOpen);
    }

    function onPointerEnter(event) {
      if (opts.openOn !== 'hover' || event.pointerType === 'touch') return;
      window.clearTimeout(hoverCloseTimer);
      setOpenState(true);
    }

    function onPointerLeave(event) {
      if (opts.openOn !== 'hover' || event.pointerType === 'touch') return;
      window.clearTimeout(hoverCloseTimer);
      hoverCloseTimer = window.setTimeout(() => setOpenState(false), 160);
    }

    function checkNarrow() {
      const w = root.offsetWidth || host.clientWidth || opts.maxWidth;
      const nextNarrow = w > 0 && w < NARROW_BREAKPOINT;
      if (nextNarrow !== isNarrow) {
        isNarrow = nextNarrow;
        renderCards();
        measureHeight();
        paintFrame();
      }
    }

    /* --- Initial Render & Mount --- */
    applyThemeAndVars();
    renderLogo();
    mountSlotContent(leftSlot, opts.leftExtra);
    mountSlotContent(rightSlot, opts.rightExtra);
    const initW = root.offsetWidth || host.clientWidth || opts.maxWidth;
    isNarrow = initW > 0 && initW < NARROW_BREAKPOINT;
    renderCards();
    measureHeight();
    paintFrame();
    if (isOpen) bindOpenDocListeners(true);

    menuBtn.addEventListener('click', onMenuClick);
    root.addEventListener('pointerenter', onPointerEnter);
    root.addEventListener('pointerleave', onPointerLeave);

    let rootRO = null;
    let contentRO = null;
    if (typeof window.ResizeObserver === 'function') {
      rootRO = new window.ResizeObserver(checkNarrow);
      rootRO.observe(root);
      contentRO = new window.ResizeObserver(() => {
        measureHeight();
        paintFrame();
      });
      contentRO.observe(content);
    }

    // Center-outward mount intro choreography (exact upstream parity)
    if (opts.intro && !prefersReducedMotion() && typeof panel.animate === 'function') {
      const pw = panel.offsetWidth || opts.maxWidth;
      const ph = panel.offsetHeight || 60;
      const rad = 18;
      panel.animate(
        [
          { clipPath: `inset(0px ${Math.max(0, (pw - ph) / 2)}px round ${ph / 2}px)`, opacity: 0 },
          { clipPath: `inset(0px 0px round ${rad}px)`, opacity: 1 },
        ],
        { duration: 820, easing: INTRO_EASE, fill: 'backwards' }
      );
      Array.from(bar.children).forEach((child, idx) => {
        if (typeof child.animate === 'function') {
          child.animate(
            [
              { opacity: 0, transform: 'translateY(8px)' },
              { opacity: 1, transform: 'translateY(0)' },
            ],
            { duration: 560, delay: 220 + idx * 70, easing: INTRO_EASE, fill: 'backwards' }
          );
        }
      });
    }

    return {
      element: root,

      open() {
        setOpenState(true);
      },

      close() {
        setOpenState(false);
      },

      toggle() {
        setOpenState(!isOpen);
      },

      isOpen() {
        return isOpen;
      },

      setOptions(patch = {}) {
        if (!alive || !patch || typeof patch !== 'object') return;
        const prev = opts;
        opts = sanitizeOptions(patch, opts);
        applyThemeAndVars();

        if (
          Object.prototype.hasOwnProperty.call(patch, 'logo') ||
          Object.prototype.hasOwnProperty.call(patch, 'logoAlt') ||
          Object.prototype.hasOwnProperty.call(patch, 'logoHref')
        ) {
          renderLogo();
        }
        if (Object.prototype.hasOwnProperty.call(patch, 'leftExtra')) {
          mountSlotContent(leftSlot, opts.leftExtra);
        }
        if (Object.prototype.hasOwnProperty.call(patch, 'rightExtra')) {
          mountSlotContent(rightSlot, opts.rightExtra);
        }

        const rebuildCards =
          Object.prototype.hasOwnProperty.call(patch, 'items') ||
          Object.prototype.hasOwnProperty.call(patch, 'cta') ||
          Object.prototype.hasOwnProperty.call(patch, 'showCta') ||
          Object.prototype.hasOwnProperty.call(patch, 'descriptions') ||
          Object.prototype.hasOwnProperty.call(patch, 'accentCard') ||
          Object.prototype.hasOwnProperty.call(patch, 'accentColor') ||
          opts.theme !== prev.theme;

        if (rebuildCards) {
          renderCards();
        } else {
          syncMenuAccessibility();
        }

        measureHeight();
        paintFrame();
      },

      getOptions() {
        return {
          preset: opts.preset,
          theme: opts.theme,
          surface: opts.surface,
          openOn: opts.openOn,
          cardEffect: opts.cardEffect,
          stagger: opts.stagger,
          bounce: opts.bounce,
          speed: opts.speed,
          cardHeight: opts.cardHeight,
          maxWidth: opts.maxWidth,
          accentColor: opts.accentColor,
          accentCard: opts.accentCard,
          menuLabel: opts.menuLabel,
          menuOpenText: opts.menuOpenText,
          menuCloseText: opts.menuCloseText,
          descriptions: opts.descriptions,
          showCta: opts.showCta,
          intro: opts.intro,
        };
      },

      destroy() {
        if (!alive) return;
        alive = false;
        window.clearTimeout(hoverCloseTimer);
        if (spring.raf) {
          window.cancelAnimationFrame(spring.raf);
          spring.raf = 0;
        }
        bindOpenDocListeners(false);
        rootRO?.disconnect();
        contentRO?.disconnect();
        menuBtn.removeEventListener('click', onMenuClick);
        root.removeEventListener('pointerenter', onPointerEnter);
        root.removeEventListener('pointerleave', onPointerLeave);
        root.remove();
      },
    };
  }

  /* ========================================================================
     Shared Dual-Arrow Helper + Topbar Card-Dropdown Group Controller
     ======================================================================== */
  function createArrowIcon() {
    const wrap = document.createElement('span');
    wrap.className = 'cn-link-arrow';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.append(
      makeArrowSvg('cn-link-arrow__icon cn-link-arrow__icon--out'),
      makeArrowSvg('cn-link-arrow__icon cn-link-arrow__icon--in')
    );
    return wrap;
  }

  function applyCardRevealStyle(nodes, progress, effect, stagger) {
    const count = nodes.length;
    if (!count) return;
    const effStagger = count > 1 ? Math.min(stagger, 0.7 / (count - 1)) : 0;
    const span = Math.max(0.05, 1 - effStagger * (count - 1));

    for (let i = 0; i < count; i += 1) {
      const node = nodes[i];
      const raw = clamp((progress - i * effStagger) / span, 0, 1);
      const eased = easeOutCubic(raw);

      if (effect === 'unfold') {
        node.style.transform = `translateY(${((1 - eased) * -10).toFixed(2)}px) rotateX(${((1 - eased) * -72).toFixed(2)}deg)`;
        node.style.opacity = clamp(raw * 1.8, 0, 1).toFixed(3);
        node.style.filter = '';
      } else if (effect === 'fade') {
        node.style.transform = `translateY(${((1 - eased) * 6).toFixed(2)}px)`;
        node.style.opacity = eased.toFixed(3);
        node.style.filter = eased < 0.999 ? `blur(${((1 - eased) * 6).toFixed(2)}px)` : '';
      } else {
        node.style.transform = `translateY(${((1 - eased) * 24).toFixed(2)}px) scale(${(0.97 + 0.03 * eased).toFixed(4)})`;
        node.style.opacity = eased.toFixed(3);
        node.style.filter = '';
      }
    }
  }

  function setPanelInert(panel, isInert) {
    panel.setAttribute('aria-hidden', isInert ? 'true' : 'false');
    panel.inert = Boolean(isInert);
    if (isInert) panel.setAttribute('inert', '');
    else panel.removeAttribute('inert');
  }

  function measureNaturalHeight(panel) {
    if (!panel) return 0;
    const inner = typeof panel.querySelector === 'function' ? panel.querySelector('.cn-drop-inner') : null;
    if (inner && inner.offsetHeight > 0) return inner.offsetHeight;
    const prevHeight = panel.style.height;
    const prevDisplay = panel.style.display;
    if (prevDisplay === 'none') panel.style.display = 'block';
    panel.style.height = 'auto';
    const measured = panel.offsetHeight || panel.scrollHeight || 0;
    panel.style.height = prevHeight;
    if (prevDisplay === 'none') panel.style.display = prevDisplay;
    return measured;
  }

  const DROPDOWN_DEFAULTS = Object.freeze({
    entries: [],
    stage: null,
    cardSelector: '.cn-drop-card',
    cardEffect: 'rise',
    stagger: 0.11,
    bounce: 0.2,
    speed: 1,
    cardHeight: 176,
    theme: '',
    surface: 'glass',
    closeOnOutsideClick: true,
    closeOnEscape: true,
    ignoreOutsideSelector: '',
    onChange: null,
  });

  function createCardDropdownGroup(initialOptions = {}) {
    if (!hasDOM) {
      return {
        open() {},
        close() {},
        toggle() {},
        getActiveId: () => null,
        isOpen: () => false,
        refresh() {},
        setOptions() {},
        destroy() {},
      };
    }

    let opts = {
      ...DROPDOWN_DEFAULTS,
      ...(initialOptions || {}),
      stagger: clamp(Number.isFinite(Number(initialOptions.stagger)) ? Number(initialOptions.stagger) : 0.11, 0, 0.3),
      bounce: clamp(Number.isFinite(Number(initialOptions.bounce)) ? Number(initialOptions.bounce) : 0.2, 0, 1),
      speed: clamp(Number.isFinite(Number(initialOptions.speed)) ? Number(initialOptions.speed) : 1, 0.2, 3),
      cardHeight: clamp(Number.isFinite(Number(initialOptions.cardHeight)) ? Number(initialOptions.cardHeight) : 176, 80, 420),
    };

    const stageEl = resolveElement(opts.stage);
    const rawEntries = Array.isArray(opts.entries) ? opts.entries : [];
    const entryMap = new Map();
    const entryList = [];

    for (let i = 0; i < rawEntries.length; i += 1) {
      const cfg = rawEntries[i];
      if (!cfg || !cfg.id) continue;
      const trigger = resolveElement(cfg.trigger);
      const panel = resolveElement(cfg.panel);
      if (!trigger || !panel) continue;

      if (!panel.id) panel.id = `cn-drop-panel-${uidCounter++}`;
      trigger.setAttribute('aria-haspopup', 'true');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.setAttribute('aria-controls', panel.id);
      trigger.removeAttribute('data-cn-open');

      setPanelInert(panel, true);
      panel.removeAttribute('data-active');
      panel.removeAttribute('data-shown');
      if (!stageEl) panel.style.height = '0px';

      const entry = {
        id: String(cfg.id),
        trigger,
        panel,
        p: 0,
        v: 0,
        target: 0,
        height: 0,
        shown: false,
        onTriggerClick: null,
      };
      entryMap.set(entry.id, entry);
      entryList.push(entry);
    }

    let alive = true;
    let activeId = null;
    let displayedId = null;
    let stageShown = false;
    let docBound = false;
    let rafId = 0;
    let lastTime = 0;

    // Shared-stage spring (smoothly morphs pixel height across dropdown switches!)
    const stageSpring = {
      h: 0,
      vh: 0,
      targetH: 0,
      cardP: 0,
      cardV: 0,
      cardTarget: 0,
      switching: false,
    };

    function getCards(panel) {
      if (!panel || !opts.cardSelector || typeof panel.querySelectorAll !== 'function') return [];
      return Array.from(panel.querySelectorAll(opts.cardSelector));
    }

    function applyThemeAndSurface() {
      const targets = stageEl ? [stageEl] : entryList.map((e) => e.panel);
      for (let i = 0; i < targets.length; i += 1) {
        const el = targets[i];
        el.style.setProperty('--cn-card', `${opts.cardHeight}px`);
        if (opts.theme === 'dark' || opts.theme === 'light') {
          el.setAttribute('data-theme', opts.theme);
        } else {
          el.removeAttribute('data-theme');
        }
        el.setAttribute('data-surface', opts.surface === 'solid' ? 'solid' : 'glass');
      }
    }

    function bindDocListeners(active) {
      if (active === docBound) return;
      docBound = active;
      if (active) {
        if (opts.closeOnOutsideClick) document.addEventListener('pointerdown', onDocumentPointerDown);
        if (opts.closeOnEscape) document.addEventListener('keydown', onDocumentKeyDown);
      } else {
        document.removeEventListener('pointerdown', onDocumentPointerDown);
        document.removeEventListener('keydown', onDocumentKeyDown);
      }
    }

    function onDocumentPointerDown(event) {
      if (!activeId) return;
      const target = event.target;
      if (!target) return;
      if (stageEl && typeof stageEl.contains === 'function' && stageEl.contains(target)) return;
      for (let i = 0; i < entryList.length; i += 1) {
        const e = entryList[i];
        if (typeof e.trigger.contains === 'function' && e.trigger.contains(target)) return;
        if (typeof e.panel.contains === 'function' && e.panel.contains(target)) return;
      }
      if (opts.ignoreOutsideSelector && typeof target.closest === 'function') {
        try {
          if (target.closest(opts.ignoreOutsideSelector)) return;
        } catch (_err) {
          // Ignore invalid selector
        }
      }
      closePanel();
    }

    function onDocumentKeyDown(event) {
      if (!activeId || event.key !== 'Escape') return;
      event.preventDefault();
      const prevEntry = entryMap.get(activeId);
      closePanel();
      if (prevEntry && typeof prevEntry.trigger.focus === 'function') {
        prevEntry.trigger.focus();
      }
    }

    function paintSharedStage() {
      if (!stageEl) return;
      stageEl.style.height = `${Math.max(0, stageSpring.h).toFixed(2)}px`;
      const shownEntry = displayedId ? entryMap.get(displayedId) : null;
      if (shownEntry) {
        applyCardRevealStyle(getCards(shownEntry.panel), stageSpring.cardP, opts.cardEffect, opts.stagger);
      }
    }

    function paintIndependentEntry(entry) {
      entry.panel.style.height = `${(Math.max(0, entry.p) * entry.height).toFixed(2)}px`;
      applyCardRevealStyle(getCards(entry.panel), entry.p, opts.cardEffect, opts.stagger);
    }

    function tick(now) {
      rafId = 0;
      if (!alive) return;

      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 1 / 60;
      lastTime = now;
      const reduced = prefersReducedMotion();
      let keepRunning = false;

      if (stageEl) {
        const stiffness = 160 * opts.speed * opts.speed;
        const omega = Math.sqrt(stiffness);
        const hDamp = stageSpring.targetH > 0 ? 1 - 0.68 * opts.bounce : 1;
        const cDamp = stageSpring.cardTarget > 0 ? 1 - 0.68 * opts.bounce : 1;

        if (reduced) {
          stageSpring.h = stageSpring.targetH;
          stageSpring.vh = 0;
          stageSpring.cardP = stageSpring.cardTarget;
          stageSpring.cardV = 0;
        } else {
          const substeps = Math.max(1, Math.ceil(dt / (1 / 240)));
          const h = dt / substeps;
          for (let s = 0; s < substeps; s += 1) {
            stageSpring.vh += (-stiffness * (stageSpring.h - stageSpring.targetH) - 2 * hDamp * omega * stageSpring.vh) * h;
            stageSpring.h += stageSpring.vh * h;
            stageSpring.cardV += (-stiffness * (stageSpring.cardP - stageSpring.cardTarget) - 2 * cDamp * omega * stageSpring.cardV) * h;
            stageSpring.cardP += stageSpring.cardV * h;
          }
        }

        const hSettled = Math.abs(stageSpring.h - stageSpring.targetH) < 0.35 && Math.abs(stageSpring.vh) < 1.5;
        const cSettled = Math.abs(stageSpring.cardP - stageSpring.cardTarget) < 5e-4 && Math.abs(stageSpring.cardV) < 0.002;
        if (hSettled) {
          stageSpring.h = stageSpring.targetH;
          stageSpring.vh = 0;
        }
        if (cSettled) {
          stageSpring.cardP = stageSpring.cardTarget;
          stageSpring.cardV = 0;
        }

        paintSharedStage();

        if (hSettled && cSettled && stageSpring.targetH === 0) {
          stageShown = false;
          displayedId = null;
          stageEl.removeAttribute('data-shown');
          for (let i = 0; i < entryList.length; i += 1) {
            entryList[i].panel.removeAttribute('data-active');
            setPanelInert(entryList[i].panel, true);
          }
        } else if (!hSettled || !cSettled) {
          keepRunning = true;
        }
      } else {
        for (let i = 0; i < entryList.length; i += 1) {
          const e = entryList[i];
          if (!e.shown && e.target === 0 && e.p === 0) continue;

          if (reduced) {
            e.p = e.target;
            e.v = 0;
          } else {
            const effSpeed = e.target === 0 && activeId !== null ? opts.speed * 1.25 : opts.speed;
            const stiffness = 160 * effSpeed * effSpeed;
            const omega = Math.sqrt(stiffness);
            const damp = e.target > 0 ? 1 - 0.68 * opts.bounce : 1;
            const substeps = Math.max(1, Math.ceil(dt / (1 / 240)));
            const h = dt / substeps;
            for (let s = 0; s < substeps; s += 1) {
              e.v += (-stiffness * (e.p - e.target) - 2 * damp * omega * e.v) * h;
              e.p += e.v * h;
            }
          }

          const settled = Math.abs(e.p - e.target) < 5e-4 && Math.abs(e.v) < 0.002;
          if (settled) {
            e.p = e.target;
            e.v = 0;
          } else {
            keepRunning = true;
          }

          paintIndependentEntry(e);

          if (settled && e.target === 0) {
            e.shown = false;
            e.panel.removeAttribute('data-shown');
            e.panel.removeAttribute('data-active');
            setPanelInert(e.panel, true);
          }
        }
      }

      if (keepRunning && alive) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        lastTime = 0;
      }
    }

    function wake() {
      if (!alive || rafId) return;
      lastTime = 0;
      rafId = window.requestAnimationFrame(tick);
    }

    function openPanel(id) {
      if (!alive) return;
      const nextEntry = entryMap.get(String(id));
      if (!nextEntry) return;
      if (activeId === nextEntry.id) return;

      const prevId = activeId;
      const prevEntry = prevId ? entryMap.get(prevId) : null;
      activeId = nextEntry.id;
      displayedId = nextEntry.id;

      if (prevEntry) {
        prevEntry.trigger.setAttribute('aria-expanded', 'false');
        prevEntry.trigger.removeAttribute('data-cn-open');
      }
      nextEntry.trigger.setAttribute('aria-expanded', 'true');
      nextEntry.trigger.setAttribute('data-cn-open', '');
      bindDocListeners(true);

      if (stageEl) {
        for (let i = 0; i < entryList.length; i += 1) {
          const e = entryList[i];
          const isNext = e.id === nextEntry.id;
          if (isNext) {
            e.panel.setAttribute('data-active', '');
            setPanelInert(e.panel, false);
          } else {
            e.panel.removeAttribute('data-active');
            setPanelInert(e.panel, true);
          }
        }
        stageShown = true;
        stageEl.setAttribute('data-shown', '');
        const measured = measureNaturalHeight(nextEntry.panel);
        nextEntry.height = measured;
        stageSpring.targetH = measured;
        // Fresh staggered card rise when switching directly from another dropdown!
        stageSpring.cardP = prevEntry ? 0.08 : stageSpring.cardP;
        stageSpring.cardV = 0;
        stageSpring.cardTarget = 1;
        paintSharedStage();
      } else {
        if (prevEntry) {
          prevEntry.target = 0;
          setPanelInert(prevEntry.panel, true);
        }
        nextEntry.shown = true;
        nextEntry.panel.setAttribute('data-shown', '');
        nextEntry.panel.setAttribute('data-active', '');
        setPanelInert(nextEntry.panel, false);
        nextEntry.height = measureNaturalHeight(nextEntry.panel);
        nextEntry.target = 1;
        paintIndependentEntry(nextEntry);
      }

      wake();
      if (typeof opts.onChange === 'function') opts.onChange(activeId, prevId);
    }

    function closePanel(onlyId) {
      if (!alive || !activeId) return;
      if (onlyId !== undefined && onlyId !== null && String(onlyId) !== activeId) return;

      const prevId = activeId;
      const prevEntry = entryMap.get(prevId);
      activeId = null;
      bindDocListeners(false);

      if (prevEntry) {
        prevEntry.trigger.setAttribute('aria-expanded', 'false');
        prevEntry.trigger.removeAttribute('data-cn-open');
        setPanelInert(prevEntry.panel, true);
      }

      if (stageEl) {
        stageSpring.targetH = 0;
        stageSpring.cardTarget = 0;
      } else if (prevEntry) {
        prevEntry.target = 0;
      }

      wake();
      if (typeof opts.onChange === 'function') opts.onChange(null, prevId);
    }

    function togglePanel(id) {
      if (activeId === String(id)) closePanel();
      else openPanel(id);
    }

    function refreshHeights() {
      if (!alive || !activeId) return;
      const entry = entryMap.get(activeId);
      if (!entry) return;
      const measured = measureNaturalHeight(entry.panel);
      entry.height = measured;
      if (stageEl) {
        stageSpring.targetH = measured;
        wake();
      } else {
        paintIndependentEntry(entry);
      }
    }

    // Bind triggers
    for (let i = 0; i < entryList.length; i += 1) {
      const e = entryList[i];
      e.onTriggerClick = (event) => {
        event.preventDefault();
        togglePanel(e.id);
      };
      e.trigger.addEventListener('click', e.onTriggerClick);
    }

    let ro = null;
    if (typeof window.ResizeObserver === 'function') {
      ro = new window.ResizeObserver(refreshHeights);
      for (let i = 0; i < entryList.length; i += 1) {
        ro.observe(entryList[i].panel);
      }
    }

    applyThemeAndSurface();

    return {
      open: openPanel,
      close: closePanel,
      toggle: togglePanel,
      getActiveId: () => activeId,
      isOpen: (id) => (id === undefined || id === null ? activeId !== null : activeId === String(id)),
      refresh: refreshHeights,

      setOptions(patch = {}) {
        if (!alive || !patch || typeof patch !== 'object') return;
        opts = {
          ...opts,
          ...patch,
          stagger: clamp(Number.isFinite(Number(patch.stagger ?? opts.stagger)) ? Number(patch.stagger ?? opts.stagger) : 0.11, 0, 0.3),
          bounce: clamp(Number.isFinite(Number(patch.bounce ?? opts.bounce)) ? Number(patch.bounce ?? opts.bounce) : 0.2, 0, 1),
          speed: clamp(Number.isFinite(Number(patch.speed ?? opts.speed)) ? Number(patch.speed ?? opts.speed) : 1, 0.2, 3),
          cardHeight: clamp(Number.isFinite(Number(patch.cardHeight ?? opts.cardHeight)) ? Number(patch.cardHeight ?? opts.cardHeight) : 176, 80, 420),
        };
        applyThemeAndSurface();
        refreshHeights();
      },

      destroy() {
        if (!alive) return;
        alive = false;
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        bindDocListeners(false);
        ro?.disconnect();
        ro = null;
        for (let i = 0; i < entryList.length; i += 1) {
          const e = entryList[i];
          e.trigger.removeEventListener('click', e.onTriggerClick);
          e.trigger.setAttribute('aria-expanded', 'false');
          e.trigger.removeAttribute('data-cn-open');
          setPanelInert(e.panel, true);
          e.panel.removeAttribute('data-active');
          e.panel.removeAttribute('data-shown');
          if (!stageEl) e.panel.style.height = '0px';
        }
        if (stageEl) {
          stageEl.removeAttribute('data-shown');
          stageEl.style.height = '0px';
        }
        activeId = null;
      },
    };
  }

  const RenoiseCardNav = {
    version: '1.1.0',
    DEFAULTS,
    PRESETS,
    DROPDOWN_DEFAULTS,
    create,
    createCardDropdownGroup,
    createArrowIcon,
  };

  if (globalScope) {
    globalScope.RenoiseCardNav = RenoiseCardNav;
  }
})(typeof window !== 'undefined' ? window : globalThis);
