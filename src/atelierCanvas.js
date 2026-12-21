// src/atelierCanvas.js — 《多灵球的花店》HiDPI 超清 2.5D 粘土微缩插花台引擎
// 核心特性：2.5× 超清渲染 + 前后双层花瓶真入瓶遮罩 + 磨砂玻璃透茎效果 + 鼠标/触控直接拖拽修剪 + 童话明信片导出

(function (global) {
  'use strict';

  class ClayFloralWorkbench {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cb = callbacks || {};

      this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      this.w = 1280;
      this.h = 800;

      this.images = {};
      this.alphaMaps = {}; // 像素级透明命中缓存，彻底杜绝前层花材透明空白区抢走点击！
      this.dewAnchors = {}; // 基于花材透明通道预计算的花瓣边缘露珠锚点，确保露珠严丝合缝落在花瓣上
      this.ready = false;

      this.vesselId = 'celadon';
      this.stems = []; // { uid, flowerId, xOffset (-1..1), yLift, angle, heightScale, flipX, zLayer, pop, phase }
      this.selectedUid = null;
      this.uidSeq = 1;

      this.draggingStem = null;
      this.dragMoved = false;
      this.dragStart = { x: 0, y: 0, origX: 0, origLift: 0, origAngle: 0 };
      this._dragPrevWorld = null;
      this.hoveredUid = null;
      this.hoverBlend = {}; // 每枝花平滑悬停渐显权重 (0..1)
      this.dragGuideAlpha = 0; // 拖拽精准角度弧平滑显隐权重 (0..1)
      this._lastDragStem = null;

      // 容器粘土微物理阻尼弹簧（落枝、修剪、换瓶、系丝带时产生轻盈沉稳的弹性微晃）
      this.vesselBounce = { squash: 0, squashVel: 0, tilt: 0, tiltVel: 0 };

      // 复用 256×256 轻量离屏画布，用于像素级贴合容器轮廓的釉面高光遮罩
      this._fxCanvas = null;
      this._fxCtx = null;

      this.particles = []; // 剪枝飘落花瓣、嫩茎碎屑与微光星点
      this.motes = [];
      this.stars = [];
      this._harmonyMotes = [];
      this.scissorsAnim = null; // { x, y, life, maxLife }
      this.activeMist = null; // 'dew' | 'honey' | 'star'（花香魔法喷雾附魔效果）
      this.ribbonColor = null; // null | 12 色高定丝带键（保留 'gold' | 'berry' | 'sage' | 'sakura' | 'star' 历史兼容）
      this._lastWrapVesselId = 'cream_silk';
      const craftApi = global.ClayFloristCraft;
      this.wrapConfig = (craftApi && craftApi.DEFAULT_WRAP_CONFIG)
        ? { ...craftApi.DEFAULT_WRAP_CONFIG, enabled: false }
        : { material: 'ouya', color: 'cream', pattern: 'solid', liner: 'ivory', edge: 'classic', enabled: false };
      this.ribbonConfig = (craftApi && craftApi.DEFAULT_RIBBON_CONFIG)
        ? { ...craftApi.DEFAULT_RIBBON_CONFIG, color: null }
        : { color: null, material: 'silk', bow: 'classic', tail: 'swallowtail' };
      this.lightingMode = 'morning'; // 'morning' | 'lantern' | 'starlight'（插花台时光光影氛围，同步烘焙进明信片！）
      this.showCompGuide = false; // 「天·人·地」黄金三角插花构图参考线开关（仅实时辅助，不录入明信片）
      this.liveAnimation = true; // 轻盈微风摇曳与水光动画开关（拖拽花枝或导出明信片时自动暂停）

      // v8 AAA 渲染与交互状态（画质档位、黄金和声光环、微距赏花镜、悬停光影视差）
      this.quality = 'ultra'; // 'ultra' | 'high' | 'perf'
      this.harmonyScore = 0;
      this.harmonyComboName = '';
      this.harmonyDisplay = 0;
      this.loupeEnabled = false;
      this.loupeZoom = 1;
      this.loupeFocusX = null;
      this.loupeFocusY = null;
      this.loupeCamX = null;
      this.loupeCamY = null;
      this._pointerScreen = { x: 0, y: 0, inside: false, isTouch: false };
      this._hoverLightTarget = { x: 0, y: 0 };
      this._hoverLightBias = { x: 0, y: 0 };
      this._lastElapsed = 0;

      this._initMotes();
      this._initHarmonyMotes();
      this._preloadAll();
      this._bindPointer();
      this.resize();
    }

    _getPhysics() {
      const p = global.ClayStudioPhysics;
      return (p && typeof p.step === 'function' && typeof p.getStemTransform === 'function') ? p : null;
    }

    _getQualitySpec() {
      if (this.quality === 'perf') {
        return {
          moteCap: 16,
          dewCount: 2,
          harmonyFilaments: 2,
          harmonyMotes: 8,
          mistSparkles: 8,
          particleMult: 0.55,
          rimPass: false,
          subsurfacePass: false
        };
      }
      if (this.quality === 'high') {
        return {
          moteCap: 26,
          dewCount: 4,
          harmonyFilaments: 3,
          harmonyMotes: 14,
          mistSparkles: 13,
          particleMult: 0.78,
          rimPass: true,
          subsurfacePass: true
        };
      }
      return {
        moteCap: 38,
        dewCount: 6,
        harmonyFilaments: 4,
        harmonyMotes: 22,
        mistSparkles: 18,
        particleMult: 1.0,
        rimPass: true,
        subsurfacePass: true
      };
    }

    setQuality(level) {
      const norm = String(level || '').toLowerCase();
      if (norm === 'perf' || norm === 'high' || norm === 'ultra') {
        this.quality = norm;
      } else {
        this.quality = 'ultra';
      }
      return this.quality;
    }

    getQuality() {
      return this.quality;
    }

    _isHarmonyActive() {
      return this.stems.length > 0 && (this.harmonyScore >= 0.72 || Boolean(this.harmonyComboName));
    }

    setHarmonyLevel(score01, comboName = '') {
      const s = Number(score01);
      this.harmonyScore = isFinite(s) ? Math.max(0, Math.min(1, s)) : 0;
      this.harmonyComboName = comboName ? String(comboName).trim() : '';
      return {
        score01: this.harmonyScore,
        comboName: this.harmonyComboName,
        active: this._isHarmonyActive()
      };
    }

    setLoupeMode(enabled) {
      const next = Boolean(enabled);
      if (this.loupeEnabled !== next) {
        this.loupeEnabled = next;
        const def = this._getBouquetFocalPoint(this.w, this.h);
        if (next) {
          if (this._pointerScreen.inside && !this._pointerScreen.isTouch) {
            const wp = this.screenToWorld(this._pointerScreen.x, this._pointerScreen.y);
            this._updateLoupeFocusFromPoint(wp.x, wp.y);
          } else {
            this.loupeFocusX = def.x;
            this.loupeFocusY = def.y;
          }
          if (this.loupeCamX === null || this.loupeCamY === null) {
            this.loupeCamX = def.x;
            this.loupeCamY = def.y;
          }
        } else {
          this.loupeFocusX = def.x;
          this.loupeFocusY = def.y;
        }
        if (this.cb.onLoupeChange) this.cb.onLoupeChange(this.loupeEnabled);
      }
      return this.loupeEnabled;
    }

    toggleLoupeMode() {
      return this.setLoupeMode(!this.loupeEnabled);
    }

    isLoupeMode() {
      return this.loupeEnabled;
    }

    _getBouquetFocalPoint(w = this.w, h = this.h) {
      const vr = this._getVaseRect(w, h);
      return {
        x: vr.vx + vr.vw * 0.5,
        y: Math.max(h * 0.22, vr.mouthY - vr.vh * 0.20)
      };
    }

    _updateLoupeFocusFromPoint(wx, wy) {
      const def = this._getBouquetFocalPoint(this.w, this.h);
      const minX = this.w * 0.26;
      const maxX = this.w * 0.74;
      const minY = this.h * 0.20;
      const maxY = this.h * 0.76;
      // 柔和偏向指针落点同时以花束重心为锚，观赏花瓣露珠与丝带时流畅不飘出桌面
      const tx = def.x * 0.42 + wx * 0.58;
      const ty = def.y * 0.42 + wy * 0.58;
      this.loupeFocusX = Math.max(minX, Math.min(maxX, tx));
      this.loupeFocusY = Math.max(minY, Math.min(maxY, ty));
    }

    _getCameraTransform(w = this.w, h = this.h) {
      const z = this.loupeZoom || 1;
      if (z <= 1.0005) {
        return { zoom: 1, tx: 0, ty: 0, active: false, blend: 0 };
      }
      const blend = Math.max(0, Math.min(1, (z - 1) / 0.38));
      const def = this._getBouquetFocalPoint(w, h);
      const fx = this.loupeCamX === null ? def.x : this.loupeCamX;
      const fy = this.loupeCamY === null ? def.y : this.loupeCamY;
      const rawTx = w * 0.5 - fx * z;
      const rawTy = h * 0.48 - fy * z;
      const minTx = w * (1 - z);
      const minTy = h * (1 - z);
      const tx = Math.max(minTx, Math.min(0, rawTx));
      const ty = Math.max(minTy, Math.min(0, rawTy));
      return { zoom: z, tx, ty, active: true, blend };
    }

    screenToWorld(sx, sy) {
      const cam = this._getCameraTransform(this.w, this.h);
      if (!cam.active) return { x: sx, y: sy };
      return {
        x: (sx - cam.tx) / cam.zoom,
        y: (sy - cam.ty) / cam.zoom
      };
    }

    worldToScreen(wx, wy) {
      const cam = this._getCameraTransform(this.w, this.h);
      if (!cam.active) return { x: wx, y: wy };
      return {
        x: wx * cam.zoom + cam.tx,
        y: wy * cam.zoom + cam.ty
      };
    }

    _initHarmonyMotes() {
      this._harmonyMotes = [];
      for (let i = 0; i < 22; i++) {
        this._harmonyMotes.push({
          angle: (i / 22) * Math.PI * 2 + (i % 3) * 0.24,
          radFrac: 0.34 + ((i * 0.173) % 0.62),
          speed: 0.22 + (i % 5) * 0.065,
          riseSpeed: 0.14 + (i % 4) * 0.05,
          size: 2.0 + (i % 4) * 1.45,
          phase: i * 1.29,
          isStar: i % 4 === 0,
          isRing: i % 5 === 1
        });
      }
    }

    _initMotes() {
      this.motes = [];
      for (let i = 0; i < 38; i++) {
        const isFront = i >= 32;
        const xBase = isFront
          ? (i % 2 === 0 ? (0.06 + Math.random() * 0.24) : (0.70 + Math.random() * 0.24))
          : Math.random();
        this.motes.push({
          x: xBase,
          y: Math.random() * (isFront ? 0.74 : 0.80),
          r: isFront ? (1.8 + Math.random() * 2.2) : (1.2 + Math.random() * 2.5),
          speed: 0.007 + Math.random() * 0.015,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.26 + Math.random() * 0.56,
          bokehTier: i % 4,
          orbitAmp: 0.014 + Math.random() * 0.022,
          orbitFreq: 0.36 + Math.random() * 0.42,
          layer: isFront ? 'front' : 'back'
        });
      }
      // 星夜模式上空隐约闪烁的微尘星点（避开画面正中花束区，烘托童话夜空窗景）
      this.stars = [];
      for (let i = 0; i < 16; i++) {
        const sx = i % 2 === 0
          ? (0.06 + ((i * 0.137) % 0.32))
          : (0.60 + ((i * 0.173) % 0.35));
        const sy = 0.05 + ((i * 0.097) % 0.36);
        this.stars.push({
          x: sx,
          y: sy,
          r: 1.0 + (i % 3) * 0.65,
          phase: i * 1.17 + Math.random() * 2.0,
          isCross: i % 4 === 0
        });
      }
    }

    _triggerVesselBounce(intensity = 0.6, sideImpulse = 0) {
      const vb = this.vesselBounce;
      vb.squashVel = Math.max(-5.5, Math.min(5.5, vb.squashVel + intensity * 3.8));
      vb.tiltVel = Math.max(-4.5, Math.min(4.5, vb.tiltVel + sideImpulse * 2.8));
    }

    _ensureFxCanvas() {
      if (!this._fxCanvas) {
        this._fxCanvas = document.createElement('canvas');
        this._fxCanvas.width = 256;
        this._fxCanvas.height = 256;
        this._fxCtx = this._fxCanvas.getContext('2d');
      }
      return this._fxCtx;
    }

    _preloadAll() {
      const list = [
        ['wb', 'assets/studio.webp']
      ];
      ClayShopData.FLOWERS.forEach((f) => {
        list.push(['fl_' + f.id, f.img]);
        if (f.noLeafImg) list.push(['fl_' + f.id + '_noleaf', f.noLeafImg]);
      });
      ClayShopData.VESSELS.forEach((v) => {
        list.push(['v_' + v.id, v.img]);
        list.push(['vf_' + v.id, v.frontImg]);
      });
      ClayShopData.WRAPS.forEach((wr) => {
        list.push(['v_' + wr.id, wr.img]);
        list.push(['vf_' + wr.id, wr.frontImg]);
      });

      let loaded = 0;
      list.forEach(([key, src]) => {
        const im = new Image();
        im.onload = im.onerror = () => {
          this.images[key] = im;
          if (key.startsWith('fl_') && im.complete && im.naturalWidth > 0) {
            this._buildAlphaMap(key, im);
          }
          loaded++;
          if (loaded >= list.length) {
            this.ready = true;
            if (this.cb.onAssetsReady) this.cb.onAssetsReady();
          }
        };
        im.src = window.bayImages?.[src] || src;
      });
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.w = Math.max(320, rect.width || window.innerWidth);
      this.h = Math.max(320, rect.height || window.innerHeight);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.ctx.imageSmoothingEnabled = true;
      this.ctx.imageSmoothingQuality = 'high';
      this.loupeFocusX = null;
      this.loupeFocusY = null;
      this.loupeCamX = null;
      this.loupeCamY = null;
    }

    // 计算当前容器（花瓶 OR 花壳包装纸）在画面中的精准几何位置
    _getVaseRect(w = this.w, h = this.h) {
      const vMeta = ClayShopData.getContainerById(this.vesselId);
      const im = this.images['v_' + vMeta.id];
      const aspect = im && im.naturalHeight > 0 ? im.naturalWidth / im.naturalHeight : 0.78;
      const isPortrait = w < h;
      const isWrap = vMeta.kind === 'wrap';
      const baseScale = isPortrait ? (isWrap ? 0.36 : 0.285) : (vMeta.scaleH * 0.83);
      const vh = Math.min(h * baseScale, w * (isWrap ? 0.50 : 0.42));
      const vw = vh * aspect;

      // 让花瓶/花束底部稳稳落在原木桌面中央，既不被底部花材栏遮挡，又给顶栏下方留出充裕空气感！
      const bottomY = isPortrait ? h * 0.715 : h * 0.696;
      const focus = w>h && document.documentElement.dataset.view==='guest' ? .59 : .5;
      const vx = w * focus - vw * .5;
      const vy = bottomY - vh;

      const mouthY = vy + vh * vMeta.mouthYRatio;
      const mouthHalfW = vw * vMeta.mouthHalfW;

      return { vx, vy, vw, vh, bottomY, mouthY, mouthHalfW, vMeta };
    }

    setLiveAnimation(enabled) {
      this.liveAnimation = Boolean(enabled);
    }

    setVessel(vesselId) {
      this.vesselId = vesselId;
      const vMeta = ClayShopData.getContainerById(vesselId);
      const craftApi = global.ClayFloristCraft;
      if (vMeta && vMeta.kind === 'wrap') {
        this._lastWrapVesselId = vMeta.id;
        const preset = craftApi && typeof craftApi.getWrapPreset === 'function'
          ? craftApi.getWrapPreset(vMeta.id)
          : null;
        if (preset && preset.wrapConfig) {
          this.wrapConfig = craftApi.normalizeWrapConfig({ ...preset.wrapConfig, enabled: true });
        } else {
          this.wrapConfig = craftApi && craftApi.normalizeWrapConfig
            ? craftApi.normalizeWrapConfig({ ...this.wrapConfig, enabled: true })
            : { ...this.wrapConfig, enabled: true };
        }
      } else if (this.wrapConfig) {
        this.wrapConfig.enabled = false;
      }
      // 温润粘土落桌微弹反馈 + 全束弹簧微物理托举回落 + 轻柔星芒
      this._triggerVesselBounce(0.92, 0.14);
      const phys = this._getPhysics();
      if (phys && this.stems.length > 0) {
        phys.impulseVesselSwitch(this.stems);
      }
      this._spawnSparkles(this._getVaseRect().vx+this._getVaseRect().vw/2, this._getVaseRect().mouthY, 10, '#f8e3ab');
    }

    addStem(flowerId) {
      flowerId=ClayShopData.basketId(flowerId);
      if (this.stems.length >= 9) return null;
      const fMeta = ClayShopData.FLOWERS.find((f) => f.id === flowerId);
      if (!fMeta) return null;

      // 预设 9 个天然绝美的童话花艺扇形黄金插位（严格锁定在瓶口安全内径内！）
      const goldenSlots = [
        { xOffset: -0.08, angle: -0.07, heightScale: 1.04, yLift: 0.03, flipX: false, zLayer: 1 },
        { xOffset: 0.36, angle: 0.22, heightScale: 0.94, yLift: -0.01, flipX: false, zLayer: 2 },
        { xOffset: -0.40, angle: -0.24, heightScale: 0.90, yLift: -0.03, flipX: true, zLayer: 2 },
        { xOffset: 0.18, angle: 0.11, heightScale: 0.98, yLift: 0.01, flipX: false, zLayer: 0 },
        { xOffset: -0.24, angle: -0.14, heightScale: 0.92, yLift: 0.0, flipX: true, zLayer: 3 },
        { xOffset: 0.50, angle: 0.30, heightScale: 0.85, yLift: -0.04, flipX: false, zLayer: 3 },
        { xOffset: -0.52, angle: -0.30, heightScale: 0.85, yLift: -0.04, flipX: true, zLayer: 1 },
        { xOffset: 0.04, angle: 0.03, heightScale: 0.82, yLift: -0.06, flipX: false, zLayer: 4 },
        { xOffset: 0.28, angle: 0.17, heightScale: 0.88, yLift: -0.03, flipX: true, zLayer: 0 }
      ];
      const slot = goldenSlots[this.stems.length % goldenSlots.length];
      // 垂柳向右或向左优雅垂展
      const autoFlip = flowerId === 'willow' ? (this.stems.length % 2 === 1) : slot.flipX;

      const rec = {
        uid: 'st_' + this.uidSeq++,
        flowerId,
        xOffset: slot.xOffset,
        yLift: slot.yLift,
        angle: slot.angle,
        heightScale: slot.heightScale,
        flipX: autoFlip,
        noLeaf: false,
        zLayer: slot.zLayer,
        pop: 0.05,
        phase: Math.random() * Math.PI * 2,
        craftMarks: { slantCut: false, crossSplit: false, dethorned: false }
      };
      this.stems.push(rec);
      this.selectStem(rec.uid);

      const vr = this._getVaseRect();
      const px = vr.vx + vr.vw * 0.5 + rec.xOffset * vr.mouthHalfW;
      this._triggerVesselBounce(0.62, rec.xOffset * 0.42);
      const phys = this._getPhysics();
      if (phys) {
        phys.impulsePlace(this.stems, rec);
        if (this.activeMist && typeof phys.getState === 'function') {
          const st = phys.getState(rec);
          if (st) st.dewLevel = Math.max(st.dewLevel, 0.48);
        }
      }
      this._spawnSparkles(px, vr.mouthY - 24, 8, fMeta.colorHex);
      this._spawnPetals(px, vr.mouthY - 36, 3, fMeta.colorHex);
      return rec;
    }

    selectStem(uid) {
      this.selectedUid = uid;
      if (this.cb.onSelectChange) {
        const rec = this.stems.find((s) => s.uid === uid) || null;
        this.cb.onSelectChange(rec);
      }
    }

    // 用花剪真实修剪选中花枝高度（伴随浮动金剪刀特效与花瓣飘落！）
    trimSelectedStem() {
      const rec = this.stems.find((s) => s.uid === this.selectedUid);
      if (!rec) return null;
      if (rec.heightScale <= 0.62) {
        return { trimmed: false, msg: '这枝花已经修剪到最娇俏的短枝高度啦' };
      }
      rec.heightScale = Math.max(0.60, Number((rec.heightScale - 0.11).toFixed(2)));
      rec.yLift = Math.max(-0.14, rec.yLift - 0.025);

      const vr = this._getVaseRect();
      const px = vr.vx + vr.vw * 0.5 + rec.xOffset * vr.mouthHalfW;
      const py = vr.mouthY - vr.vh * 0.12;
      const fMeta = ClayShopData.FLOWERS.find((f) => f.id === rec.flowerId);
      this.scissorsAnim = { x: px, y: py, life: 0.56, maxLife: 0.56 };
      this._triggerVesselBounce(0.46, (rec.xOffset || 0) * 0.34);
      const phys = this._getPhysics();
      if (phys && typeof phys.impulseTrim === 'function') {
        phys.impulseTrim(this.stems, rec);
      }
      this._spawnPetals(px, py - 20, 12, fMeta ? fMeta.colorHex : '#f5d5dc');
      this._spawnStemSnip(px, py - 4, 6);
      this._spawnSparkles(px, py - 8, 6, '#ffe9a8');
      return { trimmed: true, heightScale: rec.heightScale };
    }

    // 旧花急救修剪/唤醒时的清露叶光粒子反馈
    spawnReviveBurst(uid) {
      const rec = this.stems.find((s) => s.uid === uid) || this.stems.find((s) => s.uid === this.selectedUid);
      const vr = this._getVaseRect();
      const px = rec ? (vr.vx + vr.vw * 0.5 + rec.xOffset * vr.mouthHalfW) : (vr.vx + vr.vw * 0.5);
      const py = vr.mouthY - vr.vh * 0.28;
      const phys = this._getPhysics();
      if (phys && rec) {
        if (typeof phys.impulseDeleaf === 'function') phys.impulseDeleaf(this.stems, rec);
        if (typeof phys.getState === 'function') {
          const st = phys.getState(rec);
          if (st) st.dewLevel = Math.max(st.dewLevel, 0.85);
        }
      }
      this._spawnSparkles(px, py, 12, '#a7e8c3');
      const starCnt = Math.max(4, Math.round(8 * this._getQualitySpec().particleMult));
      for (let i = 0; i < starCnt; i++) {
        const ang = (i / starCnt) * Math.PI * 2 + Math.random() * 0.3;
        const sp = 32 + Math.random() * 58;
        this.particles.push({
          type: 'star4',
          x: px + (Math.random() - 0.5) * 26,
          y: py + (Math.random() - 0.5) * 26,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp - 24,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 3.5,
          size: 5 + Math.random() * 4.5,
          color: i % 2 === 0 ? '#e6fff2' : '#9ee5b6',
          life: 0.95,
          maxLife: 0.95
        });
      }
    }

    tiltSelectedStem(delta) {
      const rec = this.stems.find((s) => s.uid === this.selectedUid);
      if (!rec) return;
      rec.angle = Math.max(-0.48, Math.min(0.48, rec.angle + delta));
      const phys = this._getPhysics();
      if (phys && typeof phys.impulseDeleaf === 'function') {
        phys.impulseDeleaf(this.stems, rec, delta >= 0 ? 1 : -1);
      }
    }

    toggleLeafSelectedStem() {
      const rec = this.stems.find((s) => s.uid === this.selectedUid);
      if (!rec) return null;
      const fMeta = ClayShopData.FLOWERS.find((f) => f.id === rec.flowerId);
      if (!fMeta || !fMeta.noLeafImg) {
        return { ok: false, msg: `【${fMeta ? fMeta.name : '此花材'}】本身就是叶材，不能摘叶哦~` };
      }
      rec.noLeaf = !rec.noLeaf;
      const phys = this._getPhysics();
      if (phys && typeof phys.impulseDeleaf === 'function') {
        phys.impulseDeleaf(this.stems, rec);
      }
      if (rec.noLeaf) {
        const vr = this._getVaseRect();
        const px = vr.vx + vr.vw * 0.5 + rec.xOffset * vr.mouthHalfW;
        const py = vr.mouthY - vr.vh * 0.25;
        this._spawnPetals(px, py, 8, '#5c8a56');
      }
      return { ok: true, noLeaf: rec.noLeaf, name: fMeta.name };
    }

    flipSelectedStem() {
      const rec = this.stems.find((s) => s.uid === this.selectedUid);
      if (!rec) return;
      rec.flipX = !rec.flipX;
      rec.angle = -rec.angle;
      const phys = this._getPhysics();
      if (phys && typeof phys.impulseDeleaf === 'function') {
        phys.impulseDeleaf(this.stems, rec, rec.flipX ? -1 : 1);
      }
    }

    toggleLayerSelectedStem() {
      const rec = this.stems.find((s) => s.uid === this.selectedUid);
      if (!rec) return;
      const maxZ = Math.max(...this.stems.map((s) => s.zLayer));
      const minZ = Math.min(...this.stems.map((s) => s.zLayer));
      rec.zLayer = rec.zLayer >= maxZ ? minZ - 1 : maxZ + 1;
    }

    removeSelectedStem() {
      const idx = this.stems.findIndex((s) => s.uid === this.selectedUid);
      if (idx < 0) return null;
      const [removed] = this.stems.splice(idx, 1);
      if (this.hoveredUid === removed.uid) {
        this.hoveredUid = null;
        if (!this.draggingStem) this.canvas.style.cursor = 'default';
      }
      this._triggerVesselBounce(0.32, -(removed.xOffset || 0) * 0.25);
      const phys = this._getPhysics();
      if (phys) {
        if (typeof phys.impulseRemove === 'function') phys.impulseRemove(this.stems, removed);
        if (typeof phys.prune === 'function') phys.prune(this.stems);
      }
      this.selectStem(this.stems.length ? this.stems[this.stems.length - 1].uid : null);
      return removed;
    }

    removeStemByUid(uid) {
      const idx = this.stems.findIndex((s) => s.uid === uid);
      if (idx < 0) return null;
      const [removed] = this.stems.splice(idx, 1);
      if (this.hoveredUid === removed.uid) {
        this.hoveredUid = null;
        if (!this.draggingStem) this.canvas.style.cursor = 'default';
      }
      this._triggerVesselBounce(0.30, -(removed.xOffset || 0) * 0.22);
      const phys = this._getPhysics();
      if (phys) {
        if (typeof phys.impulseRemove === 'function') phys.impulseRemove(this.stems, removed);
        if (typeof phys.prune === 'function') phys.prune(this.stems);
      }
      if (this.selectedUid === uid) {
        this.selectStem(this.stems.length ? this.stems[this.stems.length - 1].uid : null);
      }
      return removed;
    }

    getSnapshot() {
      return {
        vesselId: this.vesselId,
        selectedUid: this.selectedUid,
        ribbonColor: this.ribbonColor,
        wrapConfig: { ...this.wrapConfig },
        ribbonConfig: { ...this.ribbonConfig, color: this.ribbonColor },
        stems: this.stems.map((s) => ({
          ...s,
          craftMarks: s.craftMarks
            ? { ...s.craftMarks }
            : { slantCut: false, crossSplit: false, dethorned: false },
          pop: 1
        }))
      };
    }

    getStateSnapshot() {
      return this.getSnapshot();
    }

    restoreSnapshot(snap) {
      if (!snap) return;
      const craftApi = global.ClayFloristCraft;
      this.vesselId = snap.vesselId || 'celadon';
      const vMeta = ClayShopData.getContainerById(this.vesselId);
      const isWrap = Boolean(vMeta && vMeta.kind === 'wrap');
      if (isWrap) {
        this._lastWrapVesselId = vMeta.id;
      }

      if (snap.wrapConfig && typeof snap.wrapConfig === 'object') {
        const normWrap = craftApi && craftApi.normalizeWrapConfig
          ? craftApi.normalizeWrapConfig(snap.wrapConfig)
          : { ...this.wrapConfig, ...snap.wrapConfig };
        this.wrapConfig = { ...normWrap, enabled: isWrap ? Boolean(normWrap.enabled) : false };
      } else if (isWrap) {
        const preset = craftApi && typeof craftApi.getWrapPreset === 'function'
          ? craftApi.getWrapPreset(vMeta.id)
          : null;
        this.wrapConfig = preset && preset.wrapConfig
          ? craftApi.normalizeWrapConfig({ ...preset.wrapConfig, enabled: true })
          : { ...this.wrapConfig, enabled: true };
      } else {
        this.wrapConfig = { ...this.wrapConfig, enabled: false };
      }

      if (snap.ribbonConfig && typeof snap.ribbonConfig === 'object') {
        const normRib = craftApi && craftApi.normalizeRibbonConfig
          ? craftApi.normalizeRibbonConfig(snap.ribbonConfig)
          : { ...this.ribbonConfig, ...snap.ribbonConfig };
        const effectiveColor = ('color' in snap.ribbonConfig)
          ? normRib.color
          : (snap.ribbonColor || null);
        this.ribbonConfig = { ...normRib, color: effectiveColor };
        this.ribbonColor = effectiveColor;
      } else {
        this.ribbonColor = snap.ribbonColor || null;
        this.ribbonConfig = {
          ...(craftApi && craftApi.DEFAULT_RIBBON_CONFIG
            ? craftApi.DEFAULT_RIBBON_CONFIG
            : { material: 'silk', bow: 'classic', tail: 'swallowtail' }),
          color: this.ribbonColor
        };
      }

      this.stems = Array.isArray(snap.stems)
        ? snap.stems.map((s) => ({
            ...s, flowerId:ClayShopData.basketId(s.flowerId),
            craftMarks: s.craftMarks
              ? {
                  slantCut: Boolean(s.craftMarks.slantCut),
                  crossSplit: Boolean(s.craftMarks.crossSplit),
                  dethorned: Boolean(s.craftMarks.dethorned)
                }
              : { slantCut: false, crossSplit: false, dethorned: false },
            pop: 1
          }))
        : [];
      const phys = this._getPhysics();
      if (phys && typeof phys.prune === 'function') phys.prune(this.stems);
      this.selectStem(snap.selectedUid && this.stems.some((s) => s.uid === snap.selectedUid)
        ? snap.selectedUid
        : (this.stems.length ? this.stems[this.stems.length - 1].uid : null));
    }

    loadStateSnapshot(snap) {
      return this.restoreSnapshot(snap);
    }

    clearBouquet() {
      this.stems = [];
      this.activeMist = null;
      this.ribbonColor = null;
      if (this.ribbonConfig) this.ribbonConfig.color = null;
      this.hoveredUid = null;
      this.hoverBlend = {};
      this.draggingStem = null;
      this._dragPrevWorld = null;
      this._lastDragStem = null;
      this.dragGuideAlpha = 0;
      this.harmonyScore = 0;
      this.harmonyComboName = '';
      this.harmonyDisplay = 0;
      const phys = this._getPhysics();
      if (phys && typeof phys.clear === 'function') phys.clear();
      this.canvas.style.cursor = 'default';
      this.selectStem(null);
    }

    _resolveWrapVesselIdForMaterial(materialId) {
      if (materialId === 'kraft' || materialId === 'newspaper') return 'kraft';
      if (materialId === 'linen') return 'sage_linen';
      if (materialId === 'fishtail') return 'lavender_lace';
      if (this._lastWrapVesselId && ClayShopData.getContainerById(this._lastWrapVesselId).kind === 'wrap') {
        return this._lastWrapVesselId;
      }
      return 'cream_silk';
    }

    setWrapConfig(patch) {
      if (!patch || typeof patch !== 'object') return this.getWrapConfig();
      const craftApi = global.ClayFloristCraft;
      const desiredEnabled = ('enabled' in patch) ? Boolean(patch.enabled) : true;
      const merged = { ...this.wrapConfig, ...patch, enabled: desiredEnabled };
      this.wrapConfig = craftApi && craftApi.normalizeWrapConfig
        ? craftApi.normalizeWrapConfig(merged)
        : merged;

      if (this.wrapConfig.enabled) {
        const curMeta = ClayShopData.getContainerById(this.vesselId);
        if (!curMeta || curMeta.kind !== 'wrap') {
          this.vesselId = this._resolveWrapVesselIdForMaterial(this.wrapConfig.material);
        }
        this._lastWrapVesselId = this.vesselId;
        const vr = this._getVaseRect();
        const swatch = craftApi && craftApi.getWrapColor ? craftApi.getWrapColor(this.wrapConfig.color) : null;
        this._triggerVesselBounce(0.42, 0.08);
        this._spawnSparkles(vr.vx + vr.vw * 0.5, vr.mouthY + vr.vh * 0.08, 8, swatch ? swatch.light : '#f8e3ab');
      }
      return this.getWrapConfig();
    }

    getWrapConfig() {
      return { ...this.wrapConfig };
    }

    applyWrapPreset(presetId, includeRibbon = true) {
      const craftApi = global.ClayFloristCraft;
      const preset = craftApi && typeof craftApi.getWrapPreset === 'function'
        ? craftApi.getWrapPreset(presetId)
        : null;
      if (!preset) return null;
      this.vesselId = preset.vesselId || 'cream_silk';
      this._lastWrapVesselId = this.vesselId;
      this.wrapConfig = craftApi.normalizeWrapConfig({ ...preset.wrapConfig, enabled: true });
      if (includeRibbon && preset.ribbonConfig) {
        this.setRibbonConfig(preset.ribbonConfig);
      }
      const vr = this._getVaseRect();
      const swatch = craftApi.getWrapColor(this.wrapConfig.color);
      this._triggerVesselBounce(0.75, 0.12);
      this._spawnSparkles(vr.vx + vr.vw * 0.5, vr.mouthY, 12, swatch ? swatch.light : '#f8e3ab');
      return {
        id: preset.id,
        name: preset.name,
        vesselId: this.vesselId,
        wrapConfig: this.getWrapConfig(),
        ribbonConfig: this.getRibbonConfig()
      };
    }

    setRibbonConfig(patch) {
      if (!patch || typeof patch !== 'object') return this.getRibbonConfig();
      const craftApi = global.ClayFloristCraft;
      const nextRaw = { ...this.ribbonConfig, ...patch };
      if (!('color' in patch) && !nextRaw.color && (patch.material || patch.bow || patch.tail)) {
        nextRaw.color = 'gold';
      }
      this.ribbonConfig = craftApi && craftApi.normalizeRibbonConfig
        ? craftApi.normalizeRibbonConfig(nextRaw)
        : nextRaw;
      this.ribbonColor = this.ribbonConfig.color;

      if (this.ribbonColor) {
        const vr = this._getVaseRect();
        const isWrap = vr.vMeta.kind === 'wrap';
        const by = vr.mouthY + vr.vh * (isWrap ? 0.255 : 0.145);
        const col = craftApi && craftApi.getRibbonColor ? craftApi.getRibbonColor(this.ribbonColor) : null;
        this._triggerVesselBounce(0.36, 0.07);
        this._spawnSparkles(vr.vx + vr.vw * 0.5, by, 10, col ? col.hi : '#ffe9a8');
      }
      return this.getRibbonConfig();
    }

    getRibbonConfig() {
      return { ...this.ribbonConfig, color: this.ribbonColor };
    }

    setRibbonColor(colorKey) {
      this.ribbonColor = (this.ribbonColor === colorKey) ? null : (colorKey || null);
      this.ribbonConfig.color = this.ribbonColor;
      if (this.ribbonColor) {
        const craftApi = global.ClayFloristCraft;
        const craftCol = craftApi && craftApi.getRibbonColor ? craftApi.getRibbonColor(this.ribbonColor) : null;
        const pal = {
          gold: '#f5d27b',
          berry: '#e07a8a',
          sage: '#9cc4a2',
          sakura: '#f7c1cf',
          star: '#8fb4e8'
        };
        const vr = this._getVaseRect();
        const isWrap = vr.vMeta.kind === 'wrap';
        const by = vr.mouthY + vr.vh * (isWrap ? 0.255 : 0.145);
        this._triggerVesselBounce(0.38, 0.08);
        this._spawnSparkles(
          vr.vx + vr.vw * 0.5,
          by,
          10,
          (craftCol && craftCol.hi) || pal[this.ribbonColor] || '#ffe9a8'
        );
      }
      return this.ribbonColor;
    }

    // 长刃包装纸剪：循环裁剪花壳边口（韩式折边 -> 法式柔波 -> 复古尖角）并触发纸屑星芒
    cycleWrapEdge() {
      const craftApi = global.ClayFloristCraft;
      const edges = (craftApi && craftApi.WRAP_EDGES) || [
        { id: 'classic', name: '经典韩式多瓣折边', short: '韩式折边' },
        { id: 'scallop', name: '法式柔波花瓣边', short: '法式波浪' },
        { id: 'pointed', name: '复古尖角信封边', short: '复古尖角' }
      ];
      const curMeta = ClayShopData.getContainerById(this.vesselId);
      if (!curMeta || curMeta.kind !== 'wrap') {
        this.vesselId = this._resolveWrapVesselIdForMaterial(this.wrapConfig.material);
        this._lastWrapVesselId = this.vesselId;
      }
      this.wrapConfig.enabled = true;
      const curIdx = edges.findIndex((e) => e.id === this.wrapConfig.edge);
      const nextEdge = edges[(curIdx + 1) % edges.length];
      this.wrapConfig.edge = nextEdge.id;

      const vr = this._getVaseRect();
      const cx = vr.vx + vr.vw * 0.5;
      const edgeY = vr.vy + vr.vh * 0.12;
      const swatch = craftApi && craftApi.getWrapColor ? craftApi.getWrapColor(this.wrapConfig.color) : null;
      const paperHex = swatch ? swatch.base : '#f2e4cf';
      this.scissorsAnim = { x: cx, y: edgeY + 12, life: 0.54, maxLife: 0.54, style: 'paper' };
      this._triggerVesselBounce(0.46, 0.14);
      this._spawnPaperSnips(cx, edgeY, 11, paperHex);
      this._spawnSparkles(cx, edgeY, 8, swatch ? swatch.light : '#fff3cc');
      return { ...nextEdge };
    }

    // 鹤形丝带布剪：循环修剪丝带尾端（V 型燕尾 -> 45°斜角 -> 手撕毛边），未系丝带时自动启用香槟金丝带
    cycleRibbonTail() {
      const craftApi = global.ClayFloristCraft;
      const tails = (craftApi && craftApi.RIBBON_TAILS) || [
        { id: 'swallowtail', name: 'V 型燕尾口', short: 'V型燕尾' },
        { id: 'angled', name: '45° 斜角切口', short: '45°斜角' },
        { id: 'frayed', name: '手撕自然毛边', short: '手撕毛边' }
      ];
      if (!this.ribbonColor) {
        this.ribbonColor = 'gold';
        this.ribbonConfig.color = 'gold';
      }
      const curIdx = tails.findIndex((t) => t.id === this.ribbonConfig.tail);
      const nextTail = tails[(curIdx + 1) % tails.length];
      this.ribbonConfig.tail = nextTail.id;

      const vr = this._getVaseRect();
      const isWrap = vr.vMeta.kind === 'wrap';
      const cx = vr.vx + vr.vw * 0.5;
      const tailY = vr.mouthY + vr.vh * (isWrap ? 0.34 : 0.24);
      const col = craftApi && craftApi.getRibbonColor ? craftApi.getRibbonColor(this.ribbonColor) : null;
      this.scissorsAnim = { x: cx, y: tailY, life: 0.50, maxLife: 0.50, style: 'ribbon' };
      this._triggerVesselBounce(0.28, -0.09);
      this._spawnRibbonSnips(cx, tailY, 9, col ? col.base : '#e2b254');
      this._spawnSparkles(cx, tailY, 8, col ? col.hi : '#fff3c6');
      return { ...nextTail };
    }

    // 5 工具核心花茎工艺处理：'slant45'（45°斜剪） | 'cross_split'（十字破口） | 'dethorn'（刮刺理叶）
    applyCraftCut(stemOrIdx, craftType) {
      let rec = null;
      if (typeof stemOrIdx === 'number') {
        rec = this.stems[stemOrIdx] || null;
      } else if (typeof stemOrIdx === 'string') {
        rec = this.stems.find((s) => s.uid === stemOrIdx) || null;
      } else if (stemOrIdx && typeof stemOrIdx === 'object') {
        rec = this.stems.find((s) => s.uid === stemOrIdx.uid) || stemOrIdx;
      } else {
        rec = this.stems.find((s) => s.uid === this.selectedUid) || null;
      }
      if (!rec) return { ok: false, reason: 'no_stem' };

      if (!rec.craftMarks) {
        rec.craftMarks = { slantCut: false, crossSplit: false, dethorned: false };
      }
      const fMeta = ClayShopData.FLOWERS.find((f) => f.id === rec.flowerId);
      const vr = this._getVaseRect();
      const px = vr.vx + vr.vw * 0.5 + (rec.xOffset || 0) * vr.mouthHalfW;
      const py = vr.mouthY - vr.vh * 0.12;
      const phys = this._getPhysics();

      if (craftType === 'slant45') {
        rec.craftMarks.slantCut = true;
        if (rec.heightScale > 0.62) {
          rec.heightScale = Math.max(0.60, Number((rec.heightScale - 0.09).toFixed(2)));
          rec.yLift = Math.max(-0.14, (rec.yLift || 0) - 0.02);
        }
        this.scissorsAnim = { x: px, y: py, life: 0.56, maxLife: 0.56, style: 'floral' };
        this._triggerVesselBounce(0.46, (rec.xOffset || 0) * 0.34);
        if (phys) {
          if (typeof phys.impulseTrim === 'function') phys.impulseTrim(this.stems, rec);
          if (typeof phys.getState === 'function') {
            const st = phys.getState(rec);
            if (st) st.dewLevel = Math.max(st.dewLevel || 0, 0.58);
          }
        }
        this._spawnWaterDroplets(px, py - 8, 12);
        this._spawnStemSnip(px, py - 2, 5);
        this._spawnPetals(px, py - 22, 6, fMeta ? fMeta.colorHex : '#f5d5dc');
        this._spawnSparkles(px, py - 10, 7, '#baf2f8');
        return {
          ok: true,
          craftType: 'slant45',
          craftTag: '45°斜剪',
          uid: rec.uid,
          heightScale: rec.heightScale,
          craftMarks: { ...rec.craftMarks }
        };
      }

      if (craftType === 'cross_split') {
        rec.craftMarks.crossSplit = true;
        if (rec.heightScale > 0.62) {
          rec.heightScale = Math.max(0.60, Number((rec.heightScale - 0.09).toFixed(2)));
          rec.yLift = Math.max(-0.14, (rec.yLift || 0) - 0.02);
        }
        this.scissorsAnim = { x: px, y: py, life: 0.58, maxLife: 0.58, style: 'woody' };
        this._triggerVesselBounce(0.58, (rec.xOffset || 0) * 0.42);
        if (phys) {
          if (typeof phys.impulseTrim === 'function') phys.impulseTrim(this.stems, rec);
          if (typeof phys.getState === 'function') {
            const st = phys.getState(rec);
            if (st) st.dewLevel = Math.max(st.dewLevel || 0, 0.62);
          }
        }
        this._spawnWoodSparks(px, py - 4, 12);
        this._spawnSparkles(px, py - 8, 9, '#ffcf7a');
        return {
          ok: true,
          craftType: 'cross_split',
          craftTag: '十字破口',
          uid: rec.uid,
          heightScale: rec.heightScale,
          craftMarks: { ...rec.craftMarks }
        };
      }

      if (craftType === 'dethorn') {
        rec.craftMarks.dethorned = true;
        if (fMeta && fMeta.noLeafImg) {
          rec.noLeaf = true;
        }
        this.scissorsAnim = { x: px, y: py - 12, life: 0.50, maxLife: 0.50, style: 'dethorn' };
        this._triggerVesselBounce(0.34, (rec.xOffset || 0) * 0.28);
        if (phys && typeof phys.impulseDeleaf === 'function') {
          phys.impulseDeleaf(this.stems, rec);
        }
        this._spawnThorns(px, py - 16, 10);
        this._spawnPetals(px, py - 24, 8, '#5f8d58');
        this._spawnSparkles(px, py - 14, 7, '#b5e8bc');
        return {
          ok: true,
          craftType: 'dethorn',
          craftTag: '刮刺理叶',
          uid: rec.uid,
          noLeaf: rec.noLeaf,
          craftMarks: { ...rec.craftMarks }
        };
      }

      return { ok: false, reason: 'unknown_craft_type' };
    }

    setCompositionGuide(enabled) {
      this.showCompGuide = Boolean(enabled);
      return this.showCompGuide;
    }

    setLightingMode(mode) {
      const valid = mode === 'lantern' || mode === 'starlight' ? mode : 'morning';
      this.lightingMode = valid;
      const vr = this._getVaseRect();
      const tint = valid === 'starlight' ? '#d4e2ff' : (valid === 'lantern' ? '#ffcf76' : '#fff4c8');
      this._spawnSparkles(vr.vx + vr.vw * 0.5, vr.mouthY - vr.vh * 0.35, 12, tint);
      return this.lightingMode;
    }

    setLightingMood(mode) {
      return this.setLightingMode(mode);
    }

    // 喷洒花香魔法喷雾（瞬间迸发绵密香雾、星芒与露珠粒子，驱动花束顺风摇曳并点亮花瓣露珠晶光！）
    setMist(mistId) {
      this.activeMist = mistId;
      const phys = this._getPhysics();
      if (phys && this.stems.length > 0) {
        const breezeDir = this.lightingMode === 'lantern' ? 1 : -1;
        phys.impulseMist(this.stems, breezeDir);
      }
      this._triggerVesselBounce(0.26, this.lightingMode === 'lantern' ? 0.16 : -0.16);
      const palette = {
        dew: ['#d9f7ff', '#a8e6cf', '#ffffff', '#baf2e8'],
        honey: ['#ffe29a', '#ffb8c6', '#fff3c4', '#ffd07a'],
        star: ['#e5d4ff', '#fff0b8', '#d4f0ff', '#f3d9ff']
      }[mistId] || ['#fff4cc', '#ffffff'];
      const vr = this._getVaseRect();
      const cx = vr.vx + vr.vw * 0.5;
      const cy = vr.mouthY - vr.vh * 0.42;
      const mult = this._getQualitySpec().particleMult;
      const sparkCnt = Math.max(10, Math.round(24 * mult));
      const puffCnt = Math.max(5, Math.round(12 * mult));
      for (let i = 0; i < sparkCnt; i++) {
        const ang = Math.random() * Math.PI * 2;
        const sp = 35 + Math.random() * 140;
        this.particles.push({
          type: i % 3 === 0 ? 'star4' : 'spark',
          x: cx + (Math.random() - 0.5) * vr.vw * 0.9,
          y: cy + (Math.random() - 0.5) * vr.vh * 0.6,
          vx: Math.cos(ang) * sp - 16,
          vy: Math.sin(ang) * sp - 26,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 4,
          size: 4 + Math.random() * 6.5,
          color: palette[i % palette.length],
          life: 0.82 + Math.random() * 0.68,
          maxLife: 1.5
        });
      }
      // 柔和香雾柔焦云团
      for (let i = 0; i < puffCnt; i++) {
        this.particles.push({
          type: 'mistPuff',
          x: cx + (Math.random() - 0.5) * vr.vw * 1.05,
          y: cy + (Math.random() - 0.5) * vr.vh * 0.65,
          vx: (Math.random() - 0.5) * 34,
          vy: -14 - Math.random() * 28,
          size: 16 + Math.random() * 22,
          color: palette[i % palette.length],
          life: 1.05 + Math.random() * 0.5,
          maxLife: 1.55
        });
      }
    }

    _spawnStemSnip(x, y, count) {
      const n = Math.max(2, Math.round(count * this._getQualitySpec().particleMult));
      for (let i = 0; i < n; i++) {
        this.particles.push({
          type: 'stemBit',
          x: x + (Math.random() - 0.5) * 20,
          y: y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 140,
          vy: -60 - Math.random() * 80,
          rot: Math.random() * 6.28,
          vrot: (Math.random() - 0.5) * 12,
          size: 6 + Math.random() * 5,
          color: i % 2 === 0 ? '#6f9c58' : '#8fbd6e',
          life: 0.92,
          maxLife: 0.92
        });
      }
    }

    _spawnWaterDroplets(x, y, count) {
      const n = Math.max(4, Math.round(count * this._getQualitySpec().particleMult));
      for (let i = 0; i < n; i++) {
        const ang = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
        const sp = 55 + Math.random() * 115;
        this.particles.push({
          type: 'waterDrop',
          x: x + (Math.random() - 0.5) * 16,
          y: y + (Math.random() - 0.5) * 12,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp - 24,
          size: 3.2 + Math.random() * 2.8,
          color: i % 2 === 0 ? '#d8f8ff' : '#a6e8f2',
          life: 0.78 + Math.random() * 0.32,
          maxLife: 1.1
        });
      }
    }

    _spawnWoodSparks(x, y, count) {
      const n = Math.max(4, Math.round(count * this._getQualitySpec().particleMult));
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2;
        const sp = 60 + Math.random() * 125;
        this.particles.push({
          type: 'woodChip',
          x: x + (Math.random() - 0.5) * 18,
          y: y + (Math.random() - 0.5) * 12,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp - 42,
          rot: Math.random() * 6.28,
          vrot: (Math.random() - 0.5) * 14,
          size: 5 + Math.random() * 4.5,
          color: i % 3 === 0 ? '#f6d288' : (i % 3 === 1 ? '#b67d47' : '#85532a'),
          life: 0.85 + Math.random() * 0.25,
          maxLife: 1.1
        });
      }
    }

    _spawnThorns(x, y, count) {
      const n = Math.max(4, Math.round(count * this._getQualitySpec().particleMult));
      for (let i = 0; i < n; i++) {
        this.particles.push({
          type: 'thorn',
          x: x + (Math.random() - 0.5) * 20,
          y: y + (Math.random() - 0.5) * 22,
          vx: (Math.random() - 0.5) * 135,
          vy: -30 - Math.random() * 65,
          rot: Math.random() * 6.28,
          vrot: (Math.random() - 0.5) * 13,
          size: 4.5 + Math.random() * 3.0,
          color: i % 2 === 0 ? '#7b483d' : '#5e7c4c',
          life: 0.92 + Math.random() * 0.28,
          maxLife: 1.2
        });
      }
    }

    _spawnPaperSnips(x, y, count, colorHex) {
      const n = Math.max(4, Math.round(count * this._getQualitySpec().particleMult));
      for (let i = 0; i < n; i++) {
        this.particles.push({
          type: 'paperSnip',
          x: x + (Math.random() - 0.5) * 72,
          y: y + (Math.random() - 0.5) * 22,
          vx: (Math.random() - 0.5) * 130,
          vy: -45 - Math.random() * 72,
          rot: Math.random() * 6.28,
          vrot: (Math.random() - 0.5) * 9,
          flutterPhase: Math.random() * 6.28,
          size: 5.5 + Math.random() * 4.5,
          color: i % 3 === 0 ? '#fff6e0' : colorHex,
          life: 1.05 + Math.random() * 0.35,
          maxLife: 1.4
        });
      }
    }

    _spawnRibbonSnips(x, y, count, colorHex) {
      const n = Math.max(4, Math.round(count * this._getQualitySpec().particleMult));
      for (let i = 0; i < n; i++) {
        this.particles.push({
          type: 'ribbonSnip',
          x: x + (Math.random() - 0.5) * 44,
          y: y + (Math.random() - 0.5) * 16,
          vx: (Math.random() - 0.5) * 96,
          vy: -24 - Math.random() * 52,
          rot: Math.random() * 6.28,
          vrot: (Math.random() - 0.5) * 8,
          flutterPhase: Math.random() * 6.28,
          size: 4.8 + Math.random() * 3.6,
          color: i % 3 === 0 ? '#fff2cc' : colorHex,
          life: 0.95 + Math.random() * 0.32,
          maxLife: 1.27
        });
      }
    }

    _drawStar4(ctx, x, y, r, rot = 0) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      const inner = r * 0.28;
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r : inner;
        const a = (i * Math.PI) / 4;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 哑光真丝丝带结（优先委托 ClayFloristCraft 渲染 5 面料 × 12 色 × 3 结型 × 3 尾口高定丝带，同时保留原生兜底！）
    _drawSilkRibbonBow(ctx, vr, colorKey, elapsed = 0, allowLiveMotion = true, lightingMode = 'morning') {
      if (!colorKey) return;
      const craftApi = global.ClayFloristCraft;
      if (craftApi && typeof craftApi.drawCustomRibbon === 'function') {
        const cfg = {
          ...(this.ribbonConfig || { material: 'silk', bow: 'classic', tail: 'swallowtail' }),
          color: colorKey
        };
        craftApi.drawCustomRibbon(ctx, vr, cfg, elapsed, allowLiveMotion && this.liveAnimation, lightingMode);
        return;
      }
      const themes = {
        gold:   { main: '#e2b254', light: '#fce7aa', satin: '#fff6d8', dark: '#a37122', ink: '#5a3812' },
        berry:  { main: '#b84252', light: '#eb94a0', satin: '#ffd8de', dark: '#7c2231', ink: '#4d141e' },
        sage:   { main: '#6c9574', light: '#b4d6b3', satin: '#e2f4e2', dark: '#426649', ink: '#25402a' },
        sakura: { main: '#e698ad', light: '#ffdbe5', satin: '#fff2f6', dark: '#b46279', ink: '#6b3243' },
        star:   { main: '#4d6ea8', light: '#9dc0f2', satin: '#dceaff', dark: '#2d4575', ink: '#1a2b4d' }
      };
      const t = themes[colorKey] || themes.gold;
      const isWrap = vr.vMeta.kind === 'wrap';
      const cx = vr.vx + vr.vw * 0.5;
      const cy = vr.mouthY + vr.vh * (isWrap ? 0.26 : 0.145);
      const bandW = Math.max(vr.mouthHalfW * (isWrap ? 0.92 : 1.06), vr.vw * 0.22);
      const bowS = Math.max(12, Math.min(28, vr.vw * 0.145));
      const motion = allowLiveMotion && this.liveAnimation;
      const tMove = motion ? elapsed : 0.9;
      const lm = lightingMode || 'morning';
      const sheenTint = lm === 'starlight'
        ? 'rgba(222, 234, 255, 0.58)'
        : (lm === 'lantern' ? 'rgba(255, 238, 184, 0.62)' : 'rgba(255, 252, 240, 0.60)');

      ctx.save();
      ctx.translate(cx, cy);
      ctx.shadowColor = lm === 'starlight' ? 'rgba(14, 18, 44, 0.34)' : 'rgba(42, 22, 8, 0.28)';
      ctx.shadowBlur = 6.5;
      ctx.shadowOffsetY = 3.2;

      // 1. 绕瓶颈/花壳束腰的柔和真丝丝带环（深边 + 主绸 + 顶部细丝绸反光）
      ctx.strokeStyle = t.dark;
      ctx.lineWidth = Math.max(5.8, bowS * 0.37);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-bandW * 0.89, -bowS * 0.06);
      ctx.quadraticCurveTo(0, bowS * 0.27, bandW * 0.89, -bowS * 0.06);
      ctx.stroke();

      const bandGrad = ctx.createLinearGradient(-bandW * 0.85, 0, bandW * 0.85, 0);
      bandGrad.addColorStop(0, t.dark);
      bandGrad.addColorStop(0.28, t.main);
      bandGrad.addColorStop(0.52, t.light);
      bandGrad.addColorStop(0.76, t.main);
      bandGrad.addColorStop(1, t.dark);
      ctx.strokeStyle = bandGrad;
      ctx.lineWidth = Math.max(4.1, bowS * 0.27);
      ctx.beginPath();
      ctx.moveTo(-bandW * 0.86, -bowS * 0.07);
      ctx.quadraticCurveTo(0, bowS * 0.23, bandW * 0.86, -bowS * 0.07);
      ctx.stroke();

      // 丝带环上方柔和绸光细线
      ctx.save();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = sheenTint;
      ctx.lineWidth = Math.max(1.0, bowS * 0.065);
      ctx.beginPath();
      ctx.moveTo(-bandW * 0.64, -bowS * 0.06);
      ctx.quadraticCurveTo(0, bowS * 0.14, bandW * 0.64, -bowS * 0.06);
      ctx.stroke();
      ctx.restore();

      // 2. 两条垂落飘带（双谐波自然微风波浪摆动 + 燕尾缺口 + 丝绸中脊柔光）
      for (const dir of [-1, 1]) {
        const sway1 = motion ? (Math.sin(tMove * 1.65 + dir * 0.55) * 0.064) : 0;
        const sway2 = motion ? (Math.sin(tMove * 3.45 + dir * 1.45) * 0.042 + Math.cos(tMove * 2.25) * 0.016) : 0;
        const midFlex = sway2 * bowS * 2.2;
        const tipFlex = sway2 * bowS * 4.4;

        ctx.save();
        ctx.rotate(dir * 0.11 + sway1 * (dir > 0 ? 1.12 : 0.88));
        const tg = ctx.createLinearGradient(0, bowS * 0.12, dir * bowS * 0.82, bowS * 1.88);
        tg.addColorStop(0, t.dark);
        tg.addColorStop(0.28, t.main);
        tg.addColorStop(0.68, t.light);
        tg.addColorStop(1, t.main);

        ctx.fillStyle = tg;
        ctx.strokeStyle = t.ink;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(dir * bowS * 0.08, bowS * 0.12);
        ctx.bezierCurveTo(
          dir * bowS * 0.34 + midFlex * 0.4, bowS * 0.62,
          dir * bowS * 0.64 + midFlex, bowS * 1.24,
          dir * bowS * 0.84 + tipFlex, bowS * 1.84
        );
        ctx.lineTo(dir * bowS * 0.56 + tipFlex * 0.92, bowS * 1.58);
        ctx.lineTo(dir * bowS * 0.34 + tipFlex * 0.84, bowS * 1.90);
        ctx.bezierCurveTo(
          dir * bowS * 0.25 + midFlex * 0.72, bowS * 1.28,
          dir * bowS * 0.16 + midFlex * 0.25, bowS * 0.68,
          0, bowS * 0.16
        );
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 飘带真丝中脊高光
        ctx.save();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = sheenTint;
        ctx.lineWidth = Math.max(1.1, bowS * 0.08);
        ctx.beginPath();
        ctx.moveTo(dir * bowS * 0.10, bowS * 0.28);
        ctx.quadraticCurveTo(
          dir * bowS * 0.38 + midFlex * 0.65, bowS * 0.94,
          dir * bowS * 0.56 + tipFlex * 0.86, bowS * 1.48
        );
        ctx.stroke();
        ctx.restore();
        ctx.restore();
      }

      // 3. 左右双层蓬松丝带耳结（含内褶深影 + 绸缎双弧高光）
      const earFlutter = motion ? Math.sin(tMove * 1.95) * 0.025 : 0;
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.scale(dir, 1);
        ctx.rotate(earFlutter * dir);
        const lg = ctx.createLinearGradient(bowS * 0.08, -bowS * 0.58, bowS * 1.28, bowS * 0.52);
        lg.addColorStop(0, t.light);
        lg.addColorStop(0.32, t.satin);
        lg.addColorStop(0.62, t.main);
        lg.addColorStop(1, t.dark);
        ctx.fillStyle = lg;
        ctx.strokeStyle = t.ink;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(bowS * 0.12, 0);
        ctx.bezierCurveTo(bowS * 0.48, -bowS * 0.84, bowS * 1.40, -bowS * 0.64, bowS * 1.30, bowS * 0.06);
        ctx.bezierCurveTo(bowS * 1.24, bowS * 0.66, bowS * 0.46, bowS * 0.58, bowS * 0.12, bowS * 0.12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 耳结靠近绳结的内折深影，增强立体蓬松感
        ctx.save();
        ctx.shadowColor = 'transparent';
        ctx.fillStyle = 'rgba(40, 18, 10, 0.22)';
        ctx.beginPath();
        ctx.moveTo(bowS * 0.16, bowS * 0.03);
        ctx.quadraticCurveTo(bowS * 0.54, -bowS * 0.14, bowS * 0.78, bowS * 0.06);
        ctx.quadraticCurveTo(bowS * 0.52, bowS * 0.24, bowS * 0.16, bowS * 0.11);
        ctx.closePath();
        ctx.fill();

        // 柔和丝绸上沿高光 + 细折反光
        ctx.strokeStyle = sheenTint;
        ctx.lineWidth = Math.max(1.25, bowS * 0.09);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bowS * 0.28, -bowS * 0.18);
        ctx.quadraticCurveTo(bowS * 0.74, -bowS * 0.46, bowS * 1.06, -bowS * 0.16);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(bowS * 0.32, bowS * 0.14);
        ctx.quadraticCurveTo(bowS * 0.76, bowS * 0.32, bowS * 1.02, bowS * 0.16);
        ctx.stroke();
        ctx.restore();
        ctx.restore();
      }

      // 4. 中心饱满丝绒绳结 + 顶面绸光点
      const kg = ctx.createRadialGradient(-bowS * 0.09, -bowS * 0.09, 1, 0, 0, bowS * 0.38);
      kg.addColorStop(0, t.satin);
      kg.addColorStop(0.45, t.light);
      kg.addColorStop(0.78, t.main);
      kg.addColorStop(1, t.dark);
      ctx.fillStyle = kg;
      ctx.strokeStyle = t.ink;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(0, bowS * 0.05, bowS * 0.28, bowS * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = sheenTint;
      ctx.beginPath();
      ctx.ellipse(-bowS * 0.06, -bowS * 0.02, bowS * 0.10, bowS * 0.055, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.restore();
    }

    // 「天·人·地」黄金不等边三角构图辅助线（仅实时插花界面显示，不写入明信片）
    _drawCompositionGuide(ctx, vr, elapsed = 0) {
      const cx = vr.vx + vr.vw * 0.5;
      const baseY = vr.mouthY - 6;
      const topSafeY = this.w < this.h ? 148 : 184;
      const spanH = Math.min(vr.vh * 1.10, Math.max(125, baseY - topSafeY));
      const spanW = Math.max(vr.vw * 0.96, vr.vh * 0.66);
      const pulse = 0.72 + 0.22 * Math.sin(elapsed * 2.2);

      const pts = [
        { x: cx - spanW * 0.16, y: baseY - spanH * 0.96, tag: '天 · 最高主枝', align: 'center' },
        { x: cx + spanW * 0.62, y: baseY - spanH * 0.50, tag: '人 · 中景焦花', align: 'left' },
        { x: cx - spanW * 0.66, y: baseY - spanH * 0.24, tag: '地 · 压脚衬叶', align: 'right' }
      ];

      ctx.save();
      // 柔和半透黄金三角轮廓与轴心垂线
      ctx.strokeStyle = `rgba(255, 224, 134, ${(0.76 * pulse).toFixed(3)})`;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.closePath();
      ctx.stroke();

      // 柔金内填微雾
      ctx.fillStyle = 'rgba(255, 232, 162, 0.07)';
      ctx.fill();

      // 瓶口中心到主枝的轻虚轴线
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(255, 240, 196, 0.48)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, baseY);
      ctx.lineTo(pts[0].x, pts[0].y);
      ctx.stroke();
      ctx.setLineDash([]);

      // 三个美学黄金落点锚圆 + 羊皮纸标签
      ctx.font = '700 11.5px "Microsoft YaHei", "PingFang SC", sans-serif';
      pts.forEach((p) => {
        ctx.fillStyle = 'rgba(255, 236, 168, 0.35)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fff5cf';
        ctx.strokeStyle = '#8b571d';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const tw = ctx.measureText(p.tag).width + 14;
        const th = 21;
        let bx = p.x - tw * 0.5;
        let by = p.y - 28;
        if (p.align === 'left') { bx = p.x + 12; by = p.y - 10; }
        if (p.align === 'right') { bx = p.x - tw - 12; by = p.y - 10; }
        bx = Math.max(12, Math.min(this.w - tw - 12, bx));
        by = Math.max(this.w < this.h ? 130 : 156, by);

        // 圆角羊皮纸小签（手写 arcTo 兼容所有浏览器）
        const r = 9;
        ctx.fillStyle = 'rgba(66, 39, 16, 0.78)';
        ctx.strokeStyle = 'rgba(255, 224, 142, 0.75)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(bx + r, by);
        ctx.arcTo(bx + tw, by, bx + tw, by + th, r);
        ctx.arcTo(bx + tw, by + th, bx, by + th, r);
        ctx.arcTo(bx, by + th, bx, by, r);
        ctx.arcTo(bx, by, bx + tw, by, r);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fff6dc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.tag, bx + tw * 0.5, by + th * 0.5 + 0.5);
      });
      ctx.restore();
    }

    // 直接拖拽时的匠人金色虚线旋转弧与瓶口支点锚环（仅实时编辑显示，明信片绝不绘制）
    _drawDragPrecisionGuide(ctx, vr, stem, elapsed = 0, alpha = 1) {
      if (!stem || alpha <= 0.01) return;
      const tf = this._getStemTransform(stem, vr, elapsed, true);
      const cxMouth = vr.vx + vr.vw * 0.5;
      const trackHalf = vr.mouthHalfW * 0.65;
      const pivotX = tf.pivotX;
      const pivotY = tf.pivotY;
      const arcR = Math.max(54, Math.min(vr.vh * 0.74, tf.stemH * 0.54));
      const maxAng = 0.46;
      const baseUp = -Math.PI * 0.5;
      const curAng = baseUp + stem.angle;

      ctx.save();
      ctx.globalAlpha = alpha;

      // 1. 瓶口安全滑动轨道（直观体现花茎可左右滑动的安全内径）
      ctx.strokeStyle = 'rgba(255, 232, 166, 0.55)';
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cxMouth - trackHalf, pivotY);
      ctx.lineTo(cxMouth + trackHalf, pivotY);
      ctx.stroke();

      // 左右限位小端珠
      ctx.fillStyle = 'rgba(255, 236, 178, 0.75)';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(cxMouth + side * trackHalf, pivotY, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. 金色细虚线旋转量角弧（-0.46..+0.46 rad）
      ctx.strokeStyle = 'rgba(255, 228, 146, 0.68)';
      ctx.lineWidth = 1.65;
      ctx.setLineDash([4.5, 5]);
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, arcR, baseUp - maxAng, baseUp + maxAng);
      ctx.stroke();

      // 正中 0° 轻垂刻度 + 弧端微点
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255, 240, 196, 0.58)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY - arcR - 5);
      ctx.lineTo(pivotX, pivotY - arcR + 5);
      ctx.stroke();

      for (const lim of [-maxAng, maxAng]) {
        const lx = pivotX + Math.cos(baseUp + lim) * arcR;
        const ly = pivotY + Math.sin(baseUp + lim) * arcR;
        ctx.fillStyle = 'rgba(255, 224, 140, 0.72)';
        ctx.beginPath();
        ctx.arc(lx, ly, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. 当前倾角高亮弧段 + 细虚轴线
      if (Math.abs(stem.angle) > 0.015) {
        ctx.strokeStyle = 'rgba(255, 238, 172, 0.96)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, arcR, Math.min(baseUp, curAng), Math.max(baseUp, curAng));
        ctx.stroke();
      }

      const tipX = pivotX + Math.cos(curAng) * arcR;
      const tipY = pivotY + Math.sin(curAng) * arcR;
      ctx.strokeStyle = 'rgba(255, 238, 186, 0.72)';
      ctx.lineWidth = 1.3;
      ctx.setLineDash([3.5, 4.5]);
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
      ctx.setLineDash([]);

      // 弧顶金菱指针
      ctx.save();
      ctx.translate(tipX, tipY);
      ctx.rotate(curAng + Math.PI * 0.5);
      ctx.fillStyle = '#fff5cf';
      ctx.strokeStyle = '#7d4a16';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -5.5);
      ctx.lineTo(4.2, 0);
      ctx.lineTo(0, 5.5);
      ctx.lineTo(-4.2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 精致倾角小标（正中 / +12° / -15°）
      const deg = Math.round((stem.angle * 180) / Math.PI);
      const label = Math.abs(deg) <= 1 ? '正中' : ((deg > 0 ? '+' : '') + deg + '°');
      ctx.font = '700 10.5px "Microsoft YaHei", "PingFang SC", sans-serif';
      const tw = ctx.measureText(label).width + 13;
      const th = 19;
      let bx = tipX - tw * 0.5 + Math.cos(curAng) * 20;
      let by = tipY - th * 0.5 + Math.sin(curAng) * 20;
      bx = Math.max(10, Math.min(this.w - tw - 10, bx));
      by = Math.max(64, Math.min(this.h - th - 10, by));
      const r = 8;
      ctx.fillStyle = 'rgba(58, 34, 14, 0.80)';
      ctx.strokeStyle = 'rgba(255, 224, 142, 0.82)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(bx + r, by);
      ctx.arcTo(bx + tw, by, bx + tw, by + th, r);
      ctx.arcTo(bx + tw, by + th, bx, by + th, r);
      ctx.arcTo(bx, by + th, bx, by, r);
      ctx.arcTo(bx, by, bx + tw, by, r);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff6dc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx + tw * 0.5, by + th * 0.5 + 0.5);

      // 4. 瓶口旋转支点锚环（双层暖金呼吸环 + 象牙心珠）
      const ringPulse = 1 + 0.10 * Math.sin(elapsed * 5.2);
      ctx.fillStyle = 'rgba(255, 232, 160, 0.24)';
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, 10.5 * ringPulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 234, 158, 0.92)';
      ctx.lineWidth = 1.55;
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, 6.0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#fff8df';
      ctx.strokeStyle = '#6e4118';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, 2.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    _spawnPetals(x, y, count, colorHex) {
      const n = Math.max(2, Math.round(count * this._getQualitySpec().particleMult));
      for (let i = 0; i < n; i++) {
        const life = 1.38 + Math.random() * 0.48;
        this.particles.push({
          type: 'petal',
          x: x + (Math.random() - 0.5) * 34,
          y: y + (Math.random() - 0.5) * 18,
          vx: (Math.random() - 0.5) * 104,
          vy: -42 - Math.random() * 62,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 4.6,
          flutterPhase: Math.random() * Math.PI * 2,
          flutterFreq: 3.8 + Math.random() * 2.8,
          flutterAmp: 34 + Math.random() * 32,
          tiltPhase: Math.random() * Math.PI * 2,
          tiltFreq: 4.2 + Math.random() * 3.4,
          size: 5.2 + Math.random() * 4.8,
          aspect: 0.52 + Math.random() * 0.16,
          color: i % 3 === 0 ? '#87ab74' : colorHex,
          life,
          maxLife: life
        });
      }
    }

    _spawnSparkles(x, y, count, colorHex) {
      const n = Math.max(3, Math.round(count * this._getQualitySpec().particleMult));
      for (let i = 0; i < n; i++) {
        this.particles.push({
          type: 'spark',
          x: x + (Math.random() - 0.5) * 44,
          y: y + (Math.random() - 0.5) * 28,
          vx: (Math.random() - 0.5) * 42,
          vy: -25 - Math.random() * 48,
          size: 3 + Math.random() * 3.5,
          color: i % 2 === 0 ? '#ffefc4' : colorHex,
          life: 0.85,
          maxLife: 0.85
        });
      }
    }

    // 计算单枝花材在画布上的精确锚点、尺寸、物理弹簧位移和露珠状态
    // 核心几何原则：旋转支点精确钉死在「瓶口正中」(pivotY = mouthY + 4)，无论如何倾倒/拖动，花茎永远从瓶口穿出、绝不穿破瓶肩！
    _getStemTransform(stem, vr, elapsed = 0, allowLiveMotion = true) {
      const fMeta = ClayShopData.FLOWERS.find((f) => f.id === stem.flowerId);
      const imgKey = (stem.noLeaf && fMeta && fMeta.noLeafImg) ? ('fl_' + stem.flowerId + '_noleaf') : ('fl_' + stem.flowerId);
      const im = this.images[imgKey] || this.images['fl_' + stem.flowerId];
      const aspect = im && im.naturalHeight > 0 ? im.naturalWidth / im.naturalHeight : 0.62;

      const stemRatio = vr.vMeta.stemRatio || 1.08;
      const stemH = vr.vh * stemRatio * (fMeta ? fMeta.naturalHeight : 1.0) * stem.heightScale;
      const stemW = stemH * aspect;

      const clampedX = Math.max(-0.65, Math.min(0.65, stem.xOffset));
      const pivotX = vr.vx + vr.vw * 0.5 + clampedX * vr.mouthHalfW;
      let pivotY = vr.mouthY + 4;

      // 花茎底部深入瓶口/花壳口袋内部（稳稳被前唇/折纸前襟掩盖，绝不穿底也不浮空）
      const dipDepth = vr.vh * Math.max(0.12, Math.min(0.28, (vr.vMeta.kind === 'wrap' ? 0.19 : 0.21) - stem.yLift));

      const isSelfDragged = Boolean(this.draggingStem && stem.uid === this.draggingStem.uid);
      const phys = this._getPhysics();
      const physTf = phys ? phys.getStemTransform(stem) : null;

      let dAngle = 0;
      let dY = 0;
      let dScale = 0;
      let dewLevel = physTf ? physTf.dewLevel : (this.activeMist ? 0.72 : 0);
      let shimmer = physTf ? physTf.shimmer : (0.5 + 0.5 * Math.sin((elapsed || 0.8) * 2.6 + (stem.phase || 0)));

      if (this.activeMist) {
        dewLevel = Math.max(dewLevel, 0.36);
      }

      if (allowLiveMotion && this.liveAnimation) {
        if (physTf) {
          if (!isSelfDragged) {
            dAngle = physTf.dAngle;
            const vhRatio = Math.max(0.68, Math.min(1.15, vr.vh / 290));
            dY = physTf.dY * vhRatio;
            dScale = physTf.dScale;
          }
        } else if (!this.draggingStem && elapsed > 0) {
          // 无物理模块时的优雅降级微风摇曳
          dAngle = (Math.sin(elapsed * 1.42 + stem.phase) * 0.016 + Math.sin(elapsed * 0.68 + stem.phase * 1.7) * 0.008) * (0.78 + stem.heightScale * 0.28);
          dScale = Math.sin(elapsed * 1.15 + stem.phase * 0.85) * 0.007;
        }
      } else {
        shimmer = 0.74;
      }

      pivotY += dY;

      // 俏皮粘土弹性落枝曲线（easeOutBack 微过冲回弹 + 轻柔倾角回摆）
      let easePop = 1;
      let popTilt = 0;
      if (allowLiveMotion && stem.pop < 1) {
        const t = Math.max(0, Math.min(1, stem.pop));
        const c1 = 1.55;
        const c3 = c1 + 1;
        easePop = Math.max(0.18, 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2));
        popTilt = Math.sin(t * Math.PI * 2.0) * (1 - t) * 0.052 * (stem.xOffset >= 0 ? 1 : -1);
      }

      const hoverBoost = (allowLiveMotion && !this.draggingStem && this.hoverBlend[stem.uid])
        ? (1 + this.hoverBlend[stem.uid] * 0.012)
        : 1;

      const anchorRatioX = fMeta ? fMeta.stemAnchorX : 0.5;
      const drawX = -stemW * anchorRatioX;
      const drawY = -stemH + dipDepth;

      return {
        im, fMeta, alphaKey: imgKey, stemW, stemH, pivotX, pivotY,
        rot: stem.angle * ({seaglass:.82,terracotta:1.24,pitcher:1.32,celadon:.98}[vr.vMeta.id] || 1) + dAngle + popTilt,
        scale: easePop * Math.max(0.75, 1 + dScale) * hoverBoost,
        flipX: stem.flipX,
        drawX, drawY,
        dewLevel, shimmer
      };
    }

    // 为每种花材生成 128×128 轻量透明度掩码，同时预提取花瓣边缘露珠锚点！
    _buildAlphaMap(key, im) {
      try {
        const S = 128;
        const c = document.createElement('canvas');
        c.width = S;
        c.height = S;
        const ctx = c.getContext('2d');
        ctx.drawImage(im, 0, 0, S, S);
        const data = ctx.getImageData(0, 0, S, S).data;
        const mask = new Uint8Array(S * S);
        for (let i = 0; i < S * S; i++) mask[i] = data[i * 4 + 3];
        this.alphaMaps[key] = { size: S, mask };
        this._buildDewAnchors(key, S, mask);
      } catch (e) {
        // 忽略跨域限制降级
      }
    }

    // 在花材上半部实心花瓣边缘挑选分散均匀的露珠落点，杜绝悬浮在透明空白区
    _buildDewAnchors(key, S, mask) {
      const candidates = [];
      const maxY = Math.floor(S * 0.72);
      for (let y = 5; y < maxY; y += 3) {
        for (let x = 5; x < S - 5; x += 3) {
          const a = mask[y * S + x];
          if (a < 185) continue;
          // 优先挑选靠近花瓣外沿或凸起折缘的亮面区域
          const n1 = mask[(y - 3) * S + x];
          const n2 = mask[(y + 3) * S + x];
          const n3 = mask[y * S + (x - 3)];
          const n4 = mask[y * S + (x + 3)];
          const isRim = (n1 < 90 || n2 < 90 || n3 < 90 || n4 < 90);
          // 越靠花冠上方、越贴近花瓣轮廓缘得分越高
          const heightBias = 1 - (y / maxY) * 0.55;
          const score = (isRim ? 2.2 : 1.0) * heightBias + (((x * 19 + y * 37) % 17) * 0.015);
          candidates.push({ x, y, score });
        }
      }
      candidates.sort((a, b) => b.score - a.score);
      const picked = [];
      const minDistSq = 18 * 18;
      for (let i = 0; i < candidates.length && picked.length < 6; i++) {
        const pt = candidates[i];
        let ok = true;
        for (let j = 0; j < picked.length; j++) {
          const dx = pt.x - picked[j].x;
          const dy = pt.y - picked[j].y;
          if (dx * dx + dy * dy < minDistSq) {
            ok = false;
            break;
          }
        }
        if (ok) {
          picked.push({
            x: pt.x,
            y: pt.y,
            u: pt.x / S,
            v: pt.y / S,
            r: 1.55 + (picked.length % 3) * 0.55,
            phase: picked.length * 1.47 + ((pt.x + pt.y) % 11) * 0.35
          });
        }
      }
      this.dewAnchors[key] = picked;
    }

    // 随花枝同频摇曳的晶莹花瓣露珠与星芒微闪（仅当 dewLevel > 0.1 时显隐）
    _drawStemDewdrops(ctx, stem, tf, lm, elapsed = 0, allowLiveMotion = true) {
      if (!tf || tf.dewLevel <= 0.1) return;
      const qSpec = this._getQualitySpec();
      const maxDrops = qSpec.dewCount;
      if (maxDrops <= 0) return;

      let anchors = this.dewAnchors[tf.alphaKey] || this.dewAnchors['fl_' + stem.flowerId];
      if (!anchors || anchors.length === 0) {
        // 跨域无法读取 alphaMap 时的保守花冠内置落点兜底
        anchors = [
          { u: 0.44, v: 0.18, r: 1.9, phase: 0.4 },
          { u: 0.58, v: 0.26, r: 1.6, phase: 2.1 },
          { u: 0.38, v: 0.35, r: 1.7, phase: 3.8 }
        ];
      }

      const dewAlpha = Math.max(0, Math.min(1, (tf.dewLevel - 0.1) / 0.85));
      const count = Math.min(anchors.length, Math.max(1, Math.ceil(maxDrops * (0.45 + 0.55 * dewAlpha))));
      const prof = this._getLightingProfile(lm);
      const specSide = (tf.flipX ? -1 : 1) * prof.lightSide;
      const tAnim = allowLiveMotion ? elapsed : 1.15;

      const beadFill = lm === 'lantern'
        ? 'rgba(255, 244, 212, 0.48)'
        : (lm === 'starlight' ? 'rgba(220, 236, 255, 0.50)' : 'rgba(232, 252, 255, 0.52)');
      const beadRim = lm === 'starlight'
        ? 'rgba(146, 174, 235, 0.45)'
        : 'rgba(92, 132, 138, 0.34)';
      const glintColor = lm === 'lantern'
        ? '#fff6d4'
        : (lm === 'starlight' ? '#eef5ff' : '#ffffff');

      ctx.save();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      for (let i = 0; i < count; i++) {
        const a = anchors[i];
        const dx = tf.drawX + a.u * tf.stemW;
        const dy = tf.drawY + a.v * tf.stemH;
        const localR = a.r * Math.max(0.85, Math.min(1.4, tf.stemH / 260));
        const wave = 0.5 + 0.5 * Math.sin(tAnim * 2.9 + a.phase + (stem.phase || 0));
        const glint = Math.pow(0.45 * tf.shimmer + 0.55 * wave, 2.2);

        // 1. 晶莹半透水珠圆体 + 底部微阴影弧，增强 3D 粘土表面附着感
        ctx.globalAlpha = dewAlpha * 0.86;
        ctx.fillStyle = beadRim;
        ctx.beginPath();
        ctx.ellipse(dx - specSide * localR * 0.22, dy + localR * 0.28, localR * 1.04, localR * 0.92, 0, 0, Math.PI * 2);
        ctx.fill();

        const bg = ctx.createRadialGradient(
          dx + specSide * localR * 0.32, dy - localR * 0.32, localR * 0.12,
          dx, dy, localR * 1.15
        );
        bg.addColorStop(0, '#ffffff');
        bg.addColorStop(0.45, beadFill);
        bg.addColorStop(1, 'rgba(255, 255, 255, 0.08)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(dx, dy, localR * 1.05, localR * 0.94, 0, 0, Math.PI * 2);
        ctx.fill();

        // 2. 水珠受光高光点
        ctx.fillStyle = glintColor;
        ctx.globalAlpha = dewAlpha * (0.68 + 0.32 * glint);
        ctx.beginPath();
        ctx.arc(dx + specSide * localR * 0.34, dy - localR * 0.34, Math.max(0.65, localR * 0.36), 0, Math.PI * 2);
        ctx.fill();

        // 3. 峰值星芒微闪（花瓣露珠在光线下灵动眨眼）
        if (glint > 0.38) {
          const starA = dewAlpha * ((glint - 0.38) / 0.62) * 0.92;
          const starR = localR * (1.8 + 1.55 * glint);
          ctx.globalAlpha = starA;
          ctx.fillStyle = glintColor;
          this._drawStar4(ctx, dx + specSide * localR * 0.2, dy - localR * 0.2, starR, tAnim * 0.45 + a.phase);
        }
      }
      ctx.restore();
    }

    _isOpaqueAt(alphaKey, u, v) {
      if (u < 0 || u > 1 || v < 0 || v > 1) return false;
      const am = this.alphaMaps[alphaKey];
      if (!am) return true;
      const S = am.size;
      const cx = Math.floor(u * (S - 1));
      const cy = Math.floor(v * (S - 1));
      // 3px 容差半径，既能完美穿透大面积透明区，又让细长花茎轻松好点中
      for (let dy = -2; dy <= 2; dy++) {
        const y = cy + dy;
        if (y < 0 || y >= S) continue;
        for (let dx = -2; dx <= 2; dx++) {
          const x = cx + dx;
          if (x < 0 || x >= S) continue;
          if (am.mask[y * S + x] > 32) return true;
        }
      }
      return false;
    }

    // 真像素级命中测试：自动穿透前层花材透明空白区域，点哪朵花瓣就精准选中哪枝！
    _hitTestStem(px, py) {
      const vr = this._getVaseRect();
      // 优先检测最上层花枝
      const sorted = [...this.stems].sort((a, b) => b.zLayer - a.zLayer);
      for (const s of sorted) {
        const tf = this._getStemTransform(s, vr, 0, false);
        // 把屏幕坐标逆变换回该花枝局部坐标系
        const dx = px - tf.pivotX;
        const dy = py - tf.pivotY;
        const cos = Math.cos(-tf.rot);
        const sin = Math.sin(-tf.rot);
        const invS = 1 / Math.max(0.25, tf.scale || 1);
        let lx = (dx * cos - dy * sin) * invS;
        const ly = (dx * sin + dy * cos) * invS;
        if (tf.flipX) lx = -lx;

        const maxPy = s.flowerId === 'willow' ? vr.bottomY - 12 : vr.mouthY + 14;
        if (py <= maxPy &&
            lx >= tf.drawX && lx <= tf.drawX + tf.stemW &&
            ly >= tf.drawY && ly <= tf.drawY + tf.stemH) {
          const u = (lx - tf.drawX) / tf.stemW;
          const v = (ly - tf.drawY) / tf.stemH;
          const fMeta = tf.fMeta;
          const aKey = (s.noLeaf && fMeta && fMeta.noLeafImg) ? ('fl_' + s.flowerId + '_noleaf') : ('fl_' + s.flowerId);
          if (this._isOpaqueAt(aKey, u, v)) {
            return s;
          }
        }
      }
      return null;
    }

    _bindPointer() {
      const getPos = (e) => {
        const r = this.canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };

      const updatePointerTracking = (p, pointerType) => {
        this._pointerScreen.x = p.x;
        this._pointerScreen.y = p.y;
        this._pointerScreen.inside = true;
        this._pointerScreen.isTouch = pointerType === 'touch';
        const nx = this.w > 0 ? Math.max(-1, Math.min(1, (p.x / this.w) * 2 - 1)) : 0;
        const ny = this.h > 0 ? Math.max(-1, Math.min(1, (p.y / this.h) * 2 - 1)) : 0;
        this._hoverLightTarget.x = nx;
        this._hoverLightTarget.y = ny;
      };

      this.canvas.addEventListener('pointerdown', (e) => {
        if (e.button === 2) return; // 右键留给快捷取回花枝
        const p = getPos(e);
        updatePointerTracking(p, e.pointerType);
        const wp = this.screenToWorld(p.x, p.y);
        const hit = this._hitTestStem(wp.x, wp.y);
        // In customer view the bouquet is in front of the stock shelves.
        if (!hit && !this.loupeEnabled && document.documentElement.dataset.view==='guest' && this.canvas.id==='atelier-canvas') {
          const shelf=document.querySelector('#studio-view.has-bouquet #wall-stock');
          if(shelf){
            for(const button of shelf.children){
              const bounds=button.getBoundingClientRect();
              if(e.clientX>=bounds.left && e.clientX<=bounds.right && e.clientY>=bounds.top && e.clientY<=bounds.bottom){
                button.click();return;
              }
            }
          }
        }
        if (hit) {
          this.selectStem(hit.uid);
          this.hoveredUid = hit.uid;
          this.draggingStem = hit;
          this._lastDragStem = hit;
          this.dragMoved = false;
          this.canvas.style.cursor = 'grabbing';
          this.dragStart = {
            x: wp.x, y: wp.y,
            origX: hit.xOffset,
            origLift: hit.yLift,
            origAngle: hit.angle
          };
          this._dragPrevWorld = { x: wp.x, y: wp.y, t: performance.now() };
          const phys = this._getPhysics();
          if (phys && typeof phys.setDraggedStem === 'function') {
            phys.setDraggedStem(this.stems, hit);
          }
          this.canvas.setPointerCapture && this.canvas.setPointerCapture(e.pointerId);
        } else if (this.loupeEnabled) {
          // 微距赏花镜模式下轻点空白处，可将镜头焦点优雅移向所点细节区域（兼顾移动端触控）
          this._updateLoupeFocusFromPoint(wp.x, wp.y);
        }
      });

      this.canvas.addEventListener('pointermove', (e) => {
        const p = getPos(e);
        updatePointerTracking(p, e.pointerType);
        const wp = this.screenToWorld(p.x, p.y);

        if (!this.draggingStem) {
          if (this.loupeEnabled && e.pointerType !== 'touch') {
            this._updateLoupeFocusFromPoint(wp.x, wp.y);
          }
          if (e.pointerType !== 'touch') {
            const hit = this._hitTestStem(wp.x, wp.y);
            this.hoveredUid = hit ? hit.uid : null;
            this.canvas.style.cursor = hit ? 'grab' : 'default';
          }
          return;
        }
        this.canvas.style.cursor = 'grabbing';
        const vr = this._getVaseRect();
        const dx = wp.x - this.dragStart.x;
        const dy = wp.y - this.dragStart.y;
        if (!this.dragMoved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
          this.dragMoved = true;
          if (this.cb.onBeforeDrag) this.cb.onBeforeDrag();
        }

        // 水平拖拽严格锁定在瓶口内径 ±65% 范围 + 优雅倾角；上下拖拽微调伸出高度但绝不拔出瓶口！
        this.draggingStem.xOffset = Math.max(-0.65, Math.min(0.65, this.dragStart.origX + dx / Math.max(24, vr.mouthHalfW * 1.8)));
        this.draggingStem.angle = Math.max(-0.46, Math.min(0.46, this.dragStart.origAngle + dx * 0.0020));
        this.draggingStem.yLift = Math.max(-0.10, Math.min(0.09, this.dragStart.origLift - dy / (vr.vh * 1.25)));

        // 计算拖拽瞬时速度并触发邻近花枝的柔顺拂动避让物理
        const now = performance.now();
        if (this._dragPrevWorld) {
          const dtSec = Math.max(0.008, Math.min(0.08, (now - this._dragPrevWorld.t) / 1000));
          const vx = (wp.x - this._dragPrevWorld.x) / dtSec;
          const vy = (wp.y - this._dragPrevWorld.y) / dtSec;
          const phys = this._getPhysics();
          if (phys && typeof phys.impulseDragBrush === 'function') {
            phys.impulseDragBrush(this.stems, this.draggingStem, vx, vy);
          }
        }
        this._dragPrevWorld = { x: wp.x, y: wp.y, t: now };
      });

      const endDrag = (e) => {
        if (this.draggingStem) {
          const moved = this.dragMoved;
          const released = this.draggingStem;
          const xOff = released.xOffset || 0;
          this.draggingStem = null;
          this.dragMoved = false;
          this._dragPrevWorld = null;
          const phys = this._getPhysics();
          if (phys) {
            if (typeof phys.setDraggedStem === 'function') phys.setDraggedStem(this.stems, null);
            if (moved && typeof phys.impulseDeleaf === 'function') {
              phys.impulseDeleaf(this.stems, released, xOff >= 0 ? 1 : -1);
            }
          }
          if (moved) {
            this._triggerVesselBounce(0.24, xOff * 0.28);
          }
        }
        if (e && e.type === 'pointerup' && e.pointerType !== 'touch') {
          const p = getPos(e);
          const wp = this.screenToWorld(p.x, p.y);
          const hit = this._hitTestStem(wp.x, wp.y);
          this.hoveredUid = hit ? hit.uid : null;
          this.canvas.style.cursor = hit ? 'grab' : 'default';
        } else {
          this.hoveredUid = null;
          this.canvas.style.cursor = 'default';
        }
      };
      this.canvas.addEventListener('pointerup', endDrag);
      this.canvas.addEventListener('pointercancel', endDrag);
      this.canvas.addEventListener('pointerleave', () => {
        this._pointerScreen.inside = false;
        this._hoverLightTarget.x = 0;
        this._hoverLightTarget.y = 0;
        if (!this.draggingStem) {
          this.hoveredUid = null;
          this.canvas.style.cursor = 'default';
          if (this.loupeEnabled) {
            const def = this._getBouquetFocalPoint(this.w, this.h);
            this.loupeFocusX = def.x;
            this.loupeFocusY = def.y;
          }
        }
      });

      // 右键直接把指向的那枝花取回库存
      this.canvas.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        const p = getPos(e);
        const wp = this.screenToWorld(p.x, p.y);
        const hit = this._hitTestStem(wp.x, wp.y);
        if (hit && this.cb.onQuickRemove) {
          this.cb.onQuickRemove(hit.uid);
        }
      });
    }

    // 将底图 workbench_bg.jpg 中真实马灯与拱形木窗坐标映射到当前画布（自适应桌面横屏、手机竖屏与方形明信片）
    _getBgAnchors(w, h) {
      const bg = this.images.wb;
      let lanternX = w * 0.345;
      let lanternY = h * 0.295;
      let winX = w * 0.635;
      let winY = h * 0.36;
      if (bg && bg.complete && bg.naturalWidth > 0) {
        const scale = Math.max(w / bg.naturalWidth, h / bg.naturalHeight);
        const dw = bg.naturalWidth * scale;
        const dh = bg.naturalHeight * scale;
        const ox = (w - dw) * 0.5;
        const oy = (h - dh) * 0.5;
        lanternX = ox + dw * 0.348;
        lanternY = oy + dh * 0.295;
        winX = ox + dw * 0.625;
        winY = oy + dh * 0.37;
      }
      return {
        lanternX: Math.max(w * 0.14, Math.min(w * 0.42, lanternX)),
        lanternY: Math.max(h * 0.15, Math.min(h * 0.36, lanternY)),
        winX: Math.max(w * 0.56, Math.min(w * 0.86, winX)),
        winY: Math.max(h * 0.16, Math.min(h * 0.42, winY))
      };
    }

    // 三时段光影物理参数配置（统一驱动花枝轮廓光、后景压暗、瓶口接触影、桌面投影与容器釉面高光）
    _getLightingProfile(lm) {
      if (lm === 'lantern') {
        return {
          lightSide: -1, // 左侧暖灯主光
          rimColor: 'rgba(255, 200, 96, 0.62)',
          rimOx: -3.6,
          rimOy: -2.4,
          rimBlur: 10,
          castColor: 'rgba(38, 15, 4, 0.27)',
          castOx: 2.6,
          castOy: 3.4,
          castBlur: 5.5,
          tableCastColor: 'rgba(36, 14, 4, 0.36)',
          tableAoColor: 'rgba(28, 11, 3, 0.54)',
          mouthShadowColor: 'rgba(26, 11, 4, 0.32)',
          mouthGlassShadow: 'rgba(38, 30, 18, 0.18)',
          glazeColor: 'rgba(255, 224, 150, 0.34)',
          glazeRim: 'rgba(255, 206, 112, 0.28)',
          causticColor: 'rgba(255, 218, 138, 0.14)',
          vesselFilter: 'brightness(0.96) sepia(0.11) saturate(1.07)',
          stemBaseBright: 0.95,
          stemSepia: 0.13,
          stemSat: 1.09,
          stemContrast: 1.01
        };
      }
      if (lm === 'starlight') {
        return {
          lightSide: 1, // 右上冷月光
          rimColor: 'rgba(202, 218, 255, 0.64)',
          rimOx: 3.4,
          rimOy: -2.8,
          rimBlur: 10,
          castColor: 'rgba(14, 16, 44, 0.30)',
          castOx: -2.3,
          castOy: 3.2,
          castBlur: 5.5,
          tableCastColor: 'rgba(12, 14, 40, 0.38)',
          tableAoColor: 'rgba(10, 12, 34, 0.58)',
          mouthShadowColor: 'rgba(12, 14, 38, 0.34)',
          mouthGlassShadow: 'rgba(20, 32, 56, 0.20)',
          glazeColor: 'rgba(218, 232, 255, 0.30)',
          glazeRim: 'rgba(196, 216, 255, 0.28)',
          causticColor: 'rgba(188, 218, 255, 0.13)',
          vesselFilter: 'brightness(0.88) saturate(0.86) contrast(1.03)',
          stemBaseBright: 0.87,
          stemSepia: 0,
          stemSat: 0.85,
          stemContrast: 1.04
        };
      }
      // 默认 morning：右上拱窗和煦晨光
      return {
        lightSide: 1,
        rimColor: 'rgba(255, 240, 188, 0.48)',
        rimOx: 3.0,
        rimOy: -2.4,
        rimBlur: 8.5,
        castColor: 'rgba(46, 26, 10, 0.19)',
        castOx: -2.0,
        castOy: 3.1,
        castBlur: 4.5,
        tableCastColor: 'rgba(52, 28, 10, 0.25)',
        tableAoColor: 'rgba(34, 18, 8, 0.50)',
        mouthShadowColor: 'rgba(32, 18, 8, 0.25)',
        mouthGlassShadow: 'rgba(26, 54, 52, 0.15)',
        glazeColor: 'rgba(255, 250, 232, 0.30)',
        glazeRim: 'rgba(255, 240, 198, 0.24)',
        causticColor: 'rgba(184, 240, 230, 0.14)',
        vesselFilter: 'brightness(1.01)',
        stemBaseBright: 1.01,
        stemSepia: 0,
        stemSat: 1.0,
        stemContrast: 1.0
      };
    }

    _buildStemFilter(profile, rearDepth, boost = 0) {
      const b = Math.max(0.74, profile.stemBaseBright * (1 - rearDepth * 0.115) + boost);
      const sat = Math.max(0.72, profile.stemSat * (1 - rearDepth * 0.08));
      let f = `brightness(${b.toFixed(3)}) saturate(${sat.toFixed(3)})`;
      if (profile.stemSepia > 0.001) f += ` sepia(${profile.stemSepia.toFixed(2)})`;
      if (Math.abs(profile.stemContrast - 1) > 0.005) f += ` contrast(${profile.stemContrast.toFixed(2)})`;
      return f;
    }

    // 电影级三时段时光光影底景（晨光窗棂光柱 / 摇曳琥珀暖灯锥 / 靛蓝暮霭银月光束与微星）
    _drawAtmosphereBackdrop(ctx, w, h, animT, lm) {
      const anchors = this._getBgAnchors(w, h);
      const beamShift = Math.sin(animT * 0.42) * 14;

      ctx.save();
      if (lm === 'lantern') {
        // 1. 深暖焦糖夜色柔焦暗角
        const vig = ctx.createRadialGradient(w * 0.48, h * 0.48, w * 0.12, w * 0.5, h * 0.5, w * 0.72);
        vig.addColorStop(0, 'rgba(255, 206, 114, 0.14)');
        vig.addColorStop(0.48, 'rgba(116, 52, 12, 0.20)');
        vig.addColorStop(1, 'rgba(26, 10, 3, 0.52)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);

        // 2. 真实悬吊马灯摇曳琥珀光锥 + 柔润灯芯微颤
        const swayAng = Math.sin(animT * 0.76) * 0.032 + Math.sin(animT * 1.85) * 0.007;
        const flicker = 0.94 + 0.06 * Math.sin(animT * 3.8) * Math.cos(animT * 2.3);
        const lx = anchors.lanternX;
        const ly = anchors.lanternY;

        ctx.save();
        ctx.translate(lx, ly - h * 0.05);
        ctx.rotate(swayAng);
        const coneLen = h * 0.94;
        const coneTopW = Math.max(18, w * 0.03);
        const coneBotW = Math.max(w * 0.42, h * 0.46);
        const coneGrad = ctx.createLinearGradient(0, 0, w * 0.12, coneLen);
        coneGrad.addColorStop(0, `rgba(255, 232, 152, ${(0.28 * flicker).toFixed(3)})`);
        coneGrad.addColorStop(0.32, `rgba(255, 194, 88, ${(0.17 * flicker).toFixed(3)})`);
        coneGrad.addColorStop(0.72, `rgba(255, 162, 54, ${(0.08 * flicker).toFixed(3)})`);
        coneGrad.addColorStop(1, 'rgba(255, 148, 42, 0)');
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(-coneTopW, 0);
        ctx.lineTo(coneTopW, 0);
        ctx.lineTo(coneBotW * 0.84, coneLen);
        ctx.lineTo(-coneBotW * 0.46, coneLen);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // 马灯灯罩暖金核心光晕
        const lampCore = ctx.createRadialGradient(lx, ly, 4, lx + beamShift * 0.25, ly + h * 0.04, w * 0.36);
        lampCore.addColorStop(0, `rgba(255, 242, 180, ${(0.44 * flicker).toFixed(3)})`);
        lampCore.addColorStop(0.28, `rgba(255, 202, 98, ${(0.22 * flicker).toFixed(3)})`);
        lampCore.addColorStop(0.65, `rgba(255, 164, 58, ${(0.08 * flicker).toFixed(3)})`);
        lampCore.addColorStop(1, 'rgba(255, 164, 58, 0)');
        ctx.fillStyle = lampCore;
        ctx.fillRect(0, 0, w, h);

        // 原木桌面的温暖琥珀反射光池
        const tablePool = ctx.createRadialGradient(w * 0.50, h * 0.84, w * 0.04, w * 0.50, h * 0.84, w * 0.44);
        tablePool.addColorStop(0, `rgba(255, 198, 96, ${(0.16 * flicker).toFixed(3)})`);
        tablePool.addColorStop(0.6, 'rgba(255, 162, 58, 0.05)');
        tablePool.addColorStop(1, 'rgba(255, 162, 58, 0)');
        ctx.fillStyle = tablePool;
        ctx.fillRect(0, h * 0.64, w, h * 0.36);
      } else if (lm === 'starlight') {
        // 1. 梦幻靛蓝暮霭渐变
        const nightTint = ctx.createLinearGradient(0, 0, 0, h);
        nightTint.addColorStop(0, 'rgba(15, 21, 56, 0.52)');
        nightTint.addColorStop(0.54, 'rgba(30, 35, 78, 0.35)');
        nightTint.addColorStop(1, 'rgba(13, 15, 38, 0.54)');
        ctx.fillStyle = nightTint;
        ctx.fillRect(0, 0, w, h);

        // 花束中心微透蓝紫呼吸微光（衬出花朵清透质感）
        const centerLift = ctx.createRadialGradient(w * 0.5, h * 0.52, w * 0.05, w * 0.5, h * 0.52, w * 0.45);
        centerLift.addColorStop(0, 'rgba(182, 196, 255, 0.11)');
        centerLift.addColorStop(0.65, 'rgba(148, 166, 232, 0.03)');
        centerLift.addColorStop(1, 'rgba(148, 166, 232, 0)');
        ctx.fillStyle = centerLift;
        ctx.fillRect(0, 0, w, h);

        // 2. 拱窗斜洒银紫冷月光束（双层羽化月瀑）
        const wx = anchors.winX + beamShift * 0.6;
        const wy = Math.min(anchors.winY, h * 0.24);
        for (let b = 0; b < 2; b++) {
          const offsetX = b === 0 ? 0 : w * 0.075;
          const bwTop = w * (b === 0 ? 0.13 : 0.08);
          const bwBot = w * (b === 0 ? 0.34 : 0.22);
          const slant = -w * 0.26;
          const mg = ctx.createLinearGradient(wx + offsetX, 0, wx + offsetX + slant, h * 0.92);
          mg.addColorStop(0, `rgba(218, 228, 255, ${(b === 0 ? 0.21 : 0.13).toFixed(3)})`);
          mg.addColorStop(0.48, `rgba(184, 200, 255, ${(b === 0 ? 0.10 : 0.06).toFixed(3)})`);
          mg.addColorStop(1, 'rgba(168, 184, 248, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.moveTo(wx + offsetX - bwTop * 0.5, 0);
          ctx.lineTo(wx + offsetX + bwTop * 0.5, 0);
          ctx.lineTo(wx + offsetX + slant + bwBot * 0.5, h * 0.94);
          ctx.lineTo(wx + offsetX + slant - bwBot * 0.5, h * 0.94);
          ctx.closePath();
          ctx.fill();
        }

        // 拱窗柔雾月晕
        const moonGlow = ctx.createRadialGradient(wx, wy, 12, wx - w * 0.05, wy + h * 0.08, w * 0.44);
        moonGlow.addColorStop(0, 'rgba(218, 230, 255, 0.30)');
        moonGlow.addColorStop(0.5, 'rgba(174, 192, 250, 0.11)');
        moonGlow.addColorStop(1, 'rgba(174, 192, 250, 0)');
        ctx.fillStyle = moonGlow;
        ctx.fillRect(0, 0, w, h);

        // 3. 上空屋檐微闪星尘点
        for (let i = 0; i < this.stars.length; i++) {
          const st = this.stars[i];
          const tw = 0.28 + 0.72 * Math.pow(0.5 + 0.5 * Math.sin(animT * 2.1 + st.phase), 1.6);
          const sx = st.x * w;
          const sy = st.y * h;
          ctx.save();
          ctx.globalAlpha = tw * 0.72;
          ctx.fillStyle = i % 3 === 0 ? '#fff4d4' : '#dce8ff';
          if (st.isCross) {
            this._drawStar4(ctx, sx, sy, st.r * 2.3, animT * 0.25 + st.phase);
          } else {
            ctx.beginPath();
            ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      } else {
        // 晨光窗影：右上拱窗柔和斜射晨光束 + 暖金空气漫射
        const wx = anchors.winX + beamShift * 0.55;
        const wy = anchors.winY;

        // 3 缕轻盈斜射日光柱（随时间极轻柔微移，透出阳光穿过窗棂的通透感）
        const raySpecs = [
          { off: -w * 0.05, topW: w * 0.09, botW: w * 0.22, alpha: 0.135, slant: -w * 0.24 },
          { off: w * 0.05, topW: w * 0.11, botW: w * 0.26, alpha: 0.115, slant: -w * 0.27 },
          { off: w * 0.14, topW: w * 0.07, botW: w * 0.18, alpha: 0.085, slant: -w * 0.23 }
        ];
        for (let i = 0; i < raySpecs.length; i++) {
          const rs = raySpecs[i];
          const drift = Math.sin(animT * 0.34 + i * 1.45) * 9;
          const x0 = wx + rs.off + drift;
          const rg = ctx.createLinearGradient(x0, 0, x0 + rs.slant, h * 0.90);
          rg.addColorStop(0, `rgba(255, 246, 208, ${(rs.alpha * 1.15).toFixed(3)})`);
          rg.addColorStop(0.45, `rgba(255, 236, 182, ${(rs.alpha * 0.72).toFixed(3)})`);
          rg.addColorStop(0.82, `rgba(255, 224, 156, ${(rs.alpha * 0.22).toFixed(3)})`);
          rg.addColorStop(1, 'rgba(255, 224, 156, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.moveTo(x0 - rs.topW * 0.5, 0);
          ctx.lineTo(x0 + rs.topW * 0.5, 0);
          ctx.lineTo(x0 + rs.slant + rs.botW * 0.5, h * 0.92);
          ctx.lineTo(x0 + rs.slant - rs.botW * 0.5, h * 0.92);
          ctx.closePath();
          ctx.fill();
        }

        // 拱窗暖阳漫射光晕
        const glow = ctx.createRadialGradient(wx, wy * 0.78, 16, wx - w * 0.06, wy, w * 0.48);
        glow.addColorStop(0, 'rgba(255, 242, 194, 0.22)');
        glow.addColorStop(0.52, 'rgba(255, 226, 160, 0.08)');
        glow.addColorStop(1, 'rgba(255, 224, 158, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);

        // 极轻柔的四角琥珀柔框，让视觉聚焦在原木花台中央
        const softFrame = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.28, w * 0.5, h * 0.5, w * 0.76);
        softFrame.addColorStop(0, 'rgba(255, 240, 200, 0)');
        softFrame.addColorStop(1, 'rgba(84, 48, 18, 0.14)');
        ctx.fillStyle = softFrame;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
    }

    // 漂浮金色微尘 / 暖灯柔焦散景光斑 / 带柔和淡尾迹的星夜萤火虫（支持 back/front 双景深层与画质分级）
    _drawAtmosphericMotes(ctx, w, h, animT, lm, layer = 'back') {
      const isFront = layer === 'front';
      const moteCap = this._getQualitySpec().moteCap;
      ctx.save();
      let drawn = 0;
      const limit = isFront ? Math.max(2, Math.round(moteCap * 0.18)) : moteCap;
      for (let i = 0; i < this.motes.length; i++) {
        const m = this.motes[i];
        if (m.layer !== layer) continue;
        if (drawn >= limit) break;
        drawn++;

        if (lm === 'starlight') {
          // 萤火虫有机曲线飞行坐标（解析函数，实时与明信片定格均带柔美淡尾迹）
          const posAt = (t) => ({
            x: (m.x + Math.sin(t * m.orbitFreq + m.phase) * m.orbitAmp + Math.cos(t * 0.23 + m.phase * 1.7) * 0.012) * w,
            y: (((m.y - t * m.speed * 0.22) % 0.78 + 0.78) % 0.78 + Math.sin(t * (m.orbitFreq * 1.35) + m.phase * 0.6) * 0.014) * h
          });
          const head = posAt(animT);
          const pulse = 0.42 + 0.58 * Math.pow(0.5 + 0.5 * Math.sin(animT * 2.7 + m.phase), 1.3);
          const ffR = m.r * (isFront ? 1.35 : 1.12) * (0.95 + 0.45 * pulse);

          // 柔和渐淡星光尾迹（5 段回溯轨迹）
          const trailSteps = 5;
          let prev = head;
          for (let s = 1; s <= trailSteps; s++) {
            const pt = posAt(animT - s * 0.085);
            // 防止顶部回卷跨越整屏产生长直线
            if (Math.abs(pt.y - prev.y) > h * 0.2) break;
            const frac = 1 - s / (trailSteps + 1);
            ctx.strokeStyle = `rgba(196, 232, 255, ${(0.28 * pulse * frac * frac).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.8, ffR * 0.95 * frac);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y);
            ctx.lineTo(pt.x, pt.y);
            ctx.stroke();
            prev = pt;
          }

          // 萤火虫核心暖金辉光 + 银青外晕
          const fg = ctx.createRadialGradient(head.x, head.y, 0.3, head.x, head.y, ffR * 3.1);
          fg.addColorStop(0, `rgba(255, 250, 206, ${(0.92 * pulse).toFixed(3)})`);
          fg.addColorStop(0.35, `rgba(218, 246, 212, ${(0.48 * pulse).toFixed(3)})`);
          fg.addColorStop(0.7, `rgba(176, 214, 255, ${(0.18 * pulse).toFixed(3)})`);
          fg.addColorStop(1, 'rgba(176, 214, 255, 0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(head.x, head.y, ffR * 3.1, 0, Math.PI * 2);
          ctx.fill();
        } else if (lm === 'lantern') {
          const mx = (m.x + Math.sin(animT * 0.36 + m.phase) * 0.020) * w;
          const my = (((m.y - animT * m.speed * 0.24) % 0.80 + 0.80) % 0.80) * h;
          const pulse = 0.52 + 0.48 * Math.sin(animT * 1.75 + m.phase);
          const isLargeBokeh = m.bokehTier === 0 || isFront;
          const br = m.r * (isLargeBokeh ? (isFront ? 3.2 : 2.6) : (1.35 + m.bokehTier * 0.45));
          const bg2 = ctx.createRadialGradient(mx, my, br * 0.12, mx, my, br * 2.1);
          bg2.addColorStop(0, `rgba(255, 236, 170, ${(0.56 * m.alpha * pulse).toFixed(3)})`);
          bg2.addColorStop(0.58, `rgba(255, 198, 96, ${(0.24 * m.alpha * pulse).toFixed(3)})`);
          bg2.addColorStop(1, 'rgba(255, 174, 62, 0)');
          ctx.fillStyle = bg2;
          ctx.beginPath();
          ctx.arc(mx, my, br * 2.1, 0, Math.PI * 2);
          ctx.fill();

          // 较大的柔焦散景圆加一圈极柔和的暖金边缘光环（电影镜头散景质感）
          if (isLargeBokeh && br > 4.2) {
            ctx.strokeStyle = `rgba(255, 234, 168, ${(0.24 * m.alpha * pulse).toFixed(3)})`;
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.arc(mx, my, br * 1.25, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else {
          // 晨光金色浮尘：穿过右上斜射日光带时额外晶莹闪烁
          const mx = (m.x + Math.sin(animT * 0.42 + m.phase) * 0.018) * w;
          const my = (((m.y - animT * m.speed * 0.24) % 0.78 + 0.78) % 0.78) * h;
          const inSunZone = Math.max(0, 1 - Math.abs((mx / w) - (0.68 - (my / h) * 0.26)) * 3.1);
          const pulse = (0.48 + 0.52 * Math.sin(animT * 2.0 + m.phase)) * (1 + inSunZone * 0.55);
          const dustAlpha = Math.min(0.92, m.alpha * pulse * (isFront ? 0.78 : 1.0));
          const dr = m.r * (1 + inSunZone * 0.25);

          if (dr > 2.0 || inSunZone > 0.35) {
            const dg = ctx.createRadialGradient(mx, my, 0.3, mx, my, dr * 2.6);
            dg.addColorStop(0, `rgba(255, 248, 214, ${dustAlpha.toFixed(3)})`);
            dg.addColorStop(0.45, `rgba(255, 232, 166, ${(dustAlpha * 0.38).toFixed(3)})`);
            dg.addColorStop(1, 'rgba(255, 232, 166, 0)');
            ctx.fillStyle = dg;
            ctx.beginPath();
            ctx.arc(mx, my, dr * 2.6, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = `rgba(255, 244, 204, ${dustAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(mx, my, dr, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.restore();
    }

    // 立体多层原木桌面接触阴影与环境遮蔽（随三时段光影与鼠标悬停微调角度/柔度 + 陶瓷与玻璃桌面焦散）
    _drawTabletopShadow(ctx, vr, lm, squashScale = 1, allowHoverShift = true) {
      const prof = this._getLightingProfile(lm);
      const isPitcher = vr.vMeta.id === 'pitcher';
      const isWrap = vr.vMeta.kind === 'wrap';
      const baseCx = vr.vx + vr.vw * (isPitcher ? 0.43 : 0.50);
      const baseCy = vr.bottomY - 2;

      // 三时段差异化投影长度、角度与柔散度
      const moodShadow = lm === 'lantern'
        ? { reach: 0.13, spreadX: 0.72, spreadY: 0.106, tilt: 0.045, ambientA: 0.18, coreScale: 0.96 }
        : (lm === 'starlight'
          ? { reach: 0.19, spreadX: 0.70, spreadY: 0.094, tilt: -0.055, ambientA: 0.22, coreScale: 1.04 }
          : { reach: 0.17, spreadX: 0.64, spreadY: 0.086, tilt: -0.042, ambientA: 0.14, coreScale: 1.0 });

      const hoverX = allowHoverShift ? (this._hoverLightBias.x || 0) : 0;
      const hoverY = allowHoverShift ? (this._hoverLightBias.y || 0) : 0;
      const castDir = -prof.lightSide; // 阴影落向背光侧
      const castShiftX = castDir * vr.vw * moodShadow.reach - hoverX * vr.vw * 0.046;
      const castShiftY = 1 + hoverY * vr.vh * 0.012;
      const castCx = baseCx + castShiftX;
      const castCy = baseCy + castShiftY;
      const penumbraBreath = 1 + Math.abs(hoverX) * 0.035;

      ctx.save();
      // 1. 最外层大范围柔和桌面环境光遮蔽漫影（增强原木台面的体积纵深）
      const ambRx = vr.vw * (moodShadow.spreadX * 1.24) * squashScale * penumbraBreath;
      const ambRy = vr.vh * (moodShadow.spreadY * 1.38);
      const ambGrad = ctx.createRadialGradient(castCx, castCy + 2, ambRx * 0.12, castCx, castCy + 2, ambRx);
      const ambBase = lm === 'starlight'
        ? `rgba(8, 10, 32, ${moodShadow.ambientA.toFixed(3)})`
        : (lm === 'lantern'
          ? `rgba(42, 16, 4, ${moodShadow.ambientA.toFixed(3)})`
          : `rgba(58, 34, 14, ${moodShadow.ambientA.toFixed(3)})`);
      ambGrad.addColorStop(0, ambBase);
      ambGrad.addColorStop(0.55, ambBase.replace(/[\d.]+\)$/, (moodShadow.ambientA * 0.35).toFixed(3) + ')'));
      ambGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = ambGrad;
      ctx.beginPath();
      ctx.ellipse(castCx, castCy + 2, ambRx, ambRy, moodShadow.tilt - hoverX * 0.03, 0, Math.PI * 2);
      ctx.fill();

      // 2. 柔和定向桌面投射主影（晨光斜长清晰 / 暖灯近距柔金 / 星夜靛蓝丝绒）
      const castRx = vr.vw * moodShadow.spreadX * squashScale * penumbraBreath;
      const castRy = vr.vh * moodShadow.spreadY;
      const castGrad = ctx.createRadialGradient(
        castCx, castCy, vr.vw * 0.06,
        castCx, castCy + 1, castRx
      );
      castGrad.addColorStop(0, prof.tableCastColor);
      castGrad.addColorStop(0.56, prof.tableCastColor.replace(/[\d.]+\)$/, '0.13)'));
      castGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = castGrad;
      ctx.beginPath();
      ctx.ellipse(castCx, castCy, castRx, castRy, moodShadow.tilt - hoverX * 0.025, 0, Math.PI * 2);
      ctx.fill();

      // 3. 紧贴粘土底足的深实接触遮蔽环（彻底消除悬浮感）
      const aoRx = vr.vw * (isWrap ? 0.36 : (vr.vMeta.id === 'celadon' ? 0.36 : 0.44)) * squashScale * moodShadow.coreScale;
      const aoGrad = ctx.createRadialGradient(baseCx, baseCy - 1, aoRx * 0.12, baseCx, baseCy, aoRx);
      aoGrad.addColorStop(0, prof.tableAoColor);
      aoGrad.addColorStop(0.62, prof.tableCastColor);
      aoGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aoGrad;
      ctx.beginPath();
      ctx.ellipse(baseCx, baseCy - 1, aoRx, vr.vh * 0.045, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3.5 最贴底的窄幅接触咬合暗线，赋予手工粘土厚实落桌质感
      const lipRx = aoRx * 0.72;
      const lipCol = lm === 'starlight' ? 'rgba(6, 8, 26, 0.44)' : 'rgba(22, 10, 4, 0.38)';
      ctx.fillStyle = lipCol;
      ctx.beginPath();
      ctx.ellipse(baseCx, baseCy - 1.5, lipRx, vr.vh * 0.018, 0, 0, Math.PI * 2);
      ctx.fill();

      // 4. 玻璃折射焦散 / 暖灯与晨光釉面陶瓷桌面微反光
      if (vr.vMeta.translucent && !isWrap) {
        const cX = baseCx + castDir * vr.vw * 0.30 - hoverX * vr.vw * 0.05;
        const cY = baseCy + vr.vh * 0.015;
        const cg = ctx.createRadialGradient(cX, cY, 2, cX, cY, vr.vw * 0.36);
        cg.addColorStop(0, prof.causticColor.replace(/[\d.]+\)$/, '0.24)'));
        cg.addColorStop(0.55, prof.causticColor);
        cg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(cX, cY, vr.vw * 0.36, vr.vh * 0.052, castDir * 0.08 - hoverX * 0.04, 0, Math.PI * 2);
        ctx.fill();

        // 玻璃内透光斑核心细弧
        ctx.fillStyle = lm === 'starlight' ? 'rgba(218, 236, 255, 0.16)' : 'rgba(232, 255, 250, 0.20)';
        ctx.beginPath();
        ctx.ellipse(cX + castDir * vr.vw * 0.04, cY, vr.vw * 0.15, vr.vh * 0.020, castDir * 0.06, 0, Math.PI * 2);
        ctx.fill();
      } else if (!isWrap && (lm === 'lantern' || lm === 'morning')) {
        // 陶瓷釉面落在受光侧原木桌沿的一抹温润漫反射光池
        const bX = baseCx + prof.lightSide * vr.vw * 0.24 - hoverX * vr.vw * 0.03;
        const bY = baseCy + vr.vh * 0.014;
        const bounceTint = lm === 'lantern' ? 'rgba(255, 212, 126, 0.14)' : 'rgba(255, 244, 206, 0.11)';
        const bg = ctx.createRadialGradient(bX, bY, 2, bX, bY, vr.vw * 0.28);
        bg.addColorStop(0, bounceTint);
        bg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(bX, bY, vr.vw * 0.28, vr.vh * 0.040, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 瓶口/花壳折纸口处的花茎接触遮蔽影（绘制在全部花茎之后、花瓶前唇之前，令花茎仿佛真正沉入容器口内）
    _drawMouthContactShadow(ctx, vr, ordered, lm, elapsed = 0, allowLiveMotion = true) {
      if (vr.vMeta.plush || !ordered || ordered.length === 0) return;
      const prof = this._getLightingProfile(lm);
      const isWrap = vr.vMeta.kind === 'wrap';
      const cxMouth = vr.vx + vr.vw * 0.5;
      const shadowCol = vr.vMeta.translucent ? prof.mouthGlassShadow : prof.mouthShadowColor;
      const innerDepth = isWrap ? vr.vh * 0.24 : vr.vh * 0.20;

      ctx.save();
      const topGuard = vr.vh * (isWrap ? 0.030 : 0.015);
      ctx.beginPath();
      ctx.rect(
        cxMouth - vr.mouthHalfW * (isWrap ? 1.40 : 1.04),
        vr.mouthY - topGuard,
        vr.mouthHalfW * (isWrap ? 2.80 : 2.08),
        innerDepth + topGuard
      );
      ctx.clip();

      // 每枝花入瓶口处的局部接触暗影
      const stemBaseY = vr.mouthY + vr.vh * (isWrap ? 0.012 : 0.016);
      for (const s of ordered) {
        const tf = this._getStemTransform(s, vr, elapsed, allowLiveMotion);
        const rx = Math.max(8, Math.min(vr.mouthHalfW * 0.48, tf.stemW * 0.13));
        const ry = vr.vh * (isWrap ? 0.048 : 0.032);
        const sg = ctx.createRadialGradient(tf.pivotX, stemBaseY, 1, tf.pivotX, stemBaseY, rx);
        sg.addColorStop(0, shadowCol);
        sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.ellipse(tf.pivotX, stemBaseY, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 整体瓶口/纸袋内沿柔和环状遮蔽
      const bandRx = vr.mouthHalfW * (isWrap ? 1.22 : 0.94);
      const bandRy = vr.vh * (isWrap ? 0.056 : 0.034);
      const bandY = vr.mouthY + vr.vh * (isWrap ? 0.018 : 0.020);
      const bg = ctx.createRadialGradient(cxMouth, bandY, bandRx * 0.18, cxMouth, bandY, bandRx);
      bg.addColorStop(0, shadowCol);
      bg.addColorStop(0.7, shadowCol.replace(/[\d.]+\)$/, '0.10)'));
      bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(cxMouth, bandY, bandRx, bandRy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 像素级轮廓遮罩的容器表面釉面高光、次表面暖光与焦散边光（精准贴合容器廓形，绝不溢出透明背景）
    _drawVesselGlazeSheen(ctx, vr, vaseFrontIm, lm, animT = 0, allowHoverShift = true) {
      if (vr.vMeta.plush) return;
      if (!vaseFrontIm || !vaseFrontIm.complete || !vaseFrontIm.naturalWidth) return;
      try {
        const fctx = this._ensureFxCanvas();
        const S = 256;
        const prof = this._getLightingProfile(lm);
        const isWrap = vr.vMeta.kind === 'wrap';
        const isGlass = Boolean(vr.vMeta.translucent);
        const id = vr.vMeta.id;
        const side = prof.lightSide; // +1 右侧来光（晨光/月光），-1 左侧来光（暖灯）
        const bodyCenterX = id === 'pitcher' ? 0.42 : 0.50;
        const hoverShift = allowHoverShift ? (this._hoverLightBias.x || 0) * 0.042 : 0;
        const shimmer = Math.sin(animT * 1.15) * 0.014 + hoverShift;

        fctx.save();
        fctx.globalCompositeOperation = 'source-over';
        fctx.clearRect(0, 0, S, S);

        if (isWrap) {
          // 哑光手工包装纸：柔和方向受光面柔晕，保持高级纸艺哑光质感
          const lx = S * (0.5 + side * 0.24 + hoverShift * 0.6);
          const wg = fctx.createRadialGradient(lx, S * 0.44, S * 0.05, lx, S * 0.48, S * 0.48);
          wg.addColorStop(0, prof.glazeRim.replace(/[\d.]+\)$/, '0.18)'));
          wg.addColorStop(0.6, prof.glazeRim.replace(/[\d.]+\)$/, '0.07)'));
          wg.addColorStop(1, 'rgba(255, 255, 255, 0)');
          fctx.fillStyle = wg;
          fctx.fillRect(0, 0, S, S);
        } else if (isGlass) {
          // 海盐磨砂玻璃瓶：两侧背光折射轮廓 + 受光肩部漫反射柔条 + 瓶身焦散弧 + 瓶口玻璃环亮光
          const hiX = S * (0.50 + side * 0.22 + shimmer);
          const gg = fctx.createRadialGradient(hiX, S * 0.50, S * 0.02, hiX, S * 0.52, S * 0.34);
          gg.addColorStop(0, prof.glazeColor.replace(/[\d.]+\)$/, '0.42)'));
          gg.addColorStop(0.45, prof.glazeRim.replace(/[\d.]+\)$/, '0.18)'));
          gg.addColorStop(1, 'rgba(255, 255, 255, 0)');
          fctx.fillStyle = gg;
          fctx.beginPath();
          fctx.ellipse(hiX, S * 0.52, S * 0.14, S * 0.30, side * -0.18, 0, Math.PI * 2);
          fctx.fill();

          // 对侧磨砂玻璃内折射微弱边缘光（焦散回弹）
          const oppX = S * (0.50 - side * 0.33 - shimmer * 0.45);
          const og = fctx.createRadialGradient(oppX, S * 0.58, S * 0.02, oppX, S * 0.58, S * 0.24);
          og.addColorStop(0, prof.glazeRim.replace(/[\d.]+\)$/, '0.28)'));
          og.addColorStop(1, 'rgba(255, 255, 255, 0)');
          fctx.fillStyle = og;
          fctx.fillRect(0, 0, S, S);

          // 玻璃厚唇月牙高光
          const lipG = fctx.createLinearGradient(S * 0.28, S * 0.04, S * 0.72, S * 0.14);
          lipG.addColorStop(0, 'rgba(255, 255, 255, 0)');
          lipG.addColorStop(Math.max(0.15, Math.min(0.85, 0.5 + side * 0.18 + hoverShift)), 'rgba(255, 255, 250, 0.48)');
          lipG.addColorStop(1, 'rgba(255, 255, 255, 0)');
          fctx.fillStyle = lipG;
          fctx.fillRect(S * 0.22, S * 0.03, S * 0.56, S * 0.12);
        } else {
          // 温润陶瓷/釉面花瓶（青玉冰裂瓷、奶油红陶双拼、浮雕金边壶）
          const hiX = S * (bodyCenterX + side * (id === 'pitcher' ? 0.15 : 0.21) + shimmer);
          const hiY = S * (id === 'terracotta' ? 0.36 : 0.46);
          const hiRy = S * (id === 'terracotta' ? 0.18 : 0.28);
          const hiRx = S * (id === 'celadon' ? 0.12 : 0.14);

          const cg = fctx.createRadialGradient(hiX, hiY, S * 0.015, hiX, hiY, hiRy * 1.15);
          cg.addColorStop(0, prof.glazeColor.replace(/[\d.]+\)$/, '0.38)'));
          cg.addColorStop(0.45, prof.glazeRim);
          cg.addColorStop(1, 'rgba(255, 255, 255, 0)');
          fctx.fillStyle = cg;
          fctx.beginPath();
          fctx.ellipse(hiX, hiY, hiRx, hiRy, side * -0.16, 0, Math.PI * 2);
          fctx.fill();

          // 粘土陶瓷微次表面暖光带（赋予手工烧制釉陶温润玉质感）
          const sssX = S * (bodyCenterX + side * 0.06 + hoverShift * 0.4);
          const sssY = S * 0.56;
          const sssCol = lm === 'starlight'
            ? 'rgba(196, 218, 255, 0.14)'
            : (lm === 'lantern' ? 'rgba(255, 198, 108, 0.18)' : 'rgba(255, 238, 196, 0.14)');
          const sssG = fctx.createRadialGradient(sssX, sssY, S * 0.04, sssX, sssY, S * 0.36);
          sssG.addColorStop(0, sssCol);
          sssG.addColorStop(1, 'rgba(255, 255, 255, 0)');
          fctx.fillStyle = sssG;
          fctx.fillRect(0, 0, S, S);

          // 瓷口受光沿一点温润瓷光（金边壶额外提亮鎏金唇缘）
          const rimX = S * (bodyCenterX + side * 0.14 + hoverShift * 0.5);
          const rimY = S * (vr.vMeta.mouthYRatio + 0.01);
          const rg = fctx.createRadialGradient(rimX, rimY, 1, rimX, rimY, S * 0.16);
          rg.addColorStop(0, prof.glazeColor.replace(/[\d.]+\)$/, id === 'pitcher' ? '0.46)' : '0.38)'));
          rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
          fctx.fillStyle = rg;
          fctx.fillRect(0, 0, S, S * 0.26);
        }

        // 受光边缘微弱暖/冷环光（统一容器与房间光色）
        const edgeGrad = fctx.createLinearGradient(
          side > 0 ? S * 0.55 : S * 0.45, 0,
          side > 0 ? S : 0, 0
        );
        edgeGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        edgeGrad.addColorStop(1, prof.glazeRim.replace(/[\d.]+\)$/, isWrap ? '0.13)' : '0.23)'));
        fctx.fillStyle = edgeGrad;
        fctx.fillRect(0, 0, S, S);

        // 像素级按 vaseFrontIm 透明通道精准裁切，绝不溢出容器外半个像素！
        fctx.globalCompositeOperation = 'destination-in';
        fctx.drawImage(vaseFrontIm, 0, 0, S, S);
        fctx.restore();

        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = isGlass ? 0.76 : 0.92;
        ctx.drawImage(this._fxCanvas, vr.vx, vr.vy, vr.vw, vr.vh);
        ctx.restore();
      } catch (e) {
        // 降级安全忽略
      }
    }

    // 实时黄金花艺和声光环（评分 >= 0.72 或触发秘传花语组合时在花束背后优雅绽放，透明底柜台抠图不绘制）
    _drawHarmonyAura(ctx, vr, animT, lm, intensity, isLive = true) {
      if (intensity <= 0.015 || this.stems.length === 0) return;
      const qSpec = this._getQualitySpec();
      const cx = vr.vx + vr.vw * 0.5;
      const cy = vr.mouthY - vr.vh * 0.42;
      const baseR = Math.max(vr.vw * 0.92, vr.vh * 0.86);
      const pulse = isLive ? (0.96 + 0.05 * Math.sin(animT * 1.55)) : 1.0;
      const auraR = baseR * pulse;
      const hasCombo = Boolean(this.harmonyComboName);

      // 依时段调和香槟金主色，既奢华又不刺眼
      const pal = lm === 'starlight'
        ? {
            core: 'rgba(255, 236, 178, ',
            mid: 'rgba(242, 212, 146, ',
            outer: 'rgba(202, 198, 255, ',
            filament: 'rgba(255, 238, 186, ',
            mote: '#fff4d2',
            comboRing: 'rgba(255, 224, 152, '
          }
        : (lm === 'lantern'
          ? {
              core: 'rgba(255, 228, 140, ',
              mid: 'rgba(255, 192, 92, ',
              outer: 'rgba(255, 168, 66, ',
              filament: 'rgba(255, 232, 154, ',
              mote: '#ffefc0',
              comboRing: 'rgba(255, 210, 122, '
            }
          : {
              core: 'rgba(255, 240, 176, ',
              mid: 'rgba(255, 216, 124, ',
              outer: 'rgba(255, 198, 102, ',
              filament: 'rgba(255, 234, 152, ',
              mote: '#fff6d4',
              comboRing: 'rgba(255, 220, 134, '
            });

      ctx.save();

      // 1. 柔和暖金径向主体光晕
      const rg = ctx.createRadialGradient(cx, cy, auraR * 0.06, cx, cy, auraR * 1.18);
      rg.addColorStop(0, pal.core + (0.30 * intensity).toFixed(3) + ')');
      rg.addColorStop(0.42, pal.mid + (0.16 * intensity).toFixed(3) + ')');
      rg.addColorStop(0.76, pal.outer + (0.055 * intensity).toFixed(3) + ')');
      rg.addColorStop(1, 'rgba(255, 230, 160, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(cx, cy, auraR * 1.18, 0, Math.PI * 2);
      ctx.fill();

      // 2. 轻盈旋舞的黄金丝光带（围绕花冠缓缓流转的丝绒光丝）
      const filamentCount = qSpec.harmonyFilaments;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.lineCap = 'round';
      for (let f = 0; f < filamentCount; f++) {
        const rot = animT * (0.24 + f * 0.07) * (f % 2 === 0 ? 1 : -1) + f * 1.18;
        const rx = auraR * (0.58 + f * 0.11);
        const ry = auraR * (0.34 + (f % 2) * 0.12);
        const tilt = (f - (filamentCount - 1) * 0.5) * 0.42 + Math.sin(animT * 0.6 + f) * 0.08;
        const arcSpan = Math.PI * (0.72 + (f % 2) * 0.26);
        const startA = rot;
        const endA = rot + arcSpan;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(tilt);

        // 柔和宽光丝底晕
        ctx.strokeStyle = pal.filament + (0.14 * intensity).toFixed(3) + ')';
        ctx.lineWidth = Math.max(3.5, auraR * 0.036);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, startA, endA);
        ctx.stroke();

        // 精致细金丝核心
        ctx.strokeStyle = pal.filament + (0.38 * intensity).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1.2, auraR * 0.011);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, startA + 0.12, endA - 0.12);
        ctx.stroke();
        ctx.restore();
      }

      // 秘传花语组合激活时叠加一圈极精致的双重香槟星环
      if (hasCombo) {
        const ringR = auraR * (0.78 + 0.03 * Math.sin(animT * 2.1));
        ctx.strokeStyle = pal.comboRing + (0.26 * intensity).toFixed(3) + ')';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([8, 9]);
        ctx.lineDashOffset = -animT * 18;
        ctx.beginPath();
        ctx.ellipse(cx, cy, ringR, ringR * 0.78, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();

      // 3. 轻浮柔和的金色散景圆斑与细碎四芒微星
      const moteLimit = Math.min(this._harmonyMotes.length, qSpec.harmonyMotes);
      for (let i = 0; i < moteLimit; i++) {
        const m = this._harmonyMotes[i];
        const ang = m.angle + animT * m.speed * (i % 2 === 0 ? 1 : -0.75);
        const rad = auraR * (0.36 + m.radFrac * 0.72);
        const lift = ((animT * m.riseSpeed + m.phase * 0.17) % 1) * auraR * 0.28;
        const mx = cx + Math.cos(ang) * rad;
        const my = cy + Math.sin(ang) * rad * 0.78 - lift + auraR * 0.10;
        const tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(animT * 2.4 + m.phase), 1.4);
        const a = intensity * tw * 0.78;
        if (a <= 0.02) continue;

        ctx.save();
        ctx.globalAlpha = a;
        if (m.isStar) {
          ctx.fillStyle = pal.mote;
          this._drawStar4(ctx, mx, my, m.size * 1.45, animT * 0.6 + m.phase);
        } else {
          const br = m.size * (m.isRing ? 2.4 : 1.9);
          const bg = ctx.createRadialGradient(mx, my, 0.4, mx, my, br * 2.0);
          bg.addColorStop(0, pal.mote);
          bg.addColorStop(0.5, pal.mid + '0.45)');
          bg.addColorStop(1, 'rgba(255, 232, 168, 0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(mx, my, br * 2.0, 0, Math.PI * 2);
          ctx.fill();
          if (m.isRing) {
            ctx.strokeStyle = pal.filament + '0.45)';
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.arc(mx, my, br * 1.15, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      ctx.restore();
    }

    // 微距赏花镜光学叠层（暖调浅景深边缘暗角 + 精致圆形水晶检视镜片折射光泽，仅实时显示绝不录入导出图）
    _drawLoupeOverlay(ctx, w, h, elapsed, blend, lm) {
      if (blend <= 0.01) return;
      ctx.save();

      // 1. 电影微距浅景深暖调渐晕（聚焦中央花束粘土质感与露珠细节）
      const minSide = Math.min(w, h);
      const lensCx = (this._pointerScreen.inside && !this._pointerScreen.isTouch)
        ? Math.max(w * 0.18, Math.min(w * 0.82, this._pointerScreen.x))
        : w * 0.5;
      const lensCy = (this._pointerScreen.inside && !this._pointerScreen.isTouch)
        ? Math.max(h * 0.18, Math.min(h * 0.82, this._pointerScreen.y))
        : h * 0.46;

      const vigOuter = Math.hypot(w, h) * 0.62;
      const vigInner = minSide * 0.28;
      const vigCol = lm === 'starlight' ? 'rgba(10, 14, 36, ' : 'rgba(34, 18, 6, ';
      const warmEdge = lm === 'starlight' ? 'rgba(42, 54, 110, ' : 'rgba(92, 52, 18, ';
      const vg = ctx.createRadialGradient(lensCx, lensCy, vigInner, w * 0.5, h * 0.5, vigOuter);
      vg.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vg.addColorStop(0.58, warmEdge + (0.14 * blend).toFixed(3) + ')');
      vg.addColorStop(1, vigCol + (0.48 * blend).toFixed(3) + ')');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);

      // 2. 圆形水晶微距检视环（超细香槟黄铜边框 + 水晶镜片斜向弧光 + 十字微刻度）
      const lensR = Math.max(66, Math.min(138, minSide * 0.175)) * (0.86 + 0.14 * blend);
      ctx.globalAlpha = blend;

      // 镜片内缘极轻微光学增亮
      const glassGrad = ctx.createRadialGradient(
        lensCx - lensR * 0.28, lensCy - lensR * 0.28, lensR * 0.08,
        lensCx, lensCy, lensR
      );
      glassGrad.addColorStop(0, 'rgba(255, 252, 240, 0.09)');
      glassGrad.addColorStop(0.75, 'rgba(255, 246, 224, 0.02)');
      glassGrad.addColorStop(1, lm === 'starlight' ? 'rgba(204, 224, 255, 0.14)' : 'rgba(255, 232, 174, 0.14)');
      ctx.fillStyle = glassGrad;
      ctx.beginPath();
      ctx.arc(lensCx, lensCy, lensR, 0, Math.PI * 2);
      ctx.fill();

      // 外圈细黄铜饰环
      ctx.strokeStyle = lm === 'starlight'
        ? 'rgba(218, 232, 255, 0.52)'
        : 'rgba(255, 228, 158, 0.58)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(lensCx, lensCy, lensR, 0, Math.PI * 2);
      ctx.stroke();

      // 内圈柔和微距虚线刻环
      ctx.strokeStyle = 'rgba(255, 248, 226, 0.28)';
      ctx.lineWidth = 1.0;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(lensCx, lensCy, lensR - 5.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // 镜片左上水晶玻璃反光月牙弧 + 微微游动高光点
      const glintShift = Math.sin(elapsed * 1.4) * 0.06;
      ctx.strokeStyle = 'rgba(255, 255, 250, 0.62)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(lensCx, lensCy, lensR - 9.5, -Math.PI * 0.84 + glintShift, -Math.PI * 0.56 + glintShift);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 246, 214, 0.36)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(lensCx, lensCy, lensR - 9.5, Math.PI * 0.18 + glintShift, Math.PI * 0.34 + glintShift);
      ctx.stroke();

      // 四个方向精致光学基准微刻度
      ctx.strokeStyle = 'rgba(255, 238, 186, 0.62)';
      ctx.lineWidth = 1.25;
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        const r0 = lensR - 3;
        const r1 = lensR + 4.5;
        ctx.beginPath();
        ctx.moveTo(lensCx + Math.cos(a) * r0, lensCy + Math.sin(a) * r0);
        ctx.lineTo(lensCx + Math.cos(a) * r1, lensCy + Math.sin(a) * r1);
        ctx.stroke();
      }

      ctx.restore();
    }

    // 核心渲染函数（既服务实时 60FPS 插花台，也服务高清无 UI 明信片截图！）
    _renderToContext(ctx, w, h, elapsed, showSelection = true) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      const cam = showSelection ? this._getCameraTransform(w, h) : { zoom: 1, tx: 0, ty: 0, active: false, blend: 0 };
      const lm = this.lightingMode || 'morning';
      const prof = this._getLightingProfile(lm);
      const qSpec = this._getQualitySpec();
      const animT = (showSelection && this.liveAnimation) ? elapsed : 1.45;

      // 若开启微距赏花镜（仅实时视口），施加平滑阻尼微距镜头变换（导出明信片/抠图绝不受影响）
      ctx.save();
      if (cam.active) {
        ctx.translate(cam.tx, cam.ty);
        ctx.scale(cam.zoom, cam.zoom);
      }

      // 1. 铺满高清同房间微距插花台底图（cover 保持比例居中）
      const bg = this.images.wb;
      if (window.shopCamera?.paint(ctx,w,h)) { /* Alternate shop angle. */ } else if (bg && bg.complete && bg.naturalWidth > 0) {
        const scale = Math.max(w / bg.naturalWidth, h / bg.naturalHeight);
        const dw = bg.naturalWidth * scale;
        const dh = bg.naturalHeight * scale;
        ctx.drawImage(bg, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
      } else {
        ctx.fillStyle = '#e7d7bf';
        ctx.fillRect(0, 0, w, h);
      }

      // 2. 电影级三时段时光光影氛围层（晨光斜柱 / 摇曳琥珀马灯锥 / 靛蓝银月 —— 明信片同样完整保留！）
      if(document.documentElement.dataset.view==='first'){window.ShopLook?.paint(ctx,w,h);}
        this._drawAtmosphereBackdrop(ctx, w, h, animT, lm);

      // 3. 后景漂浮光尘 / 暖灯柔焦散景 / 星夜萤火虫与淡尾迹
      this._drawAtmosphericMotes(ctx, w, h, animT, lm, 'back');

      const vr = this._getVaseRect(w, h);

      // 3.5 黄金花艺和声光环（实时高分/秘传花语组合激活，位于花束背后；明信片轻柔保留 0.42× 诗意余韵）
      const harmonyIntensity = showSelection
        ? this.harmonyDisplay
        : (this._isHarmonyActive() ? Math.min(1, Math.max(0.45, this.harmonyScore)) * 0.42 : 0);
      if (harmonyIntensity > 0.015) {
        this._drawHarmonyAura(ctx, vr, animT, lm, harmonyIntensity, showSelection && this.liveAnimation);
      }

      const vaseIm = this.images['v_' + vr.vMeta.id];
      const vaseFrontIm = this.images['vf_' + vr.vMeta.id];
      const vb = this.vesselBounce;
      const hasBounce = showSelection && (Math.abs(vb.squash) > 0.0004 || Math.abs(vb.tilt) > 0.0003);
      const bounceSx = hasBounce ? (1 + Math.max(-0.045, Math.min(0.055, vb.squash * 0.055))) : 1;
      const bounceSy = hasBounce ? (1 - Math.max(-0.045, Math.min(0.055, vb.squash * 0.062))) : 1;
      const bounceRot = hasBounce ? Math.max(-0.032, Math.min(0.032, vb.tilt * 0.055)) : 0;

      // 4. 立体多层原木桌面接触阴影（定向投射影 + 贴底接触环 + 悬停微响应 + 玻璃/陶瓷焦散）
      this._drawTabletopShadow(ctx, vr, lm, bounceSx, showSelection);

      // 5~7.5 容器 + 全部花枝 + 瓶口接触影 + 釉面光泽 + 真丝丝带作为整体围绕瓶底中心做弹性微晃，确保花茎绝不脱口！
      const baseCx = vr.vx + vr.vw * 0.5;
      const baseCy = vr.bottomY;
      ctx.save();
      if (hasBounce) {
        ctx.translate(baseCx, baseCy);
        ctx.rotate(bounceRot);
        ctx.scale(bounceSx, bounceSy);
        ctx.translate(-baseCx, -baseCy);
      }

      const canFilter = 'filter' in ctx;
      const craftApi = global.ClayFloristCraft;
      const useCustomWrap = Boolean(
        vr.vMeta.kind === 'wrap' &&
        this.wrapConfig &&
        this.wrapConfig.enabled &&
        craftApi &&
        typeof craftApi.drawCustomWrapBack === 'function' &&
        typeof craftApi.drawCustomWrapFront === 'function'
      );

      // 5. 容器后层（自定义高定包装纸后瓣 OR 陶瓷/玻璃花瓶后层，均融入三时段环境光色调）
      if (useCustomWrap) {
        ctx.save();
        if (canFilter && prof.vesselFilter) ctx.filter = prof.vesselFilter;
        craftApi.drawCustomWrapBack(ctx, vr, this.wrapConfig, prof, animT);
        if (canFilter) ctx.filter = 'none';
        ctx.restore();
      } else if (vaseIm && vaseIm.complete) {
        ctx.save();
        if (canFilter && prof.vesselFilter) ctx.filter = prof.vesselFilter;
        ctx.drawImage(vaseIm, vr.vx, vr.vy, vr.vw, vr.vh);
        if (canFilter) ctx.filter = 'none';
        ctx.restore();
      }

      // 瓶口内壁柔和深影与清透水面微光（仅瓶花容器绘制；花壳包装纸无需水面）
      if (vr.vMeta.kind !== 'wrap' && !vr.vMeta.plush) {
        const cxMouth = vr.vx + vr.vw * 0.5;
        if (!vr.vMeta.translucent) {
          ctx.fillStyle = lm === 'starlight' ? 'rgba(14, 16, 38, 0.42)' : 'rgba(36, 24, 14, 0.36)';
          ctx.beginPath();
          ctx.ellipse(cxMouth, vr.mouthY + 1, vr.mouthHalfW * 0.92, vr.vh * 0.028, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // 瓶口轻柔水面月牙波光（活体渲染时缓缓荡漾，导出明信片时保持柔和静谧反光）
        const waveShift = (showSelection && this.liveAnimation) ? Math.sin(elapsed * 1.9) * vr.mouthHalfW * 0.16 : 0;
        const waveAlpha = (showSelection && this.liveAnimation) ? (0.24 + 0.14 * Math.sin(elapsed * 2.4)) : 0.22;
        const waterGrad = ctx.createLinearGradient(cxMouth - vr.mouthHalfW, vr.mouthY, cxMouth + vr.mouthHalfW, vr.mouthY);
        waterGrad.addColorStop(0, 'rgba(210, 246, 248, 0)');
        waterGrad.addColorStop(0.35, lm === 'lantern'
          ? `rgba(255, 228, 168, ${waveAlpha.toFixed(3)})`
          : `rgba(225, 250, 252, ${waveAlpha.toFixed(3)})`);
        waterGrad.addColorStop(0.55, lm === 'starlight'
          ? `rgba(224, 236, 255, ${(waveAlpha * 1.25).toFixed(3)})`
          : `rgba(255, 252, 232, ${(waveAlpha * 1.25).toFixed(3)})`);
        waterGrad.addColorStop(1, 'rgba(210, 246, 248, 0)');
        ctx.save();
        ctx.fillStyle = waterGrad;
        ctx.beginPath();
        ctx.ellipse(cxMouth + waveShift, vr.mouthY + 2, vr.mouthHalfW * 0.72, vr.vh * 0.017, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 6. 绘制全部已插花材（按 zLayer 从后到前排序，融合后景压暗 + 定向边缘轮廓光 + 悬停/选中微光）
      // 分花材双重保险裁剪：垂柳允许外侧枝条自由垂落；其余挺立花材在瓶口/花壳前襟以下严格限定在瓶膛/纸锥内，绝不穿出容器！
      const ordered = [...this.stems].sort((a, b) => a.zLayer - b.zLayer);
      const minZ = ordered.length ? ordered[0].zLayer : 0;
      const maxZ = ordered.length ? ordered[ordered.length - 1].zLayer : 0;
      const innerDepth = vr.vMeta.kind === 'wrap' ? vr.vh * 0.36 : vr.vh * 0.65;

      for (let idx = 0; idx < ordered.length; idx++) {
        const s = ordered[idx];
        const tf = this._getStemTransform(s, vr, elapsed, showSelection);
        if (!tf.im || !tf.im.complete) continue;

        const zNorm = ordered.length > 1
          ? (maxZ > minZ ? (s.zLayer - minZ) / (maxZ - minZ) : idx / (ordered.length - 1))
          : 1;
        const rearDepth = ordered.length > 1 ? (1 - zNorm) : 0;
        const isDragged = showSelection && this.draggingStem && s.uid === this.draggingStem.uid;
        const isSelected = showSelection && s.uid === this.selectedUid;
        const hoverW = showSelection ? (this.hoverBlend[s.uid] || 0) : 0;

        ctx.save();
        ctx.beginPath();
        if (s.flowerId === 'willow') {
          ctx.rect(0, 0, w, vr.bottomY - 12);
        } else {
          ctx.rect(0, 0, w, vr.mouthY + 6);
          ctx.rect(vr.vx + vr.vw * 0.5 - vr.mouthHalfW * 1.05, vr.mouthY + 4, vr.mouthHalfW * 2.1, innerDepth);
        }
        ctx.clip();

        ctx.translate(tf.pivotX, tf.pivotY);
        ctx.rotate(tf.rot);
        ctx.scale(tf.scale * (tf.flipX ? -1 : 1), tf.scale);

        // Pass 1：匹配当前时段光向的粘土次表面边缘轮廓高光（晨光暖金 / 暖灯琥珀 / 星夜银紫，并随悬停轻微流动）
        if (!isDragged && !isSelected && (qSpec.rimPass || rearDepth < 0.35)) {
          const hoverRimShift = showSelection ? (this._hoverLightBias.x || 0) * 1.15 : 0;
          ctx.save();
          ctx.globalAlpha = (qSpec.subsurfacePass ? 0.78 : 0.68) * (1 - rearDepth * 0.26);
          ctx.shadowColor = prof.rimColor;
          ctx.shadowBlur = prof.rimBlur + (qSpec.subsurfacePass ? 2.0 : 0);
          ctx.shadowOffsetX = prof.rimOx + hoverRimShift;
          ctx.shadowOffsetY = prof.rimOy;
          ctx.drawImage(tf.im, tf.drawX, tf.drawY, tf.stemW, tf.stemH);
          ctx.restore();
        }

        // Pass 2：主体粘土花枝（含后层自然景深压暗、环境光色融合与实时交互光晕）
        const focusLift = (isDragged || isSelected) ? 0.035 : (hoverW * 0.03);
        if (canFilter) {
          ctx.filter = this._buildStemFilter(prof, rearDepth, focusLift);
        }

        if (isDragged) {
          ctx.shadowColor = 'rgba(255, 236, 158, 0.98)';
          ctx.shadowBlur = 15;
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 0;
        } else if (isSelected) {
          ctx.shadowColor = hoverW > 0.25 ? 'rgba(255, 240, 178, 0.98)' : 'rgba(255, 224, 138, 0.92)';
          ctx.shadowBlur = hoverW > 0.25 ? 14 : 12;
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 0;
        } else if (hoverW > 0.02) {
          // 轻柔奶油色悬停光晕（仅实时鼠标悬停时渐显，导出明信片绝不出现）
          ctx.shadowColor = `rgba(255, 248, 224, ${(0.90 * hoverW).toFixed(3)})`;
          ctx.shadowBlur = 3 + 9.5 * hoverW;
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 0;
        } else if (showSelection && s.isRescue && !s.revived) {
          const pulse = 0.55 + 0.35 * Math.sin(elapsed * 3.2 + s.phase);
          ctx.shadowColor = `rgba(138, 212, 148, ${pulse.toFixed(3)})`;
          ctx.shadowBlur = 13;
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 0;
        } else {
          ctx.shadowColor = prof.castColor;
          ctx.shadowBlur = prof.castBlur;
          ctx.shadowOffsetX = prof.castOx;
          ctx.shadowOffsetY = prof.castOy;
        }

        ctx.drawImage(tf.im, tf.drawX, tf.drawY, tf.stemW, tf.stemH);
        if (s.morningLeaf) BayMorning.drawLeaf(ctx, tf);
        if (canFilter) ctx.filter = 'none';

        // Pass 3：花瓣露珠晶光（当物理 dewLevel > 0.1 时在花瓣表面附着闪烁，随花枝一体摇曳！）
        if (tf.dewLevel > 0.1) {
          this._drawStemDewdrops(ctx, s, tf, lm, animT, showSelection && this.liveAnimation);
        }
        ctx.restore();
      }

      // 6.5 花茎入瓶口 / 花壳袋口柔和接触暗影（置于前唇遮罩之下，自然衔接深度）
      this._drawMouthContactShadow(ctx, vr, ordered, lm, elapsed, showSelection);

      // 7. 容器前唇遮罩层（自定义高定花壳斜折口袋 OR 花瓶前唇与瓶身遮罩 + 透明磨砂水线 + 釉面高光）
      if (useCustomWrap) {
        ctx.save();
        if (canFilter && prof.vesselFilter) ctx.filter = prof.vesselFilter;
        craftApi.drawCustomWrapFront(ctx, vr, this.wrapConfig, prof, animT);
        if (canFilter) ctx.filter = 'none';
        ctx.restore();
      } else if (vaseFrontIm && vaseFrontIm.complete) {
        ctx.save();
        if (vr.vMeta.translucent) {
          ctx.globalAlpha = 0.78;
        }
        if (canFilter && prof.vesselFilter) ctx.filter = prof.vesselFilter;
        ctx.drawImage(vaseFrontIm, vr.vx, vr.vy, vr.vw, vr.vh);
        if (canFilter) ctx.filter = 'none';
        ctx.restore();

        // 透明磨砂玻璃瓶专属水线折射光带与微升水珠气泡
        if (vr.vMeta.translucent && vr.vMeta.kind !== 'wrap') {
          const cxV = vr.vx + vr.vw * 0.5;
          const waterY = vr.vy + vr.vh * 0.54;
          const rx = vr.vw * 0.34;
          const ry = vr.vh * 0.032;
          const shimmerX = (showSelection && this.liveAnimation) ? Math.sin(elapsed * 1.4) * rx * 0.25 : 0;
          ctx.save();
          const wg = ctx.createLinearGradient(cxV - rx, waterY, cxV + rx, waterY);
          wg.addColorStop(0, 'rgba(230, 252, 255, 0)');
          wg.addColorStop(0.32, lm === 'lantern' ? 'rgba(255, 232, 180, 0.36)' : 'rgba(235, 253, 255, 0.34)');
          wg.addColorStop(0.55, lm === 'starlight' ? 'rgba(226, 238, 255, 0.54)' : 'rgba(255, 255, 245, 0.56)');
          wg.addColorStop(0.78, 'rgba(218, 248, 250, 0.24)');
          wg.addColorStop(1, 'rgba(230, 252, 255, 0)');
          ctx.strokeStyle = wg;
          ctx.lineWidth = Math.max(1.5, vr.vh * 0.011);
          ctx.beginPath();
          ctx.ellipse(cxV + shimmerX * 0.3, waterY, rx * 0.92, ry, 0, 0.08 * Math.PI, 0.92 * Math.PI);
          ctx.stroke();

          if (showSelection && this.liveAnimation) {
            for (let b = 0; b < 5; b++) {
              const prog = ((elapsed * 0.22 + b * 0.21) % 1);
              const bx = cxV + Math.sin(b * 2.4 + elapsed * 1.2) * rx * 0.52;
              const by = vr.bottomY - vr.vh * 0.12 - prog * (vr.vh * 0.32);
              const ba = Math.sin(prog * Math.PI) * 0.44;
              ctx.fillStyle = `rgba(244, 255, 255, ${ba.toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(bx, by, 1.5 + (b % 2) * 1.1, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();
        }

        // 7.2 陶瓷温润釉面光泽 / 磨砂玻璃高光 / 哑光纸艺受光柔晕（像素级遮罩，绝不溢出）
        this._drawVesselGlazeSheen(ctx, vr, vaseFrontIm, lm, animT, showSelection);
      }

      // 7.5 哑光真丝丝带结（系在瓶颈/花束束腰处，导出明信片亦保留）
      if (this.ribbonColor) {
        this._drawSilkRibbonBow(ctx, vr, this.ribbonColor, elapsed, showSelection, lm);
      }

      ctx.restore(); // 结束容器与花束整体弹性微晃变换

      // 7.6 黄金三角构图参考线（仅实时创作时打开显示，绝不录入明信片）
      if (showSelection && this.showCompGuide) {
        this._drawCompositionGuide(ctx, vr, elapsed);
      }

      // 7.7 直接拖拽时的金色虚线旋转弧与瓶口支点指示（严格仅实时显示，绝不录入明信片！）
      if (showSelection && this.dragGuideAlpha > 0.01) {
        const guideStem = this.draggingStem || (this._lastDragStem && this.stems.includes(this._lastDragStem) ? this._lastDragStem : null);
        if (guideStem) {
          this._drawDragPrecisionGuide(ctx, vr, guideStem, elapsed, this.dragGuideAlpha);
        }
      }

      // 8. 花香魔法喷雾附魔光环（双层暖晕 + 四芒星芒 + 露珠/蜜光粒子，导出高清明信片同样保留唯美仙气！）
      if (this.activeMist && this.stems.length > 0) {
        const mistStyles = {
          dew: { aura: 'rgba(170, 242, 224, 0.26)', aura2: 'rgba(218, 255, 246, 0.16)', dot: '#e8fff9', accent: '#9ae6d4' },
          honey: { aura: 'rgba(255, 212, 134, 0.28)', aura2: 'rgba(255, 238, 188, 0.16)', dot: '#fff4c8', accent: '#ffc970' },
          star: { aura: 'rgba(216, 186, 255, 0.28)', aura2: 'rgba(242, 226, 255, 0.18)', dot: '#f8f0ff', accent: '#ffe9a8' }
        };
        const ms = mistStyles[this.activeMist] || mistStyles.dew;
        const cx = vr.vx + vr.vw * 0.5;
        const cy = vr.mouthY - vr.vh * 0.45;
        const auraR = Math.max(vr.vw, vr.vh) * 0.98;
        const pulseScale = (showSelection && this.liveAnimation) ? (0.97 + 0.05 * Math.sin(elapsed * 1.45)) : 1;
        const ag = ctx.createRadialGradient(cx, cy, auraR * 0.06, cx, cy, auraR * pulseScale);
        ag.addColorStop(0, ms.aura);
        ag.addColorStop(0.52, ms.aura2);
        ag.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.arc(cx, cy, auraR * pulseScale, 0, Math.PI * 2);
        ctx.fill();

        const mistT = (showSelection && this.liveAnimation) ? elapsed : 0.8;
        const mistCount = qSpec.mistSparkles;
        for (let i = 0; i < mistCount; i++) {
          const ang = (i / mistCount) * Math.PI * 2 + mistT * (0.34 + (i % 3) * 0.08);
          const rad = auraR * (0.28 + 0.42 * Math.abs(Math.sin(i * 1.7 + mistT * 0.65)));
          const sx = cx + Math.cos(ang) * rad;
          const sy = cy + Math.sin(ang) * rad * 0.78 - (i % 4) * 4;
          const tw = 0.42 + 0.54 * Math.abs(Math.sin(mistT * 2.4 + i * 1.35));
          ctx.save();
          ctx.globalAlpha = tw;
          if (i % 3 === 0) {
            // 四芒仙气星芒
            ctx.fillStyle = i % 6 === 0 ? ms.accent : ms.dot;
            this._drawStar4(ctx, sx, sy, 3.8 + 2.8 * tw, mistT * 0.8 + i);
          } else if (this.activeMist === 'dew' && i % 4 === 1) {
            // 清透水光露珠圈
            ctx.strokeStyle = ms.dot;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.arc(sx, sy, 2.8 + 2.2 * tw, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            ctx.fillStyle = ms.dot;
            ctx.beginPath();
            ctx.arc(sx, sy, 1.8 + 2.1 * tw, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // 8.5 前景两侧极少数微尘/散景/萤火虫，营造前后通透 2.5D 空气纵深（明信片同样保留）
      this._drawAtmosphericMotes(ctx, w, h, animT, lm, 'front');

      // 9. 剪枝飘落花瓣（带 2.5D 翻滚水滴廓形与微脉高光）、嫩茎碎屑、香雾云团与四芒星点
      if (showSelection) {
        for (const p of this.particles) {
          const a = Math.max(0, p.life / p.maxLife);
          ctx.save();
          ctx.translate(p.x, p.y);
          if (p.type === 'petal') {
            const tumbleY = 0.36 + 0.64 * Math.abs(Math.cos(p.tiltPhase || 0));
            const fadeA = Math.min(1, a * 1.35);
            ctx.globalAlpha = fadeA;
            ctx.rotate(p.rot);
            ctx.scale(1, tumbleY);
            const sz = p.size;
            const asp = p.aspect || 0.58;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.moveTo(-sz, 0);
            ctx.quadraticCurveTo(-sz * 0.15, -sz * asp * 1.35, sz * 0.95, 0);
            ctx.quadraticCurveTo(-sz * 0.15, sz * asp * 1.35, -sz, 0);
            ctx.closePath();
            ctx.fill();
            // 花瓣内侧浅浅一笔暖光叶脉
            ctx.strokeStyle = 'rgba(255, 250, 236, 0.45)';
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(-sz * 0.62, 0);
            ctx.quadraticCurveTo(0, -sz * asp * 0.18, sz * 0.55, 0);
            ctx.stroke();
          } else if (p.type === 'stemBit') {
            ctx.globalAlpha = a;
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size * 0.6, -2, p.size * 1.2, 4);
            ctx.fillStyle = '#d8f0b8';
            ctx.fillRect(p.size * 0.35, -1.6, 2.2, 3.2);
          } else if (p.type === 'waterDrop') {
            ctx.globalAlpha = Math.min(1, a * 1.25);
            const r = p.size;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.moveTo(0, -r * 1.45);
            ctx.quadraticCurveTo(r * 1.05, r * 0.25, 0, r * 1.15);
            ctx.quadraticCurveTo(-r * 1.05, r * 0.25, 0, -r * 1.45);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(-r * 0.24, -r * 0.15, Math.max(0.7, r * 0.28), 0, Math.PI * 2);
            ctx.fill();
          } else if (p.type === 'woodChip') {
            ctx.globalAlpha = a;
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.moveTo(-p.size * 0.7, -1.5);
            ctx.lineTo(p.size * 0.8, -0.4);
            ctx.lineTo(p.size * 0.5, 2.0);
            ctx.lineTo(-p.size * 0.6, 1.4);
            ctx.closePath();
            ctx.fill();
          } else if (p.type === 'thorn') {
            ctx.globalAlpha = a;
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.moveTo(-p.size * 0.55, p.size * 0.38);
            ctx.quadraticCurveTo(0, -p.size * 0.15, p.size * 0.72, -p.size * 0.45);
            ctx.quadraticCurveTo(p.size * 0.12, p.size * 0.28, -p.size * 0.18, p.size * 0.52);
            ctx.closePath();
            ctx.fill();
          } else if (p.type === 'paperSnip' || p.type === 'ribbonSnip') {
            ctx.globalAlpha = Math.min(1, a * 1.3);
            ctx.rotate(p.rot);
            ctx.scale(1, 0.45 + 0.55 * Math.abs(Math.cos(p.flutterPhase || 0)));
            ctx.fillStyle = p.color;
            ctx.beginPath();
            if (p.type === 'ribbonSnip') {
              // 精致小燕尾三角形丝带剪屑
              ctx.moveTo(-p.size * 0.65, -p.size * 0.45);
              ctx.lineTo(p.size * 0.65, -p.size * 0.45);
              ctx.lineTo(0, p.size * 0.55);
            } else {
              // 包装纸菱形剪纸屑
              ctx.moveTo(0, -p.size * 0.65);
              ctx.lineTo(p.size * 0.55, 0);
              ctx.lineTo(0, p.size * 0.65);
              ctx.lineTo(-p.size * 0.55, 0);
            }
            ctx.closePath();
            ctx.fill();
          } else if (p.type === 'star4') {
            ctx.globalAlpha = a;
            ctx.fillStyle = p.color;
            this._drawStar4(ctx, 0, 0, p.size * (0.45 + 0.55 * a), p.rot || 0);
          } else if (p.type === 'mistPuff') {
            const grow = 1 + (1 - a) * 0.85;
            const mg = ctx.createRadialGradient(0, 0, 1, 0, 0, p.size * grow);
            mg.addColorStop(0, p.color);
            mg.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.globalAlpha = a * 0.36;
            ctx.fillStyle = mg;
            ctx.beginPath();
            ctx.arc(0, 0, p.size * grow, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.globalAlpha = a;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(0, 0, Math.max(0.5, p.size * a), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // 浮动黄铜花艺剪刀咔嚓特效（暖金剪切弧光 + 纯 Canvas 手绘黄铜剪刀闭合动效，零系统 Emoji）
        if (this.scissorsAnim) {
          const sa = this.scissorsAnim;
          const prog = 1 - sa.life / sa.maxLife;
          const alpha = Math.sin(Math.min(1, sa.life / sa.maxLife) * Math.PI);
          ctx.save();
          ctx.globalAlpha = alpha;
          // 剪切瞬间工艺微光（依 5 工具呈现 45°水蓝斜光 / 十字木本金芒 / 去刺翠弧 / 裁纸与丝带星闪）
          if (prog < 0.55) {
            const flash = 1 - prog / 0.55;
            const style = sa.style || 'floral';
            const flashCol = style === 'woody'
              ? `rgba(255, 208, 118, ${(flash * 0.94).toFixed(3)})`
              : (style === 'dethorn'
                ? `rgba(174, 240, 186, ${(flash * 0.92).toFixed(3)})`
                : (style === 'ribbon'
                  ? `rgba(255, 220, 234, ${(flash * 0.92).toFixed(3)})`
                  : `rgba(255, 240, 178, ${(flash * 0.92).toFixed(3)})`));
            ctx.strokeStyle = flashCol;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            if (style === 'woody') {
              // 十字破口双斩金芒
              ctx.moveTo(sa.x - 14 - prog * 14, sa.y - 10);
              ctx.lineTo(sa.x + 14 + prog * 14, sa.y + 10);
              ctx.moveTo(sa.x + 14 + prog * 14, sa.y - 10);
              ctx.lineTo(sa.x - 14 - prog * 14, sa.y + 10);
            } else if (style === 'floral') {
              // 45° 大斜口清亮闪弧
              ctx.moveTo(sa.x - 16 - prog * 16, sa.y + 12);
              ctx.lineTo(sa.x + 16 + prog * 16, sa.y - 12);
            } else {
              ctx.moveTo(sa.x - 16 - prog * 18, sa.y - 6);
              ctx.lineTo(sa.x + 16 + prog * 18, sa.y + 4);
            }
            ctx.stroke();
            ctx.fillStyle = style === 'dethorn' ? '#e4ffea' : '#fff5cc';
            this._drawStar4(ctx, sa.x, sa.y - 2, 11 * flash, prog * 2.2);
          }
          // 手绘黄铜双环花艺剪刀（随 prog 由张开快速合拢）
          const openAng = Math.max(0.06, 0.42 * (1 - Math.min(1, prog * 2.2)));
          ctx.translate(sa.x + 24, sa.y - prog * 26);
          ctx.rotate(-0.35 + prog * 0.28);
          for (const dir of [-1, 1]) {
            ctx.save();
            ctx.rotate(dir * openAng);
            // 钢刃
            ctx.fillStyle = '#f2ede4';
            ctx.strokeStyle = '#5c3b21';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-2, 0);
            ctx.lineTo(-18, dir * -2.2);
            ctx.lineTo(-14, dir * 2.2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // 黄铜握环
            ctx.strokeStyle = '#c88b32';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.ellipse(9, dir * 5.2, 5.2, 3.6, dir * 0.25, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
          // 中心铜铆钉
          ctx.fillStyle = '#e7b254';
          ctx.strokeStyle = '#5c3b21';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      ctx.restore(); // 结束微距镜头世界坐标变换

      // 10. 交互式微距赏花镜光学叠层（暖调浅景深边缘暗角 + 圆形水晶镜片反光，严格仅实时显示）
      if (showSelection && cam.blend > 0.01) {
        this._drawLoupeOverlay(ctx, w, h, elapsed, cam.blend, lm);
      }

      ctx.restore();
    }

    // 显式渲染当前帧（供外部驱动或 update() 调用）
    render(elapsed = this._lastElapsed) {
      this._renderToContext(this.ctx, this.w, this.h, elapsed || 0, true);
    }

    // 导出别名（100% 兼容现有 captureBouquetDataUrl / capturePostcardDataUrl / captureCounterBouquetPng 与新调用约定）
    exportImage(size = 960) {
      return this.captureBouquetDataUrl(size);
    }

    capturePostcardDataUrl(size = 960) {
      return this.captureBouquetDataUrl(size);
    }

    exportBouquetCutout(size = 420) {
      return this.captureCounterBouquetPng(size);
    }

    // 导出无 UI 超清瓶花特写（供童话明信片、柜台实景展示与瓶花图鉴使用）
    captureBouquetDataUrl(size = 960) {
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      const octx = off.getContext('2d');
      // 渲染在一个更舒展的 1.25:1 画幅中再居中裁剪，保证全瓶与最高花枝完整无裁切！
      const rw = Math.round(size * 1.18);
      const rh = Math.round(size * 1.04);
      const tmp = document.createElement('canvas');
      tmp.width = rw;
      tmp.height = rh;
      const tctx = tmp.getContext('2d');
      this._renderToContext(tctx, rw, rh, 0, false);

      octx.drawImage(tmp, (rw - size) * 0.5, (rh - size) * 0.42, size, size, 0, 0, size, size);
      return off.toDataURL('image/png');
    }

    // 导出透明底紧凑瓶花缩略图（交付后直接稳稳摆在多灵球的花店前厅的原木柜台上！）
    captureCounterBouquetPng(size = 420) {
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      this.drawCounterBouquet(off);
      return off.toDataURL('image/png');
    }

    drawCounterBouquet(off) {
      const size=off.width;
      off.getContext('2d').clearRect(0,0,size,size);
      const ctx = off.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      const vr = this._getVaseRect(size, size);
      // 放大居中填充透明画布（兼容花瓶与花壳手捧花）
      vr.vh = size * (vr.vMeta.kind === 'wrap' ? 0.54 : 0.44);
      const vIm = this.images['v_' + vr.vMeta.id];
      const vfIm = this.images['vf_' + vr.vMeta.id];
      const aspect = vIm && vIm.naturalHeight ? vIm.naturalWidth / vIm.naturalHeight : 0.78;
      vr.vw = vr.vh * aspect;
      vr.bottomY = size * 0.94;
      vr.vx = size * 0.5 - vr.vw * 0.5;
      vr.vy = vr.bottomY - vr.vh;
      vr.mouthY = vr.vy + vr.vh * vr.vMeta.mouthYRatio;
      vr.mouthHalfW = vr.vw * vr.vMeta.mouthHalfW;

      const morningProf = this._getLightingProfile('morning');
      const craftApi = global.ClayFloristCraft;
      const useCustomWrap = Boolean(
        vr.vMeta.kind === 'wrap' &&
        this.wrapConfig &&
        this.wrapConfig.enabled &&
        craftApi &&
        typeof craftApi.drawCustomWrapBack === 'function' &&
        typeof craftApi.drawCustomWrapFront === 'function'
      );

      if (useCustomWrap) {
        craftApi.drawCustomWrapBack(ctx, vr, this.wrapConfig, morningProf, 0);
      } else if (vIm && vIm.complete) {
        ctx.drawImage(vIm, vr.vx, vr.vy, vr.vw, vr.vh);
      }
      const ordered = [...this.stems].sort((a, b) => a.zLayer - b.zLayer);
      const minZ = ordered.length ? ordered[0].zLayer : 0;
      const maxZ = ordered.length ? ordered[ordered.length - 1].zLayer : 0;
      const innerDepth = vr.vMeta.kind === 'wrap' ? vr.vh * 0.36 : vr.vh * 0.65;
      const canFilter = 'filter' in ctx;

      for (let idx = 0; idx < ordered.length; idx++) {
        const s = ordered[idx];
        const tf = this._getStemTransform(s, vr, 0, false);
        if (!tf.im || !tf.im.complete) continue;
        const zNorm = ordered.length > 1
          ? (maxZ > minZ ? (s.zLayer - minZ) / (maxZ - minZ) : idx / (ordered.length - 1))
          : 1;
        const rearDepth = ordered.length > 1 ? (1 - zNorm) : 0;

        ctx.save();
        ctx.beginPath();
        if (s.flowerId === 'willow') {
          ctx.rect(0, 0, size, vr.bottomY - 8);
        } else {
          ctx.rect(0, 0, size, vr.mouthY + 6);
          ctx.rect(vr.vx + vr.vw * 0.5 - vr.mouthHalfW * 1.05, vr.mouthY + 4, vr.mouthHalfW * 2.1, innerDepth);
        }
        ctx.clip();
        ctx.translate(tf.pivotX, tf.pivotY);
        ctx.rotate(tf.rot);
        ctx.scale(tf.flipX ? -1 : 1, 1);
        if (canFilter && rearDepth > 0.01) {
          ctx.filter = this._buildStemFilter(morningProf, rearDepth, 0);
        }
        ctx.drawImage(tf.im, tf.drawX, tf.drawY, tf.stemW, tf.stemH);
        if (s.morningLeaf) BayMorning.drawLeaf(ctx, tf);
        if (canFilter) ctx.filter = 'none';
        ctx.restore();
      }
      this._drawMouthContactShadow(ctx, vr, ordered, 'morning', 0, false);
      if (useCustomWrap) {
        craftApi.drawCustomWrapFront(ctx, vr, this.wrapConfig, morningProf, 0);
      } else if (vfIm && vfIm.complete) {
        ctx.save();
        if (vr.vMeta.translucent) ctx.globalAlpha = 0.78;
        ctx.drawImage(vfIm, vr.vx, vr.vy, vr.vw, vr.vh);
        ctx.restore();
        this._drawVesselGlazeSheen(ctx, vr, vfIm, 'morning', 1.45, false);
      }
      if (this.ribbonColor) {
        this._drawSilkRibbonBow(ctx, vr, this.ribbonColor, 0, false, 'morning');
      }
    }

    update(dt, elapsed) {
      const stepDt = Math.min(0.05, Math.max(0, dt || 0));
      const nowElapsed = typeof elapsed === 'number' && isFinite(elapsed) ? elapsed : (this._lastElapsed + stepDt);
      this._lastElapsed = nowElapsed;

      // 1. 驱动 AAA 单枝花阻尼弹簧微物理（拖拽时也继续步进，令被拂开的邻花平滑回弹）
      const phys = this._getPhysics();
      if (phys && this.liveAnimation) {
        phys.step(this.stems, stepDt, nowElapsed);
      }

      // 2. 平滑阻尼悬停光影视差偏移（驱动桌面投影角度与釉面高光微流动）
      const lightLerp = 1 - Math.exp(-stepDt * 7.5);
      this._hoverLightBias.x += (this._hoverLightTarget.x - this._hoverLightBias.x) * lightLerp;
      this._hoverLightBias.y += (this._hoverLightTarget.y - this._hoverLightBias.y) * lightLerp;

      // 3. 黄金花艺和声光环平滑显隐
      let targetHarmony = 0;
      if (this.stems.length > 0) {
        if (this.harmonyComboName) {
          targetHarmony = Math.max(0.76, this.harmonyScore);
        } else if (this.harmonyScore >= 0.72) {
          targetHarmony = 0.44 + ((this.harmonyScore - 0.72) / 0.28) * 0.56;
        }
      }
      const harmonyLerp = 1 - Math.exp(-stepDt * 4.5);
      this.harmonyDisplay += (targetHarmony - this.harmonyDisplay) * harmonyLerp;
      if (this.harmonyDisplay < 0.005 && targetHarmony === 0) this.harmonyDisplay = 0;

      // 4. 微距赏花镜（1.38×）平滑缩放与焦点跟踪阻尼
      const targetZoom = this.loupeEnabled ? 1.38 : 1.0;
      const zoomLerp = 1 - Math.exp(-stepDt * 8.8);
      this.loupeZoom += (targetZoom - this.loupeZoom) * zoomLerp;
      if (!this.loupeEnabled && Math.abs(this.loupeZoom - 1) < 0.001) {
        this.loupeZoom = 1;
      }
      const defFocus = this._getBouquetFocalPoint(this.w, this.h);
      if (this.loupeFocusX === null || this.loupeFocusY === null) {
        this.loupeFocusX = defFocus.x;
        this.loupeFocusY = defFocus.y;
      }
      if (this.loupeCamX === null || this.loupeCamY === null) {
        this.loupeCamX = this.loupeFocusX;
        this.loupeCamY = this.loupeFocusY;
      }
      if (!this.draggingStem) {
        const focusLerp = 1 - Math.exp(-stepDt * 6.8);
        const goalX = this.loupeEnabled ? this.loupeFocusX : defFocus.x;
        const goalY = this.loupeEnabled ? this.loupeFocusY : defFocus.y;
        this.loupeCamX += (goalX - this.loupeCamX) * focusLerp;
        this.loupeCamY += (goalY - this.loupeCamY) * focusLerp;
      }

      // 花枝入瓶弹性弹出进度（约 0.32s 完成俏皮微过冲回弹）
      const activeUids = new Set();
      for (const s of this.stems) {
        activeUids.add(s.uid);
        if (s.pop < 1) s.pop = Math.min(1, s.pop + stepDt * 3.1);
        const targetHover = (!this.draggingStem && s.uid === this.hoveredUid) ? 1 : 0;
        const curHover = this.hoverBlend[s.uid] || 0;
        const nextHover = curHover + (targetHover - curHover) * Math.min(1, stepDt * 10.5);
        if (nextHover > 0.005) this.hoverBlend[s.uid] = nextHover;
        else delete this.hoverBlend[s.uid];
      }
      for (const k in this.hoverBlend) {
        if (!activeUids.has(k)) delete this.hoverBlend[k];
      }

      // 拖拽金色角度弧平滑显隐
      const targetDragGuide = this.draggingStem ? 1 : 0;
      this.dragGuideAlpha += (targetDragGuide - this.dragGuideAlpha) * Math.min(1, stepDt * 12);
      if (this.dragGuideAlpha < 0.008 && !this.draggingStem) {
        this.dragGuideAlpha = 0;
        this._lastDragStem = null;
      }

      // 容器阻尼弹簧微物理积分（温润粘土重量感）
      const vb = this.vesselBounce;
      if (vb.squash !== 0 || vb.squashVel !== 0) {
        const aS = -195 * vb.squash - 14.5 * vb.squashVel;
        vb.squashVel += aS * stepDt;
        vb.squash += vb.squashVel * stepDt;
        if (Math.abs(vb.squash) < 0.0004 && Math.abs(vb.squashVel) < 0.001) {
          vb.squash = 0;
          vb.squashVel = 0;
        }
      }
      if (vb.tilt !== 0 || vb.tiltVel !== 0) {
        const aT = -165 * vb.tilt - 13.0 * vb.tiltVel;
        vb.tiltVel += aT * stepDt;
        vb.tilt += vb.tiltVel * stepDt;
        if (Math.abs(vb.tilt) < 0.0003 && Math.abs(vb.tiltVel) < 0.001) {
          vb.tilt = 0;
          vb.tiltVel = 0;
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= stepDt;
        if (p.type === 'petal') {
          // 空气阻力 + 柔和水平摇曳飘浮 + 2.5D 翻滚下坠
          p.vx *= Math.max(0, 1 - stepDt * 2.2);
          p.vy = Math.min(78, p.vy + 130 * stepDt);
          p.flutterPhase = (p.flutterPhase || 0) + (p.flutterFreq || 4.5) * stepDt;
          p.tiltPhase = (p.tiltPhase || 0) + (p.tiltFreq || 5.2) * stepDt;
          const flutterVx = Math.sin(p.flutterPhase) * (p.flutterAmp || 42);
          p.x += (p.vx + flutterVx) * stepDt;
          p.y += p.vy * stepDt;
          p.rot += ((p.vrot || 0) * 0.55 + Math.cos(p.flutterPhase) * 1.75) * stepDt;
        } else {
          p.x += p.vx * stepDt;
          p.y += p.vy * stepDt;
          if (p.type === 'stemBit' || p.type === 'woodChip' || p.type === 'thorn') {
            p.vy += 280 * stepDt;
            p.rot += (p.vrot || 0) * stepDt;
          } else if (p.type === 'waterDrop') {
            p.vy += 310 * stepDt;
          } else if (p.type === 'paperSnip' || p.type === 'ribbonSnip') {
            p.vx *= Math.max(0, 1 - stepDt * 1.9);
            p.vy = Math.min(88, p.vy + 145 * stepDt);
            p.flutterPhase = (p.flutterPhase || 0) + 5.2 * stepDt;
            p.x += Math.sin(p.flutterPhase) * 28 * stepDt;
            p.rot += (p.vrot || 0) * stepDt;
          } else if (p.type === 'star4') {
            p.vx *= Math.max(0, 1 - stepDt * 1.4);
            p.vy *= Math.max(0, 1 - stepDt * 1.2);
            p.rot = (p.rot || 0) + (p.vrot || 2) * stepDt;
          } else if (p.type === 'mistPuff') {
            p.vx *= Math.max(0, 1 - stepDt * 1.1);
            p.vy *= Math.max(0, 1 - stepDt * 0.6);
          }
        }
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      if (this.scissorsAnim) {
        this.scissorsAnim.life -= stepDt;
        if (this.scissorsAnim.life <= 0) this.scissorsAnim = null;
      }

      this.render(nowElapsed);
    }
  }

  global.ClayWorkbench = { ClayFloralWorkbench };
})(typeof window !== 'undefined' ? window : globalThis);
