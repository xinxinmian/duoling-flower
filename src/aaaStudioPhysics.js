// src/aaaStudioPhysics.js — 《多灵球的花店》AAA 花艺阻尼弹簧微物理引擎
// 暴露全局 window.ClayStudioPhysics：为插花台提供单枝谐振弹簧、微风空气流、落枝级联波纹、
// 拖拽拂动避让、喷雾微风与露珠光泽、换瓶失重回落等沉浸式手办触感物理反馈。

(function (global) {
  'use strict';

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function hashString(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) / 4294967295;
  }

  // 根据花材类型提供细微差异化的柔软度权重（垂柳/薰衣草/尤加利等线形枝条更轻盈飘逸）
  function getStemFlexibility(stem) {
    const id = stem && stem.flowerId;
    if (id === 'willow') return 1.38;
    if (id === 'lavender' || id === 'eucalyptus') return 1.22;
    if (id === 'lily' || id === 'lisianthus' || id === 'ginkgo') return 1.12;
    if (id === 'hydrangea' || id === 'peony' || id === 'camellia') return 0.88;
    return 1.0;
  }

  class StudioFloralPhysics {
    constructor() {
      this._byId = new Map();
      this._byObj = new WeakMap();
      this._windClock = 0;
      this._globalWindGust = 0;
      this._globalWindVel = 0;
    }

    _getStemId(stem) {
      if (!stem || typeof stem !== 'object') return null;
      if (stem.uid !== undefined && stem.uid !== null) return String(stem.uid);
      if (stem.id !== undefined && stem.id !== null) return String(stem.id);
      return null;
    }

    _ensureState(stem) {
      if (!stem || typeof stem !== 'object') return null;
      const key = this._getStemId(stem);
      let st = key ? this._byId.get(key) : this._byObj.get(stem);
      if (!st) {
        const seed = typeof stem.phase === 'number'
          ? ((stem.phase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
          : hashString(key || String(stem.flowerId || 'stem')) * Math.PI * 2;
        const flex = getStemFlexibility(stem);
        const hScale = typeof stem.heightScale === 'number' ? stem.heightScale : 1.0;
        st = {
          // 物理主状态（满足 AAA 契约字段）
          angOffset: 0,
          angVel: 0,
          bobY: 0,
          bobVel: 0,
          scalePop: 0,
          scaleVel: 0,
          dewLevel: 0,
          shimmerPhase: seed * 1.37,

          // 微风实时叠加缓存（由 step 计算，供 getStemTransform 零分配读取）
          ambientAngle: 0,
          ambientY: 0,
          ambientScale: 0,

          // 单枝自然谐振个性参数
          phaseOffset: seed,
          freqMult: 0.90 + (seed / (Math.PI * 2)) * 0.22,
          swayWeight: flex * (0.76 + hScale * 0.28),
          shimmerSpeed: 2.35 + (seed / (Math.PI * 2)) * 1.45,
          dragLocked: false
        };
        if (key) this._byId.set(key, st);
        else this._byObj.set(stem, st);
      } else {
        // 若花枝被修剪，动态微调柔韧度权重，短枝更挺括紧实
        const flex = getStemFlexibility(stem);
        const hScale = typeof stem.heightScale === 'number' ? stem.heightScale : 1.0;
        st.swayWeight = flex * (0.76 + hScale * 0.28);
      }
      return st;
    }

    // 清理已移除花枝的缓存，防止长期游玩内存泄漏
    prune(stems) {
      if (!Array.isArray(stems)) return;
      const alive = new Set();
      for (let i = 0; i < stems.length; i++) {
        const id = this._getStemId(stems[i]);
        if (id) alive.add(id);
      }
      for (const k of this._byId.keys()) {
        if (!alive.has(k)) this._byId.delete(k);
      }
    }

    clear() {
      this._byId.clear();
      this._byObj = new WeakMap();
      this._globalWindGust = 0;
      this._globalWindVel = 0;
    }

    // 供外部按需查询只读物理状态（调试/测试兼容）
    getState(stem) {
      return this._ensureState(stem);
    }

    // 标记某枝花当前是否正被抓持拖拽（拖拽中稳住自身偏移，避免准星漂移）
    setDraggedStem(stems, draggedStem) {
      if (!Array.isArray(stems)) return;
      for (let i = 0; i < stems.length; i++) {
        const s = stems[i];
        const st = this._ensureState(s);
        if (!st) continue;
        st.dragLocked = Boolean(draggedStem && s === draggedStem);
      }
    }

    // 步进每枝花的阻尼谐振弹簧与有机室内微风呼吸
    step(stems, dt, windPhase) {
      const clampedDt = clamp(Number(dt) || 0, 0, 0.05);
      if (clampedDt <= 0) return;

      this._windClock += clampedDt;
      const phase = typeof windPhase === 'number' && isFinite(windPhase)
        ? windPhase
        : this._windClock;

      // 整体轻柔空气阵风回弹（例如喷雾后的余风）
      if (Math.abs(this._globalWindGust) > 0.0001 || Math.abs(this._globalWindVel) > 0.0001) {
        const gAcc = -28 * this._globalWindGust - 6.8 * this._globalWindVel;
        this._globalWindVel += gAcc * clampedDt;
        this._globalWindGust += this._globalWindVel * clampedDt;
        if (Math.abs(this._globalWindGust) < 0.0002 && Math.abs(this._globalWindVel) < 0.0005) {
          this._globalWindGust = 0;
          this._globalWindVel = 0;
        }
      }

      if (!Array.isArray(stems) || stems.length === 0) {
        if (this._byId.size > 0) this._byId.clear();
        return;
      }

      // 若缓存键数超出当前花枝数，做一次轻量清理
      if (this._byId.size > stems.length + 4) {
        this.prune(stems);
      }

      // 两段子步积分确保临界欠阻尼弹簧在低帧率或突发脉冲下绝对稳定
      const subSteps = clampedDt > 0.022 ? 2 : 1;
      const h = clampedDt / subSteps;

      for (let i = 0; i < stems.length; i++) {
        const s = stems[i];
        const st = this._ensureState(s);
        if (!st) continue;

        const xOff = typeof s.xOffset === 'number' ? s.xOffset : 0;
        const hScale = typeof s.heightScale === 'number' ? s.heightScale : 1.0;

        // 弹簧刚度与阻尼：偏轻柔欠阻尼，呈现温润手工粘土包覆花艺铁丝的弹性韵律
        const heightStiff = clamp(1.18 - hScale * 0.24, 0.78, 1.12);
        const kAng = 78 * heightStiff * st.freqMult;
        const cAng = 6.7 * Math.sqrt(heightStiff);
        const kBob = 148;
        const cBob = 13.2;
        const kScale = 172;
        const cScale = 14.0;

        for (let stepIdx = 0; stepIdx < subSteps; stepIdx++) {
          if (st.dragLocked) {
            // 抓持中的花枝快速收敛偏移，确保精准对位
            const relax = Math.exp(-h * 18);
            st.angOffset *= relax;
            st.angVel *= relax;
            st.bobY *= relax;
            st.bobVel *= relax;
            st.scalePop *= relax;
            st.scaleVel *= relax;
          } else {
            // 1. 角度弹簧（含柔和阵风耦合）
            const gustTarget = this._globalWindGust * st.swayWeight;
            const aAng = -kAng * (st.angOffset - gustTarget) - cAng * st.angVel;
            st.angVel += aAng * h;
            st.angOffset += st.angVel * h;

            // 2. 纵向起伏弹簧
            const aBob = -kBob * st.bobY - cBob * st.bobVel;
            st.bobVel += aBob * h;
            st.bobY += st.bobVel * h;

            // 3. 粘土弹性缩放弹簧
            const aScale = -kScale * st.scalePop - cScale * st.scaleVel;
            st.scaleVel += aScale * h;
            st.scalePop += st.scaleVel * h;
          }
        }

        // 安全防爆幅限位 + 极微小量归零消除浮点噪声
        st.angOffset = clamp(st.angOffset, -0.34, 0.34);
        st.angVel = clamp(st.angVel, -4.5, 4.5);
        st.bobY = clamp(st.bobY, -14, 14);
        st.bobVel = clamp(st.bobVel, -120, 120);
        st.scalePop = clamp(st.scalePop, -0.15, 0.16);
        st.scaleVel = clamp(st.scaleVel, -4.2, 4.2);

        if (Math.abs(st.angOffset) < 0.00008 && Math.abs(st.angVel) < 0.00025) {
          st.angOffset = 0;
          st.angVel = 0;
        }
        if (Math.abs(st.bobY) < 0.01 && Math.abs(st.bobVel) < 0.03) {
          st.bobY = 0;
          st.bobVel = 0;
        }
        if (Math.abs(st.scalePop) < 0.0001 && Math.abs(st.scaleVel) < 0.0003) {
          st.scalePop = 0;
          st.scaleVel = 0;
        }

        // 4. 有机多谐波室内微风呼吸（不同位置沿 xOffset 呈现柔和波浪相位差）
        if (st.dragLocked) {
          st.ambientAngle *= Math.exp(-clampedDt * 14);
          st.ambientY *= Math.exp(-clampedDt * 14);
          st.ambientScale *= Math.exp(-clampedDt * 14);
        } else {
          const waveT = phase - xOff * 0.85;
          const p0 = st.phaseOffset;
          const wgt = st.swayWeight;
          st.ambientAngle = (
            Math.sin(waveT * 1.32 + p0) * 0.0145 +
            Math.sin(waveT * 0.64 + p0 * 1.73) * 0.0075 +
            Math.sin(waveT * 2.42 + p0 * 0.62) * 0.0026
          ) * wgt;
          st.ambientY = Math.sin(waveT * 1.08 + p0 * 0.91) * 0.62 * wgt;
          st.ambientScale = Math.sin(waveT * 1.15 + p0 * 0.85) * 0.0058;
        }

        // 5. 露珠微光相位推进与极缓自然挥发（保留长时间水润光感）
        st.shimmerPhase = (st.shimmerPhase + clampedDt * st.shimmerSpeed) % (Math.PI * 200);
        if (st.dewLevel > 0) {
          // 极缓慢挥发，喷雾后可持续晶莹约 150 秒以上
          st.dewLevel = Math.max(0, st.dewLevel - clampedDt * 0.0045);
        }
      }
    }

    // 新花枝入瓶：主枝活力落座弹性回弹 + 向周边邻近花枝扩散的轻柔级联波纹
    impulsePlace(stems, placedStem) {
      if (!placedStem) return;
      const pState = this._ensureState(placedStem);
      const px = typeof placedStem.xOffset === 'number' ? placedStem.xOffset : 0;
      const py = typeof placedStem.yLift === 'number' ? placedStem.yLift : 0;
      const tiltDir = px >= 0 ? 1 : -1;

      if (pState) {
        pState.bobY = clamp(pState.bobY - 6.8, -12, 12);
        pState.bobVel = clamp(pState.bobVel + 64, -110, 110);
        pState.scalePop = clamp(pState.scalePop - 0.055, -0.14, 0.14);
        pState.scaleVel = clamp(pState.scaleVel + 1.85, -3.6, 3.6);
        pState.angVel = clamp(pState.angVel + tiltDir * 1.25 + (Math.random() - 0.5) * 0.36, -3.8, 3.8);
      }

      if (!Array.isArray(stems)) return;
      const threshold = 0.86;
      for (let i = 0; i < stems.length; i++) {
        const other = stems[i];
        if (!other || other === placedStem) continue;
        const ox = typeof other.xOffset === 'number' ? other.xOffset : 0;
        const oy = typeof other.yLift === 'number' ? other.yLift : 0;
        const dx = ox - px;
        const dy = (oy - py) * 1.45;
        const dist = Math.hypot(dx, dy);
        if (dist >= threshold) continue;

        const falloff = Math.pow(1 - dist / threshold, 1.38);
        const oState = this._ensureState(other);
        if (!oState) continue;

        let pushDir = dx > 0.02 ? 1 : (dx < -0.02 ? -1 : ((other.angle || 0) >= (placedStem.angle || 0) ? 1 : -1));
        if (!pushDir) pushDir = (i % 2 === 0 ? 1 : -1);

        oState.angVel = clamp(oState.angVel + pushDir * falloff * 1.12, -3.8, 3.8);
        oState.bobVel = clamp(oState.bobVel + falloff * 22, -95, 95);
        oState.scaleVel = clamp(oState.scaleVel + falloff * 0.36, -3.2, 3.2);
      }
    }

    // 拖拽花枝穿行花束时，邻近花枝顺势轻柔避让并弹性回位
    impulseDragBrush(stems, draggedStem, vx, vy) {
      if (!Array.isArray(stems) || !draggedStem) return;
      const speedX = Number(vx) || 0;
      const speedY = Number(vy) || 0;
      const speedMag = Math.hypot(speedX, speedY);
      if (speedMag < 8) return;

      const dragTip = (draggedStem.xOffset || 0) + Math.sin(draggedStem.angle || 0) * 0.82;
      const dragLift = draggedStem.yLift || 0;
      const normSpeed = Math.min(1.5, speedMag / 340);
      const wakeX = Math.tanh(speedX / 380);
      const wakeY = Math.tanh(speedY / 380);
      const threshold = 0.82;

      for (let i = 0; i < stems.length; i++) {
        const other = stems[i];
        if (!other || other === draggedStem) continue;
        const otherTip = (other.xOffset || 0) + Math.sin(other.angle || 0) * 0.82;
        const dx = otherTip - dragTip;
        const dy = ((other.yLift || 0) - dragLift) * 1.25;
        const dist = Math.hypot(dx, dy);
        if (dist >= threshold) continue;

        const prox = Math.pow(1 - dist / threshold, 1.32);
        const oState = this._ensureState(other);
        if (!oState) continue;

        const awaySign = dx >= 0 ? 1 : -1;
        // 既有被花朵轻推的侧向让路，也有微风尾流拖曳感
        const angKick = (awaySign * 0.44 * normSpeed + wakeX * 0.56) * prox * 0.62;
        const bobKick = wakeY * prox * 11.5;

        oState.angVel = clamp(oState.angVel + angKick, -3.4, 3.4);
        oState.bobVel = clamp(oState.bobVel + bobKick, -75, 75);
      }
    }

    // 喷洒魔法花香喷雾：整束花顺风拂摆 + 拉高每枝花瓣表面露珠晶莹度
    impulseMist(stems, dirX) {
      const dir = (typeof dirX === 'number' && Math.abs(dirX) > 0.05)
        ? clamp(dirX, -1.5, 1.5)
        : 1;
      this._globalWindVel = clamp(this._globalWindVel + dir * 0.52, -1.4, 1.4);

      if (!Array.isArray(stems)) return;
      for (let i = 0; i < stems.length; i++) {
        const s = stems[i];
        const st = this._ensureState(s);
        if (!st) continue;
        const xOff = typeof s.xOffset === 'number' ? s.xOffset : 0;
        // 顺风侧与迎风侧略有时间差感，呈现风吹花浪
        const waveFactor = 0.78 + 0.36 * clamp((xOff * (dir >= 0 ? 1 : -1) + 0.65) / 1.3, 0, 1);
        st.angVel = clamp(st.angVel + dir * (1.28 + 0.34 * st.swayWeight) * waveFactor, -3.9, 3.9);
        st.bobVel = clamp(st.bobVel + (12 + (i % 3) * 4.5), -90, 90);
        st.scaleVel = clamp(st.scaleVel + 0.48, -3.0, 3.0);
        st.dewLevel = clamp(Math.max(st.dewLevel, 0.76) + 0.24, 0, 1);
      }
    }

    // 切换花瓶/花壳：整束花经历一瞬轻浮提气再沉稳落回瓶口的重量感弹跳
    impulseVesselSwitch(stems) {
      if (!Array.isArray(stems)) return;
      for (let i = 0; i < stems.length; i++) {
        const s = stems[i];
        const st = this._ensureState(s);
        if (!st) continue;
        const xOff = typeof s.xOffset === 'number' ? s.xOffset : 0;
        st.bobY = clamp(st.bobY - 4.8, -12, 12);
        st.bobVel = clamp(st.bobVel - (36 + (i % 4) * 5.5), -110, 110);
        st.angVel = clamp(st.angVel + xOff * 1.55 + ((i % 2 === 0 ? 1 : -1) * 0.28), -3.8, 3.8);
        st.scalePop = clamp(st.scalePop - 0.042, -0.14, 0.14);
        st.scaleVel = clamp(st.scaleVel + 1.48, -3.5, 3.5);
      }
    }

    // 剪枝反馈：被剪枝干脆回震，邻枝轻颤
    impulseTrim(stems, trimmedStem) {
      if (!trimmedStem) return;
      const st = this._ensureState(trimmedStem);
      if (st) {
        const dir = (trimmedStem.xOffset || 0) >= 0 ? 1 : -1;
        st.bobY = clamp(st.bobY + 3.2, -12, 12);
        st.bobVel = clamp(st.bobVel - 52, -100, 100);
        st.angVel = clamp(st.angVel + dir * 1.38, -3.8, 3.8);
        st.scalePop = clamp(st.scalePop - 0.05, -0.14, 0.14);
        st.scaleVel = clamp(st.scaleVel + 1.65, -3.5, 3.5);
      }
      if (!Array.isArray(stems)) return;
      const px = trimmedStem.xOffset || 0;
      for (let i = 0; i < stems.length; i++) {
        const other = stems[i];
        if (!other || other === trimmedStem) continue;
        const dist = Math.abs((other.xOffset || 0) - px);
        if (dist > 0.72) continue;
        const f = 1 - dist / 0.72;
        const os = this._ensureState(other);
        if (os) {
          os.angVel = clamp(os.angVel + ((other.xOffset || 0) >= px ? 1 : -1) * f * 0.52, -3.4, 3.4);
          os.bobVel = clamp(os.bobVel - f * 14, -85, 85);
        }
      }
    }

    // 摘叶 / 镜像翻转 / 微倾时的利落弹性颤动
    impulseDeleaf(stems, stem, dirHint) {
      if (!stem) return;
      const st = this._ensureState(stem);
      if (!st) return;
      const dir = typeof dirHint === 'number' && dirHint !== 0
        ? (dirHint > 0 ? 1 : -1)
        : ((stem.xOffset || 0) >= 0 ? -1 : 1);
      st.angVel = clamp(st.angVel + dir * 1.15, -3.6, 3.6);
      st.bobVel = clamp(st.bobVel - 22, -90, 90);
      st.scaleVel = clamp(st.scaleVel + 1.05, -3.2, 3.2);
    }

    // 取出花枝时，剩余邻近花枝微微向空位回弹舒展
    impulseRemove(stems, removedStem) {
      if (!Array.isArray(stems) || !removedStem) return;
      const px = removedStem.xOffset || 0;
      for (let i = 0; i < stems.length; i++) {
        const other = stems[i];
        if (!other || other === removedStem) continue;
        const dx = (other.xOffset || 0) - px;
        const dist = Math.abs(dx);
        if (dist > 0.80) continue;
        const f = 1 - dist / 0.80;
        const os = this._ensureState(other);
        if (os) {
          os.angVel = clamp(os.angVel - (dx >= 0 ? 1 : -1) * f * 0.68, -3.4, 3.4);
          os.bobVel = clamp(os.bobVel - f * 12, -85, 85);
        }
      }
    }

    // 主动维持/设置全部花枝露珠值（例如切换/恢复喷雾状态时）
    setDewLevel(stems, level) {
      if (!Array.isArray(stems)) return;
      const lv = clamp(Number(level) || 0, 0, 1);
      for (let i = 0; i < stems.length; i++) {
        const st = this._ensureState(stems[i]);
        if (st) st.dewLevel = lv;
      }
    }

    // 获取单枝花叠加变换与露珠微光参数
    getStemTransform(stem) {
      const st = this._ensureState(stem);
      if (!st) {
        return { dAngle: 0, dY: 0, dScale: 0, dewLevel: 0, shimmer: 0 };
      }
      const dAngle = clamp(st.angOffset + st.ambientAngle, -0.34, 0.34);
      const dY = clamp(st.bobY + st.ambientY, -14, 14);
      const dScale = clamp(st.scalePop + st.ambientScale, -0.14, 0.16);
      const shimmer = 0.5 + 0.5 * Math.sin(st.shimmerPhase);
      return {
        dAngle,
        dY,
        dScale,
        dewLevel: clamp(st.dewLevel, 0, 1),
        shimmer
      };
    }
  }

  const defaultEngine = new StudioFloralPhysics();

  // 暴露单例 API（同时提供 Engine 构造器与 createInstance 便于按需实例化）
  const api = {
    Engine: StudioFloralPhysics,
    createInstance: () => new StudioFloralPhysics(),
    step: (stems, dt, windPhase) => defaultEngine.step(stems, dt, windPhase),
    impulsePlace: (stems, placedStem) => defaultEngine.impulsePlace(stems, placedStem),
    impulseDragBrush: (stems, draggedStem, vx, vy) => defaultEngine.impulseDragBrush(stems, draggedStem, vx, vy),
    impulseMist: (stems, dirX) => defaultEngine.impulseMist(stems, dirX),
    impulseVesselSwitch: (stems) => defaultEngine.impulseVesselSwitch(stems),
    impulseTrim: (stems, trimmedStem) => defaultEngine.impulseTrim(stems, trimmedStem),
    impulseDeleaf: (stems, stem, dirHint) => defaultEngine.impulseDeleaf(stems, stem, dirHint),
    impulseRemove: (stems, removedStem) => defaultEngine.impulseRemove(stems, removedStem),
    setDraggedStem: (stems, draggedStem) => defaultEngine.setDraggedStem(stems, draggedStem),
    setDewLevel: (stems, level) => defaultEngine.setDewLevel(stems, level),
    getStemTransform: (stem) => defaultEngine.getStemTransform(stem),
    getState: (stem) => defaultEngine.getState(stem),
    prune: (stems) => defaultEngine.prune(stems),
    clear: () => defaultEngine.clear()
  };

  global.ClayStudioPhysics = api;
})(window);
