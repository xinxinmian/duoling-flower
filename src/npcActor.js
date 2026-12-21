// src/npcActor.js — 《多灵球的花店 · 蜜桃海边》AAA 自然黏土偶微表演物理引擎 + 店宠橘猫「麦芽」动画控制器
// 60fps 阻尼弹簧 + 头颈与帽饰发梢二级滞后惯性 + 自然双速连眨 + 悬停好奇偏头 + 自然视线微扫视
// + 动态环境/天气边缘光同步 + 3D 手捏粘土情绪微粒物理 + 6 位居民差异化呼吸与说话节奏
// + 导出 window.NpcActor / window.ClayNpcActor（100% 向后兼容）与 window.ClayMaltAnimator（零系统 Emoji）

(function (global) {
  'use strict';

  const REDUCED_MOTION = !!(
    global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  // 6 位蜜桃湾居民各自的深度肢体性格参数（幅度克制温润，贴合 Pixar / 定格粘土偶生命感）
  // 完整覆盖 shopData.js 的 6 个 walkStyle（brisk / bouncy / gentle / warm / glide / dash）
  // 并兼容 steady / graceful / artistic 别名映射
  const BASE_TEMPERAMENTS = {
    brisk: {
      id: 'brisk',
      idleAmp: 1.00,
      talkAmp: 1.06,
      nodAmp: 1.12,
      swayFreq: 1.06,
      breathRate: 1.08,
      breathDepth: 1.02,
      stiffness: 158,
      damping: 16.4,
      headLag: 0.92,
      saccadeRate: 1.12,
      microMin: 3.1,
      microMax: 5.5,
      speechCadence: 2,   // 阿莫：热心真挚，每两拍干脆轻点头
      tiltBias: 1.04,
      glanceCounterBias: 0.34
    },
    bouncy: {
      id: 'bouncy',
      idleAmp: 1.20,
      talkAmp: 1.18,
      nodAmp: 1.18,
      swayFreq: 1.24,
      breathRate: 1.24,
      breathDepth: 1.18,
      stiffness: 178,
      damping: 14.6,
      headLag: 1.12,
      saccadeRate: 1.28,
      microMin: 2.3,
      microMax: 4.3,
      speechCadence: 2,   // 露露：活泼轻盈，弹性呼吸与小歪头最丰富
      tiltBias: 1.28,
      glanceCounterBias: 0.40
    },
    gentle: {
      id: 'gentle',
      idleAmp: 0.78,
      talkAmp: 0.80,
      nodAmp: 0.88,
      swayFreq: 0.74,
      breathRate: 0.72,
      breathDepth: 0.90,
      stiffness: 112,
      damping: 17.4,
      headLag: 0.76,
      saccadeRate: 0.70,
      microMin: 4.8,
      microMax: 8.2,
      speechCadence: 3,   // 布朗爷爷（steady/gentle）：沉稳钟摆呼吸、从容三拍颔首
      tiltBias: 0.72,
      glanceCounterBias: 0.45
    },
    warm: {
      id: 'warm',
      idleAmp: 0.82,
      talkAmp: 0.84,
      nodAmp: 0.94,
      swayFreq: 0.80,
      breathRate: 0.78,
      breathDepth: 0.94,
      stiffness: 118,
      damping: 16.8,
      headLag: 0.86,
      saccadeRate: 0.78,
      microMin: 4.1,
      microMax: 7.0,
      speechCadence: 3,   // 玛莎奶奶：舒缓慈祥、温柔前倾轻点
      tiltBias: 0.85,
      glanceCounterBias: 0.38
    },
    glide: {
      id: 'glide',
      idleAmp: 0.92,
      talkAmp: 0.94,
      nodAmp: 0.96,
      swayFreq: 0.90,
      breathRate: 0.88,
      breathDepth: 0.98,
      stiffness: 128,
      damping: 15.2,
      headLag: 1.24,      // 薇薇安（graceful/glide）：圆舞曲般绵长柔美的头颈余韵
      saccadeRate: 0.86,
      microMin: 3.7,
      microMax: 6.6,
      speechCadence: 3,
      tiltBias: 1.12,
      glanceCounterBias: 0.36
    },
    dash: {
      id: 'dash',
      idleAmp: 1.10,
      talkAmp: 1.10,
      nodAmp: 1.06,
      swayFreq: 1.14,
      breathRate: 1.15,
      breathDepth: 1.08,
      stiffness: 168,
      damping: 15.0,
      headLag: 1.08,
      saccadeRate: 1.32,  // 诺亚（artistic/dash）：画家式敏锐观察视线与好奇歪头取景
      microMin: 2.6,
      microMax: 4.8,
      speechCadence: 2,
      tiltBias: 1.22,
      glanceCounterBias: 0.56
    }
  };

  const TEMPERAMENTS = {
    brisk:    BASE_TEMPERAMENTS.brisk,
    bouncy:   BASE_TEMPERAMENTS.bouncy,
    gentle:   BASE_TEMPERAMENTS.gentle,
    steady:   BASE_TEMPERAMENTS.gentle,
    warm:     BASE_TEMPERAMENTS.warm,
    glide:    BASE_TEMPERAMENTS.glide,
    graceful: BASE_TEMPERAMENTS.glide,
    dash:     BASE_TEMPERAMENTS.dash,
    artistic: BASE_TEMPERAMENTS.dash
  };

  // 13 种自然交流与 AAA 微表演语境基础姿态（x, y, rot, yaw, pitch, scale）
  // 完整保留原有 9 种姿态，新增 celebrate / happy / surprised / touched 一等微表演姿态
  const MOOD_POSES = {
    neutral:   { x: 0,   y: 0,   rot: 0,    yaw: 0,    pitch: 0,    scale: 1.000 },
    greet:     { x: 4,   y: -3,  rot: 1.6,  yaw: 3.2,  pitch: -1.5, scale: 1.015 },
    shy:       { x: -4,  y: 3.5, rot: -2.8, yaw: -3.0, pitch: 2.6,  scale: 0.986 },
    explain:   { x: 7,   y: -2,  rot: 1.5,  yaw: 4.5,  pitch: -0.8, scale: 1.018 },
    budget:    { x: 4,   y: 1.5, rot: -1.6, yaw: 2.8,  pitch: 1.2,  scale: 1.008 },
    confide:   { x: 11,  y: -5.5,rot: 2.4,  yaw: 5.8,  pitch: 2.2,  scale: 1.045 },
    delighted: { x: 5,   y: -6,  rot: 2.0,  yaw: 4.0,  pitch: -2.5, scale: 1.032 },
    admire:    { x: 7,   y: 3.2, rot: 2.8,  yaw: 5.4,  pitch: 5.0,  scale: 1.022 },
    awaiting:  { x: 3,   y: -1,  rot: 1.0,  yaw: 2.2,  pitch: -0.5, scale: 1.006 },
    celebrate: { x: 6,   y: -7.2,rot: 2.4,  yaw: 4.6,  pitch: -3.0, scale: 1.038 },
    happy:     { x: 4.5, y: -4.5,rot: 1.8,  yaw: 3.6,  pitch: -1.8, scale: 1.024 },
    surprised: { x: -3,  y: -5.2,rot: -2.4, yaw: -2.2, pitch: -3.4, scale: 1.026 },
    touched:   { x: 8.5, y: -2.6,rot: 2.6,  yaw: 4.4,  pitch: 1.6,  scale: 1.030 }
  };

  let sharedEnvMood = 'sunny';

  // 玩家鼠标悬停不同互动区时，人物做出的细腻倾听反应
  const FOCUS_OFFSETS = {
    none:    { x: 0,  y: 0,   rot: 0,    yaw: 0,    pitch: 0,    scale: 0 },
    arrange: { x: 6,  y: -4,  rot: 2.1,  yaw: 3.8,  pitch: -1.8, scale: 0.022 }, // 悬停「低头插花」：开心前倾期待
    ask:     { x: 4,  y: -2,  rot: 4.2,  yaw: -2.6, pitch: -2.2, scale: 0.014 }, // 悬停「细问一句」：好奇偏头等你开口
    slip:    { x: 7,  y: 2,   rot: 2.6,  yaw: 4.8,  pitch: 3.4,  scale: 0.008 }, // 看心愿便签：微垂眼看便签
    market:  { x: -5, y: -1,  rot: -2.4, yaw: -4.2, pitch: -0.8, scale: 0.000 }, // 悬停「逛花市」：微微瞥向门口
    counter: { x: 4,  y: 3,   rot: 1.8,  yaw: 2.6,  pitch: 4.2,  scale: 0.008 }  // 悬停柜台作品/信物：低头欣赏柜台
  };

  // 克制暖釉手绘小神态符号（纯 SVG，零系统 Emoji）
  const SIGN_SVGS = {
    question: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.2 9.1c0-2 1.5-3.4 3.5-3.4 2 0 3.4 1.2 3.4 2.9 0 1.6-1 2.4-2.1 3.1-.9.6-1.4 1.1-1.4 2.2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="12.6" cy="17.8" r="1.5" fill="currentColor"/></svg>',
    dots:     '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6.5" cy="12.5" r="2" fill="currentColor"/><circle cx="12" cy="12.5" r="2" fill="currentColor"/><circle cx="17.5" cy="12.5" r="2" fill="currentColor"/></svg>',
    note:     '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17.2a2.4 2.4 0 1 1-1.8-2.3V7.4l8.8-2v8.8a2.4 2.4 0 1 1-1.8-2.3V8.2l-5.2 1.2v7.8z" fill="currentColor"/></svg>',
    sparkle:  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.2 6.3 6.3 2.2-6.3 2.2L12 19.5l-2.2-6.3-6.3-2.2 6.3-2.2z" fill="currentColor"/></svg>',
    heart:    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.2C7 16.5 4 13.4 4 9.5A4.4 4.4 0 0 1 8.4 5.1c1.6 0 2.9.8 3.6 2 .7-1.2 2-2 3.6-2A4.4 4.4 0 0 1 20 9.5c0 3.9-3 7-8 10.7z" fill="currentColor"/></svg>',
    exclaim:  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5v9.2" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="18.2" r="1.7" fill="currentColor"/></svg>'
  };

  const CHANNELS = ['x', 'y', 'rot', 'yaw', 'pitch', 'sx', 'sy'];

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function createPuppet(opts) {
    const state = {
      name: opts.name || 'lobby',
      getStage: opts.getStage,
      getTarget: opts.getTarget,
      getRigCanvas: opts.getRigCanvas || null,
      getAura: opts.getAura || null,
      getSignHost: opts.getSignHost || null,
      isYielding: opts.isYielding || (() => false),
      temp: TEMPERAMENTS.brisk,
      mood: 'neutral',
      focus: 'none',
      talking: false,
      pointerX: 0, // -1 .. 1
      pointerY: 0, // -1 .. 1
      lastPointerAt: 0,
      cursorSmoothX: 0,
      cursorSmoothY: 0,
      // 自然眼部微扫视（micro-saccades）+ 情境轻瞥（贝壳柜台花束 / 对话便签 / 思考抬眼）
      saccadeX: 0,
      saccadeY: 0,
      saccadeTgtX: 0,
      saccadeTgtY: 0,
      nextSaccadeAt: 1.0 + Math.random() * 1.2,
      glanceX: 0,
      glanceY: 0,
      glanceUntil: 0,
      nextGlanceAt: 3.4 + Math.random() * 3.0,
      gazeX: 0,
      gazeY: 0,
      phaseOffset: Math.random() * 12,
      nextMicroAt: 2.8 + Math.random() * 2.5,
      microActive: null,
      lastSignAt: 0,
      signTimer: 0,
      gestureTimers: [],
      // Live2D 级实时面部状态（自然双速连眨 + 口型 + 月牙笑眼 + 腮红 + 眉弧 + 鼓腮 + 惊喜睁大）
      nextBlinkAt: 1.8 + Math.random() * 2.2,
      blinkProg: -1,
      blinkDur: 0.165,
      blinkDouble: false,
      blinkDoubleNextDur: 0.108,
      mouthOpen: 0,
      mouthTarget: 0,
      mouthDecayAt: 0,
      mouthShape: 'a',
      happyEyes: 0,
      happyBurstUntil: 0,
      blush: 0,
      blushBoost: 0,
      blushBoostUntil: 0,
      browLift: 0,
      browLiftBoost: 0,
      browLiftBoostUntil: 0,
      browSympathy: 0,
      browJoy: 0,
      browAsym: 0,
      browAsymTarget: 0,
      browAsymUntil: 0,
      cheekPuff: 0,
      cheekPuffUntil: 0,
      eyePop: 0,
      eyePopUntil: 0,
      warmGlow: 0,
      // 悬停靠近居民时的温暖好奇偏头状态
      hoverTarget: 0,
      hoverMix: 0,
      hoverSide: 1,
      // 头颈滞后 + 帽饰/发梢二级弹簧跟随惯性状态
      headLagX: 0,
      headLagY: 0,
      accLagX: 0,
      accVelX: 0,
      accLagY: 0,
      accVelY: 0,
      accBounce: 0,
      accBounceVel: 0,
      // 3D 手捏粘土情绪微粒物理池（仅在 celebrate/surprised/touched/greet 等节点柔和绽放）
      sparkles: [],
      lastSparkleAt: 0,
      // 阻尼弹簧状态
      val: { x: 0, y: 0, rot: 0, yaw: 0, pitch: 0, sx: 1, sy: 1 },
      vel: { x: 0, y: 0, rot: 0, yaw: 0, pitch: 0, sx: 0, sy: 0 },
      // 瞬时动作冲量偏移（保留字段结构向后兼容）
      imp: { x: 0, y: 0, rot: 0, yaw: 0, pitch: 0, sx: 0, sy: 0 },
      hadInlineTransform: false,
      wasPokedYield: false
    };

    function clearGestureTimers() {
      for (let i = 0; i < state.gestureTimers.length; i++) {
        clearTimeout(state.gestureTimers[i]);
      }
      state.gestureTimers.length = 0;
    }

    function scheduleGesture(fn, delayMs) {
      const id = setTimeout(() => {
        const idx = state.gestureTimers.indexOf(id);
        if (idx >= 0) state.gestureTimers.splice(idx, 1);
        fn();
      }, delayMs);
      state.gestureTimers.push(id);
      return id;
    }

    function resetSprings() {
      CHANNELS.forEach((k) => {
        state.val[k] = (k === 'sx' || k === 'sy') ? 1 : 0;
        state.vel[k] = 0;
        state.imp[k] = 0;
      });
      state.headLagX = 0;
      state.headLagY = 0;
      state.accLagX = 0;
      state.accVelX = 0;
      state.accLagY = 0;
      state.accVelY = 0;
      state.accBounce = 0;
      state.accBounceVel = 0;
    }

    // 发射 3D 手捏粘土情绪微粒（在画布头肩四周轻盈弹起飘散，克制典雅）
    function spawnSparkles(presetOrKind, count) {
      const nowMs = performance.now();
      if (presetOrKind !== 'force' && nowMs - state.lastSparkleAt < 260 && state.sparkles.length >= 6) return;
      state.lastSparkleAt = nowMs;

      let kinds = ['star', 'star', 'note'];
      let total = count || 3;
      if (presetOrKind === 'celebrate' || presetOrKind === 'delighted') {
        kinds = ['star', 'heart', 'star', 'note', 'heart'];
        total = count || 5;
      } else if (presetOrKind === 'happy') {
        kinds = ['star', 'heart', 'note'];
        total = count || 3;
      } else if (presetOrKind === 'surprised' || presetOrKind === 'poke') {
        kinds = ['star', 'note', 'star'];
        total = count || 3;
      } else if (presetOrKind === 'touched' || presetOrKind === 'confide') {
        kinds = ['heart', 'heart', 'star'];
        total = count || 4;
      } else if (presetOrKind === 'greet' || presetOrKind === 'wave') {
        kinds = ['note', 'star'];
        total = count || 2;
      } else if (presetOrKind === 'star' || presetOrKind === 'heart' || presetOrKind === 'note') {
        kinds = [presetOrKind];
        total = count || 3;
      }

      const anchors = [
        { x: 0.12, y: 0.14, dir: -1 },
        { x: 0.88, y: 0.16, dir: 1 },
        { x: 0.18, y: 0.30, dir: -1 },
        { x: 0.84, y: 0.32, dir: 1 },
        { x: 0.50, y: 0.04, dir: 0 }
      ];

      for (let i = 0; i < total; i++) {
        if (state.sparkles.length >= 9) state.sparkles.shift();
        const kind = kinds[i % kinds.length];
        const anchor = anchors[(i + Math.floor(Math.random() * anchors.length)) % anchors.length];
        const jx = (Math.random() - 0.5) * 0.12;
        const jy = (Math.random() - 0.5) * 0.08;
        state.sparkles.push({
          kind,
          x: clamp(anchor.x + jx, -0.04, 1.04),
          y: clamp(anchor.y + jy, -0.03, 0.42),
          vx: anchor.dir * (0.045 + Math.random() * 0.04) + (Math.random() - 0.5) * 0.03,
          vy: -(0.095 + Math.random() * 0.055),
          age: -i * 0.07,
          life: 1.15 + Math.random() * 0.45,
          size: (kind === 'heart' ? 8.2 : (kind === 'note' ? 8.8 : 8.4)) + Math.random() * 2.2,
          scale: 0,
          scaleVel: 0,
          rot: (Math.random() - 0.5) * 0.35,
          swayPhase: Math.random() * Math.PI * 2,
          alpha: 0
        });
      }
    }

    function setTemperament(styleName) {
      state.temp = TEMPERAMENTS[styleName] || TEMPERAMENTS.brisk;
      clearGestureTimers();
      state.cheekPuffUntil = 0;
      state.eyePopUntil = 0;
      state.blushBoostUntil = 0;
      state.browLiftBoostUntil = 0;
      state.browAsymUntil = 0;
    }

    function setAuraClass(mood) {
      const aura = state.getAura ? state.getAura() : null;
      if (!aura) return;
      aura.classList.remove('mood-shy', 'mood-confide', 'mood-delighted', 'mood-greet', 'mood-explain');
      const mapped = (mood === 'celebrate' || mood === 'happy')
        ? 'delighted'
        : (mood === 'touched' ? 'confide' : (mood === 'surprised' ? 'greet' : mood));
      if (mapped === 'shy' || mapped === 'confide' || mapped === 'delighted' || mapped === 'greet' || mapped === 'explain') {
        aura.classList.add('mood-' + mapped);
      }
    }

    function showSign(kind, durationMs = 1550, force = false) {
      const host = state.getSignHost ? state.getSignHost() : null;
      if (!host || !SIGN_SVGS[kind]) return;
      const now = Date.now();
      if (!force && now - state.lastSignAt < 920) return;
      state.lastSignAt = now;
      host.innerHTML = SIGN_SVGS[kind];
      host.className = 'npc-act-sign sign-' + kind;
      void host.offsetWidth;
      host.classList.add('show');
      if (state.signTimer) clearTimeout(state.signTimer);
      state.signTimer = setTimeout(() => {
        if (host) host.classList.remove('show');
      }, durationMs);
    }

    function hideSign() {
      const host = state.getSignHost ? state.getSignHost() : null;
      if (host) host.classList.remove('show');
    }

    function impulse(dx, dy, drot, dyaw, dpitch, dsx, dsy) {
      if (REDUCED_MOTION) return;
      state.vel.x += (dx || 0);
      state.vel.y += (dy || 0);
      state.vel.rot += (drot || 0);
      state.vel.yaw += (dyaw || 0);
      state.vel.pitch += (dpitch || 0);
      state.vel.sx += (dsx || 0);
      state.vel.sy += (dsy || 0);
    }

    function setGlance(gx, gy, durationSec) {
      state.glanceX = clamp(gx, -0.85, 0.85);
      state.glanceY = clamp(gy, -0.75, 0.75);
      state.glanceUntil = performance.now() / 1000 + durationSec;
    }

    function triggerBlink(fast, doubleBlink, soft) {
      state.blinkProg = 0;
      state.blinkDur = fast ? 0.105 : (soft ? 0.235 : 0.165);
      state.blinkDouble = !!doubleBlink;
      state.blinkDoubleNextDur = fast ? 0.098 : 0.112;
    }

    function triggerPokeFacial(withBodyHop) {
      const nowMs = performance.now();
      // 俏皮惊喜眨眼跳动（快速 blink-pop）+ 鼓腮微红 + 微抬眉 + 立体粘土惊喜星
      triggerBlink(true, false);
      state.eyePopUntil = nowMs + 680;
      state.cheekPuffUntil = nowMs + 860;
      state.blushBoost = 0.62;
      state.blushBoostUntil = nowMs + 1250;
      state.browLiftBoost = 0.72;
      state.browLiftBoostUntil = nowMs + 780;
      setGlance(0, -0.18, 0.72);
      spawnSparkles('surprised', 3);
      if (withBodyHop && !REDUCED_MOTION) {
        const a = state.temp.nodAmp;
        impulse(0, -30 * a, -14 * a, -8, -14 * a, -0.08, 0.13);
        scheduleGesture(() => {
          impulse(4, 16 * a, 16 * a, 10, 8 * a, 0.06, -0.08);
        }, 140);
        scheduleGesture(() => {
          impulse(-2, -8 * a, -8 * a, -4, -4, -0.02, 0.04);
        }, 290);
        showSign('exclaim', 1200, true);
      } else if (!REDUCED_MOTION) {
        // 紧随 CSS .poked 弹跳结束后的轻柔面部余韵与微小回正晃动
        impulse(2, -8, 9, 6, -5, -0.025, 0.04);
      }
    }

    function setMood(mood, optsMood) {
      const m = MOOD_POSES[mood] ? mood : 'neutral';
      const changed = state.mood !== m;
      state.mood = m;
      setAuraClass(m);
      const nowMs = performance.now();

      if (m === 'confide' || m === 'touched') {
        // 温情倾诉/感动：先略微害羞垂眸，再温暖抬眸注视花艺师 + 柔红腮红 + 柔红手捏粘土心
        state.blushBoost = m === 'touched' ? 0.34 : 0.22;
        state.blushBoostUntil = nowMs + 2400;
        setGlance(-0.22, 0.24, 0.55);
        spawnSparkles('touched', m === 'touched' ? 4 : 3);
        scheduleGesture(() => {
          if (state.mood === m) setGlance(0.06, -0.06, 1.35);
        }, 560);
      } else if (m === 'admire') {
        setGlance(0.36, 0.44, 2.2);
      } else if (m === 'delighted' || m === 'celebrate' || m === 'happy') {
        state.happyBurstUntil = Math.max(state.happyBurstUntil, nowMs + (m === 'celebrate' ? 2200 : 1550));
        state.blushBoost = m === 'celebrate' ? 0.42 : 0.32;
        state.blushBoostUntil = nowMs + 2000;
        spawnSparkles(m === 'happy' ? 'happy' : 'celebrate', m === 'celebrate' ? 5 : 4);
      } else if (m === 'surprised') {
        triggerBlink(true, false);
        state.eyePopUntil = nowMs + 950;
        state.browLiftBoost = 0.78;
        state.browLiftBoostUntil = nowMs + 1150;
        setGlance(0, -0.16, 0.9);
        spawnSparkles('surprised', 3);
      } else if (m === 'greet') {
        state.browLiftBoost = 0.46;
        state.browLiftBoostUntil = nowMs + 1150;
        if (changed) spawnSparkles('greet', 2);
      }

      if (changed && !REDUCED_MOTION) {
        const a = state.temp.nodAmp;
        if (m === 'shy') {
          impulse(-10, 12, -16, -14, 14, 0.08, -0.10);
          setGlance(-0.34, 0.26, 1.15);
        } else if (m === 'confide' || m === 'touched') {
          impulse(22, -16, 12, 16, 10, -0.05, 0.09);
          scheduleGesture(() => {
            if (state.mood === m) impulse(6, 10 * a, 6, 8, 11 * a, 0.03, -0.04);
          }, 340);
          showSign('heart', 1800, true);
        } else if (m === 'explain') {
          impulse(16, -10, 9, 14, -6, -0.04, 0.06);
        } else if (m === 'budget') {
          // 掏兜算预算小动作：轻拍轻抬两小拍 + 向下瞥一眼小口袋
          setGlance(-0.18, 0.34, 0.85);
          impulse(8, 14, -14, 10, 8, 0.07, -0.09);
          scheduleGesture(() => {
            if (state.mood === 'budget') impulse(4, -22, 14, 6, -8, -0.05, 0.09);
          }, 170);
        } else if (m === 'delighted' || m === 'celebrate' || m === 'happy') {
          const hopBoost = m === 'celebrate' ? 1.18 : (m === 'happy' ? 0.86 : 1.0);
          impulse(12, -38 * a * hopBoost, 16 * hopBoost, 12, -16 * hopBoost, -0.10 * hopBoost, 0.16 * hopBoost);
          if (m === 'celebrate') {
            scheduleGesture(() => {
              if (state.mood === 'celebrate') impulse(-8, -24 * a, -14 * a, -8, -10, -0.06, 0.10);
            }, 240);
          }
          showSign('sparkle', 2000, true);
        } else if (m === 'surprised') {
          impulse(-10, -28 * a, -16 * a, -10, -16 * a, -0.08, 0.13);
          showSign('exclaim', 1400, true);
        } else if (m === 'admire') {
          impulse(14, 14, 12, 18, 22, 0.04, -0.05);
        } else if (m === 'greet') {
          impulse(10, -24 * a, 18, 14, -10, -0.06, 0.10);
          scheduleGesture(() => {
            if (state.mood === 'greet') impulse(-6, -14 * a, -16, -8, -4, 0, 0.05);
          }, 210);
        }
      }
      if (optsMood && optsMood.sign) {
        showSign(optsMood.sign, optsMood.signMs || 1500, !!optsMood.forceSign);
      }
    }

    function setFocus(focusName) {
      const f = FOCUS_OFFSETS[focusName] ? focusName : 'none';
      if (state.focus === f) return;
      state.focus = f;
      const nowMs = performance.now();
      if (f === 'ask') {
        state.browAsymTarget = 0.65;
        state.browAsymUntil = nowMs + 1400;
        setGlance(-0.08, -0.14, 1.1);
      } else if (f === 'counter' || f === 'slip') {
        setGlance(0.36, 0.42, 1.4);
      } else if (f === 'market') {
        setGlance(-0.46, -0.04, 1.0);
      } else if (f === 'arrange') {
        state.browLiftBoost = 0.38;
        state.browLiftBoostUntil = nowMs + 950;
        setGlance(0.18, 0.16, 0.9);
      }

      if (REDUCED_MOTION) return;
      if (f === 'ask') {
        impulse(6, -10, 18, -12, -10, -0.03, 0.05);
        showSign('question', 1200, false);
      } else if (f === 'arrange') {
        impulse(14, -14, 8, 12, -8, -0.03, 0.06);
      } else if (f === 'slip') {
        impulse(12, 8, 9, 14, 12, 0.02, -0.03);
      }
    }

    function setTalking(active) {
      const was = state.talking;
      state.talking = !!active;
      if (!state.talking) {
        state.mouthTarget = 0;
      }
      if (was && !state.talking && !REDUCED_MOTION) {
        // 话音刚落时的自然轻收尾颔首，进入温柔等待状态
        const a = state.temp.nodAmp;
        impulse(2, 10 * a, 6, 4, 8 * a, 0.03, -0.04);
      }
    }

    function triggerGesture(kind) {
      const nowMs = performance.now();
      const a = state.temp.nodAmp;

      if (kind === 'poke') {
        triggerPokeFacial(true);
        return;
      }

      if (kind === 'confide') {
        clearGestureTimers();
        setMood('confide', { sign: 'heart', signMs: 2100, forceSign: true });
        state.blushBoost = 0.34;
        state.blushBoostUntil = nowMs + 2400;
        if (!REDUCED_MOTION) {
          // 温柔前倾轻语 + 羞涩轻颔首
          impulse(18, -12, 9 * a, 14, 12 * a, -0.04, 0.07);
          scheduleGesture(() => {
            impulse(5, 14 * a, -5, 6, 14 * a, 0.03, -0.05);
          }, 260);
          scheduleGesture(() => {
            impulse(2, -8 * a, 4, 4, -6 * a, -0.015, 0.03);
          }, 480);
        }
        return;
      }

      if (kind === 'delight_admire') {
        clearGestureTimers();
        // 完整喜悦赏花演出弧线：惊喜抬身绽放月牙眼与腮红 -> 欢欣双点头 -> 温柔微躬细赏柜台花束！
        setMood('delighted');
        state.happyBurstUntil = nowMs + 2600;
        state.blushBoost = 0.42;
        state.blushBoostUntil = nowMs + 2800;
        state.browLiftBoost = 0.56;
        state.browLiftBoostUntil = nowMs + 1400;

        if (!REDUCED_MOTION) {
          // 第 1 次欣喜点头
          scheduleGesture(() => {
            impulse(5, 22 * a, 11 * a, 7, 22 * a, 0.065, -0.085);
            scheduleGesture(() => impulse(0, -18 * a, -6, 0, -16 * a, -0.04, 0.07), 130);
          }, 190);
          // 第 2 次开心连点 + 柔心徽章
          scheduleGesture(() => {
            impulse(3, 18 * a, -9 * a, 5, 18 * a, 0.05, -0.07);
            showSign('heart', 1800, true);
            scheduleGesture(() => impulse(0, -14 * a, 5, 0, -12 * a, -0.03, 0.05), 130);
          }, 490);
          // 温柔致谢微鞠躬并垂眸细赏柜台花束
          scheduleGesture(() => {
            triggerGesture('bow');
            scheduleGesture(() => {
              setMood('admire');
              setGlance(0.38, 0.46, 2.6);
            }, 460);
          }, 840);
        } else {
          scheduleGesture(() => setMood('admire'), 900);
        }
        return;
      }

      if (REDUCED_MOTION) return;

      if (kind === 'nod') {
        impulse(4, 18 * a, 10 * a, 6, 20 * a, 0.06, -0.08);
        scheduleGesture(() => impulse(0, -14 * a, -4, 0, -14 * a, -0.03, 0.05), 140);
      } else if (kind === 'bow') {
        // 收到花束后的真诚致谢微鞠躬（鞠躬刹那温柔轻闭眼）
        triggerBlink(false, false);
        impulse(8, 28 * a, 14 * a, 10, 36 * a, 0.07, -0.10);
        scheduleGesture(() => impulse(-2, -22 * a, -8, -4, -26 * a, -0.04, 0.07), 280);
      } else if (kind === 'wave') {
        // 告别摇摆挥手韵律 + 开心弯弯笑眼微闪
        state.happyBurstUntil = Math.max(state.happyBurstUntil, nowMs + 1050);
        state.browLiftBoost = 0.42;
        state.browLiftBoostUntil = nowMs + 900;
        impulse(10, -20 * a, -20 * a, -12, -8, -0.04, 0.08);
        scheduleGesture(() => impulse(-6, -18 * a, 24 * a, 14, -6, 0, 0.06), 150);
        scheduleGesture(() => impulse(4, -12 * a, -14 * a, -6, -4, 0, 0.04), 300);
        showSign('note', 1400, true);
        spawnSparkles('wave', 2);
      } else if (kind === 'peek') {
        state.browLiftBoost = 0.55;
        state.browLiftBoostUntil = nowMs + 950;
        state.browAsymTarget = 0.48;
        state.browAsymUntil = nowMs + 950;
        impulse(14, -24, 14, 12, -10, -0.06, 0.10);
        showSign('exclaim', 1300, true);
      }
    }

    // 随打字机逐字实时驱动的说话语调动作 + 实时口型张合（结合角色专属说话节奏！）
    function onSyllable(ch, syllableIdx, inKeyword) {
      const nowMs = performance.now();

      // 标点停顿动作演出 + 自然闭嘴换气 + 配套眉眼细微表情
      if (ch === '？' || ch === '?') {
        state.mouthTarget = 0.42;
        state.mouthShape = 'o';
        state.mouthDecayAt = nowMs + 170;
        state.browLiftBoost = 0.65;
        state.browLiftBoostUntil = nowMs + 720;
        state.browAsymTarget = 0.55;
        state.browAsymUntil = nowMs + 720;
        if (!REDUCED_MOTION) {
          const t = state.temp.talkAmp;
          impulse(4, -18 * t, 22 * t * state.temp.tiltBias, -14 * t, -14 * t, -0.04, 0.07);
          showSign('question', 1500, false);
        }
        return;
      }
      if (ch === '！' || ch === '!') {
        state.mouthTarget = 0.74;
        state.mouthShape = 'smile';
        state.mouthDecayAt = nowMs + 195;
        state.happyBurstUntil = Math.max(state.happyBurstUntil, nowMs + 980);
        state.browLiftBoost = 0.48;
        state.browLiftBoostUntil = nowMs + 780;
        if (!REDUCED_MOTION) {
          const t = state.temp.talkAmp;
          impulse(8, -28 * t, -12 * t, 10 * t, -12 * t, -0.07, 0.12);
          showSign('sparkle', 1400, false);
        }
        return;
      }
      if (ch === '…') {
        state.mouthTarget = 0;
        setGlance(-0.22, 0.20, 0.72);
        if (!REDUCED_MOTION) {
          const t = state.temp.talkAmp;
          impulse(-6, 10 * t, -14 * t, -8 * t, 10 * t, 0.04, -0.05);
          showSign('dots', 1450, false);
        }
        return;
      }
      if (/[，、；：。]/.test(ch)) {
        state.mouthTarget = 0;
        if (!REDUCED_MOTION) {
          const t = state.temp.talkAmp;
          impulse(0, 7 * t, 3 * t, 2, 6 * t, 0.025, -0.035);
        }
        return;
      }

      // 随中文读音挑选圆润自然粘土口型（o / e / a / smile）
      if (/[哦喔哇么多好老莫诺花朵果我柔风]/.test(ch)) {
        state.mouthShape = 'o';
      } else if (/[呀啦呢哈喜笑你一礼意细青蜜]/.test(ch)) {
        state.mouthShape = 'e';
      } else if (state.mood === 'delighted' || state.mood === 'greet') {
        state.mouthShape = (syllableIdx % 3 === 0) ? 'smile' : 'a';
      } else {
        state.mouthShape = (syllableIdx % 4 === 2) ? 'o' : ((syllableIdx % 3 === 1) ? 'a' : 'e');
      }
      state.mouthTarget = inKeyword
        ? (0.76 + (syllableIdx % 3) * 0.09)
        : (0.44 + ((syllableIdx * 37) % 10) * 0.045);
      state.mouthDecayAt = nowMs + 132;

      // 说到花材/风格关键词时，眼神极轻地朝柜台/便签方向一瞥再回看，像在比划花束
      if (inKeyword && syllableIdx % 4 === 1) {
        state.browLiftBoost = Math.max(state.browLiftBoost, 0.36);
        state.browLiftBoostUntil = Math.max(state.browLiftBoostUntil, nowMs + 480);
        if (Math.random() < state.temp.glanceCounterBias) {
          setGlance(0.30, 0.24, 0.55);
        }
      }

      if (REDUCED_MOTION) return;
      const t = state.temp.talkAmp;
      const cad = state.temp.speechCadence || 2;
      const tb = state.temp.tiltBias || 1.0;

      // 关键词强调（说到喜爱的风格/花材/花器/预算时，人物会更投入地微微前倾点头）
      if (inKeyword && syllableIdx % 2 === 1) {
        const dir = (syllableIdx % 4 === 1) ? 1 : -1;
        impulse(8 * t, -16 * t, dir * 11 * t * tb, 10 * t, -6 * t, -0.045, 0.075);
        if (syllableIdx % 6 === 1) showSign('sparkle', 1100, false);
        return;
      }

      // 角色差异化语流点头节律（活泼型每 2 拍错落轻跃；沉稳/优雅/慈祥型每 3 拍从容颔首）
      if (syllableIdx % cad === 1) {
        const accent = (syllableIdx % (cad * 3) === 1) ? 1.32 : ((syllableIdx % (cad * 2) === 1) ? 0.94 : 0.72);
        const tiltDir = Math.sin(syllableIdx * 1.7 + state.phaseOffset) >= 0 ? 1 : -1;
        // 沉稳与慈祥长辈（gentle/warm）更偏向前倾轻颔首，活泼/艺术型更偏灵动侧倾
        const nodBias = (cad >= 3) ? 1.12 : 0.96;
        impulse(
          tiltDir * 3.4 * t * accent,
          -12.0 * t * accent * nodBias,
          tiltDir * 7.6 * t * accent * tb,
          tiltDir * 5.0 * t * accent,
          (cad >= 3 ? 4.2 : -3.4) * t * accent,
          -0.026 * accent,
          0.042 * accent
        );
      }
    }

    function step(dt, nowSec) {
      const stage = state.getStage ? state.getStage() : null;
      const target = state.getTarget ? state.getTarget() : null;
      if (!stage || !target) return;

      const isPokedCss = stage.classList.contains('poked');

      // 舞台隐藏或正处于进场/离场/强弹跳 CSS 动画时，礼让给原 CSS 编排
      if (stage.classList.contains('hidden') || state.isYielding(stage)) {
        if (isPokedCss) state.wasPokedYield = true;
        stage.classList.remove('actor-live', 'rig-mounted');
        const rc = state.getRigCanvas ? state.getRigCanvas() : null;
        if (rc) rc.style.transform = '';
        if (state.hadInlineTransform) {
          target.style.transform = '';
          state.hadInlineTransform = false;
          resetSprings();
        }
        return;
      }

      // 若刚刚结束前厅 CSS `.poked` 弹跳，立即平滑衔接俏皮 blink-pop + 鼓腮微红后摇！
      if (state.wasPokedYield) {
        state.wasPokedYield = false;
        triggerPokeFacial(false);
      }

      stage.classList.add('actor-live');
      const nowMs = nowSec * 1000;
      const temp = state.temp;

      // 1) 实时面部微状态更新（自然双速连眨 + 非对称闭睁眼曲线 + 口型回落 + 开心月牙眼 + 腮红 + 眉弧 + 鼓腮 + 惊喜闪眸）
      if (state.blinkProg >= 0) {
        state.blinkProg += dt / (state.blinkDur || 0.165);
        if (state.blinkProg >= 1) {
          state.blinkProg = -1;
          state.blinkDur = 0.165;
          if (state.blinkDouble) {
            state.blinkDouble = false;
            state.nextBlinkAt = nowSec + 0.095; // 双速连眨第二下：短促轻灵回眨！
            state.blinkDur = state.blinkDoubleNextDur || 0.108;
          } else {
            const cadenceScale = (temp.id === 'gentle' || temp.id === 'warm') ? 1.18 : 1.0;
            state.nextBlinkAt = nowSec + (2.4 + Math.random() * 3.1) * cadenceScale;
          }
        }
      } else if (nowSec >= state.nextBlinkAt) {
        state.blinkProg = 0;
        const isRelaxed = state.mood === 'shy' || state.mood === 'confide' || state.mood === 'touched' || temp.id === 'gentle' || temp.id === 'warm';
        if (state.blinkDur < 0.13) {
          // 刚衔接的双速连眨第二下保持快拍
          state.blinkDouble = false;
        } else {
          const doDouble = Math.random() < (temp.id === 'bouncy' || temp.id === 'dash' ? 0.30 : 0.24);
          state.blinkDur = doDouble ? 0.142 : (isRelaxed ? 0.225 : 0.165);
          state.blinkDouble = doDouble;
          state.blinkDoubleNextDur = 0.102;
        }
      }
      // 非对称自然眨眼曲线：合睑利落（0..0.42）、抬睑柔缓（0.42..1.0），更具真实粘土偶生命力
      let blinkAmt = 0;
      if (state.blinkProg >= 0) {
        const bp = clamp(state.blinkProg, 0, 1);
        if (bp < 0.42) {
          blinkAmt = Math.sin((bp / 0.42) * (Math.PI * 0.5));
        } else {
          blinkAmt = Math.pow(Math.cos(((bp - 0.42) / 0.58) * (Math.PI * 0.5)), 1.15);
        }
      }

      if (nowMs > state.mouthDecayAt) {
        state.mouthTarget = 0;
      }
      const mouthLerp = Math.min(1, dt * (state.mouthTarget > state.mouthOpen ? 26 : 15));
      state.mouthOpen += (state.mouthTarget - state.mouthOpen) * mouthLerp;

      // 悬停靠近时的温暖好奇偏头平滑插值
      state.hoverMix += (state.hoverTarget - state.hoverMix) * Math.min(1, dt * 6.8);

      const wantHappyEyes = (
        state.mood === 'delighted' ||
        state.mood === 'celebrate' ||
        state.mood === 'happy' ||
        state.mood === 'admire' ||
        nowMs < state.happyBurstUntil
      ) ? 1 : (state.mood === 'greet' || state.mood === 'touched' ? 0.28 : 0);
      state.happyEyes += (wantHappyEyes - state.happyEyes) * Math.min(1, dt * 8.5);

      const blushExtra = nowMs < state.blushBoostUntil ? state.blushBoost : 0;
      const wantBlushBase = state.mood === 'shy'
        ? 0.85
        : ((state.mood === 'confide' || state.mood === 'touched')
          ? 0.80
          : ((state.mood === 'delighted' || state.mood === 'celebrate' || state.mood === 'happy' || state.mood === 'admire') ? 0.62 : 0));
      const wantBlush = clamp(wantBlushBase + blushExtra + state.hoverMix * 0.12, 0, 1);
      state.blush += (wantBlush - state.blush) * Math.min(1, dt * 5.6);

      // 立体软粘土眉弧目标计算（好奇/问候/悬停靠近轻抬、害羞/倾诉/感动温柔内微拢、开心舒展弯弧）
      const browBoost = nowMs < state.browLiftBoostUntil ? state.browLiftBoost : 0;
      const wantBrowLiftBase =
        state.focus === 'ask' ? 0.72
          : (state.mood === 'surprised' ? 0.76
            : (state.mood === 'greet' ? 0.36
              : ((state.mood === 'delighted' || state.mood === 'celebrate' || state.mood === 'happy') ? 0.44
                : (state.mood === 'budget' ? -0.14 : 0))));
      const wantBrowLift = clamp(wantBrowLiftBase + browBoost + state.hoverMix * 0.24, -1, 1);
      state.browLift += (wantBrowLift - state.browLift) * Math.min(1, dt * 8.5);

      const wantBrowSympathy = (state.mood === 'confide' || state.mood === 'touched') ? 0.88 : (state.mood === 'shy' ? 0.72 : 0);
      state.browSympathy += (wantBrowSympathy - state.browSympathy) * Math.min(1, dt * 6.5);

      const wantBrowJoy = (
        state.mood === 'delighted' ||
        state.mood === 'celebrate' ||
        state.mood === 'happy' ||
        state.mood === 'admire' ||
        nowMs < state.happyBurstUntil
      )
        ? 0.84
        : (state.mood === 'greet' || state.mood === 'touched' ? 0.38 : 0);
      state.browJoy += (wantBrowJoy - state.browJoy) * Math.min(1, dt * 7.5);

      const wantBrowAsym = nowMs < state.browAsymUntil
        ? state.browAsymTarget
        : (state.focus === 'ask' ? 0.52 : (state.hoverMix > 0.1 ? state.hoverSide * state.hoverMix * 0.28 : 0));
      state.browAsym += (wantBrowAsym - state.browAsym) * Math.min(1, dt * 8.0);

      const wantCheekPuff = nowMs < state.cheekPuffUntil ? 1 : 0;
      state.cheekPuff += (wantCheekPuff - state.cheekPuff) * Math.min(1, dt * (wantCheekPuff ? 16 : 5.5));

      const wantEyePop = nowMs < state.eyePopUntil ? 1 : 0;
      state.eyePop += (wantEyePop - state.eyePop) * Math.min(1, dt * (wantEyePop ? 18 : 7.0));

      const wantWarmGlow = (state.mood === 'delighted' || state.mood === 'celebrate' || state.mood === 'happy' || state.mood === 'confide' || state.mood === 'touched' || state.mood === 'admire')
        ? 0.86
        : (state.mood === 'greet' ? 0.44 : 0.14);
      state.warmGlow += (wantWarmGlow - state.warmGlow) * Math.min(1, dt * 4.5);

      // 1.5) 更新 3D 手捏粘土情绪微粒弹簧物理
      if (state.sparkles.length > 0) {
        for (let s = state.sparkles.length - 1; s >= 0; s--) {
          const sp = state.sparkles[s];
          sp.age += dt;
          if (sp.age < 0) continue;
          if (sp.age >= sp.life) {
            state.sparkles.splice(s, 1);
            continue;
          }
          const prog = sp.age / sp.life;
          // 弹簧弹入缩放（0 -> 1.12 -> 1.0 -> 0.72）
          const tgtScale = prog < 0.72 ? 1.0 : Math.max(0.1, 1 - (prog - 0.72) / 0.28 * 0.42);
          const sForce = (tgtScale - sp.scale) * 210 - sp.scaleVel * 14;
          sp.scaleVel += sForce * Math.min(dt, 0.033);
          sp.scale = Math.max(0, sp.scale + sp.scaleVel * Math.min(dt, 0.033));
          // 柔和上升与空气微晃
          sp.x += (sp.vx + Math.sin(sp.age * 4.4 + sp.swayPhase) * 0.032) * dt;
          sp.y += sp.vy * dt;
          sp.vy *= Math.pow(0.45, dt);
          sp.rot += Math.sin(sp.age * 3.8 + sp.swayPhase) * 0.42 * dt;
          sp.alpha = prog < 0.15
            ? prog / 0.15
            : (prog > 0.68 ? Math.max(0, 1 - (prog - 0.68) / 0.32) : 1);
        }
      }

      // 2) 自然视线系统：平滑光标跟踪 + 有机眼部微扫视（micro-saccades）+ 偶发轻瞥柜台花束/对话区
      const cursorLerp = Math.min(1, dt * 7.2);
      state.cursorSmoothX += (state.pointerX - state.cursorSmoothX) * cursorLerp;
      state.cursorSmoothY += (state.pointerY - state.cursorSmoothY) * cursorLerp;

      const sincePointer = nowSec - state.lastPointerAt;
      const cursorWeight = sincePointer < 2.4
        ? 0.72
        : Math.max(0.32, 0.72 - (sincePointer - 2.4) * 0.14);

      // 定时生成短促真实的微扫视落点（模拟真实视线在焦点周边自然微移）
      if (nowSec >= state.nextSaccadeAt) {
        const sr = temp.saccadeRate || 1.0;
        state.nextSaccadeAt = nowSec + (0.95 + Math.random() * 1.55) / sr;
        if (Math.random() < 0.34) {
          // 约三分之一概率温和回到正视目光
          state.saccadeTgtX = (Math.random() - 0.5) * 0.10;
          state.saccadeTgtY = (Math.random() - 0.5) * 0.08;
        } else {
          state.saccadeTgtX = (Math.random() - 0.5) * 0.44;
          state.saccadeTgtY = (Math.random() - 0.5) * 0.28;
        }
      }
      // 真实扫视：快速掠移并稳定停留，而非黏糊漂浮
      const saccLerp = Math.min(1, dt * 18.0);
      state.saccadeX += (state.saccadeTgtX - state.saccadeX) * saccLerp;
      state.saccadeY += (state.saccadeTgtY - state.saccadeY) * saccLerp;

      // 定时触发温柔情境轻瞥（待机或思考时偶发瞥向柜台花束、心愿便签或抬头思索）
      if (nowSec >= state.nextGlanceAt && nowSec >= state.glanceUntil) {
        const sr = temp.saccadeRate || 1.0;
        state.nextGlanceAt = nowSec + (4.2 + Math.random() * 4.4) / Math.sqrt(sr);
        const rG = Math.random();
        if (state.mood === 'admire' || state.focus === 'counter' || rG < temp.glanceCounterBias) {
          // 温柔低眸轻瞥贝壳柜台上的花束 / 招财猫角落
          state.glanceX = 0.26 + Math.random() * 0.24;
          state.glanceY = 0.32 + Math.random() * 0.20;
          state.glanceUntil = nowSec + 1.15 + Math.random() * 0.75;
        } else if (rG < temp.glanceCounterBias + 0.30) {
          // 轻瞥下方对话卡片 / 便签区
          state.glanceX = 0.18 + Math.random() * 0.20;
          state.glanceY = 0.20 + Math.random() * 0.14;
          state.glanceUntil = nowSec + 0.95 + Math.random() * 0.65;
        } else {
          // 若有所思轻轻向斜上方一瞥（尤适合诺亚取景与薇薇安构思旋律）
          const side = Math.random() < 0.5 ? 1 : -1;
          state.glanceX = side * (0.26 + Math.random() * 0.16);
          state.glanceY = -(0.18 + Math.random() * 0.16);
          state.glanceUntil = nowSec + 0.85 + Math.random() * 0.55;
        }
      }

      const glanceActive = nowSec < state.glanceUntil ? 1 : 0;
      const targetGazeX = clamp(
        glanceActive
          ? state.glanceX * 0.74 + state.cursorSmoothX * 0.22 + state.saccadeX * 0.25
          : state.cursorSmoothX * cursorWeight + state.saccadeX * (1 - cursorWeight * 0.35),
        -1, 1
      );
      const targetGazeY = clamp(
        glanceActive
          ? state.glanceY * 0.74 + state.cursorSmoothY * 0.22 + state.saccadeY * 0.25
          : state.cursorSmoothY * cursorWeight + state.saccadeY * (1 - cursorWeight * 0.35),
        -1, 1
      );
      const gazeLerp = Math.min(1, dt * (glanceActive ? 11.0 : 14.0));
      state.gazeX += (targetGazeX - state.gazeX) * gazeLerp;
      state.gazeY += (targetGazeY - state.gazeY) * gazeLerp;

      const rigCanvas = state.getRigCanvas ? state.getRigCanvas() : null;
      const imgSrc = target.getAttribute('src') || target.src || '';

      if (REDUCED_MOTION) {
        if (rigCanvas && global.NpcRig && imgSrc) {
          const ok = global.NpcRig.renderRig(rigCanvas, imgSrc, {
            blink: blinkAmt,
            happyEyes: state.happyEyes,
            mouthOpen: state.mouthOpen,
            mouthShape: state.mouthShape,
            blush: state.blush,
            browLift: state.browLift,
            browSympathy: state.browSympathy,
            browJoy: state.browJoy,
            browAsym: state.browAsym,
            cheekPuff: state.cheekPuff,
            eyePop: state.eyePop,
            glintPhase: nowSec,
            warmGlow: state.warmGlow,
            envMood: sharedEnvMood,
            sparkles: state.sparkles
          });
          stage.classList.toggle('rig-mounted', !!ok);
        }
        if (state.hadInlineTransform) {
          target.style.transform = '';
          state.hadInlineTransform = false;
        }
        return;
      }

      const t = nowSec + state.phaseOffset;
      const sf = temp.swayFreq;
      const br = temp.breathRate || sf;
      const bd = temp.breathDepth || 1.0;
      const ia = temp.idleAmp;

      // 3) 非对称多频有机呼吸 & 换重心（各性格独立呼吸节律与深度，无理数倍频永不机械重复！）
      const breath = (Math.sin(t * 1.48 * br) * 0.64 + Math.sin(t * 0.89 * br + 1.3) * 0.36) * bd;
      const weightShift = Math.sin(t * 0.57 * sf) * 0.62 + Math.cos(t * 0.93 * sf + 0.7) * 0.38;
      const headFloat = Math.sin(t * 0.74 * sf + 2.1) * 0.60 + Math.sin(t * 1.29 * sf) * 0.40;

      // 4) 性格差异化自发微动作（露露俏皮双歪头 / 诺亚取景细察 / 爷爷奶奶温厚颔首 / 薇薇安柔雅摆首）
      if (!state.talking && nowSec >= state.nextMicroAt) {
        const minI = temp.microMin || 3.5;
        const maxI = temp.microMax || 6.5;
        state.nextMicroAt = nowSec + minI + Math.random() * (maxI - minI);
        const r = Math.random();
        if (temp.id === 'dash' && r < 0.42) {
          // 诺亚：画家式微侧头观察光线构图 + 好奇微挑眉
          const side = Math.random() < 0.5 ? 1 : -1;
          state.browAsymTarget = side * 0.42;
          state.browAsymUntil = nowMs + 950;
          impulse(-side * 5, -9, side * 16 * ia, -side * 12, -6, -0.02, 0.035);
        } else if (temp.id === 'bouncy' && r < 0.46) {
          // 露露：轻快小弹跳 + 俏皮小歪头
          const side = Math.random() < 0.5 ? 1 : -1;
          impulse(side * 7, -14 * ia, side * 16 * ia, side * 9, -6, -0.03, 0.05);
        } else if ((temp.id === 'gentle' || temp.id === 'warm') && r < 0.65) {
          // 布朗爷爷 & 玛莎奶奶：温和安详的小幅颔首与轻轻换气
          impulse(2, 10 * ia, 4 * ia, 4, 12 * ia, 0.03, -0.04);
        } else if (r < 0.40) {
          const side = Math.random() < 0.5 ? 1 : -1;
          impulse(side * 6, -8, side * 14 * ia * temp.tiltBias, -side * 10, -5, -0.02, 0.035);
        } else if (r < 0.74) {
          impulse(2, 10, 5 * ia, 4, 11 * ia, 0.03, -0.04);
        } else {
          const side = Math.random() < 0.5 ? 1 : -1;
          impulse(side * 12, -5, side * 8 * ia, side * 9, 2, 0, 0.02);
        }
      }

      // 5) 组装当前目标姿态 = 情绪基态 + 悬停倾听偏移 + 有机呼吸 + 眼动领头（eyes-lead-head）柔和跟随
      const pose = MOOD_POSES[state.mood] || MOOD_POSES.neutral;
      const foc = FOCUS_OFFSETS[state.focus] || FOCUS_OFFSETS.none;
      const talkScaleBoost = state.talking ? 0.008 : 0;
      const gazeHeadX = state.gazeX;
      const gazeHeadY = state.gazeY;

      const hoverTiltDeg = state.hoverMix * state.hoverSide * 2.85 * temp.tiltBias;
      const hoverLeanX = state.hoverMix * 3.2;
      const hoverLiftY = -state.hoverMix * 2.0;

      const tgt = {
        x: pose.x + foc.x + hoverLeanX + weightShift * 3.8 * ia + gazeHeadX * 4.2,
        y: pose.y + foc.y + hoverLiftY - (breath + 0.35) * 3.4 * ia + gazeHeadY * 2.1,
        rot: pose.rot + foc.rot + hoverTiltDeg + weightShift * 1.45 * ia + headFloat * 0.78 * ia * temp.tiltBias + gazeHeadX * 1.35,
        yaw: pose.yaw + foc.yaw + state.hoverMix * state.hoverSide * 2.4 + headFloat * 2.2 * ia + gazeHeadX * 4.5,
        pitch: pose.pitch + foc.pitch - state.hoverMix * 1.4 - breath * 1.2 * ia + gazeHeadY * 2.9,
        sx: (pose.scale + foc.scale + talkScaleBoost + state.hoverMix * 0.012) * (1 - breath * 0.006 * ia),
        sy: (pose.scale + foc.scale + talkScaleBoost + state.hoverMix * 0.012) * (1 + breath * 0.013 * ia)
      };

      // 6) 阻尼弹簧积分（丝滑柔和且有粘土份量感）
      const k = temp.stiffness;
      const d = temp.damping;
      const stepDt = Math.min(dt, 0.033);
      for (let i = 0; i < CHANNELS.length; i++) {
        const ch = CHANNELS[i];
        const force = (tgt[ch] - state.val[ch]) * k - state.vel[ch] * d;
        state.vel[ch] += force * stepDt;
        state.val[ch] += state.vel[ch] * stepDt;
      }

      // 7) 头颈柔和滞后 + 帽饰/发梢二级阻尼跟随惯性（跳跃、点头与呼吸余韵中呈现真实定格粘土回弹！）
      const lagScale = temp.headLag || 1.0;
      const targetLagX = clamp((-state.vel.x * 0.036 - state.vel.rot * 0.022) * lagScale, -3.6, 3.6);
      const targetLagY = clamp((-state.vel.y * 0.032 - state.vel.pitch * 0.016) * lagScale, -2.6, 2.6);
      const lagLerp = Math.min(1, stepDt * 9.5);
      state.headLagX += (targetLagX - state.headLagX) * lagLerp;
      state.headLagY += (targetLagY - state.headLagY) * lagLerp;

      // 二级柔韧弹簧（比头颈更软更慢，驱动帽子/贝雷帽檐/发梢/丝带的细微延迟弹性回摆）
      const accK = 74;
      const accD = 9.2;
      const accTargetX = clamp((-state.vel.x * 0.052 - state.vel.rot * 0.038) * lagScale, -4.5, 4.5);
      const accTargetY = clamp((-state.vel.y * 0.048 - state.vel.pitch * 0.026) * lagScale, -3.6, 3.6);
      const accBounceTgt = clamp((-state.vel.y * 0.035 + breath * 0.48) * lagScale, -2.8, 2.8);
      state.accVelX += ((accTargetX - state.accLagX) * accK - state.accVelX * accD) * stepDt;
      state.accLagX = clamp(state.accLagX + state.accVelX * stepDt, -4.8, 4.8);
      state.accVelY += ((accTargetY - state.accLagY) * accK - state.accVelY * accD) * stepDt;
      state.accLagY = clamp(state.accLagY + state.accVelY * stepDt, -3.8, 3.8);
      state.accBounceVel += ((accBounceTgt - state.accBounce) * 86 - state.accBounceVel * 9.6) * stepDt;
      state.accBounce = clamp(state.accBounce + state.accBounceVel * stepDt, -3.2, 3.2);

      const v = state.val;
      // 8) 驱动 NpcRig 26 层柔性头身弯折 + 动态环境边缘光 + 眉眼口颊与 3D 粘土微粒全套 Canvas 渲染！
      let renderedRig = false;
      if (rigCanvas && global.NpcRig && imgSrc) {
        const headBendX = clamp(v.x * 0.58 + v.rot * 0.65, -10, 10);
        const headNodY  = clamp(v.y * 0.45 + v.pitch * 0.42, -7, 7);
        const headTilt  = clamp((v.rot * 0.72) * Math.PI / 180, -0.11, 0.11);
        const headTurn  = clamp((v.yaw / 9.0) + (headBendX / 16.0), -1, 1);

        renderedRig = global.NpcRig.renderRig(rigCanvas, imgSrc, {
          headBendX,
          headNodY,
          headTilt,
          headLagX: state.headLagX,
          headLagY: state.headLagY,
          accLagX: state.accLagX,
          accLagY: state.accLagY,
          accBounce: state.accBounce,
          headTurn,
          breathY: (breath + 0.35) * 2.65 * ia,
          blink: blinkAmt,
          happyEyes: state.happyEyes,
          mouthOpen: state.mouthOpen,
          mouthShape: state.mouthShape,
          blush: state.blush,
          gazeX: state.gazeX,
          gazeY: state.gazeY,
          browLift: state.browLift,
          browSympathy: state.browSympathy,
          browJoy: state.browJoy,
          browAsym: state.browAsym,
          cheekPuff: state.cheekPuff,
          eyePop: state.eyePop,
          glintPhase: nowSec,
          warmGlow: state.warmGlow,
          envMood: sharedEnvMood,
          sparkles: state.sparkles
        });
      }
      stage.classList.toggle('rig-mounted', !!renderedRig);

      // 外层 3D 透视变换（启用内部柔性头身弯折时外层略收敛，确保柜台后腰部稳固自然）
      const outerMult = renderedRig ? 0.52 : 1.0;
      const tfStr =
        `perspective(880px) ` +
        `translate3d(${(v.x * outerMult).toFixed(2)}px, ${(v.y * outerMult).toFixed(2)}px, 0px) ` +
        `rotateZ(${(v.rot * outerMult).toFixed(2)}deg) ` +
        `rotateY(${v.yaw.toFixed(2)}deg) ` +
        `rotateX(${v.pitch.toFixed(2)}deg) ` +
        `scale(${v.sx.toFixed(4)}, ${v.sy.toFixed(4)})`;

      if (renderedRig && rigCanvas) {
        rigCanvas.style.transform = tfStr;
        if (state.hadInlineTransform) {
          target.style.transform = '';
          state.hadInlineTransform = false;
        }
      } else {
        target.style.transform = tfStr;
        state.hadInlineTransform = true;
      }
    }

    return {
      state,
      setTemperament,
      setMood,
      setFocus,
      setTalking,
      triggerGesture,
      onSyllable,
      showSign,
      hideSign,
      spawnSparkles,
      resetSprings,
      step
    };
  }

  // 根据一句中文台词自动推断自然神态
  function inferMoodFromText(rawText, beatIdx, totalBeats) {
    const t = String(rawText || '');
    if (/不敢|害羞|抱歉|偷偷|紧张|倔|脾气|不好意思|……|\.{3}/.test(t)) return 'shy';
    if (/预算|贝壳|口袋|凑到|加赏|结余/.test(t)) return 'budget';
    if (/开心|太棒|喜欢|谢谢|好香|亮晶晶|期待|一起|重逢|祝|幸福|温暖/.test(t) && beatIdx === 0) return 'greet';
    if (beatIdx === 0) return 'greet';
    if (beatIdx === 1) return 'explain';
    if (beatIdx >= totalBeats - 1) return 'budget';
    return 'explain';
  }

  let lobbyPuppet = null;
  let plazaPuppet = null;
  let rafId = 0;
  let lastTs = 0;
  let pointerBound = false;

  function ensureInit() {
    if (!lobbyPuppet) {
      lobbyPuppet = createPuppet({
        name: 'lobby',
        getStage: () => document.getElementById('npc-stage'),
        getTarget: () => document.getElementById('npc-figure'),
        getRigCanvas: () => document.getElementById('npc-rig-canvas'),
        getAura: () => document.getElementById('npc-mood-aura'),
        getSignHost: () => document.getElementById('npc-act-sign'),
        isYielding: (stage) => (
          stage.classList.contains('pre-enter') ||
          stage.classList.contains('walk-in') ||
          stage.classList.contains('walk-out') ||
          stage.classList.contains('greet-nod') ||
          stage.classList.contains('poked') ||
          stage.classList.contains('happy')
        )
      });
    }
    if (!plazaPuppet) {
      plazaPuppet = createPuppet({
        name: 'plaza',
        getStage: () => document.getElementById('plaza-npc-stage'),
        getTarget: () => document.getElementById('plaza-npc-img'),
        getRigCanvas: () => document.getElementById('plaza-rig-canvas'),
        getAura: () => null,
        getSignHost: () => document.getElementById('plaza-act-sign'),
        isYielding: (stage) => {
          const pv = document.getElementById('plaza-view');
          return !pv || pv.classList.contains('hidden') || stage.classList.contains('hidden');
        }
      });
    }
    if (!pointerBound && typeof document !== 'undefined') {
      pointerBound = true;
      // 柔和的全局指针视差：记录移动时间戳，使光标跟随与自主微扫视丝滑融合
      document.addEventListener('pointermove', (e) => {
        const vw = global.innerWidth || 1280;
        const vh = global.innerHeight || 800;
        const nx = clamp(((e.clientX / vw) - 0.38) * 1.45, -1, 1);
        const ny = clamp(((e.clientY / vh) - 0.50) * 1.40, -1, 1);
        const nowSec = performance.now() / 1000;
        if (lobbyPuppet) {
          lobbyPuppet.state.pointerX = nx;
          lobbyPuppet.state.pointerY = ny;
          lobbyPuppet.state.lastPointerAt = nowSec;
        }
        if (plazaPuppet) {
          plazaPuppet.state.pointerX = nx * 0.85;
          plazaPuppet.state.pointerY = ny * 0.85;
          plazaPuppet.state.lastPointerAt = nowSec;
        }
      }, { passive: true });

      // 绑定前厅交互按钮悬停倾听反馈（无需修改按钮业务逻辑）
      const bindHoverFocus = (id, focusKey) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('pointerenter', () => { if (lobbyPuppet) lobbyPuppet.setFocus(focusKey); });
        el.addEventListener('pointerleave', () => { if (lobbyPuppet && lobbyPuppet.state.focus === focusKey) lobbyPuppet.setFocus('none'); });
      };
      const hookHovers = () => {
        bindHoverFocus('btn-start-arrange', 'arrange');
        bindHoverFocus('btn-ask-deeper', 'ask');
        bindHoverFocus('order-slip-card', 'slip');
        bindHoverFocus('btn-lobby-market', 'market');
        bindHoverFocus('counter-bouquet', 'counter');
        bindHoverFocus('counter-keepsakes', 'counter');
        bindHoverFocus('shop-cat-stage', 'counter');

        // 玩家鼠标悬停靠近前厅/广场居民时，触发温暖好奇偏头与柔和迎视
        const bindCuriousTilt = (stageId, getP) => {
          const el = document.getElementById(stageId);
          if (!el) return;
          el.addEventListener('pointerenter', (e) => {
            const p = getP();
            if (!p) return;
            const rect = el.getBoundingClientRect();
            const rel = rect.width > 0 ? ((e.clientX - rect.left) / rect.width) - 0.5 : 0;
            p.state.hoverSide = rel >= 0 ? 1 : -1;
            p.state.hoverTarget = 1;
          }, { passive: true });
          el.addEventListener('pointermove', (e) => {
            const p = getP();
            if (!p) return;
            const rect = el.getBoundingClientRect();
            if (rect.width > 0) {
              const rel = clamp(((e.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
              p.state.hoverSide = Math.abs(rel) < 0.15 ? (p.state.hoverSide || 1) : (rel > 0 ? 1 : -1);
            }
            p.state.hoverTarget = 1;
          }, { passive: true });
          el.addEventListener('pointerleave', () => {
            const p = getP();
            if (p) p.state.hoverTarget = 0;
          }, { passive: true });
        };
        bindCuriousTilt('npc-stage', () => lobbyPuppet);
        bindCuriousTilt('plaza-npc-stage', () => plazaPuppet);
      };
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', hookHovers, { once: true });
      } else {
        hookHovers();
      }
    }

    if (!rafId && typeof global.requestAnimationFrame === 'function') {
      lastTs = performance.now();
      const loop = (ts) => {
        const dt = Math.max(0.004, Math.min(0.05, (ts - lastTs) / 1000));
        lastTs = ts;
        const sec = ts / 1000;
        if (lobbyPuppet) lobbyPuppet.step(dt, sec);
        if (plazaPuppet) plazaPuppet.step(dt, sec);
        rafId = global.requestAnimationFrame(loop);
      };
      rafId = global.requestAnimationFrame(loop);
    }
  }

  function getPuppet(which) {
    ensureInit();
    return which === 'plaza' ? plazaPuppet : lobbyPuppet;
  }

  const api = {
    init: ensureInit,
    inferMoodFromText,
    setCharacter(which, walkStyle) {
      const p = getPuppet(which);
      p.setTemperament(walkStyle || 'brisk');
      p.setFocus('none');
      p.hideSign();
    },
    setMood(which, mood, opts) {
      getPuppet(which).setMood(mood, opts);
    },
    setTalking(which, active) {
      getPuppet(which).setTalking(active);
    },
    onSyllable(which, ch, syllableIdx, inKeyword) {
      getPuppet(which).onSyllable(ch, syllableIdx, inKeyword);
    },
    triggerGesture(which, kind) {
      getPuppet(which).triggerGesture(kind);
    },
    showSign(which, kind, ms, force) {
      getPuppet(which).showSign(kind, ms, force);
    },
    hideSign(which) {
      getPuppet(which).hideSign();
    },
    setFocus(which, focusKey) {
      getPuppet(which).setFocus(focusKey);
    },
    setEnvironmentMood(mood) {
      let normalized = String(mood || 'sunny').trim().toLowerCase();
      if (global.NpcRig && typeof global.NpcRig.setEnvironmentMood === 'function') {
        normalized = global.NpcRig.setEnvironmentMood(normalized);
      }
      sharedEnvMood = normalized;
      if (global.ClayMaltAnimator && typeof global.ClayMaltAnimator.setEnvironmentMood === 'function') {
        global.ClayMaltAnimator.setEnvironmentMood(normalized);
      }
      return sharedEnvMood;
    },
    getEnvironmentMood() {
      return sharedEnvMood;
    },
    triggerEmotionSparkles(which, emotion, count) {
      getPuppet(which).spawnSparkles(emotion || 'celebrate', count);
    },
    // 供调试/测试读取当前弹簧与微表情实时状态（保持原有字段 100% 兼容）
    getDebugState(which) {
      const p = getPuppet(which);
      return {
        mood: p.state.mood,
        focus: p.state.focus,
        talking: p.state.talking,
        temperament: p.state.temp.id,
        envMood: sharedEnvMood,
        hoverMix: Number(p.state.hoverMix.toFixed(3)),
        sparkleCount: p.state.sparkles.length,
        mouthOpen: Number(p.state.mouthOpen.toFixed(3)),
        happyEyes: Number(p.state.happyEyes.toFixed(3)),
        blush: Number(p.state.blush.toFixed(3)),
        browLift: Number(p.state.browLift.toFixed(3)),
        browSympathy: Number(p.state.browSympathy.toFixed(3)),
        cheekPuff: Number(p.state.cheekPuff.toFixed(3)),
        gazeX: Number(p.state.gazeX.toFixed(3)),
        gazeY: Number(p.state.gazeY.toFixed(3)),
        val: { ...p.state.val }
      };
    }
  };

  global.NpcActor = api;
  global.ClayNpcActor = api;

  // ============================================================================
  // AAA 店宠橘猫「麦芽」活体微表演控制器（window.ClayMaltAnimator）
  // - 轻量 60fps 阻尼弹簧挤压拉伸 + 像素级对齐瞌睡眨眼/呼噜月牙笑眼 + 双耳尖轻抖 + 动态环境轮廓光
  // - 3 阶抚摸连击（1 -> 2 -> 3）：渐强呼噜音效、浮雕粘土爱心/音符飘散、3 阶暖金花瓣爆发
  // - 严守布局边界：绝不改动 #shop-cat-stage 的 right/left/top/bottom/width（移动端 right: 26px 100% 完好！）
  // ============================================================================
  const MALT_FALLBACK_STYLE_ID = 'aaa-malt-animator-style';
  // 基于 shop_cat.webp (420x344) 像素实测标定的眼部与耳尖归一化坐标
  const MALT_LANDMARKS = {
    le: [0.1368, 0.3308, 0.043, 0.045],
    re: [0.3110, 0.3468, 0.048, 0.047],
    cheeks: [[0.072, 0.404], [0.358, 0.415]],
    bell: [0.205, 0.722]
  };

  const MALT_ENV_WASH = {
    sunny:  { rgb: [255, 232, 168], a: 0.16 },
    rain:   { rgb: [168, 208, 240], a: 0.20 },
    breeze: { rgb: [226, 246, 214], a: 0.14 },
    dusk:   { rgb: [255, 168, 108], a: 0.24 },
    night:  { rgb: [255, 192, 102], a: 0.26 }
  };

  const MALT_SVG_ICONS = {
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19.6C7 16 4 13 4 9.2A4.3 4.3 0 0 1 8.3 4.9c1.6 0 2.9.8 3.7 2 .8-1.2 2.1-2 3.7-2A4.3 4.3 0 0 1 20 9.2c0 3.8-3 6.8-8 10.4z" fill="#ef8b88" stroke="#6c3424" stroke-width="1.5" stroke-linejoin="round"/><ellipse cx="8.8" cy="8.4" rx="1.4" ry="0.9" transform="rotate(-24 8.8 8.4)" fill="#fff2ec" opacity="0.8"/></svg>',
    goldHeart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19.6C7 16 4 13 4 9.2A4.3 4.3 0 0 1 8.3 4.9c1.6 0 2.9.8 3.7 2 .8-1.2 2.1-2 3.7-2A4.3 4.3 0 0 1 20 9.2c0 3.8-3 6.8-8 10.4z" fill="#f7cb63" stroke="#7d4a16" stroke-width="1.5" stroke-linejoin="round"/><ellipse cx="8.8" cy="8.4" rx="1.5" ry="0.95" transform="rotate(-24 8.8 8.4)" fill="#fffbe8" opacity="0.88"/></svg>',
    note: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.2 17a2.5 2.5 0 1 1-1.9-2.4V7.2l8.5-2v8.5a2.5 2.5 0 1 1-1.9-2.4V8.1l-4.7 1.1V17z" fill="#f2be5c" stroke="#6a3e17" stroke-width="1.4" stroke-linejoin="round"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.4c.6 4.2 2.4 6 6.6 6.6-4.2.6-6 2.4-6.6 6.6-.6-4.2-2.4-6-6.6-6.6 4.2-.6 6-2.4 6.6-6.6z" fill="#ffe082" stroke="#7c4a18" stroke-width="1.4" stroke-linejoin="round"/></svg>'
  };

  function ensureMaltStyles() {
    if (typeof document === 'undefined' || document.getElementById(MALT_FALLBACK_STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = MALT_FALLBACK_STYLE_ID;
    style.textContent = `
      .shop-cat-stage.malt-aaa-live .shop-cat-img {
        opacity: 0;
        transition: opacity 0.16s ease;
      }
      .malt-rig-canvas {
        position: absolute;
        left: 0;
        top: 0;
        width: 100%;
        height: auto;
        pointer-events: none;
        z-index: 2;
        transform-origin: 50% 92%;
        will-change: transform;
        filter: drop-shadow(0 10px 10px rgba(36, 18, 5, 0.46));
      }
      .malt-combo-fx {
        position: absolute;
        inset: -26px -14px 14px;
        pointer-events: none;
        overflow: visible;
        z-index: 6;
      }
      .malt-purr-pop {
        position: absolute;
        width: 17px;
        height: 17px;
        pointer-events: none;
        transform: translate(-50%, 0) scale(0.5);
        animation: maltPurrFloat 1.25s cubic-bezier(0.2, 0.9, 0.3, 1) forwards;
      }
      .malt-purr-pop svg { width: 100%; height: 100%; display: block; }
      @keyframes maltPurrFloat {
        0%   { opacity: 0; transform: translate(-50%, 6px) scale(0.45) rotate(-10deg); }
        22%  { opacity: 1; transform: translate(calc(-50% + var(--mx, 0px) * 0.35), -14px) scale(1.08) rotate(8deg); }
        100% { opacity: 0; transform: translate(calc(-50% + var(--mx, 0px)), -54px) scale(0.92) rotate(-8deg); }
      }
    `;
    const head = document.head || document.documentElement;
    const firstLink = head.querySelector('link[rel="stylesheet"]');
    if (firstLink) head.insertBefore(style, firstLink);
    else head.appendChild(style);
  }

  function createMaltAnimator() {
    const m = {
      attached: false,
      stage: null,
      imgEl: null,
      canvas: null,
      comboFx: null,
      sprite: null,
      spriteLoaded: false,
      w: 420,
      h: 344,
      furL: [242, 206, 162],
      furR: [236, 194, 146],
      mood: 'cozy',
      envMood: 'sunny',
      comboLevel: 0,
      petCount: 0,
      comboExpireAt: 0,
      lastPetTs: 0,
      // 阻尼弹簧（挤压拉伸 + 轻跃）
      sx: 1, sy: 1, ty: 0, rot: 0,
      vsx: 0, vsy: 0, vty: 0, vrot: 0,
      // 瞌睡眨眼 + 呼噜笑眼 + 耳尖轻抖
      nextBlinkAt: 1.6 + Math.random() * 2.2,
      blinkProg: -1,
      blinkDur: 0.24,
      sleepyDroop: 0.14,
      happySquint: 0,
      happyUntil: 0,
      earL: 0, earR: 0,
      earLVel: 0, earRVel: 0,
      nextEarAt: 2.2 + Math.random() * 3.0,
      hovering: false,
      rafId: 0,
      lastTs: 0,
      onClickBound: null,
      onEnterBound: null,
      onLeaveBound: null
    };

    function sampleFurColor(data, w, h, cx, cy, rad) {
      let r = 0, g = 0, b = 0, cnt = 0;
      const x0 = Math.max(0, Math.floor(cx - rad));
      const x1 = Math.min(w - 1, Math.ceil(cx + rad));
      const y0 = Math.max(0, Math.floor(cy - rad));
      const y1 = Math.min(h - 1, Math.ceil(cy + rad));
      const d = data.data;
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const i = (y * w + x) * 4;
          if (d[i + 3] < 200) continue;
          const pr = d[i], pg = d[i + 1], pb = d[i + 2];
          if (pr > 140 && pg > 105 && pb > 65) {
            r += pr; g += pg; b += pb; cnt++;
          }
        }
      }
      if (!cnt) return [240, 200, 152];
      return [Math.round(r / cnt), Math.round(g / cnt), Math.round(b / cnt)];
    }

    function loadSprite(src) {
      if (!src) return;
      if (m.sprite && m.sprite.datasetSrc === src) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.datasetSrc = src;
      img.onload = () => {
        m.w = img.naturalWidth || 420;
        m.h = img.naturalHeight || 344;
        try {
          const off = document.createElement('canvas');
          off.width = m.w;
          off.height = m.h;
          const octx = off.getContext('2d');
          octx.drawImage(img, 0, 0);
          const idata = octx.getImageData(0, 0, m.w, m.h);
          const le = MALT_LANDMARKS.le;
          const re = MALT_LANDMARKS.re;
          m.furL = sampleFurColor(idata, m.w, m.h, le[0] * m.w, (le[1] - le[3] * 1.35) * m.h, 5);
          m.furR = sampleFurColor(idata, m.w, m.h, re[0] * m.w, (re[1] - re[3] * 1.35) * m.h, 5);
        } catch (_) {}
        m.spriteLoaded = true;
        if (m.stage) m.stage.classList.add('malt-aaa-live');
      };
      img.src = window.bayImages?.[src] || src;
      m.sprite = img;
    }

    function twitchEar(side) {
      if (REDUCED_MOTION) return;
      const s = side || (Math.random() < 0.5 ? 'left' : 'right');
      if (s === 'left' || s === 'both') m.earLVel += (Math.random() < 0.5 ? -1 : 1) * 28;
      if (s === 'right' || s === 'both') m.earRVel += (Math.random() < 0.5 ? -1 : 1) * 28;
    }

    function blink(sleepy) {
      m.blinkProg = 0;
      m.blinkDur = sleepy ? 0.30 : 0.17;
    }

    function spawnPurrFx(comboLevel) {
      if (!m.comboFx || typeof document === 'undefined') return;
      const sets = {
        1: ['heart', 'note', 'heart'],
        2: ['heart', 'note', 'sparkle', 'heart', 'note'],
        3: ['goldHeart', 'note', 'goldHeart', 'sparkle', 'heart', 'note', 'goldHeart']
      };
      const items = sets[comboLevel] || sets[1];
      for (let i = 0; i < items.length; i++) {
        const el = document.createElement('span');
        el.className = 'malt-purr-pop';
        el.innerHTML = MALT_SVG_ICONS[items[i]] || MALT_SVG_ICONS.heart;
        const spreadX = (Math.random() - 0.5) * 34;
        el.style.left = `${16 + (i / Math.max(1, items.length - 1)) * 68 + (Math.random() - 0.5) * 8}%`;
        el.style.top = `${16 + (i % 2) * 14}%`;
        el.style.setProperty('--mx', `${spreadX.toFixed(1)}px`);
        el.style.animationDelay = `${(i * 0.065).toFixed(3)}s`;
        m.comboFx.appendChild(el);
        setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 1500);
      }
    }

    function pet(opts) {
      const nowMs = performance.now();
      // 60ms 内防重复连发（防止 DOM 点击监听与外部显式调用同时触发时连击加倍）
      if (!(opts && opts.force) && nowMs - m.lastPetTs < 60) {
        return { comboLevel: m.comboLevel || 1, petCount: m.petCount };
      }
      m.lastPetTs = nowMs;
      m.petCount++;

      if (nowMs <= m.comboExpireAt) {
        m.comboLevel = Math.min(3, (m.comboLevel || 0) + 1);
      } else {
        m.comboLevel = 1;
      }
      m.comboExpireAt = nowMs + 4800;
      m.happyUntil = nowMs + (m.comboLevel >= 3 ? 3200 : (m.comboLevel === 2 ? 2400 : 1850));
      m.mood = m.comboLevel >= 3 ? 'excited' : 'purr';

      // 按 3 阶连击施加富有弹性的粘土挤压拉伸冲量 + 耳尖欢快抖动
      if (!REDUCED_MOTION) {
        const amp = m.comboLevel === 3 ? 1.38 : (m.comboLevel === 2 ? 1.15 : 0.94);
        m.vsx += 1.55 * amp;
        m.vsy -= 1.75 * amp;
        m.vty += 22 * amp;
        m.vrot += (m.petCount % 2 === 0 ? 1 : -1) * 16 * amp;
        twitchEar(m.comboLevel >= 2 ? 'both' : (m.petCount % 2 === 0 ? 'left' : 'right'));
      }

      spawnPurrFx(m.comboLevel);

      // 联动 AAA 音频导演（3 阶渐强猫咪呼噜 + 颈铃清音）
      try {
        if (global.ClayAudioDirector && typeof global.ClayAudioDirector.playCatPurr === 'function') {
          global.ClayAudioDirector.playCatPurr(m.comboLevel);
        }
      } catch (_) {}

      // 3 阶满级连击时在麦芽位置绽放暖金花瓣微爆！
      if (m.comboLevel >= 3 && m.stage) {
        try {
          if (global.ClayAAARenderer && typeof global.ClayAAARenderer.burstPetals === 'function') {
            const rect = m.stage.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              global.ClayAAARenderer.burstPetals(
                rect.left + rect.width * 0.5,
                rect.top + rect.height * 0.35,
                16,
                ['#ffd873', '#f5a5a8', '#fff4d4', '#f7b96b']
              );
            }
          }
        } catch (_) {}
      }

      return { comboLevel: m.comboLevel, petCount: m.petCount };
    }

    function renderFrame(dt, nowSec) {
      if (!m.attached || !m.canvas || !m.spriteLoaded || !m.sprite) return;
      const nowMs = nowSec * 1000;

      // 连击过期自然回落到慵懒打盹态
      if (m.comboLevel > 0 && nowMs > m.comboExpireAt) {
        m.comboLevel = 0;
        if (m.mood === 'purr' || m.mood === 'excited') m.mood = 'cozy';
      }

      // 1) 阻尼弹簧积分（呼吸起伏 + 抚摸挤压弹性）
      const breath = Math.sin(nowSec * 1.72) * 0.65 + Math.sin(nowSec * 0.94 + 1.1) * 0.35;
      const tgtSx = 1 + (REDUCED_MOTION ? 0 : breath * 0.018);
      const tgtSy = 1 - (REDUCED_MOTION ? 0 : breath * 0.014);
      const tgtTy = REDUCED_MOTION ? 0 : breath * 1.1;
      const tgtRot = m.hovering && !REDUCED_MOTION ? -1.4 : 0;

      const stepDt = Math.min(dt, 0.033);
      const k = 155, d = 12.8;
      m.vsx += ((tgtSx - m.sx) * k - m.vsx * d) * stepDt;
      m.sx = clamp(m.sx + m.vsx * stepDt, 0.84, 1.18);
      m.vsy += ((tgtSy - m.sy) * k - m.vsy * d) * stepDt;
      m.sy = clamp(m.sy + m.vsy * stepDt, 0.82, 1.18);
      m.vty += ((tgtTy - m.ty) * 140 - m.vty * 13) * stepDt;
      m.ty = clamp(m.ty + m.vty * stepDt, -8, 6);
      m.vrot += ((tgtRot - m.rot) * 120 - m.vrot * 12) * stepDt;
      m.rot = clamp(m.rot + m.vrot * stepDt, -7, 7);

      // 2) 耳尖弹簧轻抖
      if (!REDUCED_MOTION && nowSec >= m.nextEarAt) {
        m.nextEarAt = nowSec + 2.8 + Math.random() * 4.4;
        twitchEar(Math.random() < 0.25 ? 'both' : (Math.random() < 0.5 ? 'left' : 'right'));
      }
      m.earLVel += ((0 - m.earL) * 240 - m.earLVel * 14) * stepDt;
      m.earL = clamp(m.earL + m.earLVel * stepDt, -1.2, 1.2);
      m.earRVel += ((0 - m.earR) * 240 - m.earRVel * 14) * stepDt;
      m.earR = clamp(m.earR + m.earRVel * stepDt, -1.2, 1.2);

      // 3) 瞌睡眨眼与呼噜弯月眼更新
      if (m.blinkProg >= 0) {
        m.blinkProg += dt / (m.blinkDur || 0.24);
        if (m.blinkProg >= 1) {
          m.blinkProg = -1;
          m.nextBlinkAt = nowSec + 2.8 + Math.random() * 4.0;
        }
      } else if (nowSec >= m.nextBlinkAt) {
        m.blinkProg = 0;
        m.blinkDur = (m.mood === 'sleepy' || m.comboLevel === 0) ? 0.27 : 0.16;
      }
      const blinkAmt = m.blinkProg >= 0 ? Math.sin(clamp(m.blinkProg, 0, 1) * Math.PI) : 0;
      const wantSleepy = m.mood === 'sleepy' ? 0.42 : (m.hovering ? 0.04 : 0.16);
      m.sleepyDroop += (wantSleepy - m.sleepyDroop) * Math.min(1, dt * 4.5);

      const wantHappy = (nowMs < m.happyUntil || m.mood === 'happy' || m.mood === 'purr' || m.mood === 'excited') ? 1 : 0;
      m.happySquint += (wantHappy - m.happySquint) * Math.min(1, dt * 9.0);

      // 4) 同步画布像素尺寸（与原图等比，保持清晰 HiDPI）
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      const pw = Math.round(m.w * dpr);
      const ph = Math.round(m.h * dpr);
      if (m.canvas.width !== pw || m.canvas.height !== ph) {
        m.canvas.width = pw;
        m.canvas.height = ph;
      }

      const ctx = m.canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, m.w, m.h);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // 5) 绘制麦芽本体 + 顶冠 0..14.5% 区域三段式无接缝双耳尖轻抖（中额头固定、左右耳独立弹性轻抖）
      const splitY = Math.round(m.h * 0.145);
      const leftEarEnd = Math.round(m.w * 0.215);
      const rightEarStart = Math.round(m.w * 0.355);
      // 身体与额头以下 + 额顶正中保持纹丝不动，零裂纹
      ctx.drawImage(m.sprite, 0, splitY, m.w, m.h - splitY, 0, splitY, m.w, m.h - splitY);
      ctx.drawImage(m.sprite, leftEarEnd, 0, rightEarStart - leftEarEnd, splitY + 1, leftEarEnd, 0, rightEarStart - leftEarEnd, splitY + 1);
      // 左右耳尖独立微弹性弯曲（底缘权重平滑归零衔接 splitY）
      const earSlices = 6;
      const earSliceH = splitY / earSlices;
      for (let i = 0; i < earSlices; i++) {
        const sy0 = i * earSliceH;
        const sy1 = Math.min(splitY + 1, (i + 1) * earSliceH + 0.8);
        const weight = Math.pow(Math.max(0, 1 - (i + 0.85) / earSlices), 1.5);
        const ldx = m.earL * 5.4 * weight;
        const ldy = Math.abs(m.earL) * 2.2 * weight;
        const rdx = m.earR * 5.4 * weight;
        const rdy = Math.abs(m.earR) * 2.2 * weight;
        ctx.drawImage(m.sprite, 0, sy0, leftEarEnd + 1, sy1 - sy0, ldx, sy0 + ldy, leftEarEnd + 1, sy1 - sy0);
        ctx.drawImage(m.sprite, rightEarStart - 1, sy0, m.w - rightEarStart + 1, sy1 - sy0, rightEarStart - 1 + rdx, sy0 + rdy, m.w - rightEarStart + 1, sy1 - sy0);
      }

      // 6) 动态环境边缘光洗染（严格 source-atop 剪裁在麦芽轮廓内，绝不染色背景）
      const envKey = MALT_ENV_WASH[m.envMood] ? m.envMood : 'sunny';
      const ew = MALT_ENV_WASH[envKey];
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      const washGrad = ctx.createRadialGradient(m.w * 0.12, m.h * 0.16, m.w * 0.04, m.w * 0.25, m.h * 0.32, m.w * 0.78);
      washGrad.addColorStop(0, `rgba(${ew.rgb[0]},${ew.rgb[1]},${ew.rgb[2]},${ew.a.toFixed(3)})`);
      washGrad.addColorStop(0.55, `rgba(${ew.rgb[0]},${ew.rgb[1]},${ew.rgb[2]},${(ew.a * 0.35).toFixed(3)})`);
      washGrad.addColorStop(1, `rgba(${ew.rgb[0]},${ew.rgb[1]},${ew.rgb[2]},0)`);
      ctx.fillStyle = washGrad;
      ctx.fillRect(0, 0, m.w, m.h);
      ctx.restore();

      // 7) 麦芽呼噜暖红脸颊（连击或开心时更柔润）
      if (m.happySquint > 0.05) {
        ctx.save();
        for (let c = 0; c < MALT_LANDMARKS.cheeks.length; c++) {
          const cx = MALT_LANDMARKS.cheeks[c][0] * m.w;
          const cy = MALT_LANDMARKS.cheeks[c][1] * m.h;
          const rx = m.w * 0.068;
          const ry = m.h * 0.046;
          const cg = ctx.createRadialGradient(cx, cy, 1, cx, cy, rx);
          cg.addColorStop(0, `rgba(242, 118, 108, ${(0.34 * m.happySquint).toFixed(3)})`);
          cg.addColorStop(1, 'rgba(242, 118, 108, 0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 8) 麦芽瞌睡上眼睑 / 自然眨眼 / 呼噜弯弯月牙笑眼（用原图毛色柔边覆合，毫无违和！）
      const lidAmt = Math.max(blinkAmt, m.happySquint);
      const isPurrArc = m.happySquint > blinkAmt && m.happySquint > 0.25;
      const eyes = [
        { pos: MALT_LANDMARKS.le, fur: m.furL },
        { pos: MALT_LANDMARKS.re, fur: m.furR }
      ];
      for (let e = 0; e < eyes.length; e++) {
        const ep = eyes[e].pos;
        const fur = eyes[e].fur;
        const ex = ep[0] * m.w;
        const ey = ep[1] * m.h;
        const erx = ep[2] * m.w;
        const ery = ep[3] * m.h;

        if (lidAmt > 0.05) {
          // 柔和采样毛色覆盖圆润黑瞳
          const crx = erx * 1.18;
          const cry = ery * 1.18;
          const fg = ctx.createRadialGradient(ex, ey, crx * 0.35, ex, ey, Math.max(crx, cry));
          fg.addColorStop(0, `rgba(${fur[0]},${fur[1]},${fur[2]},${Math.min(1, lidAmt * 1.25).toFixed(3)})`);
          fg.addColorStop(0.76, `rgba(${fur[0]},${fur[1]},${fur[2]},${Math.min(1, lidAmt * 1.05).toFixed(3)})`);
          fg.addColorStop(1, `rgba(${fur[0]},${fur[1]},${fur[2]},0)`);
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.ellipse(ex, ey, crx, cry, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.lineCap = 'round';
          // 眼睑柔影
          ctx.strokeStyle = `rgba(136, 78, 42, ${(0.28 * lidAmt).toFixed(3)})`;
          ctx.lineWidth = Math.max(2.6, erx * 0.26);
          ctx.beginPath();
          if (isPurrArc) {
            ctx.arc(ex, ey + ery * 0.26, erx * 0.78, Math.PI * 1.12, Math.PI * 1.88);
          } else {
            ctx.moveTo(ex - erx * 0.78, ey + ery * 0.14);
            ctx.quadraticCurveTo(ex, ey + ery * 0.42, ex + erx * 0.78, ey + ery * 0.14);
          }
          ctx.stroke();

          // 暖棕猫咪睫毛弯弧（呼噜时向上 ^_^，打盹眨眼时温柔微垂）
          ctx.strokeStyle = `rgba(68, 38, 20, ${(Math.min(0.96, lidAmt * 1.12)).toFixed(3)})`;
          ctx.lineWidth = Math.max(3.0, erx * 0.28);
          ctx.beginPath();
          if (isPurrArc) {
            ctx.arc(ex, ey + ery * 0.18, erx * 0.78, Math.PI * 1.14, Math.PI * 1.86);
          } else {
            ctx.moveTo(ex - erx * 0.78, ey + ery * 0.04);
            ctx.quadraticCurveTo(ex, ey + ery * 0.30, ex + erx * 0.78, ey + ery * 0.04);
          }
          ctx.stroke();
          ctx.restore();
        } else if (m.sleepyDroop > 0.06) {
          // 慵懒微垂的瞌睡上眼皮（像刚晒暖阳打盹的小橘猫）
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(ex, ey, erx * 1.05, ery * 1.05, 0, 0, Math.PI * 2);
          ctx.clip();
          const dropH = ery * (0.45 + m.sleepyDroop * 1.15);
          ctx.fillStyle = `rgba(${fur[0]},${fur[1]},${fur[2]},0.92)`;
          ctx.fillRect(ex - erx * 1.2, ey - ery * 1.2, erx * 2.4, dropH);
          ctx.strokeStyle = 'rgba(116, 66, 36, 0.35)';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(ex - erx, ey - ery * 1.2 + dropH);
          ctx.quadraticCurveTo(ex, ey - ery * 1.2 + dropH + 2.5, ex + erx, ey - ery * 1.2 + dropH);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 9) 黄铜颈铃极柔和暖金高光闪烁
      const bellX = MALT_LANDMARKS.bell[0] * m.w;
      const bellY = MALT_LANDMARKS.bell[1] * m.h;
      const bellPulse = 0.26 + 0.22 * Math.sin(nowSec * 2.6) + m.happySquint * 0.28;
      ctx.save();
      const bg = ctx.createRadialGradient(bellX - 4, bellY - 4, 1, bellX, bellY, m.w * 0.055);
      bg.addColorStop(0, `rgba(255, 248, 212, ${clamp(bellPulse, 0, 0.72).toFixed(3)})`);
      bg.addColorStop(1, 'rgba(255, 248, 212, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(bellX, bellY, m.w * 0.055, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 10) 仅对内部画布施加弹簧挤压与微倾（绝不改动外层 #shop-cat-stage 的位置或尺寸锚点！）
      m.canvas.style.transform = `translate3d(0, ${m.ty.toFixed(2)}px, 0) rotate(${m.rot.toFixed(2)}deg) scale(${m.sx.toFixed(4)}, ${m.sy.toFixed(4)})`;
    }

    function startLoop() {
      if (m.rafId || typeof global.requestAnimationFrame !== 'function') return;
      m.lastTs = performance.now();
      const tick = (ts) => {
        if (!m.attached) {
          m.rafId = 0;
          return;
        }
        const dt = Math.max(0.004, Math.min(0.05, (ts - m.lastTs) / 1000));
        m.lastTs = ts;
        // 仅当前厅可见时绘制，节省后台电量
        const lobby = typeof document !== 'undefined' ? document.getElementById('lobby-view') : null;
        if (!lobby || !lobby.classList.contains('hidden')) {
          renderFrame(dt, ts / 1000);
        }
        m.rafId = global.requestAnimationFrame(tick);
      };
      m.rafId = global.requestAnimationFrame(tick);
    }

    function attach(targetOrSelector) {
      if (typeof document === 'undefined') return false;
      const el = typeof targetOrSelector === 'string'
        ? document.querySelector(targetOrSelector)
        : (targetOrSelector || document.getElementById('shop-cat-stage'));
      if (!el) return false;
      if (m.attached && m.stage === el) return true;
      if (m.attached) detach();

      ensureMaltStyles();
      const img = el.querySelector('.shop-cat-img');
      if (!img) return false;

      let canvas = el.querySelector('.malt-rig-canvas');
      if (!canvas) {
        canvas = document.createElement('canvas');
        canvas.className = 'malt-rig-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        el.insertBefore(canvas, img.nextSibling);
      }

      let comboFx = el.querySelector('.malt-combo-fx');
      if (!comboFx) {
        comboFx = document.createElement('div');
        comboFx.className = 'malt-combo-fx';
        comboFx.setAttribute('aria-hidden', 'true');
        el.appendChild(comboFx);
      }

      m.stage = el;
      m.imgEl = img;
      m.canvas = canvas;
      m.comboFx = comboFx;
      m.attached = true;
      m.envMood = sharedEnvMood || 'sunny';

      m.onClickBound = () => { pet(); };
      m.onEnterBound = () => { m.hovering = true; twitchEar('left'); };
      m.onLeaveBound = () => { m.hovering = false; };
      el.addEventListener('click', m.onClickBound);
      el.addEventListener('pointerenter', m.onEnterBound, { passive: true });
      el.addEventListener('pointerleave', m.onLeaveBound, { passive: true });

      loadSprite(img.getAttribute('src') || img.src || 'assets/shop_cat.webp');
      startLoop();
      return true;
    }

    function detach() {
      if (!m.attached) return;
      m.attached = false;
      if (m.rafId) {
        global.cancelAnimationFrame(m.rafId);
        m.rafId = 0;
      }
      if (m.stage) {
        if (m.onClickBound) m.stage.removeEventListener('click', m.onClickBound);
        if (m.onEnterBound) m.stage.removeEventListener('pointerenter', m.onEnterBound);
        if (m.onLeaveBound) m.stage.removeEventListener('pointerleave', m.onLeaveBound);
        m.stage.classList.remove('malt-aaa-live');
      }
      if (m.canvas && m.canvas.parentNode) m.canvas.parentNode.removeChild(m.canvas);
      if (m.comboFx && m.comboFx.parentNode) m.comboFx.parentNode.removeChild(m.comboFx);
      m.stage = null;
      m.imgEl = null;
      m.canvas = null;
      m.comboFx = null;
    }

    function setMood(mood) {
      const valid = ['sleepy', 'cozy', 'happy', 'excited', 'purr'];
      m.mood = valid.indexOf(mood) >= 0 ? mood : 'cozy';
      if (m.mood === 'happy' || m.mood === 'purr' || m.mood === 'excited') {
        m.happyUntil = performance.now() + 2000;
      }
      return m.mood;
    }

    function setEnvironmentMood(mood) {
      const key = String(mood || 'sunny').trim().toLowerCase();
      if (key === 'morning' || key === 'clear' || key === 'day') m.envMood = 'sunny';
      else if (key === 'rainy' || key === 'mist' || key === 'drizzle') m.envMood = 'rain';
      else if (key === 'windy' || key === 'spring') m.envMood = 'breeze';
      else if (key === 'sunset' || key === 'golden' || key === 'twilight') m.envMood = 'dusk';
      else if (key === 'starlight' || key === 'lantern' || key === 'evening') m.envMood = 'night';
      else m.envMood = MALT_ENV_WASH[key] ? key : 'sunny';
      return m.envMood;
    }

    function getState() {
      return {
        attached: m.attached,
        comboLevel: m.comboLevel,
        mood: m.mood,
        envMood: m.envMood,
        petCount: m.petCount
      };
    }

    return {
      attach,
      detach,
      pet,
      onPet: pet,
      setMood,
      setEnvironmentMood,
      twitchEar,
      blink,
      getState
    };
  }

  const maltAnimator = createMaltAnimator();
  global.ClayMaltAnimator = maltAnimator;

  function bootAll() {
    ensureInit();
    maltAnimator.attach('#shop-cat-stage');
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bootAll, { once: true });
    } else {
      bootAll();
    }
  }
})(window);
