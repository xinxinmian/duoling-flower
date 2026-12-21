// src/audio.js — 《多灵球的花店》工作室级吉卜力/动森风声学母线、多段治愈系 BGM、动态晴雨暮风环境音与手工拟真 ASMR 音效引擎

(function (global) {
  'use strict';

  class ClayAtelierAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.dryBus = null;
      this.reverbBus = null;
      this.bgmGain = null;
      this.sfxDryBus = null;
      this.sfxReverbBus = null;
      this.ambGain = null;
      this.muted = false;
      this.bgmVolume = 0.75;
      this.sfxVolume = 0.85;
      this.ambienceEnabled = true;
      this.bgmTrack = 'waltz';
      this._lastHoverAt = 0;
      this.bgmTimer = null;
      this.birdTimer = null;
      this.step = 0;
      this.weatherMode = 'sunny'; // 'sunny' | 'rain' | 'sunset' | 'breeze'
      this.rainGain = null;
      this.rainNode = null;

      // 新增温暖木屋声学母线与自然风声/微扰内部状态
      this.breezeGain = null;
      this.breezeNode = null;
      this.breezeFilter = null;
      this.breezeLfo = null;
      this.roomWarmShelf = null;
      this.masterLimiter = null;
      this._jitterMemory = Object.create(null);
      this._stemComboIdx = 0;
      this._lastStemAt = 0;
      this._coinBurstIdx = 0;
      this._lastCoinAt = 0;
    }

    init() {
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          this.ctx = new AC();

          // 1) 温暖木屋母线均衡链：去超低闷轰 + 240Hz 木质暖体 + 4.2kHz 丝绒高频柔切（绝不尖锐刺耳）
          const subHp = this.ctx.createBiquadFilter();
          subHp.type = 'highpass';
          subHp.frequency.value = 34;
          subHp.Q.value = 0.7;

          const bodyWarmth = this.ctx.createBiquadFilter();
          bodyWarmth.type = 'peaking';
          bodyWarmth.frequency.value = 240;
          bodyWarmth.Q.value = 0.75;
          bodyWarmth.gain.value = 1.6;

          const warmShelf = this.ctx.createBiquadFilter();
          warmShelf.type = 'highshelf';
          warmShelf.frequency.value = 4200;
          warmShelf.gain.value = -2.8;
          this.roomWarmShelf = warmShelf;

          // 2) 双级动态塑形：柔和粘合压缩器 + 透明防削波砖墙限幅器，多声部叠音永不破音
          const glueComp = this.ctx.createDynamicsCompressor();
          glueComp.threshold.value = -18;
          glueComp.knee.value = 20;
          glueComp.ratio.value = 2.6;
          glueComp.attack.value = 0.018;
          glueComp.release.value = 0.24;

          const limiter = this.ctx.createDynamicsCompressor();
          limiter.threshold.value = -3.0;
          limiter.knee.value = 4;
          limiter.ratio.value = 12;
          limiter.attack.value = 0.003;
          limiter.release.value = 0.09;
          this.masterLimiter = limiter;

          this.master = this.ctx.createGain();
          this.master.gain.value = this.muted ? 0 : 0.88;

          this.dryBus = this.ctx.createGain();
          this.dryBus.gain.value = 0.74;

          // 3) 2.5 秒阳光木屋立体声脉冲混响（含木墙早期反射 + 16ms 预延迟 + 温暖尾韵高低通）
          const preDelay = this.ctx.createDelay(0.1);
          preDelay.delayTime.value = 0.016;

          const convolver = this.ctx.createConvolver();
          convolver.buffer = this._buildWarmReverbImpulse(2.5, 2.75);

          const revHp = this.ctx.createBiquadFilter();
          revHp.type = 'highpass';
          revHp.frequency.value = 145;
          revHp.Q.value = 0.65;

          const revLp = this.ctx.createBiquadFilter();
          revLp.type = 'lowpass';
          revLp.frequency.value = 2650;

          this.reverbBus = this.ctx.createGain();
          this.reverbBus.gain.value = 0.44;

          this.bgmGain = this.ctx.createGain();
          this.bgmGain.gain.value = this.bgmVolume * 1.15;

          this.sfxDryBus = this.ctx.createGain();
          this.sfxDryBus.gain.value = this.sfxVolume;

          this.sfxReverbBus = this.ctx.createGain();
          this.sfxReverbBus.gain.value = this.sfxVolume;

          this.ambGain = this.ctx.createGain();
          this.ambGain.gain.value = this.ambienceEnabled ? 0.65 : 0.0001;

          const ambRevSend = this.ctx.createGain();
          ambRevSend.gain.value = 0.16;

          // 路由拓扑：Dry / Reverb / Ambience -> 暖色均衡链 -> 粘合压缩 -> 安全限幅 -> Master -> Destination
          this.dryBus.connect(subHp);

          this.reverbBus.connect(preDelay);
          preDelay.connect(convolver);
          convolver.connect(revHp);
          revHp.connect(revLp);
          revLp.connect(subHp);

          this.bgmGain.connect(this.dryBus);
          this.bgmGain.connect(this.reverbBus);

          this.sfxDryBus.connect(this.dryBus);
          this.sfxReverbBus.connect(this.reverbBus);

          this.ambGain.connect(subHp);
          this.ambGain.connect(ambRevSend);
          ambRevSend.connect(this.reverbBus);

          subHp.connect(bodyWarmth);
          bodyWarmth.connect(warmShelf);
          warmShelf.connect(glueComp);
          glueComp.connect(limiter);
          limiter.connect(this.master);
          this.master.connect(this.ctx.destination);

          this._initRainBed();
          this._initBreezeBed();
        }
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        this.startBgm();
        this.setWeatherAmbience(this.weatherMode);
      } catch (_) {}
    }

    // 生成真实木质花房立体声混响 IR（早期墙面反射 + 渐暗温暖雪松尾韵，零外部音频依赖）
    _buildWarmReverbImpulse(seconds, decay) {
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * seconds);
      const buf = this.ctx.createBuffer(2, len, sr);
      // 模拟木屋左右墙面与天花板柔和早期反射时间点（秒）
      const earlyTaps = [
        [0.011, 0.34, 0.24],
        [0.019, 0.22, 0.31],
        [0.029, 0.25, 0.19],
        [0.043, 0.16, 0.21],
        [0.061, 0.13, 0.14]
      ];

      for (let ch = 0; ch < 2; ch++) {
        const data = buf.getChannelData(ch);
        let lp = 0;
        let lp2 = 0;
        for (let i = 0; i < len; i++) {
          const t = i / len;
          // 平滑起振 + 随时间渐暗的空气吸收滤波（尾韵愈发温润不发散）
          const env = Math.pow(1 - t, decay) * (1 - Math.exp(-i / (sr * 0.022)));
          const white = Math.random() * 2 - 1;
          const alpha = 0.24 - 0.12 * t; // 前亮后暖
          lp = lp * (1 - alpha) + white * alpha;
          lp2 = lp2 * 0.72 + lp * 0.28;
          data[i] = lp2 * env * 0.72;
        }
        // 叠加离散木墙早期反射微晕
        for (let k = 0; k < earlyTaps.length; k++) {
          const tapIdx = Math.floor(earlyTaps[k][0] * sr) + (ch === 1 ? Math.floor(0.0017 * sr) : 0);
          const amp = earlyTaps[k][ch + 1] * 0.22;
          if (tapIdx > 2 && tapIdx < len - 4) {
            data[tapIdx - 1] += amp * 0.35;
            data[tapIdx] += amp;
            data[tapIdx + 1] += amp * 0.55;
            data[tapIdx + 2] += amp * 0.2;
          }
        }
      }
      return buf;
    }

    // 平滑无缝循环立体声噪声缓冲构造器（消除循环接缝咔哒声）
    _createSeamlessPinkBuffer(seconds, profile = 'rain') {
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * seconds);
      const fadeLen = Math.min(Math.floor(sr * 0.18), Math.floor(len * 0.15));
      const buf = this.ctx.createBuffer(2, len, sr);
      for (let ch = 0; ch < 2; ch++) {
        const rawLen = len + fadeLen;
        const raw = new Float32Array(rawLen);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0;
        for (let i = 0; i < rawLen; i++) {
          const w = Math.random() * 2 - 1;
          if (profile === 'breeze') {
            b0 = 0.9975 * b0 + w * 0.038;
            b1 = 0.988 * b1 + w * 0.062;
            b2 = 0.955 * b2 + w * 0.082;
            b3 = 0.85 * b3 + w * 0.04;
            raw[i] = (b0 + b1 + b2 + b3) * 0.34;
          } else {
            b0 = 0.996 * b0 + w * 0.055;
            b1 = 0.985 * b1 + w * 0.085;
            b2 = 0.94 * b2 + w * 0.135;
            raw[i] = (b0 + b1 + b2) * 0.35;
          }
        }
        const d = buf.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          if (i < fadeLen) {
            const k = i / fadeLen;
            // 等功率正余弦交叉淡变无缝首尾衔接
            const wIn = Math.sin(k * Math.PI * 0.5);
            const wOut = Math.cos(k * Math.PI * 0.5);
            d[i] = raw[i] * wIn + raw[len + i] * wOut;
          } else {
            d[i] = raw[i];
          }
        }
      }
      return buf;
    }

    // 窗外细雨立体声柔和白噪（平时静音，切入细雨天气时丝滑淡入！）
    _initRainBed() {
      if (!this.ctx || this.rainNode) return;
      const buf = this._createSeamlessPinkBuffer(4.5, 'rain');
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1120;
      bp.Q.value = 0.52;

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2750;

      const g = this.ctx.createGain();
      g.gain.value = 0.0001;

      src.connect(bp);
      bp.connect(lp);
      lp.connect(g);
      g.connect(this.ambGain);
      src.start();

      this.rainNode = src;
      this.rainGain = g;
    }

    // 晴窗/落日花房微风拂叶声（慢速呼吸式扫频，丝滑交叉淡变）
    _initBreezeBed() {
      if (!this.ctx || this.breezeNode) return;
      const buf = this._createSeamlessPinkBuffer(5.2, 'breeze');
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 560;
      bp.Q.value = 0.95;

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1650;

      // 慢速微风起伏 LFO（约 9 秒一次轻拂呼吸）
      const lfo = this.ctx.createOscillator();
      const lfoDepth = this.ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.11;
      lfoDepth.gain.value = 170;
      lfo.connect(lfoDepth);
      lfoDepth.connect(bp.frequency);

      const g = this.ctx.createGain();
      g.gain.value = 0.0001;

      src.connect(bp);
      bp.connect(lp);
      lp.connect(g);
      g.connect(this.ambGain);

      src.start();
      lfo.start();

      this.breezeNode = src;
      this.breezeFilter = bp;
      this.breezeLfo = lfo;
      this.breezeGain = g;
    }

    setWeatherAmbience(weatherId = 'sunny') {
      this.weatherMode = weatherId || 'sunny';
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const active = !this.muted && this.ambienceEnabled;
      const isRain = this.weatherMode === 'rain' || this.weatherMode === 'mist' || this.weatherMode === 'fog';
      const isSunset = this.weatherMode === 'sunset' || this.weatherMode === 'evening' || this.weatherMode === 'dusk';

      // 细雨层丝滑淡入淡出
      if (this.rainGain) {
        const rainTarget = (active && isRain) ? 0.115 : 0.0001;
        try {
          this.rainGain.gain.cancelScheduledValues(now);
          this.rainGain.gain.setTargetAtTime(rainTarget, now, 0.95);
        } catch (_) {}
      }

      // 晴日/暮风微拂层平滑交叉淡变（雨天退为屋檐庇护微息，晴日清透，落日暖醇）
      if (this.breezeGain) {
        const breezeTarget = !active ? 0.0001 : (isRain ? 0.014 : (isSunset ? 0.052 : 0.042));
        try {
          this.breezeGain.gain.cancelScheduledValues(now);
          this.breezeGain.gain.setTargetAtTime(breezeTarget, now, 1.05);
        } catch (_) {}
      }
      if (this.breezeFilter) {
        const targetFreq = isRain ? 420 : (isSunset ? 470 : 620);
        try {
          this.breezeFilter.frequency.cancelScheduledValues(now);
          this.breezeFilter.frequency.setTargetAtTime(targetFreq, now, 1.15);
        } catch (_) {}
      }
    }

    setBgmVolume(v) {
      const num = Number(v);
      this.bgmVolume = Number.isFinite(num) ? Math.max(0, Math.min(1, num)) : this.bgmVolume;
      if (this.ctx && this.bgmGain) {
        try {
          const now = this.ctx.currentTime;
          this.bgmGain.gain.cancelScheduledValues(now);
          this.bgmGain.gain.setTargetAtTime(this.bgmVolume * 1.15, now, 0.045);
        } catch (_) {}
      }
      return this.bgmVolume;
    }

    getBgmVolume() {
      return this.bgmVolume;
    }

    setSfxVolume(v) {
      const num = Number(v);
      this.sfxVolume = Number.isFinite(num) ? Math.max(0, Math.min(1, num)) : this.sfxVolume;
      if (this.ctx) {
        try {
          const now = this.ctx.currentTime;
          if (this.sfxDryBus) {
            this.sfxDryBus.gain.cancelScheduledValues(now);
            this.sfxDryBus.gain.setTargetAtTime(this.sfxVolume, now, 0.04);
          }
          if (this.sfxReverbBus) {
            this.sfxReverbBus.gain.cancelScheduledValues(now);
            this.sfxReverbBus.gain.setTargetAtTime(this.sfxVolume, now, 0.04);
          }
        } catch (_) {}
      }
      return this.sfxVolume;
    }

    getSfxVolume() {
      return this.sfxVolume;
    }

    setAmbienceEnabled(enabled) {
      this.ambienceEnabled = Boolean(enabled);
      if (this.ctx && this.ambGain) {
        try {
          const now = this.ctx.currentTime;
          this.ambGain.gain.cancelScheduledValues(now);
          this.ambGain.gain.setTargetAtTime(this.ambienceEnabled ? 0.65 : 0.0001, now, 0.22);
        } catch (_) {}
      }
      this.setWeatherAmbience(this.weatherMode);
      return this.ambienceEnabled;
    }

    isAmbienceEnabled() {
      return this.ambienceEnabled;
    }

    // 规范化曲目 ID：完整支持 UI 既有名（waltz/lullaby/starlight）与语义别名（rain_lullaby/lakeside_evening）
    _normalizeTrackKey(trackId) {
      const map = {
        waltz: 'waltz',
        lullaby: 'lullaby',
        rain_lullaby: 'lullaby',
        starlight: 'starlight',
        lakeside_evening: 'starlight'
      };
      return map[trackId] || 'waltz';
    }

    setBgmTrack(trackId) {
      const valid = ['waltz', 'lullaby', 'starlight', 'rain_lullaby', 'lakeside_evening'];
      this.bgmTrack = valid.includes(trackId) ? trackId : 'waltz';
      this.step = 0;
      return this.bgmTrack;
    }

    getBgmTrack() {
      return this.bgmTrack || 'waltz';
    }

    applySettings(opts) {
      if (!opts || typeof opts !== 'object') return;
      try {
        const bgm = opts.bgmVol !== undefined ? opts.bgmVol : opts.bgmVolume;
        const sfx = opts.sfxVol !== undefined ? opts.sfxVol : opts.sfxVolume;
        const amb = opts.ambience !== undefined ? opts.ambience : opts.ambienceEnabled;
        if (bgm !== undefined) this.setBgmVolume(bgm);
        if (sfx !== undefined) this.setSfxVolume(sfx);
        if (amb !== undefined) this.setAmbienceEnabled(amb);
        if (opts.bgmTrack !== undefined) this.setBgmTrack(opts.bgmTrack);
        if (typeof opts.muted === 'boolean') {
          this.muted = opts.muted;
          if (this.ctx && this.master) {
            const now = this.ctx.currentTime;
            this.master.gain.cancelScheduledValues(now);
            this.master.gain.setTargetAtTime(this.muted ? 0 : 0.88, now, 0.08);
          }
          this.setWeatherAmbience(this.weatherMode);
        }
      } catch (_) {}
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.ctx && this.master) {
        try {
          const now = this.ctx.currentTime;
          this.master.gain.cancelScheduledValues(now);
          this.master.gain.setTargetAtTime(this.muted ? 0 : 0.88, now, 0.08);
        } catch (_) {}
      }
      this.setWeatherAmbience(this.weatherMode);
      return this.muted;
    }

    // 防重复有机微扰（±range）：避免连续触发同类操作时音高或滤波听感发呆发机械
    _organicJitter(key, range = 0.05) {
      const prev = this._jitterMemory[key] || 0;
      let next = (Math.random() * 2 - 1) * range;
      if (Math.abs(next - prev) < range * 0.45) {
        next = prev > 0
          ? -(range * 0.35 + Math.random() * range * 0.65)
          : (range * 0.35 + Math.random() * range * 0.65);
      }
      this._jitterMemory[key] = next;
      return 1 + next;
    }

    _connectOut(node, toReverb = true, pan = 0, isBgm = false) {
      let tail = node;
      if (typeof this.ctx.createStereoPanner === 'function' && pan !== 0) {
        const p = this.ctx.createStereoPanner();
        p.pan.value = Math.max(-0.82, Math.min(0.82, pan));
        node.connect(p);
        tail = p;
      }
      if (isBgm && this.bgmGain) {
        tail.connect(this.bgmGain);
      } else {
        tail.connect(this.sfxDryBus || this.dryBus || this.ctx.destination);
        if (toReverb && (this.sfxReverbBus || this.reverbBus)) {
          tail.connect(this.sfxReverbBus || this.reverbBus);
        }
      }
    }

    // ============ 治愈系原声乐器合成器 ============

    // 柔毡立式钢琴单音（双弦微失谐 + 柔毡琴槌微触 + 温暖低通衰减，久石让式温柔立式钢琴质感）
    _feltPiano(freq, dur = 1.9, vol = 0.065, delay = 0, pan = 0, isBgm = true) {
      if (!this.ctx || this.muted || !freq) return;
      const now = this.ctx.currentTime + delay;

      const osc1 = this.ctx.createOscillator();
      const osc1b = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = 'sine';
      osc1b.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);
      osc1b.frequency.setValueAtTime(freq * 1.00075, now); // 极细微钢琴双弦共鸣厚度
      osc2.frequency.setValueAtTime(freq * 2, now);

      const g1b = this.ctx.createGain();
      g1b.gain.setValueAtTime(0.32, now);

      const g2 = this.ctx.createGain();
      g2.gain.setValueAtTime(0.15, now);
      g2.gain.exponentialRampToValueAtTime(0.008, now + dur * 0.45);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(3000, freq * 4.2), now);
      lp.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.28), now + dur * 0.78);

      const safeVol = Math.max(0.0002, vol);
      const midT = Math.max(now + 0.032, now + dur * 0.36);
      const endT = Math.max(midT + 0.025, now + dur);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(safeVol, now + 0.022);
      env.gain.exponentialRampToValueAtTime(Math.max(0.00015, safeVol * 0.36), midT);
      env.gain.exponentialRampToValueAtTime(0.0001, endT);

      // 极轻柔的毡槌敲弦低频温触（仅在较强触键时浮现，不抢戏）
      const thump = this.ctx.createOscillator();
      const gThump = this.ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(Math.max(95, Math.min(260, freq * 0.5)), now);
      thump.frequency.exponentialRampToValueAtTime(68, now + 0.026);
      gThump.gain.setValueAtTime(0.0001, now);
      gThump.gain.linearRampToValueAtTime(vol * 0.16, now + 0.004);
      gThump.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

      osc1.connect(lp);
      osc1b.connect(g1b);
      g1b.connect(lp);
      osc2.connect(g2);
      g2.connect(lp);
      lp.connect(env);
      thump.connect(gThump);
      gThump.connect(env);
      this._connectOut(env, true, pan, isBgm);

      osc1.start(now);
      osc1b.start(now);
      osc2.start(now);
      thump.start(now);
      osc1.stop(now + dur + 0.05);
      osc1b.stop(now + dur + 0.05);
      osc2.stop(now + dur + 0.05);
      thump.stop(now + 0.04);
    }

    // 晶莹童话竖琴拨弦（轻盈弹性泛音，适合三拍子分解和弦与魔法回礼）
    _harpPluck(freq, dur = 1.45, vol = 0.042, delay = 0, pan = 0, isBgm = true) {
      if (!this.ctx || this.muted || !freq) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const harm = this.ctx.createOscillator();
      osc.type = 'triangle';
      harm.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      harm.frequency.setValueAtTime(freq * 2, now);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(4400, freq * 4.8), now);
      lp.frequency.exponentialRampToValueAtTime(Math.max(360, freq * 1.35), now + dur * 0.62);

      const gHarm = this.ctx.createGain();
      gHarm.gain.setValueAtTime(0.22, now);
      gHarm.gain.exponentialRampToValueAtTime(0.008, now + 0.26);

      const safeVol = Math.max(0.0002, vol);
      const midT = Math.max(now + 0.02, now + dur * 0.34);
      const endT = Math.max(midT + 0.02, now + dur);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(safeVol, now + 0.009);
      env.gain.exponentialRampToValueAtTime(Math.max(0.00015, safeVol * 0.34), midT);
      env.gain.exponentialRampToValueAtTime(0.0001, endT);

      osc.connect(lp);
      harm.connect(gHarm);
      gHarm.connect(lp);
      lp.connect(env);
      this._connectOut(env, true, pan, isBgm);

      osc.start(now);
      harm.start(now);
      osc.stop(now + dur + 0.05);
      harm.stop(now + dur + 0.05);
    }

    // 暖雾弦乐铺底和弦（慢起慢落双声微失谐 + 柔低通包裹，像午后阳光洒满原木花房）
    _warmPad(freqs, dur = 3.6, vol = 0.015) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1450, now);
      lp.frequency.linearRampToValueAtTime(1850, now + dur * 0.42);
      lp.frequency.linearRampToValueAtTime(1150, now + dur);
      this._connectOut(lp, true, 0, true);

      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        osc.type = 'sine';
        osc2.type = 'triangle';
        const det = idx % 2 === 0 ? 0.0014 : -0.0014;
        osc.frequency.setValueAtTime(f * (1 + det), now);
        osc2.frequency.setValueAtTime(f * (1 - det * 0.8), now);

        const g2 = this.ctx.createGain();
        g2.gain.setValueAtTime(0.18, now);

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol, now + dur * 0.38);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        const p = typeof this.ctx.createStereoPanner === 'function' ? this.ctx.createStereoPanner() : null;
        osc.connect(g);
        osc2.connect(g2);
        g2.connect(g);
        if (p) {
          p.pan.value = idx % 2 === 0 ? -0.36 : 0.36;
          g.connect(p);
          p.connect(lp);
        } else {
          g.connect(lp);
        }

        osc.start(now);
        osc2.start(now);
        osc.stop(now + dur + 0.08);
        osc2.stop(now + dur + 0.08);
      });
    }

    // 清透钢片琴/风铃星光高音点缀（圆润清甜不刺耳）
    _celesta(freq, dur = 1.6, vol = 0.036, delay = 0, pan = 0, isBgm = false) {
      if (!this.ctx || this.muted || !freq) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const bell = this.ctx.createOscillator();
      osc.type = 'sine';
      bell.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      bell.frequency.setValueAtTime(freq * 3.006, now);

      const gB = this.ctx.createGain();
      gB.gain.setValueAtTime(0.11, now);
      gB.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(5400, freq * 4.4), now);

      const safeVol = Math.max(0.0002, vol);
      const midT = Math.max(now + 0.018, now + dur * 0.32);
      const endT = Math.max(midT + 0.02, now + dur);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(safeVol, now + 0.008);
      env.gain.exponentialRampToValueAtTime(Math.max(0.00015, safeVol * 0.32), midT);
      env.gain.exponentialRampToValueAtTime(0.0001, endT);

      osc.connect(lp);
      bell.connect(gB);
      gB.connect(lp);
      lp.connect(env);
      this._connectOut(env, true, pan, isBgm);

      osc.start(now);
      bell.start(now);
      osc.stop(now + dur + 0.05);
      bell.stop(now + dur + 0.05);
    }

    // 温润红木马林巴声部（支持 SFX 与 BGM 伴奏，木质圆润共鸣）
    _woodMarimbaTone(freq, dur = 0.28, vol = 0.048, delay = 0, pan = 0, isBgm = false) {
      if (!this.ctx || this.muted || !freq) return;
      const now = this.ctx.currentTime + delay;
      const body = this.ctx.createOscillator();
      const over = this.ctx.createOscillator();
      body.type = 'sine';
      over.type = 'sine';
      body.frequency.setValueAtTime(freq, now);
      // 马林巴木条特征第 4 泛音（微偏 3.98 倍），极速衰减营造圆润木质敲击感
      over.frequency.setValueAtTime(freq * 3.98, now);

      const gOver = this.ctx.createGain();
      gOver.gain.setValueAtTime(isBgm ? 0.14 : 0.21, now);
      gOver.gain.exponentialRampToValueAtTime(0.001, now + 0.052);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(2200, freq * 3.4), now);
      lp.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.35), now + dur * 0.72);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(vol, now + 0.009);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      body.connect(lp);
      over.connect(gOver);
      gOver.connect(lp);
      lp.connect(env);
      this._connectOut(env, true, pan, isBgm);

      body.start(now);
      over.start(now);
      body.stop(now + dur + 0.04);
      over.stop(now + dur + 0.04);
    }

    // 暖木低音柔毡立式钢琴/木贝斯托底（让 BGM 更有动森/吉卜力室内乐温度）
    _warmBassNote(freq, dur = 1.65, vol = 0.044, delay = 0, pan = -0.14, isBgm = true) {
      if (!this.ctx || this.muted || !freq) return;
      const now = this.ctx.currentTime + delay;
      const sub = this.ctx.createOscillator();
      const warm = this.ctx.createOscillator();
      sub.type = 'sine';
      warm.type = 'triangle';
      sub.frequency.setValueAtTime(freq, now);
      warm.frequency.setValueAtTime(freq * 2, now);

      const gWarm = this.ctx.createGain();
      gWarm.gain.setValueAtTime(0.18, now);
      gWarm.gain.exponentialRampToValueAtTime(0.015, now + dur * 0.45);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(720, freq * 3.8), now);
      lp.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.6), now + dur * 0.8);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(vol, now + 0.026);
      env.gain.exponentialRampToValueAtTime(vol * 0.42, now + dur * 0.4);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      sub.connect(lp);
      warm.connect(gWarm);
      gWarm.connect(lp);
      lp.connect(env);
      this._connectOut(env, false, pan, isBgm);

      sub.start(now);
      warm.start(now);
      sub.stop(now + dur + 0.06);
      warm.stop(now + dur + 0.06);
    }

    // ============ 动态窗外自然氛围点缀 ============

    // 远方窗外晨鸟偶发轻啼（晴窗/暮色氛围时柔柔响起，雨天自动转为檐下滴雨）
    _playDistantBird() {
      if (!this.ctx || this.muted || !this.ambienceEnabled || this.ctx.state !== 'running') return;
      const isRain = this.weatherMode === 'rain' || this.weatherMode === 'mist' || this.weatherMode === 'fog';
      if (isRain) {
        this._playWindowRainDrop();
        return;
      }
      const now = this.ctx.currentTime;
      const isSunset = this.weatherMode === 'sunset' || this.weatherMode === 'evening' || this.weatherMode === 'dusk';
      const base = (isSunset ? 1850 : 2150) + Math.random() * 480;
      const chirps = Math.random() < 0.35 ? 3 : 2;
      const panVal = (Math.random() < 0.5 ? 1 : -1) * (0.38 + Math.random() * 0.28);

      for (let k = 0; k < chirps; k++) {
        const t = now + k * (0.145 + Math.random() * 0.03);
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        const f = base * (k === chirps - 1 ? 1.08 : 1.0);
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 1.26, t + 0.055);
        osc.frequency.exponentialRampToValueAtTime(f * 0.94, t + 0.115);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(isSunset ? 0.011 : 0.014, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
        osc.connect(g);
        if (this.ambGain) {
          if (typeof this.ctx.createStereoPanner === 'function') {
            const p = this.ctx.createStereoPanner();
            p.pan.value = panVal;
            g.connect(p);
            p.connect(this.ambGain);
          } else {
            g.connect(this.ambGain);
          }
        } else {
          this._connectOut(g, true, panVal, false);
        }
        osc.start(t);
        osc.stop(t + 0.15);
      }
    }

    // 雨天檐下零星清脆滴水点缀（极轻，营造花房内听雨的安宁画面感）
    _playWindowRainDrop() {
      if (!this.ctx || this.muted || !this.ambienceEnabled || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const count = Math.random() < 0.45 ? 2 : 1;
      for (let k = 0; k < count; k++) {
        const t = now + k * (0.19 + Math.random() * 0.14);
        const f = 920 + Math.random() * 580;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f * 0.85, t);
        osc.frequency.exponentialRampToValueAtTime(f * 1.24, t + 0.055);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.012, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);
        osc.connect(g);
        if (this.ambGain) {
          if (typeof this.ctx.createStereoPanner === 'function') {
            const p = this.ctx.createStereoPanner();
            p.pan.value = (Math.random() * 2 - 1) * 0.6;
            g.connect(p);
            p.connect(this.ambGain);
          } else {
            g.connect(this.ambGain);
          }
        }
        osc.start(t);
        osc.stop(t + 0.11);
      }
    }

    // ============ 多段式 16 小节治愈系 BGM 引擎（A段 + B段主题变奏 + 4 轮织体呼吸） ============

    startBgm() {
      if (this.bgmTimer) return;

      // 每首曲目均包含 16 小节（A 段 8 小节 + B 段 8 小节变奏，共 96 拍），配合 4 轮乐句织体动态演进，久听不腻
      const trackData = {
        // 1. 《多灵球的花店圆舞曲》— 阳光木屋三拍子柔毡钢琴 + 竖琴 + 红木马林巴低音
        waltz: {
          chords: [
            // Section A (Bars 0-7): Fmaj7 - Em7 - Dm9 - Cmaj9 - Am9 - Dm7 - G13 - Cmaj9
            [174.61, 220.00, 261.63, 329.63],
            [164.81, 196.00, 246.94, 293.66],
            [146.83, 220.00, 261.63, 329.63],
            [130.81, 196.00, 246.94, 293.66],
            [220.00, 261.63, 329.63, 392.00],
            [174.61, 220.00, 261.63, 349.23],
            [196.00, 246.94, 293.66, 329.63],
            [130.81, 196.00, 246.94, 329.63],
            // Section B (Bars 8-15): Am9 - Em7 - Fmaj7 - Cmaj9/E - Dm9 - Fmaj7/G - Em7 - G13sus4
            [220.00, 261.63, 329.63, 392.00],
            [164.81, 196.00, 246.94, 329.63],
            [174.61, 220.00, 261.63, 329.63],
            [164.81, 196.00, 261.63, 293.66],
            [146.83, 220.00, 261.63, 329.63],
            [196.00, 220.00, 261.63, 349.23],
            [164.81, 196.00, 246.94, 329.63],
            [196.00, 261.63, 293.66, 329.63]
          ],
          bassRoots: [
            87.31, 82.41, 73.42, 65.41, 110.00, 87.31, 98.00, 65.41,
            110.00, 82.41, 87.31, 82.41, 73.42, 98.00, 82.41, 98.00
          ],
          melody: [
            // Section A (48 steps)
            659.25, 0, 783.99, 880.00, 0, 783.99,
            659.25, 0, 587.33, 493.88, 0, 0,
            523.25, 0, 587.33, 659.25, 0, 587.33,
            493.88, 0, 392.00, 0, 0, 0,
            523.25, 0, 659.25, 783.99, 0, 1046.50,
            987.77, 0, 880.00, 783.99, 0, 659.25,
            587.33, 0, 659.25, 783.99, 0, 587.33,
            523.25, 0, 0, 659.25, 0, 0,
            // Section B (48 steps — 明亮抒情展开，回望窗前日光)
            880.00, 0, 987.77, 1046.50, 0, 987.77,
            783.99, 0, 659.25, 587.33, 0, 0,
            659.25, 0, 783.99, 880.00, 0, 659.25,
            587.33, 0, 523.25, 0, 0, 0,
            587.33, 0, 659.25, 783.99, 0, 880.00,
            1046.50, 0, 880.00, 783.99, 0, 659.25,
            659.25, 0, 587.33, 523.25, 0, 587.33,
            587.33, 0, 0, 523.25, 0, 0
          ],
          counter: [
            0, 0, 0, 523.25, 0, 0,
            0, 0, 392.00, 0, 0, 0,
            0, 0, 0, 440.00, 0, 0,
            0, 0, 329.63, 0, 0, 0,
            0, 0, 0, 523.25, 0, 0,
            0, 0, 523.25, 0, 0, 0,
            0, 0, 0, 493.88, 0, 0,
            0, 0, 392.00, 0, 0, 0,
            0, 0, 0, 659.25, 0, 0,
            0, 0, 493.88, 0, 0, 0,
            0, 0, 0, 523.25, 0, 0,
            0, 0, 392.00, 0, 0, 0,
            0, 0, 0, 440.00, 0, 0,
            0, 0, 523.25, 0, 0, 0,
            0, 0, 0, 392.00, 0, 0,
            0, 0, 392.00, 0, 0, 0
          ]
        },

        // 2. 《细雨窗台摇篮曲》(lullaby / rain_lullaby) — 温润立式柔毡钢琴 + 摇曳红木马林巴 + 暖弦乐
        lullaby: {
          chords: [
            // Section A (Bars 0-7): Cmaj7 - Dm7 - Em7 - Fmaj7 - Dm9 - G11 - Fmaj7 - Cmaj9
            [130.81, 164.81, 196.00, 246.94],
            [146.83, 174.61, 220.00, 261.63],
            [164.81, 196.00, 246.94, 329.63],
            [174.61, 220.00, 261.63, 329.63],
            [146.83, 174.61, 220.00, 293.66],
            [196.00, 246.94, 293.66, 349.23],
            [174.61, 220.00, 261.63, 329.63],
            [130.81, 196.00, 246.94, 329.63],
            // Section B (Bars 8-15 — 吉卜力风温柔小下属借和弦 Fmaj7 -> Fm(maj7) 诗意雨幕色彩！)
            [174.61, 220.00, 261.63, 329.63],
            [174.61, 207.65, 261.63, 329.63],
            [164.81, 196.00, 261.63, 293.66],
            [220.00, 261.63, 329.63, 392.00],
            [146.83, 174.61, 220.00, 329.63],
            [196.00, 246.94, 293.66, 329.63],
            [174.61, 220.00, 261.63, 293.66],
            [130.81, 196.00, 246.94, 293.66]
          ],
          bassRoots: [
            65.41, 73.42, 82.41, 87.31, 73.42, 98.00, 87.31, 65.41,
            87.31, 87.31, 82.41, 110.00, 73.42, 98.00, 87.31, 65.41
          ],
          melody: [
            // Section A (48 steps)
            523.25, 0, 0, 659.25, 0, 587.33,
            523.25, 0, 440.00, 0, 0, 0,
            493.88, 0, 523.25, 587.33, 0, 493.88,
            440.00, 0, 0, 392.00, 0, 0,
            440.00, 0, 523.25, 659.25, 0, 587.33,
            493.88, 0, 587.33, 659.25, 0, 0,
            523.25, 0, 440.00, 392.00, 0, 440.00,
            523.25, 0, 0, 0, 0, 0,
            // Section B (48 steps — 窗外微雨与温柔茶香的摇篮应答)
            659.25, 0, 0, 783.99, 0, 659.25,
            622.25, 0, 0, 523.25, 0, 0,
            587.33, 0, 659.25, 523.25, 0, 0,
            493.88, 0, 440.00, 392.00, 0, 0,
            523.25, 0, 587.33, 659.25, 0, 523.25,
            587.33, 0, 0, 493.88, 0, 0,
            440.00, 0, 523.25, 587.33, 0, 440.00,
            523.25, 0, 0, 0, 0, 0
          ],
          counter: [
            0, 0, 0, 392.00, 0, 0,
            0, 0, 349.23, 0, 0, 0,
            0, 0, 0, 392.00, 0, 0,
            0, 0, 329.63, 0, 0, 0,
            0, 0, 0, 349.23, 0, 0,
            0, 0, 392.00, 0, 0, 0,
            0, 0, 0, 329.63, 0, 0,
            0, 0, 392.00, 0, 0, 0,
            0, 0, 0, 440.00, 0, 0,
            0, 0, 415.30, 0, 0, 0,
            0, 0, 0, 392.00, 0, 0,
            0, 0, 329.63, 0, 0, 0,
            0, 0, 0, 349.23, 0, 0,
            0, 0, 392.00, 0, 0, 0,
            0, 0, 0, 349.23, 0, 0,
            0, 0, 329.63, 0, 0, 0
          ]
        },

        // 3. 《湖畔星空八音盒》(starlight / lakeside_evening) — G 大调清透钢片琴 + 湖波竖琴 + 温润木低音
        starlight: {
          chords: [
            // Section A (Bars 0-7): Gmaj7 - Em7 - Cmaj9 - D6/9 - G6 - Cmaj9 - Am11 - Gmaj9
            [196.00, 246.94, 293.66, 369.99],
            [164.81, 196.00, 246.94, 293.66],
            [130.81, 196.00, 246.94, 329.63],
            [146.83, 220.00, 293.66, 369.99],
            [196.00, 246.94, 329.63, 392.00],
            [130.81, 164.81, 246.94, 293.66],
            [146.83, 220.00, 261.63, 329.63],
            [196.00, 246.94, 293.66, 392.00],
            // Section B (Bars 8-15 — 湖畔晚灯倒影星空展开段)
            [130.81, 196.00, 246.94, 329.63],
            [123.47, 196.00, 246.94, 293.66],
            [110.00, 196.00, 261.63, 329.63],
            [146.83, 220.00, 293.66, 369.99],
            [164.81, 246.94, 293.66, 369.99],
            [130.81, 196.00, 246.94, 329.63],
            [146.83, 220.00, 261.63, 329.63],
            [196.00, 246.94, 293.66, 369.99]
          ],
          bassRoots: [
            98.00, 82.41, 65.41, 73.42, 98.00, 65.41, 73.42, 98.00,
            65.41, 61.74, 55.00, 73.42, 82.41, 65.41, 73.42, 98.00
          ],
          melody: [
            // Section A (48 steps)
            783.99, 0, 987.77, 1174.66, 0, 987.77,
            880.00, 0, 783.99, 659.25, 0, 0,
            659.25, 0, 783.99, 987.77, 0, 880.00,
            739.99, 0, 587.33, 0, 0, 0,
            783.99, 0, 987.77, 1318.51, 0, 1174.66,
            987.77, 0, 880.00, 783.99, 0, 659.25,
            587.33, 0, 739.99, 880.00, 0, 739.99,
            783.99, 0, 0, 987.77, 0, 0,
            // Section B (48 steps — 星灯飘过湖面的空灵八音盒吟唱)
            987.77, 0, 1174.66, 1318.51, 0, 1174.66,
            987.77, 0, 783.99, 659.25, 0, 0,
            783.99, 0, 880.00, 987.77, 0, 880.00,
            739.99, 0, 880.00, 587.33, 0, 0,
            1174.66, 0, 1318.51, 1479.98, 0, 1318.51,
            1174.66, 0, 987.77, 783.99, 0, 659.25,
            739.99, 0, 880.00, 987.77, 0, 739.99,
            783.99, 0, 0, 0, 0, 0
          ],
          counter: [
            0, 0, 0, 587.33, 0, 0,
            0, 0, 493.88, 0, 0, 0,
            0, 0, 0, 523.25, 0, 0,
            0, 0, 440.00, 0, 0, 0,
            0, 0, 0, 659.25, 0, 0,
            0, 0, 523.25, 0, 0, 0,
            0, 0, 0, 440.00, 0, 0,
            0, 0, 493.88, 0, 0, 0,
            0, 0, 0, 659.25, 0, 0,
            0, 0, 493.88, 0, 0, 0,
            0, 0, 0, 523.25, 0, 0,
            0, 0, 440.00, 0, 0, 0,
            0, 0, 0, 739.99, 0, 0,
            0, 0, 587.33, 0, 0, 0,
            0, 0, 0, 493.88, 0, 0,
            0, 0, 493.88, 0, 0, 0
          ]
        }
      };

      // 三拍子人性化强弱乐句包络（重-轻-柔-次重-轻-微落）
      const beatAccent = [1.06, 0.76, 0.84, 0.94, 0.78, 0.80];

      this.bgmTimer = setInterval(() => {
        if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
        const tKey = this._normalizeTrackKey(this.bgmTrack);
        const pack = trackData[tKey] || trackData.waltz;
        const pos = this.step % 96;          // 16 小节完整 AB 乐段
        const bar = Math.floor(pos / 6);     // 0..15
        const barInSec = bar % 8;            // 0..7 乐句位置
        const beat = pos % 6;                // 0..5 三拍子八分音符步进
        const cycle = Math.floor(this.step / 96) % 4; // 4 轮织体动态呼吸（开场 -> 暖低音 -> 丰盈微光 -> 静谧落潮）
        const chord = pack.chords[bar];
        const bassRoot = pack.bassRoots[bar];

        // 乐句级呼吸起伏（每 8 小节中段柔推、尾拍收束） + 天气柔化系数
        const phraseContour = [0.92, 0.96, 1.02, 0.94, 1.00, 1.05, 1.02, 0.86][barInSec];
        const cycleDyn = [0.92, 1.00, 1.06, 0.88][cycle];
        const weatherSoft = (this.weatherMode === 'rain' || this.weatherMode === 'mist') ? 0.86 : 1.0;
        const dyn = phraseContour * cycleDyn * weatherSoft;
        const microRubato = (beat === 0 ? 0.0 : Math.random() * 0.011);

        // 1) 每小节第 1 拍：温暖弦乐垫音 + 柔毡低音根音托底
        if (beat === 0) {
          const padVol = (tKey === 'lullaby' ? 0.017 : 0.013) * cycleDyn;
          this._warmPad([chord[0], chord[2], chord[3]], 3.7, padVol);
          this._warmBassNote(
            bassRoot,
            tKey === 'lullaby' ? 2.15 : 1.75,
            (tKey === 'starlight' ? 0.036 : 0.044) * dyn,
            0.005,
            -0.16,
            true
          );
        }

        // 2) 红木马林巴/柔毡钢琴低中音三拍子律动伴奏（第 1 轮轻点，第 2/3 轮温暖展开）
        if (beat === 2 || beat === 4) {
          if (cycle !== 3 || beat === 2) {
            const mFreq = beat === 2 ? chord[1] : chord[2];
            const mVol = (tKey === 'lullaby' ? 0.022 : 0.026) * dyn * beatAccent[beat];
            const mPan = beat === 2 ? -0.24 : 0.22;
            if (tKey === 'waltz' || tKey === 'lullaby') {
              this._woodMarimbaTone(mFreq, 0.42, mVol, microRubato + 0.012, mPan, true);
            } else if (beat === 2) {
              // 湖畔星空使用柔和立式钢琴低中音倒影
              this._feltPiano(chord[0], 1.45, mVol * 0.85, microRubato + 0.015, -0.22, true);
            }
          }
        }

        // 3) 竖琴 / 钢片琴轻盈三拍子分解伴奏（左右声道错落 + 偶发呼吸留白）
        const arpPattern = bar >= 8 ? [0, 2, 1, 3, 2, 1] : [0, 1, 2, 3, 2, 1];
        const arpIdx = arpPattern[beat];
        const harpFreq = chord[arpIdx] * (beat >= 3 ? 2 : 1);
        const harpPan = (beat % 2 === 0 ? -0.34 : 0.34) + (bar >= 8 ? 0.06 : 0);
        const arpVolBase = (beat === 0 ? 0.033 : 0.023) * beatAccent[beat] * dyn;
        if (tKey === 'starlight') {
          if (beat % 2 === 0 || cycle === 2) {
            this._celesta(harpFreq * 1.5, 1.35, arpVolBase * 0.68, microRubato, harpPan, true);
          } else {
            this._harpPluck(harpFreq, 1.4, arpVolBase * 0.82, microRubato, -harpPan * 0.8, true);
          }
        } else if (tKey === 'lullaby') {
          // 摇篮曲在第 5 拍适当留白，营造慵懒雨夜呼吸感
          if (beat !== 5 || bar >= 8) {
            this._harpPluck(harpFreq, 1.65, arpVolBase * 0.84, microRubato, harpPan, true);
          }
        } else {
          this._harpPluck(harpFreq, 1.5, arpVolBase, microRubato, harpPan, true);
        }

        // 4) 副旋律温暖木琴/竖琴对答（自第 2 轮起或 B 段浮现）
        const cNote = pack.counter[pos];
        if (cNote > 0 && (cycle === 1 || cycle === 2 || bar >= 8)) {
          this._feltPiano(cNote, 1.85, 0.020 * dyn, 0.018 + microRubato, -0.24, true);
        }

        // 5) 主旋律声部（带曲风区分、乐句动态与高音星光泛音）
        const mNote = pack.melody[pos];
        if (mNote > 0) {
          const leadVol = dyn * beatAccent[beat];
          if (tKey === 'starlight') {
            this._celesta(mNote, 2.05, 0.040 * leadVol, 0.008, 0.08, true);
            this._feltPiano(mNote * 0.5, 2.25, 0.025 * leadVol, 0.022, -0.14, true);
            if (cycle === 2 && beat === 0 && barInSec % 2 === 0) {
              this._celesta(mNote * 2, 1.55, 0.011 * dyn, 0.055, -0.28, true);
            }
          } else if (tKey === 'lullaby') {
            this._feltPiano(mNote, 2.7, 0.048 * leadVol, 0.012, 0.05, true);
            if ((beat === 0 && barInSec % 2 === 0) || (cycle === 2 && beat === 3)) {
              this._celesta(mNote * 2, 1.7, 0.011 * dyn, 0.055, -0.22, true);
            }
          } else {
            this._feltPiano(mNote, 2.3, 0.054 * leadVol, 0.01, 0.09, true);
            if ((pos % 12 === 0 || pos === 29 || pos === 77) && cycle !== 3) {
              this._celesta(mNote * 2, 1.8, 0.014 * dyn, 0.042, -0.26, true);
            }
          }
        }

        this.step++;
      }, 540);

      if (!this.birdTimer) {
        this.birdTimer = setInterval(() => {
          if (Math.random() < 0.58) this._playDistantBird();
        }, 9200);
      }
    }

    // ============ 安全异步音频调度（挂起态零报错、不积压过期音效） ============

    _runWhenReady(fn) {
      try {
        if (this.muted) return;
        if (!this.ctx) this.init();
        if (!this.ctx || this.muted || this.ctx.state === 'closed') return;
        if (this.ctx.state === 'running') {
          fn();
          return;
        }
        if (this.ctx.state === 'suspended') {
          const startedAt = Date.now();
          const p = this.ctx.resume();
          if (p && typeof p.then === 'function') {
            p.then(() => {
              try {
                if (!this.muted && this.ctx && this.ctx.state === 'running' && Date.now() - startedAt < 300) {
                  fn();
                }
              } catch (_) {}
            }).catch(() => {});
          }
        }
      } catch (_) {}
    }

    // ============ 唯美手作 ASMR 音效库 ============

    // 推开童话木门：柔木合页 + 四音阶古铜风铃涟漪
    playDoorBell() {
      this._runWhenReady(() => {
        const j = this._organicJitter('doorbell', 0.025);
        this._feltPiano(220 * j, 0.24, 0.028, 0, 0.38, false);
        this._celesta(1046.5 * j, 1.25, 0.052, 0.04, 0.45, false);
        this._celesta(1318.5 * j, 1.35, 0.049, 0.16, 0.35, false);
        this._celesta(1568.0 * j, 1.50, 0.046, 0.29, 0.50, false);
        this._celesta(2093.0 * j, 1.40, 0.028, 0.43, 0.40, false);
      });
    }

    // 居民挥手离店时的温柔下行风铃
    playDoorLeave() {
      this._runWhenReady(() => {
        const j = this._organicJitter('doorleave', 0.025);
        this._celesta(1568.0 * j, 1.0, 0.038, 0, 0.42, false);
        this._celesta(1318.5 * j, 1.1, 0.036, 0.13, 0.48, false);
        this._celesta(1046.5 * j, 1.2, 0.030, 0.27, 0.52, false);
      });
    }

    // 柔和木地板踏步声
    playFootstep(stepIdx = 0, walkStyle = 'brisk') {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      try {
        const now = this.ctx.currentTime;
        const base = walkStyle === 'gentle' || walkStyle === 'warm' ? 112 : 142;
        const j = this._organicJitter('footstep', 0.055);
        const freq = (base + (stepIdx % 2 === 0 ? 0 : 14)) * j;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * 1.28, now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.48), now + 0.075);
        const vol = walkStyle === 'glide' ? 0.028 : 0.046;
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(vol, now + 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
        osc.connect(g);
        this._connectOut(g, false, (stepIdx % 2 === 0 ? -0.06 : 0.06), false);
        osc.start(now);
        osc.stop(now + 0.095);
      } catch (_) {}
    }

    // 动森风治愈「哒哒哒」暖木琴/卡林巴语调音（±4.5% 有机微扰 + 滤波柔润起伏，久听不累耳！）
    playVoiceBlip(pitch = 520, charIdx = 0) {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      try {
        const now = this.ctx.currentTime;
        const pentatonic = [1.0, 1.06, 1.12, 0.96, 1.08, 1.02, 0.94, 1.15];
        const micro = this._organicJitter('voice', 0.048);
        const filtJitter = this._organicJitter('voice_lp', 0.08);
        const ratio = pentatonic[Math.abs(Math.floor(charIdx)) % pentatonic.length] * micro;
        const f0 = Math.max(190, Math.min(920, pitch * ratio));

        // 1) 温暖圆润软木基音
        const osc = this.ctx.createOscillator();
        osc.type = pitch < 430 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f0 * 1.13, now);
        osc.frequency.exponentialRampToValueAtTime(f0 * 0.95, now + 0.056);

        // 2) 极轻卡林巴泛音点缀，提升软萌通透感
        const over = this.ctx.createOscillator();
        over.type = 'sine';
        over.frequency.setValueAtTime(f0 * 2.0, now);

        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(Math.max(600, Math.min(2350, f0 * 3.25 * filtJitter)), now);

        const gMain = this.ctx.createGain();
        gMain.gain.setValueAtTime(0.0001, now);
        gMain.gain.linearRampToValueAtTime(0.048, now + 0.007);
        gMain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);

        const gOver = this.ctx.createGain();
        gOver.gain.setValueAtTime(0.0001, now);
        gOver.gain.linearRampToValueAtTime(0.013, now + 0.005);
        gOver.gain.exponentialRampToValueAtTime(0.0001, now + 0.040);

        osc.connect(lp);
        over.connect(gOver);
        gOver.connect(lp);
        lp.connect(gMain);
        this._connectOut(gMain, true, -0.14 + (Math.random() - 0.5) * 0.06, false);

        osc.start(now);
        over.start(now);
        osc.stop(now + 0.076);
        over.stop(now + 0.048);
      } catch (_) {}
    }

    // 轻点气泡翻到下一句的柔和木扣轻响
    playDialogueNext() {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      try {
        const j = this._organicJitter('dlg_next', 0.04);
        this._harpPluck(587.33 * j, 0.16, 0.027, 0, 0.08, false);
        this._celesta(880.0 * j, 0.18, 0.013, 0.035, 0.14, false);
      } catch (_) {}
    }

    // 粘土小人 Q 弹蹦跳轻响
    playNpcHop(pitch = 260) {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      try {
        const now = this.ctx.currentTime;
        const j = this._organicJitter('npchop', 0.045);
        const f = Math.max(150, pitch * j);
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 1.72, now + 0.1);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.044, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(g);
        this._connectOut(g, true, -0.1, false);
        osc.start(now);
        osc.stop(now + 0.14);
      } catch (_) {}
    }

    // 花枝插入花瓶：清透水滴入瓶声 + 鲜枝轻触 + 五声阶微扰拨弦（连续插 6 枝宛如手作花艺旋律！）
    playPlaceStem() {
      this._runWhenReady(() => {
        const now = this.ctx.currentTime;
        const nowMs = Date.now();
        if (nowMs - this._lastStemAt > 3600) this._stemComboIdx = 0;
        this._lastStemAt = nowMs;

        // 连续插花自然沿着温暖五声阶轻步流动 + ±5.5% 有机微扰
        const stemNotes = [523.25, 587.33, 659.25, 783.99, 880.00, 783.99];
        const baseNote = stemNotes[this._stemComboIdx % stemNotes.length];
        this._stemComboIdx++;

        const pJit = this._organicJitter('stem_p', 0.055);
        const fJit = this._organicJitter('stem_f', 0.075);
        const pan = (Math.random() - 0.5) * 0.32;

        // 1) 清润入水水滴滑音
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(415 * pJit, now);
        osc.frequency.exponentialRampToValueAtTime(775 * pJit, now + 0.082);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.052, now + 0.011);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.145);
        osc.connect(g);
        this._connectOut(g, true, pan, false);
        osc.start(now);
        osc.stop(now + 0.16);

        // 2) 极轻鲜嫩枝叶摩挲微触
        const sr = this.ctx.sampleRate;
        const len = Math.floor(sr * 0.055);
        const buf = this.ctx.createBuffer(1, len, sr);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const env = Math.sin((i / len) * Math.PI) * Math.exp(-i / (sr * 0.022));
          data[i] = (Math.random() * 2 - 1) * env;
        }
        const brush = this.ctx.createBufferSource();
        brush.buffer = buf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1850 * fJit;
        bp.Q.value = 1.25;
        const gb = this.ctx.createGain();
        gb.gain.value = 0.095;
        brush.connect(bp);
        bp.connect(gb);
        this._connectOut(gb, true, pan * 0.6, false);
        brush.start(now);

        // 3) 灵动花茎拨弦回响
        this._harpPluck(baseNote * this._organicJitter('stem_harp', 0.04), 0.38, 0.031, 0.026, pan * 0.5, false);
      });
    }

    // 切换陶瓷花瓶：手工釉瓷温润轻敲共鸣（±5% 有机微扰 + 柔木触釉声 + 双瓷泛音）
    playCeramicClink() {
      this._runWhenReady(() => {
        const now = this.ctx.currentTime;
        const pJit = this._organicJitter('ceramic_p', 0.05);
        const pan = (Math.random() - 0.5) * 0.18;

        // 柔木轻触器壁的极短圆润低触
        const tap = this.ctx.createOscillator();
        const gTap = this.ctx.createGain();
        tap.type = 'triangle';
        tap.frequency.setValueAtTime(340 * pJit, now);
        tap.frequency.exponentialRampToValueAtTime(160 * pJit, now + 0.025);
        gTap.gain.setValueAtTime(0.0001, now);
        gTap.gain.linearRampToValueAtTime(0.036, now + 0.004);
        gTap.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
        tap.connect(gTap);
        this._connectOut(gTap, false, pan, false);
        tap.start(now);
        tap.stop(now + 0.04);

        // 青玉冰裂瓷温润三阶共鸣泛音
        this._celesta(783.99 * pJit, 0.68, 0.048, 0.004, pan - 0.10, false);
        this._celesta(1174.66 * pJit, 0.52, 0.024, 0.024, pan + 0.12, false);
        this._celesta(2160.0 * pJit, 0.28, 0.009, 0.008, pan + 0.04, false);
      });
    }

    // 切换手工花壳包装纸：柔和折纸沙沙 ASMR（带有机滤波变化）
    playPaperRustle() {
      this._runWhenReady(() => {
        const sr = this.ctx.sampleRate;
        const fJit = this._organicJitter('paper_f', 0.07);
        const len = Math.floor(sr * 0.19);
        const buf = this.ctx.createBuffer(1, len, sr);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const t = i / len;
          const env = Math.sin(t * Math.PI) * (0.55 + 0.45 * Math.sin(t * Math.PI * 3));
          data[i] = (Math.random() * 2 - 1) * env;
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1720 * fJit;
        bp.Q.value = 0.85;
        const g = this.ctx.createGain();
        g.gain.value = 0.18;
        src.connect(bp);
        bp.connect(g);
        this._connectOut(g, true, (Math.random() - 0.5) * 0.18, false);
        src.start();
      });
    }

    // ✂️ 黄铜花剪咔嚓修剪 ASMR（双段剪刃咬合 + 清脆折枝微响，±5.5% 微扰）
    playScissorsSnip() {
      this._runWhenReady(() => {
        const now = this.ctx.currentTime;
        const sr = this.ctx.sampleRate;
        const pJit = this._organicJitter('snip_p', 0.055);
        const fJit = this._organicJitter('snip_f', 0.08);
        const pan = 0.08 + (Math.random() - 0.5) * 0.14;

        // 1) 黄铜双刃干脆擦合噪声
        const len = Math.floor(sr * 0.095);
        const buf = this.ctx.createBuffer(1, len, sr);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const p = i / len;
          const bladeSlide = Math.exp(-i / (sr * 0.015));
          const bladeClose = p > 0.24 ? Math.exp(-(p - 0.24) * 18) * 0.72 : 0;
          data[i] = (Math.random() * 2 - 1) * (bladeSlide + bladeClose);
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 2650 * fJit;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'peaking';
        bp.frequency.value = 3900 * fJit;
        bp.gain.value = 3.2;
        const g = this.ctx.createGain();
        g.gain.value = 0.20;
        src.connect(hp);
        hp.connect(bp);
        bp.connect(g);
        this._connectOut(g, true, pan, false);
        src.start(now);

        // 2) 鲜嫩花茎被剪断的细微清脆一“咔”
        const snap = this.ctx.createOscillator();
        const gSnap = this.ctx.createGain();
        snap.type = 'triangle';
        snap.frequency.setValueAtTime(520 * pJit, now + 0.012);
        snap.frequency.exponentialRampToValueAtTime(210 * pJit, now + 0.042);
        gSnap.gain.setValueAtTime(0.0001, now + 0.012);
        gSnap.gain.linearRampToValueAtTime(0.032, now + 0.016);
        gSnap.gain.exponentialRampToValueAtTime(0.0001, now + 0.046);
        snap.connect(gSnap);
        this._connectOut(gSnap, false, pan, false);
        snap.start(now + 0.012);
        snap.stop(now + 0.052);

        // 3) 精致黄铜尾鸣
        this._celesta(1975.5 * pJit, 0.17, 0.024, 0.012, pan + 0.04, false);
      });
    }

    // 🍃 专属摘叶/打叶轻盈清脆声（柔韧折叶 + 叶片轻颤，±5.5% 微扰）
    playDeleaf() {
      this._runWhenReady(() => {
        const now = this.ctx.currentTime;
        const sr = this.ctx.sampleRate;
        const pJit = this._organicJitter('deleaf_p', 0.055);
        const fJit = this._organicJitter('deleaf_f', 0.085);
        const pan = (Math.random() - 0.5) * 0.22;

        const len = Math.floor(sr * 0.082);
        const buf = this.ctx.createBuffer(1, len, sr);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const env = Math.sin((i / len) * Math.PI) * Math.exp(-i / (sr * 0.032));
          data[i] = (Math.random() * 2 - 1) * env;
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 2250 * fJit;
        bp.Q.value = 1.35;
        const g = this.ctx.createGain();
        g.gain.value = 0.17;
        src.connect(bp);
        bp.connect(g);
        this._connectOut(g, true, pan, false);
        src.start(now);

        // 轻嫩叶柄弹脱感
        this._woodMarimbaTone(740 * pJit, 0.085, 0.022, 0.006, pan * 0.6, false);
        this._harpPluck(880 * pJit, 0.24, 0.023, 0.016, pan, false);
      });
    }

    // 🐚 珍珠发光贝壳叮咚入罐音（双音晶莹泛音 + 连续收贝壳自然微升 + ±4.5% 微扰）
    playCoin() {
      this._runWhenReady(() => {
        const nowMs = Date.now();
        if (nowMs - this._lastCoinAt < 650) {
          this._coinBurstIdx = Math.min(4, this._coinBurstIdx + 1);
        } else {
          this._coinBurstIdx = 0;
        }
        this._lastCoinAt = nowMs;

        const burstMul = Math.pow(2, (this._coinBurstIdx * 0.7) / 12);
        const j = this._organicJitter('coin_p', 0.045) * burstMul;
        const panBase = -0.18 + (Math.random() - 0.5) * 0.16;

        // 温润陶罐轻碰 + 晶莹双珠叮咚
        this._woodMarimbaTone(587.33 * j, 0.11, 0.022, 0, panBase, false);
        this._celesta(1174.66 * j, 0.55, 0.042, 0.008, panBase, false);
        this._celesta(1567.98 * j, 0.72, 0.048, 0.075, panBase - 0.14, false);
      });
    }

    // 🎁 居民以物易物赠予柜台纪念信物时的魔法竖琴瀑布音
    playKeepsakeGift() {
      this._runWhenReady(() => {
        const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
        notes.forEach((f, i) => {
          this._harpPluck(f, 1.38, 0.042, i * 0.065, -0.3 + i * 0.12, false);
          if (i >= 3) this._celesta(f * 2, 1.15, 0.019, i * 0.065 + 0.02, 0.2, false);
        });
      });
    }

    // 交付成功与高分美学惊喜：吉卜力大九和弦竖琴与钢片琴柔光和鸣
    playSuccessChime() {
      this._runWhenReady(() => {
        const notes = [523.25, 659.25, 783.99, 987.77, 1318.51];
        this._feltPiano(261.63, 1.6, 0.032, 0, -0.18, false);
        notes.forEach((f, i) => {
          this._harpPluck(f, 1.48, 0.045, i * 0.08, -0.25 + i * 0.12, false);
          this._celesta(f * 2, 1.35, 0.021, i * 0.08 + 0.02, 0.15, false);
        });
      });
    }

    // 温润厚实的木质火漆印章落印声 + 暖金尾韵
    playWaxSeal() {
      this._runWhenReady(() => {
        const now = this.ctx.currentTime;
        const j = this._organicJitter('wax', 0.04);
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(162 * j, now);
        osc.frequency.exponentialRampToValueAtTime(56, now + 0.13);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.17, now + 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
        osc.connect(g);
        this._connectOut(g, true, 0, false);
        osc.start(now);
        osc.stop(now + 0.19);
        this._celesta(1046.5 * j, 0.95, 0.042, 0.09, -0.1, false);
        this._celesta(1568.0 * j, 1.15, 0.034, 0.16, 0.15, false);
      });
    }

    // 轻柔木质游戏按键轻叩声（打开手账/翻页/点击木牌用，±5% 手作微扰）
    playUiClick() {
      this._runWhenReady(() => {
        const j = this._organicJitter('uiclick', 0.05);
        const pan = (Math.random() - 0.5) * 0.14;
        this._woodMarimbaTone(493.88 * j, 0.09, 0.022, 0, pan, false);
        this._harpPluck(587.33 * j, 0.13, 0.024, 0.004, pan, false);
      });
    }

    // 🧪 花香魔法喷雾噗嗤 + 星尘泛音 ASMR
    playMistSpray() {
      this._runWhenReady(() => {
        const sr = this.ctx.sampleRate;
        const fJit = this._organicJitter('mist_f', 0.05);
        const len = Math.floor(sr * 0.32);
        const buf = this.ctx.createBuffer(1, len, sr);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const t = i / len;
          const env = Math.pow(Math.sin(t * Math.PI), 0.75) * Math.exp(-t * 2.1);
          data[i] = (Math.random() * 2 - 1) * env;
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 3250 * fJit;
        const g = this.ctx.createGain();
        g.gain.value = 0.22;
        src.connect(hp);
        hp.connect(g);
        this._connectOut(g, true, 0.15, false);
        src.start();
        // 紧随清透魔法水光星尘泛音
        this._celesta(1318.5, 0.9, 0.034, 0.05, -0.2, false);
        this._celesta(1760.0, 1.0, 0.030, 0.13, 0.22, false);
        this._celesta(2093.0, 1.1, 0.026, 0.22, 0, false);
      });
    }

    // 🌊 河湾退潮浅沙轻挖音效（沙砾沙沙 + 小木铲入沙轻触 + 细小碎贝微响，±6% 有机微扰）
    playSandDig() {
      this._runWhenReady(() => {
        const now = this.ctx.currentTime;
        const sr = this.ctx.sampleRate;
        const pJit = this._organicJitter('sand_p', 0.06);
        const fJit = this._organicJitter('sand_f', 0.09);
        const pan = (Math.random() - 0.5) * 0.28;

        // 1) 潮湿河沙被小铲拨开的颗粒摩擦声（动态扫频）
        const len = Math.floor(sr * 0.165);
        const buf = this.ctx.createBuffer(1, len, sr);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const t = i / len;
          const grit = 0.72 + 0.28 * Math.sin(t * Math.PI * 11);
          data[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI) * grit;
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 1.05;
        bp.frequency.setValueAtTime(980 * fJit, now);
        bp.frequency.exponentialRampToValueAtTime(1680 * fJit, now + 0.095);
        bp.frequency.exponentialRampToValueAtTime(1120 * fJit, now + 0.16);
        const g = this.ctx.createGain();
        g.gain.value = 0.22;
        src.connect(bp);
        bp.connect(g);
        this._connectOut(g, true, pan, false);
        src.start(now);

        // 2) 小木铲触及沙床的柔和木钝触感
        const thud = this.ctx.createOscillator();
        const gThud = this.ctx.createGain();
        thud.type = 'sine';
        thud.frequency.setValueAtTime(175 * pJit, now);
        thud.frequency.exponentialRampToValueAtTime(84 * pJit, now + 0.065);
        gThud.gain.setValueAtTime(0.0001, now);
        gThud.gain.linearRampToValueAtTime(0.048, now + 0.01);
        gThud.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
        thud.connect(gThud);
        this._connectOut(gThud, false, pan * 0.5, false);
        thud.start(now);
        thud.stop(now + 0.085);
      });
    }

    // 🦀 小螃蟹噗嗤横跑逃走俏皮三音
    playCrabScuttle() {
      this._runWhenReady(() => {
        const j = this._organicJitter('crab', 0.045);
        this._harpPluck(698.46 * j, 0.16, 0.036, 0, -0.25, false);
        this._harpPluck(880.00 * j, 0.18, 0.036, 0.07, 0.05, false);
        this._harpPluck(1046.50 * j, 0.22, 0.040, 0.14, 0.3, false);
      });
    }

    // ============ 叙事节奏与手绘质感扩展音效 ============

    // 📖 新一日绘本章节幕卡：温暖柔毡钢琴大九和弦 + 晨光竖琴星尘滑音
    playChapterCurtain() {
      this._runWhenReady(() => {
        const pianoChord = [
          { f: 261.63, d: 0.00, p: -0.24, v: 0.050 }, // C4
          { f: 392.00, d: 0.06, p: -0.08, v: 0.046 }, // G4
          { f: 493.88, d: 0.12, p: 0.08, v: 0.042 },  // B4
          { f: 587.33, d: 0.18, p: 0.22, v: 0.044 }   // D5
        ];
        pianoChord.forEach((n) => {
          this._feltPiano(n.f, 2.55, n.v, n.d, n.p, false);
        });

        const harpShimmer = [
          { f: 659.25, d: 0.24, p: -0.28, v: 0.029 }, // E5
          { f: 783.99, d: 0.33, p: 0.04, v: 0.027 },  // G5
          { f: 987.77, d: 0.43, p: 0.28, v: 0.024 },  // B5
          { f: 1174.66, d: 0.54, p: 0.16, v: 0.020 }  // D6
        ];
        harpShimmer.forEach((n) => {
          this._harpPluck(n.f, 1.85, n.v, n.d, n.p, false);
        });

        this._celesta(1318.51, 1.8, 0.018, 0.62, -0.14, false);
      });
    }

    playOnboardStep() {
      this._runWhenReady(() => {
        this._woodMarimbaTone(440.00, 0.24, 0.050, 0.00, -0.12, false); // A4 柔木轻叩
        this._woodMarimbaTone(587.33, 0.34, 0.044, 0.075, 0.14, false); // D5 陶土上扬
        this._celesta(1174.66, 0.45, 0.014, 0.09, 0.16, false);         // 微光点缀
      });
    }

    // ✨ 暖灯连胜星光链：随连胜数平滑抬升调性与音符数的清透钢片琴星瀑（优雅封顶）
    playStreakChime(streakCount = 2) {
      this._runWhenReady(() => {
        const level = Math.max(1, Math.min(6, Math.floor(Number(streakCount) || 2)));
        const semitoneMap = [0, 0, 0, 2, 4, 5, 7];
        const semi = semitoneMap[level] || 0;
        const mul = Math.pow(2, semi / 12);

        const baseScale = [523.25, 659.25, 783.99, 1046.50, 1174.66, 1318.51];
        const noteCount = Math.min(baseScale.length, 3 + Math.max(0, level - 2));

        this._harpPluck(261.63 * mul, 1.35, 0.036, 0, -0.22, false);
        this._harpPluck(392.00 * mul, 1.25, 0.028, 0.04, 0.22, false);

        for (let i = 0; i < noteCount; i++) {
          const freq = baseScale[i] * mul;
          const delay = 0.03 + i * 0.068;
          const pan = -0.32 + (i / Math.max(1, noteCount - 1)) * 0.64;
          const vol = 0.036 + (i === noteCount - 1 ? 0.010 : 0);
          this._celesta(freq, 1.15 + i * 0.1, vol, delay, pan, false);
        }
      });
    }

    // 🌿 旧花急救焕新：清脆晨露水滴 + 轻柔叶影拂动 + 复生泛音
    playRescueRefresh() {
      this._runWhenReady(() => {
        const now = this.ctx.currentTime;

        const drop1 = this.ctx.createOscillator();
        const g1 = this.ctx.createGain();
        drop1.type = 'sine';
        drop1.frequency.setValueAtTime(540, now);
        drop1.frequency.exponentialRampToValueAtTime(1280, now + 0.075);
        g1.gain.setValueAtTime(0.0001, now);
        g1.gain.linearRampToValueAtTime(0.054, now + 0.008);
        g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
        drop1.connect(g1);
        this._connectOut(g1, true, -0.16, false);
        drop1.start(now);
        drop1.stop(now + 0.17);

        const t2 = now + 0.085;
        const drop2 = this.ctx.createOscillator();
        const g2 = this.ctx.createGain();
        drop2.type = 'sine';
        drop2.frequency.setValueAtTime(860, t2);
        drop2.frequency.exponentialRampToValueAtTime(1580, t2 + 0.065);
        g2.gain.setValueAtTime(0.0001, t2);
        g2.gain.linearRampToValueAtTime(0.031, t2 + 0.007);
        g2.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.13);
        drop2.connect(g2);
        this._connectOut(g2, true, 0.18, false);
        drop2.start(t2);
        drop2.stop(t2 + 0.15);

        const sr = this.ctx.sampleRate;
        const len = Math.floor(sr * 0.20);
        const buf = this.ctx.createBuffer(1, len, sr);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const p = i / len;
          const env = Math.sin(p * Math.PI) * (0.65 + 0.35 * Math.sin(p * Math.PI * 2.5)) * Math.exp(-p * 1.4);
          data[i] = (Math.random() * 2 - 1) * env;
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = buf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 3100;
        bp.Q.value = 1.5;
        const gLeaf = this.ctx.createGain();
        gLeaf.gain.value = 0.14;
        noise.connect(bp);
        bp.connect(gLeaf);
        this._connectOut(gLeaf, true, 0.08, false);
        noise.start(now + 0.03);

        this._harpPluck(987.77, 0.75, 0.028, 0.11, -0.1, false);
        this._celesta(1479.98, 0.95, 0.024, 0.18, 0.2, false);
      });
    }

    // ============ 主菜单 / 手账 / 存档质感交互音效 ============

    // 🪶 菜单悬停轻触：极轻柔的木珠微叩（带 55ms 防抖与微扰，绝不吵闹）
    playMenuHover() {
      try {
        if (this.muted || !this.ctx || this.ctx.state !== 'running' || this.sfxVolume <= 0.001) return;
        const nowMs = Date.now();
        if (nowMs - this._lastHoverAt < 55) return;
        this._lastHoverAt = nowMs;
        const j = this._organicJitter('hover', 0.04);
        const pan = (Math.random() - 0.5) * 0.16;
        this._woodMarimbaTone(659.25 * j, 0.075, 0.017, 0, pan, false);
      } catch (_) {}
    }

    // 🪵 菜单确认按键：温润粘土木扣 + 柔和五度竖琴应答
    playMenuConfirm() {
      this._runWhenReady(() => {
        this._woodMarimbaTone(392.00, 0.18, 0.046, 0.00, -0.10, false); // G4 木质确认
        this._harpPluck(587.33, 0.42, 0.035, 0.04, 0.06, false);        // D5 温暖竖琴
        this._celesta(783.99, 0.55, 0.023, 0.09, 0.18, false);          // G5 柔和尾韵
      });
    }

    // 📖 手账/花市/设置翻页：棉纸沙沙翻页 ASMR + 轻微书脊落合声
    playBookTurn() {
      this._runWhenReady(() => {
        const now = this.ctx.currentTime;
        const sr = this.ctx.sampleRate;
        const fJit = this._organicJitter('book_f', 0.06);
        const len = Math.floor(sr * 0.21);
        const buf = this.ctx.createBuffer(1, len, sr);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const p = i / len;
          const env = Math.pow(Math.sin(p * Math.PI), 0.85) * (0.7 + 0.3 * Math.sin(p * Math.PI * 2));
          data[i] = (Math.random() * 2 - 1) * env;
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;

        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 1.05;
        bp.frequency.setValueAtTime(950 * fJit, now);
        bp.frequency.exponentialRampToValueAtTime(2150 * fJit, now + 0.09);
        bp.frequency.exponentialRampToValueAtTime(1150 * fJit, now + 0.20);

        const gPaper = this.ctx.createGain();
        gPaper.gain.setValueAtTime(0.17, now);

        src.connect(bp);
        bp.connect(gPaper);
        this._connectOut(gPaper, true, -0.12, false);
        src.start(now);

        const tap = this.ctx.createOscillator();
        const gTap = this.ctx.createGain();
        const tTap = now + 0.14;
        tap.type = 'sine';
        tap.frequency.setValueAtTime(230, tTap);
        tap.frequency.exponentialRampToValueAtTime(125, tTap + 0.06);
        gTap.gain.setValueAtTime(0.0001, tTap);
        gTap.gain.linearRampToValueAtTime(0.025, tTap + 0.008);
        gTap.gain.exponentialRampToValueAtTime(0.0001, tTap + 0.075);
        tap.connect(gTap);
        this._connectOut(gTap, false, 0.10, false);
        tap.start(tTap);
        tap.stop(tTap + 0.09);
      });
    }

    // 💾 存档保存/读取成功：皮面手账轻合 + 安心暖灯大九和弦微光
    playSaveChime() {
      this._runWhenReady(() => {
        const now = this.ctx.currentTime;
        const thump = this.ctx.createOscillator();
        const gT = this.ctx.createGain();
        thump.type = 'sine';
        thump.frequency.setValueAtTime(190, now);
        thump.frequency.exponentialRampToValueAtTime(86, now + 0.095);
        gT.gain.setValueAtTime(0.0001, now);
        gT.gain.linearRampToValueAtTime(0.052, now + 0.01);
        gT.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
        thump.connect(gT);
        this._connectOut(gT, true, -0.08, false);
        thump.start(now);
        thump.stop(now + 0.14);

        const notes = [523.25, 659.25, 783.99, 1174.66];
        notes.forEach((f, i) => {
          this._harpPluck(f, 1.05, 0.035, 0.04 + i * 0.065, -0.22 + i * 0.15, false);
          if (i >= 2) {
            this._celesta(f * 2, 1.15, 0.017, 0.06 + i * 0.065, 0.18, false);
          }
        });
      });
    }

    // ============ 招牌治愈系精雕音效 ============

    // 🐾 撸店宠橘猫「麦芽」：丝绒双层胸腔呼噜共鸣 + 温柔软萌呼噜喵呜 + 颈间古铜铃铛轻叮
    playCatPurr() {
      this._runWhenReady(() => {
        const now = this.ctx.currentTime;
        const pJit = this._organicJitter('cat_p', 0.045);

        // 1) 丝绒温暖双频胸腔呼噜（主低频 62Hz + 温暖胸腔共振 124Hz，独立正值包络调制绝无爆音）
        const purr1 = this.ctx.createOscillator();
        const purr2 = this.ctx.createOscillator();
        purr1.type = 'sine';
        purr2.type = 'triangle';
        purr1.frequency.setValueAtTime(62 * pJit, now);
        purr2.frequency.setValueAtTime(124 * pJit, now);

        const gP2 = this.ctx.createGain();
        gP2.gain.setValueAtTime(0.32, now);

        const chestLp = this.ctx.createBiquadFilter();
        chestLp.type = 'lowpass';
        chestLp.frequency.setValueAtTime(240, now);
        chestLp.Q.value = 1.2;

        // 25Hz 自然呼吸式呼噜颤动（始终保持正向振幅 [0.30, 0.96]）
        const modGain = this.ctx.createGain();
        modGain.gain.setValueAtTime(0.64, now);
        const lfo = this.ctx.createOscillator();
        const lfoDepth = this.ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(24.5 * pJit, now);
        lfoDepth.gain.setValueAtTime(0.30, now);
        lfo.connect(lfoDepth);
        lfoDepth.connect(modGain.gain);

        // 呼噜吸气-呼气温暖包络（持续 ~0.76s）
        const envPurr = this.ctx.createGain();
        envPurr.gain.setValueAtTime(0.0001, now);
        envPurr.gain.linearRampToValueAtTime(0.056, now + 0.11);
        envPurr.gain.linearRampToValueAtTime(0.036, now + 0.36);
        envPurr.gain.linearRampToValueAtTime(0.050, now + 0.50);
        envPurr.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);

        purr1.connect(chestLp);
        purr2.connect(gP2);
        gP2.connect(chestLp);
        chestLp.connect(modGain);
        modGain.connect(envPurr);
        this._connectOut(envPurr, true, 0.24, false);

        purr1.start(now);
        purr2.start(now);
        lfo.start(now);
        purr1.stop(now + 0.80);
        purr2.stop(now + 0.80);
        lfo.stop(now + 0.80);

        // 2) 软萌小呼噜喵呜（带微弱颤音的 F5 -> A5 -> G5 柔滑曲线）
        const meow = this.ctx.createOscillator();
        const meowVib = this.ctx.createOscillator();
        const meowVibG = this.ctx.createGain();
        const lpMeow = this.ctx.createBiquadFilter();
        const gMeow = this.ctx.createGain();
        lpMeow.type = 'lowpass';
        lpMeow.frequency.setValueAtTime(1550, now);
        meow.type = 'sine';
        meow.frequency.setValueAtTime(605 * pJit, now + 0.04);
        meow.frequency.exponentialRampToValueAtTime(905 * pJit, now + 0.17);
        meow.frequency.exponentialRampToValueAtTime(695 * pJit, now + 0.34);

        meowVib.type = 'sine';
        meowVib.frequency.setValueAtTime(22, now);
        meowVibG.gain.setValueAtTime(14, now);
        meowVib.connect(meowVibG);
        meowVibG.connect(meow.frequency);

        gMeow.gain.setValueAtTime(0.0001, now + 0.04);
        gMeow.gain.linearRampToValueAtTime(0.032, now + 0.11);
        gMeow.gain.exponentialRampToValueAtTime(0.0001, now + 0.37);

        meow.connect(lpMeow);
        lpMeow.connect(gMeow);
        this._connectOut(gMeow, true, 0.28, false);
        meow.start(now + 0.04);
        meowVib.start(now + 0.04);
        meow.stop(now + 0.39);
        meowVib.stop(now + 0.39);

        // 3) 颈间小黄铜铃铛双层清脆轻闪
        this._celesta(2093.0 * pJit, 0.48, 0.017, 0.055, 0.30, false);
        this._celesta(3135.96 * pJit, 0.32, 0.008, 0.095, 0.36, false);
      });
    }

    // 💧 窗台陶盆浇水：立体声细瓷壶嘴水流瀑布 + 5 颗跃动晶莹水珠叮咚 + 润土暖息
    playWaterPour() {
      this._runWhenReady(() => {
        const now = this.ctx.currentTime;
        const sr = this.ctx.sampleRate;
        const fJit = this._organicJitter('water_f', 0.05);

        // 1) 立体声细瓷壶水流倾泻声（带自然气泡脉动与温润共振扫频）
        const len = Math.floor(sr * 0.56);
        const buf = this.ctx.createBuffer(2, len, sr);
        for (let ch = 0; ch < 2; ch++) {
          const data = buf.getChannelData(ch);
          let lp = 0;
          for (let i = 0; i < len; i++) {
            const p = i / len;
            const bubbleMod = 0.62 + 0.38 * Math.sin(p * Math.PI * (10 + ch * 2.5));
            const env = Math.pow(Math.sin(p * Math.PI), 0.72) * bubbleMod;
            const w = Math.random() * 2 - 1;
            lp = lp * 0.45 + w * 0.55;
            data[i] = lp * env;
          }
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;

        // 壶嘴清亮水线频段
        const bpMain = this.ctx.createBiquadFilter();
        bpMain.type = 'bandpass';
        bpMain.Q.value = 1.35;
        bpMain.frequency.setValueAtTime(1180 * fJit, now);
        bpMain.frequency.exponentialRampToValueAtTime(2380 * fJit, now + 0.27);
        bpMain.frequency.exponentialRampToValueAtTime(1420 * fJit, now + 0.54);

        // 陶盆润土柔和低频水泽声
        const bpSoil = this.ctx.createBiquadFilter();
        bpSoil.type = 'bandpass';
        bpSoil.Q.value = 1.6;
        bpSoil.frequency.setValueAtTime(520 * fJit, now);
        bpSoil.frequency.exponentialRampToValueAtTime(760 * fJit, now + 0.45);

        const gMain = this.ctx.createGain();
        gMain.gain.setValueAtTime(0.115, now);
        const gSoil = this.ctx.createGain();
        gSoil.gain.setValueAtTime(0.065, now);

        src.connect(bpMain);
        bpMain.connect(gMain);
        this._connectOut(gMain, true, 0.02, false);

        src.connect(bpSoil);
        bpSoil.connect(gSoil);
        this._connectOut(gSoil, true, -0.06, false);
        src.start(now);

        // 2) 五颗晶莹错落跃动水珠（由低到高轻盈溅落）
        const drops = [783.99, 987.77, 1174.66, 1396.91, 1567.98];
        drops.forEach((f, idx) => {
          const osc = this.ctx.createOscillator();
          const go = this.ctx.createGain();
          const t = now + 0.055 + idx * 0.088 + (Math.random() * 0.015);
          const df = f * (0.97 + Math.random() * 0.06);
          osc.type = 'sine';
          osc.frequency.setValueAtTime(df * 0.82, t);
          osc.frequency.exponentialRampToValueAtTime(df * 1.22, t + 0.072);
          go.gain.setValueAtTime(0.0001, t);
          go.gain.linearRampToValueAtTime(0.029 - idx * 0.002, t + 0.012);
          go.gain.exponentialRampToValueAtTime(0.0001, t + 0.135);
          osc.connect(go);
          this._connectOut(go, true, -0.24 + idx * 0.12, false);
          osc.start(t);
          osc.stop(t + 0.15);
        });

        // 3) 末尾一声轻柔润泽微光
        this._celesta(1567.98, 0.62, 0.014, 0.36, 0.16, false);
      });
    }

    // ✨ 秘传花语组合共鸣：暖钢琴底座 + 7 音华彩立体声竖琴琶音 + 钢片琴金星微光瀑
    playComboResonance() {
      this._runWhenReady(() => {
        // 温暖柔毡钢琴五度底座，令花语共鸣厚实而神圣
        this._feltPiano(261.63, 2.2, 0.036, 0.00, -0.22, false); // C4
        this._feltPiano(392.00, 2.1, 0.028, 0.03, 0.18, false);  // G4

        // 梦幻七音大九和弦竖琴涟漪（C5 - E5 - G5 - B5 - D6 - E6 - G6）
        const chord = [523.25, 659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98];
        chord.forEach((f, idx) => {
          const delay = 0.02 + idx * 0.056;
          const pan = -0.34 + (idx / (chord.length - 1)) * 0.68;
          this._harpPluck(f, 1.55, 0.036 - idx * 0.0018, delay, pan, false);
          if (idx >= 2) {
            this._celesta(f * 1.5, 1.25, 0.016, delay + 0.038, -pan * 0.65, false);
          }
        });

        // 顶部两颗星光钢片琴尾韵轻落
        this._celesta(2093.00, 1.35, 0.015, 0.44, -0.22, false);
        this._celesta(2637.02, 1.45, 0.012, 0.52, 0.26, false);
      });
    }

    // 🏮 插花台时光光影开关：古董黄铜拉绳珠链轻响 + 双段机械卡扣咔哒 + 暖灯微辉
    playLampSwitch() {
      this._runWhenReady(() => {
        const now = this.ctx.currentTime;
        const sr = this.ctx.sampleRate;
        const pJit = this._organicJitter('lamp_p', 0.045);

        // 1) 黄铜珠链轻拽微颤（0ms）
        const chainLen = Math.floor(sr * 0.038);
        const chainBuf = this.ctx.createBuffer(1, chainLen, sr);
        const cData = chainBuf.getChannelData(0);
        for (let i = 0; i < chainLen; i++) {
          const p = i / chainLen;
          cData[i] = (Math.random() * 2 - 1) * Math.sin(p * Math.PI) * Math.exp(-p * 3.5);
        }
        const chainSrc = this.ctx.createBufferSource();
        chainSrc.buffer = chainBuf;
        const chainBp = this.ctx.createBiquadFilter();
        chainBp.type = 'bandpass';
        chainBp.frequency.value = 4100 * pJit;
        chainBp.Q.value = 3.2;
        const gChain = this.ctx.createGain();
        gChain.gain.value = 0.15;
        chainSrc.connect(chainBp);
        chainBp.connect(gChain);
        this._connectOut(gChain, true, 0.14, false);
        chainSrc.start(now);

        // 2) 复古黄铜拉绳开关双段清脆咔-哒（24ms + 42ms）
        const tClick = now + 0.024;
        const click1 = this.ctx.createOscillator();
        const g1 = this.ctx.createGain();
        click1.type = 'triangle';
        click1.frequency.setValueAtTime(840 * pJit, tClick);
        click1.frequency.exponentialRampToValueAtTime(240 * pJit, tClick + 0.022);
        g1.gain.setValueAtTime(0.0001, tClick);
        g1.gain.linearRampToValueAtTime(0.056, tClick + 0.003);
        g1.gain.exponentialRampToValueAtTime(0.0001, tClick + 0.028);
        click1.connect(g1);
        this._connectOut(g1, false, 0.10, false);
        click1.start(tClick);
        click1.stop(tClick + 0.035);

        const tSnap = now + 0.044;
        const click2 = this.ctx.createOscillator();
        const g2 = this.ctx.createGain();
        click2.type = 'sine';
        click2.frequency.setValueAtTime(480 * pJit, tSnap);
        click2.frequency.exponentialRampToValueAtTime(165 * pJit, tSnap + 0.032);
        g2.gain.setValueAtTime(0.0001, tSnap);
        g2.gain.linearRampToValueAtTime(0.044, tSnap + 0.004);
        g2.gain.exponentialRampToValueAtTime(0.0001, tSnap + 0.042);
        click2.connect(g2);
        this._connectOut(g2, false, 0.08, false);
        click2.start(tSnap);
        click2.stop(tSnap + 0.048);

        // 3) 暖灯灯丝亮起/光影流转的一缕柔光微鸣
        this._feltPiano(523.25 * pJit, 0.55, 0.018, 0.052, 0.06, false);
        this._celesta(1046.5 * pJit, 0.58, 0.020, 0.058, 0.14, false);
      });
    }
  }

  global.ClayAudio = new ClayAtelierAudio();
})(window);
