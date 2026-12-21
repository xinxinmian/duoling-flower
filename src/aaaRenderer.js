/* ============================================================================
 * 多灵球的花店 · AAA 电影级大气渲染、多平面 2.5D 视差、丝绸转场与摄影模式引擎
 * Module: src/aaaRenderer.js -> window.ClayAAARenderer
 * Standalone pillar module (zero external dependencies, zero OS emojis).
 * ============================================================================ */
(function (global) {
  'use strict';

  if (global.ClayAAARenderer && global.ClayAAARenderer.__version === '8.0.0') {
    return;
  }

  const STORAGE_KEY = 'duoling_peach_aaa_gfx_v1';
  const WATERMARK_TEXT = 'PEACH BAY  ·  FLORIST';

  const VALID_SCENES = new Set(['title', 'lobby', 'studio', 'plaza', 'beach', 'market', 'theater']);
  const VALID_QUALITIES = new Set(['ultra', 'high', 'perf']);
  const VALID_STUDIO_MOODS = new Set(['morning', 'lantern', 'starlight']);

  const QUALITY_PRESETS = {
    ultra: {
      dprDesktop: 2.0,
      dprMobile: 1.5,
      bokehCount: 14,
      moteCount: 44,
      petalCount: 15,
      fireflyCount: 18,
      rainCount: 84,
      streakCount: 13,
      godRayCount: 5,
      trailEnabled: true,
      maxTrail: 28,
      grainEnabled: true,
      grainAlpha: 0.03,
      lanternFlicker: true,
      bloomStrength: 1.0
    },
    high: {
      dprDesktop: 1.5,
      dprMobile: 1.25,
      bokehCount: 9,
      moteCount: 28,
      petalCount: 10,
      fireflyCount: 12,
      rainCount: 54,
      streakCount: 8,
      godRayCount: 3,
      trailEnabled: true,
      maxTrail: 18,
      grainEnabled: true,
      grainAlpha: 0.022,
      lanternFlicker: true,
      bloomStrength: 0.88
    },
    perf: {
      dprDesktop: 1.0,
      dprMobile: 1.0,
      bokehCount: 4,
      moteCount: 14,
      petalCount: 5,
      fireflyCount: 6,
      rainCount: 28,
      streakCount: 0,
      godRayCount: 2,
      trailEnabled: false,
      maxTrail: 0,
      grainEnabled: false,
      grainAlpha: 0,
      lanternFlicker: true,
      bloomStrength: 0.72
    }
  };

  // Atmospheric lighting & color recipes (RGB tuples for smooth interpolation)
  const ATMOSPHERE_PROFILES = {
    sunny: {
      rayRGB: [255, 232, 178],
      rayAlpha: 0.21,
      bokehRGB: [255, 224, 152],
      moteRGB: [255, 244, 206],
      vignetteRGB: [52, 29, 12],
      vignetteAlpha: 0.22,
      bloomRGB: [255, 226, 162],
      bloomAlpha: 0.14,
      lanternAlpha: 0.30,
      petalWeight: 0.85,
      fireflyWeight: 0.0,
      rainWeight: 0.0,
      petalPalette: ['#f7cad4', '#fde3c8', '#f5b8c2', '#fff1db', '#e8c49b']
    },
    morning: {
      rayRGB: [255, 238, 196],
      rayAlpha: 0.20,
      bokehRGB: [255, 236, 184],
      moteRGB: [255, 250, 226],
      vignetteRGB: [48, 30, 15],
      vignetteAlpha: 0.18,
      bloomRGB: [255, 238, 194],
      bloomAlpha: 0.13,
      lanternAlpha: 0.24,
      petalWeight: 0.75,
      fireflyWeight: 0.0,
      rainWeight: 0.0,
      petalPalette: ['#fae0e4', '#fff2d8', '#f3c6cf', '#e4ecd6', '#fbd9bc']
    },
    breeze: {
      rayRGB: [255, 236, 186],
      rayAlpha: 0.19,
      bokehRGB: [255, 220, 176],
      moteRGB: [255, 246, 214],
      vignetteRGB: [46, 30, 16],
      vignetteAlpha: 0.20,
      bloomRGB: [255, 230, 178],
      bloomAlpha: 0.12,
      lanternAlpha: 0.26,
      petalWeight: 1.35,
      fireflyWeight: 0.08,
      rainWeight: 0.0,
      petalPalette: ['#f6becb', '#fbd5c4', '#f1a7ba', '#fff2df', '#d7e3c3']
    },
    dusk: {
      rayRGB: [255, 192, 118],
      rayAlpha: 0.25,
      bokehRGB: [255, 190, 110],
      moteRGB: [255, 224, 156],
      vignetteRGB: [48, 22, 12],
      vignetteAlpha: 0.30,
      bloomRGB: [255, 186, 108],
      bloomAlpha: 0.18,
      lanternAlpha: 0.42,
      petalWeight: 1.0,
      fireflyWeight: 0.72,
      rainWeight: 0.0,
      petalPalette: ['#f2a679', '#f6c88a', '#e3876b', '#f8d8a8', '#d99a64']
    },
    lantern: {
      rayRGB: [255, 206, 128],
      rayAlpha: 0.23,
      bokehRGB: [255, 202, 116],
      moteRGB: [255, 234, 172],
      vignetteRGB: [42, 21, 9],
      vignetteAlpha: 0.28,
      bloomRGB: [255, 206, 122],
      bloomAlpha: 0.18,
      lanternAlpha: 0.48,
      petalWeight: 0.55,
      fireflyWeight: 0.42,
      rainWeight: 0.0,
      petalPalette: ['#f7d294', '#f2b880', '#fae4b4', '#e5a468', '#f5c2a8']
    },
    rain: {
      rayRGB: [194, 214, 234],
      rayAlpha: 0.14,
      bokehRGB: [212, 226, 242],
      moteRGB: [228, 238, 248],
      vignetteRGB: [22, 29, 44],
      vignetteAlpha: 0.34,
      bloomRGB: [255, 204, 134],
      bloomAlpha: 0.11,
      lanternAlpha: 0.46,
      petalWeight: 0.25,
      fireflyWeight: 0.0,
      rainWeight: 1.0,
      petalPalette: ['#d5c4dc', '#e5d4e8', '#c4d2de', '#f2dce2', '#b9c9d6']
    },
    night: {
      rayRGB: [164, 192, 246],
      rayAlpha: 0.15,
      bokehRGB: [255, 212, 136],
      moteRGB: [222, 232, 255],
      vignetteRGB: [15, 20, 42],
      vignetteAlpha: 0.38,
      bloomRGB: [188, 208, 255],
      bloomAlpha: 0.12,
      lanternAlpha: 0.52,
      petalWeight: 0.22,
      fireflyWeight: 1.0,
      rainWeight: 0.0,
      petalPalette: ['#c9d6f4', '#f7d89c', '#b7c7eb', '#e9d8f4', '#fae4b4']
    },
    starlight: {
      rayRGB: [176, 202, 252],
      rayAlpha: 0.17,
      bokehRGB: [248, 214, 148],
      moteRGB: [232, 240, 255],
      vignetteRGB: [16, 22, 46],
      vignetteAlpha: 0.35,
      bloomRGB: [204, 220, 255],
      bloomAlpha: 0.13,
      lanternAlpha: 0.44,
      petalWeight: 0.30,
      fireflyWeight: 1.0,
      rainWeight: 0.0,
      petalPalette: ['#d8e2fc', '#fbe0a2', '#c8b6eb', '#eef3ff', '#f3c6d8']
    }
  };

  // Architectural light anchors tuned to FairyClayAtelier scene artwork
  const SCENE_RIGS = {
    title: {
      rayScale: 1.15,
      moteScale: 1.15,
      bokehScale: 1.18,
      petalScale: 1.05,
      fireflyBoost: 0.0,
      centerClear: 0.0,
      lanterns: [{ x: 0.132, y: 0.362, r: 0.22, weight: 1.0 }],
      rays: [
        { ox: 0.13, oy: 0.18, angle: 0.48, w0: 0.04, w1: 0.22, len: 0.92, phase: 0.0, alpha: 0.72 },
        { ox: 0.45, oy: 0.16, angle: 0.36, w0: 0.07, w1: 0.26, len: 0.96, phase: 1.3, alpha: 1.0 },
        { ox: 0.56, oy: 0.18, angle: 0.38, w0: 0.06, w1: 0.23, len: 0.94, phase: 2.4, alpha: 0.88 },
        { ox: 0.82, oy: 0.24, angle: 0.32, w0: 0.06, w1: 0.20, len: 0.88, phase: 3.7, alpha: 0.76 },
        { ox: 0.34, oy: 0.08, angle: 0.42, w0: 0.04, w1: 0.16, len: 0.82, phase: 4.8, alpha: 0.58 }
      ]
    },
    lobby: {
      rayScale: 1.0,
      moteScale: 1.0,
      bokehScale: 0.96,
      petalScale: 0.9,
      fireflyBoost: 0.0,
      centerClear: 0.0,
      lanterns: [{ x: 0.132, y: 0.362, r: 0.21, weight: 1.0 }],
      rays: [
        { ox: 0.13, oy: 0.20, angle: 0.46, w0: 0.035, w1: 0.19, len: 0.88, phase: 0.2, alpha: 0.65 },
        { ox: 0.46, oy: 0.18, angle: 0.35, w0: 0.065, w1: 0.24, len: 0.94, phase: 1.4, alpha: 0.95 },
        { ox: 0.57, oy: 0.20, angle: 0.37, w0: 0.055, w1: 0.21, len: 0.90, phase: 2.6, alpha: 0.82 },
        { ox: 0.83, oy: 0.26, angle: 0.30, w0: 0.055, w1: 0.18, len: 0.86, phase: 3.9, alpha: 0.72 },
        { ox: 0.32, oy: 0.10, angle: 0.40, w0: 0.04, w1: 0.15, len: 0.78, phase: 5.1, alpha: 0.50 }
      ]
    },
    studio: {
      rayScale: 0.72,
      moteScale: 0.78,
      bokehScale: 0.70,
      petalScale: 0.45,
      fireflyBoost: 0.0,
      centerClear: 0.48,
      lanterns: [{ x: 0.10, y: 0.20, r: 0.22, weight: 0.48 }],
      rays: [
        { ox: 0.06, oy: -0.02, angle: 0.52, w0: 0.07, w1: 0.24, len: 0.86, phase: 0.4, alpha: 0.86 },
        { ox: 0.22, oy: -0.04, angle: 0.48, w0: 0.06, w1: 0.21, len: 0.80, phase: 1.9, alpha: 0.68 },
        { ox: 0.88, oy: -0.02, angle: -0.45, w0: 0.05, w1: 0.18, len: 0.74, phase: 3.2, alpha: 0.52 },
        { ox: 0.14, oy: 0.05, angle: 0.56, w0: 0.04, w1: 0.15, len: 0.72, phase: 4.4, alpha: 0.44 },
        { ox: 0.76, oy: -0.04, angle: -0.38, w0: 0.04, w1: 0.14, len: 0.68, phase: 5.5, alpha: 0.38 }
      ]
    },
    plaza: {
      rayScale: 1.06,
      moteScale: 0.92,
      bokehScale: 1.05,
      petalScale: 0.82,
      fireflyBoost: 0.88,
      centerClear: 0.0,
      lanterns: [
        { x: 0.50, y: 0.41, r: 0.20, weight: 0.68 },
        { x: 0.65, y: 0.36, r: 0.16, weight: 0.54 }
      ],
      rays: [
        { ox: 0.50, oy: 0.36, angle: -0.26, w0: 0.05, w1: 0.22, len: 0.78, phase: 0.3, alpha: 0.84 },
        { ox: 0.54, oy: 0.35, angle: 0.22, w0: 0.055, w1: 0.24, len: 0.80, phase: 1.7, alpha: 0.92 },
        { ox: 0.65, oy: 0.32, angle: 0.44, w0: 0.045, w1: 0.20, len: 0.76, phase: 2.9, alpha: 0.82 },
        { ox: 0.45, oy: 0.34, angle: -0.48, w0: 0.04, w1: 0.18, len: 0.72, phase: 4.1, alpha: 0.64 },
        { ox: 0.60, oy: 0.28, angle: 0.08, w0: 0.04, w1: 0.16, len: 0.70, phase: 5.2, alpha: 0.55 }
      ]
    },
    beach: {
      rayScale: 1.05,
      moteScale: 0.95,
      bokehScale: 0.92,
      petalScale: 0.65,
      fireflyBoost: 0.0,
      centerClear: 0.0,
      lanterns: [{ x: 0.228, y: 0.618, r: 0.11, weight: 0.76 }],
      rays: [
        { ox: 0.10, oy: -0.04, angle: 0.54, w0: 0.08, w1: 0.28, len: 0.98, phase: 0.1, alpha: 0.95 },
        { ox: 0.24, oy: -0.05, angle: 0.46, w0: 0.07, w1: 0.24, len: 0.94, phase: 1.5, alpha: 0.84 },
        { ox: 0.40, oy: -0.04, angle: 0.38, w0: 0.06, w1: 0.21, len: 0.88, phase: 2.8, alpha: 0.70 },
        { ox: 0.04, oy: 0.04, angle: 0.62, w0: 0.05, w1: 0.19, len: 0.84, phase: 4.0, alpha: 0.60 },
        { ox: 0.54, oy: -0.05, angle: 0.30, w0: 0.045, w1: 0.16, len: 0.78, phase: 5.1, alpha: 0.48 }
      ]
    },
    market: {
      rayScale: 1.02,
      moteScale: 1.0,
      bokehScale: 0.96,
      petalScale: 1.18,
      fireflyBoost: 0.0,
      centerClear: 0.0,
      lanterns: [
        { x: 0.122, y: 0.392, r: 0.10, weight: 0.62 },
        { x: 0.305, y: 0.405, r: 0.09, weight: 0.56 },
        { x: 0.708, y: 0.405, r: 0.09, weight: 0.56 },
        { x: 0.900, y: 0.392, r: 0.10, weight: 0.62 }
      ],
      rays: [
        { ox: 0.52, oy: -0.04, angle: 0.16, w0: 0.08, w1: 0.28, len: 0.96, phase: 0.5, alpha: 0.92 },
        { ox: 0.62, oy: -0.04, angle: -0.10, w0: 0.07, w1: 0.24, len: 0.92, phase: 1.8, alpha: 0.84 },
        { ox: 0.42, oy: -0.03, angle: 0.28, w0: 0.055, w1: 0.20, len: 0.86, phase: 3.1, alpha: 0.68 },
        { ox: 0.70, oy: -0.03, angle: -0.24, w0: 0.05, w1: 0.18, len: 0.82, phase: 4.3, alpha: 0.58 },
        { ox: 0.56, oy: -0.02, angle: 0.04, w0: 0.045, w1: 0.17, len: 0.88, phase: 5.4, alpha: 0.52 }
      ]
    },
    theater: {
      rayScale: 0.85,
      moteScale: 0.86,
      bokehScale: 0.95,
      petalScale: 0.55,
      fireflyBoost: 0.25,
      centerClear: 0.28,
      lanterns: [{ x: 0.14, y: 0.22, r: 0.20, weight: 0.58 }],
      rays: [
        { ox: 0.16, oy: -0.04, angle: 0.44, w0: 0.07, w1: 0.24, len: 0.92, phase: 0.6, alpha: 0.84 },
        { ox: 0.84, oy: -0.04, angle: -0.44, w0: 0.07, w1: 0.24, len: 0.92, phase: 2.2, alpha: 0.78 },
        { ox: 0.50, oy: -0.06, angle: 0.0, w0: 0.08, w1: 0.28, len: 0.88, phase: 3.7, alpha: 0.58 },
        { ox: 0.28, oy: -0.04, angle: 0.34, w0: 0.05, w1: 0.17, len: 0.80, phase: 4.9, alpha: 0.46 },
        { ox: 0.72, oy: -0.04, angle: -0.34, w0: 0.05, w1: 0.17, len: 0.80, phase: 5.8, alpha: 0.44 }
      ]
    }
  };

  const BURST_PALETTES = {
    gold: ['#ffe394', '#f7c55f', '#fff3c4', '#e8a848', '#f9d889'],
    sakura: ['#f9c6d4', '#f5a5bc', '#ffe3ec', '#f8d2c6', '#fff2f5'],
    celebrate: ['#ffd972', '#f8b2c4', '#fff0c2', '#f39d7b', '#cde0b2', '#fae09b'],
    cat: ['#f8c37c', '#ffe2ab', '#f4a892', '#fff3d6', '#e9ad62'],
    starlight: ['#cde0ff', '#ffe29c', '#d5c4f8', '#f2f6ff', '#a8c6fa'],
    wax: ['#d66472', '#f0bf62', '#f7dce0', '#b84252', '#ffe2a6'],
    autumn: ['#f0a35c', '#e57c52', '#f6cb78', '#d98c46', '#fae0a8']
  };

  // Internal helpers
  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }
  function rand(min, max) {
    return min + Math.random() * (max - min);
  }
  function normalizeWeather(id) {
    if (!id || typeof id !== 'string') return 'sunny';
    const low = id.trim().toLowerCase();
    if (low === 'sunset' || low === 'golden' || low === 'amber') return 'dusk';
    if (ATMOSPHERE_PROFILES[low]) return low;
    return 'sunny';
  }
  function normalizeOverride(mood) {
    if (!mood || typeof mood !== 'string') return 'auto';
    const low = mood.trim().toLowerCase();
    if (low === 'auto' || low === 'none' || low === 'default') return 'auto';
    if (low === 'sunset') return 'dusk';
    if (ATMOSPHERE_PROFILES[low]) return low;
    return 'auto';
  }
  function createOffscreenCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }
  function rgbStr(rgb, a) {
    return 'rgba(' + Math.round(rgb[0]) + ',' + Math.round(rgb[1]) + ',' + Math.round(rgb[2]) + ',' + clamp(a, 0, 1).toFixed(4) + ')';
  }

  // Runtime state
  const config = {
    quality: 'ultra',
    parallaxEnabled: true,
    particlesEnabled: true,
    letterbox: false,
    cssVarOnly: false,
    fxZIndex: 61,
    transitionZIndex: 1600
  };

  const state = {
    initialized: false,
    running: false,
    paused: false,
    scene: 'title',
    weather: 'sunny',
    studioMood: 'morning',
    lightingOverride: 'auto',
    photoMode: false,
    letterbox: false,
    reducedMotion: false,
    isMobile: false,
    supportsCssTranslate: false,
    width: 1280,
    height: 800,
    dpr: 1,
    time: 0,
    fpsAvg: 60,
    frameCount: 0
  };

  // Current interpolated atmospheric parameters
  const curAtmo = {
    rayRGB: [255, 232, 178],
    rayAlpha: 0.21,
    bokehRGB: [255, 224, 152],
    moteRGB: [255, 244, 206],
    vignetteRGB: [52, 29, 12],
    vignetteAlpha: 0.22,
    bloomRGB: [255, 226, 162],
    bloomAlpha: 0.14,
    lanternAlpha: 0.30,
    petalWeight: 0.85,
    fireflyWeight: 0.0,
    rainWeight: 0.0
  };

  // Pointer & spring-damped parallax state
  const pointer = {
    rawX: 0.5,
    rawY: 0.5,
    targetX: 0,
    targetY: 0,
    px: 0,
    py: 0,
    vx: 0,
    vy: 0,
    screenX: -999,
    screenY: -999,
    prevScreenX: -999,
    prevScreenY: -999,
    velX: 0,
    velY: 0,
    lastMoveAt: 0,
    active: false,
    trailCarry: 0
  };

  // DOM & canvas handles
  let fxCanvas = null;
  let fxCtx = null;
  let transCanvas = null;
  let transCtx = null;
  let rafId = 0;
  let lastFrameTs = 0;
  let settingsBridge = null;
  let reducedMotionMql = null;

  // Offscreen cached textures & sprites (zero per-frame gradient allocations for particles)
  let sprites = null;
  let grainCanvas = null;
  let grainPattern = null;
  let grainPatternCtx = null;
  let grainOffsetX = 0;
  let grainOffsetY = 0;
  let lastGrainStep = 0;

  // Particle pools
  let bokehPool = [];
  let motePool = [];
  let petalPool = [];
  let fireflyPool = [];
  let rainPool = [];
  let splashPool = [];
  let streakPool = [];
  let trailPool = [];
  let burstPool = [];

  // Active transition handle
  let activeTransition = null;
  let shutterFlashAlpha = 0;

  // Bound event listeners for clean detach
  const boundHandlers = {
    resize: null,
    pointerMove: null,
    pointerLeave: null,
    touchMove: null,
    visibility: null,
    reducedMotion: null
  };

  // ==========================================================================
  // Persistence Bridge
  // ==========================================================================
  function loadPersistedConfig() {
    try {
      if (settingsBridge && typeof settingsBridge.get === 'function') {
        const bridged = settingsBridge.get();
        if (bridged && typeof bridged === 'object') {
          applyLoadedConfig(bridged);
          return;
        }
      }
    } catch (_) {}
    try {
      const raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          applyLoadedConfig(parsed);
        }
      }
    } catch (_) {}
  }

  function applyLoadedConfig(obj) {
    if (typeof obj.quality === 'string' && VALID_QUALITIES.has(obj.quality)) {
      config.quality = obj.quality;
    }
    if (typeof obj.parallaxEnabled === 'boolean') {
      config.parallaxEnabled = obj.parallaxEnabled;
    }
    if (typeof obj.particlesEnabled === 'boolean') {
      config.particlesEnabled = obj.particlesEnabled;
    }
    if (typeof obj.letterbox === 'boolean') {
      config.letterbox = obj.letterbox;
      state.letterbox = obj.letterbox;
    }
  }

  function savePersistedConfig() {
    const payload = {
      quality: config.quality,
      parallaxEnabled: config.parallaxEnabled,
      particlesEnabled: config.particlesEnabled,
      letterbox: state.letterbox
    };
    try {
      if (settingsBridge && typeof settingsBridge.set === 'function') {
        settingsBridge.set(payload);
      }
    } catch (_) {}
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      }
    } catch (_) {}
  }

  // ==========================================================================
  // Pre-rendered Sprite & Clay Film Grain Cache
  // ==========================================================================
  function makeRadialSprite(size, stops) {
    const c = createOffscreenCanvas(size, size);
    const ctx = c.getContext('2d');
    if (!ctx) return c;
    const half = size * 0.5;
    const g = ctx.createRadialGradient(half, half, 0, half, half, half);
    for (let i = 0; i < stops.length; i++) {
      g.addColorStop(stops[i][0], stops[i][1]);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return c;
  }

  function buildSpriteCache() {
    if (sprites) return;
    sprites = {
      // Soft bokeh disc with subtle cinema optical rim
      bokehWarm: makeRadialSprite(96, [
        [0.0, 'rgba(255, 246, 214, 0.34)'],
        [0.52, 'rgba(255, 222, 148, 0.24)'],
        [0.78, 'rgba(255, 218, 138, 0.30)'],
        [0.88, 'rgba(255, 206, 118, 0.12)'],
        [1.0, 'rgba(255, 200, 110, 0.0)']
      ]),
      bokehCool: makeRadialSprite(96, [
        [0.0, 'rgba(234, 244, 255, 0.30)'],
        [0.54, 'rgba(186, 214, 252, 0.20)'],
        [0.78, 'rgba(202, 224, 255, 0.28)'],
        [0.88, 'rgba(170, 204, 248, 0.10)'],
        [1.0, 'rgba(160, 196, 244, 0.0)']
      ]),
      bokehRose: makeRadialSprite(96, [
        [0.0, 'rgba(255, 236, 240, 0.32)'],
        [0.55, 'rgba(252, 194, 208, 0.22)'],
        [0.78, 'rgba(250, 186, 202, 0.28)'],
        [0.90, 'rgba(244, 174, 194, 0.08)'],
        [1.0, 'rgba(244, 174, 194, 0.0)']
      ]),
      moteWarm: makeRadialSprite(32, [
        [0.0, 'rgba(255, 252, 234, 0.96)'],
        [0.35, 'rgba(255, 232, 172, 0.62)'],
        [0.72, 'rgba(255, 214, 132, 0.16)'],
        [1.0, 'rgba(255, 208, 120, 0.0)']
      ]),
      moteCool: makeRadialSprite(32, [
        [0.0, 'rgba(246, 250, 255, 0.92)'],
        [0.36, 'rgba(198, 220, 255, 0.56)'],
        [0.72, 'rgba(170, 202, 250, 0.14)'],
        [1.0, 'rgba(160, 194, 246, 0.0)']
      ]),
      firefly: makeRadialSprite(48, [
        [0.0, 'rgba(255, 254, 226, 1.0)'],
        [0.24, 'rgba(255, 230, 128, 0.84)'],
        [0.55, 'rgba(255, 196, 86, 0.28)'],
        [1.0, 'rgba(255, 182, 64, 0.0)']
      ]),
      lanternGlow: makeRadialSprite(160, [
        [0.0, 'rgba(255, 248, 214, 0.72)'],
        [0.22, 'rgba(255, 218, 126, 0.44)'],
        [0.52, 'rgba(255, 182, 82, 0.16)'],
        [0.80, 'rgba(255, 158, 62, 0.04)'],
        [1.0, 'rgba(255, 148, 52, 0.0)']
      ]),
      sparkle: makeRadialSprite(24, [
        [0.0, 'rgba(255, 255, 240, 1.0)'],
        [0.32, 'rgba(255, 232, 162, 0.72)'],
        [1.0, 'rgba(255, 210, 118, 0.0)']
      ])
    };

    // Lightweight tiled stop-motion clay texture grain (144x144 generated once)
    grainCanvas = createOffscreenCanvas(144, 144);
    const gctx = grainCanvas.getContext('2d');
    if (gctx) {
      try {
        const img = gctx.createImageData(144, 144);
        const data = img.data;
        let seed = 133791;
        for (let i = 0; i < data.length; i += 4) {
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const n = (seed >>> 24) & 255;
          // Subtle warm-tinted monochrome clay paper speck
          const bright = n > 128;
          data[i] = bright ? 255 : 42;
          data[i + 1] = bright ? 246 : 30;
          data[i + 2] = bright ? 228 : 20;
          data[i + 3] = Math.abs(n - 128) * 1.35;
        }
        gctx.putImageData(img, 0, 0);
      } catch (_) {}
    }
  }

  // ==========================================================================
  // Canvas Binding & Resize
  // ==========================================================================
  function ensureCanvases() {
    const parent = document.getElementById('app') || document.body;
    if (!parent) return;

    fxCanvas = document.getElementById('aaa-fx-canvas');
    if (!fxCanvas) {
      fxCanvas = document.createElement('canvas');
      fxCanvas.id = 'aaa-fx-canvas';
      fxCanvas.setAttribute('aria-hidden', 'true');
      parent.appendChild(fxCanvas);
    }
    fxCanvas.style.position = 'fixed';
    fxCanvas.style.inset = '0';
    fxCanvas.style.width = '100%';
    fxCanvas.style.height = '100%';
    fxCanvas.style.pointerEvents = 'none';
    fxCanvas.style.display = 'block';
    syncFxCanvasZIndex();

    try {
      fxCtx = fxCanvas.getContext('2d', { alpha: true });
    } catch (_) {
      fxCtx = fxCanvas.getContext('2d');
    }

    transCanvas = document.getElementById('aaa-transition-canvas');
    if (!transCanvas) {
      transCanvas = document.createElement('canvas');
      transCanvas.id = 'aaa-transition-canvas';
      transCanvas.setAttribute('aria-hidden', 'true');
      parent.appendChild(transCanvas);
    }
    transCanvas.style.position = 'fixed';
    transCanvas.style.inset = '0';
    transCanvas.style.width = '100%';
    transCanvas.style.height = '100%';
    transCanvas.style.pointerEvents = 'none';
    transCanvas.style.zIndex = String(config.transitionZIndex);
    if (!activeTransition) {
      transCanvas.style.display = 'none';
    }
    try {
      transCtx = transCanvas.getContext('2d', { alpha: true });
    } catch (_) {
      transCtx = transCanvas.getContext('2d');
    }
  }

  function syncFxCanvasZIndex() {
    if (!fxCanvas) return;
    // In theater mode float gently over theater backdrop; otherwise sit above live scenes & title screen, below modals
    const z = state.scene === 'theater' ? 1201 : config.fxZIndex;
    fxCanvas.style.zIndex = String(z);
  }

  function resizeCanvases() {
    const w = Math.max(320, global.innerWidth || document.documentElement.clientWidth || 1280);
    const h = Math.max(320, global.innerHeight || document.documentElement.clientHeight || 800);
    const isMob = w <= 860 || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 && w <= 920);
    const preset = QUALITY_PRESETS[config.quality] || QUALITY_PRESETS.ultra;
    const rawDpr = global.devicePixelRatio || 1;
    const dpr = clamp(rawDpr, 1, isMob ? preset.dprMobile : preset.dprDesktop);

    state.width = w;
    state.height = h;
    state.isMobile = isMob;
    state.dpr = dpr;

    if (fxCanvas) {
      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      if (fxCanvas.width !== pw || fxCanvas.height !== ph) {
        fxCanvas.width = pw;
        fxCanvas.height = ph;
      }
      if (fxCtx) {
        fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    if (transCanvas) {
      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      if (transCanvas.width !== pw || transCanvas.height !== ph) {
        transCanvas.width = pw;
        transCanvas.height = ph;
      }
      if (transCtx) {
        transCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
  }

  // ==========================================================================
  // Particle Pool Creation & Quality Scaling
  // ==========================================================================
  function getActiveProfileKey() {
    if (state.lightingOverride !== 'auto') {
      return state.lightingOverride;
    }
    if (state.scene === 'studio') {
      if (state.weather === 'rain' && state.studioMood === 'morning') return 'rain';
      return state.studioMood || 'morning';
    }
    if (state.scene === 'plaza' && state.weather === 'sunny') {
      return 'dusk';
    }
    return state.weather || 'sunny';
  }

  function getActiveProfile() {
    const key = getActiveProfileKey();
    return ATMOSPHERE_PROFILES[key] || ATMOSPHERE_PROFILES.sunny;
  }

  function spawnBokeh(randomizeY) {
    const w = state.width;
    const h = state.height;
    const depth = rand(0.75, 2.15);
    return {
      x: rand(-0.08 * w, 1.08 * w),
      y: randomizeY ? rand(-0.05 * h, 1.05 * h) : h + rand(20, 90),
      r: rand(22, 66) * (0.65 + depth * 0.35),
      depth: depth,
      vx: rand(-6, 10),
      vy: rand(-11, -3.5) * (0.6 + depth * 0.25),
      phase: rand(0, Math.PI * 2),
      pulseSpeed: rand(0.6, 1.45),
      alpha: rand(0.14, 0.36),
      tint: Math.random() < 0.24 ? 'rose' : 'warm'
    };
  }

  function spawnMote(randomize) {
    const w = state.width;
    const h = state.height;
    const depth = rand(0.45, 1.45);
    return {
      x: rand(0, w),
      y: randomize ? rand(0, h) : h + rand(6, 36),
      r: rand(1.6, 4.4) * (0.7 + depth * 0.3),
      depth: depth,
      vx: rand(3, 14),
      vy: rand(-16, -5),
      swayAmp: rand(8, 26),
      swayFreq: rand(0.5, 1.4),
      phase: rand(0, Math.PI * 2),
      alpha: rand(0.32, 0.88),
      life: rand(0, 1)
    };
  }

  function spawnPetal(randomize) {
    const w = state.width;
    const h = state.height;
    const prof = getActiveProfile();
    const pal = prof.petalPalette || BURST_PALETTES.sakura;
    const depth = rand(0.65, 1.5);
    return {
      x: randomize ? rand(-40, w + 40) : rand(-60, w * 0.85),
      y: randomize ? rand(-40, h + 40) : rand(-50, -12),
      vx: rand(14, 34),
      vy: rand(18, 38),
      size: rand(5.2, 10.4) * (0.75 + depth * 0.25),
      depth: depth,
      rot: rand(0, Math.PI * 2),
      rotSpeed: rand(-1.4, 1.4),
      tumble: rand(0, Math.PI * 2),
      tumbleSpeed: rand(1.2, 2.8),
      swayPhase: rand(0, Math.PI * 2),
      color: pal[Math.floor(Math.random() * pal.length)],
      alpha: rand(0.55, 0.88)
    };
  }

  function spawnFirefly(randomize) {
    const w = state.width;
    const h = state.height;
    return {
      x: rand(w * 0.06, w * 0.94),
      y: randomize ? rand(h * 0.16, h * 0.78) : rand(h * 0.22, h * 0.74),
      vx: rand(-12, 12),
      vy: rand(-9, 9),
      r: rand(2.6, 5.4),
      phase: rand(0, Math.PI * 2),
      pulseFreq: rand(1.1, 2.4),
      wanderAngle: rand(0, Math.PI * 2),
      alpha: rand(0.55, 1.0)
    };
  }

  function spawnRaindrop(randomize) {
    const w = state.width;
    const h = state.height;
    const depth = rand(0.45, 1.35);
    return {
      x: rand(-w * 0.15, w * 1.15),
      y: randomize ? rand(-h * 0.1, h) : rand(-120, -10),
      depth: depth,
      len: rand(14, 34) * depth,
      speed: rand(440, 740) * (0.65 + depth * 0.45),
      windX: rand(-95, -62) * (0.7 + depth * 0.35),
      alpha: rand(0.14, 0.36) * depth
    };
  }

  function spawnCondensationStreak(randomize) {
    const w = state.width;
    const h = state.height;
    // Concentrate subtly near window edges & upper corners so dialogue/center stays clear
    const edgeRoll = Math.random();
    let x;
    if (edgeRoll < 0.38) x = rand(w * 0.03, w * 0.26);
    else if (edgeRoll < 0.76) x = rand(w * 0.74, w * 0.97);
    else x = rand(w * 0.36, w * 0.64);
    const startY = randomize ? rand(h * 0.06, h * 0.72) : rand(h * 0.04, h * 0.26);
    return {
      x: x,
      y: startY,
      tailY: startY,
      r: rand(2.2, 4.4),
      vy: rand(18, 46),
      stallTimer: rand(0.3, 1.8),
      moving: Math.random() < 0.6,
      wobblePhase: rand(0, Math.PI * 2),
      maxY: rand(h * 0.52, h * 0.92),
      alpha: rand(0.24, 0.48),
      trail: [{ x: x, y: startY }]
    };
  }

  function rebuildParticlePools() {
    const preset = QUALITY_PRESETS[config.quality] || QUALITY_PRESETS.ultra;
    const mobFactor = state.isMobile ? 0.68 : 1.0;

    const targetBokeh = Math.max(2, Math.round(preset.bokehCount * mobFactor));
    const targetMote = Math.max(8, Math.round(preset.moteCount * mobFactor));
    const targetPetal = Math.max(3, Math.round(preset.petalCount * mobFactor));
    const targetFirefly = Math.max(4, Math.round(preset.fireflyCount * mobFactor));
    const targetRain = Math.max(18, Math.round(preset.rainCount * mobFactor));
    const targetStreak = Math.round(preset.streakCount * mobFactor);

    resizePool(bokehPool, targetBokeh, function () { return spawnBokeh(true); });
    resizePool(motePool, targetMote, function () { return spawnMote(true); });
    resizePool(petalPool, targetPetal, function () { return spawnPetal(true); });
    resizePool(fireflyPool, targetFirefly, function () { return spawnFirefly(true); });
    resizePool(rainPool, targetRain, function () { return spawnRaindrop(true); });
    resizePool(streakPool, targetStreak, function () { return spawnCondensationStreak(true); });
  }

  function resizePool(arr, target, factory) {
    while (arr.length < target) arr.push(factory());
    if (arr.length > target) arr.length = target;
  }

  // ==========================================================================
  // Multi-Plane 2.5D Camera Parallax Controller
  // ==========================================================================
  function clearDirectParallaxStyles() {
    const farIds = ['lobby-far-layer', 'lobby-counter-layer'];
    for (let i = 0; i < farIds.length; i++) {
      const el = document.getElementById(farIds[i]);
      if (el) el.style.transform = '';
    }
    const bgWraps = document.querySelectorAll('.plaza-bg-wrap, .town-scene-bg-wrap');
    for (let i = 0; i < bgWraps.length; i++) {
      bgWraps[i].style.transform = '';
    }
    const midIds = ['npc-stage', 'plaza-npc-stage'];
    for (let i = 0; i < midIds.length; i++) {
      const el = document.getElementById(midIds[i]);
      if (el && state.supportsCssTranslate) {
        el.style.translate = '';
      }
    }
  }

  function updateParallax(dt) {
    const root = document.documentElement;
    if (!root) return;

    const motionAllowed = config.parallaxEnabled && !state.reducedMotion;
    const now = performance.now ? performance.now() : Date.now();
    const idleSec = (now - pointer.lastMoveAt) * 0.001;

    // Gentle autonomous breathing drift (always active on Title & Mobile or when pointer idle)
    const t = state.time;
    const driftX = motionAllowed ? Math.sin(t * 0.42) * 0.62 + Math.sin(t * 0.19 + 1.2) * 0.28 : 0;
    const driftY = motionAllowed ? Math.cos(t * 0.31) * 0.50 + Math.sin(t * 0.23 + 0.4) * 0.22 : 0;

    // Blend pointer target smoothly toward autonomous drift when idle or on mobile/title
    const autoBlend = !motionAllowed
      ? 0
      : (state.isMobile || !pointer.active
        ? 1.0
        : (idleSec > 2.4 ? clamp((idleSec - 2.4) / 2.6, 0, 0.82) : (state.scene === 'title' ? 0.28 : 0.10)));

    const tx = motionAllowed ? lerp(pointer.targetX, driftX * 0.72, autoBlend) : 0;
    const ty = motionAllowed ? lerp(pointer.targetY, driftY * 0.62, autoBlend) : 0;

    // Critically-damped spring integration
    const stiffness = 26;
    const damping = 10.2;
    const ax = (tx - pointer.px) * stiffness - pointer.vx * damping;
    const ay = (ty - pointer.py) * stiffness - pointer.vy * damping;
    pointer.vx += ax * dt;
    pointer.vy += ay * dt;
    pointer.px = clamp(pointer.px + pointer.vx * dt, -1.25, 1.25);
    pointer.py = clamp(pointer.py + pointer.vy * dt, -1.25, 1.25);

    // Decay instantaneous cursor velocity
    pointer.velX *= Math.pow(0.08, dt);
    pointer.velY *= Math.pow(0.08, dt);

    // Compute safe, bounded per-plane pixel offsets (always well inside container bleed)
    const mobAmp = state.isMobile ? 0.42 : 1.0;
    const sceneAmp = (state.scene === 'studio' || state.scene === 'theater') ? 0.35 : (state.scene === 'title' ? 1.12 : 1.0);
    const amp = motionAllowed ? mobAmp * sceneAmp : 0;

    const bgX = clamp(-pointer.px * 9.5 * amp, -12, 12);
    const bgY = clamp(-pointer.py * 5.2 * amp, -7, 7);
    const midX = clamp(pointer.px * 4.2 * amp, -6, 6);
    const midY = clamp(pointer.py * 2.2 * amp, -3.5, 3.5);
    const fgX = clamp(pointer.px * 8.4 * amp, -11, 11);
    const fgY = clamp(pointer.py * 3.6 * amp, -5, 5);
    const kbScale = motionAllowed
      ? 1 + (0.008 + 0.008 * Math.sin(t * 0.26)) * (state.scene === 'title' ? 1.25 : 0.75) * mobAmp
      : 1;

    // Always drive clean CSS custom properties on documentElement
    root.style.setProperty('--aaa-px', pointer.px.toFixed(4));
    root.style.setProperty('--aaa-py', pointer.py.toFixed(4));
    root.style.setProperty('--aaa-drift-x', driftX.toFixed(4));
    root.style.setProperty('--aaa-drift-y', driftY.toFixed(4));
    root.style.setProperty('--aaa-bg-x', bgX.toFixed(2) + 'px');
    root.style.setProperty('--aaa-bg-y', bgY.toFixed(2) + 'px');
    root.style.setProperty('--aaa-mid-x', midX.toFixed(2) + 'px');
    root.style.setProperty('--aaa-mid-y', midY.toFixed(2) + 'px');
    root.style.setProperty('--aaa-fg-x', fgX.toFixed(2) + 'px');
    root.style.setProperty('--aaa-fg-y', fgY.toFixed(2) + 'px');
    root.style.setProperty('--aaa-kb-scale', kbScale.toFixed(5));

    if (config.cssVarOnly) return;

    if (!motionAllowed) {
      clearDirectParallaxStyles();
      return;
    }

    // Apply bounded GPU transforms ONLY to active scene's bleed-safe layers
    if (state.scene === 'title' || state.scene === 'lobby') {
      const farEl = document.getElementById('lobby-far-layer');
      if (farEl) {
        // .lobby-bg-wrap has inset: -2.6%; scale(1.015+) guarantees zero white border gaps
        const s = Math.max(1.015, kbScale);
        farEl.style.transform = 'translate3d(' + bgX.toFixed(2) + 'px,' + bgY.toFixed(2) + 'px,0) scale(' + s.toFixed(4) + ')';
      }
      const counterEl = document.getElementById('lobby-counter-layer');
      if (counterEl) {
        // .lobby-counter-layer has left:-3%; right:-3%; bottom:-2%
        counterEl.style.transform = 'translate3d(' + fgX.toFixed(2) + 'px,' + fgY.toFixed(2) + 'px,0)';
      }
      const npcStage = document.getElementById('npc-stage');
      if (npcStage && state.supportsCssTranslate) {
        const busy = state.isMobile ||
          npcStage.classList.contains('hidden') ||
          npcStage.classList.contains('pre-enter') ||
          npcStage.classList.contains('walk-in') ||
          npcStage.classList.contains('walk-out');
        npcStage.style.translate = busy ? '' : (midX.toFixed(2) + 'px ' + midY.toFixed(2) + 'px');
      }
    } else if (state.scene === 'plaza') {
      const plazaBg = document.querySelector('#plaza-view .plaza-bg-wrap');
      if (plazaBg) {
        const s = Math.max(1.028, kbScale + 0.015);
        plazaBg.style.transform = 'translate3d(' + (bgX * 0.85).toFixed(2) + 'px,' + (bgY * 0.85).toFixed(2) + 'px,0) scale(' + s.toFixed(4) + ')';
      }
      const plazaNpc = document.getElementById('plaza-npc-stage');
      if (plazaNpc && state.supportsCssTranslate) {
        // Use CSS individual translate so mobile translateX(-50%) & desktop :hover transform never break
        plazaNpc.style.translate = state.isMobile ? '' : (midX.toFixed(2) + 'px ' + midY.toFixed(2) + 'px');
      }
    } else if (state.scene === 'beach' || state.scene === 'market') {
      const viewId = state.scene === 'beach' ? 'beach-view' : 'market-view';
      const bgWrap = document.querySelector('#' + viewId + ' .town-scene-bg-wrap');
      if (bgWrap) {
        const s = Math.max(1.026, kbScale + 0.014);
        bgWrap.style.transform = 'translate3d(' + (bgX * 0.8).toFixed(2) + 'px,' + (bgY * 0.8).toFixed(2) + 'px,0) scale(' + s.toFixed(4) + ')';
      }
    }
  }

  // ==========================================================================
  // Smooth Atmosphere Interpolation
  // ==========================================================================
  function stepAtmosphere(dt) {
    const target = getActiveProfile();
    const rig = SCENE_RIGS[state.scene] || SCENE_RIGS.lobby;
    const rate = clamp(dt * 3.2, 0.02, 1);

    for (let i = 0; i < 3; i++) {
      curAtmo.rayRGB[i] = lerp(curAtmo.rayRGB[i], target.rayRGB[i], rate);
      curAtmo.bokehRGB[i] = lerp(curAtmo.bokehRGB[i], target.bokehRGB[i], rate);
      curAtmo.moteRGB[i] = lerp(curAtmo.moteRGB[i], target.moteRGB[i], rate);
      curAtmo.vignetteRGB[i] = lerp(curAtmo.vignetteRGB[i], target.vignetteRGB[i], rate);
      curAtmo.bloomRGB[i] = lerp(curAtmo.bloomRGB[i], target.bloomRGB[i], rate);
    }

    curAtmo.rayAlpha = lerp(curAtmo.rayAlpha, target.rayAlpha * rig.rayScale, rate);
    curAtmo.vignetteAlpha = lerp(curAtmo.vignetteAlpha, target.vignetteAlpha, rate);
    curAtmo.bloomAlpha = lerp(curAtmo.bloomAlpha, target.bloomAlpha, rate);
    curAtmo.lanternAlpha = lerp(curAtmo.lanternAlpha, target.lanternAlpha, rate);
    curAtmo.petalWeight = lerp(curAtmo.petalWeight, target.petalWeight * rig.petalScale, rate);
    const targetFirefly = clamp(Math.max(target.fireflyWeight, rig.fireflyBoost), 0, 1);
    curAtmo.fireflyWeight = lerp(curAtmo.fireflyWeight, targetFirefly, rate);
    curAtmo.rainWeight = lerp(curAtmo.rainWeight, target.rainWeight, rate);
  }

  // ==========================================================================
  // Atmospheric Compositor Render Passes
  // ==========================================================================
  function drawVolumetricSunbeams(ctx, w, h, preset, rig) {
    const rayAlphaBase = curAtmo.rayAlpha * (state.photoMode ? 1.18 : 1.0);
    if (rayAlphaBase < 0.008) return;

    const rays = rig.rays || [];
    const count = Math.min(rays.length, preset.godRayCount);
    const diag = Math.hypot(w, h);
    const t = state.time;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    for (let i = 0; i < count; i++) {
      const r = rays[i];
      const pulse = 0.78 + 0.22 * Math.sin(t * (0.48 + i * 0.11) + r.phase);
      const sway = Math.sin(t * 0.27 + r.phase * 1.4) * 0.025 + pointer.px * 0.018;
      const ox = r.ox * w + pointer.px * 16;
      const oy = r.oy * h + pointer.py * 9;
      const angle = r.angle + sway;
      const length = r.len * diag * 0.82;
      const halfStart = r.w0 * w * 0.5;
      const halfEnd = r.w1 * w * (0.94 + 0.08 * Math.sin(t * 0.35 + r.phase)) * 0.5;
      const alpha = rayAlphaBase * r.alpha * pulse;

      if (alpha <= 0.004) continue;

      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(angle);

      const grad = ctx.createLinearGradient(0, 0, 0, length);
      grad.addColorStop(0.0, rgbStr(curAtmo.rayRGB, 0.0));
      grad.addColorStop(0.14, rgbStr(curAtmo.rayRGB, alpha * 0.85));
      grad.addColorStop(0.45, rgbStr(curAtmo.rayRGB, alpha * 0.52));
      grad.addColorStop(0.82, rgbStr(curAtmo.rayRGB, alpha * 0.14));
      grad.addColorStop(1.0, rgbStr(curAtmo.rayRGB, 0.0));

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-halfStart, 0);
      ctx.lineTo(halfStart, 0);
      ctx.lineTo(halfEnd, length);
      ctx.lineTo(-halfEnd, length);
      ctx.closePath();
      ctx.fill();

      // Inner bright core filament for filmic Tyndall scatter
      const coreGrad = ctx.createLinearGradient(0, 0, 0, length * 0.78);
      coreGrad.addColorStop(0.0, rgbStr(curAtmo.rayRGB, 0.0));
      coreGrad.addColorStop(0.18, rgbStr(curAtmo.rayRGB, alpha * 0.44));
      coreGrad.addColorStop(0.68, rgbStr(curAtmo.rayRGB, alpha * 0.12));
      coreGrad.addColorStop(1.0, rgbStr(curAtmo.rayRGB, 0.0));

      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.moveTo(-halfStart * 0.36, 0);
      ctx.lineTo(halfStart * 0.36, 0);
      ctx.lineTo(halfEnd * 0.38, length * 0.78);
      ctx.lineTo(-halfEnd * 0.38, length * 0.78);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    ctx.restore();
  }

  function drawLanternAura(ctx, w, h, preset, rig) {
    if (!preset.lanternFlicker || !sprites || !rig.lanterns || !rig.lanterns.length) return;
    if (curAtmo.lanternAlpha < 0.02) return;

    const t = state.time;
    const minDim = Math.min(w, h);
    const maxDim = Math.max(w, h);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    for (let i = 0; i < rig.lanterns.length; i++) {
      const L = rig.lanterns[i];
      // Multi-harmonic warm tungsten / oil flame organic flicker
      const flicker = 1.0 +
        0.055 * Math.sin(t * 2.8 + i * 1.9) +
        0.032 * Math.sin(t * 7.1 + i * 3.1) +
        0.018 * Math.sin(t * 13.7 + i * 0.7);
      const scaleBreath = 0.96 + 0.05 * Math.sin(t * 1.65 + i * 2.2);

      // Sync with background parallax plane so lantern aura stays glued to the hanging brass lantern
      const bgShiftX = config.parallaxEnabled && !state.reducedMotion ? -pointer.px * 8.5 * (state.isMobile ? 0.42 : 1) : 0;
      const bgShiftY = config.parallaxEnabled && !state.reducedMotion ? -pointer.py * 4.8 * (state.isMobile ? 0.42 : 1) : 0;
      const lx = L.x * w + bgShiftX;
      const ly = L.y * h + bgShiftY;
      const radius = L.r * maxDim * scaleBreath;
      const alpha = clamp(curAtmo.lanternAlpha * L.weight * flicker * (state.photoMode ? 1.12 : 1.0), 0, 0.82);

      // Primary warm lantern halo
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprites.lanternGlow, lx - radius, ly - radius, radius * 2, radius * 2);

      // Tight incandescent flame heart
      const coreR = Math.max(26, minDim * 0.065) * flicker;
      ctx.globalAlpha = clamp(alpha * 0.75, 0, 0.65);
      ctx.drawImage(sprites.moteWarm, lx - coreR, ly - coreR, coreR * 2, coreR * 2);

      // Wide ambient tungsten bounce across nearby wooden wall in title/lobby
      if (i === 0 && (state.scene === 'title' || state.scene === 'lobby')) {
        const bounceR = maxDim * 0.38;
        ctx.globalAlpha = clamp(alpha * 0.24, 0, 0.22);
        ctx.drawImage(sprites.lanternGlow, lx - bounceR * 0.85, ly - bounceR * 0.85, bounceR * 1.85, bounceR * 1.85);
      }
    }

    ctx.restore();
  }

  function applyWindSwirl(p, dt, strength) {
    if (!pointer.active || state.reducedMotion) return;
    const speed = Math.hypot(pointer.velX, pointer.velY);
    if (speed < 18) return;
    const dx = p.x - pointer.screenX;
    const dy = p.y - pointer.screenY;
    const distSq = dx * dx + dy * dy;
    const rad = 140;
    if (distSq > 4 && distSq < rad * rad) {
      const dist = Math.sqrt(distSq);
      const falloff = (1 - dist / rad);
      const f = falloff * falloff * strength;
      // Gentle tangential swirl + directional slipstream
      const nx = dx / dist;
      const ny = dy / dist;
      const tx = -ny;
      const ty = nx;
      const push = clamp(speed * 0.0045, 0.1, 1.8);
      p.x += (nx * 46 * push + tx * 34 * push + pointer.velX * 0.16) * f * dt;
      p.y += (ny * 46 * push + ty * 34 * push + pointer.velY * 0.16) * f * dt;
    }
  }

  function centerClearFactor(x, y, w, h, clearStrength) {
    if (clearStrength <= 0.01) return 1.0;
    const nx = (x - w * 0.5) / (w * 0.36);
    const ny = (y - h * 0.5) / (h * 0.38);
    const d = Math.hypot(nx, ny);
    return clamp(1 - clearStrength * Math.max(0, 1 - d), 0.22, 1.0);
  }

  function stepAndDrawMotes(ctx, dt, w, h, rig) {
    if (!sprites) return;
    const motionMult = state.reducedMotion ? 0.15 : 1.0;
    const coolBlend = (getActiveProfileKey() === 'rain' || getActiveProfileKey() === 'night' || getActiveProfileKey() === 'starlight');
    const spr = coolBlend ? sprites.moteCool : sprites.moteWarm;
    const photoBoost = state.photoMode ? 1.25 : 1.0;
    const activeCount = Math.min(motePool.length, Math.round(motePool.length * rig.moteScale));

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    for (let i = 0; i < activeCount; i++) {
      const p = motePool[i];
      p.phase += p.swayFreq * dt * motionMult;
      p.x += (p.vx + Math.sin(p.phase) * p.swayAmp) * dt * motionMult;
      p.y += p.vy * dt * motionMult;
      applyWindSwirl(p, dt, 0.85);

      if (p.y < -24) {
        p.y = h + rand(8, 28);
        p.x = rand(0, w);
      }
      if (p.x > w + 24) p.x = -20;
      else if (p.x < -24) p.x = w + 20;

      const pxShift = config.parallaxEnabled && !state.reducedMotion ? pointer.px * 12 * p.depth : 0;
      const pyShift = config.parallaxEnabled && !state.reducedMotion ? pointer.py * 7 * p.depth : 0;
      const dx = p.x + pxShift;
      const dy = p.y + pyShift;
      const twinkle = 0.58 + 0.42 * Math.sin(state.time * 2.1 + p.phase * 2.3);
      const cf = centerClearFactor(dx, dy, w, h, rig.centerClear);
      const alpha = clamp(p.alpha * twinkle * photoBoost * cf * (1 - curAtmo.rainWeight * 0.45), 0, 0.92);
      if (alpha < 0.03) continue;

      const size = p.r * 3.4;
      ctx.globalAlpha = alpha;
      ctx.drawImage(spr, dx - size * 0.5, dy - size * 0.5, size, size);
    }

    ctx.restore();
  }

  function drawSculptedPetal(ctx, x, y, size, rot, tumble, color, alpha) {
    const scaleY = 0.38 + 0.62 * Math.abs(Math.cos(tumble));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(1, scaleY);
    ctx.globalAlpha = alpha;

    // Soft clay matte petal body
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.82);
    ctx.bezierCurveTo(size * 0.72, -size * 0.55, size * 0.82, size * 0.35, 0, size * 0.85);
    ctx.bezierCurveTo(-size * 0.82, size * 0.35, -size * 0.72, -size * 0.55, 0, -size * 0.82);
    ctx.closePath();
    ctx.fill();

    // Subtle sunlit clay rim highlight
    ctx.fillStyle = 'rgba(255, 250, 238, 0.32)';
    ctx.beginPath();
    ctx.ellipse(-size * 0.16, -size * 0.14, size * 0.26, size * 0.40, -0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function stepAndDrawPetals(ctx, dt, w, h, rig) {
    if (curAtmo.petalWeight < 0.04) return;
    const motionMult = state.reducedMotion ? 0.14 : 1.0;
    const count = Math.min(petalPool.length, Math.max(0, Math.round(petalPool.length * clamp(curAtmo.petalWeight, 0, 1.35))));
    const windBoost = getActiveProfileKey() === 'breeze' ? 1.55 : 1.0;

    for (let i = 0; i < count; i++) {
      const p = petalPool[i];
      p.swayPhase += 1.45 * dt * motionMult;
      p.rot += p.rotSpeed * dt * motionMult;
      p.tumble += p.tumbleSpeed * dt * motionMult;
      p.x += (p.vx * windBoost + Math.sin(p.swayPhase) * 18) * dt * motionMult;
      p.y += (p.vy + Math.cos(p.swayPhase * 0.7) * 8) * dt * motionMult;
      applyWindSwirl(p, dt, 1.2);

      if (p.y > h + 36 || p.x > w + 50 || p.x < -80) {
        const fresh = spawnPetal(false);
        p.x = fresh.x;
        p.y = fresh.y;
        p.color = fresh.color;
        p.size = fresh.size;
      }

      const pxShift = config.parallaxEnabled && !state.reducedMotion ? pointer.px * 16 * p.depth : 0;
      const pyShift = config.parallaxEnabled && !state.reducedMotion ? pointer.py * 9 * p.depth : 0;
      const dx = p.x + pxShift;
      const dy = p.y + pyShift;
      const cf = centerClearFactor(dx, dy, w, h, rig.centerClear);
      const alpha = clamp(p.alpha * clamp(curAtmo.petalWeight, 0.25, 1) * cf, 0, 0.88);
      if (alpha < 0.04) continue;

      drawSculptedPetal(ctx, dx, dy, p.size, p.rot, p.tumble, p.color, alpha);
    }
  }

  function stepAndDrawFireflies(ctx, dt, w, h) {
    if (curAtmo.fireflyWeight < 0.04 || !sprites) return;
    const motionMult = state.reducedMotion ? 0.16 : 1.0;
    const count = Math.min(fireflyPool.length, Math.round(fireflyPool.length * curAtmo.fireflyWeight));

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    for (let i = 0; i < count; i++) {
      const f = fireflyPool[i];
      f.phase += f.pulseFreq * dt;
      f.wanderAngle += (Math.sin(state.time * 0.9 + i * 2.1) * 1.4) * dt * motionMult;
      f.vx = lerp(f.vx, Math.cos(f.wanderAngle) * 18, dt * 1.8);
      f.vy = lerp(f.vy, Math.sin(f.wanderAngle) * 12 - 1.5, dt * 1.8);
      f.x += f.vx * dt * motionMult;
      f.y += f.vy * dt * motionMult;
      applyWindSwirl(f, dt, 0.65);

      if (f.x < w * 0.02) { f.x = w * 0.02; f.vx = Math.abs(f.vx); }
      if (f.x > w * 0.98) { f.x = w * 0.98; f.vx = -Math.abs(f.vx); }
      if (f.y < h * 0.12) { f.y = h * 0.12; f.vy = Math.abs(f.vy); }
      if (f.y > h * 0.84) { f.y = h * 0.84; f.vy = -Math.abs(f.vy); }

      const glow = Math.pow(0.5 + 0.5 * Math.sin(f.phase), 1.6);
      const alpha = clamp(f.alpha * curAtmo.fireflyWeight * (0.18 + 0.82 * glow), 0, 1);
      if (alpha < 0.04) continue;

      const rad = f.r * (4.2 + 2.2 * glow);
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprites.firefly, f.x - rad, f.y - rad, rad * 2, rad * 2);
    }

    ctx.restore();
  }

  function stepAndDrawRain(ctx, dt, w, h, preset) {
    if (curAtmo.rainWeight < 0.03) return;
    const rw = curAtmo.rainWeight;
    const motionMult = state.reducedMotion ? 0.25 : 1.0;

    // 1. Multi-depth slanted atmospheric raindrops
    ctx.save();
    ctx.lineCap = 'round';
    const allowSplashes = preset.streakCount > 0 && !state.reducedMotion;
    for (let i = 0; i < rainPool.length; i++) {
      const r = rainPool[i];
      r.x += r.windX * dt * motionMult;
      r.y += r.speed * dt * motionMult;

      if (r.y > h + 30 || r.x < -w * 0.2) {
        if (allowSplashes && r.depth > 0.85 && splashPool.length < 18 && Math.random() < 0.35) {
          splashPool.push({
            x: clamp(r.x, w * 0.04, w * 0.96),
            y: rand(h * 0.86, h * 0.97),
            r: rand(2.5, 4.5),
            maxR: rand(12, 22),
            age: 0,
            life: rand(0.28, 0.48),
            alpha: rand(0.18, 0.34)
          });
        }
        r.x = rand(-w * 0.05, w * 1.18);
        r.y = rand(-110, -12);
      }

      const tx = r.x - r.windX * (r.len / r.speed);
      const ty = r.y - r.len;
      ctx.strokeStyle = 'rgba(222, 236, 250, ' + (r.alpha * rw).toFixed(3) + ')';
      ctx.lineWidth = 0.7 + r.depth * 0.72;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();
    }

    // Subtle raindrop landing ripples along lower sill / cobblestone edge
    for (let i = splashPool.length - 1; i >= 0; i--) {
      const sp = splashPool[i];
      sp.age += dt;
      if (sp.age >= sp.life) {
        splashPool.splice(i, 1);
        continue;
      }
      const k = sp.age / sp.life;
      const rad = lerp(sp.r, sp.maxR, easeOutCubic(k));
      const a = sp.alpha * (1 - k) * rw;
      ctx.strokeStyle = 'rgba(226, 238, 252, ' + a.toFixed(3) + ')';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, rad, rad * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Glass condensation beads & slow trickling window streaks (ultra / high)
    if (preset.streakCount <= 0 || streakPool.length === 0) return;

    ctx.save();
    for (let i = 0; i < streakPool.length; i++) {
      const s = streakPool[i];
      s.stallTimer -= dt * motionMult;
      if (s.stallTimer <= 0) {
        s.moving = !s.moving;
        s.stallTimer = s.moving ? rand(0.45, 1.4) : rand(0.6, 2.2);
      }
      if (s.moving) {
        s.wobblePhase += dt * 4.2 * motionMult;
        s.x += Math.sin(s.wobblePhase) * 3.8 * dt * motionMult;
        s.y += s.vy * dt * motionMult;
        const lastPt = s.trail[s.trail.length - 1];
        if (!lastPt || Math.hypot(s.x - lastPt.x, s.y - lastPt.y) > 7) {
          s.trail.push({ x: s.x, y: s.y });
          if (s.trail.length > 20) s.trail.shift();
        }
      }

      if (s.y > s.maxY) {
        const fresh = spawnCondensationStreak(false);
        streakPool[i] = fresh;
        continue;
      }

      const a = s.alpha * rw;
      // Wet condensation track
      if (s.trail.length > 1) {
        ctx.strokeStyle = 'rgba(220, 236, 252, ' + (a * 0.42).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1.1, s.r * 0.52);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.trail[0].x, s.trail[0].y);
        for (let k = 1; k < s.trail.length; k++) {
          ctx.lineTo(s.trail[k].x, s.trail[k].y);
        }
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
      }

      // Refractive bead body + warm lantern specular glint
      ctx.fillStyle = 'rgba(205, 224, 246, ' + (a * 0.52).toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, s.r * 0.85, s.r * 1.12, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 244, 214, ' + (a * 0.92).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(s.x - s.r * 0.25, s.y - s.r * 0.34, Math.max(0.8, s.r * 0.32), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function stepAndDrawBokeh(ctx, dt, w, h, rig) {
    if (!sprites) return;
    const motionMult = state.reducedMotion ? 0.14 : 1.0;
    const profKey = getActiveProfileKey();
    const isCool = profKey === 'rain' || profKey === 'night' || profKey === 'starlight';
    const photoAmp = state.photoMode ? 1.48 : 1.0;
    const activeCount = Math.min(bokehPool.length, Math.round(bokehPool.length * rig.bokehScale * (state.photoMode ? 1.15 : 1.0)));

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    for (let i = 0; i < activeCount; i++) {
      const b = bokehPool[i];
      b.phase += b.pulseSpeed * dt * motionMult;
      b.x += (b.vx + Math.sin(b.phase * 0.6) * 5) * dt * motionMult;
      b.y += b.vy * dt * motionMult;

      if (b.y < -b.r * 1.4) {
        b.y = h + b.r * 1.2;
        b.x = rand(-w * 0.05, w * 1.05);
      }
      if (b.x < -b.r * 1.6) b.x = w + b.r * 1.2;
      else if (b.x > w + b.r * 1.6) b.x = -b.r * 1.2;

      // Foreground bokeh shifts prominently with pointer parallax for rich 3D depth
      const pxShift = config.parallaxEnabled && !state.reducedMotion ? pointer.px * 26 * b.depth : 0;
      const pyShift = config.parallaxEnabled && !state.reducedMotion ? pointer.py * 15 * b.depth : 0;
      const dx = b.x + pxShift;
      const dy = b.y + pyShift;
      const pulse = 0.72 + 0.28 * Math.sin(b.phase);
      const cf = centerClearFactor(dx, dy, w, h, rig.centerClear * 1.1);
      const alpha = clamp(b.alpha * pulse * photoAmp * cf, 0, 0.56);
      if (alpha < 0.02) continue;

      const spr = isCool ? sprites.bokehCool : (b.tint === 'rose' ? sprites.bokehRose : sprites.bokehWarm);
      ctx.globalAlpha = alpha;
      ctx.drawImage(spr, dx - b.r, dy - b.r, b.r * 2, b.r * 2);

      // Subtle diamond lens sparkle on bright bokeh highlights in Photo Mode
      if (state.photoMode && i % 3 === 0 && pulse > 0.82) {
        const starR = b.r * 0.42 * (pulse - 0.75) * 4;
        ctx.globalAlpha = clamp(alpha * 0.9, 0, 0.55);
        ctx.strokeStyle = isCool ? 'rgba(232,244,255,0.85)' : 'rgba(255,248,220,0.88)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(dx - starR, dy);
        ctx.lineTo(dx + starR, dy);
        ctx.moveTo(dx, dy - starR);
        ctx.lineTo(dx, dy + starR);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function stepAndDrawCursorTrail(ctx, dt, preset) {
    if (!sprites) return;
    if (trailPool.length === 0) return;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = trailPool.length - 1; i >= 0; i--) {
      const p = trailPool[i];
      p.age += dt;
      if (p.age >= p.life) {
        trailPool.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= 14 * dt; // Gentle warm updraft
      const k = 1 - p.age / p.life;
      const alpha = clamp(k * k * p.alpha, 0, 0.85);
      const sz = p.r * (0.55 + 0.55 * k) * 3.2;
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprites.sparkle, p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
    }
    ctx.restore();

    if (!preset.trailEnabled && trailPool.length > 0) {
      trailPool.length = 0;
    }
  }

  function stepAndDrawBurstPetals(ctx, dt) {
    if (burstPool.length === 0) return;

    for (let i = burstPool.length - 1; i >= 0; i--) {
      const b = burstPool[i];
      b.age += dt;
      if (b.age >= b.life) {
        burstPool.splice(i, 1);
        continue;
      }
      const drag = Math.pow(0.18, dt);
      b.vx *= drag;
      b.vy = b.vy * drag + b.gravity * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.rotSpeed * dt;
      b.tumble += b.tumbleSpeed * dt;

      const progress = b.age / b.life;
      const fade = progress < 0.72 ? 1.0 : (1 - progress) / 0.28;
      const alpha = clamp(b.alpha * fade, 0, 1);

      if (b.kind === 'spark' && sprites) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = alpha;
        const sz = b.size * 3.2 * (0.6 + 0.4 * fade);
        ctx.drawImage(sprites.sparkle, b.x - sz * 0.5, b.y - sz * 0.5, sz, sz);
        ctx.restore();
      } else {
        drawSculptedPetal(ctx, b.x, b.y, b.size, b.rot, b.tumble, b.color, alpha);
      }
    }
  }

  function drawFilmicBloomAndVignette(ctx, w, h, preset) {
    // 1. Subtle warm lens bloom kiss from upper-left key light
    const bloomA = curAtmo.bloomAlpha * preset.bloomStrength * (state.photoMode ? 1.18 : 1.0);
    if (bloomA > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const br = Math.max(w, h) * 0.55;
      const bg = ctx.createRadialGradient(w * 0.16, h * 0.14, 0, w * 0.16, h * 0.14, br);
      bg.addColorStop(0.0, rgbStr(curAtmo.bloomRGB, bloomA));
      bg.addColorStop(0.45, rgbStr(curAtmo.bloomRGB, bloomA * 0.34));
      bg.addColorStop(1.0, rgbStr(curAtmo.bloomRGB, 0));
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // 2. Soft filmic vignette framing diorama center
    const vigA = curAtmo.vignetteAlpha * (state.photoMode ? 1.28 : 1.0);
    if (vigA > 0.01) {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const innerR = Math.min(w, h) * (state.photoMode ? 0.34 : 0.40);
      const outerR = Math.hypot(cx, cy) * 1.06;
      const vg = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
      vg.addColorStop(0.0, rgbStr(curAtmo.vignetteRGB, 0));
      vg.addColorStop(0.68, rgbStr(curAtmo.vignetteRGB, vigA * 0.32));
      vg.addColorStop(1.0, rgbStr(curAtmo.vignetteRGB, vigA));
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);
    }

    // 3. Cached stop-motion clay micro-grain (stepped at 8fps for authentic miniature film cadence)
    if (preset.grainEnabled && grainCanvas && preset.grainAlpha > 0) {
      const now = state.time;
      if (now - lastGrainStep >= 0.125) {
        lastGrainStep = now;
        grainOffsetX = Math.floor(Math.random() * 144);
        grainOffsetY = Math.floor(Math.random() * 144);
      }
      if (!grainPattern || grainPatternCtx !== ctx) {
        try {
          grainPattern = ctx.createPattern(grainCanvas, 'repeat');
          grainPatternCtx = ctx;
        } catch (_) {
          grainPattern = null;
        }
      }
      if (grainPattern) {
        ctx.save();
        ctx.globalAlpha = preset.grainAlpha * (state.photoMode ? 1.22 : 1.0);
        ctx.globalCompositeOperation = 'overlay';
        ctx.translate(-grainOffsetX, -grainOffsetY);
        ctx.fillStyle = grainPattern;
        ctx.fillRect(grainOffsetX, grainOffsetY, w + 144, h + 144);
        ctx.restore();
      }
    }

    // 4. Camera shutter warm flash decay after snapshot
    if (shutterFlashAlpha > 0.005) {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 250, 238, ' + clamp(shutterFlashAlpha, 0, 0.78).toFixed(3) + ')';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  // ==========================================================================
  // Cinematic Silk-Bokeh Scene Transition Engine (420ms)
  // ==========================================================================
  function renderActiveTransition(nowMs) {
    if (!activeTransition || !transCtx || !transCanvas) return;

    const tr = activeTransition;
    const elapsed = nowMs - tr.startMs;
    const coverMs = tr.coverMs;
    const totalMs = tr.totalMs;
    const w = state.width;
    const h = state.height;

    // Fire midpoint callback safely once cover phase completes
    if (!tr.midpointFired && elapsed >= coverMs) {
      tr.midpointFired = true;
      try {
        if (typeof tr.onMidpoint === 'function') {
          tr.onMidpoint();
        }
      } catch (err) {
        // Never hang transition if midpoint callback throws
        if (global.console && global.console.warn) {
          global.console.warn('[ClayAAARenderer] playTransition onMidpoint error:', err);
        }
      }
    }

    if (elapsed >= totalMs) {
      finishActiveTransition();
      return;
    }

    const ctx = transCtx;
    ctx.clearRect(0, 0, w, h);

    let alpha;
    let irisFactor;
    if (elapsed < coverMs) {
      const t = easeInOutCubic(clamp(elapsed / coverMs, 0, 1));
      alpha = t;
      irisFactor = t;
    } else {
      const t = easeOutCubic(clamp((elapsed - coverMs) / Math.max(1, totalMs - coverMs), 0, 1));
      alpha = 1 - t;
      irisFactor = 1 - t;
    }

    // Warm silk cream-gold radial iris veil
    const cx = w * 0.5;
    const cy = h * 0.48;
    const maxR = Math.hypot(w, h) * 0.78;
    const grad = ctx.createRadialGradient(cx, cy, maxR * (1 - irisFactor) * 0.12, cx, cy, maxR);
    if (tr.tone === 'starlight') {
      grad.addColorStop(0.0, 'rgba(34, 42, 74, ' + (alpha * 0.94).toFixed(3) + ')');
      grad.addColorStop(0.55, 'rgba(22, 28, 56, ' + (alpha * 0.96).toFixed(3) + ')');
      grad.addColorStop(1.0, 'rgba(14, 18, 38, ' + (alpha * 0.98).toFixed(3) + ')');
    } else {
      grad.addColorStop(0.0, 'rgba(255, 245, 222, ' + (alpha * 0.93).toFixed(3) + ')');
      grad.addColorStop(0.52, 'rgba(246, 224, 182, ' + (alpha * 0.95).toFixed(3) + ')');
      grad.addColorStop(1.0, 'rgba(216, 174, 114, ' + (alpha * 0.97).toFixed(3) + ')');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Floating oversized golden silk bokeh orbs sweeping across the curtain
    if (sprites && tr.orbs) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const sweep = elapsed / totalMs;
      for (let i = 0; i < tr.orbs.length; i++) {
        const o = tr.orbs[i];
        const ox = (o.x + (sweep - 0.5) * o.dx) * w;
        const oy = (o.y + (sweep - 0.5) * o.dy) * h;
        const r = o.r * Math.min(w, h) * (0.75 + 0.35 * irisFactor);
        ctx.globalAlpha = clamp(alpha * o.a, 0, 0.85);
        ctx.drawImage(tr.tone === 'starlight' ? sprites.bokehCool : sprites.bokehWarm, ox - r, oy - r, r * 2, r * 2);
      }
      ctx.restore();
    }

    // Optional delicate silk label in center during transition peak
    if (tr.label) {
      const labelAlpha = clamp((alpha - 0.25) / 0.65, 0, 1);
      if (labelAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = labelAlpha;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const fontSize = state.isMobile ? 16 : 20;
        ctx.font = '600 ' + fontSize + 'px "Noto Serif SC", "Songti SC", "STSong", Georgia, serif';
        ctx.fillStyle = tr.tone === 'starlight' ? '#f6e7c4' : '#5b3714';
        ctx.fillText(tr.label, cx, cy);

        // Delicate gold ornamental hairline below label
        const lineW = Math.min(180, w * 0.34) * labelAlpha;
        ctx.strokeStyle = tr.tone === 'starlight' ? 'rgba(246, 224, 166, 0.55)' : 'rgba(138, 92, 42, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - lineW * 0.5, cy + fontSize * 0.95);
        ctx.lineTo(cx + lineW * 0.5, cy + fontSize * 0.95);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function finishActiveTransition() {
    if (!activeTransition) return;
    const finished = activeTransition;
    activeTransition = null;
    if (finished.safetyTimer) {
      global.clearTimeout(finished.safetyTimer);
      finished.safetyTimer = 0;
    }
    if (transCtx && transCanvas) {
      transCtx.clearRect(0, 0, state.width, state.height);
      transCanvas.style.display = 'none';
    }
    if (!finished.midpointFired) {
      finished.midpointFired = true;
      try {
        if (typeof finished.onMidpoint === 'function') finished.onMidpoint();
      } catch (_) {}
    }
    if (typeof finished.resolve === 'function') {
      finished.resolve();
    }
  }

  // ==========================================================================
  // Main 60fps Loop
  // ==========================================================================
  function frame(ts) {
    if (!state.running) return;
    rafId = global.requestAnimationFrame(frame);

    if (state.paused) {
      lastFrameTs = ts;
      return;
    }

    if (!lastFrameTs) lastFrameTs = ts;
    const rawDt = (ts - lastFrameTs) * 0.001;
    lastFrameTs = ts;
    const dt = clamp(rawDt > 0 ? rawDt : 0.016, 0.001, 0.05);

    state.time += dt;
    state.frameCount++;
    state.fpsAvg = lerp(state.fpsAvg, 1 / Math.max(dt, 0.004), 0.05);

    if (shutterFlashAlpha > 0) {
      shutterFlashAlpha = Math.max(0, shutterFlashAlpha - dt * 2.8);
    }

    // 1. Update parallax & smooth atmosphere
    updateParallax(dt);
    stepAtmosphere(dt);

    // 2. Render fullscreen atmospheric compositor
    if (fxCtx && fxCanvas) {
      const w = state.width;
      const h = state.height;
      const preset = QUALITY_PRESETS[config.quality] || QUALITY_PRESETS.ultra;
      const rig = SCENE_RIGS[state.scene] || SCENE_RIGS.lobby;

      fxCtx.clearRect(0, 0, w, h);

      drawVolumetricSunbeams(fxCtx, w, h, preset, rig);
      drawLanternAura(fxCtx, w, h, preset, rig);

      if (config.particlesEnabled) {
        stepAndDrawMotes(fxCtx, dt, w, h, rig);
        stepAndDrawPetals(fxCtx, dt, w, h, rig);
        stepAndDrawFireflies(fxCtx, dt, w, h);
        stepAndDrawRain(fxCtx, dt, w, h, preset);
        stepAndDrawBokeh(fxCtx, dt, w, h, rig);
        stepAndDrawCursorTrail(fxCtx, dt, preset);
      }

      // Burst petals always animate even when ambient particles are paused (celebrations!)
      stepAndDrawBurstPetals(fxCtx, dt);
      drawFilmicBloomAndVignette(fxCtx, w, h, preset);
    }

    // 3. Render silk-bokeh scene transition if active
    if (activeTransition) {
      renderActiveTransition(ts);
    }
  }

  function startLoop() {
    if (state.running) return;
    state.running = true;
    lastFrameTs = 0;
    rafId = global.requestAnimationFrame(frame);
  }

  function stopLoop() {
    state.running = false;
    if (rafId) {
      global.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  // ==========================================================================
  // Pointer & Visibility Event Wiring
  // ==========================================================================
  function handlePointerUpdate(clientX, clientY) {
    const w = Math.max(1, state.width);
    const h = Math.max(1, state.height);
    const now = performance.now ? performance.now() : Date.now();
    const dt = Math.max(0.008, Math.min(0.1, (now - pointer.lastMoveAt) * 0.001));

    if (pointer.prevScreenX > -500) {
      pointer.velX = clamp((clientX - pointer.prevScreenX) / dt, -1400, 1400);
      pointer.velY = clamp((clientY - pointer.prevScreenY) / dt, -1400, 1400);
    }
    pointer.prevScreenX = clientX;
    pointer.prevScreenY = clientY;
    pointer.screenX = clientX;
    pointer.screenY = clientY;
    pointer.rawX = clamp(clientX / w, 0, 1);
    pointer.rawY = clamp(clientY / h, 0, 1);
    pointer.targetX = (pointer.rawX - 0.5) * 2;
    pointer.targetY = (pointer.rawY - 0.5) * 2;
    pointer.lastMoveAt = now;
    pointer.active = true;

    // Subtle delicate golden fairy dust cursor trail (ultra / high only)
    const preset = QUALITY_PRESETS[config.quality] || QUALITY_PRESETS.ultra;
    if (config.particlesEnabled && preset.trailEnabled && !state.reducedMotion) {
      const moveDist = Math.hypot(pointer.velX * dt, pointer.velY * dt);
      pointer.trailCarry += moveDist;
      const threshold = config.quality === 'ultra' ? 22 : 34;
      if (pointer.trailCarry >= threshold && trailPool.length < preset.maxTrail) {
        pointer.trailCarry = 0;
        trailPool.push({
          x: clientX + rand(-6, 6),
          y: clientY + rand(-6, 6),
          vx: pointer.velX * 0.04 + rand(-10, 10),
          vy: pointer.velY * 0.04 + rand(-12, 4),
          r: rand(1.6, 3.4),
          alpha: rand(0.38, 0.72),
          age: 0,
          life: rand(0.52, 0.92)
        });
      }
    }
  }

  function bindEvents() {
    boundHandlers.resize = function () {
      resizeCanvases();
      rebuildParticlePools();
    };
    global.addEventListener('resize', boundHandlers.resize, { passive: true });

    boundHandlers.pointerMove = function (e) {
      if (!e) return;
      handlePointerUpdate(e.clientX, e.clientY);
    };
    global.addEventListener('pointermove', boundHandlers.pointerMove, { passive: true });

    boundHandlers.pointerLeave = function () {
      pointer.active = false;
      pointer.prevScreenX = -999;
      pointer.prevScreenY = -999;
    };
    document.addEventListener('pointerleave', boundHandlers.pointerLeave, { passive: true });

    boundHandlers.touchMove = function (e) {
      if (!e || !e.touches || !e.touches.length) return;
      const t0 = e.touches[0];
      handlePointerUpdate(t0.clientX, t0.clientY);
    };
    global.addEventListener('touchmove', boundHandlers.touchMove, { passive: true });

    boundHandlers.visibility = function () {
      if (document.hidden) {
        state.paused = true;
      } else {
        state.paused = false;
        lastFrameTs = 0;
      }
    };
    document.addEventListener('visibilitychange', boundHandlers.visibility);

    if (global.matchMedia) {
      try {
        reducedMotionMql = global.matchMedia('(prefers-reduced-motion: reduce)');
        state.reducedMotion = !!reducedMotionMql.matches;
        boundHandlers.reducedMotion = function (ev) {
          state.reducedMotion = !!ev.matches;
          if (state.reducedMotion) clearDirectParallaxStyles();
        };
        if (reducedMotionMql.addEventListener) {
          reducedMotionMql.addEventListener('change', boundHandlers.reducedMotion);
        } else if (reducedMotionMql.addListener) {
          reducedMotionMql.addListener(boundHandlers.reducedMotion);
        }
      } catch (_) {}
    }
  }

  // ==========================================================================
  // HD Diorama Snapshot Compositor
  // ==========================================================================
  function drawImageCover(ctx, img, dx, dy, dw, dh, posX, posY) {
    if (!img) return false;
    const iw = img.naturalWidth || img.width || 0;
    const ih = img.naturalHeight || img.height || 0;
    if (!iw || !ih) return false;
    const scale = Math.max(dw / iw, dh / ih);
    const sw = dw / scale;
    const sh = dh / scale;
    const sx = (iw - sw) * (typeof posX === 'number' ? posX : 0.5);
    const sy = (ih - sh) * (typeof posY === 'number' ? posY : 0.5);
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    return true;
  }

  function isElementVisible(el) {
    if (!el) return false;
    if (el.classList && el.classList.contains('hidden')) return false;
    try {
      const cs = global.getComputedStyle ? global.getComputedStyle(el) : null;
      if (cs && (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) <= 0.02)) {
        return false;
      }
      const rect = el.getBoundingClientRect();
      return rect.width > 2 && rect.height > 2;
    } catch (_) {
      return false;
    }
  }

  function drawDomVisualAtRect(ctx, el, scaleX, scaleY, objectFitCover) {
    if (!isElementVisible(el)) return false;
    try {
      const rect = el.getBoundingClientRect();
      const dx = rect.left * scaleX;
      const dy = rect.top * scaleY;
      const dw = rect.width * scaleX;
      const dh = rect.height * scaleY;
      if (objectFitCover) {
        return drawImageCover(ctx, el, dx, dy, dw, dh, 0.5, 0.0);
      }
      const iw = el.naturalWidth || el.width || 0;
      const ih = el.naturalHeight || el.height || 0;
      if (!iw || !ih) return false;
      ctx.drawImage(el, dx, dy, dw, dh);
      return true;
    } catch (_) {
      return false;
    }
  }

  function drawWatermarkEmblem(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(1.2, s * 0.11);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Mini brass lantern geometric silhouette
    ctx.beginPath();
    ctx.moveTo(-s * 0.35, -s * 0.52);
    ctx.lineTo(s * 0.35, -s * 0.52);
    ctx.moveTo(0, -s * 0.72);
    ctx.lineTo(0, -s * 0.52);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.38, s * 0.48, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0.02 * s, s * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.32, s * 0.52);
    ctx.lineTo(s * 0.32, s * 0.52);
    ctx.stroke();
    ctx.restore();
  }

  function detectVisibleScene() {
    const theater = document.getElementById('story-theater-modal');
    if (isElementVisible(theater)) return 'theater';
    const studio = document.getElementById('studio-view');
    if (isElementVisible(studio)) return 'studio';
    const plaza = document.getElementById('plaza-view');
    if (isElementVisible(plaza)) return 'plaza';
    const beach = document.getElementById('beach-view');
    if (isElementVisible(beach)) return 'beach';
    const market = document.getElementById('market-view');
    if (isElementVisible(market)) return 'market';
    const title = document.getElementById('title-screen');
    if (isElementVisible(title)) return 'title';
    return state.scene || 'lobby';
  }

  function captureDioramaSnapshot(opts) {
    const options = opts && typeof opts === 'object' ? opts : {};
    const vw = Math.max(320, state.width || global.innerWidth || 1280);
    const vh = Math.max(320, state.height || global.innerHeight || 800);
    const aspect = vw / vh;

    // Export at true HD resolution matching current viewport framing
    let outW;
    let outH;
    if (aspect >= 1) {
      outW = options.width || 1920;
      outH = options.height || Math.round(outW / aspect);
    } else {
      outH = options.height || 1920;
      outW = options.width || Math.round(outH * aspect);
    }
    const scaleX = outW / vw;
    const scaleY = outH / vh;

    const outCanvas = createOffscreenCanvas(outW, outH);
    const ctx = outCanvas.getContext('2d');
    if (!ctx) {
      return { dataUrl: '', width: 0, height: 0 };
    }

    // Rich warm base fallback
    ctx.fillStyle = '#2c1b0e';
    ctx.fillRect(0, 0, outW, outH);

    const activeScene = detectVisibleScene();

    // 1. Composite active visible scene layers in exact diorama depth order
    if (activeScene === 'studio') {
      const atelierCanvas = document.getElementById('atelier-canvas');
      if (atelierCanvas && atelierCanvas.width > 0 && atelierCanvas.height > 0) {
        try {
          ctx.drawImage(atelierCanvas, 0, 0, outW, outH);
        } catch (_) {}
      }
    } else if (activeScene === 'plaza') {
      const bg = document.querySelector('#plaza-view .plaza-bg-img');
      drawImageCover(ctx, bg, 0, 0, outW, outH, 0.5, 0.5);
      const plazaStage = document.getElementById('plaza-npc-stage');
      if (isElementVisible(plazaStage)) {
        const rigCanvas = document.getElementById('plaza-rig-canvas');
        const rigMounted = plazaStage.classList.contains('rig-mounted') || plazaStage.classList.contains('actor-live');
        if (rigMounted && rigCanvas && rigCanvas.width > 0 && isElementVisible(rigCanvas)) {
          drawDomVisualAtRect(ctx, rigCanvas, scaleX, scaleY, false);
        } else {
          drawDomVisualAtRect(ctx, document.getElementById('plaza-npc-img'), scaleX, scaleY, false);
        }
      }
    } else if (activeScene === 'beach') {
      const bg = document.querySelector('#beach-view .town-scene-bg-img');
      drawImageCover(ctx, bg, 0, 0, outW, outH, 0.5, 0.5);
    } else if (activeScene === 'market') {
      const bg = document.querySelector('#market-view .town-scene-bg-img');
      drawImageCover(ctx, bg, 0, 0, outW, outH, 0.5, 0.5);
    } else {
      // Lobby / Title / Theater backdrop
      const lobbyBg = document.getElementById('lobby-bg-img');
      drawImageCover(ctx, lobbyBg, 0, 0, outW, outH, 0.5, 0.42);

      // Midground NPC (live rig canvas preferred when active, else static clay portrait)
      const npcStage = document.getElementById('npc-stage');
      if (isElementVisible(npcStage)) {
        const rigCanvas = document.getElementById('npc-rig-canvas');
        const useRig = (npcStage.classList.contains('rig-mounted') || npcStage.classList.contains('actor-live')) &&
          rigCanvas && rigCanvas.width > 0 && isElementVisible(rigCanvas);
        if (useRig) {
          drawDomVisualAtRect(ctx, rigCanvas, scaleX, scaleY, false);
        } else {
          drawDomVisualAtRect(ctx, document.getElementById('npc-figure'), scaleX, scaleY, false);
        }
      }

      // Foreground oak counter
      const counterImg = document.querySelector('#lobby-counter-layer .counter-front-img');
      drawDomVisualAtRect(ctx, counterImg, scaleX, scaleY, true);

      // Visible counter showcase & delivered bouquets
      const bouquetIds = ['showcase-window-img', 'showcase-counter-img', 'counter-bouquet-img'];
      for (let i = 0; i < bouquetIds.length; i++) {
        const bImg = document.getElementById(bouquetIds[i]);
        if (bImg && isElementVisible(bImg.parentElement) && isElementVisible(bImg)) {
          drawDomVisualAtRect(ctx, bImg, scaleX, scaleY, false);
        }
      }

      // Visible resident orange clay cat Malt
      const catStage = document.getElementById('shop-cat-stage');
      if (isElementVisible(catStage)) {
        const catImg = catStage.querySelector('.shop-cat-img');
        drawDomVisualAtRect(ctx, catImg, scaleX, scaleY, false);
      }

      // If Story Theater is open, gently wash backdrop and composite visible theater portraits
      if (activeScene === 'theater') {
        ctx.fillStyle = 'rgba(26, 15, 8, 0.56)';
        ctx.fillRect(0, 0, outW, outH);
        const theaterImgs = document.querySelectorAll('#story-theater-modal img');
        for (let i = 0; i < theaterImgs.length; i++) {
          drawDomVisualAtRect(ctx, theaterImgs[i], scaleX, scaleY, false);
        }
      }
    }

    // 2. Composite live volumetric god-rays, lantern aura, bokeh, rain, clay grain & bloom
    if (fxCanvas && fxCanvas.width > 0 && fxCanvas.height > 0) {
      try {
        ctx.drawImage(fxCanvas, 0, 0, outW, outH);
      } catch (_) {}
    }

    // 3. Optional 2.39:1 cinema letterbox matte bars
    const useLetterbox = typeof options.letterbox === 'boolean'
      ? options.letterbox
      : (state.letterbox || (document.body && document.body.classList.contains('aaa-letterbox')));

    let barH = 0;
    if (useLetterbox) {
      const targetFrameH = outW / 2.39;
      barH = Math.max(Math.round(outH * 0.085), Math.round((outH - targetFrameH) * 0.5));
      barH = Math.min(barH, Math.round(outH * 0.22));
      ctx.fillStyle = '#140c07';
      ctx.fillRect(0, 0, outW, barH);
      ctx.fillRect(0, outH - barH, outW, barH);
      ctx.fillStyle = 'rgba(232, 188, 114, 0.28)';
      ctx.fillRect(0, barH, outW, Math.max(1, Math.round(outH * 0.0014)));
      ctx.fillRect(0, outH - barH - Math.max(1, Math.round(outH * 0.0014)), outW, Math.max(1, Math.round(outH * 0.0014)));
    }

    // 4. Subtle embossed corner watermark
    const padX = Math.round(outW * 0.032);
    const fontSize = Math.max(13, Math.round(Math.min(outW, outH) * 0.0175));
    const markY = useLetterbox
      ? outH - Math.round(barH * 0.5)
      : outH - Math.round(outH * 0.036);

    ctx.save();
    ctx.font = '600 ' + fontSize + 'px "Cinzel", "Noto Serif SC", Georgia, serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    // Subtle dark emboss drop shadow
    ctx.fillStyle = 'rgba(26, 14, 6, 0.55)';
    ctx.fillText(WATERMARK_TEXT, outW - padX + 1, markY + 1.5);

    // Warm antique brass ink
    ctx.fillStyle = 'rgba(255, 236, 198, 0.78)';
    ctx.fillText(WATERMARK_TEXT, outW - padX, markY);

    const textW = ctx.measureText(WATERMARK_TEXT).width;
    const emblemX = outW - padX - textW - fontSize * 1.15;
    drawWatermarkEmblem(ctx, emblemX, markY, fontSize * 0.72, 'rgba(248, 214, 142, 0.82)');

    // Hairline accent rule
    ctx.strokeStyle = 'rgba(248, 214, 142, 0.34)';
    ctx.lineWidth = Math.max(1, Math.round(fontSize * 0.065));
    ctx.beginPath();
    ctx.moveTo(emblemX - fontSize * 0.65, markY + fontSize * 0.88);
    ctx.lineTo(outW - padX, markY + fontSize * 0.88);
    ctx.stroke();
    ctx.restore();

    // Subtle tactile camera shutter flash & audio hook
    shutterFlashAlpha = 0.42;
    try {
      if (global.ClayAudioDirector && typeof global.ClayAudioDirector.playCameraShutter === 'function') {
        global.ClayAudioDirector.playCameraShutter();
      }
    } catch (_) {}

    let dataUrl = '';
    try {
      dataUrl = outCanvas.toDataURL('image/png');
    } catch (err) {
      if (global.console && global.console.warn) {
        global.console.warn('[ClayAAARenderer] Snapshot export blocked by canvas taint:', err);
      }
    }

    if (dataUrl && options.download !== false) {
      try {
        const a = document.createElement('a');
        const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        a.href = dataUrl;
        a.download = 'warm-lantern-diorama-' + activeScene + '-' + stamp + '.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } catch (_) {}
    }

    return {
      dataUrl: dataUrl,
      width: outW,
      height: outH,
      scene: activeScene,
      mood: getActiveProfileKey(),
      letterbox: !!useLetterbox
    };
  }

  // ==========================================================================
  // Public API Methods
  // ==========================================================================
  function init(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};

    if (o.settingsBridge) settingsBridge = o.settingsBridge;
    if (typeof o.cssVarOnly === 'boolean') config.cssVarOnly = o.cssVarOnly;
    if (typeof o.fxZIndex === 'number') config.fxZIndex = o.fxZIndex;
    if (typeof o.transitionZIndex === 'number') config.transitionZIndex = o.transitionZIndex;

    loadPersistedConfig();

    // Allow init options to override if explicitly supplied
    if (typeof o.quality === 'string' && VALID_QUALITIES.has(o.quality)) config.quality = o.quality;
    if (typeof o.parallaxEnabled === 'boolean') config.parallaxEnabled = o.parallaxEnabled;
    if (typeof o.particlesEnabled === 'boolean') config.particlesEnabled = o.particlesEnabled;
    if (typeof o.scene === 'string' && VALID_SCENES.has(o.scene)) state.scene = o.scene;
    if (typeof o.weather === 'string') state.weather = normalizeWeather(o.weather);
    if (typeof o.studioMood === 'string' && VALID_STUDIO_MOODS.has(o.studioMood)) state.studioMood = o.studioMood;

    state.supportsCssTranslate = !!(global.CSS && typeof global.CSS.supports === 'function' && global.CSS.supports('translate', '1px 1px'));

    buildSpriteCache();
    ensureCanvases();
    resizeCanvases();
    rebuildParticlePools();

    // Seed initial atmosphere immediately (no initial jarring lerp flash)
    const initProf = getActiveProfile();
    const initRig = SCENE_RIGS[state.scene] || SCENE_RIGS.lobby;
    curAtmo.rayRGB = initProf.rayRGB.slice();
    curAtmo.bokehRGB = initProf.bokehRGB.slice();
    curAtmo.moteRGB = initProf.moteRGB.slice();
    curAtmo.vignetteRGB = initProf.vignetteRGB.slice();
    curAtmo.bloomRGB = initProf.bloomRGB.slice();
    curAtmo.rayAlpha = initProf.rayAlpha * initRig.rayScale;
    curAtmo.vignetteAlpha = initProf.vignetteAlpha;
    curAtmo.bloomAlpha = initProf.bloomAlpha;
    curAtmo.lanternAlpha = initProf.lanternAlpha;
    curAtmo.petalWeight = initProf.petalWeight * initRig.petalScale;
    curAtmo.fireflyWeight = Math.max(initProf.fireflyWeight, initRig.fireflyBoost);
    curAtmo.rainWeight = initProf.rainWeight;

    if (document.body && state.letterbox) {
      document.body.classList.add('aaa-letterbox');
    }

    if (!state.initialized) {
      bindEvents();
      state.initialized = true;
    }

    startLoop();
    return api;
  }

  function setScene(sceneName) {
    const key = typeof sceneName === 'string' ? sceneName.trim().toLowerCase() : '';
    if (!VALID_SCENES.has(key)) return state.scene;
    if (state.scene !== key) {
      // Clear previous scene's direct parallax transforms cleanly
      clearDirectParallaxStyles();
      state.scene = key;
      syncFxCanvasZIndex();
      if (document.documentElement) {
        document.documentElement.setAttribute('data-aaa-scene', key);
      }
    }
    return state.scene;
  }

  function setWeather(weatherId) {
    const norm = normalizeWeather(weatherId);
    state.weather = norm;
    if (document.documentElement) {
      document.documentElement.setAttribute('data-aaa-weather', norm);
    }
    return state.weather;
  }

  function setStudioMood(moodId) {
    const low = typeof moodId === 'string' ? moodId.trim().toLowerCase() : '';
    if (VALID_STUDIO_MOODS.has(low)) {
      state.studioMood = low;
    }
    return state.studioMood;
  }

  function setQuality(level) {
    const low = typeof level === 'string' ? level.trim().toLowerCase() : '';
    if (!VALID_QUALITIES.has(low)) return config.quality;
    config.quality = low;
    resizeCanvases();
    rebuildParticlePools();
    savePersistedConfig();
    if (document.documentElement) {
      document.documentElement.setAttribute('data-aaa-quality', low);
    }
    return config.quality;
  }

  function setParallaxEnabled(enabled) {
    config.parallaxEnabled = !!enabled;
    if (!config.parallaxEnabled) {
      clearDirectParallaxStyles();
    }
    savePersistedConfig();
    return config.parallaxEnabled;
  }

  function setParticlesEnabled(enabled) {
    config.particlesEnabled = !!enabled;
    if (!config.particlesEnabled) {
      trailPool.length = 0;
    }
    savePersistedConfig();
    return config.particlesEnabled;
  }

  /**
   * Polymorphic signature:
   *   playTransition(onMidpoint, opts)
   *   playTransition(label, onMidpoint, opts)
   */
  function playTransition(arg1, arg2, arg3) {
    let label = '';
    let onMidpoint = null;
    let opts = {};

    if (typeof arg1 === 'function') {
      onMidpoint = arg1;
      opts = arg2 && typeof arg2 === 'object' ? arg2 : {};
      if (typeof opts.label === 'string') label = opts.label;
    } else if (typeof arg1 === 'string') {
      label = arg1;
      if (typeof arg2 === 'function') {
        onMidpoint = arg2;
        opts = arg3 && typeof arg3 === 'object' ? arg3 : {};
      } else if (arg2 && typeof arg2 === 'object') {
        opts = arg2;
        onMidpoint = typeof opts.onMidpoint === 'function' ? opts.onMidpoint : null;
      }
    } else if (arg1 && typeof arg1 === 'object') {
      opts = arg1;
      label = typeof opts.label === 'string' ? opts.label : '';
      onMidpoint = typeof opts.onMidpoint === 'function' ? opts.onMidpoint : null;
    }

    if (!state.initialized) {
      init();
    }

    // Re-entrancy guard: if another transition is active, finalize immediately without hanging
    if (activeTransition || state.reducedMotion || !transCanvas || !transCtx) {
      if (activeTransition) {
        finishActiveTransition();
      }
      return new Promise(function (resolve) {
        try {
          if (typeof onMidpoint === 'function') onMidpoint();
        } catch (err) {
          if (global.console && global.console.warn) {
            global.console.warn('[ClayAAARenderer] playTransition immediate onMidpoint error:', err);
          }
        } finally {
          resolve();
        }
      });
    }

    const totalMs = clamp(typeof opts.duration === 'number' ? opts.duration : 420, 180, 1200);
    const coverMs = Math.round(totalMs * (180 / 420));
    const curProf = getActiveProfileKey();
    const tone = opts.tone || ((curProf === 'starlight' || curProf === 'night') ? 'starlight' : 'warm');

    const orbs = [];
    const orbCount = config.quality === 'perf' ? 5 : 11;
    for (let i = 0; i < orbCount; i++) {
      orbs.push({
        x: rand(0.08, 0.92),
        y: rand(0.12, 0.88),
        dx: rand(-0.14, 0.14),
        dy: rand(-0.10, 0.08),
        r: rand(0.10, 0.24),
        a: rand(0.28, 0.62)
      });
    }

    transCanvas.style.display = 'block';
    transCanvas.style.zIndex = String(config.transitionZIndex);

    if (!opts.silent) {
      try {
        if (global.ClayAudioDirector && typeof global.ClayAudioDirector.playSceneWhoosh === 'function') {
          global.ClayAudioDirector.playSceneWhoosh();
        }
      } catch (_) {}
    }

    return new Promise(function (resolve) {
      const tr = {
        startMs: performance.now ? performance.now() : Date.now(),
        coverMs: coverMs,
        totalMs: totalMs,
        label: label,
        tone: tone,
        orbs: orbs,
        onMidpoint: onMidpoint,
        midpointFired: false,
        resolve: resolve,
        safetyTimer: 0
      };
      // Safety net so background-tab RAF throttling never hangs a scene transition
      tr.safetyTimer = global.setTimeout(function () {
        if (activeTransition === tr) {
          finishActiveTransition();
        }
      }, totalMs + 280);
      activeTransition = tr;
    });
  }

  function burstPetals(x, y, count, palette) {
    if (!state.initialized) init();

    const w = state.width || 1280;
    const h = state.height || 800;

    let originX = w * 0.5;
    let originY = h * 0.45;
    if (typeof x === 'number' && !isNaN(x)) {
      originX = (x >= 0 && x <= 1) ? x * w : x;
    }
    if (typeof y === 'number' && !isNaN(y)) {
      originY = (y >= 0 && y <= 1) ? y * h : y;
    }

    const qualityScale = config.quality === 'perf' ? 0.55 : (config.quality === 'high' ? 0.8 : 1.0);
    const total = clamp(Math.round((typeof count === 'number' ? count : 24) * qualityScale), 4, 80);

    let colors;
    if (Array.isArray(palette) && palette.length > 0) {
      colors = palette;
    } else if (typeof palette === 'string' && BURST_PALETTES[palette]) {
      colors = BURST_PALETTES[palette];
    } else {
      colors = BURST_PALETTES.celebrate;
    }

    // Cap pool size for rock-solid 60fps
    if (burstPool.length > 140) {
      burstPool.splice(0, burstPool.length - 100);
    }

    for (let i = 0; i < total; i++) {
      const ang = rand(-Math.PI * 1.15, Math.PI * 0.15) + rand(-0.45, 0.45);
      const spd = rand(110, 390);
      const isSpark = i % 3 === 0;
      burstPool.push({
        kind: isSpark ? 'spark' : 'petal',
        x: originX + rand(-14, 14),
        y: originY + rand(-14, 14),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - rand(40, 120),
        gravity: isSpark ? rand(40, 95) : rand(150, 260),
        size: isSpark ? rand(2.2, 4.4) : rand(5.5, 11.2),
        rot: rand(0, Math.PI * 2),
        rotSpeed: rand(-4.5, 4.5),
        tumble: rand(0, Math.PI * 2),
        tumbleSpeed: rand(2.8, 6.2),
        color: colors[i % colors.length],
        alpha: rand(0.75, 1.0),
        age: 0,
        life: rand(0.9, 1.75)
      });
    }
  }

  function setPhotoMode(active, opts) {
    const next = !!active;
    state.photoMode = next;
    const o = opts && typeof opts === 'object' ? opts : {};

    if (document.body) {
      document.body.classList.toggle('aaa-photo-mode', next);
      if (typeof o.letterbox === 'boolean') {
        state.letterbox = o.letterbox;
        document.body.classList.toggle('aaa-letterbox', state.letterbox);
        savePersistedConfig();
      }
    }

    if (typeof o.lighting === 'string') {
      setLightingOverride(o.lighting);
    } else if (!next && o.keepLighting !== true) {
      state.lightingOverride = 'auto';
    }

    try {
      global.dispatchEvent(new CustomEvent('aaa:photomode', {
        detail: {
          active: state.photoMode,
          letterbox: state.letterbox,
          lightingOverride: state.lightingOverride
        }
      }));
    } catch (_) {}

    return state.photoMode;
  }

  function toggleLetterbox(forceState) {
    const next = typeof forceState === 'boolean' ? forceState : !state.letterbox;
    state.letterbox = next;
    config.letterbox = next;
    if (document.body) {
      document.body.classList.toggle('aaa-letterbox', next);
    }
    savePersistedConfig();
    return state.letterbox;
  }

  function setLightingOverride(mood) {
    state.lightingOverride = normalizeOverride(mood);
    if (document.documentElement) {
      document.documentElement.setAttribute('data-aaa-lighting-override', state.lightingOverride);
    }
    return state.lightingOverride;
  }

  function getConfig() {
    return {
      quality: config.quality,
      parallaxEnabled: config.parallaxEnabled,
      particlesEnabled: config.particlesEnabled,
      letterbox: state.letterbox,
      cssVarOnly: config.cssVarOnly
    };
  }

  function getState() {
    return {
      initialized: state.initialized,
      running: state.running,
      paused: state.paused,
      scene: state.scene,
      weather: state.weather,
      studioMood: state.studioMood,
      lightingOverride: state.lightingOverride,
      effectiveMood: getActiveProfileKey(),
      photoMode: state.photoMode,
      letterbox: state.letterbox,
      reducedMotion: state.reducedMotion,
      isMobile: state.isMobile,
      quality: config.quality,
      parallaxEnabled: config.parallaxEnabled,
      particlesEnabled: config.particlesEnabled,
      width: state.width,
      height: state.height,
      dpr: state.dpr,
      fps: Math.round(state.fpsAvg),
      transitionActive: !!activeTransition,
      pointer: {
        x: Number(pointer.px.toFixed(4)),
        y: Number(pointer.py.toFixed(4))
      }
    };
  }

  function pause() {
    state.paused = true;
  }

  function resume() {
    state.paused = false;
    lastFrameTs = 0;
    if (state.initialized && !state.running) {
      startLoop();
    }
  }

  function destroy() {
    stopLoop();
    finishActiveTransition();
    clearDirectParallaxStyles();
    if (boundHandlers.resize) global.removeEventListener('resize', boundHandlers.resize);
    if (boundHandlers.pointerMove) global.removeEventListener('pointermove', boundHandlers.pointerMove);
    if (boundHandlers.pointerLeave) document.removeEventListener('pointerleave', boundHandlers.pointerLeave);
    if (boundHandlers.touchMove) global.removeEventListener('touchmove', boundHandlers.touchMove);
    if (boundHandlers.visibility) document.removeEventListener('visibilitychange', boundHandlers.visibility);
    if (reducedMotionMql && boundHandlers.reducedMotion) {
      if (reducedMotionMql.removeEventListener) {
        reducedMotionMql.removeEventListener('change', boundHandlers.reducedMotion);
      } else if (reducedMotionMql.removeListener) {
        reducedMotionMql.removeListener(boundHandlers.reducedMotion);
      }
    }
    state.initialized = false;
  }

  const api = {
    __version: '8.0.0',
    init: init,
    setScene: setScene,
    setWeather: setWeather,
    setStudioMood: setStudioMood,
    setQuality: setQuality,
    setParallaxEnabled: setParallaxEnabled,
    setParticlesEnabled: setParticlesEnabled,
    playTransition: playTransition,
    burstPetals: burstPetals,
    setPhotoMode: setPhotoMode,
    toggleLetterbox: toggleLetterbox,
    setLightingOverride: setLightingOverride,
    captureDioramaSnapshot: captureDioramaSnapshot,
    getConfig: getConfig,
    getState: getState,
    resize: resizeCanvases,
    pause: pause,
    resume: resume,
    destroy: destroy
  };

  global.ClayAAARenderer = api;
})(window);
