/* ==========================================================================
   Renoise v2 — Voice Pill Engine (语音录制胶囊)
   Zero-dependency vanilla ES6 port of local React Bits `micro/voice-pill`.

   Source parity audited from:
   - /Users/duomi/Library/Application Support/Nuyoah Desk/ui-lab-previews/
     react-bits/assets/v1/entry-micro-voice-pill-B3YP5WDY.js

   Exposed globally on `window.RenoiseVoicePill`:
   - DEFAULTS
   - create(container, options) -> {
       element,
       start(source?),
       stop(reason?),
       isRecording(),
       setOptions(patch),
       getOptions(),
       destroy()
     }
   ========================================================================== */

(function attachRenoiseVoicePill(globalScope) {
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

  /* --- Exact Upstream Simulated Vocal Speech Envelope --- */
  const SPEECH_PERIOD = 4.8;
  const SYLLABLES = [
    [0.1, 0.16, 0.9],
    [0.3, 0.12, 0.7],
    [0.5, 0.2, 1.0],
    [0.95, 0.14, 0.8],
    [1.15, 0.1, 0.6],
    [1.3, 0.22, 0.95],
    [1.9, 0.16, 0.85],
    [2.12, 0.12, 0.7],
    [2.3, 0.18, 0.9],
    [2.55, 0.1, 0.5],
    [3.05, 0.24, 1.0],
    [3.4, 0.12, 0.75],
    [3.6, 0.16, 0.9],
  ];
  const MIC_BANDS = [
    [1, 4],
    [4, 11],
    [11, 33],
  ];
  const MIC_GAIN = 2.2;
  const MAX_DT = 0.05;
  const SLIDE_DEADZONE_PX = 4;
  const WAVE_SUBSTEPS = 4;
  const WAVE_HISTORY_CAP = 80;
  const SCATTER_DURATION_MS = 180;

  const DEFAULTS = Object.freeze({
    accentColor: '#f5f5f5',
    iconColor: '#a1a1aa',
    background: '#27272a',
    size: 36,
    shape: 'pill',
    reach: 12,
    showTime: true,
    waveform: true,
    slideToCancel: true,
    cancelDistance: 64,
    attack: 40,
    release: 240,
    sensitivity: 1,
    floor: 0.1,
    openDuration: 200,
    pressScale: 0.95,
    mode: 'auto',
    holdAfter: 300,
    reactive: 'simulated',
    disabled: false,
    ariaLabel: '语音输入',
    cancelLabel: 'Cancel',
    className: '',
    onStart: null,
    onStop: null,
  });

  function sampleSimulatedSpeech(seconds) {
    const t = ((seconds % SPEECH_PERIOD) + SPEECH_PERIOD) % SPEECH_PERIOD;
    let level = 0.06;
    for (let i = 0; i < SYLLABLES.length; i += 1) {
      const [start, dur, amp] = SYLLABLES[i];
      const u = (t - start) / dur;
      if (u >= 0 && u <= 1) {
        level = Math.max(level, amp * 0.5 * (1 - Math.cos(2 * Math.PI * u)));
      }
    }
    return level * (0.7 + 0.3 * Math.abs(Math.sin(2 * Math.PI * 7.1 * t)));
  }

  function sampleMicLevel(analyser, buf) {
    analyser.getByteFrequencyData(buf);
    let total = 0;
    for (let i = 0; i < MIC_BANDS.length; i += 1) {
      const [lo, hi] = MIC_BANDS[i];
      let sum = 0;
      for (let bin = lo; bin < hi; bin += 1) sum += buf[bin] || 0;
      total += sum / ((hi - lo) * 255);
    }
    return (total / MIC_BANDS.length) * MIC_GAIN;
  }

  function formatElapsed(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    return `${Math.floor(totalSec / 60)}:${String(totalSec % 60).padStart(2, '0')}`;
  }

  function drawRoundedBar(ctx, x, y, w, h, r) {
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fill();
      return;
    }
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
    ctx.fill();
  }

  function renderWaveform(state, canvas, env, accentColor, floorRatio) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round((rect.width || 68) * dpr));
    const h = Math.max(1, Math.round((rect.height || 24) * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    state.acc = Math.max(state.acc, env);
    state.tick = (state.tick + 1) % WAVE_SUBSTEPS;
    if (state.tick === 0) {
      state.hist.push(state.acc);
      state.acc = 0;
      if (state.hist.length > WAVE_HISTORY_CAP) state.hist.shift();
    }

    const barW = 2 * dpr;
    const pitch = 3 * dpr;
    const subShift = (state.tick / WAVE_SUBSTEPS) * pitch;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = accentColor;

    for (let i = 0; i < state.hist.length; i += 1) {
      const sample = state.hist[state.hist.length - 1 - i];
      const x = w - (i + 1) * pitch - subShift;
      if (x + barW < 0) break;
      const barH = Math.max(barW, (floorRatio + (1 - floorRatio) * sample) * h);
      const edgeU = clamp((x + barW / 2) / (w * 0.55), 0, 1);
      const fade = edgeU * edgeU * (3 - 2 * edgeU);
      ctx.globalAlpha = (0.35 + 0.65 * sample) * fade;
      drawRoundedBar(ctx, x, (h - barH) / 2, barW, barH, barW / 2);
    }
    ctx.globalAlpha = 1;
  }

  function renderScatterFrame(state, canvas, progress, accentColor, floorRatio) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.width || 1;
    const h = canvas.height || 1;
    const barW = 2 * dpr;
    const pitch = 3 * dpr;
    const ease = 1 - Math.pow(1 - clamp(progress, 0, 1), 3);
    const fadeOut = Math.max(0, 1 - ease);

    ctx.clearRect(0, 0, w, h);
    if (fadeOut <= 0.01) return;
    ctx.fillStyle = accentColor;

    for (let i = 0; i < state.scatterBars.length; i += 1) {
      const sample = state.scatterBars[state.scatterBars.length - 1 - i];
      const baseX = w - (i + 1) * pitch;
      if (baseX + barW < 0) break;
      const driftX = -ease * (10 + (i % 5) * 4) * dpr;
      const driftY = ((i % 2 === 0 ? -1 : 1) * (4 + (i % 3) * 3) * ease) * dpr;
      const barH = Math.max(barW, (floorRatio + (1 - floorRatio) * sample) * h * (1 - ease * 0.45));
      ctx.globalAlpha = (0.35 + 0.65 * sample) * fadeOut;
      drawRoundedBar(ctx, baseX + driftX, (h - barH) / 2 + driftY, barW, barH, barW / 2);
    }
    ctx.globalAlpha = 1;
  }

  async function startMicStream(state) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (window.origin === 'null' || !AudioCtx || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('unsupported');
    }
    if (!state.audio) {
      state.audio = { ctx: new AudioCtx() };
    }
    const audio = state.audio;
    if (audio.ctx.state === 'suspended') {
      audio.ctx.resume();
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (!state.listening) {
      stream.getTracks().forEach((tr) => tr.stop());
      return;
    }
    audio.stream = stream;
    audio.src = audio.ctx.createMediaStreamSource(stream);
    audio.analyser = audio.ctx.createAnalyser();
    audio.analyser.fftSize = 256;
    audio.analyser.smoothingTimeConstant = 0;
    audio.src.connect(audio.analyser);
    audio.buf = new Uint8Array(audio.analyser.frequencyBinCount);
  }

  function stopMicStream(state) {
    const audio = state.audio;
    if (audio && audio.stream) {
      audio.stream.getTracks().forEach((tr) => tr.stop());
      if (audio.src) audio.src.disconnect();
      audio.stream = null;
      audio.src = null;
      audio.analyser = null;
      audio.buf = null;
    }
  }

  function sanitizeOptions(raw, fallback) {
    const base = fallback || DEFAULTS;
    const m = { ...base, ...(raw || {}) };
    return {
      accentColor: String(m.accentColor || '#f5f5f5'),
      iconColor: String(m.iconColor || '#a1a1aa'),
      background: String(m.background || '#27272a'),
      size: clamp(Number.isFinite(Number(m.size)) ? Number(m.size) : 36, 22, 64),
      shape: m.shape === 'rounded' ? 'rounded' : 'pill',
      reach: clamp(Number.isFinite(Number(m.reach)) ? Number(m.reach) : 12, 0, 28),
      showTime: m.showTime !== false,
      waveform: m.waveform !== false,
      slideToCancel: m.slideToCancel !== false,
      cancelDistance: clamp(Number.isFinite(Number(m.cancelDistance)) ? Number(m.cancelDistance) : 64, 24, 180),
      attack: clamp(Number.isFinite(Number(m.attack)) ? Number(m.attack) : 40, 5, 300),
      release: clamp(Number.isFinite(Number(m.release)) ? Number(m.release) : 240, 40, 1200),
      sensitivity: clamp(Number.isFinite(Number(m.sensitivity)) ? Number(m.sensitivity) : 1, 0.1, 4),
      floor: clamp(Number.isFinite(Number(m.floor)) ? Number(m.floor) : 0.1, 0, 0.6),
      openDuration: clamp(Number.isFinite(Number(m.openDuration)) ? Number(m.openDuration) : 200, 60, 500),
      pressScale: clamp(Number.isFinite(Number(m.pressScale)) ? Number(m.pressScale) : 0.95, 0.84, 1),
      mode: m.mode === 'hold' || m.mode === 'toggle' ? m.mode : 'auto',
      holdAfter: clamp(Number.isFinite(Number(m.holdAfter)) ? Number(m.holdAfter) : 300, 80, 1000),
      reactive: m.reactive === 'mic' ? 'mic' : 'simulated',
      disabled: Boolean(m.disabled),
      ariaLabel: typeof m.ariaLabel === 'string' && m.ariaLabel ? m.ariaLabel : '语音输入',
      cancelLabel: typeof m.cancelLabel === 'string' ? m.cancelLabel : 'Cancel',
      className: typeof m.className === 'string' ? m.className : '',
      onStart: typeof m.onStart === 'function' ? m.onStart : null,
      onStop: typeof m.onStop === 'function' ? m.onStop : null,
    };
  }

  function resolveElement(input) {
    if (!hasDOM || !input) return null;
    if (typeof input === 'string') return document.querySelector(input);
    return input instanceof Element ? input : null;
  }

  function svgEl(tag, attrs) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, String(v));
      }
    }
    return node;
  }

  function makeMicSvg() {
    const svg = svgEl('svg', {
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
    });
    svg.appendChild(svgEl('rect', { x: '9', y: '2.5', width: '6', height: '11.5', rx: '3' }));
    svg.appendChild(svgEl('path', { d: 'M5.5 10.5a6.5 6.5 0 0 0 13 0' }));
    svg.appendChild(svgEl('path', { d: 'M12 17v4' }));
    svg.appendChild(svgEl('path', { d: 'M9 21h6' }));
    return svg;
  }

  function makeCancelChevronSvg() {
    const svg = svgEl('svg', {
      width: '12',
      height: '12',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2.2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
    });
    svg.appendChild(svgEl('path', { d: 'M15 6l-6 6 6 6' }));
    return svg;
  }

  function create(containerInput, initialOptions = {}) {
    const host = resolveElement(containerInput);
    if (!host) {
      return {
        element: null,
        start() {},
        stop() {},
        isRecording: () => false,
        setOptions() {},
        getOptions: () => ({ ...DEFAULTS }),
        destroy() {},
      };
    }

    let opts = sanitizeOptions(initialOptions, DEFAULTS);
    let alive = true;

    const state = {
      listening: false,
      pressed: false,
      inputMode: 'pointer',
      pointerId: null,
      ownPress: false,
      downX: 0,
      sliding: false,
      hist: [],
      tick: 0,
      acc: 0,
      downAt: 0,
      startedAt: 0,
      raf: 0,
      last: 0,
      env: 0,
      t0: 0,
      audio: null,
      scattering: false,
      scatterStart: 0,
      scatterBars: [],
    };

    const btn = document.createElement('button');
    btn.type = 'button';

    const capsule = document.createElement('span');
    capsule.className = 'voice-pill__capsule';
    capsule.setAttribute('aria-hidden', 'true');

    const waveCanvas = document.createElement('canvas');
    waveCanvas.className = 'voice-pill__wave';
    waveCanvas.setAttribute('aria-hidden', 'true');

    const cancelWrap = document.createElement('span');
    cancelWrap.className = 'voice-pill__cancel';
    cancelWrap.setAttribute('aria-hidden', 'true');
    const cancelText = document.createElement('span');
    cancelWrap.append(makeCancelChevronSvg(), cancelText);

    const timeEl = document.createElement('span');
    timeEl.className = 'voice-pill__time';
    timeEl.setAttribute('aria-hidden', 'true');
    timeEl.textContent = '0:00';

    const glyph = document.createElement('span');
    glyph.className = 'voice-pill__glyph';
    const micWrap = document.createElement('span');
    micWrap.className = 'voice-pill__mic';
    micWrap.appendChild(makeMicSvg());
    const stopSquare = document.createElement('span');
    stopSquare.className = 'voice-pill__stop';
    stopSquare.setAttribute('aria-hidden', 'true');
    glyph.append(micWrap, stopSquare);

    btn.append(capsule, waveCanvas, cancelWrap, timeEl, glyph);
    host.innerHTML = '';
    host.appendChild(btn);

    function syncVisualProps() {
      const size = opts.size;
      const radius = opts.shape === 'rounded' ? Math.round(size * 0.29) : size / 2;
      const hit = Math.max(0, Math.min(10, (44 - size) / 2));
      const timeSize = Math.max(10, Math.round(size * 0.36));
      const clockW = opts.showTime ? Math.round(timeSize * 2.5) + 4 : 0;
      const waveW = opts.waveform ? Math.round(size * 1.9) : 0;
      const extra = clockW + waveW;

      btn.className = `voice-pill${opts.className ? ` ${opts.className}` : ''}`;
      btn.disabled = opts.disabled;
      if (opts.disabled) btn.setAttribute('aria-disabled', 'true');
      else btn.removeAttribute('aria-disabled');
      btn.setAttribute('aria-label', opts.ariaLabel);
      btn.setAttribute('aria-pressed', state.listening ? 'true' : 'false');
      btn.setAttribute('data-state', state.listening ? 'listening' : 'idle');
      btn.setAttribute('data-input', state.inputMode);

      if (state.pressed) btn.setAttribute('data-pressed', '');
      else btn.removeAttribute('data-pressed');

      if (opts.showTime) btn.setAttribute('data-time', '');
      else btn.removeAttribute('data-time');

      btn.style.setProperty('--vp-accent', opts.accentColor);
      btn.style.setProperty('--vp-icon', opts.iconColor);
      btn.style.setProperty('--vp-bg', opts.background);
      btn.style.setProperty('--vp-size', `${size}px`);
      btn.style.setProperty('--vp-radius', `${radius}px`);
      btn.style.setProperty('--vp-reach', `${opts.reach}px`);
      btn.style.setProperty('--vp-extra', `${extra}px`);
      btn.style.setProperty('--vp-clock-w', `${clockW}px`);
      btn.style.setProperty('--vp-wave-w', `${waveW}px`);
      btn.style.setProperty('--vp-stop', `${Math.round(size * 0.32)}px`);
      btn.style.setProperty('--vp-icon-size', `${Math.round(size * 0.54)}px`);
      btn.style.setProperty('--vp-time-size', `${timeSize}px`);
      btn.style.setProperty('--vp-open', `${opts.openDuration}ms`);
      btn.style.setProperty('--vp-press', String(opts.pressScale));
      btn.style.setProperty('--vp-hit', `${hit}px`);

      waveCanvas.style.display = opts.waveform ? '' : 'none';
      cancelWrap.style.display = opts.slideToCancel ? '' : 'none';
      timeEl.style.display = opts.showTime ? '' : 'none';
      cancelText.textContent = opts.cancelLabel;
    }

    function resetSlide() {
      state.sliding = false;
      delete btn.dataset.sliding;
      btn.style.setProperty('--vp-slide', '0px');
      btn.style.setProperty('--vp-cancel', '0');
    }

    function setPressed(next) {
      if (state.pressed === next) return;
      state.pressed = next;
      if (next) {
        btn.setAttribute('data-pressed', '');
        window.addEventListener('blur', onWindowBlur);
        document.addEventListener('visibilitychange', onVisibilityChange);
      } else {
        btn.removeAttribute('data-pressed');
        window.removeEventListener('blur', onWindowBlur);
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
    }

    function loop(now) {
      state.raf = 0;
      if (!alive) return;

      if (state.scattering && !state.listening) {
        const elapsed = now - state.scatterStart;
        const p = elapsed / SCATTER_DURATION_MS;
        renderScatterFrame(state, waveCanvas, p, opts.accentColor, opts.floor);
        if (p < 1) {
          state.raf = window.requestAnimationFrame(loop);
        } else {
          state.scattering = false;
          state.scatterBars = [];
          delete btn.dataset.scattering;
        }
        return;
      }

      if (!state.listening) return;

      const dt = Math.min(Math.max(0, (now - state.last) / 1000), MAX_DT);
      state.last = now;

      let raw = 0;
      if (state.audio && state.audio.analyser && state.audio.buf) {
        raw = sampleMicLevel(state.audio.analyser, state.audio.buf);
      } else if (opts.reactive !== 'mic') {
        raw = sampleSimulatedSpeech((now - state.t0) / 1000);
      }

      const gained = Math.min(1, raw * opts.sensitivity);
      const tau = Math.max(1, gained > state.env ? opts.attack : opts.release) / 1000;
      state.env += (gained - state.env) * (1 - Math.exp(-dt / tau));

      if (opts.showTime) {
        const formatted = formatElapsed(now - state.startedAt);
        if (timeEl.textContent !== formatted) timeEl.textContent = formatted;
      }

      if (opts.waveform) {
        renderWaveform(state, waveCanvas, state.env, opts.accentColor, opts.floor);
      }

      if (state.listening) {
        state.raf = window.requestAnimationFrame(loop);
      }
    }

    function startRecording(inputMode = 'pointer') {
      if (!alive || state.listening || opts.disabled) return;
      state.scattering = false;
      state.scatterBars = [];
      delete btn.dataset.scattering;

      state.listening = true;
      state.hist = [];
      state.tick = 0;
      state.acc = 0;
      state.env = 0;
      state.startedAt = window.performance.now();
      state.t0 = state.startedAt;
      state.last = state.startedAt;
      state.inputMode = inputMode === 'key' ? 'key' : 'pointer';
      timeEl.textContent = '0:00';

      btn.setAttribute('data-state', 'listening');
      btn.setAttribute('aria-pressed', 'true');
      btn.setAttribute('data-input', state.inputMode);

      if (!state.raf) {
        state.raf = window.requestAnimationFrame(loop);
      }

      if (opts.onStart) {
        opts.onStart({ source: opts.reactive });
      }

      if (opts.reactive === 'mic') {
        startMicStream(state).catch(() => stopRecording('mic-denied'));
      }
    }

    function stopRecording(reason = 'manual') {
      if (!state.listening) return;
      const duration = Math.max(0, Math.round(window.performance.now() - state.startedAt));
      const snapHist = reason === 'cancel' && opts.waveform && !prefersReducedMotion() ? state.hist.slice() : null;

      state.listening = false;
      stopMicStream(state);
      state.inputMode = reason === 'key' || reason === 'escape' ? 'key' : 'pointer';

      btn.setAttribute('data-state', 'idle');
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('data-input', state.inputMode);

      if (snapHist && snapHist.length && alive) {
        state.scattering = true;
        state.scatterStart = window.performance.now();
        state.scatterBars = snapHist;
        btn.dataset.scattering = '';
        if (!state.raf) {
          state.raf = window.requestAnimationFrame(loop);
        }
      } else if (state.raf) {
        window.cancelAnimationFrame(state.raf);
        state.raf = 0;
      }

      if (opts.onStop) {
        opts.onStop({ reason, duration });
      }
    }

    function attachWindowDragListeners() {
      window.addEventListener('pointermove', onPointerMove, true);
      window.addEventListener('pointerup', onPointerEnd, true);
      window.addEventListener('pointercancel', onPointerEnd, true);
    }

    function detachWindowDragListeners() {
      window.removeEventListener('pointermove', onPointerMove, true);
      window.removeEventListener('pointerup', onPointerEnd, true);
      window.removeEventListener('pointercancel', onPointerEnd, true);
    }

    function onWindowBlur() {
      state.pointerId = null;
      detachWindowDragListeners();
      setPressed(false);
      if (state.sliding) resetSlide();
      stopRecording('blur');
    }

    function onVisibilityChange() {
      if (document.hidden) onWindowBlur();
    }

    function onPointerDown(event) {
      if (opts.disabled || event.button !== 0 || event.isPrimary === false || state.pointerId !== null) return;
      state.pointerId = event.pointerId ?? 1;
      state.downX = Number.isFinite(event.clientX) ? event.clientX : 0;
      state.downAt = window.performance.now();
      try {
        if (typeof btn.setPointerCapture === 'function') btn.setPointerCapture(state.pointerId);
      } catch (_err) {
        // Synthetic or non-capturable pointer ids still work via window capture listeners
      }
      attachWindowDragListeners();
      setPressed(true);
      state.ownPress = !state.listening;
      if (!state.listening) {
        startRecording('pointer');
      }
    }

    function onPointerMove(event) {
      const pid = event.pointerId ?? 1;
      if (state.pointerId === null || state.pointerId !== pid) return;
      if (!opts.slideToCancel || !state.listening) return;
      const clientX = Number.isFinite(event.clientX) ? event.clientX : state.downX;
      const dx = clientX - state.downX;
      if (!state.sliding && dx > -SLIDE_DEADZONE_PX) return;
      state.sliding = true;
      btn.dataset.sliding = '';
      const dist = clamp(-dx, 0, opts.cancelDistance + 24);
      btn.style.setProperty('--vp-slide', `${-dist}px`);
      const progress = Math.min(1, dist / opts.cancelDistance);
      btn.style.setProperty('--vp-cancel', progress.toFixed(3));
      if (progress >= 1) {
        resetSlide();
        stopRecording('cancel');
      }
    }

    function onPointerEnd(event) {
      const pid = event.pointerId ?? 1;
      if (state.pointerId === null || pid !== state.pointerId) return;
      const releasedId = state.pointerId;
      state.pointerId = null;
      detachWindowDragListeners();
      setPressed(false);
      const finalX = Number.isFinite(event.clientX) ? event.clientX : state.downX;
      const finalDx = finalX - state.downX;
      if (state.sliding) resetSlide();
      try {
        if (typeof btn.hasPointerCapture === 'function' && btn.hasPointerCapture(releasedId)) {
          btn.releasePointerCapture(releasedId);
        }
      } catch (_err) {
        // Ignore synthetic pointer ids
      }
      if (!state.listening) return;

      // Always cancel immediately if released past cancelDistance, even on fast drags (< holdAfter)
      if (opts.slideToCancel && -finalDx >= opts.cancelDistance) {
        stopRecording('cancel');
        return;
      }

      const heldMs = window.performance.now() - state.downAt;
      const stopOnRelease = opts.mode === 'hold' || (opts.mode === 'auto' && heldMs >= opts.holdAfter);
      if (state.ownPress) {
        if (stopOnRelease) stopRecording('release');
      } else {
        stopRecording(heldMs < opts.holdAfter ? 'tap' : 'release');
      }
    }

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        if (state.listening) {
          event.preventDefault();
          stopRecording('escape');
        }
        return;
      }
      if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
        event.preventDefault();
        if (state.listening) stopRecording('key');
        else startRecording('key');
      }
    }

    function onClick(event) {
      if (event.detail === 0 && state.pointerId === null && !event.pointerType) {
        if (state.listening) stopRecording('key');
        else startRecording('key');
      }
    }

    function onContextMenu(event) {
      event.preventDefault();
    }

    syncVisualProps();

    btn.addEventListener('pointerdown', onPointerDown);
    btn.addEventListener('keydown', onKeyDown);
    btn.addEventListener('click', onClick);
    btn.addEventListener('contextmenu', onContextMenu);

    return {
      element: btn,

      start(source) {
        startRecording(source === 'key' ? 'key' : 'pointer');
      },

      stop(reason = 'manual') {
        stopRecording(reason);
      },

      isRecording() {
        return state.listening;
      },

      setOptions(patch = {}) {
        if (!alive || !patch || typeof patch !== 'object') return;
        opts = sanitizeOptions(patch, opts);
        if (opts.disabled && state.listening) {
          stopRecording('disabled');
        }
        syncVisualProps();
      },

      getOptions() {
        return {
          accentColor: opts.accentColor,
          iconColor: opts.iconColor,
          background: opts.background,
          size: opts.size,
          shape: opts.shape,
          reach: opts.reach,
          showTime: opts.showTime,
          waveform: opts.waveform,
          slideToCancel: opts.slideToCancel,
          cancelDistance: opts.cancelDistance,
          attack: opts.attack,
          release: opts.release,
          sensitivity: opts.sensitivity,
          floor: opts.floor,
          openDuration: opts.openDuration,
          pressScale: opts.pressScale,
          mode: opts.mode,
          holdAfter: opts.holdAfter,
          reactive: opts.reactive,
          disabled: opts.disabled,
          ariaLabel: opts.ariaLabel,
          cancelLabel: opts.cancelLabel,
          className: opts.className,
        };
      },

      destroy() {
        if (!alive) return;
        alive = false;
        stopRecording('unmount');
        if (state.raf) {
          window.cancelAnimationFrame(state.raf);
          state.raf = 0;
        }
        state.pointerId = null;
        detachWindowDragListeners();
        setPressed(false);
        resetSlide();
        if (state.audio && state.audio.ctx && typeof state.audio.ctx.close === 'function') {
          try {
            state.audio.ctx.close();
          } catch (_err) {
            // Ignore closed audio context
          }
        }
        state.audio = null;
        btn.removeEventListener('pointerdown', onPointerDown);
        btn.removeEventListener('keydown', onKeyDown);
        btn.removeEventListener('click', onClick);
        btn.removeEventListener('contextmenu', onContextMenu);
        btn.remove();
      },
    };
  }

  const RenoiseVoicePill = {
    version: '1.0.0',
    DEFAULTS,
    create,
  };

  if (globalScope) {
    globalScope.RenoiseVoicePill = RenoiseVoicePill;
  }
})(typeof window !== 'undefined' ? window : globalThis);
