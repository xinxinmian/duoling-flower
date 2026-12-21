// src/npcRig.js — 《多灵球的花店 · 蜜桃海边》AAA Live2D 级 3D 哑光粘土偶柔性弯折 + 环境轮廓光 + 实时眉眼/口型/浮雕微粒渲染器
// 26 层数学连续切片柔性弯折（腰稳头动零断层 + 胸腔呼吸弹性 + 头颈/帽饰发梢二级滞后惯性 + 转头立体柔光）
// + 动态天气/时段环境边缘光洗染（source-atop 严格锁死在粘土轮廓内）
// + 像素级局部粘土肤色采样 + 柔和眼睑投影与立体月牙笑眼 + 立体粘土眉弧 + 3D 手捏粘土情绪微粒 + 实时粘土口型

(function (global) {
  'use strict';

  // 经像素实测 + 视觉校准图逐一核验的 6 位粘土居民五官比例配置（归一化 0..1）
  // 注意：le / re / mouth / cheeks / neckY / squintBase / openSmileBase 严格保持原始像素标定不变！
  const RIG_PROFILES = {
    npc_01: {
      le: [0.319, 0.356, 0.031],
      re: [0.596, 0.334, 0.031],
      mouth: [0.464, 0.408, 0.068, 0.025],
      cheeks: [[0.275, 0.402], [0.640, 0.376]],
      neckY: 0.462,
      squintBase: false,
      brows: [[0.297, 0.306, 0.056, -0.14], [0.597, 0.283, 0.064, 0.10]],
      browColor: [118, 68, 44],
      browLight: false,
      browThick: 1.0
    },
    npc_02: {
      le: [0.369, 0.292, 0.033],
      re: [0.676, 0.292, 0.033],
      mouth: [0.522, 0.366, 0.088, 0.036],
      cheeks: [[0.300, 0.354], [0.730, 0.354]],
      neckY: 0.452,
      squintBase: false,
      openSmileBase: true,
      brows: [[0.349, 0.239, 0.066, -0.12], [0.693, 0.239, 0.068, 0.12]],
      browColor: [122, 62, 37],
      browLight: false,
      browThick: 1.04
    },
    npc_03: {
      le: [0.325, 0.254, 0.031],
      re: [0.674, 0.253, 0.031],
      mouth: [0.500, 0.368, 0.056, 0.022],
      cheeks: [[0.245, 0.326], [0.755, 0.326]],
      neckY: 0.432,
      squintBase: true, // 布朗爷爷自带圆框眼镜弯弯笑眼，保留原眼部、叠加灵动白眉/镜片暖光/暖颊与微张小口
      brows: [[0.306, 0.167, 0.092, -0.16], [0.662, 0.164, 0.090, 0.16]],
      browColor: [236, 228, 220],
      browLight: true,
      browThick: 1.55,
      glasses: [[0.312, 0.263, 0.098], [0.685, 0.264, 0.098]]
    },
    npc_04: {
      le: [0.338, 0.341, 0.034],
      re: [0.646, 0.327, 0.034],
      mouth: [0.494, 0.408, 0.068, 0.026],
      cheeks: [[0.280, 0.392], [0.695, 0.382]],
      neckY: 0.468,
      squintBase: false,
      brows: [[0.315, 0.291, 0.064, -0.15], [0.655, 0.277, 0.066, 0.12]],
      browColor: [101, 57, 37],
      browLight: false,
      browThick: 1.0
    },
    npc_05: {
      le: [0.313, 0.350, 0.039],
      re: [0.677, 0.349, 0.039],
      mouth: [0.496, 0.415, 0.086, 0.030],
      cheeks: [[0.255, 0.402], [0.735, 0.402]],
      neckY: 0.482,
      squintBase: false,
      brows: [[0.294, 0.295, 0.078, -0.16], [0.686, 0.293, 0.078, 0.16]],
      browColor: [232, 222, 214],
      browLight: true,
      browThick: 1.38
    },
    npc_06: {
      le: [0.311, 0.319, 0.033],
      re: [0.618, 0.318, 0.033],
      mouth: [0.465, 0.382, 0.076, 0.028],
      cheeks: [[0.260, 0.368], [0.660, 0.368]],
      neckY: 0.456,
      squintBase: false,
      brows: [[0.296, 0.268, 0.066, -0.13], [0.633, 0.268, 0.068, 0.13]],
      browColor: [122, 69, 43],
      browLight: false,
      browThick: 1.02
    }
  };

  const CACHE = new Map(); // src -> { img, loaded, w, h, key, profile, skinL, skinR, skinM, skinMTop, skinBrowL, skinBrowR }

  // AAA 动态环境/天气边缘光配色表（全部采用 source-atop 柔和叠染在角色受光边缘，绝不染色背景）
  const ENV_PRESETS = {
    sunny: {
      rimRgb: [255, 232, 168],
      rimAlpha: 0.22,
      crownRgb: [255, 244, 206],
      crownAlpha: 0.16,
      fillRgb: [255, 214, 152],
      fillAlpha: 0.08,
      shadeRgb: [132, 82, 48],
      shadeAlpha: 0.04,
      sideDir: -1, // 左上暖阳来光
      flicker: 0.04
    },
    rain: {
      rimRgb: [168, 210, 242],
      rimAlpha: 0.24,
      crownRgb: [198, 226, 248],
      crownAlpha: 0.16,
      fillRgb: [255, 212, 162], // 右侧室内暖灯温柔回补，凸显雨窗玻璃房对比
      fillAlpha: 0.11,
      shadeRgb: [72, 96, 128],
      shadeAlpha: 0.09,
      sideDir: -1,
      flicker: 0.03
    },
    breeze: {
      rimRgb: [228, 248, 218],
      rimAlpha: 0.19,
      crownRgb: [255, 245, 210],
      crownAlpha: 0.15,
      fillRgb: [248, 224, 186],
      fillAlpha: 0.08,
      shadeRgb: [96, 112, 92],
      shadeAlpha: 0.04,
      sideDir: -1,
      flicker: 0.05
    },
    dusk: {
      rimRgb: [255, 168, 106],
      rimAlpha: 0.28,
      crownRgb: [255, 204, 142],
      crownAlpha: 0.18,
      fillRgb: [242, 146, 128],
      fillAlpha: 0.10,
      shadeRgb: [116, 56, 86],
      shadeAlpha: 0.11,
      sideDir: -1,
      flicker: 0.07
    },
    night: {
      rimRgb: [255, 192, 98],   // 暖琥珀壁灯边缘轮廓高光
      rimAlpha: 0.30,
      crownRgb: [255, 214, 134],
      crownAlpha: 0.20,
      fillRgb: [94, 122, 188],  // 暗部星夜靛蓝冷反光
      fillAlpha: 0.13,
      shadeRgb: [46, 58, 108],
      shadeAlpha: 0.15,
      sideDir: -1,
      flicker: 0.12
    }
  };

  const ENV_ALIASES = {
    sunny: 'sunny',
    morning: 'sunny',
    clear: 'sunny',
    day: 'sunny',
    rain: 'rain',
    rainy: 'rain',
    mist: 'rain',
    drizzle: 'rain',
    breeze: 'breeze',
    windy: 'breeze',
    spring: 'breeze',
    dusk: 'dusk',
    sunset: 'dusk',
    golden: 'dusk',
    twilight: 'dusk',
    night: 'night',
    starlight: 'night',
    lantern: 'night',
    evening: 'night'
  };

  let currentEnvMood = 'sunny';
  let envBlend = {
    rimRgb: [255, 232, 168],
    rimAlpha: 0.22,
    crownRgb: [255, 244, 206],
    crownAlpha: 0.16,
    fillRgb: [255, 214, 152],
    fillAlpha: 0.08,
    shadeRgb: [132, 82, 48],
    shadeAlpha: 0.04,
    flicker: 0.04,
    lastTs: 0
  };

  function normalizeEnvMood(mood) {
    const key = String(mood || 'sunny').trim().toLowerCase();
    return ENV_ALIASES[key] || 'sunny';
  }

  function setEnvironmentMood(mood) {
    currentEnvMood = normalizeEnvMood(mood);
    return currentEnvMood;
  }

  function getEnvironmentMood() {
    return currentEnvMood;
  }

  function lerpNum(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpRgbArr(cur, tgt, t) {
    cur[0] = lerpNum(cur[0], tgt[0], t);
    cur[1] = lerpNum(cur[1], tgt[1], t);
    cur[2] = lerpNum(cur[2], tgt[2], t);
  }

  function stepEnvBlend(targetMood, nowSec) {
    const preset = ENV_PRESETS[normalizeEnvMood(targetMood)] || ENV_PRESETS.sunny;
    const ts = nowSec || (performance.now() / 1000);
    const dt = envBlend.lastTs > 0 ? clamp(ts - envBlend.lastTs, 0.004, 0.08) : 0.05;
    envBlend.lastTs = ts;
    const k = clamp(dt * 4.2, 0.06, 0.35);
    lerpRgbArr(envBlend.rimRgb, preset.rimRgb, k);
    lerpRgbArr(envBlend.crownRgb, preset.crownRgb, k);
    lerpRgbArr(envBlend.fillRgb, preset.fillRgb, k);
    lerpRgbArr(envBlend.shadeRgb, preset.shadeRgb, k);
    envBlend.rimAlpha = lerpNum(envBlend.rimAlpha, preset.rimAlpha, k);
    envBlend.crownAlpha = lerpNum(envBlend.crownAlpha, preset.crownAlpha, k);
    envBlend.fillAlpha = lerpNum(envBlend.fillAlpha, preset.fillAlpha, k);
    envBlend.shadeAlpha = lerpNum(envBlend.shadeAlpha, preset.shadeAlpha, k);
    envBlend.flicker = lerpNum(envBlend.flicker, preset.flicker, k);
    return envBlend;
  }

  function detectKeyFromSrc(src) {
    const m = String(src || '').match(/(npc_0[1-6])/i);
    return m ? m[1].toLowerCase() : 'npc_01';
  }

  function rgbStr(r, g, b, a) {
    if (a === undefined) return `rgb(${r},${g},${b})`;
    return `rgba(${r},${g},${b},${a.toFixed(3)})`;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function sampleAvgColor(imgData, w, h, cx, cy, rad) {
    let r = 0, g = 0, b = 0, cnt = 0;
    const x0 = Math.max(0, Math.floor(cx - rad));
    const x1 = Math.min(w - 1, Math.ceil(cx + rad));
    const y0 = Math.max(0, Math.floor(cy - rad));
    const y1 = Math.min(h - 1, Math.ceil(cy + rad));
    const d = imgData.data;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = (y * w + x) * 4;
        if (d[i + 3] < 200) continue;
        // 排除深色眼珠、嘴线、白眉与发丝，只采暖肤色哑光粘土像素
        const pr = d[i], pg = d[i + 1], pb = d[i + 2];
        if (pr > 160 && pg > 110 && pb > 80 && pr > pg && (pr - pb) > 22) {
          r += pr; g += pg; b += pb; cnt++;
        }
      }
    }
    if (cnt === 0) return [242, 200, 170];
    return [Math.round(r / cnt), Math.round(g / cnt), Math.round(b / cnt)];
  }

  function mixRgb(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t)
    ];
  }

  function loadAsset(src) {
    if (!src) return null;
    if (CACHE.has(src)) return CACHE.get(src);
    const key = src.includes('visitor-') ? src : detectKeyFromSrc(src);
    const profile = RIG_PROFILES[key] || RIG_PROFILES.npc_01;
    const rec = {
      src,
      key,
      profile,
      img: new Image(),
      loaded: false,
      w: 248,
      h: 379,
      skinL: [242, 200, 170],
      skinR: [242, 200, 170],
      skinM: [240, 196, 166],
      skinMTop: [244, 204, 174],
      skinBrowL: [244, 204, 174],
      skinBrowR: [244, 204, 174]
    };
    rec.img.crossOrigin = 'anonymous';
    rec.img.onload = () => {
      rec.w = rec.img.naturalWidth || 248;
      rec.h = rec.img.naturalHeight || 379;
      try {
        const off = document.createElement('canvas');
        off.width = rec.w;
        off.height = rec.h;
        const octx = off.getContext('2d');
        octx.drawImage(rec.img, 0, 0);
        const data = octx.getImageData(0, 0, rec.w, rec.h);
        const p = rec.profile;
        const lx = p.le[0] * rec.w, ly = p.le[1] * rec.h, lr = p.le[2] * rec.w;
        const rx = p.re[0] * rec.w, ry = p.re[1] * rec.h, rr = p.re[2] * rec.w;
        const mx = p.mouth[0] * rec.w, my = p.mouth[1] * rec.h, mrx = p.mouth[2] * rec.w, mry = p.mouth[3] * rec.h;
        // 在眼珠正上方/外侧与人中/嘴角两侧采样真实柔和粘土肤色（避开下巴阴影！）
        rec.skinL = sampleAvgColor(data, rec.w, rec.h, lx, ly - lr * 1.45, 3);
        rec.skinR = sampleAvgColor(data, rec.w, rec.h, rx, ry - rr * 1.45, 3);
        const mL = sampleAvgColor(data, rec.w, rec.h, mx - mrx * 1.35, my - mry * 0.25, 3);
        const mR = sampleAvgColor(data, rec.w, rec.h, mx + mrx * 1.35, my - mry * 0.25, 3);
        const mT = sampleAvgColor(data, rec.w, rec.h, mx, my - mry * 1.45, 3);
        rec.skinM = [
          Math.round((mL[0] + mR[0] + mT[0]) / 3),
          Math.round((mL[1] + mR[1] + mT[1]) / 3),
          Math.round((mL[2] + mR[2] + mT[2]) / 3)
        ];
        rec.skinMTop = mT;

        // 采样左右眉间/眉下纯净额头粘土肤色（用于眉弧微抬/柔化时无痕遮盖静态原眉）
        if (p.brows && p.brows.length === 2) {
          const lb = p.brows[0];
          const rb = p.brows[1];
          const lbx = lb[0] * rec.w, lby = lb[1] * rec.h;
          const rbx = rb[0] * rec.w, rby = rb[1] * rec.h;
          const midForeX = (lbx + rbx) * 0.5;
          const midForeY = (lby + rby) * 0.5;
          const foreMid = sampleAvgColor(data, rec.w, rec.h, midForeX, midForeY, 4);
          const foreL = sampleAvgColor(data, rec.w, rec.h, lbx + lr * 0.85, lby + lr * 0.65, 3);
          const foreR = sampleAvgColor(data, rec.w, rec.h, rbx - rr * 0.85, rby + rr * 0.65, 3);
          rec.skinBrowL = mixRgb(foreL, foreMid, 0.35);
          rec.skinBrowR = mixRgb(foreR, foreMid, 0.35);
        } else {
          rec.skinBrowL = rec.skinL;
          rec.skinBrowR = rec.skinR;
        }
      } catch (_) {}
      rec.loaded = true;
    };
    rec.img.src = window.bayImages?.[src] || src;
    CACHE.set(src, rec);
    return rec;
  }

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  // 在目标 <canvas> 上按 22 层数学连续弯折 + 立体微表情渲染完整粘土偶
  function renderRig(canvas, imgSrc, params) {
    if (!canvas || !imgSrc) return false;
    const rec = loadAsset(imgSrc);
    if (!rec || !rec.loaded) return false;

    const pIn = params || {};
    const dpr = Math.min(global.devicePixelRatio || 1, 2);
    const padX = 28; // 左右留白避免柔性侧倾裁剪帽檐或手掌（严格保持原画布几何比例）
    const padTop = 24;
    const padBot = 10;
    const logW = rec.w + padX * 2;
    const logH = rec.h + padTop + padBot;
    const pixW = Math.round(logW * dpr);
    const pixH = Math.round(logH * dpr);

    if (canvas.width !== pixW || canvas.height !== pixH) {
      canvas.width = pixW;
      canvas.height = pixH;
    }
    const leftPct = (-(padX / rec.w) * 100).toFixed(2) + '%';
    const topPct = (-(padTop / rec.h) * 100).toFixed(2) + '%';
    const widthPct = (((rec.w + padX * 2) / rec.w) * 100).toFixed(2) + '%';
    const heightPct = (((rec.h + padTop + padBot) / rec.h) * 100).toFixed(2) + '%';
    if (canvas.dataset.rigKey !== rec.key) {
      canvas.dataset.rigKey = rec.key;
      canvas.style.left = leftPct;
      canvas.style.top = topPct;
      canvas.style.width = widthPct;
      canvas.style.height = heightPct;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, logW, logH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if(imgSrc.includes('visitor-')){
      ctx.drawImage(rec.img,padX,padTop);return true;
    }
    const p = rec.profile;
    const w = rec.w;
    const h = rec.h;
    const ox = padX;
    const oy = padTop;

    // 柔性弯折与实时微表演参数（由 npcActor 60fps 阻尼弹簧传入，全部缺省安全）
    const headBendX    = pIn.headBendX || 0;                       // 头部水平轻摆（px，-10..+10）
    const headNodY     = pIn.headNodY || 0;                        // 头部轻点俯仰（px，-7..+7）
    const headTilt     = pIn.headTilt || 0;                        // 头部额外倾斜弧度（rad）
    const headLagX     = clamp(pIn.headLagX || 0, -4.2, 4.2);      // 颈/头柔和滞后惯性 X
    const headLagY     = clamp(pIn.headLagY || 0, -3.2, 3.2);      // 颈/头柔和滞后惯性 Y
    const accLagX      = clamp(pIn.accLagX != null ? pIn.accLagX : headLagX * 0.48, -5.0, 5.0); // 帽饰/发梢次级滞后 X
    const accLagY      = clamp(pIn.accLagY != null ? pIn.accLagY : headLagY * 0.45, -4.0, 4.0); // 帽饰/发梢次级滞后 Y
    const accBounce    = clamp(pIn.accBounce != null ? pIn.accBounce : (pIn.breathY || 0) * 0.18, -3.5, 3.5);
    const headTurn     = clamp(pIn.headTurn || (headBendX / 11), -1, 1); // 转头方向（驱动柔光立体深度）
    const breathY      = pIn.breathY || 0;                         // 胸腔自然呼吸轻抬
    const blink        = clamp(pIn.blink || 0, 0, 1);              // 0=睁眼, 1=闭眼
    const happyEyes    = clamp(pIn.happyEyes || 0, 0, 1);          // 0..1 开心弯弯月牙眼
    const mouthOpen    = clamp(pIn.mouthOpen || 0, 0, 1);          // 0..1 实时张嘴度
    const mouthShape   = pIn.mouthShape || 'a';                    // 'a' | 'o' | 'e' | 'smile'
    const blush        = clamp(pIn.blush || 0, 0, 1);              // 0..1 害羞/开心柔红腮红
    const gazeX        = clamp(pIn.gazeX || 0, -1, 1);             // -1..1 柔和视线水平偏移
    const gazeY        = clamp(pIn.gazeY || 0, -1, 1);             // -1..1 柔和视线垂直偏移
    const browLift     = clamp(pIn.browLift || 0, -1, 1);          // -1..1 眉毛抬落（好奇/问候/愉悦）
    const browSympathy = clamp(pIn.browSympathy || 0, 0, 1);       // 0..1 害羞/倾诉时的温柔内微拢
    const browJoy      = clamp(pIn.browJoy || 0, 0, 1);            // 0..1 开心/赞赏时的柔弯上扬
    const browAsym     = clamp(pIn.browAsym || 0, -1, 1);          // -1..1 细问/好奇时的俏皮微不对称挑眉
    const cheekPuff    = clamp(pIn.cheekPuff || 0, 0, 1);          // 0..1 戳一戳时的可爱微鼓腮
    const eyePop       = clamp(pIn.eyePop || 0, 0, 1);             // 0..1 戳一戳时的惊喜睁大闪烁
    const glintPhase   = pIn.glintPhase || 0;                      // 缓动柔光相位（用于爷爷镜片与灯火微光）
    const warmGlow     = clamp(pIn.warmGlow || 0, 0, 1);           // 情绪暖灯微映强度
    const envMood      = pIn.envMood ? normalizeEnvMood(pIn.envMood) : currentEnvMood;
    const sparkles     = Array.isArray(pIn.sparkles) ? pIn.sparkles : null;

    // 1) 26 层数学连续水平切片柔性弯折绘制原图
    //    - 柜台后腰部以下（ny >= 0.90）纹丝不动，杜绝底部晃动或穿帮
    //    - 胸腔区加入柔和呼吸横向微胀与肩部纵向弹性伸缩
    //    - 颈部以上叠加头颈滞后惯性；帽檐/发梢顶冠区（crownZone）叠加次级柔韧回弹惯性，零接缝、零双头重影！
    const slices = 26;
    const sliceH = h / slices;
    const neckY = p.neckY;

    function deformAt(ny) {
      // 腰部（0.91..1.0）牢牢扎根贝壳柜台后
      const torsoW = smoothstep(0.92, neckY, ny);
      const headW = smoothstep(neckY + 0.11, neckY - 0.14, ny);
      // 胸腔与双肩弹性钟形权重：在肩胸处最饱满，腰部与头顶平滑归零
      const chestZone = smoothstep(0.89, neckY + 0.14, ny) * (1 - smoothstep(neckY + 0.08, neckY - 0.04, ny));
      // 帽饰/发梢/丝带次级跟随区（仅作用于头顶饰物与发冠，不影响五官对齐）
      const crownZone = smoothstep(0.28, 0.01, ny);
      const relHeadY = Math.max(0, (neckY - ny) * h);

      const dx = headBendX * (0.20 * torsoW + 0.80 * headW)
        + headLagX * (0.14 * torsoW + 0.86 * headW)
        + accLagX * 0.65 * crownZone
        + Math.sin(headTilt) * relHeadY * 0.88;

      // 胸腔垂直呼吸弹性 + 头部点头与滞后微沉 + 帽饰发梢弹性回弹
      const breathElastic = -breathY * (torsoW * 0.88 + chestZone * 0.34);
      const dy = breathElastic
        + headNodY * (0.16 * torsoW + 0.84 * headW)
        + headLagY * (0.10 * torsoW + 0.90 * headW)
        + (accLagY * 0.58 - accBounce * 0.72) * crownZone;

      // 胸腔吸气横向微胀 + 帽饰垂直跳动时的柔韧微压扁/伸展
      const scaleX = 1
        + clamp(breathY, -4, 4) * 0.0054 * chestZone
        - accBounce * 0.0042 * crownZone;
      return { dx, dy, headW, torsoW, chestZone, crownZone, scaleX };
    }

    for (let i = 0; i < slices; i++) {
      const sy0 = i * sliceH;
      const sy1 = Math.min(h, (i + 1) * sliceH);
      const nyMid = (sy0 + sy1) * 0.5 / h;
      const dfTop = deformAt(sy0 / h);
      const dfMid = deformAt(nyMid);
      const dfBot = deformAt(sy1 / h);

      const destY0 = oy + sy0 + dfTop.dy;
      const destY1 = oy + sy1 + dfBot.dy;
      // 用上下边界差精确决定本切片绘制高度，并留 0.85px 抗锯齿微重叠，彻底杜绝裂纹与重影
      const drawH = Math.max(1, (destY1 - destY0) + (i < slices - 1 ? 0.85 : 0));
      const srcH = Math.min(h - sy0, (sy1 - sy0) + (i < slices - 1 ? 0.75 : 0));
      const drawW = w * dfMid.scaleX;
      const destX = ox + dfMid.dx - (drawW - w) * 0.5;

      ctx.drawImage(
        rec.img,
        0, sy0, w, srcH,
        destX, destY0, drawW, drawH
      );
    }

    // 1.5) 动态场景/天气环境边缘光洗染 + 转头柔和立体粘土光影调制
    //      严格使用 source-atop 锁在角色轮廓像素内部，绝不溢出污染背景！
    const envState = stepEnvBlend(envMood, glintPhase);
    const turnAbs = Math.abs(headTurn);
    {
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      const headMidY = oy + neckY * h * 0.54;
      const headRad = w * 0.62;
      const lampPulse = 1 + Math.sin(glintPhase * 2.4) * envState.flicker + Math.sin(glintPhase * 5.1) * (envState.flicker * 0.45);

      // 1.5a) AAA 环境边缘轮廓高光（从受光侧边缘斜扫入角色轮廓：晨阳暖金 / 细雨冷雾 / 暮色蜜桃 / 星夜琥珀灯缘）
      const rRgb = envState.rimRgb;
      const rimA = clamp(envState.rimAlpha * lampPulse, 0, 0.42);
      if (rimA > 0.01) {
        const edgeX = ox + w * 0.06;
        const edgeY = oy + h * 0.24;
        const rimGrad = ctx.createRadialGradient(edgeX, edgeY, w * 0.06, edgeX + w * 0.22, edgeY + h * 0.14, w * 0.88);
        rimGrad.addColorStop(0, rgbStr(Math.round(rRgb[0]), Math.round(rRgb[1]), Math.round(rRgb[2]), rimA));
        rimGrad.addColorStop(0.45, rgbStr(Math.round(rRgb[0]), Math.round(rRgb[1]), Math.round(rRgb[2]), rimA * 0.42));
        rimGrad.addColorStop(1, rgbStr(Math.round(rRgb[0]), Math.round(rRgb[1]), Math.round(rRgb[2]), 0));
        ctx.fillStyle = rimGrad;
        ctx.fillRect(0, 0, logW, logH);
      }

      // 1.5b) 头顶发冠与双肩边缘软轮廓光（勾勒粘土偶顶缘立体毛毡/哑光感）
      const cRgb = envState.crownRgb;
      const crownA = clamp(envState.crownAlpha * lampPulse, 0, 0.34);
      if (crownA > 0.01) {
        const crownGrad = ctx.createLinearGradient(ox, oy, ox, oy + h * 0.46);
        crownGrad.addColorStop(0, rgbStr(Math.round(cRgb[0]), Math.round(cRgb[1]), Math.round(cRgb[2]), crownA));
        crownGrad.addColorStop(0.55, rgbStr(Math.round(cRgb[0]), Math.round(cRgb[1]), Math.round(cRgb[2]), crownA * 0.28));
        crownGrad.addColorStop(1, rgbStr(Math.round(cRgb[0]), Math.round(cRgb[1]), Math.round(cRgb[2]), 0));
        ctx.fillStyle = crownGrad;
        ctx.fillRect(0, 0, logW, logH);
      }

      // 1.5c) 异侧柔和环境补光与背光深景阴影（雨天暖灯补光 / 夜晚蓝紫背影）
      const fRgb = envState.fillRgb;
      if (envState.fillAlpha > 0.01) {
        const fillGrad = ctx.createRadialGradient(ox + w * 0.94, oy + h * 0.46, w * 0.04, ox + w * 0.82, oy + h * 0.50, w * 0.72);
        fillGrad.addColorStop(0, rgbStr(Math.round(fRgb[0]), Math.round(fRgb[1]), Math.round(fRgb[2]), envState.fillAlpha));
        fillGrad.addColorStop(0.55, rgbStr(Math.round(fRgb[0]), Math.round(fRgb[1]), Math.round(fRgb[2]), envState.fillAlpha * 0.34));
        fillGrad.addColorStop(1, rgbStr(Math.round(fRgb[0]), Math.round(fRgb[1]), Math.round(fRgb[2]), 0));
        ctx.fillStyle = fillGrad;
        ctx.fillRect(0, 0, logW, logH);
      }
      const sRgb = envState.shadeRgb;
      if (envState.shadeAlpha > 0.015) {
        const shEnv = ctx.createLinearGradient(ox + w * 0.98, oy + h * 0.85, ox + w * 0.24, oy + h * 0.25);
        shEnv.addColorStop(0, rgbStr(Math.round(sRgb[0]), Math.round(sRgb[1]), Math.round(sRgb[2]), envState.shadeAlpha));
        shEnv.addColorStop(0.55, rgbStr(Math.round(sRgb[0]), Math.round(sRgb[1]), Math.round(sRgb[2]), envState.shadeAlpha * 0.32));
        shEnv.addColorStop(1, rgbStr(Math.round(sRgb[0]), Math.round(sRgb[1]), Math.round(sRgb[2]), 0));
        ctx.fillStyle = shEnv;
        ctx.fillRect(0, 0, logW, logH);
      }

      if (turnAbs > 0.04) {
        // 转向暖灯一侧轻柔受光，背离侧极轻微暖棕深度暗部，增强 3D 定格粘土体积感
        const litX = ox + w * (0.5 + headTurn * 0.34);
        const shadeX = ox + w * (0.5 - headTurn * 0.38);
        const litAlpha = Math.min(0.085, turnAbs * 0.075);
        const shadeAlpha = Math.min(0.075, turnAbs * 0.068);

        const litGrad = ctx.createRadialGradient(litX, headMidY - h * 0.04, w * 0.05, litX, headMidY, headRad);
        litGrad.addColorStop(0, `rgba(255, 246, 224, ${litAlpha.toFixed(3)})`);
        litGrad.addColorStop(0.65, `rgba(255, 238, 206, ${(litAlpha * 0.38).toFixed(3)})`);
        litGrad.addColorStop(1, 'rgba(255, 238, 206, 0)');
        ctx.fillStyle = litGrad;
        ctx.fillRect(0, 0, logW, logH);

        const shGrad = ctx.createRadialGradient(shadeX, headMidY + h * 0.04, w * 0.06, shadeX, headMidY + h * 0.04, headRad * 0.95);
        shGrad.addColorStop(0, `rgba(94, 52, 34, ${shadeAlpha.toFixed(3)})`);
        shGrad.addColorStop(0.65, `rgba(110, 62, 40, ${(shadeAlpha * 0.35).toFixed(3)})`);
        shGrad.addColorStop(1, 'rgba(110, 62, 40, 0)');
        ctx.fillStyle = shGrad;
        ctx.fillRect(0, 0, logW, logH);
      }

      if (warmGlow > 0.05) {
        // 开心/倾诉时头顶与面颊承接暖灯的极柔蜜糖色轮廓微映
        const gAlpha = Math.min(0.08, warmGlow * 0.07);
        const wGrad = ctx.createRadialGradient(ox + w * 0.5, headMidY - h * 0.06, w * 0.08, ox + w * 0.5, headMidY, w * 0.72);
        wGrad.addColorStop(0, `rgba(255, 238, 192, ${gAlpha.toFixed(3)})`);
        wGrad.addColorStop(1, 'rgba(255, 238, 192, 0)');
        ctx.fillStyle = wGrad;
        ctx.fillRect(0, 0, logW, logH);
      }
      ctx.restore();
    }

    // 2) 柔润粘土腮红 + 笑眼苹果肌隆起柔光 + 戳碰可爱鼓腮层
    const cheekLift = smoothstep(0.35, 0.92, happyEyes);
    if ((blush > 0.02 || cheekLift > 0.02 || cheekPuff > 0.02) && p.cheeks) {
      ctx.save();
      for (let c = 0; c < p.cheeks.length; c++) {
        const cxN = p.cheeks[c][0];
        const cyN = p.cheeks[c][1];
        const df = deformAt(cyN);
        // 开心眯眼时苹果肌自然微微向上提起；戳一戳鼓腮时面颊轻微外鼓饱满
        const liftDy = -cheekLift * h * 0.011;
        const puffScale = 1 + cheekPuff * 0.16;
        const cx = ox + cxN * w + df.dx + (c === 0 ? -1 : 1) * cheekPuff * w * 0.008;
        const cy = oy + cyN * h + df.dy + liftDy;

        // 2a) 暖桃红哑光腮红（叠加鼓腮暖红）
        const blushTotal = clamp(blush + cheekPuff * 0.42 + (p.squintBase ? cheekLift * 0.22 : 0), 0, 1.12);
        if (blushTotal > 0.02) {
          const rx = w * 0.088 * puffScale;
          const ry = w * 0.062 * puffScale;
          const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, rx);
          grad.addColorStop(0, `rgba(236, 108, 104, ${(0.35 * blushTotal).toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(242, 134, 126, ${(0.17 * blushTotal).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(242, 134, 126, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // 2b) 开心笑眼（happyEyes > 0.35）或鼓腮时的立体粘土苹果肌柔光与笑意卧蚕弧
        const plumpAmt = Math.max(cheekLift, cheekPuff * 0.85);
        if (plumpAmt > 0.03) {
          const hiX = cx + (c === 0 ? 1 : -1) * w * 0.014;
          const hiY = cy - h * 0.014;
          const hiRx = w * 0.056 * puffScale;
          const hiRy = w * 0.030 * puffScale;
          const hiGrad = ctx.createRadialGradient(hiX, hiY, 0.5, hiX, hiY, hiRx);
          hiGrad.addColorStop(0, `rgba(255, 244, 224, ${(0.30 * plumpAmt).toFixed(3)})`);
          hiGrad.addColorStop(0.6, `rgba(255, 232, 206, ${(0.14 * plumpAmt).toFixed(3)})`);
          hiGrad.addColorStop(1, 'rgba(255, 232, 206, 0)');
          ctx.fillStyle = hiGrad;
          ctx.beginPath();
          ctx.ellipse(hiX, hiY, hiRx, hiRy, c === 0 ? -0.14 : 0.14, 0, Math.PI * 2);
          ctx.fill();

          // 极柔下颊笑肌微荫（赋予“被笑肌托起”的柔和哑光定格粘土立体感）
          if (cheekLift > 0.05) {
            ctx.strokeStyle = `rgba(182, 102, 82, ${(0.12 * cheekLift).toFixed(3)})`;
            ctx.lineWidth = Math.max(1.0, w * 0.0058);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(cx, cy + h * 0.006, w * 0.044, Math.PI * 1.18, Math.PI * 1.82);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }

    // 3) 眼部活体演出层（自然眨眼 / 开心月牙笑眼 / 柔和珠子眼微扫视双高光 / 戳碰惊喜睁眼）
    if (!p.squintBase) {
      const eyes = [
        { pos: p.le, skin: rec.skinL, isLeft: true },
        { pos: p.re, skin: rec.skinR, isLeft: false }
      ];
      const lidAmount = Math.max(blink, happyEyes);
      const isHappyArc = happyEyes > blink && happyEyes > 0.25;
      const eyeOpenVis = 1 - smoothstep(0.06, 0.36, lidAmount);

      for (let e = 0; e < eyes.length; e++) {
        const eye = eyes[e];
        const df = deformAt(eye.pos[1]);
        const ex = ox + eye.pos[0] * w + df.dx;
        const ey = oy + eye.pos[1] * h + df.dy;
        const er = eye.pos[2] * w;

        if (lidAmount > 0.05) {
          // 用精准采样的四周粘土肤色柔边遮盖原黑豆眼
          const coverR = er * 1.50;
          const sg = ctx.createRadialGradient(ex, ey, coverR * 0.42, ex, ey, coverR);
          sg.addColorStop(0, rgbStr(eye.skin[0], eye.skin[1], eye.skin[2], Math.min(1, lidAmount * 1.28)));
          sg.addColorStop(0.74, rgbStr(eye.skin[0], eye.skin[1], eye.skin[2], Math.min(1, lidAmount * 1.05)));
          sg.addColorStop(1, rgbStr(eye.skin[0], eye.skin[1], eye.skin[2], 0));
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(ex, ey, coverR, 0, Math.PI * 2);
          ctx.fill();

          // 上眼睑柔和哑光粘土压痕微影 + 闭睑柔润受光脊线（令眨眼/月牙笑眼拥有 3D 定格粘土肉感！）
          ctx.save();
          if (isHappyArc) {
            // 开心月牙笑眼（^_^ 雕塑粘土弧）：先铺一层温暖卧蚕微亮托起，再描底缘柔影、主可可粘土弯弧与顶缘高光
            const moundGrad = ctx.createRadialGradient(ex, ey + er * 0.52, er * 0.1, ex, ey + er * 0.52, er * 1.12);
            moundGrad.addColorStop(0, `rgba(255, 240, 222, ${(0.28 * lidAmount).toFixed(3)})`);
            moundGrad.addColorStop(1, 'rgba(255, 240, 222, 0)');
            ctx.fillStyle = moundGrad;
            ctx.beginPath();
            ctx.ellipse(ex, ey + er * 0.46, er * 1.05, er * 0.48, 0, 0, Math.PI * 2);
            ctx.fill();

            // 弯弧正下方柔和粘土凹槽投影
            ctx.strokeStyle = `rgba(160, 94, 70, ${(0.28 * lidAmount).toFixed(3)})`;
            ctx.lineWidth = Math.max(1.8, er * 0.30);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(ex, ey + er * 0.38, er * 0.94, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();

            // 主雕塑粘土月牙睫毛弧（微带俏皮外扬小尾钩）
            ctx.strokeStyle = `rgba(74, 42, 26, ${(Math.min(1, lidAmount * 1.15)).toFixed(3)})`;
            ctx.lineWidth = Math.max(2.4, er * 0.36);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(ex, ey + er * 0.28, er * 0.92, Math.PI * 1.13, Math.PI * 1.87);
            ctx.stroke();

            // 俏皮外眼角微翘小粘土尾梢
            const outDir = eye.isLeft ? -1 : 1;
            const tipX = ex + outDir * er * 0.85;
            const tipY = ey + er * 0.28 - er * 0.36;
            ctx.lineWidth = Math.max(1.6, er * 0.24);
            ctx.beginPath();
            ctx.moveTo(tipX, tipY);
            ctx.quadraticCurveTo(tipX + outDir * er * 0.18, tipY - er * 0.04, tipX + outDir * er * 0.24, tipY - er * 0.18);
            ctx.stroke();

            // 弯弧顶脊极细哑光粘土高光
            ctx.strokeStyle = `rgba(255, 246, 232, ${(0.34 * lidAmount).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.95, er * 0.13);
            ctx.beginPath();
            ctx.arc(ex, ey + er * 0.20, er * 0.92, Math.PI * 1.24, Math.PI * 1.76);
            ctx.stroke();
          } else {
            // 自然眨眼：柔和软眼睑上下投影 + 上睑粘土柔光棱 + 柔和落睑睫毛弯线
            const curveY = ey + er * (0.18 - lidAmount * 0.08);
            const dropSpan = er * (0.38 * lidAmount);

            // 上眼睑盖下时投在眼窝下缘的柔暖阴影（Soft Lid Shadow）
            ctx.strokeStyle = `rgba(148, 86, 66, ${(0.28 * lidAmount).toFixed(3)})`;
            ctx.lineWidth = Math.max(1.9, er * 0.34);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ex - er * 0.86, curveY + er * 0.26);
            ctx.quadraticCurveTo(ex, curveY - dropSpan + er * 0.24, ex + er * 0.86, curveY + er * 0.26);
            ctx.stroke();

            // 上眼皮穹顶暖光柔和受光弧
            ctx.strokeStyle = `rgba(255, 244, 226, ${(0.32 * lidAmount).toFixed(3)})`;
            ctx.lineWidth = Math.max(1.1, er * 0.18);
            ctx.beginPath();
            ctx.arc(ex, ey - er * 0.04, er * 0.92, Math.PI * 1.20, Math.PI * 1.80);
            ctx.stroke();

            // 闭眼哑光粘土睫毛弯线
            ctx.strokeStyle = `rgba(74, 42, 26, ${(Math.min(1, lidAmount * 1.15)).toFixed(3)})`;
            ctx.lineWidth = Math.max(2.2, er * 0.34);
            ctx.beginPath();
            ctx.moveTo(ex - er * 0.88, curveY + er * 0.14);
            ctx.quadraticCurveTo(ex, curveY - er * (0.42 * lidAmount), ex + er * 0.88, curveY + er * 0.14);
            ctx.stroke();
          }
          ctx.restore();
        }

        // 睁眼状态下的活体粘土珠子眼双高光跟随视线（含自然微扫视 + 惊喜闪光）
        const gazeMag = Math.abs(gazeX) + Math.abs(gazeY);
        if (eyeOpenVis > 0.05 && (gazeMag > 0.04 || Math.abs(browLift) > 0.10 || eyePop > 0.05 || warmGlow > 0.12)) {
          ctx.save();
          const gx = ex - er * 0.18 + gazeX * er * 0.36;
          const gy = ey - er * 0.22 + gazeY * er * 0.28;
          const mainR = Math.max(1.3, er * (0.20 + eyePop * 0.09 + warmGlow * 0.04));
          ctx.fillStyle = `rgba(255, 253, 246, ${(eyeOpenVis * clamp(0.68 + eyePop * 0.26 + warmGlow * 0.12, 0, 0.96)).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(gx, gy, mainR, 0, Math.PI * 2);
          ctx.fill();

          // 极细微次高光点缀（珠子眼立体透亮感）
          ctx.fillStyle = `rgba(255, 248, 232, ${(eyeOpenVis * clamp(0.40 + eyePop * 0.28, 0, 0.72)).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(
            ex + er * 0.18 + gazeX * er * 0.18,
            ey + er * 0.18 + gazeY * er * 0.14,
            Math.max(0.85, er * (0.11 + eyePop * 0.05)),
            0, Math.PI * 2
          );
          ctx.fill();

          // 戳碰惊喜 blink-pop 时在瞳孔上缘轻点极细亮环高光
          if (eyePop > 0.12) {
            ctx.strokeStyle = `rgba(255, 250, 236, ${(eyeOpenVis * eyePop * 0.42).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.9, er * 0.11);
            ctx.beginPath();
            ctx.arc(ex, ey, er * 0.82, Math.PI * 1.15, Math.PI * 1.68);
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    } else if (p.glasses) {
      // 3b) 布朗爷爷（npc_03, squintBase: true）专属：100% 保留弯弯笑眼与金框眼镜，
      //     在开心/欣赏/问候时为双圆镜片叠一层温柔暖灯玻璃柔光与极细金色星点反光！
      const glintIntensity = clamp(happyEyes * 0.85 + warmGlow * 0.45 + eyePop * 0.55 + Math.abs(gazeX) * 0.14, 0, 1);
      if (glintIntensity > 0.08) {
        ctx.save();
        const sweep = Math.sin(glintPhase * 1.45) * 0.18 + gazeX * 0.28 + headTurn * 0.22;
        for (let g = 0; g < p.glasses.length; g++) {
          const gl = p.glasses[g];
          const df = deformAt(gl[1]);
          const lx = ox + gl[0] * w + df.dx;
          const ly = oy + gl[1] * h + df.dy;
          const lr = gl[2] * w;

          ctx.save();
          ctx.beginPath();
          ctx.arc(lx, ly, lr, 0, Math.PI * 2);
          ctx.clip();

          // 柔和斜向暖灯镜片玻璃反光条（极淡暖奶油光泽，绝不遮挡弯弯笑眼）
          const bandX = lx + sweep * lr * 0.72;
          const bandGrad = ctx.createLinearGradient(
            bandX - lr * 0.85, ly - lr * 0.85,
            bandX + lr * 0.85, ly + lr * 0.85
          );
          const aMid = 0.24 * glintIntensity;
          bandGrad.addColorStop(0, 'rgba(255, 248, 224, 0)');
          bandGrad.addColorStop(0.32, `rgba(255, 248, 224, ${(aMid * 0.45).toFixed(3)})`);
          bandGrad.addColorStop(0.46, `rgba(255, 252, 236, ${aMid.toFixed(3)})`);
          bandGrad.addColorStop(0.60, `rgba(255, 244, 208, ${(aMid * 0.32).toFixed(3)})`);
          bandGrad.addColorStop(1, 'rgba(255, 244, 208, 0)');
          ctx.fillStyle = bandGrad;
          ctx.fillRect(lx - lr * 1.2, ly - lr * 1.2, lr * 2.4, lr * 2.4);

          // 镜片左上弧极细暖白弧形高光
          ctx.strokeStyle = `rgba(255, 252, 238, ${(0.42 * glintIntensity).toFixed(3)})`;
          ctx.lineWidth = Math.max(1.2, lr * 0.085);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(lx, ly, lr * 0.78, Math.PI * 1.08 + sweep * 0.25, Math.PI * 1.46 + sweep * 0.25);
          ctx.stroke();

          // 非常开心或欣赏花束时，在右镜片上角绽放一颗小巧暖金微光点
          if (happyEyes > 0.42 && g === 1) {
            const spAlpha = smoothstep(0.42, 0.88, happyEyes) * (0.65 + 0.35 * Math.sin(glintPhase * 3.4));
            const spX = lx + lr * 0.44;
            const spY = ly - lr * 0.42;
            const spR = lr * 0.22;
            ctx.fillStyle = `rgba(255, 248, 212, ${(0.82 * spAlpha).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(spX, spY - spR);
            ctx.quadraticCurveTo(spX, spY, spX + spR, spY);
            ctx.quadraticCurveTo(spX, spY, spX, spY + spR);
            ctx.quadraticCurveTo(spX, spY, spX - spR, spY);
            ctx.quadraticCurveTo(spX, spY, spX, spY - spR);
            ctx.fill();
          }
          ctx.restore();
        }
        ctx.restore();
      }
    }

    // 3.5) 立体软粘土眉弧微表演层（好奇微抬 / 开心舒展 / 害羞倾诉温柔微拢，零双眉毛穿帮！）
    const browActivity = Math.max(
      Math.abs(browLift),
      browSympathy * 0.95,
      browJoy * 0.95,
      Math.abs(browAsym) * 0.75,
      eyePop * 0.95
    );
    if (browActivity > 0.045 && p.brows && p.brows.length === 2) {
      const patchAlpha = clamp(browActivity * 2.15, 0, 0.99);
      const browSkins = [rec.skinBrowL, rec.skinBrowR];
      const erAvg = ((p.le[2] + p.re[2]) * 0.5) * w;
      const bc = p.browColor || [118, 68, 44];
      const isLightBrow = !!p.browLight;
      const thickMult = p.browThick || 1.0;

      ctx.save();
      for (let b = 0; b < 2; b++) {
        const bp = p.brows[b];
        const isLeft = b === 0;
        const df = deformAt(bp[1]);
        const bx0 = ox + bp[0] * w + df.dx;
        const by0 = oy + bp[1] * h + df.dy;
        const bw = bp[2] * w;
        const baseTilt = bp[3] || 0;
        const sk = browSkins[b];

        // 先用本地采样的纯净额头粘土肤色真椭圆羽化覆底，完整隐去静态原眉，彻底杜绝双眉毛露边！
        const coverRx = bw * (isLightBrow ? 1.18 : 1.08);
        const coverRy = isLightBrow
          ? Math.max(6.2, erAvg * 1.10)
          : Math.max(4.6, erAvg * 0.62);
        const coverCy = by0 + (isLightBrow ? 0.3 : 0.85);
        ctx.save();
        ctx.translate(bx0, coverCy);
        ctx.rotate(baseTilt * 0.65);
        ctx.scale(coverRx, coverRy);
        const bg = ctx.createRadialGradient(0, 0, 0.48, 0, 0, 1.0);
        bg.addColorStop(0, rgbStr(sk[0], sk[1], sk[2], patchAlpha));
        bg.addColorStop(0.68, rgbStr(sk[0], sk[1], sk[2], patchAlpha * 0.96));
        bg.addColorStop(1, rgbStr(sk[0], sk[1], sk[2], 0));
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 计算动画后的眉弧位置与情绪形态：
        // - 好奇/问候/戳碰：轻柔上抬；ask 时带一点灵动不对称挑眉（温和限幅防撞刘海）
        // - 开心/赞赏：柔和弯弓微扬
        // - 害羞/倾诉：内眉梢轻柔微抬、外眉梢温柔放松（温柔怜惜/害羞神态）
        const liftScale = isLightBrow ? 0.72 : 0.62;
        const asymDelta = (isLeft ? -browAsym : browAsym) * erAvg * 0.16;
        const rawLiftPx = -(browLift * erAvg * 0.36 + browJoy * erAvg * 0.22 + eyePop * erAvg * 0.28) * liftScale + asymDelta;
        const liftPx = clamp(rawLiftPx, -erAvg * (isLightBrow ? 0.46 : 0.34), erAvg * 0.22);
        const symInLift = browSympathy * erAvg * 0.24;
        const symOutDrop = browSympathy * erAvg * 0.15;

        const halfW = bw * 0.52;
        const cxB = bx0 + (isLeft ? 1 : -1) * browSympathy * erAvg * 0.11;
        const cyB = by0 + liftPx;

        // 眉尾（外侧）与眉头（内侧）端点
        const outerX = cxB + (isLeft ? -halfW : halfW);
        const innerX = cxB + (isLeft ? halfW : -halfW);
        const tiltDy = Math.sin(baseTilt) * halfW;
        const outerY = cyB + (isLeft ? -tiltDy : tiltDy) + symOutDrop - browJoy * erAvg * 0.05;
        const innerY = cyB + (isLeft ? tiltDy : -tiltDy) - symInLift;

        // 弯弧控制点（开心/好奇时弧度饱满且克制，贴合定格粘土眉骨）
        const archLift = erAvg * (0.20 + browJoy * 0.20 + Math.max(0, browLift) * 0.12 + eyePop * 0.12 - browSympathy * 0.10);
        const ctrlX = (outerX + innerX) * 0.5;
        const ctrlY = (outerY + innerY) * 0.5 - archLift;
        const strokeW = Math.max(2.3, erAvg * 0.34 * thickMult);

        // 1) 柔和粘土底缘投影（贴合定格粘土贴片立体感）
        ctx.strokeStyle = `rgba(92, 50, 32, ${(0.22 * patchAlpha).toFixed(3)})`;
        ctx.lineWidth = strokeW * 1.04;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(outerX, outerY + 1.15);
        ctx.quadraticCurveTo(ctrlX, ctrlY + 1.15, innerX, innerY + 1.15);
        ctx.stroke();

        // 2) 主体哑光粘土眉条
        ctx.strokeStyle = rgbStr(bc[0], bc[1], bc[2], Math.min(0.98, 0.18 + patchAlpha * 0.82));
        ctx.lineWidth = strokeW;
        ctx.beginPath();
        ctx.moveTo(outerX, outerY);
        ctx.quadraticCurveTo(ctrlX, ctrlY, innerX, innerY);
        ctx.stroke();

        // 3) 眉脊顶部柔和哑光受光高光（与原图 3D 粘土质感融为一体）
        ctx.strokeStyle = isLightBrow
          ? `rgba(255, 255, 252, ${(0.52 * patchAlpha).toFixed(3)})`
          : `rgba(232, 184, 152, ${(0.24 * patchAlpha).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.95, strokeW * 0.34);
        ctx.beginPath();
        ctx.moveTo(outerX + (innerX - outerX) * 0.14, outerY - strokeW * 0.20);
        ctx.quadraticCurveTo(ctrlX, ctrlY - strokeW * 0.22, innerX - (innerX - outerX) * 0.14, innerY - strokeW * 0.20);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4) 保留原版 3D 粘土人偶精致微笑嘴型（不叠画程序张嘴贴片，说话表现由点头、眨眼、视线与身体轻律动自然传达）

    // 5) AAA 3D 手捏粘土情绪微粒层（漂浮小暖星 / 柔红粘土心 / 蜂蜜粘土音符，零系统 Emoji！）
    if (sparkles && sparkles.length > 0) {
      drawClaySparkles(ctx, ox, oy, w, h, sparkles);
    }

    return true;
  }

  // 在角色头肩周围绘制手捏 3D 哑光粘土情绪微粒（带轻柔底影、径向粘土明暗与顶左点状釉面高光）
  function drawClaySparkles(ctx, ox, oy, w, h, list) {
    ctx.save();
    for (let i = 0; i < list.length; i++) {
      const sp = list[i];
      if (!sp || sp.alpha <= 0.02 || sp.scale <= 0.05) continue;
      const px = ox + sp.x * w;
      const py = oy + sp.y * h;
      const r = (sp.size || 8.5) * sp.scale;
      const alpha = clamp(sp.alpha, 0, 1);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(px, py);
      if (sp.rot) ctx.rotate(sp.rot);

      if (sp.kind === 'heart') {
        // 立体柔红小粘土心
        const drawHeartPath = (dx, dy, s) => {
          ctx.beginPath();
          ctx.moveTo(dx, dy + s * 0.78);
          ctx.bezierCurveTo(dx - s * 1.15, dy + s * 0.12, dx - s * 1.12, dy - s * 0.88, dx, dy - s * 0.24);
          ctx.bezierCurveTo(dx + s * 1.12, dy - s * 0.88, dx + s * 1.15, dy + s * 0.12, dx, dy + s * 0.78);
          ctx.closePath();
        };
        ctx.fillStyle = 'rgba(74, 34, 24, 0.24)';
        drawHeartPath(0.9, 2.0, r);
        ctx.fill();

        const hg = ctx.createRadialGradient(-r * 0.28, -r * 0.34, r * 0.1, 0, 0, r * 1.2);
        hg.addColorStop(0, sp.hiColor || '#ffd0cc');
        hg.addColorStop(0.5, sp.color || '#eb8682');
        hg.addColorStop(1, sp.deepColor || '#bd5353');
        ctx.fillStyle = hg;
        drawHeartPath(0, 0, r);
        ctx.fill();
        ctx.strokeStyle = 'rgba(96, 46, 36, 0.46)';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 250, 244, 0.72)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.36, -r * 0.26, r * 0.22, r * 0.14, -0.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (sp.kind === 'note') {
        // 手捏奶油蜂蜜粘土八分音符
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        // 投影
        ctx.fillStyle = 'rgba(66, 38, 16, 0.22)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.14 + 0.8, r * 0.48 + 1.8, r * 0.46, r * 0.34, -0.35, 0, Math.PI * 2);
        ctx.fill();
        // 符干与小弧旗
        ctx.strokeStyle = sp.deepColor || '#8d5622';
        ctx.lineWidth = Math.max(2.1, r * 0.28);
        ctx.beginPath();
        ctx.moveTo(r * 0.22, r * 0.38);
        ctx.lineTo(r * 0.22, -r * 0.72);
        ctx.quadraticCurveTo(r * 0.88, -r * 0.60, r * 0.84, -r * 0.08);
        ctx.stroke();

        ctx.strokeStyle = sp.color || '#f4c668';
        ctx.lineWidth = Math.max(1.4, r * 0.17);
        ctx.beginPath();
        ctx.moveTo(r * 0.22, r * 0.34);
        ctx.lineTo(r * 0.22, -r * 0.70);
        ctx.quadraticCurveTo(r * 0.84, -r * 0.58, r * 0.80, -r * 0.12);
        ctx.stroke();

        // 符头粘土豆
        const ng = ctx.createRadialGradient(-r * 0.28, r * 0.34, r * 0.06, -r * 0.12, r * 0.46, r * 0.52);
        ng.addColorStop(0, sp.hiColor || '#fff5cf');
        ng.addColorStop(0.55, sp.color || '#f2bd58');
        ng.addColorStop(1, sp.deepColor || '#ba7c24');
        ctx.fillStyle = ng;
        ctx.beginPath();
        ctx.ellipse(-r * 0.14, r * 0.46, r * 0.46, r * 0.34, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(92, 54, 24, 0.48)';
        ctx.lineWidth = 1.0;
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 252, 238, 0.78)';
        ctx.beginPath();
        ctx.arc(-r * 0.28, r * 0.36, r * 0.12, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 默认：丰盈圆角 4 角手捏暖金粘土星
        const drawStarPath = (dx, dy, s) => {
          ctx.beginPath();
          ctx.moveTo(dx, dy - s);
          ctx.quadraticCurveTo(dx + s * 0.18, dy - s * 0.18, dx + s, dy);
          ctx.quadraticCurveTo(dx + s * 0.18, dy + s * 0.18, dx, dy + s);
          ctx.quadraticCurveTo(dx - s * 0.18, dy + s * 0.18, dx - s, dy);
          ctx.quadraticCurveTo(dx - s * 0.18, dy - s * 0.18, dx, dy - s);
          ctx.closePath();
        };
        ctx.fillStyle = 'rgba(72, 42, 16, 0.22)';
        drawStarPath(0.8, 1.9, r);
        ctx.fill();

        const sg = ctx.createRadialGradient(-r * 0.24, -r * 0.28, r * 0.08, 0, 0, r * 1.05);
        sg.addColorStop(0, sp.hiColor || '#fffbe4');
        sg.addColorStop(0.52, sp.color || '#f7ca62');
        sg.addColorStop(1, sp.deepColor || '#c8872a');
        ctx.fillStyle = sg;
        drawStarPath(0, 0, r);
        ctx.fill();
        ctx.strokeStyle = 'rgba(98, 58, 22, 0.44)';
        ctx.lineWidth = 1.05;
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 248, 0.84)';
        ctx.beginPath();
        ctx.arc(-r * 0.16, -r * 0.22, r * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // 预热全部 6 位居民立绘的肤色与额头采样，切换角色 0 闪烁
  function preloadAll() {
    for (let i = 1; i <= 6; i++) {
      loadAsset(`assets/npc_0${i}.webp`);
    }
  }

  const rigApi = {
    renderRig,
    loadAsset,
    preload: preloadAll,
    preloadAll,
    setEnvironmentMood,
    getEnvironmentMood,
    ENV_MOODS: Object.keys(ENV_PRESETS),
    RIG_PROFILES
  };

  global.NpcRig = rigApi;
  global.ClayNpcRig = rigApi;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', preloadAll, { once: true });
    } else {
      preloadAll();
    }
  }
})(window);
