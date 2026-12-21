// src/aaaAudioDirector.js — 《多灵球的花店》AAA 声景导演、多角色共振峰拟人声与仪式拟真音效引擎 (window.ClayAudioDirector)
// 严格非侵入式扩展 window.ClayAudio（兼容 window.clayAudio）：完全遵循静音、BGM/SFX 音量滑块与环境音开关，挂起/无音频上下文下零报错。

(function (global) {
  'use strict';

  const VALID_SCENES = ['title', 'lobby', 'studio', 'plaza', 'beach', 'market', 'theater'];

  const SCENE_ALIASES = {
    title: 'title',
    start: 'title',
    cover: 'title',
    lobby: 'lobby',
    shop: 'lobby',
    home: 'lobby',
    atelier: 'studio',
    studio: 'studio',
    craft: 'studio',
    arrange: 'studio',
    plaza: 'plaza',
    square: 'plaza',
    lakeside: 'plaza',
    festival: 'plaza',
    beach: 'beach',
    shore: 'beach',
    coast: 'beach',
    market: 'market',
    village: 'market',
    street: 'market',
    planter: 'lobby',
    drycraft: 'studio',
    theater: 'theater',
    story: 'theater',
    cutscene: 'theater'
  };

  // 场景声学混音矩阵（1.2s 平滑交叉淡变：timeConstant = 0.38s，3τ ≈ 1.14s 达 95%）
  const SCENE_MIX = {
    title: {
      hearth: 0.13,
      beachSurf: 0.0001,
      plazaBreeze: 0.0001,
      theaterPad: 0.0001,
      bgmCutoff: 16800,
      bgmQ: 0.55,
      bgmGain: 1.0,
      accentMinMs: 7200,
      accentMaxMs: 12800
    },
    lobby: {
      hearth: 0.105,
      beachSurf: 0.0001,
      plazaBreeze: 0.0001,
      theaterPad: 0.0001,
      bgmCutoff: 16500,
      bgmQ: 0.55,
      bgmGain: 1.0,
      accentMinMs: 8200,
      accentMaxMs: 14200
    },
    studio: {
      hearth: 0.055,
      beachSurf: 0.0001,
      plazaBreeze: 0.0001,
      theaterPad: 0.0001,
      bgmCutoff: 2450, // 丝绒暖低通：让花剪/陶瓷/喷雾微距拟音清晰透出
      bgmQ: 0.55,
      bgmGain: 0.87,
      accentMinMs: 5600,
      accentMaxMs: 10200
    },
    beach: {
      hearth: 0.0001,
      beachSurf: 0.96, // 双耳异步潮汐海浪（0.11Hz + 0.17Hz）
      plazaBreeze: 0.032,
      theaterPad: 0.0001,
      bgmCutoff: 9600,
      bgmQ: 0.55,
      bgmGain: 0.90,
      accentMinMs: 6200,
      accentMaxMs: 11200
    },
    plaza: {
      hearth: 0.0001,
      beachSurf: 0.0001,
      plazaBreeze: 0.088, // 暮色湖风 + 玻璃灯五声风铃
      theaterPad: 0.0001,
      bgmCutoff: 7200,
      bgmQ: 0.55,
      bgmGain: 0.94,
      accentMinMs: 4600,
      accentMaxMs: 8800
    },
    market: {
      hearth: 0.030,
      beachSurf: 0.0001,
      plazaBreeze: 0.042,
      theaterPad: 0.0001,
      bgmCutoff: 15800,
      bgmQ: 0.55,
      bgmGain: 0.97,
      accentMinMs: 3400,
      accentMaxMs: 6800
    },
    theater: {
      hearth: 0.036,
      beachSurf: 0.0001,
      plazaBreeze: 0.0001,
      theaterPad: 0.95, // 亲密暖弦乐铺底光晕
      bgmCutoff: 3100,
      bgmQ: 0.55,
      bgmGain: 0.78,
      accentMinMs: 7400,
      accentMaxMs: 12200
    }
  };

  // 五元音口腔共鸣微偏移（让动森风拟人声每个汉字/音节都有自然口型变化）
  const VOWEL_SHAPES = [
    { f1: 1.09, f2: 0.90 }, // a
    { f1: 0.94, f2: 1.13 }, // e
    { f1: 0.80, f2: 1.22 }, // i
    { f1: 0.91, f2: 0.79 }, // o
    { f1: 0.78, f2: 0.74 }  // u
  ];

  // 多角色双共振峰拟人声声线档案（音高、F1/F2 带通、气声、颤音、语调节奏与特殊发声模式）
  const SPEAKER_PROFILES = {
    milo: {
      id: 'milo',
      label: '阿莫',
      mode: 'formant',
      basePitch: 305,
      wave: 'triangle',
      subWave: 'sine',
      subMix: 0.28,
      f1: 640,
      q1: 3.1,
      f2: 1720,
      q2: 4.1,
      f2Gain: 0.54,
      breath: 0.11,
      vibRate: 5.4,
      vibDepth: 0.011,
      dur: 0.072,
      attack: 0.008,
      glideStart: 0.95,
      glideMid: 1.09,
      glideEnd: 1.01,
      gain: 0.088,
      pan: -0.10,
      cadence: [1.0, 1.09, 1.15, 1.02, 1.17, 1.06, 0.97, 1.13]
    },
    lulu: {
      id: 'lulu',
      label: '露露',
      mode: 'formant',
      basePitch: 438,
      wave: 'sine',
      subWave: 'triangle',
      subMix: 0.34,
      f1: 780,
      q1: 3.3,
      f2: 2180,
      q2: 4.5,
      f2Gain: 0.62,
      breath: 0.18,
      vibRate: 6.1,
      vibDepth: 0.015,
      dur: 0.068,
      attack: 0.009,
      glideStart: 0.94,
      glideMid: 1.07,
      glideEnd: 1.08, // 甜美上扬尾韵
      gain: 0.084,
      pan: 0.10,
      cadence: [1.02, 1.11, 1.18, 1.06, 1.14, 1.20, 1.04, 1.15]
    },
    brown: {
      id: 'brown',
      label: '布朗爷爷',
      mode: 'formant',
      basePitch: 152,
      wave: 'sawtooth',
      subWave: 'triangle',
      subMix: 0.45,
      f1: 395,
      q1: 2.7,
      f2: 1040,
      q2: 3.6,
      f2Gain: 0.44,
      breath: 0.09,
      gravelRate: 31, // 温暖沙哑低沉嗓音微颤
      gravelDepth: 0.16,
      vibRate: 4.1,
      vibDepth: 0.008,
      dur: 0.096,
      attack: 0.013,
      glideStart: 1.04,
      glideMid: 0.99,
      glideEnd: 0.94,
      gain: 0.096,
      pan: -0.08,
      cadence: [1.0, 0.96, 1.03, 0.94, 0.99, 1.02, 0.93, 0.97]
    },
    vivian: {
      id: 'vivian',
      label: '薇薇安',
      mode: 'formant',
      basePitch: 328,
      wave: 'sawtooth',
      subWave: 'sine',
      subMix: 0.52,
      f1: 565,
      q1: 3.6,
      f2: 1620,
      q2: 4.9,
      f2Gain: 0.56,
      breath: 0.12,
      vibRate: 5.8,
      vibDepth: 0.022, // 提琴式柔和抒情揉弦
      dur: 0.088,
      attack: 0.014,
      glideStart: 0.95,
      glideMid: 1.05,
      glideEnd: 1.01,
      gain: 0.082,
      pan: 0.06,
      cadence: [1.0, 1.06, 1.13, 1.18, 1.12, 1.05, 0.98, 1.08]
    },
    martha: {
      id: 'martha',
      label: '玛莎奶奶',
      mode: 'formant',
      basePitch: 268,
      wave: 'sine',
      subWave: 'triangle',
      subMix: 0.25,
      f1: 490,
      q1: 2.5,
      f2: 1320,
      q2: 3.4,
      f2Gain: 0.42,
      breath: 0.20, // 柔暖木笛气声包裹
      vibRate: 4.8,
      vibDepth: 0.014,
      dur: 0.086,
      attack: 0.015,
      glideStart: 1.03,
      glideMid: 1.00,
      glideEnd: 0.96,
      gain: 0.088,
      pan: -0.04,
      cadence: [1.0, 1.04, 0.98, 1.06, 1.01, 0.96, 1.03, 0.99]
    },
    grandma: {
      id: 'grandma',
      label: '外婆回音',
      mode: 'formant',
      basePitch: 288,
      wave: 'sine',
      subWave: 'triangle',
      subMix: 0.22,
      f1: 520,
      q1: 2.4,
      f2: 1420,
      q2: 3.3,
      f2Gain: 0.40,
      breath: 0.22,
      vibRate: 4.5,
      vibDepth: 0.016,
      dur: 0.094,
      attack: 0.018,
      glideStart: 1.02,
      glideMid: 1.00,
      glideEnd: 0.95,
      gain: 0.076,
      pan: 0.0,
      cadence: [1.0, 1.05, 1.02, 0.98, 1.06, 1.00, 0.95, 1.01]
    },
    noah: {
      id: 'noah',
      label: '诺亚',
      mode: 'formant',
      basePitch: 232,
      wave: 'sawtooth',
      subWave: 'triangle',
      subMix: 0.36,
      f1: 525,
      q1: 3.5,
      f2: 1510,
      q2: 4.4,
      f2Gain: 0.58,
      breath: 0.08,
      vibRate: 4.6,
      vibDepth: 0.009,
      dur: 0.066,
      attack: 0.007,
      glideStart: 1.07,
      glideMid: 1.01,
      glideEnd: 0.97,
      gain: 0.086,
      pan: 0.08,
      cadence: [1.0, 1.08, 0.98, 1.12, 1.04, 0.96, 1.09, 1.02]
    },
    malt: {
      id: 'malt',
      label: '橘猫麦芽',
      mode: 'malt', // 俏皮音乐化咕噜+咪呜滑音
      basePitch: 565,
      f1: 980,
      q1: 3.2,
      f2: 2420,
      q2: 4.2,
      breath: 0.14,
      dur: 0.105,
      gain: 0.080,
      pan: 0.16,
      cadence: [1.0, 1.12, 1.06, 1.18, 0.95, 1.14]
    },
    narrator: {
      id: 'narrator',
      label: '暖灯旁白',
      mode: 'narrator', // 轻柔木质钢片琴 + 羊皮纸轻触
      basePitch: 468,
      dur: 0.078,
      gain: 0.056,
      pan: 0.0,
      cadence: [1.0, 1.06, 1.12, 0.96, 1.08, 1.02, 0.94, 1.10]
    }
  };

  // 角色 ID 与中文名别名映射（覆盖 shopData.js、storyTheater.js 与任务书所有命名）
  const SPEAKER_ALIASES = {
    milo: 'milo',
    '阿莫': 'milo',
    '邮差阿莫': 'milo',
    '邮差少年': 'milo',
    lulu: 'lulu',
    '露露': 'lulu',
    '面包师露露': 'lulu',
    brown: 'brown',
    arthur: 'brown',
    '布朗': 'brown',
    '布朗爷爷': 'brown',
    '亚瑟': 'brown',
    vivian: 'vivian',
    '薇薇安': 'vivian',
    martha: 'martha',
    '玛莎': 'martha',
    '玛莎奶奶': 'martha',
    grandma: 'grandma',
    '外婆': 'grandma',
    '外婆回音': 'grandma',
    noah: 'noah',
    '诺亚': 'noah',
    '小画家诺亚': 'noah',
    malt: 'malt',
    cat: 'malt',
    shopcat: 'malt',
    '麦芽': 'malt',
    '橘猫麦芽': 'malt',
    narrator: 'narrator',
    '旁白': 'narrator',
    '暖灯旁白': 'narrator'
  };

  // 兼容旧代码仅传 voicePitch 调用 playVoiceBlip 时的精确角色映射
  const PITCH_TO_SPEAKER = {
    340: 'brown',
    410: 'martha',
    440: 'grandma',
    470: 'narrator',
    520: 'milo',
    550: 'noah',
    575: 'vivian',
    630: 'lulu',
    680: 'malt'
  };

  // C 大调 / G 大调安全协和音阶（与 audio.js 三首 BGM 100% 和谐相融）
  const SCALES = {
    cPent: [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51],
    gPent: [392.00, 440.00, 493.88, 587.33, 659.25, 783.99, 880.00, 987.77, 1174.66],
    scoreLadder: [
      523.25, 587.33, 659.25, 783.99, 880.00, 987.77,
      1046.50, 1174.66, 1318.51, 1567.98, 1760.00, 2093.00
    ]
  };

  const FADE_TAU = 0.38; // 3 * 0.38 ≈ 1.14s 平滑 1.2s 交叉淡变时间常数

  class ClayAudioDirectorEngine {
    constructor() {
      this._enabled = true;
      this._scene = 'title';
      this._activeSpeaker = null;

      this._base = null;
      this._patchedBase = null;
      this._orig = Object.create(null);

      // WebAudio 导演节点图（懒初始化，首次 AudioContext 就绪时自动挂载）
      this._graphCtx = null;
      this._ambDirectorBus = null;
      this._musicDirectorBus = null;
      this._bgmVelvetFilter = null;
      this._bgmSceneGain = null;
      this._bgmFilterWired = false;

      // 持续型场景声景图层
      this._layers = Object.create(null);
      this._stopHandles = [];
      this._theaterPadOscs = [];
      this._theaterPadKey = 'c';

      // 定时与防高频堆积状态
      this._accentTimer = null;
      this._lastVoiceAt = 0;
      this._lastScoreTickAt = 0;
      this._noiseCache = Object.create(null);
      this._stateListenerBound = false;

      this._attachToBase();
    }

    // ============ 非侵入式挂载与生命周期安全 ============

    _getBase() {
      const candidate = global.ClayAudio || global.clayAudio || null;
      if (candidate && candidate !== this._base) {
        this._base = candidate;
        this._attachToBase();
      }
      return this._base;
    }

    _attachToBase() {
      const base = this._base || global.ClayAudio || global.clayAudio || null;
      if (!base) return;
      this._base = base;
      if (this._patchedBase === base) return;
      this._patchedBase = base;

      const self = this;

      // 1) 监听 base.init：一旦 AudioContext 创建或恢复，立即挂载声景图与当前场景混音
      if (typeof base.init === 'function') {
        this._orig.init = base.init.bind(base);
        base.init = function () {
          const res = self._orig.init.apply(base, arguments);
          try {
            self._ensureGraph();
            self.syncVolumes();
            self._applySceneMix(false);
            self._scheduleNextAccent();
          } catch (_) {}
          return res;
        };
      }

      // 2) 自动联动所有音量/静音/环境音/曲目切换接口，确保设置面板滑块 100% 实时锁死
      const syncMethods = [
        'setBgmVolume',
        'setSfxVolume',
        'setAmbienceEnabled',
        'setBgmTrack',
        'applySettings',
        'toggleMute'
      ];
      syncMethods.forEach((name) => {
        if (typeof base[name] === 'function') {
          this._orig[name] = base[name].bind(base);
          base[name] = function () {
            const res = self._orig[name].apply(base, arguments);
            try {
              self.syncVolumes();
            } catch (_) {}
            return res;
          };
        }
      });

      // 3) 温和增强 playVoiceBlip：当设置了 activeSpeaker（或精确命中角色音高）时升级为共振峰拟人声
      if (typeof base.playVoiceBlip === 'function') {
        this._orig.playVoiceBlip = base.playVoiceBlip.bind(base);
        base.playVoiceBlip = function (pitch, charIdx, charArg, punctArg) {
          if (base.muted || (Number(base.sfxVolume) || 0) <= 0.0005) return;
          if (self._enabled) {
            const inferred = self._activeSpeaker || self._inferSpeakerFromPitch(pitch);
            if (inferred) {
              const played = self.playCharacterVoice(inferred, charArg, charIdx, punctArg);
              if (played) return;
            }
          }
          return self._orig.playVoiceBlip.apply(base, arguments);
        };
      }

      // 若调用加载本脚本时 AudioContext 已经存在，立刻尝试挂载
      if (base.ctx) {
        try {
          this._ensureGraph();
          this.syncVolumes();
          this._applySceneMix(false);
          this._scheduleNextAccent();
        } catch (_) {}
      }
    }

    init() {
      try {
        const base = this._getBase();
        if (!base) return false;
        if (base.ctx) {
          this._ensureGraph();
          this.syncVolumes();
          this._applySceneMix(false);
          this._scheduleNextAccent();
          return true;
        }
      } catch (_) {}
      return false;
    }

    _getCtx() {
      const base = this._getBase();
      if (!base || !base.ctx || base.ctx.state === 'closed') return null;
      return base.ctx;
    }

    _isAudioRunning() {
      const base = this._getBase();
      return Boolean(
        this._enabled &&
        base &&
        !base.muted &&
        base.ctx &&
        base.ctx.state === 'running'
      );
    }

    // 类似 ClayAudio._runWhenReady，但永不抛出异常，且严格尊重 enabled / muted / suspended
    _runSfxReady(fn) {
      try {
        if (!this._enabled) return false;
        const base = this._getBase();
        if (!base || base.muted) return false;
        if ((Number(base.sfxVolume) || 0) <= 0.0005) return false;
        if (!base.ctx) {
          if (typeof base.init === 'function') base.init();
        }
        const ctx = this._getCtx();
        if (!ctx || base.muted) return false;
        this._ensureGraph();
        if (ctx.state === 'running') {
          fn(ctx, base);
          return true;
        }
        if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
          const startedAt = Date.now();
          const p = ctx.resume();
          if (p && typeof p.then === 'function') {
            p.then(() => {
              try {
                if (
                  this._enabled &&
                  !base.muted &&
                  base.ctx &&
                  base.ctx.state === 'running' &&
                  Date.now() - startedAt < 320
                ) {
                  this._ensureGraph();
                  fn(base.ctx, base);
                }
              } catch (_) {}
            }).catch(() => {});
          }
          return true;
        }
      } catch (_) {}
      return false;
    }

    // ============ WebAudio 声景导演总线图构造 ============

    _ensureGraph() {
      const base = this._getBase();
      const ctx = this._getCtx();
      if (!base || !ctx) return false;
      if (this._graphCtx === ctx && this._ambDirectorBus) return true;

      this._graphCtx = ctx;
      this._noiseCache = Object.create(null);

      // 1) 环境声景总轨 -> 直接接入 base.ambGain（天然继承静音、环境音开关与暖木屋母线均衡/限幅/混响）
      this._ambDirectorBus = ctx.createGain();
      this._ambDirectorBus.gain.value = this._shouldPlayAmbience(base) ? 1.0 : 0.0001;
      if (base.ambGain) {
        this._ambDirectorBus.connect(base.ambGain);
      } else if (base.dryBus) {
        this._ambDirectorBus.connect(base.dryBus);
      } else {
        this._ambDirectorBus.connect(ctx.destination);
      }

      // 2) 音乐装饰与剧场弦乐铺底总轨 -> 接入 base.bgmGain（天然继承 bgmVolume、静音与木屋混响）
      this._musicDirectorBus = ctx.createGain();
      this._musicDirectorBus.gain.value = this._shouldPlayMusic(base) ? 1.0 : 0.0001;
      if (base.bgmGain) {
        this._musicDirectorBus.connect(base.bgmGain);
      } else if (base.dryBus) {
        this._musicDirectorBus.connect(base.dryBus);
      } else {
        this._musicDirectorBus.connect(ctx.destination);
      }

      // 3) 非侵入式串联 BGM 丝绒暖滤波（用于 studio / theater 场景柔化 BGM 高频，使花剪/陶瓷/台词清透突出）
      this._wireBgmVelvetFilter(ctx, base);

      // 4) 构建 4 组连续程序化场景声景图层（全默认静音 0.0001，按场景 1.2s 平滑淡入淡出）
      this._buildHearthLayer(ctx);
      this._buildBeachSurfLayer(ctx);
      this._buildPlazaBreezeLayer(ctx);
      this._buildTheaterPadLayer(ctx);

      // 5) 监听 AudioContext 状态切换（从浏览器挂起态唤醒后自动同步声景）
      if (!this._stateListenerBound && typeof ctx.addEventListener === 'function') {
        this._stateListenerBound = true;
        ctx.addEventListener('statechange', () => {
          try {
            if (ctx.state === 'running') {
              this.syncVolumes();
              this._applySceneMix(false);
              this._scheduleNextAccent();
            }
          } catch (_) {}
        });
      }

      return true;
    }

    _wireBgmVelvetFilter(ctx, base) {
      if (this._bgmFilterWired || !base.bgmGain || !base.dryBus || !base.reverbBus) return;
      try {
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 16800;
        lp.Q.value = 0.55;

        const sceneGain = ctx.createGain();
        sceneGain.gain.value = 1.0;

        // 精准断开 bgmGain -> dryBus / reverbBus，插入丝绒低通与场景微衰减，再恢复两条母线连接
        base.bgmGain.disconnect(base.dryBus);
        base.bgmGain.disconnect(base.reverbBus);
        base.bgmGain.connect(lp);
        lp.connect(sceneGain);
        sceneGain.connect(base.dryBus);
        sceneGain.connect(base.reverbBus);

        this._bgmVelvetFilter = lp;
        this._bgmSceneGain = sceneGain;
        this._bgmFilterWired = true;
      } catch (_) {
        // 若宿主环境不支持选择性 disconnect(node)，回退保持原始直连，绝不中断 BGM
        try {
          base.bgmGain.connect(base.dryBus);
          base.bgmGain.connect(base.reverbBus);
        } catch (__) {}
      }
    }

    // 生成无缝循环立体声粉/棕噪声缓冲（正余弦等功率首尾交叉，零循环接缝咔哒声）
    _createSeamlessNoise(ctx, seconds, profile, seedOffset) {
      const key = `${profile}_${seconds}_${seedOffset || 0}`;
      if (this._noiseCache[key]) return this._noiseCache[key];

      const sr = ctx.sampleRate || 44100;
      const len = Math.max(1024, Math.floor(sr * seconds));
      const fadeLen = Math.min(Math.floor(sr * 0.24), Math.floor(len * 0.18));
      const buf = ctx.createBuffer(2, len, sr);

      for (let ch = 0; ch < 2; ch++) {
        const rawLen = len + fadeLen;
        const raw = new Float32Array(rawLen);
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        let b3 = 0;
        let b4 = 0;

        for (let i = 0; i < rawLen; i++) {
          const w = Math.random() * 2 - 1;
          if (profile === 'hearth') {
            // 超暖棕粉噪声，模拟原木花房壁炉暖意与低频空间空气感
            b0 = 0.9985 * b0 + w * 0.022;
            b1 = 0.992 * b1 + w * 0.036;
            b2 = 0.965 * b2 + w * 0.044;
            raw[i] = (b0 + b1 + b2) * 0.42;
          } else if (profile === 'surf') {
            // 丰润海洋粉红噪声（保留中低浪涌厚度与柔和海沫高频）
            b0 = 0.9978 * b0 + w * 0.042;
            b1 = 0.989 * b1 + w * 0.068;
            b2 = 0.958 * b2 + w * 0.095;
            b3 = 0.875 * b3 + w * 0.055;
            b4 = 0.65 * b4 + w * 0.024;
            raw[i] = (b0 + b1 + b2 + b3 + b4) * 0.30;
          } else {
            // 轻柔湖风粉噪声
            b0 = 0.9972 * b0 + w * 0.035;
            b1 = 0.986 * b1 + w * 0.058;
            b2 = 0.945 * b2 + w * 0.072;
            raw[i] = (b0 + b1 + b2) * 0.34;
          }
        }

        const out = buf.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          if (i < fadeLen) {
            const k = i / fadeLen;
            const wIn = Math.sin(k * Math.PI * 0.5);
            const wOut = Math.cos(k * Math.PI * 0.5);
            out[i] = raw[i] * wIn + raw[len + i] * wOut;
          } else {
            out[i] = raw[i];
          }
        }
      }

      this._noiseCache[key] = buf;
      return buf;
    }

    // 1) 温暖橡木屋炉火光晕底层（title / lobby / studio / market 亲密底色）
    _buildHearthLayer(ctx) {
      const layerGain = ctx.createGain();
      layerGain.gain.value = 0.0001;
      layerGain.connect(this._ambDirectorBus);

      const src = ctx.createBufferSource();
      src.buffer = this._createSeamlessNoise(ctx, 5.8, 'hearth', 1);
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 230;
      lp.Q.value = 0.72;

      const warmPeak = ctx.createBiquadFilter();
      warmPeak.type = 'peaking';
      warmPeak.frequency.value = 128;
      warmPeak.Q.value = 0.85;
      warmPeak.gain.value = 2.8;

      const modGain = ctx.createGain();
      modGain.gain.value = 0.82;

      // 慢速炉火暖光呼吸（~7.1 秒周期）
      const lfo = ctx.createOscillator();
      const lfoDepth = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.14;
      lfoDepth.gain.value = 0.16;
      lfo.connect(lfoDepth);
      lfoDepth.connect(modGain.gain);

      // 极轻木屋空气微光带通分支
      const airBp = ctx.createBiquadFilter();
      airBp.type = 'bandpass';
      airBp.frequency.value = 410;
      airBp.Q.value = 0.7;
      const airGain = ctx.createGain();
      airGain.gain.value = 0.22;

      src.connect(lp);
      lp.connect(warmPeak);
      warmPeak.connect(modGain);
      modGain.connect(layerGain);

      src.connect(airBp);
      airBp.connect(airGain);
      airGain.connect(layerGain);

      src.start();
      lfo.start();

      this._layers.hearth = layerGain;
      this._stopHandles.push(src, lfo);
    }

    // 2) 海滩双耳滚涌潮汐海浪（双立体声偏置粉噪 + 0.11Hz 与 0.17Hz 异步慢速 LFO 潮涌 + 远岸浪沫）
    _buildBeachSurfLayer(ctx) {
      const layerGain = ctx.createGain();
      layerGain.gain.value = 0.0001;
      layerGain.connect(this._ambDirectorBus);

      const waveSpecs = [
        { seconds: 6.4, seed: 11, lfoHz: 0.11, pan: -0.58, baseFreq: 340, sweepFreq: 215, baseGain: 0.098, sweepGain: 0.064 },
        { seconds: 7.1, seed: 17, lfoHz: 0.17, pan: 0.58, baseFreq: 375, sweepFreq: 225, baseGain: 0.092, sweepGain: 0.060 }
      ];

      waveSpecs.forEach((spec) => {
        const src = ctx.createBufferSource();
        src.buffer = this._createSeamlessNoise(ctx, spec.seconds, 'surf', spec.seed);
        src.loop = true;

        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 62;
        hp.Q.value = 0.65;

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = spec.baseFreq;
        lp.Q.value = 0.78;

        const waveGain = ctx.createGain();
        waveGain.gain.value = spec.baseGain;

        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = spec.lfoHz;

        // LFO 同时驱动音量起伏与浪峰明暗滤波扫频，还原真实浪头涌岸与退潮质感
        const freqDepth = ctx.createGain();
        freqDepth.gain.value = spec.sweepFreq;
        lfo.connect(freqDepth);
        freqDepth.connect(lp.frequency);

        const ampDepth = ctx.createGain();
        ampDepth.gain.value = spec.sweepGain;
        lfo.connect(ampDepth);
        ampDepth.connect(waveGain.gain);

        // 伴生细腻海岸白沫轻沙层
        const foamBp = ctx.createBiquadFilter();
        foamBp.type = 'bandpass';
        foamBp.frequency.value = 1720;
        foamBp.Q.value = 0.68;
        const foamGain = ctx.createGain();
        foamGain.gain.value = 0.022;
        const foamMod = ctx.createGain();
        foamMod.gain.value = 0.015;
        lfo.connect(foamMod);
        foamMod.connect(foamGain.gain);

        src.connect(hp);
        hp.connect(lp);
        lp.connect(waveGain);

        src.connect(foamBp);
        foamBp.connect(foamGain);

        const mixBus = ctx.createGain();
        mixBus.gain.value = 1.0;
        waveGain.connect(mixBus);
        foamGain.connect(mixBus);

        if (typeof ctx.createStereoPanner === 'function') {
          const panner = ctx.createStereoPanner();
          panner.pan.value = spec.pan;
          mixBus.connect(panner);
          panner.connect(layerGain);
        } else {
          mixBus.connect(layerGain);
        }

        src.start();
        lfo.start();
        this._stopHandles.push(src, lfo);
      });

      this._layers.beachSurf = layerGain;
    }

    // 3) 湖畔暮色微风 + 柔波水息（plaza / market / beach 远岸微风共用）
    _buildPlazaBreezeLayer(ctx) {
      const layerGain = ctx.createGain();
      layerGain.gain.value = 0.0001;
      layerGain.connect(this._ambDirectorBus);

      const src = ctx.createBufferSource();
      src.buffer = this._createSeamlessNoise(ctx, 5.4, 'breeze', 23);
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 470;
      bp.Q.value = 1.08;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1420;

      const lfo = ctx.createOscillator();
      const lfoDepth = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.095;
      lfoDepth.gain.value = 125;
      lfo.connect(lfoDepth);
      lfoDepth.connect(bp.frequency);

      // 湖面涟漪轻拂低中频副支
      const lakeBp = ctx.createBiquadFilter();
      lakeBp.type = 'bandpass';
      lakeBp.frequency.value = 265;
      lakeBp.Q.value = 1.3;
      const lakeGain = ctx.createGain();
      lakeGain.gain.value = 0.30;
      const lakeLfo = ctx.createOscillator();
      const lakeMod = ctx.createGain();
      lakeLfo.type = 'sine';
      lakeLfo.frequency.value = 0.23;
      lakeMod.gain.value = 0.14;
      lakeLfo.connect(lakeMod);
      lakeMod.connect(lakeGain.gain);

      src.connect(bp);
      bp.connect(lp);
      lp.connect(layerGain);

      src.connect(lakeBp);
      lakeBp.connect(lakeGain);
      lakeGain.connect(layerGain);

      src.start();
      lfo.start();
      lakeLfo.start();

      this._layers.plazaBreeze = layerGain;
      this._stopHandles.push(src, lfo, lakeLfo);
    }

    // 4) 绘本剧场亲密暖弦乐铺底光晕（随当前 BGM 主调在 Cmaj9 / Gmaj9 间平滑滑音贴合）
    _buildTheaterPadLayer(ctx) {
      const layerGain = ctx.createGain();
      layerGain.gain.value = 0.0001;
      layerGain.connect(this._musicDirectorBus);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 780;
      lp.Q.value = 0.65;
      lp.connect(layerGain);

      // 慢速弦乐运弓呼吸滤波 LFO
      const lfo = ctx.createOscillator();
      const lfoDepth = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.082;
      lfoDepth.gain.value = 180;
      lfo.connect(lfoDepth);
      lfoDepth.connect(lp.frequency);
      lfo.start();
      this._stopHandles.push(lfo);

      const initChord = this._getTheaterChordFreqs();
      this._theaterPadOscs = [];

      initChord.forEach((freq, idx) => {
        const oscA = ctx.createOscillator();
        const oscB = ctx.createOscillator();
        oscA.type = 'sine';
        oscB.type = 'triangle';
        const detuneRatio = idx % 2 === 0 ? 1.0018 : 0.9982;
        oscA.frequency.value = freq;
        oscB.frequency.value = freq * detuneRatio;

        const gA = ctx.createGain();
        gA.gain.value = 0.017;
        const gB = ctx.createGain();
        gB.gain.value = 0.0065;

        const voiceMix = ctx.createGain();
        voiceMix.gain.value = 1.0;

        oscA.connect(gA);
        oscB.connect(gB);
        gA.connect(voiceMix);
        gB.connect(voiceMix);

        if (typeof ctx.createStereoPanner === 'function') {
          const p = ctx.createStereoPanner();
          p.pan.value = idx % 2 === 0 ? -0.38 : 0.38;
          voiceMix.connect(p);
          p.connect(lp);
        } else {
          voiceMix.connect(lp);
        }

        oscA.start();
        oscB.start();
        this._stopHandles.push(oscA, oscB);
        this._theaterPadOscs.push({ oscA, oscB, detuneRatio });
      });

      this._layers.theaterPad = layerGain;
    }

    _isStarlightTrack() {
      const base = this._getBase();
      if (!base) return false;
      const track = typeof base.getBgmTrack === 'function' ? base.getBgmTrack() : base.bgmTrack;
      return track === 'starlight' || track === 'lakeside_evening';
    }

    _getTheaterChordFreqs() {
      // starlight 为 G 大调（Gmaj9），waltz / lullaby 为 C 大调（Cmaj9）
      if (this._isStarlightTrack()) {
        this._theaterPadKey = 'g';
        return [146.83, 196.00, 293.66, 329.63]; // D3 - G3 - D4 - E4 (极温柔开放 G6/9 弦乐垫音)
      }
      this._theaterPadKey = 'c';
      return [130.81, 196.00, 293.66, 329.63]; // C3 - G3 - D4 - E4 (极温柔开放 Cmaj9 弦乐垫音)
    }

    _getCurrentPentatonic() {
      return this._isStarlightTrack() ? SCALES.gPent : SCALES.cPent;
    }

    _shouldPlayAmbience(base) {
      return Boolean(this._enabled && base && !base.muted && base.ambienceEnabled !== false);
    }

    _shouldPlayMusic(base) {
      return Boolean(this._enabled && base && !base.muted && (Number(base.bgmVolume) || 0) > 0.0005);
    }

    // ============ 1. 场景自适应多轨声景导演 ============

    _normalizeScene(sceneName) {
      if (!sceneName) return 'lobby';
      const raw = String(sceneName).trim().toLowerCase();
      if (SCENE_ALIASES[raw]) return SCENE_ALIASES[raw];
      if (VALID_SCENES.includes(raw)) return raw;
      return 'lobby';
    }

    setScene(sceneName) {
      const next = this._normalizeScene(sceneName);
      const changed = next !== this._scene;
      this._scene = next;

      try {
        const base = this._getBase();
        if (base && base.ctx) {
          this._ensureGraph();
          this._applySceneMix(false);
          if (changed || !this._accentTimer) {
            this._scheduleNextAccent(changed ? 1400 : undefined);
          }
        }
      } catch (_) {}

      return this._scene;
    }

    getScene() {
      return this._scene;
    }

    _applySceneMix(immediate) {
      const ctx = this._getCtx();
      const base = this._getBase();
      if (!ctx || !base || !this._ambDirectorBus) return;

      const now = ctx.currentTime;
      const tau = immediate ? 0.04 : FADE_TAU;
      const mix = SCENE_MIX[this._scene] || SCENE_MIX.lobby;
      const active = this._enabled && !base.muted;

      // 持续环境音图层 1.2s 平滑交叉淡变
      const layerTargets = {
        hearth: active ? mix.hearth : 0.0001,
        beachSurf: active ? mix.beachSurf : 0.0001,
        plazaBreeze: active ? mix.plazaBreeze : 0.0001,
        theaterPad: active ? mix.theaterPad : 0.0001
      };

      Object.keys(layerTargets).forEach((k) => {
        const node = this._layers[k];
        if (!node) return;
        const val = Math.max(0.0001, layerTargets[k]);
        try {
          node.gain.cancelScheduledValues(now);
          node.gain.setTargetAtTime(val, now, tau);
        } catch (_) {}
      });

      // BGM 丝绒暖低通与场景亲密衰减
      if (this._bgmVelvetFilter) {
        const targetCutoff = this._enabled ? mix.bgmCutoff : 18000;
        const targetQ = this._enabled ? mix.bgmQ : 0.5;
        try {
          this._bgmVelvetFilter.frequency.cancelScheduledValues(now);
          this._bgmVelvetFilter.frequency.setTargetAtTime(targetCutoff, now, tau);
          this._bgmVelvetFilter.Q.cancelScheduledValues(now);
          this._bgmVelvetFilter.Q.setTargetAtTime(targetQ, now, tau);
        } catch (_) {}
      }
      if (this._bgmSceneGain) {
        const targetBgm = this._enabled ? mix.bgmGain : 1.0;
        try {
          this._bgmSceneGain.gain.cancelScheduledValues(now);
          this._bgmSceneGain.gain.setTargetAtTime(targetBgm, now, tau);
        } catch (_) {}
      }

      // 剧场弦乐和弦音高自适应 BGM 调性
      this._syncTheaterChordKey(ctx);
    }

    _syncTheaterChordKey(ctx) {
      if (!this._theaterPadOscs || !this._theaterPadOscs.length || !ctx) return;
      const wantedKey = this._isStarlightTrack() ? 'g' : 'c';
      if (wantedKey === this._theaterPadKey) return;
      const freqs = this._getTheaterChordFreqs();
      const now = ctx.currentTime;
      this._theaterPadOscs.forEach((pair, idx) => {
        const f = freqs[idx];
        if (!f) return;
        try {
          pair.oscA.frequency.cancelScheduledValues(now);
          pair.oscA.frequency.setTargetAtTime(f, now, 0.45);
          pair.oscB.frequency.cancelScheduledValues(now);
          pair.oscB.frequency.setTargetAtTime(f * pair.detuneRatio, now, 0.45);
        } catch (_) {}
      });
    }

    // 场景程序化微光乐音与自然点缀调度器
    _clearAccentTimer() {
      if (this._accentTimer) {
        clearTimeout(this._accentTimer);
        this._accentTimer = null;
      }
    }

    _scheduleNextAccent(overrideDelayMs) {
      this._clearAccentTimer();
      if (!this._enabled) return;

      const mix = SCENE_MIX[this._scene] || SCENE_MIX.lobby;
      const minMs = mix.accentMinMs || 6500;
      const maxMs = mix.accentMaxMs || 11500;
      const delay = typeof overrideDelayMs === 'number'
        ? overrideDelayMs
        : (minMs + Math.random() * (maxMs - minMs));

      this._accentTimer = setTimeout(() => {
        this._accentTimer = null;
        try {
          if (typeof document !== 'undefined' && document.hidden) {
            this._scheduleNextAccent();
            return;
          }
          if (this._isAudioRunning()) {
            this._triggerSceneAccent();
          }
        } catch (_) {}
        if (this._enabled) {
          this._scheduleNextAccent();
        }
      }, delay);
    }

    _triggerSceneAccent() {
      const ctx = this._getCtx();
      const base = this._getBase();
      if (!ctx || !base || !this._ambDirectorBus) return;

      switch (this._scene) {
        case 'title':
        case 'lobby':
          if (this._shouldPlayAmbience(base)) {
            this._playBrassWindChime(ctx, this._scene === 'title' ? 1.05 : 0.82);
          }
          break;
        case 'studio':
          if (this._shouldPlayMusic(base)) {
            this._playStudioKalimbaAccent(ctx);
          }
          break;
        case 'beach':
          if (this._shouldPlayAmbience(base)) {
            this._playCoastalBreezeShimmer(ctx);
          }
          break;
        case 'plaza':
          if (this._shouldPlayAmbience(base)) {
            this._playGlassLanternChime(ctx);
          }
          break;
        case 'market':
          if (this._shouldPlayMusic(base)) {
            this._playMarketMarimbaAccent(ctx);
          }
          break;
        case 'theater':
          if (this._shouldPlayMusic(base)) {
            this._playTheaterHarmonicSwell(ctx);
          }
          break;
        default:
          break;
      }
    }

    // 辅音输出连接工具（安全支持 StereoPanner 降级）
    _connectToBus(ctx, node, targetBus, pan) {
      if (!targetBus) return;
      if (typeof ctx.createStereoPanner === 'function' && pan) {
        const p = ctx.createStereoPanner();
        p.pan.value = Math.max(-0.85, Math.min(0.85, pan));
        node.connect(p);
        p.connect(targetBus);
      } else {
        node.connect(targetBus);
      }
    }

    _connectSfx(ctx, base, node, toReverb, pan) {
      let tail = node;
      if (typeof ctx.createStereoPanner === 'function' && pan) {
        const p = ctx.createStereoPanner();
        p.pan.value = Math.max(-0.85, Math.min(0.85, pan));
        node.connect(p);
        tail = p;
      }
      const dry = base.sfxDryBus || base.dryBus || ctx.destination;
      tail.connect(dry);
      if (toReverb && (base.sfxReverbBus || base.reverbBus)) {
        tail.connect(base.sfxReverbBus || base.reverbBus);
      }
    }

    // title / lobby：窗边纤细古铜风铃微光泛音
    _playBrassWindChime(ctx, intensity) {
      const now = ctx.currentTime;
      const scale = this._getCurrentPentatonic();
      const count = Math.random() < 0.55 ? 2 : 3;
      const startIdx = Math.floor(Math.random() * Math.max(1, scale.length - 3)) + 2;

      for (let i = 0; i < count; i++) {
        const freq = scale[(startIdx + i) % scale.length] * (scale[startIdx] < 700 ? 2 : 1);
        const t = now + i * (0.19 + Math.random() * 0.14);
        const dur = 1.65 + Math.random() * 0.55;
        const vol = (0.011 - i * 0.0018) * (intensity || 1);

        const fund = ctx.createOscillator();
        const partial = ctx.createOscillator();
        fund.type = 'sine';
        partial.type = 'sine';
        fund.frequency.setValueAtTime(freq, t);
        partial.frequency.setValueAtTime(Math.min(ctx.sampleRate * 0.42, freq * 2.756), t);

        const gPart = ctx.createGain();
        gPart.gain.setValueAtTime(0.16, t);
        gPart.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(Math.max(0.0005, vol), t + 0.016);
        env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        fund.connect(env);
        partial.connect(gPart);
        gPart.connect(env);
        this._connectToBus(ctx, env, this._ambDirectorBus, 0.26 + Math.random() * 0.28);

        fund.start(t);
        partial.start(t);
        fund.stop(t + dur + 0.05);
        partial.stop(t + 0.42);
      }
    }

    // studio：亲密原木卡林巴拇指琴轻盈单音/双音点缀
    _playStudioKalimbaAccent(ctx) {
      const now = ctx.currentTime;
      const scale = this._getCurrentPentatonic();
      const count = Math.random() < 0.45 ? 2 : 1;
      const baseIdx = Math.floor(Math.random() * Math.min(5, scale.length));

      for (let i = 0; i < count; i++) {
        const freq = scale[(baseIdx + i * 2) % scale.length];
        const t = now + i * (0.24 + Math.random() * 0.09);
        const dur = 0.85;

        const body = ctx.createOscillator();
        const tine = ctx.createOscillator();
        body.type = 'sine';
        tine.type = 'triangle';
        body.frequency.setValueAtTime(freq, t);
        tine.frequency.setValueAtTime(Math.min(ctx.sampleRate * 0.42, freq * 2.94), t);

        const gTine = ctx.createGain();
        gTine.gain.setValueAtTime(0.18, t);
        gTine.gain.exponentialRampToValueAtTime(0.0008, t + 0.065);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(Math.min(2600, freq * 3.6), t);
        lp.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.3), t + dur * 0.8);

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.019 - i * 0.003, t + 0.009);
        env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        body.connect(lp);
        tine.connect(gTine);
        gTine.connect(lp);
        lp.connect(env);
        this._connectToBus(ctx, env, this._musicDirectorBus, (Math.random() - 0.5) * 0.48);

        body.start(t);
        tine.start(t);
        body.stop(t + dur + 0.04);
        tine.stop(t + 0.10);
      }
    }

    // beach：远岸海风掠过贝壳的微光气声漂移
    _playCoastalBreezeShimmer(ctx) {
      const now = ctx.currentTime;
      const dur = 2.5;
      const src = ctx.createBufferSource();
      src.buffer = this._createSeamlessNoise(ctx, 3.0, 'breeze', 31);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(860, now);
      bp.frequency.linearRampToValueAtTime(1480, now + dur * 0.48);
      bp.frequency.linearRampToValueAtTime(720, now + dur);
      bp.Q.value = 1.65;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.036, now + dur * 0.42);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(bp);
      bp.connect(env);

      if (typeof ctx.createStereoPanner === 'function') {
        const p = ctx.createStereoPanner();
        const dir = Math.random() < 0.5 ? 1 : -1;
        p.pan.setValueAtTime(-0.52 * dir, now);
        p.pan.linearRampToValueAtTime(0.52 * dir, now + dur);
        env.connect(p);
        p.connect(this._ambDirectorBus);
      } else {
        env.connect(this._ambDirectorBus);
      }
      src.start(now);
      src.stop(now + dur + 0.08);

      // 偶发一声极轻的贝壳风铃谐波
      if (Math.random() < 0.55) {
        const scale = this._getCurrentPentatonic();
        const f = scale[3 + Math.floor(Math.random() * 3)] * 1.5;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(Math.min(2400, f), now + 0.55);
        g.gain.setValueAtTime(0.0001, now + 0.55);
        g.gain.linearRampToValueAtTime(0.0085, now + 0.65);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 2.15);
        osc.connect(g);
        this._connectToBus(ctx, g, this._ambDirectorBus, (Math.random() - 0.5) * 0.7);
        osc.start(now + 0.55);
        osc.stop(now + 2.25);
      }
    }

    // plaza：湖畔暮色玻璃灯五声微光风铃
    _playGlassLanternChime(ctx) {
      const now = ctx.currentTime;
      const scale = this._getCurrentPentatonic();
      const notes = Math.random() < 0.5 ? 2 : 1;
      const pick = Math.floor(Math.random() * Math.max(1, scale.length - 2)) + 1;
      const basePan = (Math.random() - 0.5) * 0.96;

      for (let i = 0; i < notes; i++) {
        const rawFreq = scale[(pick + i * 2) % scale.length];
        const targetFreq = rawFreq * (rawFreq < 650 ? 2 : 1);
        const t = now + i * (0.26 + Math.random() * 0.16);
        const dur = 2.05;

        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        osc.type = 'sine';
        over.type = 'sine';
        osc.frequency.setValueAtTime(targetFreq, t);
        over.frequency.setValueAtTime(Math.min(ctx.sampleRate * 0.42, targetFreq * 2.004), t);

        const gOver = ctx.createGain();
        gOver.gain.setValueAtTime(0.14, t);
        gOver.gain.exponentialRampToValueAtTime(0.001, t + 0.55);

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.015 - i * 0.003, t + 0.015);
        env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        osc.connect(env);
        over.connect(gOver);
        gOver.connect(env);
        this._connectToBus(ctx, env, this._ambDirectorBus, basePan + i * 0.14);

        osc.start(t);
        over.start(t);
        osc.stop(t + dur + 0.05);
        over.stop(t + 0.62);
      }
    }

    // market：阳光木质小镇晨间欢快红木马林巴 / 拨弦微点缀
    _playMarketMarimbaAccent(ctx) {
      const now = ctx.currentTime;
      const scale = this._getCurrentPentatonic();
      const usePizz = Math.random() < 0.45;
      const len = Math.random() < 0.6 ? 3 : 2;
      const startIdx = Math.floor(Math.random() * Math.max(1, scale.length - 3));
      const panStart = (Math.random() - 0.5) * 0.6;

      for (let i = 0; i < len; i++) {
        const idx = Math.min(scale.length - 1, startIdx + (i === 2 ? 2 : i));
        const freq = scale[idx] * (usePizz ? 0.5 : 1.0);
        const t = now + i * (0.175 + Math.random() * 0.025);
        const dur = usePizz ? 0.34 : 0.28;

        const osc = ctx.createOscillator();
        osc.type = usePizz ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, t);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(Math.min(2400, freq * (usePizz ? 3.8 : 3.2)), t);
        lp.frequency.exponentialRampToValueAtTime(Math.max(300, freq * 1.25), t + dur * 0.78);

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(usePizz ? 0.022 : 0.024, t + 0.008);
        env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        osc.connect(lp);

        if (!usePizz) {
          // 红木马林巴木片 3.98 倍特征泛音
          const wood = ctx.createOscillator();
          const gWood = ctx.createGain();
          wood.type = 'sine';
          wood.frequency.setValueAtTime(Math.min(ctx.sampleRate * 0.42, freq * 3.98), t);
          gWood.gain.setValueAtTime(0.18, t);
          gWood.gain.exponentialRampToValueAtTime(0.001, t + 0.048);
          wood.connect(gWood);
          gWood.connect(lp);
          wood.start(t);
          wood.stop(t + 0.06);
        }

        lp.connect(env);
        this._connectToBus(ctx, env, this._musicDirectorBus, panStart + (i - 1) * 0.16);

        osc.start(t);
        osc.stop(t + dur + 0.04);
      }
    }

    // theater：对话底下的轻盈温暖竖琴泛音微光
    _playTheaterHarmonicSwell(ctx) {
      const now = ctx.currentTime;
      const scale = this._getCurrentPentatonic();
      const freq = scale[Math.floor(Math.random() * Math.min(5, scale.length))];
      const dur = 2.6;

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.013, now + 0.65);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(env);
      this._connectToBus(ctx, env, this._musicDirectorBus, (Math.random() - 0.5) * 0.5);

      osc.start(now);
      osc.stop(now + dur + 0.06);
    }

    // ============ 2. 动森风多角色共振峰拟人声引擎 ============

    _resolveSpeaker(speakerId) {
      if (!speakerId) return null;
      const raw = String(speakerId).trim();
      const lower = raw.toLowerCase();
      if (SPEAKER_PROFILES[lower]) return lower;
      if (SPEAKER_ALIASES[lower]) return SPEAKER_ALIASES[lower];
      if (SPEAKER_ALIASES[raw]) return SPEAKER_ALIASES[raw];

      // 容错子串匹配（如“邮差少年 · 阿莫”、“店宠橘猫 · 麦芽”）
      const keys = Object.keys(SPEAKER_ALIASES);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (k.length >= 2 && (lower.includes(k) || raw.includes(k))) {
          return SPEAKER_ALIASES[k];
        }
      }
      return null;
    }

    _inferSpeakerFromPitch(pitch) {
      const p = Math.round(Number(pitch));
      if (!Number.isFinite(p)) return null;
      if (PITCH_TO_SPEAKER[p]) return PITCH_TO_SPEAKER[p];
      return null;
    }

    setActiveSpeaker(speakerId) {
      if (speakerId === null || speakerId === undefined || speakerId === '') {
        this._activeSpeaker = null;
        return null;
      }
      this._activeSpeaker = this._resolveSpeaker(speakerId);
      return this._activeSpeaker;
    }

    getActiveSpeaker() {
      return this._activeSpeaker;
    }

    getSpeakerProfiles() {
      return Object.keys(SPEAKER_PROFILES);
    }

    _detectProsody(char, punct) {
      const pStr = String(punct || '');
      const cStr = String(char || '');
      const probe = pStr || cStr;

      if (probe.includes('?') || probe.includes('？')) return 'question';
      if (probe.includes('!') || probe.includes('！')) return 'exclaim';
      if (
        probe.includes('…') ||
        probe.includes('...') ||
        probe.includes('~') ||
        probe.includes('～') ||
        probe.includes('—')
      ) {
        return 'trail';
      }
      return 'neutral';
    }

    _isSilentChar(char, punct) {
      if (punct) return false;
      if (char === undefined || char === null || char === '') return false;
      const s = String(char);
      if (/^\s+$/.test(s)) return true;
      // 普通停顿标点静默呼吸（保留 ? ! … ~ 的情感语调发声）
      if (/^[，,、。\.；;：:「」『』《》""''（）\(\)\[\]·]$/.test(s)) return true;
      return false;
    }

    playCharacterVoice(speakerId, char, charIdx = 0, punct = '') {
      if (!this._enabled) return false;
      const base = this._getBase();
      if (!base || base.muted || !base.ctx || base.ctx.state !== 'running') return false;
      if ((Number(base.sfxVolume) || 0) <= 0.0005) return false;
      if (this._isSilentChar(char, punct)) return true;

      // 防止逐帧极快连发导致共振峰叠音毛刺
      const nowMs = Date.now();
      if (nowMs - this._lastVoiceAt < 36) return true;
      this._lastVoiceAt = nowMs;

      const resolved = this._resolveSpeaker(speakerId) || this._activeSpeaker || 'milo';
      const prof = SPEAKER_PROFILES[resolved] || SPEAKER_PROFILES.milo;
      const prosody = this._detectProsody(char, punct);
      const idx = Math.abs(Math.floor(Number(charIdx) || 0));

      try {
        const ctx = base.ctx;
        if (prof.mode === 'malt') {
          this._synthMaltChirp(ctx, base, prof, idx, prosody);
        } else if (prof.mode === 'narrator') {
          this._synthNarratorTap(ctx, base, prof, idx, prosody);
        } else {
          this._synthFormantVoice(ctx, base, prof, char, idx, prosody);
        }
        return true;
      } catch (_) {
        return false;
      }
    }

    // 双共振峰（F1+F2 并联带通）+ 气声 + 颤音 + 标点语调合成器
    _synthFormantVoice(ctx, base, prof, char, idx, prosody) {
      const now = ctx.currentTime;
      const jitter = typeof base._organicJitter === 'function'
        ? base._organicJitter(`v_${prof.id}`, 0.042)
        : (0.97 + Math.random() * 0.06);

      const cadence = prof.cadence[idx % prof.cadence.length] || 1.0;
      let pitchMul = cadence * jitter;
      let dur = prof.dur;
      let vol = prof.gain;
      let breathScale = 1.0;
      let f2Boost = 1.0;
      let gStart = prof.glideStart;
      let gMid = prof.glideMid;
      let gEnd = prof.glideEnd;

      // 标点情感语调曲线
      if (prosody === 'question') {
        // 问句：柔和上挑尾音
        gStart = 0.94;
        gMid = 1.04;
        gEnd = 1.21;
        dur *= 1.18;
        f2Boost = 1.09;
      } else if (prosody === 'exclaim') {
        // 感叹句：轻快明亮上扬
        pitchMul *= 1.09;
        vol *= 1.14;
        f2Boost = 1.13;
        gStart = 1.05;
        gMid = 1.13;
        gEnd = 1.04;
      } else if (prosody === 'trail') {
        // 省略号/波浪号：温柔轻声气音尾落
        pitchMul *= 0.96;
        vol *= 0.58;
        breathScale = 1.65;
        dur *= 1.26;
        gStart = 1.00;
        gMid = 0.94;
        gEnd = 0.87;
      }

      const f0 = Math.max(105, Math.min(820, prof.basePitch * pitchMul));

      // 由字符哈希提取自然元音口型微偏，令连续对话听感灵动似真人轻语
      const code = char ? String(char).charCodeAt(0) : (idx * 7 + 3);
      const vowel = VOWEL_SHAPES[Math.abs(code + idx) % VOWEL_SHAPES.length];
      const f1Freq = Math.max(220, Math.min(1800, prof.f1 * (0.65 + 0.35 * vowel.f1)));
      const f2Freq = Math.max(600, Math.min(3600, prof.f2 * (0.65 + 0.35 * vowel.f2) * f2Boost));

      // 1) 主声带激励源（主波形 + 暖胸腔次波）
      const osc = ctx.createOscillator();
      osc.type = prof.wave || 'triangle';
      osc.frequency.setValueAtTime(f0 * gStart, now);
      osc.frequency.exponentialRampToValueAtTime(f0 * gMid, now + dur * 0.42);
      osc.frequency.exponentialRampToValueAtTime(Math.max(85, f0 * gEnd), now + dur);

      const sub = ctx.createOscillator();
      sub.type = prof.subWave || 'sine';
      sub.frequency.setValueAtTime(f0 * gStart, now);
      sub.frequency.exponentialRampToValueAtTime(Math.max(85, f0 * gEnd), now + dur);

      const gSub = ctx.createGain();
      gSub.gain.value = prof.subMix || 0.3;

      // 2) 柔和颤音 LFO
      if (prof.vibRate && prof.vibDepth) {
        const vib = ctx.createOscillator();
        const gVib = ctx.createGain();
        vib.type = 'sine';
        vib.frequency.value = prof.vibRate;
        gVib.gain.value = f0 * prof.vibDepth;
        vib.connect(gVib);
        gVib.connect(osc.frequency);
        gVib.connect(sub.frequency);
        vib.start(now);
        vib.stop(now + dur + 0.03);
      }

      // 激励源柔化低通（避免锯齿波泛音刺耳）
      const sourceMix = ctx.createGain();
      sourceMix.gain.value = 1.0;

      const preLp = ctx.createBiquadFilter();
      preLp.type = 'lowpass';
      preLp.frequency.value = prosody === 'trail' ? 1750 : 2850;
      preLp.Q.value = 0.65;

      osc.connect(preLp);
      sub.connect(gSub);
      gSub.connect(preLp);
      preLp.connect(sourceMix);

      // 3) 沙哑低沉微粒质感（布朗爷爷专属老派木屋暖嗓）
      let shapedSource = sourceMix;
      if (prof.gravelRate && prof.gravelDepth) {
        const gravelGain = ctx.createGain();
        gravelGain.gain.value = 1.0 - prof.gravelDepth * 0.45;
        const gOsc = ctx.createOscillator();
        const gDepth = ctx.createGain();
        gOsc.type = 'sine';
        gOsc.frequency.value = prof.gravelRate;
        gDepth.gain.value = prof.gravelDepth * 0.45;
        gOsc.connect(gDepth);
        gDepth.connect(gravelGain.gain);
        sourceMix.connect(gravelGain);
        shapedSource = gravelGain;
        gOsc.start(now);
        gOsc.stop(now + dur + 0.03);
      }

      // 4) 双共振峰并联声道滤波（F1 口腔体腔 + F2 明晰元音焦点）
      const f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.setValueAtTime(f1Freq, now);
      f1.frequency.linearRampToValueAtTime(f1Freq * (prosody === 'question' ? 1.08 : 0.96), now + dur);
      f1.Q.value = prof.q1 || 3.0;

      const f2 = ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.setValueAtTime(f2Freq, now);
      f2.frequency.linearRampToValueAtTime(f2Freq * (prosody === 'question' ? 1.12 : 0.95), now + dur);
      f2.Q.value = prof.q2 || 4.0;

      const gF1 = ctx.createGain();
      gF1.gain.value = 1.35;
      const gF2 = ctx.createGain();
      gF2.gain.value = (prof.f2Gain || 0.5) * 1.25;

      // 保留少量直通暖基音，防止窄带通导致音量偏薄
      const bodyKeep = ctx.createBiquadFilter();
      bodyKeep.type = 'lowpass';
      bodyKeep.frequency.value = Math.min(950, f0 * 2.2);
      const gBody = ctx.createGain();
      gBody.gain.value = 0.42;

      const formantSum = ctx.createGain();
      formantSum.gain.value = 1.0;

      shapedSource.connect(f1);
      f1.connect(gF1);
      gF1.connect(formantSum);

      shapedSource.connect(f2);
      f2.connect(gF2);
      gF2.connect(formantSum);

      shapedSource.connect(bodyKeep);
      bodyKeep.connect(gBody);
      gBody.connect(formantSum);

      // 5) 温柔气声层（露露/玛莎奶奶/省略号气音尤具温度）
      const breathLevel = (prof.breath || 0.08) * breathScale;
      if (breathLevel > 0.02) {
        const sr = ctx.sampleRate || 44100;
        const bLen = Math.max(256, Math.floor(sr * (dur + 0.015)));
        const bBuf = ctx.createBuffer(1, bLen, sr);
        const bData = bBuf.getChannelData(0);
        for (let i = 0; i < bLen; i++) {
          const p = i / bLen;
          bData[i] = (Math.random() * 2 - 1) * Math.sin(p * Math.PI);
        }
        const bSrc = ctx.createBufferSource();
        bSrc.buffer = bBuf;
        const bBp = ctx.createBiquadFilter();
        bBp.type = 'bandpass';
        bBp.frequency.value = Math.min(3200, f2Freq * 1.08);
        bBp.Q.value = 1.4;
        const gBreath = ctx.createGain();
        gBreath.gain.value = breathLevel * 0.55;
        bSrc.connect(bBp);
        bBp.connect(gBreath);
        gBreath.connect(formantSum);
        bSrc.start(now);
      }

      // 6) 丝滑音节包络并接入 SFX 母线
      const env = ctx.createGain();
      const atk = Math.min(dur * 0.35, prof.attack || 0.01);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(vol, now + atk);
      env.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * 0.65), now + dur * 0.62);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.016);

      formantSum.connect(env);
      const pan = (prof.pan || 0) + (Math.random() - 0.5) * 0.06;
      this._connectSfx(ctx, base, env, true, pan);

      osc.start(now);
      sub.start(now);
      osc.stop(now + dur + 0.028);
      sub.stop(now + dur + 0.028);
    }

    // 橘猫麦芽专属：音乐感「咕噜-咪呜」俏皮滑音！
    _synthMaltChirp(ctx, base, prof, idx, prosody, delaySec = 0) {
      const now = ctx.currentTime + (delaySec || 0);
      const cadence = prof.cadence[idx % prof.cadence.length] || 1.0;
      const baseF = prof.basePitch * cadence * (0.96 + Math.random() * 0.08);
      const dur = prosody === 'trail' ? 0.13 : prof.dur;

      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      osc.type = 'triangle';
      harm.type = 'sine';

      const endMul = prosody === 'question' ? 1.46 : (prosody === 'exclaim' ? 1.42 : 1.18);
      const peakMul = prosody === 'trail' ? 1.12 : 1.34;
      osc.frequency.setValueAtTime(baseF * 0.82, now);
      osc.frequency.exponentialRampToValueAtTime(baseF * peakMul, now + dur * 0.52);
      osc.frequency.exponentialRampToValueAtTime(baseF * endMul, now + dur);

      harm.frequency.setValueAtTime(baseF * 1.64, now);
      harm.frequency.exponentialRampToValueAtTime(baseF * peakMul * 2.0, now + dur * 0.52);
      harm.frequency.exponentialRampToValueAtTime(baseF * endMul * 2.0, now + dur);

      const gHarm = ctx.createGain();
      gHarm.gain.value = 0.24;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(prof.f1, now);
      bp.frequency.exponentialRampToValueAtTime(prof.f2 * 0.85, now + dur * 0.6);
      bp.Q.value = 2.1;

      // 28Hz 猫咪喉咙小颤音（轻咕噜颤振）
      const trill = ctx.createOscillator();
      const trillDepth = ctx.createGain();
      const trillGain = ctx.createGain();
      trill.type = 'sine';
      trill.frequency.value = 28;
      trillDepth.gain.value = 0.22;
      trillGain.gain.value = 0.78;
      trill.connect(trillDepth);
      trillDepth.connect(trillGain.gain);

      const vol = prof.gain * (prosody === 'trail' ? 0.62 : (prosody === 'exclaim' ? 1.15 : 1.0));
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(vol, now + 0.014);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.018);

      osc.connect(bp);
      harm.connect(gHarm);
      gHarm.connect(bp);
      bp.connect(trillGain);
      trillGain.connect(env);
      this._connectSfx(ctx, base, env, true, prof.pan + (Math.random() - 0.5) * 0.08);

      osc.start(now);
      harm.start(now);
      trill.start(now);
      osc.stop(now + dur + 0.03);
      harm.stop(now + dur + 0.03);
      trill.stop(now + dur + 0.03);
    }

    // 暖灯旁白专属：轻柔木质钢片琴 + 羊皮纸轻触
    _synthNarratorTap(ctx, base, prof, idx, prosody) {
      const now = ctx.currentTime;
      const scale = this._getCurrentPentatonic();
      const note = scale[idx % 5] * (prosody === 'question' ? 1.12 : (prosody === 'exclaim' ? 1.08 : 1.0));
      const vol = prof.gain * (prosody === 'trail' ? 0.58 : 1.0);
      const dur = prosody === 'trail' ? 0.11 : prof.dur;

      // 1) 轻柔木质钢片琴单音
      const osc = ctx.createOscillator();
      const over = ctx.createOscillator();
      osc.type = 'sine';
      over.type = 'sine';
      osc.frequency.setValueAtTime(note, now);
      over.frequency.setValueAtTime(note * 2.0, now);

      const gOver = ctx.createGain();
      gOver.gain.setValueAtTime(0.16, now);
      gOver.gain.exponentialRampToValueAtTime(0.001, now + 0.042);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(vol, now + 0.007);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(env);
      over.connect(gOver);
      gOver.connect(env);
      this._connectSfx(ctx, base, env, true, (Math.random() - 0.5) * 0.10);

      osc.start(now);
      over.start(now);
      osc.stop(now + dur + 0.02);
      over.stop(now + 0.055);

      // 2) 极轻手账羊皮纸羽笔轻触沙沙微声
      const sr = ctx.sampleRate || 44100;
      const pLen = Math.max(128, Math.floor(sr * 0.024));
      const pBuf = ctx.createBuffer(1, pLen, sr);
      const pData = pBuf.getChannelData(0);
      for (let i = 0; i < pLen; i++) {
        pData[i] = (Math.random() * 2 - 1) * Math.sin((i / pLen) * Math.PI) * Math.exp(-i / (sr * 0.009));
      }
      const pSrc = ctx.createBufferSource();
      pSrc.buffer = pBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1950;
      bp.Q.value = 1.2;
      const gPaper = ctx.createGain();
      gPaper.gain.value = prosody === 'trail' ? 0.022 : 0.036;
      pSrc.connect(bp);
      bp.connect(gPaper);
      this._connectSfx(ctx, base, gPaper, false, 0);
      pSrc.start(now);
    }

    // ============ 3. AAA 仪式、UI 与微缩场景拟真音效包 ============

    // 3.1 交付评分条滚动上升：晶莹马林巴 + 竖琴音阶轻叩
    playScoreTick(progress01 = 0) {
      const p = Math.max(0, Math.min(1, Number.isFinite(Number(progress01)) ? Number(progress01) : 0));
      const nowMs = Date.now();
      if (p < 0.99 && nowMs - this._lastScoreTickAt < 38) return false;
      this._lastScoreTickAt = nowMs;

      return this._runSfxReady((ctx, base) => {
        const now = ctx.currentTime;
        const ladder = SCALES.scoreLadder;
        const stepIdx = Math.min(ladder.length - 1, Math.floor(p * (ladder.length - 0.001)));
        const freq = ladder[stepIdx] * (0.992 + Math.random() * 0.016);
        const pan = -0.28 + p * 0.56;

        // 温润红木马林巴核心
        const body = ctx.createOscillator();
        const over = ctx.createOscillator();
        body.type = 'sine';
        over.type = 'sine';
        body.frequency.setValueAtTime(freq, now);
        over.frequency.setValueAtTime(Math.min(ctx.sampleRate * 0.43, freq * 3.98), now);

        const gOver = ctx.createGain();
        gOver.gain.setValueAtTime(0.18, now);
        gOver.gain.exponentialRampToValueAtTime(0.001, now + 0.038);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(Math.min(4600, freq * (2.6 + p * 1.8)), now);

        const env = ctx.createGain();
        const vol = 0.032 + p * 0.016;
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(vol, now + 0.006);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

        body.connect(lp);
        over.connect(gOver);
        gOver.connect(lp);
        lp.connect(env);
        this._connectSfx(ctx, base, env, true, pan);

        body.start(now);
        over.start(now);
        body.stop(now + 0.18);
        over.stop(now + 0.048);

        // 随分数攀升叠加晶莹竖琴/钢片琴泛音星点
        if (p >= 0.25) {
          const harp = ctx.createOscillator();
          const gHarp = ctx.createGain();
          harp.type = 'triangle';
          harp.frequency.setValueAtTime(Math.min(ctx.sampleRate * 0.42, freq * 2), now + 0.008);
          gHarp.gain.setValueAtTime(0.0001, now + 0.008);
          gHarp.gain.linearRampToValueAtTime(0.008 + p * 0.012, now + 0.016);
          gHarp.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
          harp.connect(gHarp);
          this._connectSfx(ctx, base, gHarp, true, pan * 0.85);
          harp.start(now + 0.008);
          harp.stop(now + 0.26);
        }
      });
    }

    // 3.2 火漆印章落印重击 + 等级专属华彩和弦（S 大九华彩 / A 暖大三和弦 / B 温柔治愈收束）
    playStampSlam(grade = 'A') {
      const g = String(grade || 'B').trim().toUpperCase();

      return this._runSfxReady((ctx, base) => {
        const now = ctx.currentTime;
        const sr = ctx.sampleRate || 44100;

        // 1) 实体火漆印章沉实压印低频冲击（0ms）
        const sub = ctx.createOscillator();
        const gSub = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(148, now);
        sub.frequency.exponentialRampToValueAtTime(46, now + 0.12);
        gSub.gain.setValueAtTime(0.0001, now);
        gSub.gain.linearRampToValueAtTime(0.18, now + 0.005);
        gSub.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
        sub.connect(gSub);
        this._connectSfx(ctx, base, gSub, false, 0);
        sub.start(now);
        sub.stop(now + 0.19);

        // 2) 木桌共振与粘土压实瞬态敲击
        const knock = ctx.createOscillator();
        const gKnock = ctx.createGain();
        knock.type = 'triangle';
        knock.frequency.setValueAtTime(310, now);
        knock.frequency.exponentialRampToValueAtTime(108, now + 0.036);
        gKnock.gain.setValueAtTime(0.0001, now);
        gKnock.gain.linearRampToValueAtTime(0.095, now + 0.003);
        gKnock.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);
        knock.connect(gKnock);
        this._connectSfx(ctx, base, gKnock, true, 0);
        knock.start(now);
        knock.stop(now + 0.06);

        // 3) 温热火漆封蜡压开质感短噪
        const wLen = Math.max(256, Math.floor(sr * 0.072));
        const wBuf = ctx.createBuffer(1, wLen, sr);
        const wData = wBuf.getChannelData(0);
        for (let i = 0; i < wLen; i++) {
          const t = i / wLen;
          wData[i] = (Math.random() * 2 - 1) * Math.exp(-t * 5.2) * Math.sin(Math.min(1, t * 7) * Math.PI * 0.5);
        }
        const waxSrc = ctx.createBufferSource();
        waxSrc.buffer = wBuf;
        const waxBp = ctx.createBiquadFilter();
        waxBp.type = 'bandpass';
        waxBp.frequency.setValueAtTime(1380, now);
        waxBp.frequency.exponentialRampToValueAtTime(390, now + 0.068);
        waxBp.Q.value = 1.1;
        const gWax = ctx.createGain();
        gWax.gain.value = 0.19;
        waxSrc.connect(waxBp);
        waxBp.connect(gWax);
        this._connectSfx(ctx, base, gWax, true, 0);
        waxSrc.start(now);

        // 4) 等级专属音乐花礼绽放（延迟 55ms 令印章落稳后再铺开光辉）
        if (g === 'S') {
          // S 级：丰润璀璨 Cmaj9 钢片琴 + 竖琴 + 柔毡钢琴全频光辉绽放
          this._playCeremonyPiano(ctx, base, 261.63, 1.85, 0.045, 0.045, -0.22);
          this._playCeremonyPiano(ctx, base, 392.00, 1.85, 0.036, 0.065, 0.22);
          const sArp = [523.25, 659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98];
          sArp.forEach((f, idx) => {
            const d = 0.055 + idx * 0.052;
            const pan = -0.42 + (idx / (sArp.length - 1)) * 0.84;
            this._playCeremonyHarp(ctx, base, f, 1.45, 0.040 - idx * 0.002, d, pan);
            if (idx >= 2) {
              this._playCeremonyCelesta(ctx, base, f * 1.5, 1.35, 0.019, d + 0.042, -pan * 0.65);
            }
          });
          this._playCeremonyCelesta(ctx, base, 2093.00, 1.45, 0.020, 0.44, -0.24);
          this._playCeremonyCelesta(ctx, base, 2349.32, 1.50, 0.016, 0.52, 0.26);
        } else if (g === 'A') {
          // A 级：温暖明亮大三和弦竖琴 + 钢片琴光环
          this._playCeremonyPiano(ctx, base, 261.63, 1.4, 0.036, 0.05, -0.16);
          const aArp = [523.25, 659.25, 783.99, 1046.50];
          aArp.forEach((f, idx) => {
            const d = 0.06 + idx * 0.064;
            const pan = -0.30 + (idx / (aArp.length - 1)) * 0.60;
            this._playCeremonyHarp(ctx, base, f, 1.15, 0.038 - idx * 0.002, d, pan);
          });
          this._playCeremonyCelesta(ctx, base, 1318.51, 1.1, 0.018, 0.28, 0.18);
          this._playCeremonyCelesta(ctx, base, 1567.98, 1.2, 0.015, 0.36, -0.18);
        } else {
          // B / 其他：温柔鼓舞暖木竖琴收束
          const bNotes = [392.00, 523.25, 659.25];
          bNotes.forEach((f, idx) => {
            this._playCeremonyHarp(ctx, base, f, 0.92, 0.032, 0.065 + idx * 0.085, -0.16 + idx * 0.16);
          });
          this._playCeremonyCelesta(ctx, base, 1046.50, 0.85, 0.013, 0.26, 0.08);
        }
      });
    }

    // 3.3 电影感转场丝绸/亚麻暖风拂过声
    playSceneWhoosh() {
      return this._runSfxReady((ctx, base) => {
        const now = ctx.currentTime;
        const dur = 0.54;
        const sr = ctx.sampleRate || 44100;
        const len = Math.max(512, Math.floor(sr * dur));
        const buf = ctx.createBuffer(2, len, sr);
        for (let ch = 0; ch < 2; ch++) {
          const data = buf.getChannelData(ch);
          let b0 = 0;
          let b1 = 0;
          for (let i = 0; i < len; i++) {
            const t = i / len;
            const w = Math.random() * 2 - 1;
            b0 = 0.985 * b0 + w * 0.08;
            b1 = 0.92 * b1 + w * 0.14;
            // 丝绸柔和弧线包络
            const env = Math.sin(t * Math.PI) * Math.pow(Math.sin(t * Math.PI), 0.45);
            data[i] = (b0 + b1) * env * 0.65;
          }
        }

        // 层 1：暖亚麻中频扫风
        const src = ctx.createBufferSource();
        src.buffer = buf;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(280, now);
        bp.frequency.exponentialRampToValueAtTime(1480, now + dur * 0.44);
        bp.frequency.exponentialRampToValueAtTime(420, now + dur);
        bp.Q.value = 1.12;

        const gMain = ctx.createGain();
        gMain.gain.setValueAtTime(0.0001, now);
        gMain.gain.linearRampToValueAtTime(0.16, now + dur * 0.36);
        gMain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        src.connect(bp);
        bp.connect(gMain);

        // 层 2：轻盈丝绸高频气息
        const silkHp = ctx.createBiquadFilter();
        silkHp.type = 'highpass';
        silkHp.frequency.value = 1650;
        const silkLp = ctx.createBiquadFilter();
        silkLp.type = 'lowpass';
        silkLp.frequency.value = 4400;
        const gSilk = ctx.createGain();
        gSilk.gain.setValueAtTime(0.0001, now);
        gSilk.gain.linearRampToValueAtTime(0.048, now + dur * 0.46);
        gSilk.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        src.connect(silkHp);
        silkHp.connect(silkLp);
        silkLp.connect(gSilk);

        if (typeof ctx.createStereoPanner === 'function') {
          const pan = ctx.createStereoPanner();
          pan.pan.setValueAtTime(-0.38, now);
          pan.pan.linearRampToValueAtTime(0.38, now + dur);
          gMain.connect(pan);
          gSilk.connect(pan);
          this._connectSfx(ctx, base, pan, true, 0);
        } else {
          this._connectSfx(ctx, base, gMain, true, 0);
          this._connectSfx(ctx, base, gSilk, true, 0);
        }
        src.start(now);

        // 层 3：极细微暖风铃谐波点亮转场
        this._playCeremonyCelesta(ctx, base, 783.99, 0.55, 0.009, 0.14, 0.18);
      });
    }

    // 3.4 胶片相机双段机械快门（拍照模式快照专用）
    playCameraShutter() {
      return this._runSfxReady((ctx, base) => {
        const now = ctx.currentTime;
        const sr = ctx.sampleRate || 44100;

        // 构造单段干脆机械快门脉冲
        const triggerLeaf = (offsetSec, fHigh, fLow, noiseFreq, amp, pan) => {
          const t = now + offsetSec;
          const nLen = Math.max(128, Math.floor(sr * 0.022));
          const nBuf = ctx.createBuffer(1, nLen, sr);
          const nData = nBuf.getChannelData(0);
          for (let i = 0; i < nLen; i++) {
            nData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.0045));
          }
          const nSrc = ctx.createBufferSource();
          nSrc.buffer = nBuf;
          const nHp = ctx.createBiquadFilter();
          nHp.type = 'bandpass';
          nHp.frequency.value = noiseFreq;
          nHp.Q.value = 1.6;
          const gNoise = ctx.createGain();
          gNoise.gain.value = amp * 1.45;
          nSrc.connect(nHp);
          nHp.connect(gNoise);
          this._connectSfx(ctx, base, gNoise, false, pan);
          nSrc.start(t);

          // 金属弹簧微叩
          const click = ctx.createOscillator();
          const gClick = ctx.createGain();
          click.type = 'triangle';
          click.frequency.setValueAtTime(fHigh, t);
          click.frequency.exponentialRampToValueAtTime(fLow, t + 0.018);
          gClick.gain.setValueAtTime(0.0001, t);
          gClick.gain.linearRampToValueAtTime(amp * 0.55, t + 0.002);
          gClick.gain.exponentialRampToValueAtTime(0.0001, t + 0.024);
          click.connect(gClick);
          this._connectSfx(ctx, base, gClick, true, pan);
          click.start(t);
          click.stop(t + 0.032);
        };

        // 第 1 响：反光板抬起 + 前帘开启（0ms）
        triggerLeaf(0, 1520, 360, 2950, 0.145, -0.04);
        // 第 2 响：后帘闭合干脆回弹（56ms）
        triggerLeaf(0.056, 1180, 270, 2350, 0.125, 0.06);

        // 第 3 响：胶片轻柔机械卷片微声（116ms）
        const tWind = now + 0.116;
        const wLen = Math.max(256, Math.floor(sr * 0.085));
        const wBuf = ctx.createBuffer(1, wLen, sr);
        const wData = wBuf.getChannelData(0);
        for (let i = 0; i < wLen; i++) {
          const p = i / wLen;
          const gear = 0.65 + 0.35 * Math.sin(p * Math.PI * 12);
          wData[i] = (Math.random() * 2 - 1) * Math.sin(p * Math.PI) * gear;
        }
        const wSrc = ctx.createBufferSource();
        wSrc.buffer = wBuf;
        const wBp = ctx.createBiquadFilter();
        wBp.type = 'bandpass';
        wBp.frequency.setValueAtTime(1680, tWind);
        wBp.frequency.linearRampToValueAtTime(2420, tWind + 0.082);
        wBp.Q.value = 2.4;
        const gWind = ctx.createGain();
        gWind.gain.value = 0.042;
        wSrc.connect(wBp);
        wBp.connect(gWind);
        this._connectSfx(ctx, base, gWind, false, 0.12);
        wSrc.start(tWind);
      });
    }

    // 3.5 店宠橘猫麦芽呼噜声（~26Hz 调幅暖共振咕噜 + 随连击 1-3 递增的精致黄铜项圈小铃铛）
    playCatPurr(comboLevel = 1) {
      const combo = Math.max(1, Math.min(3, Math.round(Number(comboLevel) || 1)));

      return this._runSfxReady((ctx, base) => {
        const now = ctx.currentTime;
        const dur = 0.78 + (combo - 1) * 0.18;
        const purrHz = 25.5 + (combo - 1) * 0.9; // 真实猫咪呼噜频率 ~25.5–27.3Hz

        // 1) 温暖胸腔呼噜载波（52Hz 三角波 + 78Hz 暖正弦 + 柔和喉咙毛绒粉噪）
        const carrier1 = ctx.createOscillator();
        const carrier2 = ctx.createOscillator();
        carrier1.type = 'triangle';
        carrier2.type = 'sine';
        carrier1.frequency.setValueAtTime(purrHz * 2.0, now);
        carrier2.frequency.setValueAtTime(purrHz * 3.0, now);

        const gC2 = ctx.createGain();
        gC2.gain.value = 0.42;

        const purrLp = ctx.createBiquadFilter();
        purrLp.type = 'lowpass';
        purrLp.frequency.value = 215;
        purrLp.Q.value = 1.05;

        const fuzzSrc = ctx.createBufferSource();
        fuzzSrc.buffer = this._createSeamlessNoise(ctx, 1.6, 'hearth', 41);
        const fuzzBp = ctx.createBiquadFilter();
        fuzzBp.type = 'bandpass';
        fuzzBp.frequency.value = 148;
        fuzzBp.Q.value = 1.65;
        const gFuzz = ctx.createGain();
        gFuzz.gain.value = 0.58;

        // 2) ~26Hz 调幅振颤（AM Modulator），塑造真实“咕噜噜噜”颗粒节奏
        const amGain = ctx.createGain();
        amGain.gain.value = 0.56;
        const amLfo = ctx.createOscillator();
        const amDepth = ctx.createGain();
        amLfo.type = 'sine';
        amLfo.frequency.setValueAtTime(purrHz, now);
        amDepth.gain.value = 0.42;
        amLfo.connect(amDepth);
        amDepth.connect(amGain.gain);

        // 3) 呼吸式双峰呼噜总包络
        const env = ctx.createGain();
        const peak = 0.088 + combo * 0.012;
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(peak, now + 0.16);
        env.gain.linearRampToValueAtTime(peak * 0.58, now + dur * 0.48);
        env.gain.linearRampToValueAtTime(peak * 0.94, now + dur * 0.70);
        env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        carrier1.connect(purrLp);
        carrier2.connect(gC2);
        gC2.connect(purrLp);
        fuzzSrc.connect(fuzzBp);
        fuzzBp.connect(gFuzz);
        gFuzz.connect(purrLp);

        purrLp.connect(amGain);
        amGain.connect(env);
        this._connectSfx(ctx, base, env, true, 0.22);

        carrier1.start(now);
        carrier2.start(now);
        fuzzSrc.start(now);
        amLfo.start(now);
        carrier1.stop(now + dur + 0.05);
        carrier2.stop(now + dur + 0.05);
        fuzzSrc.stop(now + dur + 0.05);
        amLfo.stop(now + dur + 0.05);

        // 4) 精致黄铜项圈小铃铛（随 combo 1 -> 2 -> 3 叠加欢快清脆铃声）
        const bellSequences = {
          1: [1318.51],
          2: [1318.51, 1567.98],
          3: [1318.51, 1567.98, 1975.53, 2637.02]
        };
        const notes = bellSequences[combo] || bellSequences[1];
        notes.forEach((f, idx) => {
          const t = now + 0.055 + idx * 0.075;
          const bOsc = ctx.createOscillator();
          const bPart = ctx.createOscillator();
          bOsc.type = 'sine';
          bPart.type = 'sine';
          bOsc.frequency.setValueAtTime(f, t);
          bPart.frequency.setValueAtTime(Math.min(ctx.sampleRate * 0.43, f * 2.74), t);

          const gPart = ctx.createGain();
          gPart.gain.setValueAtTime(0.22, t);
          gPart.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

          const gBell = ctx.createGain();
          gBell.gain.setValueAtTime(0.0001, t);
          gBell.gain.linearRampToValueAtTime(0.022 + combo * 0.004, t + 0.004);
          gBell.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);

          bOsc.connect(gBell);
          bPart.connect(gPart);
          gPart.connect(gBell);
          this._connectSfx(ctx, base, gBell, true, 0.24 + (idx % 2 === 0 ? -0.05 : 0.06));

          bOsc.start(t);
          bPart.start(t);
          bOsc.stop(t + 0.46);
          bPart.stop(t + 0.18);
        });

        // 3 阶满好感抚摸彩蛋：追加一声撒娇小咪呜滑音！
        if (combo >= 3) {
          this._synthMaltChirp(ctx, base, SPEAKER_PROFILES.malt, 3, 'exclaim', 0.14);
        }
      });
    }

    // 3.6 花束高和谐度 / 秘传花语共鸣：空灵金色和弦光晕绽放
    playHarmonyBloom() {
      return this._runSfxReady((ctx, base) => {
        const now = ctx.currentTime;

        // 1) 金色暖雾丝绒和弦垫音（C4 - G4 - D5 - E5）
        const padFreqs = [261.63, 392.00, 587.33, 659.25];
        const padLp = ctx.createBiquadFilter();
        padLp.type = 'lowpass';
        padLp.frequency.setValueAtTime(1150, now);
        padLp.frequency.exponentialRampToValueAtTime(2950, now + 0.55);
        padLp.frequency.exponentialRampToValueAtTime(1250, now + 2.05);
        this._connectSfx(ctx, base, padLp, true, 0);

        padFreqs.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          osc.type = 'sine';
          osc2.type = 'triangle';
          osc.frequency.setValueAtTime(f, now);
          osc2.frequency.setValueAtTime(f * 1.0022, now);

          const g2 = ctx.createGain();
          g2.gain.value = 0.22;

          const env = ctx.createGain();
          env.gain.setValueAtTime(0.0001, now);
          env.gain.linearRampToValueAtTime(0.022, now + 0.22);
          env.gain.exponentialRampToValueAtTime(0.0001, now + 2.15);

          osc.connect(env);
          osc2.connect(g2);
          g2.connect(env);
          this._connectToBus(ctx, env, padLp, idx % 2 === 0 ? -0.34 : 0.34);

          osc.start(now);
          osc2.start(now);
          osc.stop(now + 2.22);
          osc2.stop(now + 2.22);
        });

        // 2) 立体声竖琴金色涟漪琶音
        const ribbon = [523.25, 587.33, 659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98];
        ribbon.forEach((f, idx) => {
          const delay = 0.03 + idx * 0.044;
          const pan = -0.45 + (idx / (ribbon.length - 1)) * 0.90;
          this._playCeremonyHarp(ctx, base, f, 1.5, 0.030 - idx * 0.0014, delay, pan);
        });

        // 3) 顶部三颗星尘钢片琴光环
        this._playCeremonyCelesta(ctx, base, 1567.98, 1.55, 0.018, 0.26, -0.28);
        this._playCeremonyCelesta(ctx, base, 1975.53, 1.65, 0.016, 0.36, 0.28);
        this._playCeremonyCelesta(ctx, base, 2349.32, 1.75, 0.014, 0.46, 0.0);

        // 4) 轻柔金色花瓣星尘气息
        const sr = ctx.sampleRate || 44100;
        const sLen = Math.max(256, Math.floor(sr * 0.72));
        const sBuf = ctx.createBuffer(1, sLen, sr);
        const sData = sBuf.getChannelData(0);
        for (let i = 0; i < sLen; i++) {
          const t = i / sLen;
          sData[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI);
        }
        const sSrc = ctx.createBufferSource();
        sSrc.buffer = sBuf;
        const sBp = ctx.createBiquadFilter();
        sBp.type = 'bandpass';
        sBp.frequency.setValueAtTime(2800, now + 0.05);
        sBp.frequency.exponentialRampToValueAtTime(4800, now + 0.72);
        sBp.Q.value = 1.8;
        const gDust = ctx.createGain();
        gDust.gain.value = 0.022;
        sSrc.connect(sBp);
        sBp.connect(gDust);
        this._connectSfx(ctx, base, gDust, true, 0);
        sSrc.start(now + 0.05);
      });
    }

    // ============ 3.7 v9 精品花艺五把专职工具拟真音效包 ============

    _toolJitter(base, key, span = 0.05) {
      if (base && typeof base._organicJitter === 'function') {
        try {
          return base._organicJitter(key, span);
        } catch (_) {}
      }
      return 1 - span + Math.random() * span * 2;
    }

    _safeFreq(ctx, freq) {
      const nyq = ((ctx && ctx.sampleRate) || 44100) * 0.44;
      return Math.max(40, Math.min(nyq, freq));
    }

    // 3.7.1 重型木本枝剪：厚实木枝咬合脆断 + 低中频纤维断裂共鸣 (~260Hz & ~620Hz)
    playWoodySnap() {
      return this._runSfxReady((ctx, base) => {
        const now = ctx.currentTime;
        const sr = ctx.sampleRate || 44100;
        const pJit = this._toolJitter(base, 'woody_p', 0.05);
        const fJit = this._toolJitter(base, 'woody_f', 0.07);
        const pan = 0.06 + (Math.random() - 0.5) * 0.14;

        // 1) 厚实木质纤维咬碎瞬态噪声（前段咬入 + 14ms 处主断裂噼啪）
        const dur = 0.112;
        const len = Math.max(256, Math.floor(sr * dur));
        const buf = ctx.createBuffer(1, len, sr);
        const data = buf.getChannelData(0);
        let b0 = 0;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          const w = Math.random() * 2 - 1;
          b0 = 0.62 * b0 + w * 0.38;
          const bite = Math.exp(-t / 0.011) * 0.72;
          const crack = t >= 0.011 ? Math.exp(-(t - 0.011) / 0.019) * 1.15 : 0;
          const splinter = t >= 0.029 ? Math.exp(-(t - 0.029) / 0.024) * 0.42 * (0.65 + 0.35 * Math.sin(t * 920)) : 0;
          data[i] = (w * 0.58 + b0 * 0.62) * (bite + crack + splinter);
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(this._safeFreq(ctx, 1280 * fJit), now);
        bp.frequency.exponentialRampToValueAtTime(this._safeFreq(ctx, 760 * fJit), now + 0.088);
        bp.Q.value = 1.25;

        const woodPeak = ctx.createBiquadFilter();
        woodPeak.type = 'peaking';
        woodPeak.frequency.value = this._safeFreq(ctx, 620 * fJit);
        woodPeak.Q.value = 1.6;
        woodPeak.gain.value = 4.2;

        const gCrunch = ctx.createGain();
        gCrunch.gain.value = 0.27;

        src.connect(bp);
        bp.connect(woodPeak);
        woodPeak.connect(gCrunch);
        this._connectSfx(ctx, base, gCrunch, true, pan);
        src.start(now);

        // 2) 温暖低中频木质枝干共鸣 (~260Hz)
        const lowWood = ctx.createOscillator();
        const gLow = ctx.createGain();
        lowWood.type = 'triangle';
        lowWood.frequency.setValueAtTime(this._safeFreq(ctx, 268 * pJit), now + 0.004);
        lowWood.frequency.exponentialRampToValueAtTime(this._safeFreq(ctx, 168 * pJit), now + 0.072);
        const lpLow = ctx.createBiquadFilter();
        lpLow.type = 'lowpass';
        lpLow.frequency.value = this._safeFreq(ctx, 980 * fJit);
        gLow.gain.setValueAtTime(0.0001, now + 0.004);
        gLow.gain.linearRampToValueAtTime(0.115, now + 0.009);
        gLow.gain.exponentialRampToValueAtTime(0.0001, now + 0.086);
        lowWood.connect(lpLow);
        lpLow.connect(gLow);
        this._connectSfx(ctx, base, gLow, true, pan * 0.7);
        lowWood.start(now + 0.004);
        lowWood.stop(now + 0.095);

        // 3) 中频干脆木芯劈裂共鸣 (~620Hz)
        const midCrack = ctx.createOscillator();
        const gMid = ctx.createGain();
        midCrack.type = 'sine';
        midCrack.frequency.setValueAtTime(this._safeFreq(ctx, 625 * pJit), now + 0.010);
        midCrack.frequency.exponentialRampToValueAtTime(this._safeFreq(ctx, 370 * pJit), now + 0.056);
        gMid.gain.setValueAtTime(0.0001, now + 0.010);
        gMid.gain.linearRampToValueAtTime(0.068, now + 0.014);
        gMid.gain.exponentialRampToValueAtTime(0.0001, now + 0.062);
        midCrack.connect(gMid);
        this._connectSfx(ctx, base, gMid, true, pan + 0.04);
        midCrack.start(now + 0.010);
        midCrack.stop(now + 0.070);

        // 4) 重型弯刃枝剪闭合厚钢微叩
        const jawLen = Math.max(128, Math.floor(sr * 0.026));
        const jawBuf = ctx.createBuffer(1, jawLen, sr);
        const jawData = jawBuf.getChannelData(0);
        for (let i = 0; i < jawLen; i++) {
          jawData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.0065));
        }
        const jawSrc = ctx.createBufferSource();
        jawSrc.buffer = jawBuf;
        const jawBp = ctx.createBiquadFilter();
        jawBp.type = 'bandpass';
        jawBp.frequency.value = this._safeFreq(ctx, 2180 * fJit);
        jawBp.Q.value = 1.9;
        const gJaw = ctx.createGain();
        gJaw.gain.value = 0.088;
        jawSrc.connect(jawBp);
        jawBp.connect(gJaw);
        this._connectSfx(ctx, base, gJaw, false, pan + 0.06);
        jawSrc.start(now + 0.016);
      });
    }

    // 3.7.2 玫瑰去刺钳：利落顺茎下行刮擦 (1800Hz -> 950Hz / 160ms) + 3 声干脆小刺弹落
    playThornStrip() {
      return this._runSfxReady((ctx, base) => {
        const now = ctx.currentTime;
        const sr = ctx.sampleRate || 44100;
        const pJit = this._toolJitter(base, 'thorn_p', 0.05);
        const fJit = this._toolJitter(base, 'thorn_f', 0.06);

        // 1) 顺茎下行刮擦带通滑频噪声（160ms）
        const dur = 0.168;
        const len = Math.max(256, Math.floor(sr * dur));
        const buf = ctx.createBuffer(1, len, sr);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const p = i / len;
          const attack = Math.min(1, p / 0.10);
          const release = Math.min(1, (1 - p) / 0.16);
          const grain = 0.78 + 0.22 * Math.sin(p * Math.PI * 19);
          data[i] = (Math.random() * 2 - 1) * attack * release * grain;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(this._safeFreq(ctx, 1820 * fJit), now);
        bp.frequency.exponentialRampToValueAtTime(this._safeFreq(ctx, 945 * fJit), now + 0.16);
        bp.Q.value = 2.15;

        const gScrape = ctx.createGain();
        gScrape.gain.setValueAtTime(0.0001, now);
        gScrape.gain.linearRampToValueAtTime(0.185, now + 0.018);
        gScrape.gain.setValueAtTime(0.175, now + 0.125);
        gScrape.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        src.connect(bp);
        bp.connect(gScrape);

        if (typeof ctx.createStereoPanner === 'function') {
          const pan = ctx.createStereoPanner();
          pan.pan.setValueAtTime(-0.12, now);
          pan.pan.linearRampToValueAtTime(0.14, now + 0.16);
          gScrape.connect(pan);
          this._connectSfx(ctx, base, pan, true, 0);
        } else {
          this._connectSfx(ctx, base, gScrape, true, 0);
        }
        src.start(now);

        // 2) 3 声清脆干爽玫瑰小刺弹飞轻叩（模拟逐节除刺）
        const flickOffsets = [0.026, 0.076, 0.124];
        flickOffsets.forEach((off, idx) => {
          const t = now + off + (Math.random() - 0.5) * 0.006;
          const panTick = -0.10 + idx * 0.12;
          const fStart = this._safeFreq(ctx, (1580 - idx * 140) * pJit);
          const fEnd = this._safeFreq(ctx, (760 - idx * 65) * pJit);

          // 短促木刺弹响
          const osc = ctx.createOscillator();
          const gOsc = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(fStart, t);
          osc.frequency.exponentialRampToValueAtTime(fEnd, t + 0.014);
          gOsc.gain.setValueAtTime(0.0001, t);
          gOsc.gain.linearRampToValueAtTime(0.044 - idx * 0.004, t + 0.002);
          gOsc.gain.exponentialRampToValueAtTime(0.0001, t + 0.016);
          osc.connect(gOsc);
          this._connectSfx(ctx, base, gOsc, false, panTick);
          osc.start(t);
          osc.stop(t + 0.022);

          // 干脆刺尖轻弹瞬态噪声
          const tLen = Math.max(96, Math.floor(sr * 0.013));
          const tBuf = ctx.createBuffer(1, tLen, sr);
          const tData = tBuf.getChannelData(0);
          for (let i = 0; i < tLen; i++) {
            tData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.0032));
          }
          const tSrc = ctx.createBufferSource();
          tSrc.buffer = tBuf;
          const tBp = ctx.createBiquadFilter();
          tBp.type = 'bandpass';
          tBp.frequency.value = this._safeFreq(ctx, (3450 - idx * 240) * fJit);
          tBp.Q.value = 2.6;
          const gTick = ctx.createGain();
          gTick.gain.value = 0.095 - idx * 0.01;
          tSrc.connect(tBp);
          tBp.connect(gTick);
          this._connectSfx(ctx, base, gTick, true, panTick);
          tSrc.start(t);
        });
      });
    }

    // 3.7.3 长刃包装纸剪：干爽长刃纤维裁纸滑声 (190ms) + 利落精钢合刃清脆尾响
    playPaperCut() {
      return this._runSfxReady((ctx, base) => {
        const now = ctx.currentTime;
        const sr = ctx.sampleRate || 44100;
        const pJit = this._toolJitter(base, 'papercut_p', 0.045);
        const fJit = this._toolJitter(base, 'papercut_f', 0.065);

        // 1) 190ms 干爽纤维纸张匀速裁开滑声
        const dur = 0.192;
        const len = Math.max(256, Math.floor(sr * dur));
        const buf = ctx.createBuffer(1, len, sr);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const p = i / len;
          const env = Math.min(1, p / 0.08) * Math.min(1, (1 - p) / 0.12);
          const fiber = 0.80 + 0.20 * Math.sin(p * Math.PI * 27) * Math.cos(p * Math.PI * 11);
          data[i] = (Math.random() * 2 - 1) * env * fiber;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;

        // 干脆纸张高频纤维边（高通 + 柔切天花板，清脆不刺耳）
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(this._safeFreq(ctx, 2750 * fJit), now);
        hp.frequency.linearRampToValueAtTime(this._safeFreq(ctx, 3550 * fJit), now + 0.185);
        const lpCap = ctx.createBiquadFilter();
        lpCap.type = 'lowpass';
        lpCap.frequency.value = this._safeFreq(ctx, 7600);
        const gHi = ctx.createGain();
        gHi.gain.value = 0.145;

        // 中高频纸体脆响带通
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(this._safeFreq(ctx, 1880 * fJit), now);
        bp.frequency.linearRampToValueAtTime(this._safeFreq(ctx, 2460 * fJit), now + 0.185);
        bp.Q.value = 1.5;
        const gMid = ctx.createGain();
        gMid.gain.value = 0.125;

        src.connect(hp);
        hp.connect(lpCap);
        lpCap.connect(gHi);
        src.connect(bp);
        bp.connect(gMid);

        if (typeof ctx.createStereoPanner === 'function') {
          const pan = ctx.createStereoPanner();
          pan.pan.setValueAtTime(-0.14, now);
          pan.pan.linearRampToValueAtTime(0.16, now + dur);
          gHi.connect(pan);
          gMid.connect(pan);
          this._connectSfx(ctx, base, pan, true, 0);
        } else {
          this._connectSfx(ctx, base, gHi, true, 0.04);
          this._connectSfx(ctx, base, gMid, true, 0.04);
        }
        src.start(now);

        // 2) 长刃末端合拢利落精钢一「咔」（174ms 处收尾）
        const tClose = now + 0.174;
        const sLen = Math.max(96, Math.floor(sr * 0.022));
        const sBuf = ctx.createBuffer(1, sLen, sr);
        const sData = sBuf.getChannelData(0);
        for (let i = 0; i < sLen; i++) {
          sData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.0042));
        }
        const sSrc = ctx.createBufferSource();
        sSrc.buffer = sBuf;
        const sBp = ctx.createBiquadFilter();
        sBp.type = 'bandpass';
        sBp.frequency.value = this._safeFreq(ctx, 4150 * fJit);
        sBp.Q.value = 2.4;
        const gSnick = ctx.createGain();
        gSnick.gain.value = 0.125;
        sSrc.connect(sBp);
        sBp.connect(gSnick);
        this._connectSfx(ctx, base, gSnick, false, 0.14);
        sSrc.start(tClose);

        // 细微精钢刃尖谐波轻鸣
        const ring = ctx.createOscillator();
        const gRing = ctx.createGain();
        ring.type = 'sine';
        ring.frequency.setValueAtTime(this._safeFreq(ctx, 2760 * pJit), tClose);
        ring.frequency.exponentialRampToValueAtTime(this._safeFreq(ctx, 2480 * pJit), tClose + 0.052);
        gRing.gain.setValueAtTime(0.0001, tClose);
        gRing.gain.linearRampToValueAtTime(0.021, tClose + 0.002);
        gRing.gain.exponentialRampToValueAtTime(0.0001, tClose + 0.058);
        ring.connect(gRing);
        this._connectSfx(ctx, base, gRing, true, 0.14);
        ring.start(tClose);
        ring.stop(tClose + 0.065);
      });
    }

    // 3.7.4 鹤形丝带布剪：轻柔丝绸窄带剪布私语 + 精致细钢刃尖轻吻
    playRibbonSnip() {
      return this._runSfxReady((ctx, base) => {
        const now = ctx.currentTime;
        const sr = ctx.sampleRate || 44100;
        const pJit = this._toolJitter(base, 'ribbon_p', 0.045);
        const fJit = this._toolJitter(base, 'ribbon_f', 0.06);
        const pan = 0.05 + (Math.random() - 0.5) * 0.12;

        // 1) 轻柔丝滑软织物剪开窄带私语（115ms）
        const dur = 0.115;
        const len = Math.max(256, Math.floor(sr * dur));
        const buf = ctx.createBuffer(1, len, sr);
        const data = buf.getChannelData(0);
        let smooth = 0;
        for (let i = 0; i < len; i++) {
          const p = i / len;
          const w = Math.random() * 2 - 1;
          smooth = 0.55 * smooth + w * 0.45;
          const bell = Math.pow(Math.sin(p * Math.PI), 0.85);
          data[i] = smooth * bell;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(this._safeFreq(ctx, 3120 * fJit), now);
        bp.frequency.exponentialRampToValueAtTime(this._safeFreq(ctx, 2380 * fJit), now + dur);
        bp.Q.value = 2.85;

        const lpSoft = ctx.createBiquadFilter();
        lpSoft.type = 'lowpass';
        lpSoft.frequency.value = this._safeFreq(ctx, 5200);

        const gWhisper = ctx.createGain();
        gWhisper.gain.setValueAtTime(0.0001, now);
        gWhisper.gain.linearRampToValueAtTime(0.115, now + 0.018);
        gWhisper.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        src.connect(bp);
        bp.connect(lpSoft);
        lpSoft.connect(gWhisper);
        this._connectSfx(ctx, base, gWhisper, true, pan);
        src.start(now);

        // 2) 鹤形细钢剪尖优雅轻吻闭合（68ms 处）
        const tClick = now + 0.068;
        const cLen = Math.max(64, Math.floor(sr * 0.013));
        const cBuf = ctx.createBuffer(1, cLen, sr);
        const cData = cBuf.getChannelData(0);
        for (let i = 0; i < cLen; i++) {
          cData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.0028));
        }
        const cSrc = ctx.createBufferSource();
        cSrc.buffer = cBuf;
        const cBp = ctx.createBiquadFilter();
        cBp.type = 'bandpass';
        cBp.frequency.value = this._safeFreq(ctx, 4650 * fJit);
        cBp.Q.value = 3.2;
        const gClick = ctx.createGain();
        gClick.gain.value = 0.058;
        cSrc.connect(cBp);
        cBp.connect(gClick);
        this._connectSfx(ctx, base, gClick, false, pan + 0.05);
        cSrc.start(tClick);

        // 极轻晶莹精钢尾光
        const glint = ctx.createOscillator();
        const gGlint = ctx.createGain();
        glint.type = 'sine';
        glint.frequency.setValueAtTime(this._safeFreq(ctx, 3136 * pJit), tClick);
        gGlint.gain.setValueAtTime(0.0001, tClick);
        gGlint.gain.linearRampToValueAtTime(0.015, tClick + 0.002);
        gGlint.gain.exponentialRampToValueAtTime(0.0001, tClick + 0.048);
        glint.connect(gGlint);
        this._connectSfx(ctx, base, gGlint, true, pan + 0.06);
        glint.start(tClick);
        glint.stop(tClick + 0.055);
      });
    }

    // 3.7.5 外婆花艺小贴士弹出：温暖俏皮双声原木轻叩 / 柔和红木马林巴双滑音（绝非刺耳错误蜂鸣）
    playToolMismatch() {
      return this._runSfxReady((ctx, base) => {
        const now = ctx.currentTime;
        const pJit = this._toolJitter(base, 'mismatch_p', 0.03);

        // 温暖双拍轻叩（G4 -> E4 柔和下行大二度/小三度，如外婆轻敲原木桌微笑提醒）
        const hits = [
          { offset: 0, freq: 392.00 * pJit, knockFreq: 220 * pJit, dur: 0.17, vol: 0.058, pan: -0.10 },
          { offset: 0.105, freq: 329.63 * pJit, knockFreq: 188 * pJit, dur: 0.23, vol: 0.052, pan: 0.10 }
        ];

        hits.forEach((h) => {
          const t = now + h.offset;

          // 1) 圆润红木马林巴主音 + 3.98 倍温暖木片泛音
          const body = ctx.createOscillator();
          const over = ctx.createOscillator();
          body.type = 'sine';
          over.type = 'sine';
          body.frequency.setValueAtTime(this._safeFreq(ctx, h.freq * 1.015), t);
          body.frequency.exponentialRampToValueAtTime(this._safeFreq(ctx, h.freq), t + 0.025);
          over.frequency.setValueAtTime(this._safeFreq(ctx, h.freq * 3.98), t);

          const gOver = ctx.createGain();
          gOver.gain.setValueAtTime(0.14, t);
          gOver.gain.exponentialRampToValueAtTime(0.0008, t + 0.036);

          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(this._safeFreq(ctx, 1480), t);
          lp.frequency.exponentialRampToValueAtTime(this._safeFreq(ctx, 640), t + h.dur * 0.85);

          const env = ctx.createGain();
          env.gain.setValueAtTime(0.0001, t);
          env.gain.linearRampToValueAtTime(h.vol, t + 0.007);
          env.gain.exponentialRampToValueAtTime(0.0001, t + h.dur);

          body.connect(lp);
          over.connect(gOver);
          gOver.connect(lp);
          lp.connect(env);
          this._connectSfx(ctx, base, env, true, h.pan);

          body.start(t);
          over.start(t);
          body.stop(t + h.dur + 0.025);
          over.stop(t + 0.045);

          // 2) 柔和橡木桌面轻叩底触（温暖实木质感）
          const knock = ctx.createOscillator();
          const gKnock = ctx.createGain();
          knock.type = 'triangle';
          knock.frequency.setValueAtTime(this._safeFreq(ctx, h.knockFreq), t);
          knock.frequency.exponentialRampToValueAtTime(this._safeFreq(ctx, h.knockFreq * 0.58), t + 0.028);
          gKnock.gain.setValueAtTime(0.0001, t);
          gKnock.gain.linearRampToValueAtTime(0.036, t + 0.003);
          gKnock.gain.exponentialRampToValueAtTime(0.0001, t + 0.034);
          knock.connect(gKnock);
          this._connectSfx(ctx, base, gKnock, false, h.pan * 0.6);
          knock.start(t);
          knock.stop(t + 0.042);
        });
      });
    }

    // 内部仪式乐器辅助（独立且与 ClayAudio 音色审美统一）
    _playCeremonyPiano(ctx, base, freq, dur, vol, delay, pan) {
      const t = ctx.currentTime + (delay || 0);
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = 'sine';
      o2.type = 'triangle';
      o1.frequency.setValueAtTime(freq, t);
      o2.frequency.setValueAtTime(freq * 2, t);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.14, t);
      g2.gain.exponentialRampToValueAtTime(0.006, t + dur * 0.45);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(2600, freq * 4.0), t);
      lp.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.3), t + dur * 0.75);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(vol, t + 0.018);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      o1.connect(lp);
      o2.connect(g2);
      g2.connect(lp);
      lp.connect(env);
      this._connectSfx(ctx, base, env, true, pan || 0);

      o1.start(t);
      o2.start(t);
      o1.stop(t + dur + 0.05);
      o2.stop(t + dur + 0.05);
    }

    _playCeremonyHarp(ctx, base, freq, dur, vol, delay, pan) {
      const t = ctx.currentTime + (delay || 0);
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = 'triangle';
      o2.type = 'sine';
      o1.frequency.setValueAtTime(freq, t);
      o2.frequency.setValueAtTime(Math.min(ctx.sampleRate * 0.43, freq * 2), t);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.20, t);
      g2.gain.exponentialRampToValueAtTime(0.005, t + 0.24);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(4400, freq * 4.6), t);
      lp.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 1.35), t + dur * 0.65);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(Math.max(0.0004, vol), t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      o1.connect(lp);
      o2.connect(g2);
      g2.connect(lp);
      lp.connect(env);
      this._connectSfx(ctx, base, env, true, pan || 0);

      o1.start(t);
      o2.start(t);
      o1.stop(t + dur + 0.05);
      o2.stop(t + dur + 0.05);
    }

    _playCeremonyCelesta(ctx, base, freq, dur, vol, delay, pan) {
      const t = ctx.currentTime + (delay || 0);
      const safeFreq = Math.min(ctx.sampleRate * 0.42, freq);
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = 'sine';
      o2.type = 'sine';
      o1.frequency.setValueAtTime(safeFreq, t);
      o2.frequency.setValueAtTime(Math.min(ctx.sampleRate * 0.44, safeFreq * 3.005), t);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.11, t);
      g2.gain.exponentialRampToValueAtTime(0.0008, t + 0.22);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(Math.max(0.0004, vol), t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      o1.connect(env);
      o2.connect(g2);
      g2.connect(env);
      this._connectSfx(ctx, base, env, true, pan || 0);

      o1.start(t);
      o2.start(t);
      o1.stop(t + dur + 0.05);
      o2.stop(t + dur + 0.05);
    }

    // ============ 4. 开关与设置面板滑块同步 ============

    setEnabled(bool) {
      const next = Boolean(bool);
      this._enabled = next;

      try {
        if (!next) {
          this._clearAccentTimer();
        } else {
          this._getBase();
          this._ensureGraph();
          this._scheduleNextAccent(1800);
        }
        this.syncVolumes();
        this._applySceneMix(false);
      } catch (_) {}

      return this._enabled;
    }

    isEnabled() {
      return this._enabled;
    }

    syncVolumes() {
      try {
        const base = this._getBase();
        const ctx = this._getCtx();
        if (!base || !ctx) return;
        this._ensureGraph();

        const now = ctx.currentTime;
        if (this._ambDirectorBus) {
          const targetAmb = this._shouldPlayAmbience(base) ? 1.0 : 0.0001;
          this._ambDirectorBus.gain.cancelScheduledValues(now);
          this._ambDirectorBus.gain.setTargetAtTime(targetAmb, now, 0.14);
        }
        if (this._musicDirectorBus) {
          const targetMus = this._shouldPlayMusic(base) ? 1.0 : 0.0001;
          this._musicDirectorBus.gain.cancelScheduledValues(now);
          this._musicDirectorBus.gain.setTargetAtTime(targetMus, now, 0.14);
        }

        // 若静音或关闭则平缓静音持续层，否则维持当前场景混音与和弦调性
        this._applySceneMix(false);
      } catch (_) {}
    }

    dispose() {
      this._clearAccentTimer();
      try {
        this._stopHandles.forEach((n) => {
          try {
            if (n && typeof n.stop === 'function') n.stop();
          } catch (_) {}
        });
      } catch (_) {}
      this._stopHandles = [];
      this._theaterPadOscs = [];
      this._layers = Object.create(null);
      this._graphCtx = null;
      this._ambDirectorBus = null;
      this._musicDirectorBus = null;
    }
  }

  global.ClayAudioDirector = new ClayAudioDirectorEngine();
})(window);
