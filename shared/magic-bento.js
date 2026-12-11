/* ==========================================================================
   Renoise v2 — Magic Bento Engine (魔法便当盒)
   Zero-dependency vanilla ES6 port of local React Bits `components/magic-bento`.

   Source parity audited from:
   - /Users/duomi/Library/Application Support/Nuyoah Desk/ui-lab-previews/
     react-bits/assets/v1/entry-components-magic-bento-RAFNHDBD.js

   Exposed globally on `window.RenoiseMagicBento`:
   - create(container, options) -> {
       setOptions(partial),
       setActive(indexOrId),
       replayVisual(indexOrId?),
       triggerWave(clientX?, clientY?),
       getOptions(),
       destroy()
     }
   - DEFAULT_OPTIONS
   - DEFAULT_ITEMS
   - BUILTIN_VISUALS
   ========================================================================== */

(function attachRenoiseMagicBento(globalScope) {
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
     1. Theme Tokens & Color Helpers (Exact React Bits Dark & Light Polarity)
     ======================================================================== */
  const THEME_TOKENS = {
    dark: {
      '--mb-surface': 'linear-gradient(180deg, #161923 0%, #11141C 100%)',
      '--mb-edge': 'rgba(255, 255, 255, 0.085)',
      '--mb-highlight': 'rgba(255, 255, 255, 0.065)',
      '--mb-shadow': '0 16px 36px -24px rgba(0, 0, 0, 0.72), 0 4px 12px -8px rgba(0, 0, 0, 0.45)',
      '--mb-tile': 'rgba(255, 255, 255, 0.06)',
      '--mb-well': 'rgba(255, 255, 255, 0.032)',
      '--mb-ink': '#f4f6fa',
      '--mb-muted': 'rgba(185, 193, 210, 0.76)',
      '--mb-faint': 'rgba(185, 193, 210, 0.34)',
      '--mb-line': 'rgba(244, 246, 250, 0.11)',
      '--mb-secondary': '#94a3b8',
      '--mb-secondary-ink': '#11141c',
      '--mb-cursor-stroke': 'rgba(17, 20, 28, 0.92)',
      '--mb-ring': 'rgba(17, 20, 28, 0.88)',
      '--mb-focus': 'rgba(244, 246, 250, 0.48)',
      '--mb-glow-alpha': '0.82',
      '--mb-spot-alpha': '0.07',
    },
    light: {
      '--mb-surface': 'linear-gradient(180deg, #ffffff 0%, #f8f9fb 100%)',
      '--mb-edge': 'rgba(20, 22, 28, 0.09)',
      '--mb-highlight': 'rgba(255, 255, 255, 1)',
      '--mb-shadow': '0 16px 36px -26px rgba(20, 22, 28, 0.16), 0 4px 12px -10px rgba(20, 22, 28, 0.08)',
      '--mb-tile': 'rgba(20, 22, 28, 0.048)',
      '--mb-well': 'rgba(20, 22, 28, 0.028)',
      '--mb-ink': '#14161c',
      '--mb-muted': 'rgba(62, 66, 79, 0.76)',
      '--mb-faint': 'rgba(62, 66, 79, 0.34)',
      '--mb-line': 'rgba(20, 22, 28, 0.09)',
      '--mb-secondary': '#64748b',
      '--mb-secondary-ink': '#ffffff',
      '--mb-cursor-stroke': '#ffffff',
      '--mb-ring': '#ffffff',
      '--mb-focus': 'rgba(20, 22, 28, 0.36)',
      '--mb-glow-alpha': '0.48',
      '--mb-spot-alpha': '0.036',
    },
  };

  const DEFAULT_GLOW_RGB = {
    dark: [244, 246, 250],
    light: [20, 22, 28],
  };

  const MIN_4COL_WIDTH = 150;
  const MIN_2COL_WIDTH = 200;
  const INTRO_STAGGER_MS = 80;
  const MAX_TILT_DEG = 6;
  const MAX_MAGNET_PX = 6;

  const REPLAY_ANIM_NAMES = new Set([
    'magic-bento-draw',
    'magic-bento-fade',
    'magic-bento-grow',
    'magic-bento-pop',
    'magic-bento-select',
    'magic-bento-wait',
    'magic-bento-run',
    'magic-bento-check',
    'magic-bento-rail',
    'magic-bento-switch-track',
    'magic-bento-switch-knob',
  ]);

  const FLOW_HOVER_ANIMS = new Set([
    'magic-bento-wait',
    'magic-bento-run',
    'magic-bento-check',
    'magic-bento-rail',
    'magic-bento-fade',
  ]);

  const DEFAULT_ITEMS = Object.freeze([
    { id: 'analytics', label: 'Insights', title: 'Analytics', description: 'Track user behavior', visual: 'analytics' },
    { id: 'dashboard', label: 'Overview', title: 'Dashboard', description: 'Centralized data view', visual: 'dashboard' },
    {
      id: 'collaboration',
      label: 'Teamwork',
      title: 'Collaboration',
      description: 'Work together seamlessly',
      visual: 'collaboration',
      colSpan: 2,
      rowSpan: 2,
    },
    {
      id: 'automation',
      label: 'Efficiency',
      title: 'Automation',
      description: 'Streamline workflows',
      visual: 'automation',
      colSpan: 2,
      rowSpan: 2,
    },
    { id: 'integration', label: 'Connectivity', title: 'Integration', description: 'Connect favorite tools', visual: 'integration' },
    { id: 'security', label: 'Protection', title: 'Security', description: 'Enterprise-grade protection', visual: 'security' },
  ]);

  const DEFAULT_OPTIONS = Object.freeze({
    columns: 4,
    rowHeight: 200,
    gap: 12,
    radius: 20,
    theme: 'dark',
    glowColor: '',
    spotlightRadius: 300,
    enableBorderGlow: true,
    enableSpotlight: true,
    enableStars: false,
    particleCount: 24,
    enableTilt: false,
    enableMagnetism: false,
    clickEffect: true,
    textAutoHide: true,
    intro: true,
    disableAnimations: false,
    items: DEFAULT_ITEMS,
    onItemClick: null,
    className: '',
  });

  function parseRgb(input) {
    if (!input) return null;
    const raw = String(input).trim();
    const hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(raw);
    if (hex) {
      const h = hex[1].length === 3 ? hex[1].replace(/./g, (ch) => ch + ch) : hex[1];
      return [0, 2, 4].map((off) => parseInt(h.slice(off, off + 2), 16));
    }
    const nums = raw.match(/[\d.]+/g);
    if (nums && nums.length >= 3 && /^(rgba?\(|[\d.\s,]+$)/i.test(raw)) {
      return nums.slice(0, 3).map((n) => clamp(Math.round(parseFloat(n)), 0, 255));
    }
    return null;
  }

  function contrastInk(rgb) {
    const [r, g, b] = rgb.map((v) => v / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55 ? '#121016' : '#ffffff';
  }

  function resolveElement(input) {
    if (!hasDOM || !input) return null;
    if (typeof input === 'string') return document.querySelector(input);
    return input instanceof Element ? input : null;
  }

  function el(tag, className, attrs) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v !== undefined && v !== null) node.setAttribute(k, String(v));
      }
    }
    return node;
  }

  function svgEl(tag, attrs) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v !== undefined && v !== null) node.setAttribute(k, String(v));
      }
    }
    return node;
  }

  function makeIconSvg(paths, size = 15, strokeWidth = 1.8) {
    const svg = svgEl('svg', {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': strokeWidth,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
    });
    for (let i = 0; i < paths.length; i += 1) {
      const p = paths[i];
      if (typeof p === 'string') {
        svg.appendChild(svgEl('path', { d: p }));
      } else {
        svg.appendChild(svgEl(p.tag, p.attrs));
      }
    }
    return svg;
  }

  /* ========================================================================
     2. Monotone Cubic Spline Builder (Exact React Bits Analytics Chart Math)
     ======================================================================== */
  const ANALYTICS_SERIES = [3.1, 3.8, 3.5, 4.9, 4.4, 5.8, 5.3, 6.9, 6.5, 8.2, 9.4, 12.4];
  const DASHBOARD_BARS = [42, 58, 49, 71, 63, 88, 76];

  function buildMonotoneSpline(values, width, height) {
    const minV = Math.min(...values) * 0.7;
    const maxV = Math.max(...values);
    const span = Math.max(0.0001, maxV - minV);
    const pts = values.map((val, idx) => [
      (idx / (values.length - 1)) * width,
      6 + (1 - (val - minV) / span) * (height - 8),
    ]);

    const n = pts.length;
    const slopes = [];
    for (let i = 0; i < n - 1; i += 1) {
      slopes.push((pts[i + 1][1] - pts[i][1]) / Math.max(0.0001, pts[i + 1][0] - pts[i][0]));
    }
    const tangents = pts.map((_, i) =>
      i === 0 ? slopes[0] : i === n - 1 ? slopes[n - 2] : slopes[i - 1] * slopes[i] > 0 ? (slopes[i - 1] + slopes[i]) / 2 : 0
    );

    for (let i = 0; i < n - 1; i += 1) {
      if (slopes[i] === 0) {
        tangents[i] = 0;
        tangents[i + 1] = 0;
        continue;
      }
      const a = tangents[i] / slopes[i];
      const b = tangents[i + 1] / slopes[i];
      const normSq = a * a + b * b;
      if (normSq > 9) {
        const tau = 3 / Math.sqrt(normSq);
        tangents[i] = tau * a * slopes[i];
        tangents[i + 1] = tau * b * slopes[i];
      }
    }

    let line = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
    const samples = [];
    for (let i = 0; i < n - 1; i += 1) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      const dx = (x1 - x0) / 3;
      const c1x = x0 + dx;
      const c1y = y0 + tangents[i] * dx;
      const c2x = x1 - dx;
      const c2y = y1 - tangents[i + 1] * dx;
      line += ` C${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${x1.toFixed(2)},${y1.toFixed(2)}`;
      for (let s = 0; s < 12; s += 1) {
        const t = s / 12;
        const u = 1 - t;
        samples.push([
          u * u * u * x0 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x1,
          u * u * u * y0 + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y1,
        ]);
      }
    }
    samples.push(pts[n - 1]);
    const area = `${line} L${width.toFixed(2)},${height.toFixed(2)} L0,${height.toFixed(2)} Z`;
    return { line, area, samples };
  }

  function sampleYAtX(samples, x) {
    let idx = 1;
    while (idx < samples.length - 1 && samples[idx][0] < x) idx += 1;
    const [x0, y0] = samples[idx - 1];
    const [x1, y1] = samples[idx];
    const t = x1 === x0 ? 0 : clamp((x - x0) / (x1 - x0), 0, 1);
    return y0 + (y1 - y0) * t;
  }

  /* ========================================================================
     3. Six Built-in Animated Visuals (analytics, dashboard, collaboration,
        automation, integration, security)
     ======================================================================== */
  function createAnalyticsVisual(cleanups, item) {
    const series = Array.isArray(item.series) && item.series.length > 2 ? item.series : ANALYTICS_SERIES;
    const unit = item.metricUnit ?? 'k';
    const noteDefault = item.metricNote ?? '+18%';
    const scrubPrefix = item.scrubPrefix ?? 'W';
    const scrubLabels = Array.isArray(item.scrubLabels) ? item.scrubLabels : null;
    const root = el('div', 'magic-bento__chart');
    const fig = el('div', 'magic-bento__figure');
    const valEl = el('span', 'magic-bento__figure-value');
    const noteEl = el('span', 'magic-bento__figure-note');
    valEl.textContent = `${series[series.length - 1].toFixed(1)}${unit}`;
    noteEl.textContent = noteDefault;
    fig.append(valEl, noteEl);

    const plot = el('div', 'magic-bento__plot');
    const svg = svgEl('svg', { 'aria-hidden': 'true' });
    const areaPath = svgEl('path', { class: 'magic-bento__chart-area' });
    const linePath = svgEl('path', { class: 'magic-bento__chart-line', pathLength: '1' });
    svg.append(areaPath, linePath);

    const scrub = el('span', 'magic-bento__scrub');
    const dot = el('span', 'magic-bento__scrub-dot');
    scrub.appendChild(dot);
    plot.append(svg, scrub);
    root.append(fig, plot);

    let spline = null;

    function rebuild() {
      const w = plot.clientWidth || 200;
      const h = plot.clientHeight || 80;
      if (w <= 4 || h <= 4) return;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      spline = buildMonotoneSpline(series, w, h);
      areaPath.setAttribute('d', spline.area);
      linePath.setAttribute('d', spline.line);
    }

    function onScrub(event) {
      if (!spline) rebuild();
      if (!spline) return;
      const rect = plot.getBoundingClientRect();
      if (!rect.width) return;
      const gx = clamp(event.clientX - rect.left, 0, rect.width);
      const gy = sampleYAtX(spline.samples, gx);
      const pos = (gx / Math.max(1, rect.width)) * (series.length - 1);
      const lo = Math.floor(pos);
      const hi = Math.min(series.length - 1, lo + 1);
      const interp = series[lo] + (series[hi] - series[lo]) * (pos - lo);
      root.dataset.scrub = '';
      scrub.style.transform = `translateX(${gx.toFixed(1)}px)`;
      dot.style.transform = `translateY(${gy.toFixed(1)}px)`;
      valEl.textContent = `${interp.toFixed(1)}${unit}`;
      const labelIdx = Math.round(pos);
      noteEl.textContent =
        scrubLabels && scrubLabels[labelIdx] !== undefined
          ? String(scrubLabels[labelIdx])
          : `${scrubPrefix}${labelIdx + 1}`;
    }

    function onLeave() {
      delete root.dataset.scrub;
      valEl.textContent = `${series[series.length - 1].toFixed(1)}${unit}`;
      noteEl.textContent = noteDefault;
    }

    root.addEventListener('pointermove', onScrub, { passive: true });
    root.addEventListener('pointerdown', onScrub, { passive: true });
    root.addEventListener('pointerleave', onLeave, { passive: true });

    let ro = null;
    if (typeof window.ResizeObserver === 'function') {
      ro = new window.ResizeObserver(rebuild);
      ro.observe(plot);
    }
    rebuild();

    cleanups.push(() => {
      ro?.disconnect();
      root.removeEventListener('pointermove', onScrub);
      root.removeEventListener('pointerdown', onScrub);
      root.removeEventListener('pointerleave', onLeave);
    });

    return root;
  }

  function createDashboardVisual(_cleanups, item) {
    const bars = Array.isArray(item.bars) && item.bars.length ? item.bars : DASHBOARD_BARS;
    const peak = Math.max(...bars);
    const root = el('div', 'magic-bento__bars');
    const fig = el('div', 'magic-bento__figure');
    const valEl = el('span', 'magic-bento__figure-value');
    const noteEl = el('span', 'magic-bento__figure-note');
    valEl.textContent = item.metricValue ?? '24.8k';
    noteEl.textContent = item.metricNote ?? '7d avg';
    fig.append(valEl, noteEl);

    const plot = el('div', 'magic-bento__bars-plot');
    bars.forEach((v, idx) => {
      const bar = el('span', 'magic-bento__bar');
      if (v === peak) bar.setAttribute('data-peak', '');
      bar.style.setProperty('--h', String(clamp(v / 100, 0.08, 1)));
      bar.style.setProperty('--i', String(idx));
      plot.appendChild(bar);
    });
    root.append(fig, plot);
    return root;
  }

  function makeCursorSvg() {
    const svg = svgEl('svg', { width: '16', height: '18', viewBox: '0 0 16 18', 'aria-hidden': 'true' });
    svg.appendChild(
      svgEl('path', {
        d: 'M2.2 1.6 13.4 9.9c.5.4.3 1.2-.4 1.3l-4.6.6-2.2 4.2c-.3.6-1.2.5-1.4-.1L1.2 2.4c-.2-.6.5-1.1 1-.8Z',
        'stroke-width': '1.2',
        'stroke-linejoin': 'round',
      })
    );
    return svg;
  }

  function createCollaborationVisual(_cleanups, item) {
    const root = el('div', 'magic-bento__collab magic-bento__well');
    const title = el('span', 'magic-bento__doc-title');
    title.textContent = item.docTitle ?? 'Q4 Launch Brief';

    const lines = el('div', 'magic-bento__lines');
    const widths = ['92%', '78%', '86%', '44%', '88%', '70%', '82%'];
    widths.forEach((w, idx) => {
      const line = el('span', idx === 4 ? 'magic-bento__line magic-bento__line--gap' : 'magic-bento__line');
      line.style.setProperty('--w', w);
      if (idx === 5) {
        const sel = el('span', 'magic-bento__selection');
        sel.style.setProperty('--from', '18%');
        sel.style.setProperty('--span', '58%');
        sel.appendChild(el('span', 'magic-bento__caret'));
        line.appendChild(sel);
      }
      lines.appendChild(line);
    });

    const names = Array.isArray(item.cursors) && item.cursors.length >= 2 ? item.cursors : ['Maya', 'Liam'];
    const c1 = el('span', 'magic-bento__cursor magic-bento__cursor--primary');
    c1.style.setProperty('--x', '56%');
    c1.style.setProperty('--y', '52%');
    c1.style.setProperty('--i', '0');
    c1.style.setProperty('--path', 'magic-bento-path-a');
    const n1 = el('span', 'magic-bento__cursor-name');
    n1.textContent = names[0];
    c1.append(makeCursorSvg(), n1);

    const c2 = el('span', 'magic-bento__cursor magic-bento__cursor--secondary');
    c2.style.setProperty('--x', '28%');
    c2.style.setProperty('--y', '24%');
    c2.style.setProperty('--i', '1');
    c2.style.setProperty('--path', 'magic-bento-path-b');
    const n2 = el('span', 'magic-bento__cursor-name');
    n2.textContent = names[1];
    c2.append(makeCursorSvg(), n2);

    root.append(title, lines, c1, c2);
    return root;
  }

  function createAutomationVisual(_cleanups, item) {
    const stepsData =
      Array.isArray(item.steps) && item.steps.length
        ? item.steps
        : [
            { label: 'Build', time: '2.1s' },
            { label: 'Tests', time: '6.4s' },
            { label: 'Deploy', time: '8.2s' },
            { label: 'Live', time: '1.1s' },
          ];

    const root = el('div', 'magic-bento__flow');
    root.style.setProperty('--n', String(stepsData.length));

    const trigger = el('div', 'magic-bento__flow-trigger magic-bento__tile');
    const glyph = el('span', 'magic-bento__flow-glyph');
    glyph.appendChild(makeIconSvg(['M13 2L3 14h9l-1 8 10-12h-9l1-8z'], 14, 1.8));

    const copy = el('span', 'magic-bento__flow-copy');
    const name = el('span', 'magic-bento__flow-name');
    name.textContent = item.flowTitle ?? 'Push to main';
    const meta = el('span', 'magic-bento__flow-meta magic-bento__flow-hash');
    meta.textContent = item.flowMeta ?? 'a4f8c21';
    copy.append(name, meta);
    trigger.append(glyph, copy);

    const list = el('ol', 'magic-bento__steps magic-bento__well');
    const rail = el('span', 'magic-bento__rail', { 'aria-hidden': 'true' });
    rail.appendChild(el('span', 'magic-bento__rail-fill'));
    list.appendChild(rail);

    stepsData.forEach((step, idx) => {
      const li = el('li', 'magic-bento__step');
      li.style.setProperty('--i', String(idx));
      const status = el('span', 'magic-bento__status');
      status.appendChild(el('span', 'magic-bento__pending'));
      status.appendChild(el('span', 'magic-bento__spinner'));
      const done = el('span', 'magic-bento__done');
      done.appendChild(makeIconSvg(['M20 6L9 17l-5-5'], 10, 2.8));
      status.appendChild(done);

      const labelNode = document.createTextNode(step.label);
      const timeNode = el('span', 'magic-bento__step-time');
      timeNode.textContent = step.time;
      li.append(status, labelNode, timeNode);
      list.appendChild(li);
    });

    root.append(trigger, list);
    return root;
  }

  function createIntegrationVisual() {
    const nodes = [
      { x: '17%', y: '24%', icon: ['M4 6h16', 'M4 12h10', 'M4 18h14'] },
      { x: '83%', y: '24%', icon: ['M16 18l6-6-6-6', 'M8 6l-6 6 6 6'] },
      { x: '17%', y: '78%', icon: [{ tag: 'rect', attrs: { x: 3, y: 5, width: 18, height: 14, rx: 2 } }, 'M10 9l5 3-5 3V9z'] },
      { x: '83%', y: '78%', icon: ['M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z', 'M19 10v2a7 7 0 0 1-14 0v-2'] },
    ];

    const root = el('div', 'magic-bento__hub');
    const linksSvg = svgEl('svg', {
      class: 'magic-bento__hub-links',
      viewBox: '0 0 100 100',
      preserveAspectRatio: 'none',
      'aria-hidden': 'true',
    });

    nodes.forEach((n) => {
      linksSvg.appendChild(
        svgEl('line', {
          x1: parseFloat(n.x),
          y1: parseFloat(n.y),
          x2: '50',
          y2: '51',
          pathLength: '1',
        })
      );
    });
    root.appendChild(linksSvg);

    nodes.forEach((n, idx) => {
      const pkt = el('span', 'magic-bento__packet');
      pkt.style.setProperty('--x', n.x);
      pkt.style.setProperty('--y', n.y);
      pkt.style.setProperty('--i', String(idx));
      root.appendChild(pkt);
    });

    nodes.forEach((n, idx) => {
      const tile = el('span', 'magic-bento__hub-node magic-bento__tile');
      tile.style.setProperty('--x', n.x);
      tile.style.setProperty('--y', n.y);
      tile.style.setProperty('--s', '26px');
      tile.style.setProperty('--i', String(idx + 1));
      tile.appendChild(makeIconSvg(n.icon, 13, 1.8));
      root.appendChild(tile);
    });

    const center = el('span', 'magic-bento__hub-node magic-bento__tile');
    center.style.setProperty('--x', '50%');
    center.style.setProperty('--y', '51%');
    center.style.setProperty('--s', '34px');
    center.style.setProperty('--i', '0');
    center.appendChild(
      makeIconSvg(
        [
          { tag: 'circle', attrs: { cx: 12, cy: 12, r: 3 } },
          'M12 2v4',
          'M12 18v4',
          'M4.93 4.93l2.83 2.83',
          'M16.24 16.24l2.83 2.83',
          'M2 12h4',
          'M18 12h4',
        ],
        16,
        1.8
      )
    );
    root.appendChild(center);

    return root;
  }

  function createSecurityVisual(_cleanups, item) {
    const rows =
      Array.isArray(item.toggles) && item.toggles.length
        ? item.toggles
        : [
            { label: 'SSO', icon: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'] },
            { label: '2FA', icon: [{ tag: 'rect', attrs: { x: 5, y: 11, width: 14, height: 10, rx: 2 } }, 'M8 11V7a4 4 0 0 1 8 0v4'] },
          ];

    const root = el('div', 'magic-bento__shield');
    rows.forEach((row, idx) => {
      const setting = el('div', 'magic-bento__setting magic-bento__tile');
      setting.appendChild(
        makeIconSvg(
          row.icon || ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'],
          13,
          1.8
        )
      );
      const lbl = el('span', 'magic-bento__setting-label');
      lbl.textContent = row.label;
      const sw = el('span', 'magic-bento__switch');
      sw.style.setProperty('--i', String(idx));
      if (row.off) sw.setAttribute('data-off', '');
      setting.append(lbl, sw);
      root.appendChild(setting);
    });
    return root;
  }

  const BUILTIN_VISUALS = {
    analytics: createAnalyticsVisual,
    dashboard: createDashboardVisual,
    collaboration: createCollaborationVisual,
    automation: createAutomationVisual,
    integration: createIntegrationVisual,
    security: createSecurityVisual,
  };

  /* ========================================================================
     4. Helper: Sanitize Options
     ======================================================================== */
  function sanitizeOptions(raw, fallback) {
    const base = fallback || DEFAULT_OPTIONS;
    const merged = { ...base, ...(raw || {}) };
    return {
      columns: Math.max(1, Math.round(Number.isFinite(Number(merged.columns)) ? Number(merged.columns) : 4)),
      rowHeight: Math.max(100, Number.isFinite(Number(merged.rowHeight)) ? Number(merged.rowHeight) : 200),
      gap: Math.max(0, Number.isFinite(Number(merged.gap)) ? Number(merged.gap) : 12),
      radius: Math.max(0, Number.isFinite(Number(merged.radius)) ? Number(merged.radius) : 20),
      theme: merged.theme === 'light' ? 'light' : 'dark',
      glowColor: typeof merged.glowColor === 'string' ? merged.glowColor : '',
      spotlightRadius: Math.max(40, Number.isFinite(Number(merged.spotlightRadius)) ? Number(merged.spotlightRadius) : 300),
      enableBorderGlow: merged.enableBorderGlow !== false,
      enableSpotlight: merged.enableSpotlight !== false,
      enableStars: Boolean(merged.enableStars),
      particleCount: clamp(
        Math.round(Number.isFinite(Number(merged.particleCount)) ? Number(merged.particleCount) : 24),
        0,
        120
      ),
      enableTilt: Boolean(merged.enableTilt),
      enableMagnetism: Boolean(merged.enableMagnetism),
      clickEffect: merged.clickEffect !== false,
      textAutoHide: merged.textAutoHide !== false,
      intro: merged.intro !== false,
      disableAnimations: Boolean(merged.disableAnimations),
      items: Array.isArray(merged.items) && merged.items.length ? merged.items : DEFAULT_ITEMS,
      onItemClick: typeof merged.onItemClick === 'function' ? merged.onItemClick : null,
      className: typeof merged.className === 'string' ? merged.className : '',
    };
  }

  /* ========================================================================
     5. Factory: RenoiseMagicBento.create(container, options)
     ======================================================================== */
  function create(containerInput, initialOptions = {}) {
    const host = resolveElement(containerInput);
    if (!host) {
      return {
        setOptions() {},
        setActive() {},
        replayVisual() {},
        triggerWave() {},
        getOptions: () => ({ ...DEFAULT_OPTIONS }),
        destroy() {},
      };
    }

    let opts = sanitizeOptions(initialOptions, DEFAULT_OPTIONS);
    const items = opts.items;
    const visualCleanups = [];

    const grid = el('div', `magic-bento ${opts.className}`.trim());
    const cells = [];
    const cards = [];
    const lightLayers = [];
    const starCanvases = [];

    // Build DOM once; live setOptions updates CSS vars & layers cleanly without rebuilding DOM!
    items.forEach((rawItem, idx) => {
      const item = rawItem || {};
      const cell = el('div', 'magic-bento__cell');
      cell.dataset.index = String(idx);
      if (item.id !== undefined) cell.dataset.itemId = String(item.id);

      const clickable = Boolean(item.href || item.onClick || opts.onItemClick);
      const card = item.href
        ? el('a', 'magic-bento__card', { href: item.href, target: item.target, rel: item.rel })
        : el('div', 'magic-bento__card', clickable ? { role: 'button', tabindex: '0', 'aria-label': item.title || item.label || '' } : null);

      if (clickable) card.setAttribute('data-clickable', '');
      if (item.image) card.setAttribute('data-image', '');
      if (item.active) {
        card.setAttribute('data-selected', 'true');
        if (!item.href && clickable) card.setAttribute('aria-pressed', 'true');
      }

      if (item.image) {
        const img = el('img', 'magic-bento__image', { src: item.image, alt: '', draggable: 'false' });
        const scrim = el('span', 'magic-bento__scrim', { 'aria-hidden': 'true' });
        card.append(img, scrim);
      }

      const light = el('span', 'magic-bento__light', { 'aria-hidden': 'true' });
      card.appendChild(light);
      lightLayers.push(light);

      const starCanvas = el('canvas', 'magic-bento__stars', { 'aria-hidden': 'true' });
      card.appendChild(starCanvas);
      starCanvases.push(starCanvas);

      const content = el('div', 'magic-bento__content');
      if (item.content instanceof Element) {
        content.appendChild(item.content);
      } else if (typeof item.content === 'function') {
        const built = item.content(item, idx);
        if (built instanceof Element) content.appendChild(built);
      } else {
        if (item.icon || item.label) {
          const header = el('div', 'magic-bento__header');
          if (item.icon) {
            const iconWrap = el('span', 'magic-bento__icon', { 'aria-hidden': 'true' });
            if (item.icon instanceof Element) {
              iconWrap.appendChild(item.icon);
            } else if (typeof item.icon === 'string') {
              iconWrap.innerHTML = item.icon;
            }
            header.appendChild(iconWrap);
          }
          if (item.label) {
            const lbl = el('span', 'magic-bento__label');
            lbl.textContent = item.label;
            header.appendChild(lbl);
          }
          content.appendChild(header);
        }

        let visualNode = null;
        if (typeof item.visual === 'string' && BUILTIN_VISUALS[item.visual]) {
          visualNode = BUILTIN_VISUALS[item.visual](visualCleanups, item, idx);
        } else if (typeof item.visual === 'function') {
          visualNode = item.visual(item, idx);
        } else if (item.visual instanceof Element) {
          visualNode = item.visual;
        }

        if (visualNode instanceof Element) {
          const visualWrap = el('div', 'magic-bento__visual', { 'aria-hidden': 'true' });
          visualWrap.appendChild(visualNode);
          content.appendChild(visualWrap);
        }

        if (item.title || item.description) {
          const textWrap = el('div', 'magic-bento__text');
          if (item.title) {
            const h3 = el('h3', 'magic-bento__title');
            h3.textContent = item.title;
            textWrap.appendChild(h3);
          }
          if (item.description) {
            const p = el('p', 'magic-bento__description');
            p.textContent = item.description;
            textWrap.appendChild(p);
          }
          content.appendChild(textWrap);
        }
      }

      const rim = el('span', 'magic-bento__rim', { 'aria-hidden': 'true' });
      const border = el('span', 'magic-bento__border', { 'aria-hidden': 'true' });
      card.append(content, rim, border);
      cell.appendChild(card);
      grid.appendChild(cell);

      cells.push(cell);
      cards.push(card);
    });

    host.innerHTML = '';
    host.appendChild(grid);

    /* --- Runtime State --- */
    let activeCols = opts.columns;
    let alive = true;
    let visible = true;
    let introDone = false;
    let dirtyRects = true;
    let rafId = 0;
    let lastTime = 0;
    let introWaveTimer = 0;
    let introDelayClearTimer = 0;
    let introObserver = null;

    let gridRect = null;
    let cellRects = [];
    const pointer = { x: -1e5, y: -1e5, inside: false, down: -1 };
    const smoothPtr = { x: -1e5, y: -1e5, near: 0, ready: false };
    const wave = { x: 0, y: 0, t: -1, duration: 1.1, reach: 800 };
    const cardStates = [];
    const lastReplayAt = [];

    function motionAllowed() {
      return !opts.disableAnimations && !prefersReducedMotion();
    }

    function resolvedGlowRgb() {
      return parseRgb(opts.glowColor) || DEFAULT_GLOW_RGB[opts.theme];
    }

    function getCardState(idx) {
      if (!cardStates[idx]) {
        cardStates[idx] = {
          hot: 0,
          rx: 0,
          ry: 0,
          tx: 0,
          ty: 0,
          vrx: 0,
          vry: 0,
          vtx: 0,
          vty: 0,
          press: 1,
          vpress: 0,
          stars: 0,
          particles: null,
          drawn: false,
          active: false,
          written: Object.create(null),
        };
      }
      return cardStates[idx];
    }

    function setVar(card, st, prop, val) {
      if (st.written[prop] !== val) {
        st.written[prop] = val;
        card.style.setProperty(prop, val);
      }
    }

    function applyGridAppearance() {
      const themeTokens = THEME_TOKENS[opts.theme] || THEME_TOKENS.dark;
      for (const [k, v] of Object.entries(themeTokens)) {
        grid.style.setProperty(k, v);
      }

      const glow = resolvedGlowRgb();
      const radius = Math.max(0, opts.radius);
      const spotSize = Math.max(40, opts.spotlightRadius);
      grid.style.setProperty('--mb-glow-rgb', glow.join(', '));
      grid.style.setProperty('--mb-accent-rgb', glow.join(', '));
      grid.style.setProperty('--mb-accent-ink', contrastInk(glow));
      grid.style.setProperty('--mb-radius', `${radius}px`);
      grid.style.setProperty('--mb-inner-radius', `${Math.round(clamp(radius * 0.55, 4, 8))}px`);
      grid.style.setProperty('--mb-pad', `${Math.round(clamp(radius * 0.85, 14, 20))}px`);
      grid.style.setProperty('--mb-spot-size', `${spotSize}px`);
      grid.style.setProperty('--mb-border-size', `${Math.round(spotSize * 0.75)}px`);

      if (opts.textAutoHide) grid.setAttribute('data-autohide', '');
      else grid.removeAttribute('data-autohide');

      const allowMotion = motionAllowed();
      if (allowMotion) grid.setAttribute('data-motion', '');
      else grid.removeAttribute('data-motion');

      if (allowMotion && opts.intro && !introDone) grid.setAttribute('data-intro', '');
      else if (!allowMotion || !opts.intro) grid.removeAttribute('data-intro');

      const cols = Math.max(1, activeCols);
      grid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
      grid.style.gridAutoRows = cols === 1 ? `minmax(${opts.rowHeight}px, auto)` : `${opts.rowHeight}px`;
      grid.style.gap = `${Math.max(0, opts.gap)}px`;

      cells.forEach((cell, idx) => {
        const item = items[idx] || {};
        const colSpan = Math.min(cols, Math.max(1, Math.round(item.colSpan ?? 1)));
        const rowSpan = cols === 1 ? 1 : Math.max(1, Math.round(item.rowSpan ?? 1));
        cell.style.gridColumn = `span ${colSpan}`;
        cell.style.gridRow = `span ${rowSpan}`;
      });

      lightLayers.forEach((layer) => {
        layer.style.display = opts.enableSpotlight ? '' : 'none';
      });
      starCanvases.forEach((cv) => {
        cv.style.display = opts.enableStars ? '' : 'none';
      });
    }

    function measureRects() {
      dirtyRects = false;
      gridRect = grid.getBoundingClientRect();
      cellRects = cells.map((cell) => (cell ? cell.getBoundingClientRect() : null));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      starCanvases.forEach((cv, idx) => {
        const rect = cellRects[idx];
        if (!cv || !rect || !opts.enableStars) return;
        const w = Math.max(1, Math.round(rect.width * dpr));
        const h = Math.max(1, Math.round(rect.height * dpr));
        if (cv.width !== w || cv.height !== h) {
          cv.width = w;
          cv.height = h;
        }
      });
    }

    function computeResponsiveColumns() {
      const width = grid.clientWidth || host.clientWidth || 1000;
      const colW = (n) => (width - opts.gap * (n - 1)) / n;
      const next =
        colW(opts.columns) >= MIN_4COL_WIDTH
          ? opts.columns
          : opts.columns >= 2 && colW(2) >= MIN_2COL_WIDTH
            ? 2
            : 1;
      if (next !== activeCols) {
        activeCols = next;
        applyGridAppearance();
      }
      dirtyRects = true;
    }

    function ensureParticles(idx, rect) {
      const st = getCardState(idx);
      const count = opts.particleCount;
      if (!st.particles || st.particles.length !== count) {
        st.particles = Array.from({ length: count }, () => ({
          x: Math.random() * rect.width,
          y: Math.random() * rect.height,
          vx: (Math.random() - 0.5) * 6,
          vy: -4 - Math.random() * 10,
          size: 0.6 + Math.random() * 1.1,
          phase: Math.random() * Math.PI * 2,
          rate: 1.2 + Math.random() * 2.4,
        }));
      }
      return st.particles;
    }

    function drawStars(idx, rect, st, lx, ly, dt, now) {
      const cv = starCanvases[idx];
      if (!cv) return;
      const ctx2d = cv.getContext('2d');
      if (!ctx2d) return;
      const scale = cv.width / Math.max(1, rect.width);
      ctx2d.setTransform(1, 0, 0, 1, 0, 0);
      ctx2d.clearRect(0, 0, cv.width, cv.height);
      if (st.stars < 0.004) return;

      const list = ensureParticles(idx, rect);
      const radius = opts.spotlightRadius * 0.75;
      const [r, g, b] = resolvedGlowRgb();
      ctx2d.setTransform(scale, 0, 0, scale, 0, 0);

      for (let i = 0; i < list.length; i += 1) {
        const pt = list[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.y < -4) {
          pt.y = rect.height + 4;
          pt.x = Math.random() * rect.width;
        }
        if (pt.x < -4) pt.x = rect.width + 4;
        if (pt.x > rect.width + 4) pt.x = -4;

        const distRatio = Math.hypot(pt.x - lx, pt.y - ly) / Math.max(1, radius);
        if (distRatio >= 1) continue;
        const falloff = 1 - distRatio * distRatio * (3 - 2 * distRatio);
        const twinkle = 0.55 + 0.45 * Math.sin(now * 0.001 * pt.rate + pt.phase);
        const alpha = st.stars * falloff * twinkle;
        if (alpha < 0.01) continue;
        ctx2d.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx2d.beginPath();
        ctx2d.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx2d.fill();
      }
    }

    function replayCardAnimations(card, animSet) {
      if (!motionAllowed() || !card || typeof card.getAnimations !== 'function') return;
      const anims = card.getAnimations({ subtree: true });
      for (let i = 0; i < anims.length; i += 1) {
        const anim = anims[i];
        const name = anim.animationName || '';
        const timing = anim.effect && typeof anim.effect.getTiming === 'function' ? anim.effect.getTiming() : null;
        if (!animSet.has(name) || !timing || timing.iterations === Infinity) continue;
        const target = typeof KeyframeEffect !== 'undefined' && anim.effect instanceof KeyframeEffect ? anim.effect.target : null;
        if (target instanceof Element && target.classList.contains('magic-bento__cursor')) continue;
        anim.currentTime = 0;
        anim.play();
      }
    }

    function fireShockwave(clientX, clientY, durationSec) {
      if (!motionAllowed()) return;
      if (dirtyRects || !gridRect) measureRects();
      if (!gridRect) return;
      wave.x = clientX;
      wave.y = clientY;
      wave.t = 0;
      wave.duration = durationSec;
      wave.reach =
        Math.max(
          Math.hypot(clientX - gridRect.left, clientY - gridRect.top),
          Math.hypot(clientX - gridRect.right, clientY - gridRect.top),
          Math.hypot(clientX - gridRect.left, clientY - gridRect.bottom),
          Math.hypot(clientX - gridRect.right, clientY - gridRect.bottom)
        ) + 140;
      wake();
    }

    function tick(now) {
      rafId = 0;
      if (!alive || !visible) return;

      const dt = lastTime ? clamp((now - lastTime) / 1000, 0, 0.05) : 1 / 60;
      lastTime = now;
      if (dirtyRects) measureRects();

      const allowMotion = motionAllowed();
      let keepRunning = false;

      const margin = opts.spotlightRadius * 0.5;
      const nearTarget =
        pointer.inside &&
        gridRect &&
        pointer.x > gridRect.left - margin &&
        pointer.x < gridRect.right + margin &&
        pointer.y > gridRect.top - margin &&
        pointer.y < gridRect.bottom + margin
          ? 1
          : 0;

      if (!smoothPtr.ready && nearTarget) {
        smoothPtr.x = pointer.x;
        smoothPtr.y = pointer.y;
        smoothPtr.ready = true;
      }

      const posBlend = allowMotion ? 1 - Math.exp(-dt / 0.05) : 1;
      smoothPtr.x += (pointer.x - smoothPtr.x) * posBlend;
      smoothPtr.y += (pointer.y - smoothPtr.y) * posBlend;

      const nearTau = nearTarget > smoothPtr.near ? 0.12 : 0.4;
      smoothPtr.near += (nearTarget - smoothPtr.near) * (allowMotion ? 1 - Math.exp(-dt / nearTau) : 1);
      if (Math.abs(nearTarget - smoothPtr.near) < 0.002) smoothPtr.near = nearTarget;
      else keepRunning = true;

      if (allowMotion && Math.abs(pointer.x - smoothPtr.x) + Math.abs(pointer.y - smoothPtr.y) > 0.3) {
        keepRunning = true;
      }

      let waveRadius = 0;
      let waveAlpha = 0;
      if (wave.t >= 0 && allowMotion) {
        wave.t += dt;
        const prog = Math.min(1, wave.t / wave.duration);
        waveRadius = wave.reach * (1 - Math.pow(1 - prog, 2.2));
        waveAlpha = Math.pow(1 - prog, 1.3);
        if (prog >= 1) {
          wave.t = -1;
          waveAlpha = 0;
        } else {
          keepRunning = true;
        }
      } else {
        wave.t = -1;
      }

      const substeps = Math.max(1, Math.ceil(dt / (1 / 240)));
      const stepDt = dt / substeps;

      for (let i = 0; i < cards.length; i += 1) {
        const card = cards[i];
        const rect = cellRects[i];
        if (!card || !rect) continue;

        const st = getCardState(i);
        const lx = smoothPtr.x - rect.left;
        const ly = smoothPtr.y - rect.top;
        const rawX = pointer.x - rect.left;
        const rawY = pointer.y - rect.top;
        const isHovered =
          pointer.inside && introDone && rawX >= 0 && rawY >= 0 && rawX <= rect.width && rawY <= rect.height;

        if (isHovered !== st.active) {
          st.active = isHovered;
          if (isHovered) {
            card.setAttribute('data-active', '');
            if (now - (lastReplayAt[i] || -1e9) > 3200 && card.querySelector('.magic-bento__steps')) {
              lastReplayAt[i] = now;
              replayCardAnimations(card, FLOW_HOVER_ANIMS);
            }
          } else {
            card.removeAttribute('data-active');
          }
        }

        const hotTarget = isHovered && opts.enableSpotlight ? 1 : 0;
        const hotTau = hotTarget > st.hot ? 0.14 : 0.32;
        st.hot += (hotTarget - st.hot) * (allowMotion ? 1 - Math.exp(-dt / hotTau) : 1);
        if (Math.abs(hotTarget - st.hot) < 0.002) st.hot = hotTarget;
        else keepRunning = true;

        const nx = clamp(rawX / Math.max(1, rect.width), 0, 1) - 0.5;
        const ny = clamp(rawY / Math.max(1, rect.height), 0, 1) - 0.5;
        const doTilt = isHovered && opts.enableTilt && allowMotion;
        const doMag = isHovered && opts.enableMagnetism && allowMotion;

        const targets = [
          doTilt ? -ny * 2 * MAX_TILT_DEG : 0,
          doTilt ? nx * 2 * MAX_TILT_DEG : 0,
          doMag ? nx * 2 * MAX_MAGNET_PX : 0,
          doMag ? ny * 2 * MAX_MAGNET_PX : 0,
        ];
        const pairs = [
          ['rx', 'vrx'],
          ['ry', 'vry'],
          ['tx', 'vtx'],
          ['ty', 'vty'],
        ];

        for (let pIdx = 0; pIdx < pairs.length; pIdx += 1) {
          const [valK, velK] = pairs[pIdx];
          if (!allowMotion) {
            st[valK] = 0;
            st[velK] = 0;
            continue;
          }
          for (let s = 0; s < substeps; s += 1) {
            st[velK] += (170 * (targets[pIdx] - st[valK]) - 20 * st[velK]) * stepDt;
            st[valK] += st[velK] * stepDt;
          }
          if (Math.abs(targets[pIdx] - st[valK]) < 0.002 && Math.abs(st[velK]) < 0.01) {
            st[valK] = targets[pIdx];
            st[velK] = 0;
          } else {
            keepRunning = true;
          }
        }

        const pressTarget = pointer.down === i && opts.clickEffect && allowMotion ? 0.985 : 1;
        if (!allowMotion) {
          st.press = 1;
          st.vpress = 0;
        } else {
          for (let s = 0; s < substeps; s += 1) {
            st.vpress += (420 * (pressTarget - st.press) - 28 * st.vpress) * stepDt;
            st.press += st.vpress * stepDt;
          }
          if (Math.abs(pressTarget - st.press) < 0.0002 && Math.abs(st.vpress) < 0.001) {
            st.press = pressTarget;
            st.vpress = 0;
          } else {
            keepRunning = true;
          }
        }

        setVar(card, st, '--mb-x', `${lx.toFixed(1)}px`);
        setVar(card, st, '--mb-y', `${ly.toFixed(1)}px`);
        setVar(card, st, '--mb-near', (opts.enableBorderGlow ? smoothPtr.near : 0).toFixed(3));
        setVar(card, st, '--mb-hot', st.hot.toFixed(3));
        setVar(card, st, '--mb-rx', `${st.rx.toFixed(3)}deg`);
        setVar(card, st, '--mb-ry', `${st.ry.toFixed(3)}deg`);
        setVar(card, st, '--mb-tx', `${st.tx.toFixed(2)}px`);
        setVar(card, st, '--mb-ty', `${st.ty.toFixed(2)}px`);
        setVar(card, st, '--mb-press', st.press.toFixed(4));
        setVar(card, st, '--mb-wx', `${(wave.x - rect.left).toFixed(1)}px`);
        setVar(card, st, '--mb-wy', `${(wave.y - rect.top).toFixed(1)}px`);
        setVar(card, st, '--mb-wr', `${waveRadius.toFixed(1)}px`);
        setVar(card, st, '--mb-wa', waveAlpha.toFixed(3));

        if (opts.enableStars && starCanvases[i]) {
          const starTarget = isHovered && allowMotion ? 1 : 0;
          st.stars += (starTarget - st.stars) * (1 - Math.exp(-dt / (starTarget ? 0.3 : 0.5)));
          if (st.stars < 0.004 && !starTarget) st.stars = 0;
          if (st.stars > 0 || starTarget) {
            drawStars(i, rect, st, lx, ly, dt, now);
            st.drawn = true;
            keepRunning = true;
          } else if (st.drawn) {
            drawStars(i, rect, st, lx, ly, dt, now);
            st.drawn = false;
          }
        }
      }

      if (keepRunning && alive && visible) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        lastTime = 0;
      }
    }

    function wake() {
      if (!alive || !visible || rafId) return;
      lastTime = window.performance.now();
      rafId = window.requestAnimationFrame(tick);
    }

    function cardIndexFromTarget(target) {
      if (!(target instanceof Element)) return -1;
      const card = target.closest('.magic-bento__card');
      return card ? cards.indexOf(card) : -1;
    }

    function onPointerMove(event) {
      if (event.pointerType === 'touch') return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.inside = true;
      wake();
    }

    function onPointerOut(event) {
      if (event.relatedTarget) return;
      pointer.inside = false;
      pointer.down = -1;
      wake();
    }

    function onPointerDown(event) {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.inside = true;
      pointer.down = cardIndexFromTarget(event.target);
      wake();
    }

    function onPointerUp() {
      if (pointer.down < 0) return;
      pointer.down = -1;
      wake();
    }

    function onScrollOrResize() {
      dirtyRects = true;
      wake();
    }

    function activateCard(idx, clientX, clientY, event) {
      const card = cards[idx];
      const item = items[idx];
      if (!card || !item) return;

      if (!introDone) {
        if (introObserver) {
          introObserver.disconnect();
          introObserver = null;
        }
        triggerIntro();
      }

      if (opts.clickEffect && motionAllowed()) {
        if (dirtyRects) measureRects();
        if (cells[idx]) cells[idx].style.setProperty('--mb-delay', '0ms');
        fireShockwave(clientX, clientY, 1.1);
        replayCardAnimations(card, REPLAY_ANIM_NAMES);
        lastReplayAt[idx] = window.performance.now();
      }

      if (typeof item.onClick === 'function') item.onClick(event, item, idx);
      if (typeof opts.onItemClick === 'function') opts.onItemClick(item, idx, event);
      wake();
    }

    function onGridClick(event) {
      const idx = cardIndexFromTarget(event.target);
      if (idx < 0) return;
      const card = cards[idx];
      let cx = event.clientX;
      let cy = event.clientY;
      if (event.detail === 0 || (!cx && !cy)) {
        const rect = card.getBoundingClientRect();
        cx = rect.left + rect.width / 2;
        cy = rect.top + rect.height / 2;
      }
      activateCard(idx, cx, cy, event);
    }

    function onGridKeyDown(event) {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const idx = cardIndexFromTarget(event.target);
      if (idx < 0) return;
      const card = cards[idx];
      if (event.target !== card || card.tagName === 'A') return;
      event.preventDefault();
      const rect = card.getBoundingClientRect();
      activateCard(idx, rect.left + rect.width / 2, rect.top + rect.height / 2, event);
    }

    function triggerIntro() {
      if (introDone) return;
      introDone = true;
      cells.forEach((cell, idx) => {
        cell.style.setProperty('--mb-delay', `${idx * INTRO_STAGGER_MS}ms`);
        cell.setAttribute('data-state', 'in');
      });
      measureRects();
      if (motionAllowed()) {
        introWaveTimer = window.setTimeout(() => {
          if (alive && gridRect) fireShockwave(gridRect.left, gridRect.top, 1.7);
        }, 260);
        introDelayClearTimer = window.setTimeout(() => {
          if (!alive) return;
          cells.forEach((cell) => cell.style.setProperty('--mb-delay', '0ms'));
        }, cells.length * INTRO_STAGGER_MS + 2600);
      }
      wake();
    }

    function settleImmediately() {
      if (introObserver) {
        introObserver.disconnect();
        introObserver = null;
      }
      introDone = true;
      cells.forEach((cell) => {
        cell.style.setProperty('--mb-delay', '0ms');
        cell.setAttribute('data-state', 'in');
      });
      if (motionAllowed() && typeof grid.getAnimations === 'function') {
        for (const anim of grid.getAnimations({ subtree: true })) {
          const name = anim.animationName || '';
          const timing = anim.effect && typeof anim.effect.getTiming === 'function' ? anim.effect.getTiming() : null;
          if (REPLAY_ANIM_NAMES.has(name) && timing && timing.iterations !== Infinity) {
            anim.finish();
          }
        }
      }
    }

    function onReducedMotionChange() {
      applyGridAppearance();
      if (prefersReducedMotion()) settleImmediately();
      wake();
    }

    /* --- Mount Observers & Listeners --- */
    applyGridAppearance();
    computeResponsiveColumns();

    const useIntro = motionAllowed() && opts.intro;
    if (useIntro && typeof window.IntersectionObserver === 'function') {
      const top = grid.getBoundingClientRect().top;
      const vh = window.innerHeight || document.documentElement.clientHeight || 900;
      if (top < vh * 0.9) {
        triggerIntro();
      } else {
        introObserver = new window.IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              introObserver?.disconnect();
              introObserver = null;
              triggerIntro();
            }
          },
          { threshold: 0.12 }
        );
        introObserver.observe(grid);
      }
    } else {
      settleImmediately();
    }

    const visibilityObserver =
      typeof window.IntersectionObserver === 'function'
        ? new window.IntersectionObserver((entries) => {
            visible = entries.some((entry) => entry.isIntersecting);
            if (visible) {
              dirtyRects = true;
              wake();
            } else if (rafId) {
              window.cancelAnimationFrame(rafId);
              rafId = 0;
            }
          })
        : null;
    visibilityObserver?.observe(grid);

    const resizeObserver =
      typeof window.ResizeObserver === 'function'
        ? new window.ResizeObserver(() => {
            computeResponsiveColumns();
            wake();
          })
        : null;
    resizeObserver?.observe(grid);

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });
    window.addEventListener('scroll', onScrollOrResize, { passive: true, capture: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    document.addEventListener('pointerout', onPointerOut, { passive: true });
    grid.addEventListener('click', onGridClick);
    grid.addEventListener('keydown', onGridKeyDown);
    reducedMotionMQ?.addEventListener?.('change', onReducedMotionChange);

    measureRects();
    wake();

    function resolveIndex(indexOrId) {
      if (typeof indexOrId === 'number') {
        return indexOrId >= 0 && indexOrId < items.length ? indexOrId : -1;
      }
      if (indexOrId === undefined || indexOrId === null) return -1;
      const key = String(indexOrId);
      return items.findIndex((it) => it && String(it.id) === key);
    }

    return {
      element: grid,
      cards,

      setOptions(partial = {}) {
        if (!alive || !partial || typeof partial !== 'object') return;
        opts = sanitizeOptions({ ...partial, items }, opts);
        grid.className = `magic-bento ${opts.className}`.trim();

        cards.forEach((card, idx) => {
          const item = items[idx] || {};
          if (item.href) return;
          const clickable = Boolean(item.onClick || opts.onItemClick);
          if (clickable) {
            card.setAttribute('data-clickable', '');
            card.setAttribute('role', 'button');
            card.setAttribute('tabindex', '0');
            if (!card.hasAttribute('aria-label')) {
              card.setAttribute('aria-label', item.title || item.label || '');
            }
          } else {
            card.removeAttribute('data-clickable');
            card.removeAttribute('role');
            card.removeAttribute('tabindex');
          }
        });

        if (!opts.enableStars) {
          starCanvases.forEach((cv, idx) => {
            const st = cardStates[idx];
            if (st) {
              st.stars = 0;
              st.drawn = false;
            }
            const ctx2d = cv && typeof cv.getContext === 'function' ? cv.getContext('2d') : null;
            if (ctx2d) {
              ctx2d.setTransform(1, 0, 0, 1, 0, 0);
              ctx2d.clearRect(0, 0, cv.width, cv.height);
            }
          });
        }

        if (!motionAllowed() || !opts.intro) {
          if (introObserver) {
            introObserver.disconnect();
            introObserver = null;
          }
          settleImmediately();
        }

        computeResponsiveColumns();
        applyGridAppearance();
        dirtyRects = true;
        wake();
      },

      setActive(indexOrId) {
        if (!alive) return;
        const targetIdx = resolveIndex(indexOrId);
        cards.forEach((card, idx) => {
          const isAnchor = card.tagName === 'A';
          if (idx === targetIdx) {
            card.setAttribute('data-selected', 'true');
            if (!isAnchor) card.setAttribute('aria-pressed', 'true');
          } else {
            card.removeAttribute('data-selected');
            if (!isAnchor && card.hasAttribute('aria-pressed')) card.setAttribute('aria-pressed', 'false');
          }
        });
      },

      replayVisual(indexOrId) {
        if (!alive || !motionAllowed()) return;
        if (!introDone) {
          if (introObserver) {
            introObserver.disconnect();
            introObserver = null;
          }
          triggerIntro();
          return;
        }
        if (indexOrId === undefined || indexOrId === null) {
          cells.forEach((cell) => cell.style.setProperty('--mb-delay', '0ms'));
          cards.forEach((card) => replayCardAnimations(card, REPLAY_ANIM_NAMES));
          if (dirtyRects) measureRects();
          if (gridRect) fireShockwave(gridRect.left, gridRect.top, 1.4);
          return;
        }
        const idx = resolveIndex(indexOrId);
        if (idx >= 0 && cards[idx]) {
          if (cells[idx]) cells[idx].style.setProperty('--mb-delay', '0ms');
          replayCardAnimations(cards[idx], REPLAY_ANIM_NAMES);
          lastReplayAt[idx] = window.performance.now();
        }
      },

      triggerWave(clientX, clientY) {
        if (!alive || !motionAllowed()) return;
        if (dirtyRects || !gridRect) measureRects();
        if (!gridRect) return;
        const wx = Number.isFinite(Number(clientX)) ? Number(clientX) : gridRect.left + gridRect.width / 2;
        const wy = Number.isFinite(Number(clientY)) ? Number(clientY) : gridRect.top + gridRect.height / 2;
        fireShockwave(wx, wy, 1.15);
      },

      getOptions() {
        return {
          columns: opts.columns,
          rowHeight: opts.rowHeight,
          gap: opts.gap,
          radius: opts.radius,
          theme: opts.theme,
          glowColor: opts.glowColor,
          spotlightRadius: opts.spotlightRadius,
          enableBorderGlow: opts.enableBorderGlow,
          enableSpotlight: opts.enableSpotlight,
          enableStars: opts.enableStars,
          particleCount: opts.particleCount,
          enableTilt: opts.enableTilt,
          enableMagnetism: opts.enableMagnetism,
          clickEffect: opts.clickEffect,
          textAutoHide: opts.textAutoHide,
          intro: opts.intro,
          disableAnimations: opts.disableAnimations,
        };
      },

      destroy() {
        if (!alive) return;
        alive = false;
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        window.clearTimeout(introWaveTimer);
        window.clearTimeout(introDelayClearTimer);
        introObserver?.disconnect();
        visibilityObserver?.disconnect();
        resizeObserver?.disconnect();
        visualCleanups.forEach((fn) => fn());
        visualCleanups.length = 0;
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        window.removeEventListener('scroll', onScrollOrResize, true);
        window.removeEventListener('resize', onScrollOrResize);
        document.removeEventListener('pointerout', onPointerOut);
        grid.removeEventListener('click', onGridClick);
        grid.removeEventListener('keydown', onGridKeyDown);
        reducedMotionMQ?.removeEventListener?.('change', onReducedMotionChange);
        grid.remove();
      },
    };
  }

  const RenoiseMagicBento = {
    version: '1.0.0',
    DEFAULT_OPTIONS,
    DEFAULT_ITEMS,
    BUILTIN_VISUALS: Object.keys(BUILTIN_VISUALS),
    create,
  };

  if (globalScope) {
    globalScope.RenoiseMagicBento = RenoiseMagicBento;
  }
})(typeof window !== 'undefined' ? window : globalThis);
