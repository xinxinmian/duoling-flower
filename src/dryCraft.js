// src/dryCraft.js — 《多灵球的花店 · 蜜桃海边》干花手作台 · 押花书签 & 香薰工坊 (window.ClayDryCraft)

(function (global) {
  'use strict';

  const STORAGE_KEY = 'duoling_peach_drycraft_v1';
  const GOLDEN_MIN = 36;
  const GOLDEN_MAX = 64;
  const TRACK_MIN = 4;
  const TRACK_MAX = 96;
  const TOTAL_BEATS = 3;

  // 4 款干花手作配方（严格使用 ClayShopData.FLOWERS 真实花材 ID）
  const RECIPES = [
    {
      id: 'bookmark',
      name: '琥珀押花书签',
      en: 'AMBER PRESSED BOOKMARK',
      desc: '将花瓣夹入暖金透光押花框，夹进旧书页也能留住一整季晴光',
      slots: [
        {
          label: '任意 1 枝押花',
          choices: ['magnolia', 'ginkgo', 'lavender', 'tulip']
        }
      ],
      distinctAny: 0,
      baseValue: 48,
      giftBonus: 32,
      bondGain: 25,
      iconKey: 'book',
      beatSpeed: 74
    },
    {
      id: 'sachet',
      name: '助眠香薰干花束',
      en: 'SLUMBER AROMA BUNDLE',
      desc: '薰衣草配柔白或淡紫花穗轻捆成束，枕边散发舒缓草木清香',
      slots: [
        {
          label: '薰衣草 1 枝',
          choices: ['lavender']
        },
        {
          label: '任意 1 枝配花',
          choices: ['hydrangea', 'lily', 'lisianthus']
        }
      ],
      distinctAny: 0,
      baseValue: 72,
      giftBonus: 42,
      bondGain: 30,
      iconKey: 'leaf',
      beatSpeed: 82
    },
    {
      id: 'herbarium',
      name: '浮游永生花瓶',
      en: 'FLOATING HERBARIUM BOTTLE',
      desc: '柔瓣玫瑰或山茶与雾绿枝叶封进琉璃小瓶，定格永不凋谢的微光',
      slots: [
        {
          label: '任意 1 枝主花',
          choices: ['rose', 'fairy_kiss', 'lychee_rose', 'camellia']
        },
        {
          label: '任意 1 枝绿叶',
          choices: ['eucalyptus', 'willow']
        }
      ],
      distinctAny: 0,
      baseValue: 84,
      giftBonus: 48,
      bondGain: 32,
      iconKey: 'bottle',
      beatSpeed: 88
    },
    {
      id: 'wreath',
      name: '暖灯花祭花环',
      en: 'WARM LANTERN WREATH',
      desc: '甄选 3 种不同鲜花交织压制成环，挂在门廊满屋都是暖灯花香',
      slots: [],
      distinctAny: 3,
      baseValue: 118,
      giftBonus: 58,
      bondGain: 38,
      iconKey: 'sparkle',
      beatSpeed: 94
    }
  ];

  const RECIPE_MAP = Object.create(null);
  for (let i = 0; i < RECIPES.length; i++) {
    RECIPE_MAP[RECIPES[i].id] = RECIPES[i];
  }

  let uidCounter = 1;
  let state = {
    items: [],
    pendingGiftUid: null,
    craftedTotal: 0
  };

  // 当前押花小游戏会话（仅在弹窗打开期间存在）
  let pressSession = null;
  let rafId = null;
  let keydownBound = false;
  let styleInjected = false;

  // ============ 桥接与工具函数 ============

  function getBridge() {
    return global.ClayGameBridge || null;
  }

  function getFlowersCatalog() {
    return (global.ClayShopData && Array.isArray(global.ClayShopData.FLOWERS))
      ? global.ClayShopData.FLOWERS
      : [];
  }

  function getFlowerMeta(fid) {
    const list = getFlowersCatalog();
    for (let i = 0; i < list.length; i++) {
      if (list[i].id === fid) return list[i];
    }
    return null;
  }

  function getFlowerName(fid) {
    const f = getFlowerMeta(fid);
    return f ? f.name : fid;
  }

  function getStock() {
    try {
      const b = getBridge();
      if (b && typeof b.getState === 'function') {
        const st = b.getState();
        if (st && st.stock && typeof st.stock === 'object') {
          return st.stock;
        }
      }
    } catch (_) {}
    return {};
  }

  function getCoins() {
    try {
      const b = getBridge();
      if (b && typeof b.getState === 'function') {
        const st = b.getState();
        if (st && typeof st.coins === 'number') return st.coins;
      }
    } catch (_) {}
    return 0;
  }

  function bridgeAddFlower(fid, delta) {
    try {
      const b = getBridge();
      if (b && typeof b.addFlower === 'function') {
        b.addFlower(fid, delta);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function bridgeAddCoins(amount, source) {
    try {
      const b = getBridge();
      if (b && typeof b.addCoins === 'function') {
        b.addCoins(amount, source || 'drycraft');
        return true;
      }
    } catch (_) {}
    return false;
  }

  function bridgeToast(msg) {
    try {
      const b = getBridge();
      if (b && typeof b.showToast === 'function') {
        b.showToast(msg);
      }
    } catch (_) {}
  }

  function bridgeRefreshHud() {
    try {
      const b = getBridge();
      if (b && typeof b.refreshAllHud === 'function') {
        b.refreshAllHud();
      }
    } catch (_) {}
  }

  function playSound(methodName) {
    try {
      const b = getBridge();
      if (b && typeof b.playSfx === 'function') {
        b.playSfx(methodName);
        return;
      }
      if (global.ClayAudio && typeof global.ClayAudio[methodName] === 'function') {
        global.ClayAudio[methodName]();
      }
    } catch (_) {}
  }

  function renderIcon(name, extraClass) {
    try {
      const b = getBridge();
      if (b && typeof b.getIcon === 'function') {
        const res = b.getIcon(name, extraClass);
        if (res) return res;
      }
      if (global.ClayIcons && typeof global.ClayIcons.get === 'function') {
        return global.ClayIcons.get(name, extraClass);
      }
    } catch (_) {}
    return '';
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function cloneItem(it) {
    return {
      uid: it.uid,
      recipeId: it.recipeId,
      name: it.name,
      iconKey: it.iconKey,
      quality: it.quality,
      qualityLabel: it.qualityLabel,
      sellPrice: it.sellPrice,
      bonusCoins: it.bonusCoins,
      bondGain: it.bondGain,
      usedFlowers: Array.isArray(it.usedFlowers) ? it.usedFlowers.slice() : [],
      perfectCount: Number(it.perfectCount) || 0,
      createdAt: Number(it.createdAt) || Date.now()
    };
  }

  function normalizeItem(raw, fallbackIdx) {
    if (!raw || typeof raw !== 'object') return null;
    const recipe = RECIPE_MAP[raw.recipeId] || RECIPES[0];
    const isMaster = raw.quality === 'masterwork';
    const uid = typeof raw.uid === 'string' && raw.uid.trim()
      ? raw.uid.trim()
      : `dc_${Date.now()}_${fallbackIdx}_${uidCounter++}`;
    const sellPrice = Number.isFinite(Number(raw.sellPrice)) && Number(raw.sellPrice) > 0
      ? Math.round(Number(raw.sellPrice))
      : (isMaster ? Math.round(recipe.baseValue * 1.35) : recipe.baseValue);
    const bonusCoins = Number.isFinite(Number(raw.bonusCoins)) && Number(raw.bonusCoins) > 0
      ? Math.round(Number(raw.bonusCoins))
      : (isMaster ? Math.round(recipe.giftBonus * 1.25) : recipe.giftBonus);
    const bondGain = Number.isFinite(Number(raw.bondGain)) && Number(raw.bondGain) > 0
      ? Math.round(Number(raw.bondGain))
      : (isMaster ? Math.round(recipe.bondGain * 1.2) : recipe.bondGain);

    return {
      uid,
      recipeId: recipe.id,
      name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : recipe.name,
      iconKey: typeof raw.iconKey === 'string' && raw.iconKey.trim() ? raw.iconKey.trim() : recipe.iconKey,
      quality: isMaster ? 'masterwork' : 'standard',
      qualityLabel: isMaster ? '匠心精品' : '手作良品',
      sellPrice,
      bonusCoins,
      bondGain,
      usedFlowers: Array.isArray(raw.usedFlowers) ? raw.usedFlowers.filter((x) => typeof x === 'string') : [],
      perfectCount: Math.max(0, Math.min(TOTAL_BEATS, Math.floor(Number(raw.perfectCount) || 0))),
      createdAt: Number(raw.createdAt) || Date.now()
    };
  }

  function persistState() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(getState()));
      }
    } catch (_) {}
  }

  function loadPersistedState() {
    try {
      if (!global.localStorage) return;
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        loadState(parsed, { skipPersist: true });
      }
    } catch (_) {}
  }

  // ============ 配方花材智能匹配（优先取用富余花材，不浪费稀缺单枝） ============

  function pickRecipeIngredients(recipe, stock) {
    if (!recipe || !stock) return null;
    const tempStock = Object.assign({}, stock);
    const picked = [];

    if (recipe.distinctAny && recipe.distinctAny > 0) {
      const catalog = getFlowersCatalog();
      const available = [];
      for (let i = 0; i < catalog.length; i++) {
        const f = catalog[i];
        const qty = Number(tempStock[f.id]) || 0;
        if (qty > 0) {
          available.push({ id: f.id, qty, cost: Number(f.cost) || 15, idx: i });
        }
      }
      if (available.length < recipe.distinctAny) return null;
      available.sort((a, b) => {
        const aSurplus = a.qty >= 2 ? 1 : 0;
        const bSurplus = b.qty >= 2 ? 1 : 0;
        if (bSurplus !== aSurplus) return bSurplus - aSurplus;
        if (b.qty !== a.qty) return b.qty - a.qty;
        if (a.cost !== b.cost) return a.cost - b.cost;
        return a.idx - b.idx;
      });
      for (let k = 0; k < recipe.distinctAny; k++) {
        picked.push(available[k].id);
      }
      return picked;
    }

    const slots = Array.isArray(recipe.slots) ? recipe.slots : [];
    for (let s = 0; s < slots.length; s++) {
      const choices = slots[s].choices || [];
      const candidates = [];
      for (let c = 0; c < choices.length; c++) {
        const fid = choices[c];
        const qty = Number(tempStock[fid]) || 0;
        if (qty > 0) {
          const meta = getFlowerMeta(fid);
          candidates.push({
            id: fid,
            qty,
            cost: meta ? (Number(meta.cost) || 15) : 15,
            order: c
          });
        }
      }
      if (candidates.length === 0) return null;
      candidates.sort((a, b) => {
        if (b.qty !== a.qty) return b.qty - a.qty;
        if (a.cost !== b.cost) return a.cost - b.cost;
        return a.order - b.order;
      });
      const best = candidates[0].id;
      tempStock[best] = Math.max(0, (Number(tempStock[best]) || 0) - 1);
      picked.push(best);
    }

    return picked;
  }

  function hasSurplusForPicked(picked, stock) {
    if (!Array.isArray(picked) || picked.length === 0) return false;
    for (let i = 0; i < picked.length; i++) {
      if ((Number(stock[picked[i]]) || 0) >= 2) return true;
    }
    return false;
  }

  // ============ 公开状态与赠礼 API ============

  function getState() {
    return {
      items: state.items.map(cloneItem),
      pendingGiftUid: state.pendingGiftUid,
      craftedTotal: state.craftedTotal
    };
  }

  function loadState(saved, opts) {
    cancelPressLoop();
    detachKeydown();
    pressSession = null;

    if (!saved || typeof saved !== 'object') {
      state = { items: [], pendingGiftUid: null, craftedTotal: 0 };
    } else {
      const nextItems = [];
      if (Array.isArray(saved.items)) {
        for (let i = 0; i < saved.items.length; i++) {
          const item = normalizeItem(saved.items[i], i);
          if (item) nextItems.push(item);
        }
      }
      const hasPending = saved.pendingGiftUid && nextItems.some((it) => it.uid === saved.pendingGiftUid);
      state = {
        items: nextItems,
        pendingGiftUid: hasPending ? saved.pendingGiftUid : null,
        craftedTotal: Math.max(nextItems.length, Math.floor(Number(saved.craftedTotal) || 0))
      };
    }

    if (!opts || !opts.skipPersist) {
      persistState();
    }
    if (isModalOpen()) {
      renderModal();
    }
    return getState();
  }

  function resetState() {
    cancelPressLoop();
    detachKeydown();
    pressSession = null;
    state = {
      items: [],
      pendingGiftUid: null,
      craftedTotal: 0
    };
    persistState();
    if (isModalOpen()) {
      renderModal();
    }
    return getState();
  }

  function hasPendingDeliveryGift() {
    if (!state.pendingGiftUid) return false;
    return state.items.some((it) => it.uid === state.pendingGiftUid);
  }

  function consumeDeliveryGift() {
    if (!state.pendingGiftUid) return null;
    const idx = state.items.findIndex((it) => it.uid === state.pendingGiftUid);
    if (idx < 0) {
      state.pendingGiftUid = null;
      persistState();
      return null;
    }
    const removed = state.items.splice(idx, 1)[0];
    state.pendingGiftUid = null;
    persistState();
    bridgeRefreshHud();
    if (isModalOpen()) renderModal();
    return {
      name: removed.name,
      quality: removed.quality,
      bonusCoins: removed.bonusCoins,
      bondGain: removed.bondGain
    };
  }

  function getGiftableItems() {
    return state.items.map(cloneItem);
  }

  function consumeOneGift(uid) {
    if (state.items.length === 0) return null;
    let idx = -1;
    if (uid != null && uid !== '') {
      idx = state.items.findIndex((it) => it.uid === uid);
      if (idx < 0) return null;
    } else {
      // 未指定 uid 时优先赠出尚未装袋附赠下客的手作，避免误拆已备好的礼袋
      idx = state.items.findIndex((it) => it.uid !== state.pendingGiftUid);
      if (idx < 0) idx = 0;
    }
    const removed = state.items.splice(idx, 1)[0];
    if (state.pendingGiftUid === removed.uid) {
      state.pendingGiftUid = null;
    }
    persistState();
    bridgeRefreshHud();
    if (isModalOpen()) renderModal();
    return {
      name: removed.name,
      quality: removed.quality,
      bonusCoins: removed.bonusCoins,
      bondGain: removed.bondGain
    };
  }

  function hasCraftableAlert() {
    if (state.items.length > 0) return true;
    const stock = getStock();
    for (let i = 0; i < RECIPES.length; i++) {
      const picked = pickRecipeIngredients(RECIPES[i], stock);
      if (picked && hasSurplusForPicked(picked, stock)) {
        return true;
      }
    }
    return false;
  }

  // ============ 三拍暖金押花小游戏引擎 (60fps rAF) ============

  function getModalEl() {
    return document.getElementById('drycraft-modal');
  }

  function getBodyEl() {
    return document.getElementById('drycraft-body');
  }

  function isModalOpen() {
    const modal = getModalEl();
    return !!(modal && !modal.classList.contains('hidden'));
  }

  function cancelPressLoop() {
    if (rafId !== null) {
      try {
        global.cancelAnimationFrame(rafId);
      } catch (_) {}
      rafId = null;
    }
  }

  function handleWindowKeydown(e) {
    if (!pressSession || pressSession.phase !== 'pressing' || !isModalOpen()) return;
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      lockCurrentBeat();
    }
  }

  function attachKeydown() {
    if (keydownBound) return;
    global.addEventListener('keydown', handleWindowKeydown, true);
    keydownBound = true;
  }

  function detachKeydown() {
    if (!keydownBound) return;
    global.removeEventListener('keydown', handleWindowKeydown, true);
    keydownBound = false;
  }

  function refundPendingPress(showNotice) {
    if (!pressSession || pressSession.phase !== 'pressing' || pressSession.refunded) return;
    pressSession.refunded = true;
    const used = pressSession.usedFlowers || [];
    for (let i = 0; i < used.length; i++) {
      bridgeAddFlower(used[i], 1);
    }
    bridgeRefreshHud();
    if (showNotice) {
      bridgeToast('已收起押花木框，鲜花已完好退回花篮～');
    }
  }

  function startCraftSession(recipeId) {
    const recipe = RECIPE_MAP[recipeId];
    if (!recipe) return;

    if (pressSession && pressSession.phase === 'pressing') {
      bridgeToast('押花木框正在定型中，先完成当前三拍按压吧！');
      return;
    }

    const stock = getStock();
    const picked = pickRecipeIngredients(recipe, stock);
    if (!picked) {
      bridgeToast(`花材暂时不够制作【${recipe.name}】，去晨市或窗台小花圃补一点吧～`);
      renderModal();
      return;
    }

    // 扣除所需鲜花
    for (let i = 0; i < picked.length; i++) {
      bridgeAddFlower(picked[i], -1);
    }
    bridgeRefreshHud();
    playSound('playPaperRustle');

    pressSession = {
      phase: 'pressing',
      recipeId: recipe.id,
      recipe,
      usedFlowers: picked,
      beatIndex: 0,
      beats: [],
      cursorPct: 12,
      dir: 1,
      baseSpeed: recipe.beatSpeed || 80,
      lastTs: 0,
      lastFeedback: '看准黄铜游标滑入中央暖金定型区，点击「轻压定型」或按空格键！',
      lastBeatPerfect: null,
      pressPulseCount: 0,
      refunded: false,
      resultItem: null
    };

    renderModal();
    attachKeydown();
    startPressLoop();

    // 移动端自动平滑滚到押花台区域，让玩家一眼看见节奏条
    try {
      const stageEl = document.getElementById('dc-press-stage');
      if (stageEl && typeof stageEl.scrollIntoView === 'function') {
        stageEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    } catch (_) {}
  }

  function startPressLoop() {
    cancelPressLoop();
    if (!pressSession || pressSession.phase !== 'pressing') return;
    pressSession.lastTs = 0;
    rafId = global.requestAnimationFrame(stepPressAnim);
  }

  function stepPressAnim(ts) {
    if (!pressSession || pressSession.phase !== 'pressing' || !isModalOpen()) {
      cancelPressLoop();
      if (!isModalOpen() && pressSession && pressSession.phase === 'pressing') {
        refundPendingPress(false);
        pressSession = null;
        detachKeydown();
      }
      return;
    }

    if (!pressSession.lastTs) {
      pressSession.lastTs = ts;
    }
    const dt = Math.min(0.05, Math.max(0, (ts - pressSession.lastTs) / 1000));
    pressSession.lastTs = ts;

    // 每一拍速度略微灵动提升，同时保持温柔宽容
    const speedMul = 1 + pressSession.beatIndex * 0.11;
    let nextPct = pressSession.cursorPct + pressSession.dir * pressSession.baseSpeed * speedMul * dt;

    if (nextPct >= TRACK_MAX) {
      nextPct = TRACK_MAX - (nextPct - TRACK_MAX);
      pressSession.dir = -1;
    } else if (nextPct <= TRACK_MIN) {
      nextPct = TRACK_MIN + (TRACK_MIN - nextPct);
      pressSession.dir = 1;
    }
    nextPct = Math.max(TRACK_MIN, Math.min(TRACK_MAX, nextPct));
    pressSession.cursorPct = nextPct;

    updateTimingDom(nextPct);
    rafId = global.requestAnimationFrame(stepPressAnim);
  }

  function updateTimingDom(pct) {
    const cursorEl = document.getElementById('dc-timing-cursor');
    const zoneEl = document.getElementById('dc-golden-zone');
    const inGolden = pct >= GOLDEN_MIN && pct <= GOLDEN_MAX;
    if (cursorEl) {
      cursorEl.style.left = pct.toFixed(2) + '%';
      cursorEl.classList.toggle('in-golden', inGolden);
    }
    if (zoneEl) {
      zoneEl.classList.toggle('is-hot', inGolden);
    }
  }

  function lockCurrentBeat() {
    if (!pressSession || pressSession.phase !== 'pressing') return;

    const pct = pressSession.cursorPct;
    const isPerfect = pct >= GOLDEN_MIN && pct <= GOLDEN_MAX;
    const beatNum = pressSession.beatIndex + 1;

    pressSession.beats.push({
      beat: beatNum,
      pct: Math.round(pct),
      perfect: isPerfect
    });
    pressSession.beatIndex += 1;
    pressSession.lastBeatPerfect = isPerfect;
    pressSession.pressPulseCount += 1;

    if (isPerfect) {
      playSound('playCeramicClink');
      pressSession.lastFeedback = `第 ${beatNum} 拍 · 完美按压！暖金花瓣纹路清晰定型`;
    } else {
      playSound('playWaxSeal');
      pressSession.lastFeedback = `第 ${beatNum} 拍 · 温和定型，继续稳住下一拍吧`;
    }

    if (pressSession.beatIndex >= TOTAL_BEATS) {
      finalizeCraftSession();
      return;
    }

    // 不重建整块区域以免节奏条闪烁，只局部刷新拍点与视觉回弹，保证 60fps 丝滑无中断
    updatePressProgressDom(isPerfect);
  }

  function updatePressProgressDom(wasPerfect) {
    if (!pressSession) return;
    const stageEl = document.getElementById('dc-press-stage');
    if (stageEl) {
      stageEl.classList.remove('is-pressing-hit', 'is-pressing-perfect');
      // 强制触发一次帧重排以重播木框下压动画
      void stageEl.offsetWidth;
      stageEl.classList.add('is-pressing-hit');
      if (wasPerfect) stageEl.classList.add('is-pressing-perfect');
    }

    const stepBadge = document.getElementById('dc-beat-counter');
    if (stepBadge) {
      stepBadge.textContent = `第 ${Math.min(TOTAL_BEATS, pressSession.beatIndex + 1)} / ${TOTAL_BEATS} 拍`;
    }

    const fbEl = document.getElementById('dc-press-feedback');
    if (fbEl) {
      fbEl.textContent = pressSession.lastFeedback;
      fbEl.classList.toggle('is-perfect', !!wasPerfect);
      fbEl.classList.toggle('is-gentle', !wasPerfect);
    }

    const pipsEl = document.getElementById('dc-beat-pips');
    if (pipsEl) {
      pipsEl.innerHTML = buildBeatPipsHtml(pressSession);
    }
  }

  function finalizeCraftSession() {
    cancelPressLoop();
    detachKeydown();

    const sess = pressSession;
    if (!sess) return;
    const recipe = sess.recipe;
    const perfectCount = sess.beats.filter((b) => b.perfect).length;
    const isMasterwork = perfectCount >= 2;
    const quality = isMasterwork ? 'masterwork' : 'standard';
    const qualityLabel = isMasterwork ? '匠心精品' : '手作良品';
    const sellPrice = isMasterwork ? Math.round(recipe.baseValue * 1.35) : recipe.baseValue;
    const bonusCoins = isMasterwork ? Math.round(recipe.giftBonus * 1.25) : recipe.giftBonus;
    const bondGain = isMasterwork ? Math.round(recipe.bondGain * 1.2) : recipe.bondGain;

    const newItem = {
      uid: `dc_${Date.now()}_${uidCounter++}`,
      recipeId: recipe.id,
      name: recipe.name,
      iconKey: recipe.iconKey,
      quality,
      qualityLabel,
      sellPrice,
      bonusCoins,
      bondGain,
      usedFlowers: sess.usedFlowers.slice(),
      perfectCount,
      createdAt: Date.now()
    };

    state.items.unshift(newItem);
    state.craftedTotal += 1;
    persistState();
    bridgeRefreshHud();

    playSound('playSuccessChime');
    if (isMasterwork) {
      bridgeToast(`匠心精品诞生！【${recipe.name}】售价 +${sellPrice} 贝壳，赠礼额外 +${bonusCoins} 贝壳！`);
    } else {
      bridgeToast(`手作完成！获得【${recipe.name}（手作良品）】，可上架售出或装袋赠礼～`);
    }

    pressSession = {
      phase: 'result',
      recipe,
      beats: sess.beats.slice(),
      perfectCount,
      resultItem: cloneItem(newItem)
    };

    renderModal();
  }

  function cancelCraftSession() {
    if (!pressSession) return;
    cancelPressLoop();
    detachKeydown();
    if (pressSession.phase === 'pressing') {
      refundPendingPress(true);
    }
    pressSession = null;
    playSound('playUiClick');
    renderModal();
  }

  // ============ 陈列架操作：售出与装袋附赠 ============

  function sellCraftedItem(uid) {
    const idx = state.items.findIndex((it) => it.uid === uid);
    if (idx < 0) return;
    const item = state.items.splice(idx, 1)[0];
    if (state.pendingGiftUid === item.uid) {
      state.pendingGiftUid = null;
    }
    persistState();
    bridgeAddCoins(item.sellPrice, 'drycraft');
    playSound('playCoin');
    bridgeRefreshHud();
    bridgeToast(`售出【${item.name} · ${item.qualityLabel}】，收入 +${item.sellPrice} 枚贝壳！`);
    renderModal();
  }

  function toggleWrapGift(uid) {
    const item = state.items.find((it) => it.uid === uid);
    if (!item) return;
    if (state.pendingGiftUid === uid) {
      state.pendingGiftUid = null;
      playSound('playUiClick');
      bridgeToast(`已将【${item.name}】放回干花陈列架`);
    } else {
      state.pendingGiftUid = uid;
      playSound('playPaperRustle');
      bridgeToast(`已装袋！【${item.name}】将随下一束花自动附赠（+${item.bonusCoins} 贝壳 / +${item.bondGain} 好感）`);
    }
    persistState();
    bridgeRefreshHud();
    renderModal();
  }

  // ============ 模态框打开、关闭与 DOM 渲染 ============

  function openModal() {
    injectBaseStyles();
    const modal = getModalEl();
    const body = getBodyEl();
    if (!modal || !body) return;

    // 再次打开时清除上一次的成品提示卡片，直接清爽呈现配方与陈列架
    if (pressSession && pressSession.phase === 'result') {
      pressSession = null;
    }

    bindBodyEvents(body);
    renderModal();
    modal.classList.remove('hidden');
    playSound('playBookTurn');
  }

  function closeModal() {
    cancelPressLoop();
    detachKeydown();
    if (pressSession && pressSession.phase === 'pressing') {
      refundPendingPress(true);
    }
    pressSession = null;
    const modal = getModalEl();
    if (modal) {
      modal.classList.add('hidden');
    }
  }

  function bindBodyEvents(bodyEl) {
    if (!bodyEl || bodyEl.dataset.dcBound === '1') return;
    bodyEl.dataset.dcBound = '1';

    bodyEl.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('[data-dc-action]') : null;
      if (!btn || btn.disabled) return;
      const action = btn.getAttribute('data-dc-action');
      if (action === 'craft') {
        startCraftSession(btn.getAttribute('data-recipe-id'));
      } else if (action === 'press-hit') {
        lockCurrentBeat();
      } else if (action === 'press-cancel') {
        cancelCraftSession();
      } else if (action === 'dismiss-result') {
        pressSession = null;
        playSound('playUiClick');
        renderModal();
      } else if (action === 'sell') {
        sellCraftedItem(btn.getAttribute('data-uid'));
      } else if (action === 'wrap') {
        toggleWrapGift(btn.getAttribute('data-uid'));
      }
    });
  }

  function buildBeatPipsHtml(sess) {
    let html = '';
    for (let i = 0; i < TOTAL_BEATS; i++) {
      const rec = sess.beats[i];
      const isCurrent = sess.phase === 'pressing' && i === sess.beatIndex;
      let cls = 'dc-beat-pip';
      let label = `第 ${i + 1} 拍`;
      let icon = '';
      if (rec) {
        if (rec.perfect) {
          cls += ' is-perfect';
          label = '完美按压';
          icon = renderIcon('check', 'clay-ic-xs');
        } else {
          cls += ' is-gentle';
          label = '温和定型';
          icon = renderIcon('leaf', 'clay-ic-xs');
        }
      } else if (isCurrent) {
        cls += ' is-active';
        label = `第 ${i + 1} 拍 · 进行中`;
      }
      html += `<div class="${cls}"><span class="dc-pip-dot">${icon || (i + 1)}</span><span class="dc-pip-txt">${label}</span></div>`;
    }
    return html;
  }

  function buildPressStageHtml() {
    if (!pressSession) return '';

    if (pressSession.phase === 'pressing') {
      const recipe = pressSession.recipe;
      const flowerThumbs = pressSession.usedFlowers.map((fid) => {
        const meta = getFlowerMeta(fid);
        const imgHtml = meta && meta.img
          ? `<img class="dc-press-flower-img" src="${escapeHtml(meta.img)}" alt="${escapeHtml(meta.name)}" />`
          : renderIcon('flower', 'clay-ic-sm');
        return `<span class="dc-press-flower-chip">${imgHtml}<span>${escapeHtml(getFlowerName(fid))}</span></span>`;
      }).join('');

      return `
        <section id="dc-press-stage" class="dc-press-stage is-active" aria-live="polite">
          <div class="dc-press-head">
            <div class="dc-press-title-wrap">
              <span class="dc-press-ic">${renderIcon(recipe.iconKey)}</span>
              <div>
                <h3 class="dc-press-title">暖木押花框 · ${escapeHtml(recipe.name)}</h3>
                <p class="dc-press-sub">2 次及以上「完美按压」即成「匠心精品」（售出 ×1.35 · 赠礼 ×1.25）</p>
              </div>
            </div>
            <div class="dc-press-head-right">
              <span id="dc-beat-counter" class="dc-beat-counter">第 ${Math.min(TOTAL_BEATS, pressSession.beatIndex + 1)} / ${TOTAL_BEATS} 拍</span>
              <button type="button" class="btn-soft dc-btn-mini" data-dc-action="press-cancel">收起退花</button>
            </div>
          </div>

          <div class="dc-press-bench">
            <div class="dc-wood-board dc-wood-top" aria-hidden="true">
              <span class="dc-wood-bolt"></span>
              <span class="dc-wood-grain">暖灯工坊 · 胡桃木押花板</span>
              <span class="dc-wood-bolt"></span>
            </div>
            <div class="dc-press-flowers">${flowerThumbs}</div>
            <div class="dc-wood-board dc-wood-bottom" aria-hidden="true"></div>
          </div>

          <div id="dc-beat-pips" class="dc-beat-pips">${buildBeatPipsHtml(pressSession)}</div>

          <div class="dc-timing-wrap">
            <div class="dc-timing-track" role="meter" aria-label="押花力度时机条" aria-valuemin="0" aria-valuemax="100">
              <div id="dc-golden-zone" class="dc-golden-zone" style="left:${GOLDEN_MIN}%;width:${GOLDEN_MAX - GOLDEN_MIN}%;">
                <span class="dc-golden-label">暖金定型区</span>
                <span class="dc-golden-center-line" aria-hidden="true"></span>
              </div>
              <div id="dc-timing-cursor" class="dc-timing-cursor" style="left:${pressSession.cursorPct.toFixed(2)}%;">
                <span class="dc-cursor-knob" aria-hidden="true"></span>
              </div>
            </div>
          </div>

          <p id="dc-press-feedback" class="dc-press-feedback">${escapeHtml(pressSession.lastFeedback)}</p>

          <div class="dc-press-controls">
            <button type="button" id="btn-dc-press-hit" class="btn-warm dc-press-hit-btn" data-dc-action="press-hit">
              ${renderIcon('waxSeal', 'clay-ic-sm')}
              <span>轻压定型</span>
              <span class="dc-key-hint">空格键</span>
            </button>
          </div>
        </section>
      `;
    }

    if (pressSession.phase === 'result' && pressSession.resultItem) {
      const it = pressSession.resultItem;
      const isMaster = it.quality === 'masterwork';
      return `
        <section id="dc-press-stage" class="dc-press-stage is-result ${isMaster ? 'is-masterwork' : 'is-standard'}" aria-live="polite">
          <div class="dc-result-row">
            <div class="dc-result-badge-ic">${renderIcon(it.iconKey)}</div>
            <div class="dc-result-info">
              <div class="dc-result-title-line">
                <h3>${escapeHtml(it.name)}</h3>
                <span class="dc-quality-badge ${isMaster ? 'masterwork' : 'standard'}">
                  ${renderIcon(isMaster ? 'star' : 'leaf', 'clay-ic-xs')}
                  <span>${escapeHtml(it.qualityLabel)}</span>
                </span>
              </div>
              <p class="dc-result-meta">
                三拍定型完成（完美按压 <strong>${pressSession.perfectCount} / ${TOTAL_BEATS}</strong> 次） · 已放入下方干花手作陈列架！
              </p>
              <div class="dc-result-stats">
                <span>${renderIcon('shell', 'clay-ic-xs')} 上架可售 <strong>+${it.sellPrice}</strong> 贝壳</span>
                <span>${renderIcon('ribbon', 'clay-ic-xs')} 附赠客人 <strong>+${it.bonusCoins}</strong> 贝壳</span>
                <span>${renderIcon('heart', 'clay-ic-xs')} 居民好感 <strong>+${it.bondGain}</strong></span>
              </div>
            </div>
            <button type="button" class="btn-soft dc-btn-mini" data-dc-action="dismiss-result">收起喜报</button>
          </div>
        </section>
      `;
    }

    return '';
  }

  function buildRecipeReqHtml(recipe, stock, picked) {
    if (recipe.distinctAny && recipe.distinctAny > 0) {
      const catalog = getFlowersCatalog();
      let distinctCount = 0;
      for (let i = 0; i < catalog.length; i++) {
        if ((Number(stock[catalog[i].id]) || 0) > 0) distinctCount += 1;
      }
      if (picked) {
        const names = picked.map((fid) => `${getFlowerName(fid)} (余${stock[fid] || 0})`).join(' + ');
        return `
          <div class="dc-req-line is-ok">
            ${renderIcon('check', 'clay-ic-xs')}
            <span>将取用：${escapeHtml(names)}</span>
          </div>
        `;
      }
      return `
        <div class="dc-req-line is-miss">
          ${renderIcon('flower', 'clay-ic-xs')}
          <span>需任意 3 种不同鲜花（当前有库存种类：${distinctCount} / 3）</span>
        </div>
      `;
    }

    const parts = [];
    const slots = recipe.slots || [];
    for (let s = 0; s < slots.length; s++) {
      const slot = slots[s];
      const chosenFid = picked ? picked[s] : null;
      if (chosenFid) {
        const qty = Number(stock[chosenFid]) || 0;
        parts.push(`
          <span class="dc-slot-chip is-ok">
            <span>${escapeHtml(getFlowerName(chosenFid))} ×1</span>
            <small>余${qty}</small>
          </span>
        `);
      } else {
        const names = slot.choices.map((fid) => getFlowerName(fid)).join('/');
        parts.push(`
          <span class="dc-slot-chip is-miss">
            <span>缺：${escapeHtml(names)}</span>
          </span>
        `);
      }
    }
    return `<div class="dc-req-chips">${parts.join('')}</div>`;
  }

  function buildRecipesHtml(stock) {
    const busy = !!(pressSession && pressSession.phase === 'pressing');
    let cardsHtml = '';

    for (let i = 0; i < RECIPES.length; i++) {
      const r = RECIPES[i];
      const picked = pickRecipeIngredients(r, stock);
      const craftable = !!picked;
      const surplus = craftable && hasSurplusForPicked(picked, stock);
      const masterSell = Math.round(r.baseValue * 1.35);

      cardsHtml += `
        <article class="dc-recipe-card ${craftable ? 'is-craftable' : 'is-locked'} ${surplus ? 'has-surplus' : ''}">
          <div class="dc-recipe-top">
            <div class="dc-recipe-icon">${renderIcon(r.iconKey)}</div>
            <div class="dc-recipe-head-txt">
              <div class="dc-recipe-name-row">
                <h4>${escapeHtml(r.name)}</h4>
                ${surplus ? '<span class="dc-surplus-tag">富余可压</span>' : ''}
              </div>
              <p class="dc-recipe-desc">${escapeHtml(r.desc)}</p>
            </div>
          </div>

          <div class="dc-recipe-vals">
            <span class="dc-val-pill">
              ${renderIcon('shell', 'clay-ic-xs')}
              <span>售 ${r.baseValue}~${masterSell}</span>
            </span>
            <span class="dc-val-pill">
              ${renderIcon('ribbon', 'clay-ic-xs')}
              <span>赠礼 +${r.giftBonus} 贝壳</span>
            </span>
            <span class="dc-val-pill">
              ${renderIcon('heart', 'clay-ic-xs')}
              <span>好感 +${r.bondGain}</span>
            </span>
          </div>

          <div class="dc-recipe-req">
            ${buildRecipeReqHtml(r, stock, picked)}
          </div>

          <div class="dc-recipe-foot">
            <button
              type="button"
              class="${craftable && !busy ? 'btn-warm' : 'btn-soft'} dc-btn-craft"
              data-dc-action="craft"
              data-recipe-id="${escapeHtml(r.id)}"
              ${(!craftable || busy) ? 'disabled' : ''}
            >
              ${renderIcon('leaf', 'clay-ic-xs')}
              <span>${busy ? '押花框使用中' : (craftable ? '开始压花制作' : '鲜花库存不足')}</span>
            </button>
          </div>
        </article>
      `;
    }

    return `
      <section class="dc-section">
        <div class="dc-section-head">
          <h3>${renderIcon('flower', 'clay-ic-sm')} <span>干花手作配方（优先选用富余花材）</span></h3>
          <span class="dc-section-tip">点击配方进入三拍暖木押花</span>
        </div>
        <div class="dc-recipe-grid">${cardsHtml}</div>
      </section>
    `;
  }

  function buildInventoryHtml() {
    const items = state.items;
    let listHtml = '';

    if (items.length === 0) {
      listHtml = `
        <div class="dc-inv-empty">
          <span class="dc-inv-empty-ic">${renderIcon('basket')}</span>
          <div>
            <strong>干花手作陈列架还是空的</strong>
            <p>挑一份上方配方把富余鲜花压制成书签或花束，既能高价售出，也能装袋附赠客人或去湖畔广场赠给居民！</p>
          </div>
        </div>
      `;
    } else {
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const isMaster = it.quality === 'masterwork';
        const isWrapped = state.pendingGiftUid === it.uid;
        const usedText = it.usedFlowers && it.usedFlowers.length > 0
          ? it.usedFlowers.map((fid) => getFlowerName(fid)).join(' · ')
          : '花房精选花材';

        listHtml += `
          <div class="dc-inv-card ${isMaster ? 'is-masterwork' : 'is-standard'} ${isWrapped ? 'is-wrapped' : ''}">
            <div class="dc-inv-main">
              <div class="dc-inv-icon">${renderIcon(it.iconKey)}</div>
              <div class="dc-inv-meta">
                <div class="dc-inv-title-row">
                  <strong>${escapeHtml(it.name)}</strong>
                  <span class="dc-quality-badge ${isMaster ? 'masterwork' : 'standard'}">
                    ${renderIcon(isMaster ? 'star' : 'leaf', 'clay-ic-xs')}
                    <span>${escapeHtml(it.qualityLabel)}</span>
                  </span>
                </div>
                <div class="dc-inv-sub">
                  <span>原料：${escapeHtml(usedText)}</span>
                  <span class="dc-sep">·</span>
                  <span>赠礼 +${it.bonusCoins} 贝壳 / +${it.bondGain} 好感</span>
                </div>
              </div>
            </div>
            <div class="dc-inv-actions">
              <button
                type="button"
                class="btn-warm dc-btn-sell"
                data-dc-action="sell"
                data-uid="${escapeHtml(it.uid)}"
              >
                ${renderIcon('shell', 'clay-ic-xs')}
                <span>上架售出 (+${it.sellPrice} 贝壳)</span>
              </button>
              <button
                type="button"
                class="btn-soft dc-btn-wrap ${isWrapped ? 'is-active' : ''}"
                data-dc-action="wrap"
                data-uid="${escapeHtml(it.uid)}"
              >
                ${renderIcon('ribbon', 'clay-ic-xs')}
                <span>${isWrapped ? '已装袋·随下束花附赠！' : '装袋附赠下一客'}</span>
              </button>
            </div>
          </div>
        `;
      }
    }

    return `
      <section class="dc-section dc-inv-section">
        <div class="dc-section-head">
          <h3>
            ${renderIcon('ribbon', 'clay-ic-sm')}
            <span>干花手作陈列架</span>
            <strong class="dc-inv-count">${items.length} 件</strong>
          </h3>
          <span class="dc-section-tip">在湖畔广场可直接赠予居民换取稀缺花种</span>
        </div>
        <div class="dc-inv-list">${listHtml}</div>
      </section>
    `;
  }

  function renderModal() {
    const bodyEl = getBodyEl();
    if (!bodyEl) return;

    const stock = getStock();
    const coins = getCoins();
    const wrappedActive = hasPendingDeliveryGift();

    bodyEl.innerHTML = `
      <div class="dc-root">
        <div class="dc-intro-bar">
          <p class="dc-intro-text">
            ${renderIcon('leaf', 'clay-ic-sm')}
            <span>把富余鲜花夹进暖木押花框，三拍轻压制成发光手作！可高价上架换贝壳，也可装袋随下一单附赠或带去湖畔广场赠给小镇居民。</span>
          </p>
          <div class="dc-intro-stats">
            <span class="dc-stat-pill">
              ${renderIcon('shell', 'clay-ic-xs')}
              <span>贝壳 <strong>${coins}</strong></span>
            </span>
            <span class="dc-stat-pill">
              ${renderIcon('sparkle', 'clay-ic-xs')}
              <span>累计手作 <strong>${state.craftedTotal}</strong></span>
            </span>
            ${wrappedActive ? `<span class="dc-stat-pill is-gift-ready">${renderIcon('ribbon', 'clay-ic-xs')}<span>礼袋已备好</span></span>` : ''}
          </div>
        </div>

        ${buildPressStageHtml()}
        ${buildRecipesHtml(stock)}
        ${buildInventoryHtml()}
      </div>
    `;

    if (global.ClayIcons && typeof global.ClayIcons.hydrate === 'function') {
      global.ClayIcons.hydrate(bodyEl);
    }

    if (pressSession && pressSession.phase === 'pressing') {
      updateTimingDom(pressSession.cursorPct);
    }
  }

  // ============ 零权重 (:where) 暖釉手账基础样式（不与 style.css 冲突，缺省亦精美且零溢出） ============

  function injectBaseStyles() {
    if (styleInjected || typeof document === 'undefined' || !document.head) return;
    if (document.getElementById('drycraft-base-styles')) {
      styleInjected = true;
      return;
    }
    const style = document.createElement('style');
    style.id = 'drycraft-base-styles';
    style.textContent = `
      :where(.dc-root) {
        display: flex;
        flex-direction: column;
        gap: 14px;
        width: 100%;
        max-width: 100%;
        color: #3f2817;
        overflow-x: hidden;
      }
      :where(.dc-intro-bar) {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 14px;
        border-radius: 14px;
        background: rgba(255, 249, 236, 0.88);
        border: 1px solid rgba(185, 130, 69, 0.36);
      }
      :where(.dc-intro-text) {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        flex: 1 1 260px;
        font-size: 12.6px;
        line-height: 1.55;
        color: #5c3b21;
        margin: 0;
      }
      :where(.dc-intro-stats) {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      :where(.dc-stat-pill) {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 4px 10px;
        border-radius: 999px;
        background: #fbf1de;
        border: 1px solid rgba(185, 130, 69, 0.45);
        font-size: 12px;
        color: #563114;
        white-space: nowrap;
      }
      :where(.dc-stat-pill.is-gift-ready) {
        background: linear-gradient(180deg, #fff2cc 0%, #f5da94 100%);
        border-color: #c88d32;
        font-weight: 600;
      }
      :where(.dc-section) {
        display: flex;
        flex-direction: column;
        gap: 10px;
        min-width: 0;
      }
      :where(.dc-section-head) {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      :where(.dc-section-head h3) {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 14.5px;
        font-weight: 700;
        color: #4c2d15;
        margin: 0;
      }
      :where(.dc-section-tip) {
        font-size: 11.8px;
        color: #7d5d40;
      }
      :where(.dc-inv-count) {
        display: inline-flex;
        align-items: center;
        padding: 1px 8px;
        border-radius: 999px;
        background: rgba(217, 151, 59, 0.2);
        color: #8b5218;
        font-size: 12px;
      }

      /* 押花节奏台 */
      :where(.dc-press-stage) {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 14px 16px;
        border-radius: 16px;
        background: linear-gradient(180deg, #fffaf0 0%, #f6e7cb 100%);
        border: 1.5px solid #c9924b;
        box-shadow: 0 8px 22px rgba(72, 42, 16, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.7);
      }
      :where(.dc-press-stage.is-masterwork) {
        border-color: #d9973b;
        background: linear-gradient(180deg, #fffbef 0%, #f9e6b8 100%);
      }
      :where(.dc-press-head) {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      :where(.dc-press-title-wrap) {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }
      :where(.dc-press-ic) {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 38px;
        height: 38px;
        flex-shrink: 0;
        border-radius: 12px;
        background: #fff6e4;
        border: 1.5px solid #d19d57;
      }
      :where(.dc-press-title) {
        font-size: 15px;
        font-weight: 700;
        color: #4a2a12;
        margin: 0;
      }
      :where(.dc-press-sub) {
        font-size: 11.8px;
        color: #7c5b3e;
        margin: 2px 0 0;
      }
      :where(.dc-press-head-right) {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      :where(.dc-beat-counter) {
        padding: 4px 10px;
        border-radius: 999px;
        background: #6d411c;
        color: #fff6e2;
        font-size: 12px;
        font-weight: 700;
        white-space: nowrap;
      }
      :where(.dc-btn-mini) {
        padding: 5px 10px;
        font-size: 12px;
        min-height: 30px;
      }
      :where(.dc-press-bench) {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        padding: 10px 12px;
        border-radius: 12px;
        background: rgba(255, 252, 245, 0.78);
        border: 1px dashed rgba(169, 115, 63, 0.45);
      }
      :where(.dc-wood-board) {
        width: 100%;
        max-width: 340px;
        height: 18px;
        border-radius: 8px;
        background: linear-gradient(180deg, #9d6838 0%, #6f421d 100%);
        border: 1.5px solid #4c2b10;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 10px;
        color: #fdecc8;
        font-size: 10.5px;
        letter-spacing: 0.06em;
        transition: transform 0.14s ease;
      }
      :where(.dc-wood-bottom) {
        height: 11px;
        opacity: 0.92;
      }
      :where(.dc-wood-bolt) {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #f2be5c;
        border: 1px solid #4c2b10;
      }
      :where(.dc-press-stage.is-pressing-hit .dc-wood-top) {
        transform: translateY(5px) scaleX(0.99);
      }
      :where(.dc-press-flowers) {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 8px;
        padding: 2px 0;
      }
      :where(.dc-press-flower-chip) {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 3px 10px 3px 6px;
        border-radius: 999px;
        background: #fff9ec;
        border: 1px solid rgba(185, 130, 69, 0.42);
        font-size: 12px;
        color: #4f2f17;
      }
      :where(.dc-press-flower-img) {
        width: 22px;
        height: 22px;
        object-fit: contain;
        border-radius: 50%;
        background: #f8ecd5;
      }
      :where(.dc-beat-pips) {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
      }
      :where(.dc-beat-pip) {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        padding: 6px 8px;
        border-radius: 10px;
        background: rgba(255, 250, 239, 0.82);
        border: 1px solid rgba(185, 130, 69, 0.34);
        font-size: 11.8px;
        color: #7c5c40;
      }
      :where(.dc-beat-pip.is-active) {
        border-color: #d9973b;
        background: #fff7e0;
        color: #563114;
        font-weight: 700;
      }
      :where(.dc-beat-pip.is-perfect) {
        border-color: #d08c24;
        background: linear-gradient(180deg, #fff1c7 0%, #f6d586 100%);
        color: #563114;
        font-weight: 700;
      }
      :where(.dc-beat-pip.is-gentle) {
        border-color: #7ba372;
        background: #edf5ea;
        color: #3a5c35;
        font-weight: 600;
      }
      :where(.dc-pip-dot) {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: rgba(169, 115, 63, 0.16);
        font-size: 11px;
        font-weight: 700;
      }
      :where(.dc-timing-wrap) {
        padding: 4px 2px;
      }
      :where(.dc-timing-track) {
        position: relative;
        width: 100%;
        height: 36px;
        border-radius: 999px;
        background: linear-gradient(180deg, #6b4322 0%, #86562d 52%, #5d391b 100%);
        border: 2px solid #492a10;
        box-shadow: inset 0 3px 8px rgba(34, 18, 6, 0.45);
        overflow: hidden;
      }
      :where(.dc-golden-zone) {
        position: absolute;
        top: 2px;
        bottom: 2px;
        border-radius: 10px;
        background: linear-gradient(180deg, #ffe79b 0%, #efb849 55%, #d69328 100%);
        border-left: 2px solid #fff7d6;
        border-right: 2px solid #fff7d6;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: box-shadow 0.08s ease, filter 0.08s ease;
      }
      :where(.dc-golden-zone.is-hot) {
        box-shadow: 0 0 14px rgba(255, 224, 128, 0.92);
        filter: brightness(1.08);
      }
      :where(.dc-golden-label) {
        font-size: 11px;
        font-weight: 700;
        color: #522e0e;
        letter-spacing: 0.04em;
        white-space: nowrap;
        z-index: 1;
      }
      :where(.dc-golden-center-line) {
        position: absolute;
        top: 0;
        bottom: 0;
        left: 50%;
        width: 1px;
        background: rgba(86, 49, 20, 0.35);
      }
      :where(.dc-timing-cursor) {
        position: absolute;
        top: -2px;
        bottom: -2px;
        width: 10px;
        transform: translateX(-50%);
        border-radius: 999px;
        background: linear-gradient(180deg, #fffdf7 0%, #f5dfb0 100%);
        border: 2px solid #48270d;
        box-shadow: 0 0 8px rgba(255, 245, 214, 0.85);
        z-index: 3;
        pointer-events: none;
      }
      :where(.dc-timing-cursor.in-golden) {
        background: linear-gradient(180deg, #ffffff 0%, #ffe694 100%);
        box-shadow: 0 0 14px rgba(255, 232, 138, 1);
      }
      :where(.dc-press-feedback) {
        text-align: center;
        font-size: 12.8px;
        font-weight: 600;
        color: #5c3b21;
        margin: 0;
      }
      :where(.dc-press-feedback.is-perfect) {
        color: #a96312;
      }
      :where(.dc-press-feedback.is-gentle) {
        color: #436e48;
      }
      :where(.dc-press-controls) {
        display: flex;
        justify-content: center;
      }
      :where(.dc-press-hit-btn) {
        min-width: 200px;
        min-height: 44px;
        padding: 10px 24px;
        font-size: 15px;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
      }
      :where(.dc-key-hint) {
        font-size: 11px;
        font-weight: 500;
        opacity: 0.82;
        padding: 1px 6px;
        border-radius: 6px;
        background: rgba(255, 250, 238, 0.24);
      }

      /* 完工喜报卡片 */
      :where(.dc-result-row) {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
      }
      :where(.dc-result-badge-ic) {
        width: 46px;
        height: 46px;
        border-radius: 14px;
        background: #fff7e6;
        border: 1.5px solid #d49a47;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      :where(.dc-result-info) {
        flex: 1 1 220px;
        min-width: 0;
      }
      :where(.dc-result-title-line) {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      :where(.dc-result-title-line h3) {
        margin: 0;
        font-size: 15.5px;
        color: #462710;
      }
      :where(.dc-result-meta) {
        margin: 4px 0 6px;
        font-size: 12.2px;
        color: #6b4c30;
      }
      :where(.dc-result-stats) {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        font-size: 12px;
        color: #543419;
      }
      :where(.dc-result-stats span) {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }

      /* 配方网格 */
      :where(.dc-recipe-grid) {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
      }
      :where(.dc-recipe-card) {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 12px;
        border-radius: 14px;
        background: linear-gradient(180deg, #fffaf0 0%, #f7ebd3 100%);
        border: 1.5px solid rgba(185, 130, 69, 0.45);
        min-width: 0;
      }
      :where(.dc-recipe-card.is-locked) {
        opacity: 0.78;
        background: rgba(246, 236, 217, 0.72);
      }
      :where(.dc-recipe-top) {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        min-width: 0;
      }
      :where(.dc-recipe-icon) {
        width: 38px;
        height: 38px;
        border-radius: 11px;
        background: #fff5df;
        border: 1.5px solid rgba(185, 130, 69, 0.5);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      :where(.dc-recipe-head-txt) {
        flex: 1;
        min-width: 0;
      }
      :where(.dc-recipe-name-row) {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      :where(.dc-recipe-name-row h4) {
        margin: 0;
        font-size: 14px;
        font-weight: 700;
        color: #462811;
      }
      :where(.dc-surplus-tag) {
        font-size: 10.5px;
        font-weight: 700;
        padding: 1px 6px;
        border-radius: 999px;
        background: #e6f2e2;
        color: #3f6e44;
        border: 1px solid rgba(93, 135, 100, 0.35);
      }
      :where(.dc-recipe-desc) {
        margin: 3px 0 0;
        font-size: 11.8px;
        line-height: 1.45;
        color: #74553a;
      }
      :where(.dc-recipe-vals) {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
      }
      :where(.dc-val-pill) {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 2px 7px;
        border-radius: 999px;
        background: rgba(255, 250, 238, 0.9);
        border: 1px solid rgba(185, 130, 69, 0.32);
        font-size: 11.2px;
        color: #5c3b21;
      }
      :where(.dc-req-chips) {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
      }
      :where(.dc-slot-chip),
      :where(.dc-req-line) {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 8px;
        border-radius: 8px;
        font-size: 11.4px;
        line-height: 1.35;
      }
      :where(.dc-slot-chip.is-ok),
      :where(.dc-req-line.is-ok) {
        background: rgba(141, 179, 130, 0.18);
        color: #355939;
        border: 1px solid rgba(93, 135, 100, 0.34);
      }
      :where(.dc-slot-chip.is-miss),
      :where(.dc-req-line.is-miss) {
        background: rgba(201, 92, 104, 0.11);
        color: #8f3d47;
        border: 1px solid rgba(201, 92, 104, 0.3);
      }
      :where(.dc-slot-chip small) {
        opacity: 0.78;
        font-size: 10.5px;
      }
      :where(.dc-recipe-foot) {
        margin-top: auto;
        padding-top: 2px;
      }
      :where(.dc-btn-craft) {
        width: 100%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 8px 12px;
        font-size: 13px;
        font-weight: 700;
      }

      /* 干花手作陈列架 */
      :where(.dc-inv-list) {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      :where(.dc-inv-empty) {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 14px;
        border-radius: 14px;
        background: rgba(255, 249, 236, 0.72);
        border: 1.5px dashed rgba(185, 130, 69, 0.42);
        color: #6b4d33;
      }
      :where(.dc-inv-empty strong) {
        display: block;
        font-size: 13.5px;
        color: #4f3016;
        margin-bottom: 2px;
      }
      :where(.dc-inv-empty p) {
        margin: 0;
        font-size: 12px;
        line-height: 1.45;
      }
      :where(.dc-inv-card) {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 11px 13px;
        border-radius: 14px;
        background: linear-gradient(180deg, #fffbf2 0%, #f6e9cf 100%);
        border: 1.5px solid rgba(185, 130, 69, 0.45);
      }
      :where(.dc-inv-card.is-wrapped) {
        border-color: #d4902c;
        background: linear-gradient(180deg, #fff8e2 0%, #f6dfa8 100%);
        box-shadow: 0 4px 14px rgba(180, 118, 32, 0.16);
      }
      :where(.dc-inv-main) {
        display: flex;
        align-items: center;
        gap: 10px;
        flex: 1 1 220px;
        min-width: 0;
      }
      :where(.dc-inv-icon) {
        width: 38px;
        height: 38px;
        border-radius: 11px;
        background: #fff7e6;
        border: 1.5px solid rgba(185, 130, 69, 0.45);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      :where(.dc-inv-meta) {
        min-width: 0;
      }
      :where(.dc-inv-title-row) {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      :where(.dc-inv-title-row strong) {
        font-size: 14px;
        color: #44260f;
      }
      :where(.dc-inv-sub) {
        margin-top: 3px;
        font-size: 11.6px;
        color: #74553a;
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      :where(.dc-quality-badge) {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 1px 8px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
        white-space: nowrap;
      }
      :where(.dc-quality-badge.masterwork) {
        background: linear-gradient(180deg, #ffeaab 0%, #efc156 100%);
        color: #542e0c;
        border: 1px solid #c68621;
      }
      :where(.dc-quality-badge.standard) {
        background: #eaf4e6;
        color: #3a633e;
        border: 1px solid rgba(93, 135, 100, 0.42);
      }
      :where(.dc-inv-actions) {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 7px;
      }
      :where(.dc-btn-sell),
      :where(.dc-btn-wrap) {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        padding: 7px 11px;
        font-size: 12.2px;
        font-weight: 700;
        white-space: nowrap;
      }
      :where(.dc-btn-wrap.is-active) {
        background: linear-gradient(180deg, #ffe7a4 0%, #eab44c 100%);
        border-color: #b7791f;
        color: #4d290c;
      }

      @media (max-width: 680px) {
        :where(.dc-recipe-grid) {
          grid-template-columns: 1fr;
        }
        :where(.dc-press-stage) {
          padding: 12px;
        }
        :where(.dc-beat-pips) {
          gap: 5px;
        }
        :where(.dc-beat-pip) {
          flex-direction: column;
          padding: 5px 4px;
          font-size: 11px;
          text-align: center;
        }
        :where(.dc-press-hit-btn) {
          width: 100%;
          min-width: 0;
        }
        :where(.dc-key-hint) {
          display: none;
        }
        :where(.dc-inv-actions) {
          width: 100%;
        }
        :where(.dc-btn-sell),
        :where(.dc-btn-wrap) {
          flex: 1 1 130px;
          white-space: normal;
          text-align: center;
        }
      }
    `;
    document.head.appendChild(style);
    styleInjected = true;
  }

  // 初始化时自动从 localStorage 恢复（外部调用 loadState 时会覆盖并同步）
  loadPersistedState();

  global.ClayDryCraft = {
    RECIPES,
    getState,
    loadState,
    resetState,
    openModal,
    closeModal,
    hasPendingDeliveryGift,
    consumeDeliveryGift,
    getGiftableItems,
    consumeOneGift,
    hasCraftableAlert
  };
})(window);
