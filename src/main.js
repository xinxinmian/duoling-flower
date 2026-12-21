// src/main.js — 《多灵球的花店 · 蜜桃海边》完整主控（活体粘土客人迎客、无缝切台、晨市升级、超清明信片与手账图鉴）

(function () {
  'use strict';

  const {
    FLOWERS, FLOWER_CATEGORIES, VESSELS, WRAPS, getContainerById, UPGRADES, CUSTOMERS, DAYS_SCHEDULE,
    SHOP_RANKS, DAILY_WEATHER, ORDER_EXTRAS, TOWN_EVENTS, KEEPSAKES,
    BLIND_BOX_META, FESTIVAL_STAGES, BGM_TRACKS, ORDER_STYLES, buildOrderDialogueBeats, PLAZA_WALKS,
    evaluateBouquet,
    DAY_CURTAINS, PROTAGONIST_DIARY, STREAK_COMPLIMENTS, getStreakCompliment, RESCUE_ORDER_NOTES,
    TITLE_EPIGRAPH, formatBudgetSpeech,
    FLORAL_COMBOS, detectFloralCombos, PLANTER_SEEDS, SHOP_CAT_LINES,
    SHOP_ACHIEVEMENTS, FREE_CREATE_PROMPTS
  } = window.ClayShopData;
  const Audio = window.ClayAudio;

  // v9 新增 12 种精品花材开店赠礼库存（新开局与旧存档首次迁移自动发放）
  const V9_NEW_FLOWER_STARTER = {
    cappuccino_rose: 2,
    ice_blue_rose: 2,
    sunflower: 2,
    iceland_poppy: 1,
    delphinium: 2,
    spiraea: 2,
    babys_breath: 2,
    chamomile: 2,
    lace_flower: 1,
    winterberry: 1,
    craspedia: 2,
    fountain_grass: 2
  };

  function createFreshPlanterPots() {
    return [
      { potId: 0, tint: 'celadon', seedId: null, stage: 0, maxStage: 2, wateredToday: false },
      { potId: 1, tint: 'terracotta', seedId: null, stage: 0, maxStage: 3, wateredToday: false },
      { potId: 2, tint: 'cream', seedId: null, stage: 0, maxStage: 2, wateredToday: false }
    ];
  }

  function createFreshSeeds() {
    return { lily: 1, peony: 1, fairy_kiss: 0, ranunculus: 0, lychee_rose: 0, tulip: 0 };
  }

  function createFreshStock() {
    return {
      ...Object.fromEntries(FLOWERS.filter(f=>f.fresh).map(f=>[f.id,4])),
      magnolia: 2,
      rose: 2,
      hydrangea: 2,
      lavender: 2,
      willow: 2,
      camellia: 1,
      ginkgo: 1,
      lily: 1,
      gerbera: 1,
      fairy_kiss: 1,
      lychee_rose: 1,
      peony: 1,
      tulip: 1,
      ranunculus: 0,
      lisianthus: 0,
      eucalyptus: 1,
      ...V9_NEW_FLOWER_STARTER,
      ...Object.fromEntries(FLOWERS.map(f=>[f.id,6]))
    };
  }

  // 全局存档状态
  const state = {
    started: false,
    mode: 'lobby', // 'lobby' | 'studio'
    containerTab: 'vase', // 'vase' | 'wrap'（🏺 瓶花插花模式 / 💐 花壳与包装纸模式）
    dayIndex: 0,
    orderIndex: 0,
    freeMode: false,
    sandboxMode: false, // 随时可一键切入无任务约束的「🎨 自由创作室」，不影响 7 日剧情进度！
    mysteryMode: false, // 神秘花语悬赏解谜模式（不影响 7 日主线订单进度）
    activeMysteryPuzzle: null,
    coins: 120,
    dayEarned: 0,
    wholesaleDiscount: false,
    stock: createFreshStock(),
    unlockedVessels: [...VESSELS,...WRAPS].map(v=>v.id),
    ownedUpgrades: [],
    tipBonus: 0,
    priceBonus: 0,
    album: [],
    albumFilter: 'all', // 'all' | 'fav'
    lastPostcardDataUrl: '',
    lastSavedWorkId: null,
    lastDeliveryCtx: null,
    sealingExisting: false,
    currentShareDataUrl: '',
    currentShareTitle: '我的暖灯花束',
    selectedWax: 'burgundy',
    currentOrder: null,
    guideOpen: false,
    practiceDone: [false, false, false, false], // 侧面自习手账里的 4 项自愿实操打卡
    completedStoryIds: [], // 已点亮的 14 份主线/居民暗线心意 ID
    unreadLetters: 0,
    askedCurrentOrder: false,
    weatherOverride: null,
    tempTipBonus: 0,
    eventCursor: 0,
    lastRankLevel: 1,
    rescueInjectedForOrder: null,
    ownedKeepsakes: [], // 居民以物易物赠予并摆上前景贝壳柜台的纪念信物 (customerId 列表)
    beachDigsLeft: 6,
    beachBoard: null,
    beachDoubleNext: false,
    beachHaulShells: 0,
    beachHaulFlowers: 0,
    festivalStage: 0, // 0..3（第 7 日暖灯花祭 3 阶段共同筹备基金）
    blindBoxBoughtToday: 0,
    plazaClaimedToday: false,
    plazaLanternWishedToday: false,
    plazaLanternsToday: [],
    bgmTrack: 'waltz',
    marketTab: 'shop',
    activeTwist: null, // { custId, desc, checkFn, reward, done }
    twistShownForOrder: null,
    sStreak: 0, // 连续 S 级暖灯连胜数（持久化）
    storyTab: 'villagers', // 'villagers' | 'diary' | 'combos' | 'badges'
    discoveredCombos: [],
    unlockedAchievements: [],
    bestStreak: 0,
    totalDelivered: 0,
    finaleCompleted: false,
    freePromptIdx: 0,
    beachEverDug: false,
    planterHarvested: 0,
    catGiftClaimedToday: false,
    catPetCount: 0,
    studioLighting: 'morning',
    planterSeeds: createFreshSeeds(),
    planterPots: createFreshPlanterPots(),
    selectedSeedId: 'lily',
    flowerCatFilter: 'all',
    marketCatFilter: 'all',
    craftDrawerOpen: false,
    craftDrawerTab: 'wrap',
    v9StarterGranted: true
  };

  const PORTFOLIO_STORAGE_KEY = 'duoling_peach_portfolio_v1';
  const STORY_STORAGE_KEY = 'duoling_peach_story_v1';
  const KEEPSAKES_STORAGE_KEY = 'duoling_peach_keepsakes_v1';
  const STREAK_STORAGE_KEY = 'duoling_peach_streak_v1';
  const COMBOS_STORAGE_KEY = 'duoling_peach_combos_v1';
  const ACH_STORAGE_KEY = 'duoling_peach_ach_v1';
  const SAVES_STORAGE_KEY = 'duoling_peach_saves_v1';
  const SETTINGS_STORAGE_KEY = 'duoling_peach_settings_v1';

  let lastNotifiedComboKey = '';
  let catBubbleTimer = null;
  const achBannerQueue = [];
  let achBannerActive = false;

  function loadAchievements() {
    try {
      const raw = localStorage.getItem(ACH_STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) state.unlockedAchievements = Array.from(new Set(arr));
      }
    } catch (e) {}
  }

  function saveAchievements() {
    try {
      localStorage.setItem(ACH_STORAGE_KEY, JSON.stringify(state.unlockedAchievements || []));
    } catch (e) {}
  }

  function pumpAchBanner() {
    if (achBannerActive || achBannerQueue.length === 0) return;
    const item = achBannerQueue.shift();
    const banner = $('ach-banner');
    const icEl = $('ach-banner-ic');
    const nameEl = $('ach-banner-name');
    if (!banner || !item) return;
    achBannerActive = true;
    if (icEl) setIconEl(icEl, item.iconKey || 'trophy');
    if (nameEl) nameEl.textContent = `${item.name}（${(state.unlockedAchievements || []).length}/${(SHOP_ACHIEVEMENTS || []).length}）`;
    banner.classList.remove('hidden');
    if (Audio && typeof Audio.playSaveChime === 'function') Audio.playSaveChime();
    setTimeout(() => {
      banner.classList.add('hidden');
      achBannerActive = false;
      setTimeout(pumpAchBanner, 220);
    }, 3200);
  }

  function unlockAchievement(id) {
    if (!id || !Array.isArray(SHOP_ACHIEVEMENTS)) return false;
    if (!Array.isArray(state.unlockedAchievements)) state.unlockedAchievements = [];
    if (state.unlockedAchievements.includes(id)) return false;
    const meta = SHOP_ACHIEVEMENTS.find((a) => a.id === id);
    if (!meta) return false;
    state.unlockedAchievements.push(id);
    saveAchievements();
    achBannerQueue.push(meta);
    pumpAchBanner();
    return true;
  }

  function checkAllAchievements() {
    if (state.totalDelivered >= 1 || state.completedStoryIds.length >= 1) unlockAchievement('first_bloom');
    if (state.askedCurrentOrder) unlockAchievement('deep_listener');
    if ((state.discoveredCombos || []).length >= 1) unlockAchievement('floral_alchemist');
    if ((state.discoveredCombos || []).length >= 4) unlockAchievement('floral_master');
    if (state.catGiftClaimedToday || state.catPetCount >= 1 || state.album.some(it=>it.favorite)) unlockAchievement('malt_friend');
    if (state.beachEverDug) unlockAchievement('cove_hunter');
    if (state.plazaLanternWishedToday || (state.plazaLanternsToday || []).length >= 1) unlockAchievement('lake_wisher');
    if (state.planterHarvested >= 1) unlockAchievement('window_gardener');
    if ((state.sStreak || 0) >= 3 || (state.bestStreak || 0) >= 3) unlockAchievement('streak_three');
    if ((state.ownedUpgrades || []).length >= 2) unlockAchievement('cozy_atelier');
    if ((state.ownedKeepsakes || []).length >= 6) unlockAchievement('all_keepsakes');
    if (state.finaleCompleted || state.freeMode) unlockAchievement('festival_graduate');
  }

  function loadDiscoveredCombos() {
    try {
      const raw = localStorage.getItem(COMBOS_STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) state.discoveredCombos = Array.from(new Set(arr));
      }
    } catch (e) {}
  }

  function saveDiscoveredCombos() {
    try {
      localStorage.setItem(COMBOS_STORAGE_KEY, JSON.stringify(state.discoveredCombos || []));
    } catch (e) {}
  }

  const settings = {
    bgmVol: 0.75,
    sfxVol: 0.85,
    ambience: true,
    muted: false,
    softGuide: true,
    aaaQuality: 'ultra',
    aaaParallax: true,
    aaaParticles: true,
    aaaCeremony: true,
    aaaAudioDirector: true
  };

  // ============ v8 AAA 电影级导演中枢状态与工具函数 ============
  let currentAAAScene = 'title';
  let sceneBeforeTheater = 'lobby';
  let activePlazaCustomerId = 'milo';
  let hudDisplayedCoins = null;
  let hudCoinRollRaf = 0;
  let photoMoodIndex = 0;
  let syncingAAAPrefs = false;
  const PHOTO_MOOD_CYCLE = [
    { key: 'auto', label: '光影：自动' },
    { key: 'morning', label: '光影：晨光' },
    { key: 'dusk', label: '光影：暮霞' },
    { key: 'starlight', label: '光影：星夜' },
    { key: 'rain', label: '光影：细雨' },
    { key: 'lantern', label: '光影：暖灯' }
  ];

  function isQuickPreviewUrl() {
    return /[?&](chapter=ch[0-7]|finale=1|aaa_demo=|aaa_photo=|aaa_settings=|v9_studio=1|v9_guide=1)/i.test(window.location.search || '');
  }

  function setAAAScene(sceneName) {
    if (!sceneName) return;
    currentAAAScene = sceneName;
    if (window.ClayAAARenderer && typeof window.ClayAAARenderer.setScene === 'function') {
      window.ClayAAARenderer.setScene(sceneName);
    }
    if (window.ClayAudioDirector && typeof window.ClayAudioDirector.setScene === 'function') {
      window.ClayAudioDirector.setScene(sceneName);
    }
  }

  function setAAASpeaker(speakerId) {
    if (window.ClayAudioDirector && typeof window.ClayAudioDirector.setActiveSpeaker === 'function') {
      window.ClayAudioDirector.setActiveSpeaker(speakerId || null);
    }
  }

  function syncStudioLoupeUI(enabled) {
    const btn = $('btn-studio-loupe');
    if (!btn) return;
    const on = !!enabled;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  function resetStudioLoupe() {
    if (workbench && typeof workbench.setLoupeMode === 'function') {
      workbench.setLoupeMode(false);
    }
    syncStudioLoupeUI(false);
  }

  function applyAAAPreferences() {
    const q = (settings.aaaQuality === 'high' || settings.aaaQuality === 'perf') ? settings.aaaQuality : 'ultra';
    const nextParallax = !!settings.aaaParallax;
    const nextParticles = !!settings.aaaParticles;
    const nextCeremony = !!settings.aaaCeremony;
    const nextAudioDir = !!settings.aaaAudioDirector;
    settings.aaaQuality = q;
    settings.aaaParallax = nextParallax;
    settings.aaaParticles = nextParticles;
    settings.aaaCeremony = nextCeremony;
    settings.aaaAudioDirector = nextAudioDir;
    if (document.documentElement) {
      document.documentElement.setAttribute('data-aaa-quality', q);
    }
    syncingAAAPrefs = true;
    try {
      if (window.ClayAAARenderer) {
        if (typeof window.ClayAAARenderer.setQuality === 'function') window.ClayAAARenderer.setQuality(q);
        if (typeof window.ClayAAARenderer.setParallaxEnabled === 'function') window.ClayAAARenderer.setParallaxEnabled(nextParallax);
        if (typeof window.ClayAAARenderer.setParticlesEnabled === 'function') window.ClayAAARenderer.setParticlesEnabled(nextParticles);
      }
      if (workbench && typeof workbench.setQuality === 'function') {
        workbench.setQuality(q);
      }
      if (window.ClayAAACeremony && typeof window.ClayAAACeremony.setEnabled === 'function') {
        window.ClayAAACeremony.setEnabled(nextCeremony);
      }
      if (window.ClayAudioDirector && typeof window.ClayAudioDirector.setEnabled === 'function') {
        window.ClayAudioDirector.setEnabled(nextAudioDir);
      }
    } finally {
      syncingAAAPrefs = false;
    }
  }

  function runAAASceneCut(label, midpointFn, opts = {}) {
    const fn = typeof midpointFn === 'function' ? midpointFn : () => {};
    if (opts.instant || !window.ClayAAARenderer || typeof window.ClayAAARenderer.playTransition !== 'function') {
      fn();
      return;
    }
    window.ClayAAARenderer.playTransition(label || '', fn, opts);
  }

  function animateHudCoins(targetVal, instant = false) {
    const el = $('hud-coins');
    const target = Math.max(0, Math.round(Number(targetVal) || 0));
    if (!el) {
      hudDisplayedCoins = target;
      return;
    }
    if (hudCoinRollRaf) {
      cancelAnimationFrame(hudCoinRollRaf);
      hudCoinRollRaf = 0;
    }
    const pill = el.closest('.coin-pill');
    if (instant || hudDisplayedCoins === null || hudDisplayedCoins === target) {
      hudDisplayedCoins = target;
      el.textContent = String(target);
      if (pill) pill.classList.remove('coin-rolling');
      return;
    }
    const from = hudDisplayedCoins;
    const diff = target - from;
    const dur = Math.min(520, Math.max(240, Math.abs(diff) * 5));
    const startTs = performance.now();
    if (pill) pill.classList.add('coin-rolling');
    const step = (now) => {
      const p = Math.min(1, (now - startTs) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = Math.round(from + diff * eased);
      hudDisplayedCoins = val;
      el.textContent = String(val);
      if (p < 1) {
        hudCoinRollRaf = requestAnimationFrame(step);
      } else {
        hudDisplayedCoins = target;
        el.textContent = String(target);
        hudCoinRollRaf = 0;
        if (pill) pill.classList.remove('coin-rolling');
      }
    };
    hudCoinRollRaf = requestAnimationFrame(step);
  }

  function syncPhotoHudUI() {
    const st = (window.ClayAAARenderer && typeof window.ClayAAARenderer.getState === 'function')
      ? window.ClayAAARenderer.getState()
      : { photoMode: document.body && document.body.classList.contains('aaa-photo-mode'), letterbox: document.body && document.body.classList.contains('aaa-letterbox'), lightingOverride: 'auto' };
    const topBtn = $('btn-photo-mode');
    if (topBtn) {
      topBtn.classList.toggle('active', !!st.photoMode);
      topBtn.setAttribute('aria-pressed', st.photoMode ? 'true' : 'false');
    }
    const lbBtn = $('btn-photo-letterbox');
    if (lbBtn) {
      lbBtn.classList.toggle('active', !!st.letterbox);
      lbBtn.setAttribute('aria-pressed', st.letterbox ? 'true' : 'false');
    }
    const curMoodKey = st.lightingOverride || 'auto';
    const foundIdx = PHOTO_MOOD_CYCLE.findIndex((m) => m.key === curMoodKey);
    if (foundIdx >= 0) photoMoodIndex = foundIdx;
    const moodLbl = $('photo-mood-label');
    if (moodLbl) {
      moodLbl.textContent = (PHOTO_MOOD_CYCLE[photoMoodIndex] && PHOTO_MOOD_CYCLE[photoMoodIndex].label) || '光影：自动';
    }
  }

  function setPhotoModeActive(active, opts = {}) {
    const next = !!active;
    if (next) {
      setTownDrawerOpen(false);
      const sm = $('settings-modal');
      if (sm) sm.classList.add('hidden');
      setGuideDrawer(false);
      closeCraftDrawer();
      hideGrandmaToolNote();
    }
    if (window.ClayAAARenderer && typeof window.ClayAAARenderer.setPhotoMode === 'function') {
      window.ClayAAARenderer.setPhotoMode(next, opts);
    } else if (document.body) {
      document.body.classList.toggle('aaa-photo-mode', next);
    }
    if (!next) {
      photoMoodIndex = 0;
      const w = getCurrentWeather();
      const actor = window.ClayNpcActor || window.NpcActor;
      if (actor && typeof actor.setEnvironmentMood === 'function') {
        actor.setEnvironmentMood((w && w.id) || 'sunny');
      }
    } else if (opts && typeof opts.lighting === 'string' && opts.lighting !== 'auto') {
      const actor = window.ClayNpcActor || window.NpcActor;
      if (actor && typeof actor.setEnvironmentMood === 'function') {
        actor.setEnvironmentMood(opts.lighting);
      }
    }
    syncPhotoHudUI();
    return next;
  }

  function updateStudioHarmonyAura(combosOverride) {
    if (!workbench || typeof workbench.setHarmonyLevel !== 'function') return;
    const stems = workbench.stems || [];
    if (stems.length === 0) {
      workbench.setHarmonyLevel(0, '');
      return;
    }
    const combos = Array.isArray(combosOverride)
      ? combosOverride
      : (typeof detectFloralCombos === 'function' ? detectFloralCombos(stems) : []);
    const evalOrd = (!state.sandboxMode && !state.mysteryMode && state.currentOrder)
      ? state.currentOrder
      : { wantVessel: null, wantFlowers: [], minStems: 2, maxStems: 9 };
    const ev = evaluateBouquet(stems, workbench.vesselId, evalOrd, state.unlockedVessels);
    const score01 = Math.max(0, Math.min(1, ((ev && ev.total) || 0) / 100));
    const comboName = combos.length ? combos.map((c) => c.name).join(' · ') : '';
    workbench.setHarmonyLevel(score01, comboName);
  }

  function playBookOpenSfx() {
    if (Audio && typeof Audio.playBookTurn === 'function') Audio.playBookTurn();
    else if (Audio && typeof Audio.playUiClick === 'function') Audio.playUiClick();
  }

  function ic(name, extraClass = '') {
    if (window.ClayIcons && typeof window.ClayIcons.get === 'function') {
      return window.ClayIcons.get(name, extraClass);
    }
    return '';
  }

  function setIconEl(el, name, extraClass = '') {
    if (!el) return;
    el.setAttribute('data-icon', name);
    if (window.ClayIcons && typeof window.ClayIcons.hydrate === 'function') {
      window.ClayIcons.hydrate(el.parentElement || el);
    } else if (window.ClayIcons && typeof window.ClayIcons.get === 'function') {
      el.innerHTML = window.ClayIcons.get(name, extraClass);
    }
  }

  function hydrateIcons(root) {
    if (window.ClayIcons && typeof window.ClayIcons.hydrate === 'function') {
      window.ClayIcons.hydrate(root || document);
    }
  }

  function syncMuteIcon() {
    const muteIc = $('mute-ic');
    if (muteIc) {
      setIconEl(muteIc, settings.muted ? 'soundOff' : 'soundOn');
    }
  }

  function setTownDrawerOpen(open) {
    const drawer = $('town-drawer');
    const btn = $('btn-town-drawer');
    if (!drawer) return;
    const changed = drawer.classList.contains('hidden') === !!open;
    drawer.classList.toggle('hidden', !open);
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (changed) notifyOnboard('town_drawer_toggled', { open: !!open });
  }

  function syncSandboxToggleLabel(active) {
    const fcBtn = $('btn-free-create');
    const fcLabel = $('free-create-label');
    if (fcBtn) fcBtn.classList.toggle('active-mode', !!active);
    if (fcLabel) fcLabel.textContent = active ? '返回营业' : '自由创作';
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          if (typeof parsed.bgmVol === 'number') settings.bgmVol = Math.max(0, Math.min(1, parsed.bgmVol));
          if (typeof parsed.sfxVol === 'number') settings.sfxVol = Math.max(0, Math.min(1, parsed.sfxVol));
          if (typeof parsed.ambience === 'boolean') settings.ambience = parsed.ambience;
          if (typeof parsed.muted === 'boolean') settings.muted = parsed.muted;
          if (typeof parsed.softGuide === 'boolean') settings.softGuide = parsed.softGuide;
          if (parsed.aaaQuality === 'ultra' || parsed.aaaQuality === 'high' || parsed.aaaQuality === 'perf') {
            settings.aaaQuality = parsed.aaaQuality;
          }
          if (typeof parsed.aaaParallax === 'boolean') settings.aaaParallax = parsed.aaaParallax;
          if (typeof parsed.aaaParticles === 'boolean') settings.aaaParticles = parsed.aaaParticles;
          if (typeof parsed.aaaCeremony === 'boolean') settings.aaaCeremony = parsed.aaaCeremony;
          if (typeof parsed.aaaAudioDirector === 'boolean') settings.aaaAudioDirector = parsed.aaaAudioDirector;
        }
      }
    } catch (_) {}
    if (window.ClayOnboarding && typeof window.ClayOnboarding.isEnabled === 'function') {
      try {
        const rawSet = localStorage.getItem(SETTINGS_STORAGE_KEY);
        if (!rawSet) settings.softGuide = window.ClayOnboarding.isEnabled();
      } catch (_) {}
    }
    if (Audio && typeof Audio.applySettings === 'function') {
      Audio.applySettings({
        bgmVol: settings.bgmVol,
        sfxVol: settings.sfxVol,
        ambience: settings.ambience,
        muted: settings.muted
      });
    }
    applyAAAPreferences();
    syncMuteIcon();
  }

  function saveSettings() {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch (_) {}
  }

  function loadSavesStore() {
    const empty = { auto: null, slots: [null, null, null] };
    try {
      const raw = localStorage.getItem(SAVES_STORAGE_KEY);
      if (!raw) return empty;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return empty;
      const slots = Array.isArray(parsed.slots) ? parsed.slots.slice(0, 3) : [null, null, null];
      while (slots.length < 3) slots.push(null);
      return { auto: parsed.auto || null, slots };
    } catch (_) {
      return empty;
    }
  }

  function saveSavesStore(store) {
    try {
      localStorage.setItem(SAVES_STORAGE_KEY, JSON.stringify(store));
      return true;
    } catch (_) {showToast('存档写入失败，请保留此页面并检查存储空间');return false}
  }

  function buildStateSnapshot() {
    const rank = getCurrentRank();
    const unlockedVessels = state.unlockedVessels.filter((id) => getContainerById(id).kind !== 'wrap');
    const unlockedWraps = state.unlockedVessels.filter((id) => getContainerById(id).kind === 'wrap');
    const dayNum = Math.min(DAYS_SCHEDULE.length, (state.dayIndex || 0) + 1);
    return {
      version: 2,
      savedAt: formatDateShort(),
      savedTs: Date.now(),
      morning: state.morning ? JSON.parse(JSON.stringify(state.morning)) : null,
      visitPlan: state.visitPlan, dayIndex: state.dayIndex,
      orderIndexInDay: state.orderIndex,
      freeMode: !!state.freeMode,
      coins: state.coins,
      dayEarned: state.dayEarned, salesBook:ledger(state), business:JSON.parse(JSON.stringify(FlowerBooks.book(state))),
      inventory: { ...state.stock },
      draft: !state.business.advance&&!state.business.closing&&workbench?.stems?.length&&!state.mysteryMode ? workbench.getSnapshot():null,
      tableItems: state.tableItems, trimmed:state.trimmed,
      unlockedVessels,
      unlockedWraps,
      unlockedAllContainers: [...state.unlockedVessels],
      unlockedUpgrades: [...state.ownedUpgrades],
      wholesaleDiscount: !!state.wholesaleDiscount,
      tipBonus: state.tipBonus,
      priceBonus: state.priceBonus,
      sStreak: state.sStreak || 0,
      keepsakes: [...state.ownedKeepsakes],
      storyState: {
        completedStoryIds: [...state.completedStoryIds],
        unreadLetters: state.unreadLetters || 0,
        eventCursor: state.eventCursor || 0,
        lastRankLevel: state.lastRankLevel || 1
      },
      beachState: {
        digsLeft: state.beachDigsLeft,
        doubleNext: !!state.beachDoubleNext,
        haulShells: state.beachHaulShells || 0,
        haulFlowers: state.beachHaulFlowers || 0,
        board: state.beachBoard ? JSON.parse(JSON.stringify(state.beachBoard)) : null
      },
      weatherOverride: state.weatherOverride || null,
      tempTipBonus: state.tempTipBonus || 0,
      festivalStage: state.festivalStage || 0,
      blindBoxBoughtToday: state.blindBoxBoughtToday || 0,
      plazaClaimedToday: !!state.plazaClaimedToday,
      plazaLanternWishedToday: !!state.plazaLanternWishedToday,
      plazaLanternsToday: Array.isArray(state.plazaLanternsToday) ? state.plazaLanternsToday.slice(-6) : [],
      discoveredCombos: Array.isArray(state.discoveredCombos) ? [...state.discoveredCombos] : [],
      unlockedAchievements: Array.isArray(state.unlockedAchievements) ? [...state.unlockedAchievements] : [],
      bestStreak: state.bestStreak || 0,
      totalDelivered: state.totalDelivered || 0,
      finaleCompleted: !!state.finaleCompleted,
      beachEverDug: !!state.beachEverDug,
      planterHarvested: state.planterHarvested || 0,
      catGiftClaimedToday: !!state.catGiftClaimedToday,
      catPetCount: state.catPetCount || 0,
      studioLighting: state.studioLighting || 'morning',
      planterSeeds: { ...createFreshSeeds(), ...(state.planterSeeds || {}) },
      planterPots: Array.isArray(state.planterPots) ? JSON.parse(JSON.stringify(state.planterPots)) : createFreshPlanterPots(),
      bgmTrack: state.bgmTrack || 'waltz',
      v9StarterGranted: true,
      dryCraft: (window.ClayDryCraft && typeof window.ClayDryCraft.getState === 'function') ? window.ClayDryCraft.getState() : null,
      mystery: (window.ClayMystery && typeof window.ClayMystery.getState === 'function') ? window.ClayMystery.getState() : null,
      bonds: (window.ClayBonds && typeof window.ClayBonds.getState === 'function') ? window.ClayBonds.getState() : null,
      storyTheater: (window.ClayStoryTheater && typeof window.ClayStoryTheater.getState === 'function') ? window.ClayStoryTheater.getState() : null,
      summary: {
        dayLabel: '第 '+FlowerBooks.book(state).day+' 日',
        coins: state.coins,
        rankStars: rank.stars,
        rankName: rank.name,
        litCount: state.completedStoryIds.length,
        streak: state.sStreak || 0
      }
    };
  }

  function autoSaveNow() {
    if (!state.started || state.sandboxMode) return;
    const store = loadSavesStore();
    store.auto = buildStateSnapshot();
    return saveSavesStore(store);
  }
  window.addEventListener('pagehide',()=>{if(state.mode==='studio')autoSaveNow()});
  let pendingDraft;
  function saveDraft(){
    clearTimeout(pendingDraft);
    if(state.mode==='studio')pendingDraft=setTimeout(()=>{if(state.mode==='studio')autoSaveNow()},300)
  }

  function ledger(snapshot) {
    const book = snapshot?.salesBook || {};
    return {year:new Date().getFullYear(), gross:Number(book.gross)||0, lifetimeNet:Number(book.lifetimeNet ?? book.net)||0,
      net:book.year===new Date().getFullYear()?Number(book.net)||0:0};
  }
  function salesRows(snapshot) {
    const book=ledger(snapshot);
    return [['今年净收益',book.net],['累计收入',book.gross],['可用余额',snapshot?.coins??120]];
  }
  function getLatestContinueSnapshot() {
    const store = loadSavesStore();
    if (store.auto) return store.auto;
    const valid = store.slots.filter(Boolean);
    if (!valid.length) return null;
    valid.sort((a, b) => (b.savedTs || 0) - (a.savedTs || 0));
    return valid[0];
  }

  function resetToFreshGameState() {
    cancelLobbyChoreography();
    state.morning = BayMorning.fresh();
    state.visitPlan=window.ClayShopData.planVisits();
    state.dayIndex = 0;
    state.orderIndex = 0;
    state.freeMode = false;
    state.sandboxMode = false;
    state.mysteryMode = false;
    state.activeMysteryPuzzle = null;
    state.coins = 120; state.salesBook=ledger(null);state.business=FlowerBooks.fresh();
    state.dayEarned = 0;
    state.wholesaleDiscount = false;
    state.tableItems=null;state.trimmed={};
    state.stock = createFreshStock();
    state.unlockedVessels = [...VESSELS,...WRAPS].map(v=>v.id);
    state.ownedUpgrades = [];
    state.tipBonus = 0;
    state.priceBonus = 0;
    state.currentOrder = null;
    state.completedStoryIds = [];
    state.unreadLetters = 0;
    state.askedCurrentOrder = false;
    state.weatherOverride = null;
    state.tempTipBonus = 0;
    state.eventCursor = 0;
    state.lastRankLevel = 1;
    state.rescueInjectedForOrder = null;
    state.ownedKeepsakes = [];
    state.sStreak = 0;
    state.beachDigsLeft = 6;
    state.beachBoard = null;
    state.beachDoubleNext = false;
    state.beachHaulShells = 0;
    state.beachHaulFlowers = 0;
    state.festivalStage = 0;
    state.blindBoxBoughtToday = 0;
    state.plazaClaimedToday = false;
    state.plazaLanternWishedToday = false;
    state.plazaLanternsToday = [];
    state.catGiftClaimedToday = false;
    state.bestStreak = 0;
    state.totalDelivered = 0;
    state.finaleCompleted = false;
    state.beachEverDug = false;
    state.planterHarvested = 0;
    state.studioLighting = 'morning';
    state.planterSeeds = createFreshSeeds();
    state.planterPots = createFreshPlanterPots();
    state.selectedSeedId = 'lily';
    state.flowerCatFilter = 'all';
    state.marketCatFilter = 'all';
    state.v9StarterGranted = true;
    closeCraftDrawer();
    hideGrandmaToolNote();
    lastNotifiedComboKey = '';
    hudDisplayedCoins = state.coins;
    if (workbench && typeof workbench.setLightingMode === 'function') workbench.setLightingMode('morning');
    if (window.ClayAAARenderer && typeof window.ClayAAARenderer.setStudioMood === 'function') {
      window.ClayAAARenderer.setStudioMood('morning');
    }
    resetStudioLoupe();
    state.bgmTrack = 'waltz';
    state.marketTab = 'shop';
    if (Audio && typeof Audio.setBgmTrack === 'function') Audio.setBgmTrack('waltz');
    state.activeTwist = null;
    state.twistShownForOrder = null;
    saveStoryProgress();
    saveKeepsakes();
    saveStreak();
    if (window.ClayDryCraft && typeof window.ClayDryCraft.resetState === 'function') window.ClayDryCraft.resetState();
    if (window.ClayMystery && typeof window.ClayMystery.resetState === 'function') window.ClayMystery.resetState();
    if (window.ClayBonds && typeof window.ClayBonds.resetState === 'function') window.ClayBonds.resetState();
    if (window.ClayStoryTheater && typeof window.ClayStoryTheater.resetState === 'function') window.ClayStoryTheater.resetState();
    if (workbench) {
      workbench.clearBouquet();
      if (typeof workbench.setLiveAnimation === 'function') workbench.setLiveAnimation(false);
    }
    clearUndoHistory();
    syncSandboxToggleLabel(false);
    syncMysteryStudioUI();
  }

  function hideTownScenes() {
    if (typeof stopBeachAmbientTimers === 'function') stopBeachAmbientTimers();
    ['market-view', 'beach-view', 'plaza-view'].forEach((id) => {
      const el = $(id);
      if (el) el.classList.add('hidden');
    });
  }

  let marketFromClosing=false;
  function returnToFlowerShop() {
    if(marketFromClosing){
      marketFromClosing=false;
      hideTownScenes();
      $('de-coins').textContent=state.coins+' 贝壳';
      $('dayend-modal').classList.remove('hidden');
      return;
    }
    hideTownScenes();
    if (state.mode === 'studio') {
      elStudio.classList.remove('hidden');
      if (workbench && typeof workbench.setLiveAnimation === 'function') workbench.setLiveAnimation(true);
      setAAAScene('studio');
      syncMysteryStudioUI();
      renderVesselRail();
      renderFlowerTray();
      updateStudioGuidance();
    } else {
      elLobby.classList.remove('hidden');
      if(state.currentOrder?.openDesign)renderLobbyReqVisual(state.currentOrder);
      setAAAScene('lobby');
    }
    Audio.playDoorBell();
    if (window.ClayOnboarding && typeof window.ClayOnboarding.reposition === 'function') {
      window.ClayOnboarding.reposition();
    }
  }

  function closeAllModals() {
    setTownDrawerOpen(false);
    if (window.ClayDryCraft && typeof window.ClayDryCraft.closeModal === 'function') {
      window.ClayDryCraft.closeModal();
    }
    if (window.ClayMystery && typeof window.ClayMystery.closeModal === 'function') {
      window.ClayMystery.closeModal();
    }
    if (window.ClayStoryTheater && typeof window.ClayStoryTheater.closeModal === 'function') {
      window.ClayStoryTheater.closeModal();
    }
    [
      'story-theater-modal', 'guide-modal',
      'story-modal', 'planter-modal', 'drycraft-modal', 'mystery-modal',
      'finale-modal', 'album-modal', 'share-modal',
      'collect-modal', 'seal-modal', 'settings-modal', 'save-modal', 'result-modal',
      'event-modal', 'dayend-modal'
    ].forEach((id) => {
      const el = $(id);
      if (el) el.classList.add('hidden');
    });
    setGuideDrawer(false);
    closeCraftDrawer();
    hideGrandmaToolNote();
  }

  function applyStateSnapshot(snap) {
    if (!snap || typeof snap !== 'object') return false;
    cancelLobbyChoreography();
    closeAllModals();

    state.started = true;
    state.mode = 'lobby';
    state.sandboxMode = false;
    state.mysteryMode = false;
    state.activeMysteryPuzzle = null;
    state.tableItems=snap.tableItems||null;state.trimmed=snap.trimmed||{};
    state.morning = snap.morning || null; // 已开业的旧存档不打断
    state.dayIndex = Math.max(0, Math.min(DAYS_SCHEDULE.length - 1, Number(snap.dayIndex) || 0));
    state.orderIndex = Math.max(0, Number(snap.orderIndexInDay) || 0);
    state.freeMode = !!snap.freeMode;
    const preserve=state.freeMode?14:state.dayIndex*2+state.orderIndex+(snap.morning?.open?1:0);
    state.visitPlan=window.ClayShopData.planVisits(snap.visitPlan,preserve);
    const dayObj = DAYS_SCHEDULE[state.dayIndex];
    if (!state.freeMode && dayObj && state.orderIndex >= dayObj.orders.length) {
      state.orderIndex = 0;
    }
    state.coins = Number.isFinite(Number(snap.coins)) ? Number(snap.coins) : 120;
    state.business={...FlowerBooks.fresh(state.freeMode?8:state.dayIndex+1),...snap.business};
    state.salesBook=ledger(snap); state.dayEarned = Number(snap.dayEarned) || 0;
    state.stock = { ...createFreshStock(), ...(snap.inventory || {}) };
    if (!snap.v9StarterGranted) {
      Object.keys(V9_NEW_FLOWER_STARTER).forEach((fid) => {
        const curVal = snap.inventory && Object.prototype.hasOwnProperty.call(snap.inventory, fid)
          ? (Number(snap.inventory[fid]) || 0)
          : 0;
        state.stock[fid] = Math.max(curVal, V9_NEW_FLOWER_STARTER[fid]);
      });
    }
    state.v9StarterGranted = true;

    if (Array.isArray(snap.unlockedAllContainers) && snap.unlockedAllContainers.length) {
      state.unlockedVessels = [...snap.unlockedAllContainers];
    } else {
      const merged = [
        ...(Array.isArray(snap.unlockedVessels) ? snap.unlockedVessels : ['celadon', 'terracotta']),
        ...(Array.isArray(snap.unlockedWraps) ? snap.unlockedWraps : ['kraft', 'cream_silk'])
      ];
      state.unlockedVessels = Array.from(new Set(merged));
    }
    state.unlockedVessels = [...VESSELS,...WRAPS].map(v=>v.id);
    state.ownedUpgrades = Array.isArray(snap.unlockedUpgrades) ? [...snap.unlockedUpgrades] : [];
    state.wholesaleDiscount = !!snap.wholesaleDiscount;
    state.tipBonus = Number(snap.tipBonus) || 0;
    state.priceBonus = Number(snap.priceBonus) || 0;
    state.sStreak = Number(snap.sStreak) || 0;
    state.ownedKeepsakes = Array.isArray(snap.keepsakes) ? [...snap.keepsakes] : [];

    const ss = snap.storyState || {};
    state.completedStoryIds = Array.isArray(ss.completedStoryIds) ? [...ss.completedStoryIds] : [];
    state.unreadLetters = Number(ss.unreadLetters) || 0;
    state.eventCursor = Number(ss.eventCursor) || 0;
    state.lastRankLevel = Number(ss.lastRankLevel) || getCurrentRank().level;

    const bs = snap.beachState || {};
    state.beachDigsLeft = Number.isFinite(Number(bs.digsLeft)) ? Number(bs.digsLeft) : 6;
    state.beachDoubleNext = !!bs.doubleNext;
    state.beachHaulShells = Number(bs.haulShells) || 0;
    state.beachHaulFlowers = Number(bs.haulFlowers) || 0;
    state.beachBoard = Array.isArray(bs.board) ? JSON.parse(JSON.stringify(bs.board)) : null;

    state.weatherOverride = snap.weatherOverride || null;
    state.tempTipBonus = Number(snap.tempTipBonus) || 0;
    state.festivalStage = Math.max(0, Math.min(3, Number(snap.festivalStage) || 0));
    state.blindBoxBoughtToday = Math.max(0, Number(snap.blindBoxBoughtToday) || 0);
    state.plazaClaimedToday = !!snap.plazaClaimedToday;
    state.plazaLanternWishedToday = !!snap.plazaLanternWishedToday;
    state.plazaLanternsToday = Array.isArray(snap.plazaLanternsToday) ? snap.plazaLanternsToday.slice(-6) : [];
    if (Array.isArray(snap.discoveredCombos)) {
      state.discoveredCombos = Array.from(new Set([...(state.discoveredCombos || []), ...snap.discoveredCombos]));
      saveDiscoveredCombos();
    }
    if (Array.isArray(snap.unlockedAchievements)) {
      state.unlockedAchievements = Array.from(new Set([...(state.unlockedAchievements || []), ...snap.unlockedAchievements]));
      saveAchievements();
    }
    state.bestStreak = Math.max(state.bestStreak || 0, Number(snap.bestStreak) || 0);
    state.totalDelivered = Number(snap.totalDelivered) || 0;
    state.finaleCompleted = !!snap.finaleCompleted;
    state.beachEverDug = !!snap.beachEverDug;
    state.planterHarvested = Number(snap.planterHarvested) || 0;
    state.catGiftClaimedToday = !!snap.catGiftClaimedToday;
    state.catPetCount = Number(snap.catPetCount) || 0;
    state.studioLighting = snap.studioLighting || 'morning';
    state.planterSeeds = { ...createFreshSeeds(), ...(snap.planterSeeds || {}) };
    state.planterPots = Array.isArray(snap.planterPots) && snap.planterPots.length === 3
      ? JSON.parse(JSON.stringify(snap.planterPots))
      : createFreshPlanterPots();
    if (workbench && typeof workbench.setLightingMode === 'function') workbench.setLightingMode(state.studioLighting);
    if (window.ClayAAARenderer && typeof window.ClayAAARenderer.setStudioMood === 'function') {
      window.ClayAAARenderer.setStudioMood(state.studioLighting || 'morning');
    }
    resetStudioLoupe();
    hudDisplayedCoins = state.coins;
    state.bgmTrack = snap.bgmTrack || 'waltz';
    if (Audio && typeof Audio.setBgmTrack === 'function') Audio.setBgmTrack(state.bgmTrack);
    state.rescueInjectedForOrder = null;
    state.activeTwist = null;
    state.twistShownForOrder = null;
    state.currentOrder = null;

    saveStoryProgress();
    saveKeepsakes();
    saveStreak();
    if (window.ClayDryCraft) {
      if (snap.dryCraft && typeof window.ClayDryCraft.loadState === 'function') window.ClayDryCraft.loadState(snap.dryCraft);
      else if (typeof window.ClayDryCraft.resetState === 'function') window.ClayDryCraft.resetState();
    }
    if (window.ClayMystery) {
      if (snap.mystery && typeof window.ClayMystery.loadState === 'function') window.ClayMystery.loadState(snap.mystery);
      else if (typeof window.ClayMystery.resetState === 'function') window.ClayMystery.resetState();
    }
    if (window.ClayBonds) {
      if (snap.bonds && typeof window.ClayBonds.loadState === 'function') window.ClayBonds.loadState(snap.bonds);
      else if (typeof window.ClayBonds.resetState === 'function') window.ClayBonds.resetState();
    }
    if (window.ClayStoryTheater) {
      if (snap.storyTheater && typeof window.ClayStoryTheater.loadState === 'function') window.ClayStoryTheater.loadState(snap.storyTheater);
      else if (typeof window.ClayStoryTheater.resetState === 'function') window.ClayStoryTheater.resetState();
    }
    syncMysteryStudioUI();

    if (workbench) {
      workbench.clearBouquet();
      if (typeof workbench.setLiveAnimation === 'function') workbench.setLiveAnimation(false);
    }
    clearUndoHistory();
    syncSandboxToggleLabel(false);
    hideTownScenes();
    if (elTitleScreen) {
      elTitleScreen.classList.add('hidden');
      elTitleScreen.classList.remove('leaving');
    }
    elStudio.classList.add('hidden');
    elLobby.classList.remove('hidden');
    elTopBar.classList.remove('hidden');
    setAAAScene('lobby');
    updateTopHud();
    if(state.business.closing){showClosingBill();return true}
    if(snap.draft?.stems?.length&&!state.business.advance){
      state.currentOrder=getActiveOrder();workbench.restoreSnapshot(snap.draft);
      enterStudio(true);showToast('接着做上次的花');return true
    }
    if(state.business.advance){state.orderIndex++;state.business.advance=false;state.currentOrder=null}
    autoSaveNow();
    beforeOpening(() => {
      presentCurrentCustomer(true);

    });
    return true;
  }

  function loadStreak() {
    try {
      const raw = localStorage.getItem(STREAK_STORAGE_KEY);
      if (raw == null) return;
      const n = parseInt(raw, 10);
      if (Number.isFinite(n) && n >= 0) state.sStreak = n;
    } catch (_) {}
  }

  function saveStreak() {
    try {
      localStorage.setItem(STREAK_STORAGE_KEY, String(state.sStreak || 0));
    } catch (_) {}
  }

  let onboardingPausedByMystery = false;
  let suppressSoftGuidePrefSync = false;

  function pauseOnboardingForMystery() {
    if (document.body) document.body.classList.add('mystery-mode-active');
    const ob = window.ClayOnboarding;
    if (!ob || onboardingPausedByMystery) return;
    const active = (typeof ob.isActive === 'function') ? ob.isActive() : false;
    if (!active) return;
    onboardingPausedByMystery = true;
    suppressSoftGuidePrefSync = true;
    try {
      if (typeof ob.setEnabled === 'function') ob.setEnabled(false);
      // 保留玩家原始软引导偏好，防止悬赏中途刷新丢失设置
      try {
        localStorage.setItem('duoling_peach_softguide_enabled_v1', settings.softGuide ? '1' : '0');
      } catch (_) {}
    } finally {
      suppressSoftGuidePrefSync = false;
    }
  }

  function resumeOnboardingAfterMystery() {
    if (document.body) document.body.classList.remove('mystery-mode-active');
    if (!onboardingPausedByMystery) return;
    onboardingPausedByMystery = false;
    const ob = window.ClayOnboarding;
    if (!ob || !settings.softGuide) return;
    suppressSoftGuidePrefSync = true;
    try {
      if (typeof ob.setEnabled === 'function') ob.setEnabled(true);
      if (typeof ob.reposition === 'function') ob.reposition();
    } finally {
      suppressSoftGuidePrefSync = false;
    }
  }

  function getStoryTheaterState() {
    if (window.ClayStoryTheater && typeof window.ClayStoryTheater.getState === 'function') {
      return window.ClayStoryTheater.getState();
    }
    return { watchedIds: [], choices: {}, traits: { tender: 0, radiant: 0 }, festivalTheme: 'gold' };
  }

  function isStoryTheaterOpen() {
    const m = $('story-theater-modal');
    return !!(m && !m.classList.contains('hidden'));
  }

  function notifyOnboard(eventName, payload) {
    if (state.mysteryMode || state.sandboxMode || isStoryTheaterOpen()) return;
    if (window.ClayOnboarding && typeof window.ClayOnboarding.notify === 'function') {
      window.ClayOnboarding.notify(eventName, payload);
    }
  }

  function loadKeepsakes() {
    try {
      const raw = localStorage.getItem(KEEPSAKES_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) state.ownedKeepsakes = parsed;
    } catch (_) {}
  }

  function saveKeepsakes() {
    try {
      localStorage.setItem(KEEPSAKES_STORAGE_KEY, JSON.stringify(state.ownedKeepsakes));
    } catch (_) {}
  }

  function getKeepsakeTotals() {
    let flatBonus = 0, tipRateBonus = 0, priceRateBonus = 0;
    state.ownedKeepsakes.forEach((cid) => {
      const ks = KEEPSAKES && KEEPSAKES[cid];
      if (!ks) return;
      if (ks.flatBonus) flatBonus += ks.flatBonus;
      if (ks.tipRateBonus) tipRateBonus += ks.tipRateBonus;
      if (ks.priceRateBonus) priceRateBonus += ks.priceRateBonus;
    });
    return { flatBonus, tipRateBonus, priceRateBonus };
  }

  function renderCounterKeepsakes() {
    const host = $('counter-keepsakes');
    if (!host || !KEEPSAKES) return;
    host.innerHTML = '';
    state.ownedKeepsakes.forEach((cid) => {
      const ks = KEEPSAKES[cid];
      if (!ks) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ks-token';
      btn.title = `${ks.from} · ${ks.perkText}`;
      btn.innerHTML = `<span class="ks-ic">${ic(ks.iconKey || 'sparkle', 'clay-ic-sm')}</span><span>${ks.name}</span>`;
      btn.addEventListener('click', () => {
        Audio.playCoin();
        showToast(`【${ks.name}】（${ks.from}）：${ks.perkText}`);
      });
      host.appendChild(btn);
    });
  }

  function loadStoryProgress() {
    try {
      const raw = localStorage.getItem(STORY_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        state.completedStoryIds = parsed;
      }
    } catch (_) {}
  }

  function saveStoryProgress() {
    try {
      localStorage.setItem(STORY_STORAGE_KEY, JSON.stringify(state.completedStoryIds));
    } catch (_) {}
  }

  // 从 localStorage 加载永久作品集
  function loadPortfolio() {
    try {
      const raw = localStorage.getItem(PORTFOLIO_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        state.album = parsed;
      }
    } catch (e) {
      // 忽略读取异常
    }
  }

  // 将作品集持久化保存到 localStorage（超限时自动裁剪最旧非精选作品确保永不报错）
  function savePortfolio() {
    try {
      localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(state.album));
    } catch (e) {
      // 若接近存储上限，保留最新 18 幅作品重试
      if (state.album.length > 12) {
        const compact=state.album.map(({showcasePng,...row})=>row);
        try {localStorage.setItem(PORTFOLIO_STORAGE_KEY,JSON.stringify(compact));return} catch {}
      }
      showToast('作品集存储空间不足，请先导出作品');
    }
  }

  // 把高清明信片压缩成适合 localStorage 永久珍藏的 640×800 高画质 JPEG（约 75KB/张，轻松存 30+ 幅！）
  function makePersistThumb(dataUrl) {
    return new Promise((resolve) => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas');
        c.width = 640;
        c.height = 800;
        const ctx = c.getContext('2d');
        ctx.drawImage(im, 0, 0, 640, 800);
        resolve(c.toDataURL('image/jpeg', 0.88));
      };
      im.onerror = () => resolve(dataUrl);
      im.src = dataUrl;
    });
  }

  function formatDateShort() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${m}/${day} ${hh}:${mm}`;
  }

  // DOM 快捷引用
  const $ = (id) => document.getElementById(id);
  const elTopBar = $('top-bar');
  ShopControls.init(()=>returnToTitleScreen(true));
  const elTitleScreen = $('title-screen');
  const elLobby = $('lobby-view');
  const elStudio = $('studio-view');
  const elNpcStage = $('npc-stage');
  const elNpcFigure = $('npc-figure');
  elNpcFigure.addEventListener('load',()=>{
    if(elNpcFigure.naturalHeight)elNpcStage.style.setProperty('--visitor-ratio',elNpcFigure.naturalWidth/elNpcFigure.naturalHeight);
  });
  const elNpcHearts = $('npc-hearts');
  const elSpeechPanel = $('speech-panel');
  const elOrderSlip = $('order-slip-card');
  const elCounterBouquet = $('counter-bouquet');
  const elCounterBouquetImg = $('counter-bouquet-img');
  const elToast = $('toast');

  let workbench = null;
  let tutPlayer = null;
  let toastTimer = null;
  let lastTime = performance.now();
  const undoStack = [];

  // ============ 电影感每日章节幕布控制器（~1.9s 自动淡出，轻点任意处立即跳过） ============
  let curtainHoldTimer = null;
  let curtainHideTimer = null;
  let curtainDismissFn = null;

  function dismissDayCurtainNow() {
    if (typeof curtainDismissFn === 'function') {
      curtainDismissFn(true);
    }
  }

  function showDayCurtain(dayIdx, onDone) {
    const el = $('day-curtain');
    if (!el) {
      if (typeof onDone === 'function') onDone();
      return;
    }
    if (curtainHoldTimer) { clearTimeout(curtainHoldTimer); curtainHoldTimer = null; }
    if (curtainHideTimer) { clearTimeout(curtainHideTimer); curtainHideTimer = null; }

    const curtains = Array.isArray(DAY_CURTAINS) && DAY_CURTAINS.length ? DAY_CURTAINS : [];
    const safeIdx = Math.max(0, Math.min(dayIdx, Math.max(0, curtains.length - 1)));
    const dayObj = DAYS_SCHEDULE[Math.max(0, Math.min(dayIdx, DAYS_SCHEDULE.length - 1))] || DAYS_SCHEDULE[0];
    const info = curtains[safeIdx] || {
      day: dayObj.day,
      chapter: `第 ${dayObj.day} 章`,
      title: (dayObj.title && dayObj.title.split('·')[1]) ? dayObj.title.split('·')[1].trim() : '暖灯初亮',
      subtitle: `DAY 0${dayObj.day} · 蜜桃湾花房日记`,
      quote: '“人累到说不出话时，手会先替心找到出口。”'
    };

    if ($('curtain-chapter')) $('curtain-chapter').textContent = info.chapter || `第 ${info.day} 章`;
    if ($('curtain-title')) $('curtain-title').textContent = info.title || '';
    if ($('curtain-subtitle')) $('curtain-subtitle').textContent = info.subtitle || '';
    if ($('curtain-quote')) $('curtain-quote').textContent = info.quote || '';

    el.classList.remove('hidden', 'leaving', 'fade-out');
    void el.offsetWidth;
    if (Audio && typeof Audio.playChapterCurtain === 'function') {
      Audio.playChapterCurtain();
    }

    let finished = false;
    const finish = (immediate = false) => {
      if (finished) return;
      finished = true;
      curtainDismissFn = null;
      if (curtainHoldTimer) { clearTimeout(curtainHoldTimer); curtainHoldTimer = null; }
      if (curtainHideTimer) { clearTimeout(curtainHideTimer); curtainHideTimer = null; }
      el.classList.add('leaving');
      const fadeMs = immediate ? 180 : 380;
      curtainHideTimer = setTimeout(() => {
        curtainHideTimer = null;
        el.classList.add('hidden');
        el.classList.remove('leaving', 'fade-out');
        if (typeof onDone === 'function') onDone();
      }, fadeMs);
    };

    curtainDismissFn = finish;
    curtainHoldTimer = setTimeout(() => finish(false), 1900);
  }

  // ============ 前厅居民进离店电影感导演控制器 ============
  let entranceRunId = 0;
  let entranceTimers = [];
  let typeTimer = null;
  let emoteTimer = null;
  let bannerTimer = null;
  let activeDialogueFullText = '';
  let lobbyBeats = [];
  let lobbyBeatIdx = 0;
  let lobbyVoicePitch = 520;
  let lobbyIsTyping = false;
  let lobbyDialogueCompleted = false;
  let plazaTypeTimer = null;
  let plazaBeats = [];
  let plazaBeatIdx = 0;
  let plazaVoicePitch = 520;
  let plazaIsTyping = false;
  let npcRemarkIdx = 0;
  let isNpcWalking = false;

  // 解析带语义高亮标记的治愈短句：[[style:...]] / [[flower:...]] / [[vessel:...]] / [[budget:...]]
  function parseRichDialogue(raw) {
    const str = String(raw || '');
    const regex = /\[\[(style|flower|vessel|budget):([^\]]+)\]\]/g;
    const segments = [];
    let last = 0;
    let m;
    while ((m = regex.exec(str)) !== null) {
      if (m.index > last) {
        segments.push({ type: 'plain', text: str.slice(last, m.index) });
      }
      segments.push({ type: m[1], text: m[2] });
      last = regex.lastIndex;
    }
    if (last < str.length) {
      segments.push({ type: 'plain', text: str.slice(last) });
    }
    let totalChars = 0;
    segments.forEach((s) => { totalChars += s.text.length; });
    return { segments, totalChars };
  }

  function escapeHtmlLite(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderRichSlice(parsed, charLimit) {
    let left = charLimit;
    let html = '';
    for (let i = 0; i < parsed.segments.length; i++) {
      if (left <= 0) break;
      const seg = parsed.segments[i];
      const take = seg.text.slice(0, left);
      left -= take.length;
      if (seg.type === 'plain') {
        html += escapeHtmlLite(take);
      } else {
        html += `<mark class="kw-${seg.type}">${escapeHtmlLite(take)}</mark>`;
      }
    }
    return html;
  }

  function charAtParsed(parsed, pos) {
    let idx = pos;
    for (let i = 0; i < parsed.segments.length; i++) {
      const t = parsed.segments[i].text;
      if (idx < t.length) return t.charAt(idx);
      idx -= t.length;
    }
    return '';
  }

  function tokenAtParsed(parsed, pos) {
    let idx = pos;
    for (let i = 0; i < parsed.segments.length; i++) {
      const seg = parsed.segments[i];
      if (idx < seg.text.length) {
        return { ch: seg.text.charAt(idx), inKeyword: seg.type !== 'plain' };
      }
      idx -= seg.text.length;
    }
    return { ch: '', inKeyword: false };
  }

  function setNpcTalking(active) {
    const wrap = $('npc-figure-wrap');
    if (wrap) wrap.classList.toggle('npc-talking', !!active);
    if (window.NpcActor) window.NpcActor.setTalking('lobby', !!active);
  }

  function revealLobbyOrderActions() {
    lobbyDialogueCompleted = true;
    if (elOrderSlip) elOrderSlip.classList.remove('hidden');
    const act = $('speech-actions');
    if (act) act.classList.remove('hidden');
    const skipBtn = $('btn-skip-dialogue');
    if (skipBtn) skipBtn.classList.add('hidden');
    notifyOnboard('dialogue_done');
  }

  function skipLobbyDialogue() {
    if (!lobbyBeats.length) return;
    lobbyBeatIdx = lobbyBeats.length - 1;
    finishTypewriter();
    revealLobbyOrderActions();
    if (Audio && Audio.playDialogueNext) Audio.playDialogueNext();
  }

  function updateLobbyPager() {
    const dots = $('speech-step-dots');
    const hint = $('speech-next-hint');
    const pager = $('speech-pager');
    const skipBtn = $('btn-skip-dialogue');
    const total = Math.max(1, lobbyBeats.length);
    const cur = Math.min(total, lobbyBeatIdx + 1);
    if (dots) dots.textContent = `${cur} / ${total}`;
    if (skipBtn) skipBtn.classList.toggle('hidden', lobbyDialogueCompleted || total <= 1);
    if (hint) {
      if (lobbyIsTyping) {
        hint.textContent = '轻点速览本句';
      } else if (cur < total) {
        hint.textContent = '轻点气泡继续 ▾';
      } else {
        hint.textContent = '已说完心愿 · 点可重听 ↻';
      }
    }
    if (pager) {
      pager.classList.toggle('has-more', !lobbyIsTyping && cur < total);
    }
  }

  function scheduleChoreo(fn, ms) {
    const id = setTimeout(fn, ms);
    entranceTimers.push(id);
    return id;
  }

  function clearHandoff(){
    const flower=$('carried-flowers');
    flower.getAnimations().forEach(a=>a.cancel());
    flower.hidden=true;
    elCounterBouquet.style.visibility='';
  }
  function cancelLobbyChoreography() {
    clearHandoff();
    entranceRunId++;
    entranceTimers.forEach((id) => clearTimeout(id));
    entranceTimers = [];
    if (typeTimer) {
      clearTimeout(typeTimer);
      typeTimer = null;
    }
    lobbyIsTyping = false;
    setNpcTalking(false);
    setAAASpeaker(null);
    const dlg = $('cust-dialogue');
    if (dlg) dlg.classList.remove('typing');
    isNpcWalking = false;
  }

  function finishTypewriter() {
    if (typeTimer) {
      clearTimeout(typeTimer);
      typeTimer = null;
    }
    lobbyIsTyping = false;
    setNpcTalking(false);
    setAAASpeaker(null);
    const dlg = $('cust-dialogue');
    const curRaw = lobbyBeats[lobbyBeatIdx] || activeDialogueFullText || '';
    if (dlg && curRaw) {
      const parsed = parseRichDialogue(curRaw);
      dlg.innerHTML = renderRichSlice(parsed, parsed.totalChars);
      dlg.classList.remove('typing');
    }
    if (lobbyBeats.length > 0 && lobbyBeatIdx >= lobbyBeats.length - 1 && !$('speech-order-body').classList.contains('hidden')) {
      revealLobbyOrderActions();
      if (window.NpcActor) window.NpcActor.setMood('lobby', 'awaiting');
    }
    updateLobbyPager();
  }

  // 顾客留言一次显示，玩家可以直接动手。
  function startDialogueBeats(beats) {
    lobbyBeats = [Array.isArray(beats) ? beats.join(' ') : String(beats || '')];
    lobbyBeatIdx = 0;
    activeDialogueFullText = lobbyBeats[0];
    finishTypewriter();
  }
  function startTypewriter(fullText, voicePitch = 520) {
    startDialogueBeats([fullText || ''], voicePitch, false);
  }

  function advanceLobbyDialogue() { if (lobbyIsTyping) finishTypewriter(); }
  function showNpcEmote(iconKey, text, durationMs = 2600) {
    const box = $('npc-emote');
    if (!box) return;
    const key = (typeof iconKey === 'string' && /^[a-zA-Z]+$/.test(iconKey)) ? iconKey : 'sparkle';
    setIconEl($('npc-emote-icon'), key, 'clay-ic-sm');
    $('npc-emote-text').textContent = text || '';
    box.classList.remove('show');
    void box.offsetWidth;
    box.classList.add('show');
    clearTimeout(emoteTimer);
    if (durationMs > 0) {
      emoteTimer = setTimeout(() => box.classList.remove('show'), durationMs);
    }
  }

  function showDoorBanner(text, durationMs = 2300) {
    const b = $('door-banner');
    if (!b) return;
    $('door-banner-text').textContent = text;
    b.classList.remove('show');
    void b.offsetWidth;
    b.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => b.classList.remove('show'), durationMs);
  }

  function triggerDoorBellAnim() {
    const bell = $('door-bell-rig');
    if (!bell) return;
    bell.classList.remove('ringing');
    void bell.offsetWidth;
    bell.classList.add('ringing');
  }

  function triggerDoorBreeze(petalColor = '#f7de8c', petalCount = 10) {
    const breeze = $('door-breeze');
    const host = $('door-petals');
    if (!breeze || !host) return;
    breeze.classList.remove('gust');
    void breeze.offsetWidth;
    breeze.classList.add('gust');

    host.innerHTML = '';
    for (let i = 0; i < petalCount; i++) {
      const p = document.createElement('span');
      p.className = 'breeze-petal';
      const w = 9 + Math.random() * 8;
      const h = 6 + Math.random() * 5;
      p.style.width = w + 'px';
      p.style.height = h + 'px';
      p.style.top = (14 + Math.random() * 58) + '%';
      p.style.background = i % 3 === 0 ? '#fff6dc' : petalColor;
      p.style.setProperty('--tx', (-190 - Math.random() * 240).toFixed(0) + 'px');
      p.style.setProperty('--ty', (45 + Math.random() * 145).toFixed(0) + 'px');
      p.style.setProperty('--rot', (150 + Math.random() * 240).toFixed(0) + 'deg');
      p.style.setProperty('--dur', (1.05 + Math.random() * 0.65).toFixed(2) + 's');
      p.style.setProperty('--delay', (i * 0.055).toFixed(2) + 's');
      host.appendChild(p);
    }
  }

  function triggerWindowPasser() {
    const wp = $('window-passer');
    if (!wp) return;
    wp.classList.remove('passing');
    void wp.offsetWidth;
    wp.classList.add('passing');
  }

  function spawnStepPuff(stepIdx) {
    const host = $('npc-puffs');
    if (!host) return;
    for (let k = 0; k < 2; k++) {
      const d = document.createElement('span');
      d.className = 'step-puff';
      const sz = 11 + Math.random() * 9;
      d.style.width = sz + 'px';
      d.style.height = (sz * 0.72) + 'px';
      d.style.left = (36 + (stepIdx % 2 === 0 ? -8 : 8) + (k === 0 ? -10 : 12)) + 'px';
      d.style.setProperty('--px', (k === 0 ? -18 : 22) + 'px');
      host.appendChild(d);
      setTimeout(() => d.remove(), 580);
    }
  }

  function resetNpcClasses() {
    elNpcStage.classList.remove(
      'pre-enter', 'walk-in', 'walk-out', 'greet-nod', 'poked', 'happy',
      'style-brisk', 'style-bouncy', 'style-gentle', 'style-glide', 'style-warm', 'style-dash'
    );
  }

  function pushUndoState() {
    if (!workbench) return;
    undoStack.push({
      wb: workbench.getSnapshot(),
      stock: { ...state.stock }
    });
    if (undoStack.length > 30) undoStack.shift();
    updateGlobalOps();
  }

  function clearUndoHistory() {
    undoStack.length = 0;
    updateGlobalOps();
  }

  function updateGlobalOps() {
    const btnUndo = $('btn-undo');
    const btnClear = $('btn-clear-vase');
    $('pad-undo').disabled=!undoStack.length;
    if (btnUndo) btnUndo.disabled = undoStack.length === 0;
    if (btnClear) btnClear.disabled = !workbench || workbench.stems.length === 0;
  }

  function performUndo() {
    if (undoStack.length === 0) {
      showToast('已经退回最初状态啦');
      return;
    }
    const prev = undoStack.pop();
    state.stock = { ...prev.stock };
    workbench.restoreSnapshot(prev.wb);
    state.containerTab = getContainerById(workbench.vesselId).kind;
    Audio.playPlaceStem();
    renderVesselRail();
    renderFlowerTray();
    updateStudioCount();
    updateGlobalOps();
    syncCraftCustomizerUI();
    showToast('已撤回上一步操作');
  }

  function clearAllStems() {
    if (!workbench || workbench.stems.length === 0) return;
    pushUndoState();
    workbench.stems.forEach((s) => {
      state.stock[s.flowerId] = (state.stock[s.flowerId] || 0) + 1;
    });
    workbench.clearBouquet();
    Audio.playCeramicClink();
    renderFlowerTray();
    updateStudioCount();
    updateGlobalOps();
    syncCraftCustomizerUI();
    hideGrandmaToolNote();
    showToast('已清空花瓶，全部花材已退回库存！');
  }

  function showToast(msg) {
    elToast.textContent = msg;
    elToast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => elToast.classList.remove('show'), 2200);
  }

  // 生成前厅漂浮暖金晨光微尘
  function initLobbyMotes() {
    const host = $('lobby-motes');
    host.innerHTML = '';
    for (let i = 0; i < 26; i++) {
      const d = document.createElement('div');
      d.className = 'mote-dot';
      const sz = 4 + Math.random() * 6;
      d.style.width = sz + 'px';
      d.style.height = sz + 'px';
      d.style.left = (15 + Math.random() * 75) + '%';
      d.style.top = (20 + Math.random() * 65) + '%';
      d.style.animationDuration = (5 + Math.random() * 6) + 's';
      d.style.animationDelay = (-Math.random() * 7) + 's';
      host.appendChild(d);
    }
  }

  function spawnHappyHearts() {
    elNpcHearts.innerHTML = '';
    const iconKeys = ['sparkle', 'flower', 'star', 'sparkle', 'flower'];
    iconKeys.forEach((key, idx) => {
      const span = document.createElement('span');
      span.className = 'float-heart';
      span.innerHTML = ic(key, 'clay-ic-sm');
      span.style.left = (16 + idx * 17) + '%';
      span.style.animationDelay = (idx * 0.12) + 's';
      elNpcHearts.appendChild(span);
    });
  }

  // ============ 侧面自愿花艺美学演示短片（60FPS 动画 + 中文语音 + 一键摆同款） ============
  function syncLessonInfo(idx) {
    const lesson = window.ClayTutorial.LESSONS[idx];
    if (!lesson) return;
    $('tut-lesson-title').textContent = lesson.title;
    $('tut-lesson-mantra').textContent = lesson.mantra;
    document.querySelectorAll('#lesson-tabs .l-tab').forEach((b) => {
      b.classList.toggle('active', Number(b.getAttribute('data-lesson')) === idx);
    });
  }

  function setGuideDrawer(open) {
    state.guideOpen = open;
    const dr = $('guide-drawer');
    if (!dr) return;
    dr.classList.toggle('open', open);
    dr.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (tutPlayer) {
      tutPlayer.setActive(open);
      if (open) {
        syncLessonInfo(tutPlayer.lessonIdx);
        $('btn-tut-play').textContent = '⏸ 暂停';
      }
    }
  }

  // 一键把当前示范短片的真实配方摆到插花台面上（自动扣减对应现货，支持 Ctrl+Z 撤回！）
  function applyLessonDemoToWorkbench() {
    if (!tutPlayer || !workbench) return;
    if (state.mode !== 'studio') {
      enterStudio();
      setTimeout(applyLessonDemoToWorkbench, 320);
      return;
    }
    const lesson = window.ClayTutorial.LESSONS[tutPlayer.lessonIdx];
    if (!lesson || !lesson.recipe) return;

    pushUndoState();
    // 先把台面上已有花枝全额退回库存
    workbench.stems.forEach((s) => {
      state.stock[s.flowerId] = (state.stock[s.flowerId] || 0) + 1;
    });
    workbench.clearBouquet();

    // 切换示范容器（若未解锁则保持同模式已解锁默认器皿）
    const targetId = state.unlockedVessels.includes(lesson.recipe.containerId)
      ? lesson.recipe.containerId
      : (getContainerById(lesson.recipe.containerId).kind === 'wrap' ? 'kraft' : 'celadon');
    state.containerTab = getContainerById(targetId).kind;
    workbench.setVessel(targetId);

    // 按示范骨架逐枝放入并还原角度、高低与去叶状态
    let placed = 0;
    lesson.recipe.stems.forEach((spec) => {
      let fid = ClayShopData.basketId(spec.flowerId);
      if ((state.stock[fid] || 0) <= 0) {
        // 若该花库存为 0，贴心补送 1 枝教学体验花，保证示范永不卡壳！
        state.stock[fid] = 1;
      }
      state.stock[fid]--;
      const rec = workbench.addStem(fid);
      if (rec) {
        rec.xOffset = spec.xOffset;
        rec.angle = spec.angle;
        rec.heightScale = spec.heightScale;
        rec.yLift = spec.yLift;
        rec.flipX = spec.flipX;
        rec.noLeaf = !!spec.noLeaf;
        rec.zLayer = spec.zLayer;
        placed++;
      }
    });

    Audio.playSuccessChime();
    renderVesselRail();
    renderFlowerTray();
    updateStudioCount();
    updateInspector(workbench.stems[workbench.stems.length - 1] || null);
    if (placed >= 3) markPractice(0);
    if (lesson.id === 0) markPractice(1);
    if (lesson.id === 2) markPractice(2);
    if (lesson.id === 3) markPractice(3);
    showToast(`已按【${lesson.short}】示范摆好同款骨架，快动手微调或按 ↶ 撤回`);
  }

  function renderPracticeChecklist() {
    const doneCnt = state.practiceDone.filter(Boolean).length;
    const prog = $('practice-progress');
    if (prog) prog.textContent = `${doneCnt} / 4`;
    state.practiceDone.forEach((ok, idx) => {
      const li = $('chk-' + idx);
      if (!li) return;
      li.classList.toggle('done', ok);
      const dot = li.querySelector('.chk-dot');
      if (dot) dot.textContent = ok ? '✓' : '○';
    });
  }

  function markPractice(idx) {
    if (state.practiceDone[idx]) return;
    state.practiceDone[idx] = true;
    renderPracticeChecklist();
    if (state.practiceDone.every(Boolean)) {
      showToast('花艺美学实操 4/4 全达成，你已是蜜桃湾认证花艺师！');
    }
  }

  // 渲染前厅的「镇店精选展台」
  function renderLobbyShowcases() {
    const favs = state.album.filter((it) => it.favorite && it.showcasePng).slice(0, 2);
    const winSlot = $('showcase-window');
    const cntSlot = $('showcase-counter');
    if (winSlot) {
      if (favs[0]) {
        $('showcase-window-img').src = favs[0].showcasePng;
        $('showcase-window-tag').textContent = `精选 · ${favs[0].title.slice(0, 6)}`;
        winSlot.dataset.workTitle = favs[0].title;
        winSlot.classList.remove('hidden');
      } else {
        winSlot.classList.add('hidden');
      }
    }
    if (cntSlot) {
      if (favs[1]) {
        $('showcase-counter-img').src = favs[1].showcasePng;
        $('showcase-counter-tag').textContent = `精选 · ${favs[1].title.slice(0, 6)}`;
        cntSlot.dataset.workTitle = favs[1].title;
        cntSlot.classList.remove('hidden');
      } else {
        cntSlot.classList.add('hidden');
      }
    }
  }

  function updateTopHud() {
    ShopLook.showSales(salesRows(state));
    const dayObj = DAYS_SCHEDULE[Math.min(state.dayIndex, DAYS_SCHEDULE.length - 1)];
    $('hud-day').textContent = 'DAY ' + String(FlowerBooks.book(state).day).padStart(2,'0');
    $('hud-day-title').textContent = state.freeMode ? '花店营业' : dayObj.title.split('·')[1].trim();
    animateHudCoins(state.coins, false);
    $('hud-album-cnt').textContent = state.album.length;
    $('mkt-coins').textContent = String(state.coins);
    const sc = $('hud-story-cnt');
    if (sc) sc.textContent = `${state.completedStoryIds.length}/14`;
    const sd = $('story-dot');
    if (sd) sd.classList.toggle('hidden', state.unreadLetters <= 0);
    // 经营闭环提醒：合并到蜜桃湾抽屉角标与内部单项提示点
    const canBuyUpgrade = UPGRADES.some((u) => !state.ownedUpgrades.includes(u.id) && state.coins >= u.cost);
    const nextFest = (FESTIVAL_STAGES || []).find((f) => f.stage === (state.festivalStage || 0) + 1);
    const canFundFest = !!(nextFest && state.coins >= nextFest.cost);
    const hasLowStock = FLOWERS.some((f) => (state.stock[f.id] || 0) <= 0);
    const marketAlert = canBuyUpgrade || canFundFest || hasLowStock;
    const beachAlert = state.beachDigsLeft > 0;
    const plazaAlert = !state.plazaClaimedToday;
    const planterAlert = (state.planterPots || []).some((p) => p.seedId && (p.stage >= p.maxStage || !p.wateredToday));
    const dryCraftAlert = !!(window.ClayDryCraft && typeof window.ClayDryCraft.hasCraftableAlert === 'function' && window.ClayDryCraft.hasCraftableAlert());
    const mysteryAlert = !!(window.ClayMystery && typeof window.ClayMystery.hasUnsolvedToday === 'function' && window.ClayMystery.hasUnsolvedToday());
    const md = $('market-dot');
    if (md) md.classList.toggle('hidden', !marketAlert);
    const bd = $('beach-dot');
    if (bd) bd.classList.toggle('hidden', !beachAlert);
    const pd = $('plaza-dot');
    if (pd) pd.classList.toggle('hidden', !plazaAlert);
    const pld = $('planter-dot');
    if (pld) pld.classList.toggle('hidden', !planterAlert);
    const dcd = $('drycraft-dot');
    if (dcd) dcd.classList.toggle('hidden', !dryCraftAlert);
    const msd = $('mystery-dot');
    if (msd) msd.classList.toggle('hidden', !mysteryAlert);
    const td = $('town-dot');
    if (td) td.classList.toggle('hidden', !(marketAlert || beachAlert || plazaAlert || planterAlert || dryCraftAlert || mysteryAlert));
    const catStage = $('shop-cat-stage');
    if (catStage) catStage.classList.toggle('has-gift', !state.catGiftClaimedToday);
    const planterCoins = $('planter-coins');
    if (planterCoins) planterCoins.textContent = String(state.coins);
    const dryCraftCoins = $('drycraft-coins');
    if (dryCraftCoins) dryCraftCoins.textContent = String(state.coins);
    const mysteryCoins = $('mystery-coins');
    if (mysteryCoins) mysteryCoins.textContent = String(state.coins);
    syncLobbyDecorAndUnlocks();
    const sb = $('streak-badge');
    const sbt = $('streak-badge-text');
    if (sb) {
      if (state.sStreak >= 2) {
        if (sbt) sbt.textContent = `暖灯连胜×${state.sStreak}`;
        sb.classList.remove('hidden');
      } else {
        sb.classList.add('hidden');
      }
    }
    syncWeatherAndRankHud();
    renderLobbyShowcases();
    renderCounterKeepsakes();
  }

  // ============ 花房实景软装、留声机曲风、鎏金铲与限定火漆状态同步 ============
  function hasGoldenShovel() {
    return state.ownedUpgrades.includes('up_gold_shovel');
  }

  function getDailyBeachDigs() {
    return hasGoldenShovel() ? 8 : 6;
  }

  function hasLuxuryWax() {
    return true;
  }

  function hasGramophone() {
    return true;
  }

  function syncLobbyDecorAndUnlocks() {
    if (elLobby) {
      elLobby.classList.toggle('upgraded-lantern', state.ownedUpgrades.includes('up_lantern'));
      elLobby.classList.toggle('decor-curtain', state.ownedUpgrades.includes('up_dried_curtain'));
      elLobby.classList.toggle('decor-candle', state.ownedUpgrades.includes('up_counter_candle'));
      elLobby.classList.toggle('decor-gramophone', hasGramophone());
      elLobby.classList.toggle('fest-stage-1', (state.festivalStage || 0) >= 1);
      elLobby.classList.toggle('fest-stage-2', (state.festivalStage || 0) >= 2);
      elLobby.classList.toggle('fest-stage-3', (state.festivalStage || 0) >= 3);
    }
    const plazaEl = $('plaza-view');
    if (plazaEl) {
      plazaEl.classList.toggle('fest-stage-1', (state.festivalStage || 0) >= 1);
      plazaEl.classList.toggle('fest-stage-2', (state.festivalStage || 0) >= 2);
      plazaEl.classList.toggle('fest-stage-3', (state.festivalStage || 0) >= 3);
    }
    // 同步限定星空/樱粉火漆解锁状态
    const lux = hasLuxuryWax();
    document.querySelectorAll('.wax-dot.wax-luxury').forEach((btn) => {
      btn.classList.toggle('locked', !lux);
    });
    // 同步设置面板留声机 3 曲风解锁与选中状态
    const gramo = hasGramophone();
    const hint = $('set-track-hint');
    if (hint) {
      hint.textContent = '选择花店音乐';
    }
    document.querySelectorAll('#set-bgm-tracks .track-pill').forEach((btn) => {
      const tid = btn.getAttribute('data-track');
      const unlocked = tid === 'waltz' || gramo;
      btn.classList.toggle('locked', !unlocked);
      btn.classList.toggle('active', tid === (state.bgmTrack || 'waltz'));
    });
  }

  function getCurrentRank() {
    const lit = state.completedStoryIds.length;
    let cur = SHOP_RANKS[0];
    SHOP_RANKS.forEach((r) => {
      if (lit >= r.minLit) cur = r;
    });
    return cur;
  }

  function getCurrentWeather() {
    const base = DAILY_WEATHER[state.dayIndex % DAILY_WEATHER.length] || DAILY_WEATHER[0];
    if (state.weatherOverride === 'rain') {
      return { ...base, id: 'rain', label: '细雨暖灯', weatherIconKey: 'rain', moodClass: 'weather-rain' };
    }
    if (state.weatherOverride === 'sunset') {
      return { ...base, id: 'sunset', label: '鎏金午后', weatherIconKey: 'sunset', moodClass: 'weather-sunset' };
    }
    return base;
  }

  function syncWeatherAndRankHud() {
    const rank = getCurrentRank();
    const w = getCurrentWeather();
    const hw = $('hud-weather');
    const hwic = $('hud-weather-ic');
    const hr = $('hud-rank');
    if (hw) hw.textContent = w.label;
    if (hwic) {
      const iconKey = w.weatherIconKey || (w.id === 'rain' ? 'rain' : (w.id === 'sunset' ? 'sunset' : 'sun'));
      setIconEl(hwic, iconKey, 'clay-ic-sm');
    }
    if (hr) hr.textContent = rank.name.slice(0, 4);
    if (elLobby) {
      elLobby.classList.remove('weather-sunny', 'weather-rain', 'weather-sunset');
      elLobby.classList.add(w.moodClass || 'weather-sunny');
    }
    renderLobbyWeatherFx(w.id || 'sunny');
    if (window.ClayAAARenderer && typeof window.ClayAAARenderer.setWeather === 'function') {
      window.ClayAAARenderer.setWeather(w.id || 'sunny');
    }
    const npcActorRef = window.ClayNpcActor || window.NpcActor;
    if (npcActorRef && typeof npcActorRef.setEnvironmentMood === 'function') {
      npcActorRef.setEnvironmentMood(w.id || 'sunny');
    }
    if (Audio && Audio.setWeatherAmbience) {
      Audio.setWeatherAmbience(w.id);
    }
    if (rank.level > state.lastRankLevel) {
      state.lastRankLevel = rank.level;
      const wp = $('weather-pill');
      if (wp) {
        wp.classList.remove('rank-up');
        void wp.offsetWidth;
        wp.classList.add('rank-up');
        setTimeout(() => wp.classList.remove('rank-up'), 950);
      }
      Audio.playSuccessChime();
      showToast(`花房晋升至【${rank.name}】！${rank.desc}`);
    }
  }

  // 前厅窗景天气动态粒子氛围（细雨斜丝 / 晨光暖尘 / 暮霞飘瓣，按天气缓存避免抖动重建）
  function renderLobbyWeatherFx(weatherId) {
    const host = $('lobby-weather-fx');
    if (!host) return;
    const key = weatherId || 'sunny';
    if (host.dataset.weather === key && host.childElementCount > 0) return;
    host.dataset.weather = key;
    host.className = 'lobby-weather-fx wf-mode-' + key;
    host.innerHTML = '';

    const count = key === 'rain' ? 18 : 10;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      if (key === 'rain') {
        p.className = 'wf-rain';
        p.style.left = (8 + (i * 5.2 + (i % 3) * 2.1) % 86).toFixed(1) + '%';
        p.style.animationDuration = (0.85 + (i % 5) * 0.16).toFixed(2) + 's';
        p.style.animationDelay = (-((i * 0.27) % 1.4)).toFixed(2) + 's';
        p.style.height = (36 + (i % 4) * 14) + 'px';
      } else if (key === 'sunset') {
        p.className = 'wf-petal';
        p.style.left = (10 + (i * 9.1) % 82).toFixed(1) + '%';
        p.style.top = (6 + (i % 4) * 16) + '%';
        p.style.animationDuration = (6.4 + (i % 4) * 1.4).toFixed(1) + 's';
        p.style.animationDelay = (-((i * 0.9) % 6)).toFixed(1) + 's';
      } else {
        p.className = 'wf-mote';
        p.style.left = (12 + (i * 8.4) % 78).toFixed(1) + '%';
        p.style.top = (14 + (i % 5) * 14) + '%';
        p.style.animationDuration = (5.2 + (i % 4) * 1.2).toFixed(1) + 's';
        p.style.animationDelay = (-((i * 0.8) % 5)).toFixed(1) + 's';
      }
      host.appendChild(p);
    }
  }

  // 柜台「轻声细问一句」：触发二段隐藏心事对话 + 角色 Q 弹回应 + 解锁知心小费加赏！
  function askCurrentCustomerDeeper() {
    if (!state.currentOrder) return;
    if(state.askedCurrentOrder){
      const follow=ORDER_EXTRAS[state.currentOrder.id]?.follow;
      if(follow){
        $('ask-reply-text').textContent=follow[1];
        $('ask-hint-tag').textContent=state.currentOrder.storyChapter;
        $('ask-btn-label').textContent='已读';
        $('btn-ask-deeper').classList.add('asked');
        $('btn-ask-deeper').disabled=true;
        Audio.playNpcHop(350);
      }
      return;
    }
    const ord = state.currentOrder;
    const cust = CUSTOMERS[ord.customerId];
    const extra = ORDER_EXTRAS[ord.id] || {
      askReply: '“其实你愿意多问我一句，我就已经觉得特别温暖啦！只要花枝有高低错落、色彩柔和，我一定超喜欢！”',
      askHint: '知心加赏：完成这束花将额外获得知心贝壳 +20 枚',
      askBonus: 20
    };

    state.askedCurrentOrder = true;
    const rangeAfterAsk = computeOrderBudgetRange(ord);
    $('cust-budget').textContent = `${rangeAfterAsk.base}~${rangeAfterAsk.stretchCap}`;
    const budgetPill = $('cust-budget-pill');
    if (budgetPill) {
      budgetPill.classList.remove('budget-boosted');
      void budgetPill.offsetWidth;
      budgetPill.classList.add('budget-boosted');
    }
    $('ask-reply-text').textContent = extra.askReply;
    $('ask-hint-tag').textContent = ord.openDesign ? extra.askHint : `${extra.askHint} · 预算上限提升至 ${rangeAfterAsk.stretchCap} 贝壳`;
    $('ask-reveal-box').classList.remove('hidden');

    const askBtn = $('btn-ask-deeper');
    const askLabel = $('ask-btn-label');
    if (askBtn && !extra.follow) askBtn.classList.add('asked');
    if (askLabel) askLabel.textContent = extra.follow?.[0] || `已读 (+${extra.askBonus} 贝壳)`;
    checkAllAchievements();

    // 居民害羞/动情探身悄悄话回应演出
    Audio.playNpcHop(Math.max(220, ((cust && cust.voicePitch) || 520) * 0.58));
    spawnHappyHearts();
    showNpcEmote('chat', '其实还有件小事…', 2600);
    if (window.NpcActor) {
      window.NpcActor.setMood('lobby', 'confide', { sign: 'heart', signMs: 2200, forceSign: true });
    } else {
      elNpcStage.classList.remove('poked', 'greet-nod');
      void elNpcStage.offsetWidth;
      elNpcStage.classList.add('poked');
      setTimeout(() => elNpcStage.classList.remove('poked'), 560);
    }
    notifyOnboard('ask_more');
  }

  // 单间穿插「蜜桃湾午后奇遇」二选一事件牌
  function openTownEventThen(nextFn) {
    const ev = TOWN_EVENTS[state.eventCursor % TOWN_EVENTS.length];
    state.eventCursor++;
    if (!ev) {
      nextFn();
      return;
    }

    const evIc = $('ev-icon');
    if (evIc) evIc.innerHTML = ic(ev.iconKey || 'sparkle', 'clay-ic-lg');
    $('ev-kicker').textContent = ev.kicker || '蜜桃湾午后奇遇';
    $('ev-title').textContent = ev.title;
    $('ev-desc').textContent = ev.desc;
    $('btn-event-a').textContent = ev.optA.label;
    $('btn-event-b').textContent = ev.optB.label;

    const applyChoice = (opt) => {
      if (opt.cost && state.coins < opt.cost) {
        showToast(`当前贝壳罐仅 ${state.coins} 枚（不足 ${opt.cost} 枚），试试另一个暖心选择吧`);
        return;
      }
      if (opt.cost) state.coins -= opt.cost;
      if (opt.spendAnyFlower) {
        const avail = FLOWERS.find((f) => (state.stock[f.id] || 0) > 1) || FLOWERS.find((f) => (state.stock[f.id] || 0) > 0);
        if (avail) state.stock[avail.id]--;
      }
      if (opt.rewardCoins) {
        state.coins += opt.rewardCoins;
        state.dayEarned += opt.rewardCoins;
        spawnFlyingCoins(opt.rewardCoins);
      }
      if (opt.rewardStock) {
        Object.keys(opt.rewardStock).forEach((fid) => {
          state.stock[fid] = (state.stock[fid] || 0) + opt.rewardStock[fid];
        });
      }
      if (opt.weatherOverride) {
        state.weatherOverride = opt.weatherOverride;
      }
      if (opt.tempTipBonus) {
        state.tempTipBonus += opt.tempTipBonus;
      }
      Audio.playSuccessChime();
      $('event-modal').classList.add('hidden');
      updateTopHud();
      autoSaveNow();
      showToast(opt.toast || '蜜桃湾的小插曲让今天更温暖啦！');
      setTimeout(nextFn, 280);
    };

    $('btn-event-a').onclick = () => applyChoice(ev.optA);
    $('btn-event-b').onclick = () => applyChoice(ev.optB);
    $('event-modal').classList.remove('hidden');
  }

  // ============ 玩法变数 ①：蜜桃海湾退潮寻宝赶海地图（支持鎏金小木铲高爆率进阶！） ============
  function initBeachBoard() {
    const rarePool = FLOWERS.map(f=>f.id);
    const pickRare = () => rarePool[Math.floor(Math.random() * rarePool.length)];
    const golden = hasGoldenShovel();
    const spots = golden
      ? [
        { kind: 'shell', val: 24, iconKey: 'shell', title: '珍珠贝壳 +24' },
        { kind: 'shell', val: 30, iconKey: 'shell', title: '月光贝壳 +30' },
        { kind: 'shell', val: 42, iconKey: 'sparkle', title: '鎏金珍珠贝 +42', rare: true },
        { kind: 'shell', val: 52, iconKey: 'sparkle', title: '极品金珠贝 +52', rare: true },
        { kind: 'flower', fid: pickRare(), iconKey: 'flower', rare: true },
        { kind: 'flower', fid: pickRare(), iconKey: 'flower', rare: true },
        { kind: 'flower', fid: pickRare(), iconKey: 'flower', rare: true },
        { kind: 'flower', fid: pickRare(), iconKey: 'flower', rare: true },
        { kind: 'bottle_double', iconKey: 'bottle', title: '漂流瓶：下一铲双倍！', rare: true },
        { kind: 'bottle_double', iconKey: 'bottle', title: '星光漂流瓶：下一铲双倍！', rare: true },
        { kind: 'bottle_digs', iconKey: 'bottle', title: '漂流瓶：再送 2 铲！', rare: true },
        { kind: 'crab', val: 20, iconKey: 'crab', title: '害羞小螃蟹掉下 +20 贝壳' }
      ]
      : [
        { kind: 'shell', val: 18, iconKey: 'shell', title: '珍珠贝壳 +18' },
        { kind: 'shell', val: 22, iconKey: 'shell', title: '月光贝壳 +22' },
        { kind: 'shell', val: 28, iconKey: 'shell', title: '彩虹贝壳 +28' },
        { kind: 'shell', val: 38, iconKey: 'sparkle', title: '稀有金珠贝 +38', rare: true },
        { kind: 'flower', fid: pickRare(), iconKey: 'flower', rare: true },
        { kind: 'flower', fid: pickRare(), iconKey: 'flower', rare: true },
        { kind: 'flower', fid: pickRare(), iconKey: 'flower', rare: true },
        { kind: 'bottle_double', iconKey: 'bottle', title: '漂流瓶：下一铲双倍！', rare: true },
        { kind: 'bottle_digs', iconKey: 'bottle', title: '漂流瓶：再送 2 铲！', rare: true },
        { kind: 'crab', val: 12, iconKey: 'crab', title: '害羞小螃蟹掉下 +12 贝壳' },
        { kind: 'crab', val: 14, iconKey: 'crab', title: '横跑小螃蟹掉下 +14 贝壳' },
        { kind: 'shell', val: 20, iconKey: 'shell', title: '海盐贝壳 +20' }
      ];
    for (let i = spots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [spots[i], spots[j]] = [spots[j], spots[i]];
    }
    const moundVariants = ['mound-a', 'mound-b', 'mound-c', 'mound-d'];
    const moundIcons = ['shell', 'wave', 'sparkle', 'leaf'];
    state.beachBoard = spots.map((s, idx) => ({
      ...s,
      dug: false,
      moundVariant: moundVariants[idx % moundVariants.length],
      moundIconKey: moundIcons[idx % moundIcons.length]
    }));
  }

  function renderBeachBoard() {
    if (!state.beachBoard) initBeachBoard();
    const maxDigs = getDailyBeachDigs();
    $('beach-digs').textContent = `${state.beachDigsLeft} / ${maxDigs}`;
    const bk = $('beach-kicker');
    if (bk) bk.textContent = `OAK RIVER COVE · 每日 ${maxDigs} 铲${hasGoldenShovel() ? '鎏金' : ''}退潮寻宝`;
    $('beach-double-badge').classList.toggle('hidden', !state.beachDoubleNext);
    $('beach-haul-summary').textContent = `本趟赶海收获：${state.beachHaulShells} 贝壳 · ${state.beachHaulFlowers} 枝野生鲜花`;
    const grid = $('beach-grid');
    grid.innerHTML = '';

    const moundVariants = ['mound-a', 'mound-b', 'mound-c', 'mound-d'];
    const moundIcons = ['shell', 'wave', 'sparkle', 'leaf'];

    state.beachBoard.forEach((spot, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const variant = spot.moundVariant || moundVariants[idx % moundVariants.length];
      btn.className = `sand-spot ${variant}` + (spot.dug ? ' dug' : '') + (spot.dug && spot.rare ? ' prize-rare' : '');
      if (!spot.dug) {
        const mIconKey = spot.moundIconKey || moundIcons[idx % moundIcons.length];
        btn.innerHTML = `
          <span class="sp-mound">${ic(mIconKey, 'clay-ic-lg')}</span>
          <span class="sp-hint">轻挖此处</span>
        `;
        btn.addEventListener('click', () => digBeachSpot(idx, btn));
      } else if (spot.kind === 'flower') {
        const f = FLOWERS.find((x) => x.id === spot.fid) || FLOWERS[0];
        btn.innerHTML = `
          <img src="${f.img}" alt="${f.name}" />
          <span class="sp-res-title">${f.name} +${spot.grantedQty || 1}</span>
        `;
      } else {
        const resKey = spot.iconKey || (spot.kind === 'crab' ? 'crab' : (spot.kind && spot.kind.startsWith('bottle') ? 'bottle' : 'shell'));
        btn.innerHTML = `
          <span class="sp-mound">${ic(resKey, 'clay-ic-lg')}</span>
          <span class="sp-res-title">${spot.displayTitle || spot.title}</span>
        `;
      }
      grid.appendChild(btn);
    });
  }

  // ============ 蜜桃海湾退潮赶海：漂流瓶手写字条 + 扬沙飞字 + 横跑小螃蟹彩蛋 ============
  const DRIFT_BOTTLE_NOTES = [
    { from: '老船匠布朗 · 航海旧笺', text: '“退潮后的蜜桃海湾最安静，把白玉兰和垂柳插进青玉瓶，能闻到雨后甲板的味道。”' },
    { from: '烘焙师露露 · 奶油小条', text: '“偷偷告诉你：给奶油粉玫瑰去叶再喷上蜜橘香雾，香气甜得像刚出炉的可颂！”' },
    { from: '邮差少年阿莫 · 河岸速记', text: '“今天在木栈桥捡到三枚会发光的贝壳，听说攒够它们就能让湖畔花祭亮起来！”' },
    { from: '音乐家薇薇安 · 谱纸残页', text: '“给花束修出高低错落的三角层次，就像一首有起伏的小夜曲，评委会打高分哦。”' },
    { from: '裁缝奶奶玛莎 · 亚麻折签', text: '“旧花其实不曾枯萎——只要温柔剪短花茎、摘去倦叶，它就能重新焕发生机。”' },
    { from: '小画家诺亚 · 星图便签', text: '“湖畔星雾喷雾和蓝星花是绝配，晚风吹过来时花瓣会像银河一样发微光。”' },
    { from: '花农大叔 · 晨市秘籍', text: '“晨露花市每天都有特惠花车和限量惊喜花篮，善用预算结余才能把花房越装越美！”' },
    { from: '远方旅人 · 海盐问候', text: '“愿捡到这只漂流瓶的你，今晚推开窗也能听见温柔的风铃与潮声。”' }
  ];
  let beachCrabTimer = null;
  let beachCrabHideTimer = null;
  let beachBottleNoteTimer = null;
  let beachCrabsCaughtThisTide = 0;

  function showDriftBottleNote(effectTag) {
    const box = $('beach-bottle-note');
    const title = $('bbn-title');
    const txt = $('bbn-text');
    if (!box || !title || !txt) return;
    const note = DRIFT_BOTTLE_NOTES[Math.floor(Math.random() * DRIFT_BOTTLE_NOTES.length)];
    title.textContent = `${note.from} · ${effectTag}`;
    txt.textContent = note.text;
    box.classList.remove('hidden', 'show');
    void box.offsetWidth;
    box.classList.add('show');
    if (beachBottleNoteTimer) clearTimeout(beachBottleNoteTimer);
    beachBottleNoteTimer = setTimeout(() => {
      box.classList.remove('show');
      setTimeout(() => box.classList.add('hidden'), 260);
    }, 5200);
  }

  function spawnBeachDigFx(anchorEl, labelText, tone = 'shell') {
    const layer = $('beach-fx-layer');
    if (!layer || !anchorEl) return;
    const lr = layer.getBoundingClientRect();
    const ar = anchorEl.getBoundingClientRect();
    const cx = ar.left + ar.width / 2 - lr.left;
    const cy = ar.top + ar.height / 2 - lr.top;

    // 7 颗扬起的金色沙粒与水花微光
    for (let i = 0; i < 7; i++) {
      const dot = document.createElement('span');
      dot.className = 'beach-sand-dot';
      const ang = (-Math.PI * 0.9) + (i / 6) * (Math.PI * 0.8) + (Math.random() - 0.5) * 0.25;
      const dist = 28 + Math.random() * 34;
      dot.style.left = `${cx}px`;
      dot.style.top = `${cy}px`;
      dot.style.setProperty('--dx', `${Math.round(Math.cos(ang) * dist)}px`);
      dot.style.setProperty('--dy', `${Math.round(Math.sin(ang) * dist - 12)}px`);
      layer.appendChild(dot);
      setTimeout(() => dot.remove(), 620);
    }

    // 浮动收获胶囊飞字（自动夹紧左右安全边距，捉到边角小螃蟹也绝不裁切！）
    if (labelText) {
      const pop = document.createElement('div');
      pop.className = `beach-loot-pop tone-${tone}`;
      pop.textContent = labelText;
      const lw = lr.width || window.innerWidth || 1280;
      const safeX = Math.max(128, Math.min(lw - 128, cx));
      pop.style.left = `${safeX}px`;
      pop.style.top = `${Math.max(28, cy - 14)}px`;
      layer.appendChild(pop);
      setTimeout(() => pop.remove(), 1150);
    }
  }

  function stopBeachAmbientTimers() {
    if (beachCrabTimer) { clearTimeout(beachCrabTimer); beachCrabTimer = null; }
    if (beachCrabHideTimer) { clearTimeout(beachCrabHideTimer); beachCrabHideTimer = null; }
    const crab = $('beach-roaming-crab');
    if (crab) crab.classList.add('hidden');
  }

  function scheduleRoamingCrab(delayMs) {
    if (beachCrabTimer) clearTimeout(beachCrabTimer);
    const bv = $('beach-view');
    if (!bv || bv.classList.contains('hidden') || beachCrabsCaughtThisTide >= 2) return;
    beachCrabTimer = setTimeout(() => {
      const bvNow = $('beach-view');
      const crab = $('beach-roaming-crab');
      if (!bvNow || bvNow.classList.contains('hidden') || !crab || beachCrabsCaughtThisTide >= 2) return;
      const fromLeft = Math.random() < 0.5;
      const topPct = (56 + Math.random() * 26).toFixed(1) + '%';
      crab.style.top = topPct;
      crab.classList.remove('hidden', 'from-left', 'from-right', 'caught');
      void crab.offsetWidth;
      crab.classList.add(fromLeft ? 'from-left' : 'from-right');
      if (Audio && Audio.playCrabScuttle) Audio.playCrabScuttle();
      if (beachCrabHideTimer) clearTimeout(beachCrabHideTimer);
      beachCrabHideTimer = setTimeout(() => {
        if (!crab.classList.contains('caught')) {
          crab.classList.add('hidden');
          scheduleRoamingCrab(8500 + Math.random() * 4500);
        }
      }, 6200);
    }, delayMs || (6200 + Math.random() * 4200));
  }

  function catchRoamingCrab() {
    const crab = $('beach-roaming-crab');
    if (!crab || crab.classList.contains('hidden') || crab.classList.contains('caught')) return;
    crab.classList.add('caught');
    if (beachCrabHideTimer) { clearTimeout(beachCrabHideTimer); beachCrabHideTimer = null; }
    beachCrabsCaughtThisTide++;
    const bonusShells = hasGoldenShovel() ? 30 : 22;
    state.coins += bonusShells;
    state.beachHaulShells += bonusShells;
    const pool = FLOWERS.map(f=>f.id);
    const fid = pool[Math.floor(Math.random() * pool.length)];
    const f = FLOWERS.find((x) => x.id === fid) || FLOWERS[0];
    state.stock[f.id] = (state.stock[f.id] || 0) + 1;
    state.beachHaulFlowers += 1;
    state.beachEverDug = true;
    checkAllAchievements();

    spawnBeachDigFx(crab, `捉到小螃蟹! +${bonusShells} 贝壳 & ${f.name} +1`, 'rare');
    Audio.playSuccessChime();
    const msgEl = $('beach-status-msg');
    if (msgEl) msgEl.textContent = `好眼力！捉住了横跑的害羞小螃蟹，它慌张留下 +${bonusShells} 贝壳和 1 枝野生【${f.name}】！`;
    updateTopHud();
    renderBeachBoard();
    if (state.mode === 'studio') renderFlowerTray();
    autoSaveNow();
    setTimeout(() => {
      crab.classList.add('hidden');
      if (beachCrabsCaughtThisTide < 2) scheduleRoamingCrab(9500);
    }, 340);
  }

  function digBeachSpot(idx, btnEl) {
    const spot = state.beachBoard && state.beachBoard[idx];
    if (!spot || spot.dug) return;
    if (state.beachDigsLeft <= 0) {
      showToast('今日小木铲用完啦！可点上方花 25 贝壳再赶一趟潮，或明天清晨自动补满');
      return;
    }

    state.beachDigsLeft--;
    spot.dug = true;
    state.beachEverDug = true;
    const mult = state.beachDoubleNext ? 2 : 1;
    state.beachDoubleNext = false;
    Audio.playSandDig();

    const msgEl = $('beach-status-msg');
    if (spot.kind === 'shell') {
      const gain = spot.val * mult;
      state.coins += gain;
      state.beachHaulShells += gain;
      spot.displayTitle = `+${gain} 贝壳${mult > 1 ? ' (双倍)' : ''}`;
      Audio.playCoin();
      spawnBeachDigFx(btnEl, `+${gain} 贝壳`, mult > 1 || spot.rare ? 'rare' : 'shell');
      if (msgEl) msgEl.textContent = `挖到发光贝壳 +${gain} 枚，已收入贝壳罐！`;
    } else if (spot.kind === 'flower') {
      const f = FLOWERS.find((x) => x.id === spot.fid) || FLOWERS[0];
      const qty = 1 * mult;
      state.stock[f.id] = (state.stock[f.id] || 0) + qty;
      state.beachHaulFlowers += qty;
      spot.grantedQty = qty;
      Audio.playSuccessChime();
      let seedExtra = '';
      if (PLANTER_SEEDS && PLANTER_SEEDS.length && Math.random() < 0.38) {
        const pickedSeed = PLANTER_SEEDS[Math.floor(Math.random() * PLANTER_SEEDS.length)];
        state.planterSeeds[pickedSeed.id] = (state.planterSeeds[pickedSeed.id] || 0) + 1;
        seedExtra = `（还顺手拾到 1 颗【${pickedSeed.name}】，可回窗台小花圃播种！）`;
      }
      spawnBeachDigFx(btnEl, `${f.name} ×${qty}${seedExtra ? ' +花种!' : ''}`, 'flower');
      if (msgEl) msgEl.textContent = `惊喜！在河湾水草边采到野生【${f.name}】×${qty}！${seedExtra}`;
      if (state.mode === 'studio') renderFlowerTray();
    } else if (spot.kind === 'bottle_double') {
      state.beachDoubleNext = true;
      Audio.playKeepsakeGift();
      spawnBeachDigFx(btnEl, '下一铲收获翻倍!', 'rare');
      showDriftBottleNote('下一铲奖励翻倍');
      if (msgEl) msgEl.textContent = '拔开神秘漂流瓶！纸条写着祝福——你的【下一铲收获直接翻倍】！';
    } else if (spot.kind === 'bottle_digs') {
      state.beachDigsLeft += 2;
      Audio.playKeepsakeGift();
      spawnBeachDigFx(btnEl, '小木铲 +2!', 'rare');
      showDriftBottleNote('赠送备用小木铲 +2');
      if (msgEl) msgEl.textContent = '漂流瓶里藏着一把备用小木铲！额外获得 +2 次挖掘机会！';
    } else if (spot.kind === 'crab') {
      const gain = spot.val * mult;
      state.coins += gain;
      state.beachHaulShells += gain;
      spot.displayTitle = `小螃蟹掉下 +${gain} 贝壳`;
      Audio.playCrabScuttle();
      spawnBeachDigFx(btnEl, `小螃蟹 +${gain} 贝壳`, 'shell');
      if (msgEl) msgEl.textContent = `噗嗤！一只害羞小螃蟹举着钳子横跑溜走，慌忙丢下 +${gain} 枚贝壳！`;
    }

    updateTopHud();
    renderBeachBoard();
    checkAllAchievements();
    autoSaveNow();
  }

  function openBeachModal() {
    setTownDrawerOpen(false);
    setAAASpeaker(null);
    resetStudioLoupe();
    playBookOpenSfx();
    if (!state.beachBoard) {
      initBeachBoard();
      beachCrabsCaughtThisTide = 0;
    }
    renderBeachBoard();
    hideTownScenes();
    elLobby.classList.add('hidden');
    elStudio.classList.add('hidden');
    if (workbench && typeof workbench.setLiveAnimation === 'function') workbench.setLiveAnimation(false);
    const bv = $('beach-view');
    if (bv) bv.classList.remove('hidden');
    setAAAScene('beach');
    scheduleRoamingCrab(4200);
    notifyOnboard('beach_opened');
  }

  // ============ 玩法变数 ②：花香魔法喷雾 + 玩法变数 ③：中途居民探头突发加戏 ============
  const MIST_META = {
    dew: { name: '晨露青草', lovers: ['milo', 'arthur', 'noah'] },
    honey: { name: '蜂蜜柑橘', lovers: ['lulu', 'martha'] },
    star: { name: '湖畔星雾', lovers: ['vivian'] }
  };

  const RIBBON_NAMES = {
    gold: '奶油金真丝结',
    berry: '复古莓红真丝结',
    sage: '森林雾绿真丝结',
    sakura: '樱花粉真丝结',
    star: '星空蓝真丝结'
  };

  function syncRibbonButtons() {
    syncStemPad();
    const cur = workbench ? workbench.ribbonColor : null;
    document.querySelectorAll('#ribbon-dots .rb-dot').forEach((b) => {
      const active = b.getAttribute('data-ribbon') === cur;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const compBtn = $('btn-comp-guide');
    if (compBtn && workbench) {
      const on = !!workbench.showCompGuide;
      compBtn.classList.toggle('active', on);
      compBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    syncCraftCustomizerUI();
  }

  function syncMistButtons() {
    const cur = workbench ? workbench.activeMist : null;
    document.querySelectorAll('#mist-btns .mist-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-mist') === cur);
    });
    const tag = $('mist-status-tag');
    if (tag) {
      if (!cur) tag.textContent = '点睛';
      else {
        const ord = (!state.sandboxMode && !state.mysteryMode) ? state.currentOrder : null;
        const matched = ord && MIST_META[cur] && MIST_META[cur].lovers.includes(ord.customerId);
        tag.textContent = matched ? '香气共鸣' : '已附魔';
      }
    }
  }

  function applyMistSpray(mistId) {
    if (!workbench || workbench.stems.length < 1) {
      showToast('先插至少 1 枝鲜花再喷洒魔法花香喷雾吧');
      return;
    }
    workbench.setMist(mistId);
    Audio.playMistSpray();
    syncMistButtons();
    checkTwistProgress();
    updateStudioBudgetBar();
    notifyOnboard('mist_sprayed', { mistId });
    const ord = (!state.sandboxMode && !state.mysteryMode) ? state.currentOrder : null;
    const meta = MIST_META[mistId];
    if (ord && meta && meta.lovers.includes(ord.customerId)) {
      showToast(`【${meta.name}】与客人心意产生香气共鸣！交付额外 +20 贝壳`);
    } else if (meta) {
      showToast(`已为花束喷上【${meta.name}】魔法微光，明信片也会保留这层仙气`);
    }
  }

  function maybeTriggerMidTwist() {
    if (state.sandboxMode || state.mysteryMode || !state.currentOrder || !workbench) return;
    const ord = state.currentOrder;
    if (ord.openDesign || workbench.stems.length < 2 || state.twistShownForOrder === ord.id) return;
    state.twistShownForOrder = ord.id;

    const cust = CUSTOMERS[ord.customerId] || CUSTOMERS.milo;
    const shortName = cust.name.split('·').pop().trim();
    let twist;
    if (['milo', 'arthur', 'noah'].includes(ord.customerId)) {
      twist = {
        custId: ord.customerId,
        desc: '刚起微风啦！能顺手喷一下右侧「晨露」定住水光吗？',
        check: () => workbench && workbench.activeMist === 'dew',
        reward: 25,
        done: false
      };
    } else if (['lulu', 'martha'].includes(ord.customerId)) {
      twist = {
        custId: ord.customerId,
        desc: '对了花艺师！顺手用「去叶」或喷「蜜橘」更甜美哦！',
        check: () => workbench && (workbench.activeMist === 'honey' || workbench.stems.some((s) => s.noLeaf)),
        reward: 25,
        done: false
      };
    } else {
      twist = {
        custId: ord.customerId,
        desc: '湖面有星光，能给花束喷一下右侧「星雾」让它发光吗？',
        check: () => workbench && workbench.activeMist === 'star',
        reward: 25,
        done: false
      };
    }
    state.activeTwist = twist;
    $('twist-avatar').src = cust.img;
    $('twist-who').textContent = `${shortName}探头补充`;
    $('twist-reward').textContent = `+${twist.reward} 贝壳`;
    $('twist-desc').textContent = twist.desc;
    const card = $('studio-twist-card');
    card.classList.remove('hidden', 'done');
    Audio.playNpcHop(420);
    checkTwistProgress();
    notifyOnboard('twist_shown');
  }

  function checkTwistProgress() {
    const t = state.activeTwist;
    const card = $('studio-twist-card');
    if (!t || !card || card.classList.contains('hidden')) return;
    if (!t.done && t.check()) {
      t.done = true;
      card.classList.add('done');
      $('twist-reward').textContent = `✓ +${t.reward} 贝壳`;
      Audio.playCoin();
      showToast(`临时加戏达成！交付时额外获赠 +${t.reward} 枚贝壳`);
    }
  }

  // 交付瞬间从柜台花束位置飞向左上角贝壳罐的实体贝壳特效
  function spawnFlyingCoins(earnedAmount) {
    const layer = $('coin-fly-layer');
    const targetEl = document.querySelector('.coin-pill');
    if (!layer || !targetEl) return;
    const tRect = targetEl.getBoundingClientRect();
    const startX = window.innerWidth * 0.42;
    const startY = window.innerHeight * 0.72;
    const count = Math.min(8, Math.max(4, Math.round(earnedAmount / 24)));

    for (let i = 0; i < count; i++) {
      const coin = document.createElement('div');
      coin.className = 'flying-coin';
      coin.innerHTML = ic('shell', 'clay-ic-sm');
      const ox = (Math.random() - 0.5) * 90;
      const oy = (Math.random() - 0.5) * 40;
      coin.style.left = (startX + ox) + 'px';
      coin.style.top = (startY + oy) + 'px';
      layer.appendChild(coin);

      const dx = (tRect.left + tRect.width * 0.35) - (startX + ox);
      const dy = (tRect.top + tRect.height * 0.5) - (startY + oy);
      setTimeout(() => {
        coin.style.transform = `translate(${dx.toFixed(0)}px, ${dy.toFixed(0)}px) scale(0.55)`;
        coin.style.opacity = '0.25';
        if (i === 0 || i === count - 1) Audio.playCoin();
      }, 60 + i * 75);

      setTimeout(() => {
        coin.remove();
        if (i === count - 1) {
          targetEl.classList.remove('coin-pop');
          void targetEl.offsetWidth;
          targetEl.classList.add('coin-pop');
        }
      }, 820 + i * 75);
    }
  }

  // 渲染「蜜桃湾暖灯手账簿」（左页 7 盏记忆灯阵 + 右页居民回信与店主手记）
  function renderStoryChronicle() {
    const litEl = $('story-lit-cnt');
    if (litEl) litEl.textContent = `${state.completedStoryIds.length} / 14`;

    // 1. 左页 7 日暖灯记忆灯阵
    const track = $('lantern-track');
    if (track) {
      track.innerHTML = '';
      DAYS_SCHEDULE.forEach((d) => {
        const doneCnt = d.orders.filter((o) => state.completedStoryIds.includes(o.id)).length;
        const isLit = doneCnt >= d.orders.length;
        const isPartial = doneCnt > 0 && !isLit;
        const node = document.createElement('div');
        node.className = 'lantern-node' + (isLit ? ' lit' : (isPartial ? ' partial' : ''));
        node.innerHTML = `
          <span class="ln-bulb">${ic('lantern', 'clay-ic-sm')}</span>
          <strong>第 ${d.day} 盏</strong>
          <span>${isLit ? (d.lanternName || '已点亮') : (isPartial ? `点亮中 ${doneCnt}/2` : '待点亮')}</span>
        `;
        track.appendChild(node);
      });
    }

    // 2. 右页 6 位居民独立暗线与手写回信
    const grid = $('story-chars-grid');
    if (!grid) return;
    grid.innerHTML = '';
    const allOrders = DAYS_SCHEDULE.flatMap((d) => d.orders.map((o) => ({ ...o, day: d.day })));

    Object.values(CUSTOMERS).forEach((cust) => {
      const custOrders = allOrders.filter((o) => o.customerId === cust.id);
      if(!custOrders.length)return;
      const unlockedOrders = custOrders.filter((o) => state.completedStoryIds.includes(o.id));
      const complete = unlockedOrders.length >= custOrders.length && custOrders.length > 0;

      const card = document.createElement('article');
      card.className = 'story-char-card' + (complete ? ' complete' : '');

      let lettersHtml = '';
      if (unlockedOrders.length === 0) {
        lettersHtml = `<div class="sc-teaser">${ic('newLeaf', 'clay-ic-xs')} <strong>未解锁心事：</strong>${cust.arcTeaser || '等待这位居民推开多灵球的花店的木门……'}</div>`;
      } else {
        lettersHtml = unlockedOrders.map((o) => `
          <div class="letter-sheet">
            <h4>${ic('mail', 'clay-ic-xs')} ${o.letterTitle || (o.storyChapter + ' · 回信')}</h4>
            <p>${o.letterBody || ''}</p>
            <div class="letter-sign">${o.letterSign || ('—— ' + cust.name)}</div>
          </div>
        `).join('');
        if (!complete) {
          lettersHtml += `<div class="sc-teaser">${ic('sparkle', 'clay-ic-xs')} 还有后续暗线将在之后几日重逢时揭晓，记得继续为 ${cust.name.split('·').pop().trim()} 留一盏暖灯哦。</div>`;
        }
      }

      const bondHtml = (window.ClayBonds && typeof window.ClayBonds.getStoryVillagerBondHtml === 'function')
        ? window.ClayBonds.getStoryVillagerBondHtml(cust.id)
        : '';

      card.innerHTML = `
        <div class="sc-head">
          <img class="sc-avatar" src="${cust.img}" alt="${cust.name}" />
          <div class="sc-meta">
            <h3>
              ${cust.name}
              <span class="sc-prog-badge">${complete ? '✦ 暗线圆满' : `心灯 ${unlockedOrders.length} / ${custOrders.length}`}</span>
            </h3>
            <div class="sc-arc-name">暗线：《${cust.arcTitle || '蜜桃湾的温暖记忆'}》</div>
          </div>
        </div>
        ${bondHtml}
        ${lettersHtml}
      `;
      grid.appendChild(card);
    });

    renderProtagonistDiary();
    setStoryTab(state.storyTab || 'villagers');
  }

  function getUnlockedDiaryMaxDay() {
    if (state.freeMode) return 7;
    let maxDay = Math.min(7, (state.dayIndex || 0) + 1);
    if (Array.isArray(DAYS_SCHEDULE) && state.completedStoryIds.length > 0) {
      DAYS_SCHEDULE.forEach((d) => {
        if (d.orders && d.orders.some((o) => state.completedStoryIds.includes(o.id))) {
          if (d.day > maxDay) maxDay = d.day;
        }
      });
    }
    return Math.min(7, Math.max(1, maxDay));
  }

  function renderProtagonistDiary() {
    const listEl = $('story-diary-list');
    if (!listEl) return;
    const entries = Array.isArray(PROTAGONIST_DIARY) ? PROTAGONIST_DIARY : [];
    const maxDay = getUnlockedDiaryMaxDay();
    const unlockedCnt = entries.filter((e) => e.day <= maxDay).length;
    const cntEl = $('diary-unlocked-cnt');
    if (cntEl) cntEl.textContent = `${unlockedCnt}/${entries.length || 7}`;

    listEl.innerHTML = '';

    const timelineWrap = document.createElement('div');
    timelineWrap.id = 'story-mainline-timeline';
    timelineWrap.className = 'story-mainline-timeline';
    if (window.ClayStoryEchoes && typeof window.ClayStoryEchoes.renderStoryTimelineHtml === 'function') {
      const timelineHtml = window.ClayStoryEchoes.renderStoryTimelineHtml(
        state.dayIndex,
        state.freeMode,
        getStoryTheaterState()
      );
      if (timelineHtml) {
        timelineWrap.innerHTML = timelineHtml;
        hydrateIcons(timelineWrap);
      }
    }
    if (timelineWrap.innerHTML.trim()) {
      listEl.appendChild(timelineWrap);
    }

    entries.forEach((item) => {
      const unlocked = item.day <= maxDay;
      const card = document.createElement('article');
      card.className = 'diary-entry' + (unlocked ? '' : ' locked');
      if (unlocked) {
        const wKey = item.weatherIconKey || 'sun';
        card.innerHTML = `
          <div class="diary-entry-head">
            <span class="diary-date">${item.dateLabel || ('第 ' + item.day + ' 日')}</span>
            <span class="diary-weather" aria-hidden="true">${ic(wKey, 'clay-ic-sm')}</span>
          </div>
          <h3 class="diary-title">${item.title || ''}</h3>
          <p class="diary-body">${item.entry || ''}</p>
        `;
      } else {
        card.innerHTML = `
          <div class="diary-entry-head">
            <span class="diary-date">第 ${item.day} 日 · 尚未翻开</span>
            <span class="diary-weather" aria-hidden="true">${ic('ribbon', 'clay-ic-sm')}</span>
          </div>
          <h3 class="diary-title">第 ${item.day} 页店主手记待解锁</h3>
          <p class="diary-body">继续点亮蜜桃湾的暖灯、迎来第 ${item.day} 日营业后，这一页归乡自愈日记便会悄悄浮现……</p>
        `;
      }
      listEl.appendChild(card);
    });
  }

  function renderCombosCompendium() {
    const grid = $('story-combos-grid');
    if (!grid) return;
    const list = Array.isArray(FLORAL_COMBOS) ? FLORAL_COMBOS : [];
    const disc = Array.isArray(state.discoveredCombos) ? state.discoveredCombos : [];
    const cntEl = $('combos-unlocked-cnt');
    if (cntEl) cntEl.textContent = `${disc.length}/${list.length}`;
    grid.innerHTML = '';
    list.forEach((c) => {
      const unlocked = disc.includes(c.id);
      const card = document.createElement('article');
      card.className = 'combo-card' + (unlocked ? '' : ' locked');
      if (unlocked) {
        const chips = c.flowers.map((fid) => {
          const fl = FLOWERS.find((x) => x.id === fid);
          return fl ? `<span class="cc-fl-chip"><img src="${fl.img}" alt="${fl.name}" /><span>${fl.name}</span></span>` : '';
        }).join('');
        card.innerHTML = `
          <div class="cc-head">
            <strong>✦ ${c.name}</strong>
            <span class="cc-bonus">+${c.bonus} 贝壳</span>
          </div>
          <div class="cc-flowers">${chips}</div>
          <p class="cc-poem">「${c.poem}」</p>
        `;
      } else {
        card.innerHTML = `
          <div class="cc-head">
            <strong>未解锁秘传花语</strong>
            <span class="cc-bonus">+${c.bonus} 贝壳</span>
          </div>
          <p class="cc-poem">搭配线索：${c.hint}</p>
        `;
      }
      grid.appendChild(card);
    });
  }

  function renderAchievementsTab() {
    const wrap = $('story-badges-wrap');
    if (!wrap) return;
    const list = Array.isArray(SHOP_ACHIEVEMENTS) ? SHOP_ACHIEVEMENTS : [];
    const unlocked = Array.isArray(state.unlockedAchievements) ? state.unlockedAchievements : [];
    const cntEl = $('badges-unlocked-cnt');
    if (cntEl) cntEl.textContent = `${unlocked.length}/${list.length}`;
    const pct = list.length ? Math.round((unlocked.length / list.length) * 100) : 0;

    wrap.innerHTML = `
      <div class="badges-summary-bar">
        <div class="bsb-row">
          <span>蜜桃湾多灵球的花店 · 全图鉴达成度</span>
          <strong>${unlocked.length} / ${list.length}（${pct}%）</strong>
        </div>
        <div class="bsb-track"><div class="bsb-fill" style="width:${pct}%"></div></div>
      </div>
      <div class="ach-grid"></div>
    `;
    const grid = wrap.querySelector('.ach-grid');
    list.forEach((a) => {
      const done = unlocked.includes(a.id);
      const card = document.createElement('article');
      card.className = 'ach-card' + (done ? '' : ' locked');
      card.innerHTML = `
        <span class="ach-card-ic">${ic(a.iconKey || 'trophy', 'clay-ic-sm')}</span>
        <div class="ach-card-info">
          <strong>${done ? '✦ ' : ''}${a.name}</strong>
          <small>${a.desc}</small>
        </div>
      `;
      grid.appendChild(card);
    });
  }

  function setStoryTab(tabName) {
    state.storyTab = (tabName === 'diary' || tabName === 'combos' || tabName === 'badges') ? tabName : 'villagers';
    document.querySelectorAll('#story-tabs .story-tab').forEach((btn) => {
      const active = btn.getAttribute('data-story-tab') === state.storyTab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    const charsGrid = $('story-chars-grid');
    const diaryList = $('story-diary-list');
    const combosGrid = $('story-combos-grid');
    const badgesWrap = $('story-badges-wrap');
    if (charsGrid) charsGrid.classList.toggle('hidden', state.storyTab !== 'villagers');
    if (diaryList) diaryList.classList.toggle('hidden', state.storyTab !== 'diary');
    if (combosGrid) combosGrid.classList.toggle('hidden', state.storyTab !== 'combos');
    if (badgesWrap) badgesWrap.classList.toggle('hidden', state.storyTab !== 'badges');
    if (state.storyTab === 'diary') renderProtagonistDiary();
    if (state.storyTab === 'combos') renderCombosCompendium();
    if (state.storyTab === 'badges') renderAchievementsTab();
  }

  function openStoryModal() {
    playBookOpenSfx();
    state.unreadLetters = 0;
    updateTopHud();
    renderStoryChronicle();
    renderCombosCompendium();
    renderAchievementsTab();
    const replayFinaleBtn = $('btn-replay-finale');
    if (replayFinaleBtn) replayFinaleBtn.classList.toggle('hidden', !(state.finaleCompleted || state.freeMode));
    $('story-modal').classList.remove('hidden');
  }

  function getActiveOrder() {
    if (state.freeMode){
      return window.ClayShopData.nextVisit(state.orderIndex);
    }
    const dayObj = DAYS_SCHEDULE[state.dayIndex];
    return dayObj.orders[state.orderIndex];
  }

  // 迎接当前客人进入花房前厅（拱窗剪影 → 古铜风铃与推门日光花瓣 → 2.5D 粘土定格步态入场 → 打招呼气泡与语调打字机！）
  function presentCurrentCustomer(isNewEntrance = true) {
    cancelLobbyChoreography();
    const myRun = entranceRunId;
    if (!state.sandboxMode && FLOWERS.reduce((n,f)=>n+(state.stock[f.id]||0),0)<2) {
      // 极端缺货时先从供应商取两枝，打烊统一结算。
      const f=FLOWERS.reduce((a,x)=>a.cost<x.cost?a:x);
      state.stock[f.id]=(state.stock[f.id]||0)+2;
      state.business.emergencyQty=(state.business.emergencyQty||0)+2;
      state.business.emergency=(state.business.emergency||0)+2*f.cost;
      showToast('临时补花 2 枝，打烊结算');
    }

    state.currentOrder = state.currentOrder || getActiveOrder();
    const ord = state.currentOrder;
    const cust = CUSTOMERS[ord.customerId];

    updateTopHud();
    elCounterBouquet.classList.add('hidden');
    $('speech-order-body').classList.remove('hidden');
    $('speech-delivery-body').classList.add('hidden');

    // 重置本单「细问一句」状态与文案
    state.askedCurrentOrder = false;
    $('ask-reveal-box').classList.add('hidden');
    const extra = ORDER_EXTRAS[ord.id];
    const askBtn = $('btn-ask-deeper');
    const askLabel = $('ask-btn-label');
    if (askBtn) {askBtn.disabled=false;askBtn.classList.remove('asked')}
    if (askLabel) askLabel.textContent = (extra && extra.askBtn) ? extra.askBtn : '细问一句';
    resetNpcClasses();
    elNpcStage.classList.remove('hidden');
    elNpcFigure.alt=cust.name;elNpcFigure.src = cust.img;
    if (window.NpcActor) {
      window.NpcActor.setCharacter('lobby', cust.walkStyle || 'brisk');
      window.NpcActor.setMood('lobby', !isNewEntrance ? 'awaiting' : 'greet');
    }

    const wantObj = ord.wantVessel ? getContainerById(ord.wantVessel) : null;
    const kindLabel = ord.openDesign ? ord.storyChapter : wantObj && wantObj.kind === 'wrap' ? '手捧花束' : '瓶花委托';
    $('order-progress').textContent = kindLabel;
    $('cust-name').textContent = cust.name;
    $('cust-title').textContent = cust.title;
    if (window.ClayBonds && typeof window.ClayBonds.renderLobbyBondPill === 'function') {
      window.ClayBonds.renderLobbyBondPill(ord.customerId);
    }
    const budgetRange = computeOrderBudgetRange(ord);
    $('cust-budget').textContent = `${budgetRange.base}~${budgetRange.stretchCap}`;
    const budgetPill = $('cust-budget-pill');
    if (budgetPill) budgetPill.classList.remove('budget-boosted');

    const beatPack = typeof buildOrderDialogueBeats === 'function'
      ? buildOrderDialogueBeats(ord, budgetRange.base, budgetRange.stretchCap)
      : { styleTag: '童话自然风', styleHint: '高低错落、温柔治愈', beats: [ord.dialogue] };

    const styleTxt = $('cust-style-text');
    if (styleTxt) {
      styleTxt.textContent = ord.openDesign ? "自由设计" : `喜爱风格 · ${beatPack.styleTag}`;
    }
    const stylePill = $('cust-style-tag');
    if (stylePill) {
      stylePill.title = beatPack.styleHint || '';
    }
    const meaningEl = $('cust-meaning');
    if (meaningEl) {
      meaningEl.textContent = ord.flowerMeaning ? `花语：${ord.flowerMeaning}` : '';
    }
    $('cust-req').textContent = ord.openDesign ? '花材和容器由你来选' : ord.reqText.replace(/^建议：/, '心愿清单：') + '（也可自由加搭）';
    const echoEl = $('order-echo-whisper');
    if (echoEl) {
      const echoData = !ord.openDesign && (window.ClayStoryEchoes && typeof window.ClayStoryEchoes.getOrderEcho === 'function')
        ? window.ClayStoryEchoes.getOrderEcho(ord.id, getStoryTheaterState())
        : null;
      const echoText = echoData ? (echoData.text || echoData.echoLine || '') : '';
      const echoBadge = echoData ? (echoData.badge || echoData.echoTag || '小镇回响') : '';
      if (echoText) {
        const echoIcKey = (echoData && echoData.iconKey) ? echoData.iconKey : 'sparkle';
        echoEl.innerHTML = `<span class="oew-ic">${ic(echoIcKey, 'clay-ic-xs')}</span><span class="oew-badge">${escapeHtmlLite(echoBadge)}</span><span class="oew-text">${escapeHtmlLite(echoText)}</span>`;
        echoEl.classList.remove('hidden');
      } else {
        echoEl.innerHTML = '';
        echoEl.classList.add('hidden');
      }
    }
    renderLobbyReqVisual(ord);

    if (!isNewEntrance) {
      elSpeechPanel.classList.remove('hidden');
      if (elOrderSlip) elOrderSlip.classList.remove('hidden');
      startDialogueBeats(beatPack.beats, cust.voicePitch || 520, true);
      return;
    }

    // 隐藏对话框与便签，先让前厅进入 0.25s 窗外路过预告
    isNpcWalking = true;
    elSpeechPanel.classList.add('hidden');
    if (elOrderSlip) elOrderSlip.classList.add('hidden');
    elNpcStage.classList.add('pre-enter');
    const style = cust.walkStyle || 'brisk';
    const walkDurMs = (style === 'gentle' || style === 'warm') ? 1280 : (style === 'glide' ? 1160 : (style === 'bouncy' ? 1120 : 1020));
    elNpcStage.style.setProperty('--walk-dur', (walkDurMs / 1000).toFixed(2) + 's');

    // 第 1 拍 (0ms)：拱窗外一道童话小人剪影轻轻走过
    triggerWindowPasser();

    // 第 2 拍 (240ms)：推开木门！古铜风铃摇晃叮铃响 + 斜射日光与花瓣拂入 + 门廊木牌提示
    scheduleChoreo(() => {
      if (myRun !== entranceRunId) return;
      Audio.playDoorBell();
      triggerDoorBellAnim();
      triggerDoorBreeze(cust.petalColor || '#f7de8c', 11);
      
    }, 240);

    // 第 3 拍 (320ms)：粘土居民由远及近沿着木地板定格蹦跳入场，同步每一步木地板踏步声与脚下小尘雾！
    scheduleChoreo(() => {
      if (myRun !== entranceRunId) return;
      elNpcStage.classList.remove('pre-enter');
      void elNpcStage.offsetWidth;
      elNpcStage.classList.add('walk-in', 'style-' + style);

      const stepFracs = [0.44,0.79];
      stepFracs.forEach((frac, i) => {
        scheduleChoreo(() => {
          if (myRun !== entranceRunId) return;
          Audio.playFootstep(i, style);

        }, Math.round(walkDurMs * frac));
      });
    }, 320);

    // 第 4 拍 (320 + walkDurMs)：顾客站定，显示完整留言
    scheduleChoreo(() => {
      if (myRun !== entranceRunId) return;
      isNpcWalking = false;
      elNpcStage.classList.remove('walk-in');
      void elNpcStage.offsetWidth;
      elNpcStage.classList.add('greet-nod');
      Audio.playNpcHop(Math.max(210, (cust.voicePitch || 500) * 0.52));
      

      elSpeechPanel.classList.remove('hidden');
      startDialogueBeats(beatPack.beats, cust.voicePitch || 520, false);
      notifyOnboard('lobby_ready');

      scheduleChoreo(() => {
        elNpcStage.classList.remove('greet-nod');
      }, 500);
    }, 320 + walkDurMs);
  }

  // 柜台送别：先挥手，再走入花门。
  function exitCustomerThen(nextFn) {
    cancelLobbyChoreography();
    const myRun = entranceRunId;
    const prevOrd = state.currentOrder;
    const prevCust = prevOrd ? CUSTOMERS[prevOrd.customerId] : null;

    elSpeechPanel.classList.add('hidden');
    if (elOrderSlip) elOrderSlip.classList.add('hidden');
    if (!prevCust || elNpcStage.classList.contains('hidden')) {
      nextFn();
      return;
    }

    isNpcWalking = true;
    const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('npc-emote').classList.remove('show');
    window.NpcActor?.triggerGesture('lobby','wave');
    const gift=$('carried-flowers');
    if(!elCounterBouquet.classList.contains('hidden')&&elCounterBouquetImg.src){
      const start=elCounterBouquetImg.getBoundingClientRect();
      gift.src=elCounterBouquetImg.src;
      gift.hidden=false;
      const end=gift.getBoundingClientRect();
      if(end.width){
        elCounterBouquet.style.visibility='hidden';
        const x=start.x+start.width/2-end.x-end.width/2,y=start.y+start.height/2-end.y-end.height/2;
        if(!quiet&&start.width)gift.animate([
          {transform:'translate('+x+'px,'+y+'px) scale('+start.width/end.width+')'},
          {transform:'none'}
        ],{duration:450,easing:'ease-in-out'});
      }
    }
    scheduleChoreo(()=>{
      if(myRun!==entranceRunId)return;
      resetNpcClasses();
      elNpcStage.classList.add('walk-out');
      Audio.playDoorLeave();
      if(!quiet){
        [390,760].forEach((ms,i)=>scheduleChoreo(()=>{
          if(myRun===entranceRunId)Audio.playFootstep(i,'gentle');
        },ms));
      }
    },quiet?50:400);
    scheduleChoreo(()=>{
      if(myRun!==entranceRunId)return;
      elCounterBouquet.classList.add('hidden');
      clearHandoff();
      elNpcStage.classList.add('hidden');
      resetNpcClasses();
      isNpcWalking=false;
      nextFn();
    },quiet?330:2060);
  }

  // 点击前厅的粘土居民进行温暖微互动（Q 弹蹦跳 + 冒泡聊天 + 夸赞窗台精选作品！）
  function pokeLobbyCustomer() {
    if (isNpcWalking || !state.currentOrder || state.mode !== 'lobby') return;
    const cust = CUSTOMERS[state.currentOrder.customerId];
    if (!cust) return;

    elNpcStage.classList.remove('poked', 'greet-nod');
    void elNpcStage.offsetWidth;
    elNpcStage.classList.add('poked');
    Audio.playNpcHop(Math.max(230, (cust.voicePitch || 500) * 0.6));
    spawnHappyHearts();
    spawnStepPuff(npcRemarkIdx);

    const remarks = [...(cust.idleRemarks || ['多灵球的花店好温暖呀！'])];
    const favWork = state.album.find((it) => it.favorite && it.showcasePng);
    if (favWork) {
      remarks.unshift(`柜台上那束《${favWork.title.slice(0, 7)}》太美啦！`);
    }
    const line = remarks[npcRemarkIdx % remarks.length];
    npcRemarkIdx++;
    showNpcEmote(cust.emoteIconKey || 'sparkle', line, 2900);

    setTimeout(() => elNpcStage.classList.remove('poked'), 580);
  }

  // 在前厅便签卡里渲染带真实缩略图的「客户点单图签」
  function renderLobbyReqVisual(ord) {
    const host = $('lobby-req-visual');
    if (!host) return;
    host.innerHTML = '';
    if (!ord) return;
    if (ord.openDesign) {
      const n=FLOWERS.reduce((a,f)=>a+(state.stock[f.id]||0),0);
      const stock=document.createElement('span');stock.className='lrv-chip';
      stock.textContent='花篮 '+n+' 枝';
      const table=document.createElement('button');table.className='lrv-chip';table.textContent='自由花台';table.onclick=()=>openFreeBench(false);
      host.append(stock,table);return;
    }
    if (ord.wantVessel) {
      const vObj = getContainerById(ord.wantVessel);
      if (vObj) {
        const chip = document.createElement('span');
        chip.className = 'lrv-chip';
        chip.innerHTML = `<img src="${vObj.img}" alt="${vObj.short}" /><span>${ic(vObj.kind === 'wrap' ? 'wrap' : 'vase', 'clay-ic-xs')} ${vObj.short}</span>`;
        host.appendChild(chip);
      }
    }
    if (ord.wantFlowers && ord.wantFlowers.length > 0) {
      ord.wantFlowers.forEach((fid) => {
        const f = FLOWERS.find((x) => x.id === fid);
        if (!f) return;
        const chip = document.createElement('span');
        chip.className = 'lrv-chip';
        chip.innerHTML = `<img src="${f.img}" alt="${f.name}" /><span>${f.name}</span>`;
        host.appendChild(chip);
      });
    } else {
      const freeChip = document.createElement('span');
      freeChip.className = 'lrv-chip lrv-free';
      freeChip.innerHTML = `${ic('sparkle', 'clay-ic-xs')} <span>任意花器与鲜花自由创作</span>`;
      host.appendChild(freeChip);
    }
    const cntChip = document.createElement('span');
    cntChip.className = 'lrv-chip lrv-free';
    cntChip.innerHTML = `${ic('leaf', 'clay-ic-xs')} <span>${ord.minStems || 3}~${ord.maxStems || 9} 枝</span>`;
    host.appendChild(cntChip);
  }

  // 点击顶部某项未完成花材芯片时，自动把底部花箱滚到对应花材并弹跳高亮提示
  function focusFlowerInTray(flowerId) {
    const slot = document.querySelector(`#flower-tray .fl-slot[data-fid="${flowerId}"]`);
    if (!slot) return;
    slot.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    slot.classList.remove('flash-ping');
    void slot.offsetWidth;
    slot.classList.add('flash-ping');
    const f = FLOWERS.find((x) => x.id === flowerId);
    if (f) {
      if ((state.stock[flowerId] || 0) <= 0) {
        showToast(`【${f.name}】用完了，换一种试试吧`);
      } else {
        showToast(`已为你标出【${f.name}】，点下方发金光的格子即可入瓶`);
      }
    }
  }

  // 实时刷新顶部「客户实况心愿木牌」与底部「1 句话动态下一步引导」
  function updateStudioGuidance() {
    const checklist = $('so-checklist');
    const moodEl = $('so-mood');
    const avatarEl = $('so-cust-avatar');
    const guidePill = $('studio-guide-pill');
    const guideText = $('studio-guide-text');
    if (!checklist || !workbench) return;

    const stems = workbench.stems || [];
    $('studio-view').classList.toggle('has-bouquet',stems.length>0);
    const usedIds = stems.map((s) => s.flowerId);

    if (state.mysteryMode) {
      const puz = state.activeMysteryPuzzle || (window.ClayMystery && typeof window.ClayMystery.getActivePuzzle === 'function' ? window.ClayMystery.getActivePuzzle() : null);
      const minSt = (puz && puz.minStems) ? puz.minStems : 3;
      const msbCnt = $('msb-stem-cnt');
      if (msbCnt) msbCnt.textContent = `${stems.length} / ${minSt}+ 枝`;
      if (guidePill && guideText) {
        const ready = stems.length >= minSt;
        guidePill.classList.toggle('ready', ready);
        guideText.textContent = ready
          ? '已凑齐基础枝数！核对上方 3 条花语线索与可选喷雾，点右下角「提交悬赏花束」破译吧'
          : `细读上方 3 条花语线索挑选鲜花入瓶（建议至少 ${minSt} 枝，也可搭配喷雾与丝带加赏）`;
      }
      updateStudioBudgetBar();
      return;
    }

    if (state.sandboxMode) {
      if (avatarEl) avatarEl.src = 'assets/owner.webp';
      $('so-who').textContent = '自由创作室';
      if (moodEl) {
        moodEl.textContent = stems.length >= 3 ? '构图饱满中' : '随心搭花';
        moodEl.classList.toggle('mood-happy', stems.length >= 3);
      }
      checklist.innerHTML = `<span class="wish-chip free-note">7 种绒花与高定包装/丝带随心创作 · 无任何任务限制</span>`;
      if (guidePill && guideText) {
        guidePill.classList.toggle('ready', stems.length >= 2);
        guideText.textContent = stems.length < 2
          ? '点下方任意花材入瓶，左侧可随时无缝切换「瓶花」与「花壳」'
          : '在画布拖拽花枝、点右侧「剪短 / 去叶」，满意就点「收藏作品」或「生成明信片」';
      }
      updateStudioBudgetBar();
      return;
    }

    const ord = state.currentOrder || getActiveOrder();
    const cust = CUSTOMERS[ord.customerId] || CUSTOMERS.milo;
    const shortCust = cust.name.split('·').pop().trim();
    if (avatarEl) avatarEl.src = cust.img;
    $('so-who').textContent = `${shortCust}的心愿`;

    checklist.innerHTML = '';

    if(ord.openDesign){
      checklist.textContent=ord.storyChapter;
      if(guideText)guideText.textContent=stems.length<2?'从花篮挑两枝起，瓶花或花束都可以':'花艺搭配里可调花型、配叶或到后架取纸';
      guidePill?.classList.toggle('ready',stems.length>=2);
      updateStudioBudgetBar();return;
    }
    // 1) 容器达标判定
    const wantVesselId = ord.wantVessel || null;
    let vesselOk = true;
    let wantVesselObj = null;
    if (wantVesselId) {
      wantVesselObj = getContainerById(wantVesselId);
      const unlocked = state.unlockedVessels.includes(wantVesselId);
      vesselOk = unlocked ? (workbench.vesselId === wantVesselId) : (getContainerById(workbench.vesselId).kind === wantVesselObj.kind);
      const vChip = document.createElement('button');
      vChip.type = 'button';
      vChip.className = 'wish-chip ' + (vesselOk ? 'done' : 'need');
      vChip.innerHTML = `<img src="${wantVesselObj.img}" alt="" /><span>${wantVesselObj.short}${!unlocked ? '(可选)' : ''}</span><span class="wc-mark">${vesselOk ? '✓' : '○'}</span>`;
      vChip.title = vesselOk ? '已选用客人心仪器皿' : `点击切至左侧「${wantVesselObj.kind === 'wrap' ? '花壳' : '瓶花'}」栏`;
      vChip.addEventListener('click', () => {
        if (!unlocked) {
          showToast(`【${wantVesselObj.name}】可在「晨市与升级」解锁，也可先用同类器皿代替`);
          return;
        }
        state.containerTab = wantVesselObj.kind;
        pushUndoState();
        workbench.setVessel(wantVesselObj.id);
        if (wantVesselObj.kind === 'wrap') Audio.playPaperRustle();
        else Audio.playCeramicClink();
        renderVesselRail();
        updateStudioGuidance();
        showToast(`已为你换上${shortCust}心仪的【${wantVesselObj.name}】`);
      });
      checklist.appendChild(vChip);
    }

    // 2) 目标花材逐朵实时打勾
    const wantFlowers = ord.wantFlowers || [];
    const missingFlowers = [];
    wantFlowers.forEach((fid) => {
      const f = FLOWERS.find((x) => x.id === fid);
      if (!f) return;
      const hasIt = usedIds.includes(fid);
      if (!hasIt) missingFlowers.push(f);
      const fChip = document.createElement('button');
      fChip.type = 'button';
      fChip.className = 'wish-chip ' + (hasIt ? 'done' : 'need');
      fChip.innerHTML = `<img src="${f.img}" alt="" /><span>${f.name}</span><span class="wc-mark">${hasIt ? '✓' : '○'}</span>`;
      fChip.title = hasIt ? `已放入【${f.name}】` : `点击高亮定位下方【${f.name}】`;
      fChip.addEventListener('click', () => focusFlowerInTray(fid));
      checklist.appendChild(fChip);
    });

    // 3) 枝数与高低层次实时判定
    const minStems = ord.minStems || 3;
    const countOk = stems.length >= minStems;
    let layerOk = false;
    if (stems.length >= 2) {
      const hs = stems.map((s) => s.heightScale + (s.yLift || 0) * 0.002);
      const xs = stems.map((s) => s.xOffset || 0);
      const angs = stems.map((s) => s.angle || 0);
      const hDiff = Math.max(...hs) - Math.min(...hs);
      const xDiff = Math.max(...xs) - Math.min(...xs);
      const aDiff = Math.max(...angs) - Math.min(...angs);
      layerOk = hDiff >= 0.12 || xDiff >= 0.34 || aDiff >= 0.24 || stems.some((s) => s.heightScale < 0.94);
    }

    const layerChip = document.createElement('span');
    layerChip.className = 'wish-chip ' + (layerOk ? 'done' : (stems.length >= 2 ? 'need' : 'free-note'));
    layerChip.innerHTML = `${ic('shears', 'clay-ic-xs')}<span>高低层次</span><span class="wc-mark">${layerOk ? '✓' : '○'}</span>`;
    checklist.appendChild(layerChip);

    const freeChip = document.createElement('span');
    freeChip.className = 'wish-chip free-note';
    freeChip.textContent = '可自由加搭';
    checklist.appendChild(freeChip);

    // 4) 更新客户实时心情 + 底部 1 句话精准下一步引导
    const allCoreDone = vesselOk && missingFlowers.length === 0 && countOk && layerOk;
    if (moodEl) {
      moodEl.classList.toggle('mood-happy', allCoreDone);
      if (allCoreDone) moodEl.textContent = `${shortCust}超满意`;
      else if (missingFlowers.length === 0 && countOk) moodEl.textContent = '就差修出层次啦';
      else if (stems.length > 0) moodEl.textContent = '正在插花中…';
      else moodEl.textContent = '满怀期待';
    }

    if (guidePill && guideText) {
      guidePill.classList.toggle('ready', allCoreDone);
      if (!vesselOk && wantVesselObj) {
        guideText.textContent = `第 1 步：点左侧亮金边的「${wantVesselObj.short}」（或点上方心愿芯片一键切换）`;
      } else if (missingFlowers.length > 0) {
        const names = missingFlowers.map((f) => `【${f.name}】`).join('、');
        guideText.textContent = `点击下方排在最前、带「想要」金标的 ${names} 放入花器吧`;
      } else if (!countOk) {
        const needMore = minStems - stems.length;
        guideText.textContent = `心愿花齐啦！再随心多加 ${needMore} 枝配花（凑齐至少 ${minStems} 枝）会更丰满`;
      } else if (!layerOk) {
        guideText.textContent = '花枝都齐了！在画布拖拽拉开左右间距，或点右侧「剪短」修出高低错落感';
      } else {
        guideText.textContent = `已完美契合${shortCust}的心愿！可继续自由点缀，或直接点右下角「完成交付」`;
      }
    }
    updateStudioBudgetBar();
  }

  // ============ 真实开花店：顾客预算范围、加花/减花实时估价与净赚演算引擎 ============
  function getCustomerBondRate(custId) {
    if (!custId || !window.ClayBonds || typeof window.ClayBonds.getBond !== 'function') return 0;
    const b = window.ClayBonds.getBond(custId);
    return (b && Number.isFinite(Number(b.budgetBonusRate))) ? Number(b.budgetBonusRate) : 0;
  }

  function computeOrderBudgetRange(ord) {
    if (!ord) return { base: 90, stretchCap: 112 };
    const rank = getCurrentRank();
    const ksBonus = getKeepsakeTotals();
    const bondRate = getCustomerBondRate(ord.customerId);
    const base = Math.round(ord.budget * (1 + state.priceBonus + rank.bonus + ksBonus.priceRateBonus + bondRate));
    const stretchMult = state.askedCurrentOrder ? 1.42 : 1.24;
    const stretchCap = Math.round(base * stretchMult);
    return { base, stretchCap };
  }

  function computeBouquetEconomics(stems, vesselId, ord, opts = {}) {
    const safeStems = Array.isArray(stems) ? stems : [];
    const vObj = getContainerById(vesselId || (workbench ? workbench.vesselId : 'celadon'));
    const evalRes = evaluateBouquet(safeStems, vObj.id, ord, state.unlockedVessels);

    const hasShowcase = state.album.some((it) => it.favorite && it.showcasePng);
    const showcaseBonus = hasShowcase ? 0.10 : 0;
    const rank = getCurrentRank();
    const weather = getCurrentWeather();
    const usedTones = safeStems.map((s) => {
      const f = FLOWERS.find((x) => x.id === s.flowerId);
      return f ? f.tone : '';
    });
    const hitWeatherTrend = usedTones.some((t) => weather.bonusTones.includes(t));
    const trendRate = hitWeatherTrend ? weather.bonusRate : 0;
    const extra = ORDER_EXTRAS[ord.id];
    const askBonus = state.askedCurrentOrder ? ((extra && extra.askBonus) || 20) : 0;
    const ksBonus = getKeepsakeTotals();
    const mistId = workbench ? workbench.activeMist : null;
    const mistMatch = mistId && MIST_META[mistId] && MIST_META[mistId].lovers.includes(ord.customerId);
    const mistBonus = mistMatch ? 20 : (mistId ? 8 : 0);
    const twistBonus = (state.activeTwist && state.activeTwist.done) ? state.activeTwist.reward : 0;

    // 计算真实花材成本（顾客自带的旧花急救枝成本为 0，其余单枝按进货成本 f.cost 计）
    let flowerCost = 0;
    let stemRetailValue = 0;
    safeStems.forEach((s) => {
      const f = FLOWERS.find((x) => x.id === s.flowerId);
      const unitCost = f ? f.cost : 12;
      if (!s.isRescue) flowerCost += unitCost;
      stemRetailValue += Math.round(unitCost * 1.55);
    });

    const bondRate = getCustomerBondRate(ord && ord.customerId);
    const customerBudgetBase = Math.round(ord.budget * vObj.bonus * (1 + state.priceBonus + rank.bonus + trendRate + ksBonus.priceRateBonus + bondRate));
    const stretchMult = state.askedCurrentOrder ? 1.42 : 1.24;
    const budgetCap = Math.round(customerBudgetBase * stretchMult);

    let uncappedQuote = 0;
    let bouquetPay = 0;
    if (safeStems.length > 0) {
      const craftBase = Math.round(customerBudgetBase * (0.28 + 0.42 * (evalRes.total / 100)));
      uncappedQuote = craftBase + stemRetailValue;
      bouquetPay = Math.min(budgetCap, uncappedQuote);
    }

    const overBudget = Math.max(0, uncappedQuote - budgetCap);
    const roomLeft = Math.max(0, budgetCap - uncappedQuote);

    // 预览连胜不改 state；正式交付按传入 projectedStreak 计算
    const effectiveStreak = typeof opts.effectiveStreak === 'number'
      ? opts.effectiveStreak
      : (evalRes.grade === 'S' ? (state.sStreak || 0) + 1 : 0);
    const streakBonusRate = effectiveStreak >= 2 ? Math.min(0.30, (effectiveStreak - 1) * 0.10) : 0;
    const streakBonusPay = (safeStems.length > 0 && streakBonusRate > 0) ? Math.round(bouquetPay * streakBonusRate) : 0;

    const qualityTipRate = evalRes.total >= 90 ? 0.18 : (evalRes.total >= 78 ? 0.10 : 0.04);
    const qualityTip = safeStems.length > 0
      ? Math.round(bouquetPay * qualityTipRate * (1 + state.tipBonus + showcaseBonus + state.tempTipBonus + ksBonus.tipRateBonus))
      : 0;
    const combos = typeof detectFloralCombos === 'function' ? detectFloralCombos(safeStems) : [];
    const comboBonus = combos.reduce((acc, c) => acc + (c.bonus || 0), 0);
    const extraBonuses = safeStems.length > 0
      ? (qualityTip + askBonus + ksBonus.flatBonus + mistBonus + twistBonus + streakBonusPay + comboBonus)
      : 0;
    const totalEarn = bouquetPay + extraBonuses;
    const netProfit = totalEarn - flowerCost;

    let status = 'room';
    if (safeStems.length === 0) status = 'empty';
    else if (overBudget > 14) status = 'over';
    else if (uncappedQuote >= budgetCap * 0.88) status = 'sweet';

    return {
      vObj, evalRes, hasShowcase, showcaseBonus, rank, weather, hitWeatherTrend, trendRate, bondRate,
      askBonus, ksBonus, mistId, mistMatch, mistBonus, twistBonus,
      combos, comboBonus,
      streakBonusRate, streakBonusPay,
      flowerCost, stemRetailValue, customerBudgetBase, budgetCap,
      uncappedQuote, bouquetPay, overBudget, roomLeft,
      basePay: bouquetPay, tipPay: extraBonuses, totalEarn, netProfit, status
    };
  }

  function updateStudioBudgetBar() {
    updateStudioHarmonyAura();
    const bar = $('studio-budget-bar');
    if (!bar) return;
    if (state.sandboxMode || state.mysteryMode || !state.currentOrder || !workbench) {
      bar.classList.add('hidden');
      return;
    }
    bar.classList.remove('hidden');
    const econ = computeBouquetEconomics(workbench.stems, workbench.vesselId, state.currentOrder);
    const pct = econ.budgetCap > 0 ? Math.min(100, Math.round((econ.uncappedQuote / econ.budgetCap) * 100)) : 0;

    const fillEl = $('sbb-meter-fill');
    const quoteEl = $('sbb-quote');
    const costEl = $('sbb-cost');
    const profitEl = $('sbb-profit');
    const statusEl = $('sbb-status');

    if (fillEl) {
      fillEl.style.width = pct + '%';
      fillEl.className = 'sbb-meter-fill state-' + econ.status;
    }
    if (quoteEl) {
      quoteEl.textContent = econ.overBudget > 0
        ? `${econ.budgetCap} / ${econ.budgetCap} (超${econ.overBudget})`
        : `${econ.uncappedQuote} / ${econ.budgetCap}`;
    }
    if (costEl) costEl.textContent = String(econ.flowerCost);
    if (profitEl) {
      profitEl.textContent = (econ.netProfit >= 0 ? '+' : '') + econ.netProfit;
      profitEl.className = econ.status === 'over' ? 'is-over' : (econ.status === 'sweet' ? 'is-sweet' : '');
    }
    if (statusEl) {
      statusEl.className = 'sbb-status state-' + econ.status;
      if (econ.status === 'empty') {
        statusEl.textContent = `上限 ${econ.budgetCap} · 选花入瓶`;
      } else if (econ.status === 'over') {
        statusEl.textContent = '超预算上限 · 减花省成本';
      } else if (econ.status === 'sweet') {
        statusEl.textContent = '卡满预算 · 最赚';
      } else {
        statusEl.textContent = `余 ${econ.roomLeft} 空间 · 加花多赚`;
      }
    }
  }

  // ============ v9 精品高定花艺引擎控制器（28 花材分类 / 包装纸高定 / 丝带高定 / 五把专职剪 / 外婆小纸条 / 四章百科） ============
  let craftControlsRendered = false;
  let pendingGrandmaRecAction = null;
  let grandmaPulseTimer = null;
  let encyclopediaHandle = null;

  function playDirectorFoley(directorMethod, fallbackAudioMethod) {
    const dir = window.ClayAudioDirector;
    if (dir && typeof dir[directorMethod] === 'function') {
      try {
        const res = dir[directorMethod]();
        if (res !== false) return;
      } catch (_) {}
    }
    if (Audio && fallbackAudioMethod && typeof Audio[fallbackAudioMethod] === 'function') {
      Audio[fallbackAudioMethod]();
    } else if (Audio && typeof Audio.playUiClick === 'function') {
      Audio.playUiClick();
    }
  }

  function getRibbonDisplayName(colorKey) {
    if (!colorKey) return '未系丝带';
    if (window.ClayFloristCraft && typeof window.ClayFloristCraft.getRibbonColor === 'function') {
      const col = window.ClayFloristCraft.getRibbonColor(colorKey);
      if (col && col.name) return col.name;
    }
    return RIBBON_NAMES[colorKey] || '手工真丝结';
  }

  function setCraftDrawerTab(tab) {
    const nextTab = tab === 'ribbon' ? 'ribbon' : 'wrap';
    state.craftDrawerTab = nextTab;
    const pWrap = $('craft-panel-wrap');
    const pRib = $('craft-panel-ribbon');
    if (pWrap) pWrap.classList.toggle('hidden', nextTab !== 'wrap');
    if (pRib) pRib.classList.toggle('hidden', nextTab !== 'ribbon');
    const tWrap = $('btn-craft-tab-wrap');
    const tRib = $('btn-craft-tab-ribbon');
    if (tWrap) {
      tWrap.classList.toggle('active', nextTab === 'wrap');
      tWrap.setAttribute('aria-selected', nextTab === 'wrap' ? 'true' : 'false');
    }
    if (tRib) {
      tRib.classList.toggle('active', nextTab === 'ribbon');
      tRib.setAttribute('aria-selected', nextTab === 'ribbon' ? 'true' : 'false');
    }
    syncCraftTriggerButtons();
    syncCraftCustomizerUI();
  }

  function syncCraftTriggerButtons() {
    const open = !!state.craftDrawerOpen;
    const tab = state.craftDrawerTab || 'wrap';
    const bWrap = $('btn-open-wrap-designer');
    const bRib = $('btn-open-ribbon-designer');
    const bMini = $('btn-ribbon-designer-mini');
    if (bWrap) {
      bWrap.classList.toggle('active', open && tab === 'wrap');
      bWrap.setAttribute('aria-expanded', open && tab === 'wrap' ? 'true' : 'false');
    }
    if (bRib) {
      bRib.classList.toggle('active', open && tab === 'ribbon');
      bRib.setAttribute('aria-expanded', open && tab === 'ribbon' ? 'true' : 'false');
    }
    if (bMini) {
      bMini.classList.toggle('active', open && tab === 'ribbon');
    }
  }

  function openCraftDrawer(tab = 'wrap') {
    const nextTab = tab === 'ribbon' ? 'ribbon' : 'wrap';
    if (!craftControlsRendered) renderCraftCustomizerControls();
    if (state.craftDrawerOpen && state.craftDrawerTab === nextTab) {
      closeCraftDrawer();
      return;
    }
    state.craftDrawerOpen = true;
    const dr = $('craft-customizer-drawer');
    if (dr) {
      dr.classList.remove('hidden');
      dr.setAttribute('aria-hidden', 'false');
    }
    setCraftDrawerTab(nextTab);
    if (Audio && typeof Audio.playUiClick === 'function') Audio.playUiClick();
  }

  function closeCraftDrawer() {
    state.craftDrawerOpen = false;
    const dr = $('craft-customizer-drawer');
    if (dr) {
      dr.classList.add('hidden');
      dr.setAttribute('aria-hidden', 'true');
    }
    syncCraftTriggerButtons();
  }

  function renderCraftCustomizerControls() {
    const craft = window.ClayFloristCraft;
    if (!craft) return;
    craftControlsRendered = true;

    // 1. 8 Curated Boutique Wrap Presets
    const presetHost = $('craft-wrap-presets');
    if (presetHost && Array.isArray(craft.WRAP_PRESET_LIST)) {
      presetHost.innerHTML = '';
      craft.WRAP_PRESET_LIST.forEach((preset) => {
        const colObj = craft.getWrapColor(preset.wrapConfig && preset.wrapConfig.color);
        const ribObj = preset.ribbonConfig && preset.ribbonConfig.color ? craft.getRibbonColor(preset.ribbonConfig.color) : null;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'craft-preset-chip';
        btn.dataset.preset = preset.id;
        btn.title = `一键套用精品配方：${preset.name}`;
        btn.innerHTML = `
          <span class="cp-dots" aria-hidden="true">
            <span class="cp-dot" style="background:${colObj ? colObj.base : '#f2e4cf'}"></span>
            <span class="cp-dot" style="background:${ribObj ? ribObj.base : '#e2b254'}"></span>
          </span>
          <span class="cp-name">${preset.name}</span>
        `;
        btn.addEventListener('click', () => {
          if (!workbench || typeof workbench.applyWrapPreset !== 'function') return;
          pushUndoState();
          state.containerTab = 'wrap';
          workbench.applyWrapPreset(preset.id, true);
          if (Audio && typeof Audio.playPaperRustle === 'function') Audio.playPaperRustle();
          renderVesselRail();
          syncRibbonButtons();
          syncCraftCustomizerUI();
          updateStudioGuidance();
          markPractice(3);
          showToast(`已套用精品花束配方【${preset.name}】`);
        });
        presetHost.appendChild(btn);
      });
    }

    // 2. 6 Paper Materials
    const matHost = $('craft-wrap-materials');
    if (matHost && Array.isArray(craft.WRAP_MATERIALS)) {
      matHost.innerHTML = '';
      craft.WRAP_MATERIALS.forEach((m) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'craft-pill-btn';
        btn.dataset.wrapMat = m.id;
        btn.title = `${m.name}：${m.desc}`;
        btn.textContent = m.short || m.name;
        btn.addEventListener('click', () => {
          if (!workbench || typeof workbench.setWrapConfig !== 'function') return;
          pushUndoState();
          state.containerTab = 'wrap';
          workbench.setWrapConfig({ material: m.id, enabled: true });
          if (Audio && typeof Audio.playPaperRustle === 'function') Audio.playPaperRustle();
          renderVesselRail();
          syncCraftCustomizerUI();
          updateStudioGuidance();
          markPractice(3);
          showToast(`包装纸材质已换为【${m.name}】`);
        });
        matHost.appendChild(btn);
      });
    }

    // 3. 12 Outer Colors
    const colHost = $('craft-wrap-colors');
    if (colHost && Array.isArray(craft.WRAP_COLORS)) {
      colHost.innerHTML = '';
      craft.WRAP_COLORS.forEach((c) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'craft-swatch-btn';
        btn.dataset.wrapColor = c.id;
        btn.title = c.name;
        btn.setAttribute('aria-label', `外纸配色：${c.name}`);
        btn.style.setProperty('--sw', c.base);
        btn.style.setProperty('--sw-hi', c.light || c.base);
        btn.style.setProperty('--sw-edge', c.stroke || '#7a5934');
        btn.addEventListener('click', () => {
          if (!workbench || typeof workbench.setWrapConfig !== 'function') return;
          pushUndoState();
          state.containerTab = 'wrap';
          workbench.setWrapConfig({ color: c.id, enabled: true });
          if (Audio && typeof Audio.playPaperRustle === 'function') Audio.playPaperRustle();
          renderVesselRail();
          syncCraftCustomizerUI();
          updateStudioGuidance();
          markPractice(3);
        });
        colHost.appendChild(btn);
      });
    }

    // 4. 8 Surface Patterns
    const patHost = $('craft-wrap-patterns');
    if (patHost && Array.isArray(craft.WRAP_PATTERNS)) {
      patHost.innerHTML = '';
      craft.WRAP_PATTERNS.forEach((p) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'craft-pill-btn';
        btn.dataset.wrapPattern = p.id;
        btn.title = `${p.name}：${p.desc}`;
        btn.textContent = p.name;
        btn.addEventListener('click', () => {
          if (!workbench || typeof workbench.setWrapConfig !== 'function') return;
          pushUndoState();
          state.containerTab = 'wrap';
          workbench.setWrapConfig({ pattern: p.id, enabled: true });
          if (Audio && typeof Audio.playPaperRustle === 'function') Audio.playPaperRustle();
          renderVesselRail();
          syncCraftCustomizerUI();
          updateStudioGuidance();
          markPractice(3);
        });
        patHost.appendChild(btn);
      });
    }

    // 5. 9 Inner Tissue Liners
    const linerHost = $('craft-wrap-liners');
    if (linerHost && Array.isArray(craft.LINER_COLORS)) {
      linerHost.innerHTML = '';
      craft.LINER_COLORS.forEach((l) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'craft-swatch-btn' + (l.id === 'none' ? ' is-none' : '');
        btn.dataset.wrapLiner = l.id;
        btn.title = l.name;
        btn.setAttribute('aria-label', `内衬雪梨纸：${l.name}`);
        if (l.hex) {
          btn.style.setProperty('--sw', l.hex);
          btn.style.setProperty('--sw-hi', l.light || l.hex);
          btn.style.setProperty('--sw-edge', l.stroke || '#c8b08a');
        } else {
          btn.textContent = '无';
        }
        btn.addEventListener('click', () => {
          if (!workbench || typeof workbench.setWrapConfig !== 'function') return;
          pushUndoState();
          state.containerTab = 'wrap';
          workbench.setWrapConfig({ liner: l.id, enabled: true });
          if (Audio && typeof Audio.playPaperRustle === 'function') Audio.playPaperRustle();
          renderVesselRail();
          syncCraftCustomizerUI();
          updateStudioGuidance();
        });
        linerHost.appendChild(btn);
      });
    }

    // 6. 3 Paper-Scissors Edge Cuts
    const edgeHost = $('craft-wrap-edges');
    if (edgeHost && Array.isArray(craft.WRAP_EDGES)) {
      edgeHost.innerHTML = '';
      craft.WRAP_EDGES.forEach((e) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'craft-pill-btn';
        btn.dataset.wrapEdge = e.id;
        btn.title = `${e.name}：${e.desc}`;
        btn.textContent = e.short || e.name;
        btn.addEventListener('click', () => {
          if (!workbench || typeof workbench.setWrapConfig !== 'function') return;
          pushUndoState();
          state.containerTab = 'wrap';
          workbench.setWrapConfig({ edge: e.id, enabled: true });
          playDirectorFoley('playPaperCut', 'playPaperRustle');
          renderVesselRail();
          syncCraftCustomizerUI();
          updateStudioGuidance();
          showToast(`长刃纸剪 · 已裁出【${e.name}】`);
        });
        edgeHost.appendChild(btn);
      });
    }

    // 7. 5 Ribbon Fabrics
    const ribMatHost = $('craft-ribbon-materials');
    if (ribMatHost && Array.isArray(craft.RIBBON_MATERIALS)) {
      ribMatHost.innerHTML = '';
      craft.RIBBON_MATERIALS.forEach((m) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'craft-pill-btn';
        btn.dataset.ribMat = m.id;
        btn.title = `${m.name}：${m.desc}`;
        btn.textContent = m.name;
        btn.addEventListener('click', () => {
          if (!workbench || typeof workbench.setRibbonConfig !== 'function') return;
          pushUndoState();
          workbench.setRibbonConfig({ material: m.id });
          if (Audio && typeof Audio.playUiClick === 'function') Audio.playUiClick();
          syncRibbonButtons();
          showToast(`丝带面料已切换为【${m.name}】`);
        });
        ribMatHost.appendChild(btn);
      });
    }

    // 8. 12 Designer Ribbon Colors + "不系丝带"
    const ribColHost = $('craft-ribbon-colors');
    if (ribColHost && Array.isArray(craft.RIBBON_COLORS)) {
      ribColHost.innerHTML = '';
      const noneBtn = document.createElement('button');
      noneBtn.type = 'button';
      noneBtn.className = 'craft-swatch-btn is-none';
      noneBtn.dataset.ribColor = 'none';
      noneBtn.title = '不系丝带';
      noneBtn.setAttribute('aria-label', '不系丝带');
      noneBtn.textContent = '无';
      noneBtn.addEventListener('click', () => {
        if (!workbench || typeof workbench.setRibbonConfig !== 'function') return;
        pushUndoState();
        workbench.setRibbonConfig({ color: null });
        if (Audio && typeof Audio.playUiClick === 'function') Audio.playUiClick();
        syncRibbonButtons();
        showToast('已解下丝带结，回归素雅器型');
      });
      ribColHost.appendChild(noneBtn);

      craft.RIBBON_COLORS.forEach((c) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'craft-swatch-btn';
        btn.dataset.ribColor = c.id;
        btn.title = c.name;
        btn.setAttribute('aria-label', `丝带配色：${c.name}`);
        btn.style.setProperty('--sw', c.base);
        btn.style.setProperty('--sw-hi', c.hi || c.base);
        btn.style.setProperty('--sw-edge', c.edge || '#5a3812');
        btn.addEventListener('click', () => {
          if (!workbench || typeof workbench.setRibbonConfig !== 'function') return;
          pushUndoState();
          workbench.setRibbonConfig({ color: c.id });
          if (Audio && typeof Audio.playUiClick === 'function') Audio.playUiClick();
          syncRibbonButtons();
        });
        ribColHost.appendChild(btn);
      });
    }

    // 9. 3 Bow Styles
    const bowHost = $('craft-ribbon-bows');
    if (bowHost && Array.isArray(craft.RIBBON_BOWS)) {
      bowHost.innerHTML = '';
      craft.RIBBON_BOWS.forEach((b) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'craft-pill-btn';
        btn.dataset.ribBow = b.id;
        btn.title = `${b.name}：${b.desc}`;
        btn.textContent = b.short || b.name;
        btn.addEventListener('click', () => {
          if (!workbench || typeof workbench.setRibbonConfig !== 'function') return;
          pushUndoState();
          workbench.setRibbonConfig({ bow: b.id });
          if (Audio && typeof Audio.playUiClick === 'function') Audio.playUiClick();
          syncRibbonButtons();
          showToast(`丝带已重新系为【${b.name}】`);
        });
        bowHost.appendChild(btn);
      });
    }

    // 10. 3 Ribbon-Shears Tail Cuts
    const tailHost = $('craft-ribbon-tails');
    if (tailHost && Array.isArray(craft.RIBBON_TAILS)) {
      tailHost.innerHTML = '';
      craft.RIBBON_TAILS.forEach((t) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'craft-pill-btn';
        btn.dataset.ribTail = t.id;
        btn.title = `${t.name}：${t.desc}`;
        btn.textContent = t.short || t.name;
        btn.addEventListener('click', () => {
          if (!workbench || typeof workbench.setRibbonConfig !== 'function') return;
          pushUndoState();
          workbench.setRibbonConfig({ tail: t.id });
          playDirectorFoley('playRibbonSnip', 'playScissorsSnip');
          syncRibbonButtons();
          showToast(`鹤形丝带剪 · 已修出【${t.name}】`);
        });
        tailHost.appendChild(btn);
      });
    }

    syncCraftCustomizerUI();
  }

  function syncCraftCustomizerUI() {
    const craft = window.ClayFloristCraft;
    if (!craft || !workbench) return;
    const wCfg = typeof workbench.getWrapConfig === 'function' ? workbench.getWrapConfig() : craft.DEFAULT_WRAP_CONFIG;
    const rCfg = typeof workbench.getRibbonConfig === 'function' ? workbench.getRibbonConfig() : craft.DEFAULT_RIBBON_CONFIG;

    // Wrap states
    document.querySelectorAll('#craft-wrap-materials [data-wrap-mat]').forEach((b) => {
      const act = b.dataset.wrapMat === wCfg.material;
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    document.querySelectorAll('#craft-wrap-colors [data-wrap-color]').forEach((b) => {
      const act = b.dataset.wrapColor === wCfg.color;
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    document.querySelectorAll('#craft-wrap-patterns [data-wrap-pattern]').forEach((b) => {
      const act = b.dataset.wrapPattern === wCfg.pattern;
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    document.querySelectorAll('#craft-wrap-liners [data-wrap-liner]').forEach((b) => {
      const act = b.dataset.wrapLiner === wCfg.liner;
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    document.querySelectorAll('#craft-wrap-edges [data-wrap-edge]').forEach((b) => {
      const act = b.dataset.wrapEdge === wCfg.edge;
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    document.querySelectorAll('#craft-wrap-presets [data-preset]').forEach((b) => {
      const p = craft.getWrapPreset(b.dataset.preset);
      const act = Boolean(
        wCfg.enabled && p && p.wrapConfig &&
        p.wrapConfig.material === wCfg.material &&
        p.wrapConfig.color === wCfg.color &&
        p.wrapConfig.pattern === wCfg.pattern &&
        p.wrapConfig.liner === wCfg.liner &&
        p.wrapConfig.edge === wCfg.edge
      );
      b.classList.toggle('active', act);
    });

    const wMat = craft.getWrapMaterial(wCfg.material);
    const wCol = craft.getWrapColor(wCfg.color);
    const wLin = craft.getLinerColor(wCfg.liner);
    if ($('craft-wrap-summary')) {
      $('craft-wrap-summary').textContent = wCfg.enabled
        ? `${wMat.short || wMat.name} · ${wCol.name}`
        : '点选任意项即切换花束包装';
    }
    if ($('craft-wrap-color-name')) $('craft-wrap-color-name').textContent = wCol.name;
    if ($('craft-wrap-liner-name')) $('craft-wrap-liner-name').textContent = wLin.name;

    // Ribbon states
    document.querySelectorAll('#craft-ribbon-materials [data-rib-mat]').forEach((b) => {
      const act = b.dataset.ribMat === rCfg.material;
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    document.querySelectorAll('#craft-ribbon-colors [data-rib-color]').forEach((b) => {
      const key = b.dataset.ribColor;
      const act = key === 'none' ? !rCfg.color : key === rCfg.color;
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    document.querySelectorAll('#craft-ribbon-bows [data-rib-bow]').forEach((b) => {
      const act = b.dataset.ribBow === rCfg.bow;
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    document.querySelectorAll('#craft-ribbon-tails [data-rib-tail]').forEach((b) => {
      const act = b.dataset.ribTail === rCfg.tail;
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });

    const rMat = craft.getRibbonMaterial(rCfg.material);
    if ($('craft-ribbon-summary')) {
      $('craft-ribbon-summary').textContent = rCfg.color
        ? `${rMat.short || rMat.name} · ${getRibbonDisplayName(rCfg.color)}`
        : `${rMat.short || rMat.name} · 未系丝带`;
    }
    if ($('craft-ribbon-color-name')) $('craft-ribbon-color-name').textContent = getRibbonDisplayName(rCfg.color);
  }

  // ============ 外婆的五把专职花艺工具架 & 零惩罚小纸条 ============
  const TOOL_SHORT_LABELS = {
    floral_shears: '花剪',
    woody_shears: '木本剪',
    thorn_stripper: '去刺钳',
    paper_scissors: '纸剪',
    ribbon_shears: '布剪'
  };

  function renderFloristToolRack() {
    const rack = $('florist-tool-rack');
    const craft = window.ClayFloristCraft;
    if (!rack || !craft || !Array.isArray(craft.FLORIST_TOOLS)) return;
    rack.innerHTML = '';
    craft.FLORIST_TOOLS.forEach((tool) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ftool-btn';
      btn.dataset.tool = tool.id;
      btn.title = `${tool.name}（${tool.actionLabel}）：${tool.rule}`;
      const svgMarkup = (window.ClayFloristEncyclopedia && typeof window.ClayFloristEncyclopedia.getToolIllustration === 'function')
        ? window.ClayFloristEncyclopedia.getToolIllustration(tool.id)
        : ic('shears', 'clay-ic-sm');
      btn.innerHTML = `
        <span class="ftool-svg-wrap" aria-hidden="true">${svgMarkup}</span>
        <span class="ftool-lbl">${TOOL_SHORT_LABELS[tool.id] || tool.short}</span>
      `;
      btn.addEventListener('click', () => handleFloristToolClick(tool.id));
      rack.appendChild(btn);
    });
  }

  function syncFloristToolRecommendations(stem) {
    const rack = $('florist-tool-rack');
    const hintEl = $('florist-tool-hint');
    if (!rack) return;
    rack.querySelectorAll('.ftool-btn').forEach((b) => b.classList.remove('tool-context-hint'));
    if (!stem) {
      if (hintEl) hintEl.textContent = '专剪专用';
      return;
    }
    const craft = window.ClayFloristCraft;
    const fMeta = FLOWERS.find((x) => x.id === stem.flowerId) || null;
    const stemType = craft && typeof craft.getFlowerStemType === 'function'
      ? craft.getFlowerStemType(fMeta)
      : 'herb';
    let recId = 'floral_shears';
    let hintText = '宜用斜口剪';
    if (stemType === 'woody') {
      recId = 'woody_shears';
      hintText = '木本宜枝剪';
    } else if (stemType === 'thorny') {
      if (!stem.craftMarks || !stem.craftMarks.dethorned) {
        recId = 'thorn_stripper';
        hintText = '带刺先去刺';
      } else {
        recId = 'floral_shears';
        hintText = '45°斜剪吸水';
      }
    }
    const targetBtn = rack.querySelector(`.ftool-btn[data-tool="${recId}"]`);
    if (targetBtn) targetBtn.classList.add('tool-context-hint');
    if (hintEl) hintEl.textContent = hintText;
  }

  function hideGrandmaToolNote() {
    const box = $('grandma-tool-note');
    if (box) box.classList.add('hidden');
    pendingGrandmaRecAction = null;
    if (grandmaPulseTimer) {
      clearTimeout(grandmaPulseTimer);
      grandmaPulseTimer = null;
    }
    document.querySelectorAll('#florist-tool-rack .ftool-btn.tool-recommended').forEach((b) => {
      b.classList.remove('tool-recommended');
    });
  }

  function showGrandmaToolNote({ tag, note, recToolId, recActionLabel, onUseRec }) {
    const box = $('grandma-tool-note');
    if (!box) return;
    hideGrandmaToolNote();
    if ($('gtn-tag')) $('gtn-tag').textContent = tag || '外婆小提示';
    if ($('gtn-body')) $('gtn-body').textContent = note || '';
    const recBtn = $('btn-grandma-use-rec');
    const recLbl = $('gtn-rec-label');
    if (recLbl) recLbl.textContent = recActionLabel || '改用推荐工具';
    if (recBtn) recBtn.classList.toggle('hidden', typeof onUseRec !== 'function');
    pendingGrandmaRecAction = typeof onUseRec === 'function' ? onUseRec : null;
    box.classList.remove('hidden');

    if (recToolId) {
      const btn = document.querySelector(`#florist-tool-rack .ftool-btn[data-tool="${recToolId}"]`);
      if (btn) {
        btn.classList.add('tool-recommended');
        grandmaPulseTimer = setTimeout(() => {
          btn.classList.remove('tool-recommended');
          grandmaPulseTimer = null;
        }, 4200);
      }
    }
  }

  function handleFloristToolClick(toolId) {
    if (!workbench) return;
    const craft = window.ClayFloristCraft;

    // 1. 长刃包装纸剪：修剪花壳边口
    if (toolId === 'paper_scissors') {
      const wCfg = typeof workbench.getWrapConfig === 'function' ? workbench.getWrapConfig() : null;
      const curMeta = getContainerById(workbench.vesselId);
      const isWrapMode = Boolean((wCfg && wCfg.enabled) || (curMeta && curMeta.kind === 'wrap'));
      if (isWrapMode) {
        hideGrandmaToolNote();
        pushUndoState();
        const nextEdge = workbench.cycleWrapEdge();
        playDirectorFoley('playPaperCut', 'playPaperRustle');
        syncCraftCustomizerUI();
        markPractice(3);
        showToast(`长刃纸剪 · 已修剪为「${nextEdge ? nextEdge.name : '新裁边'}」`);
        return;
      }
      if (craft && typeof craft.validateToolAction === 'function') {
        craft.validateToolAction('paper_scissors', 'wrap', null);
      }
      playDirectorFoley('playToolMismatch', 'playUiClick');
      showGrandmaToolNote({
        tag: '花壳专用纸剪',
        note: '乖孩子，长刃纸剪专剪干燥的手捧花包装纸（韩式折边 / 法式波浪 / 复古尖角），面前这只瓷瓶或玻璃瓶剪不动哦——切换成花束包装纸试试吧！',
        recToolId: 'paper_scissors',
        recActionLabel: '切换为花束包装纸并修边',
        onUseRec: () => {
          pushUndoState();
          state.containerTab = 'wrap';
          workbench.setWrapConfig({ enabled: true });
          const nextEdge = workbench.cycleWrapEdge();
          playDirectorFoley('playPaperCut', 'playPaperRustle');
          renderVesselRail();
          syncCraftCustomizerUI();
          updateStudioGuidance();
          markPractice(3);
          showToast(`已切换花束包装纸 · 裁出「${nextEdge ? nextEdge.name : '新裁边'}」`);
        }
      });
      return;
    }

    // 2. 鹤形丝带布剪：修剪丝带尾口
    if (toolId === 'ribbon_shears') {
      hideGrandmaToolNote();
      pushUndoState();
      const nextTail = workbench.cycleRibbonTail();
      playDirectorFoley('playRibbonSnip', 'playScissorsSnip');
      syncRibbonButtons();
      syncCraftCustomizerUI();
      showToast(`鹤形丝带剪 · 已剪出「${nextTail ? nextTail.name : '精致尾口'}」`);
      return;
    }

    // 3. 花茎处理三把专职工具：floral_shears / woody_shears / thorn_stripper
    let selectedIdx = workbench.stems.findIndex((s) => s.uid === workbench.selectedUid);
    if (selectedIdx < 0 && workbench.stems.length > 0) {
      selectedIdx = workbench.stems.length - 1;
      workbench.selectStem(workbench.stems[selectedIdx].uid);
    }
    if (selectedIdx < 0) {
      showToast('先点选瓶中一枝花，再用工具修剪吧');
      return;
    }
    const curStem = workbench.stems[selectedIdx];
    const flowerMeta = FLOWERS.find((x) => x.id === curStem.flowerId) || null;
    const targetKind = toolId === 'thorn_stripper' ? 'stem_prep' : 'stem_cut';
    const res = craft && typeof craft.validateToolAction === 'function'
      ? craft.validateToolAction(toolId, targetKind, flowerMeta)
      : { ok: true, craftType: toolId === 'thorn_stripper' ? 'dethorn' : (toolId === 'woody_shears' ? 'cross_split' : 'slant45'), craftTag: '精细修剪' };

    if (!res.ok) {
      playDirectorFoley('playToolMismatch', 'playUiClick');
      const recTool = craft && typeof craft.getFloristTool === 'function'
        ? craft.getFloristTool(res.recommendedToolId)
        : null;
      showGrandmaToolNote({
        tag: res.craftTag || '外婆小提示',
        note: res.grandmaNote,
        recToolId: res.recommendedToolId,
        recActionLabel: recTool ? `改用推荐工具：${recTool.short || recTool.name}` : '改用推荐工具',
        onUseRec: () => {
          if (res.recommendedToolId) handleFloristToolClick(res.recommendedToolId);
        }
      });
      return;
    }

    hideGrandmaToolNote();
    pushUndoState();
    const cutRes = workbench.applyCraftCut(selectedIdx, res.craftType);
    if (!cutRes || !cutRes.ok) return;

    const revived = markRescueStemRevived(curStem);
    if (!revived) {
      if (toolId === 'floral_shears') {
        if (Audio && typeof Audio.playScissorsSnip === 'function') Audio.playScissorsSnip();
      } else if (toolId === 'woody_shears') {
        playDirectorFoley('playWoodySnap', 'playScissorsSnip');
      } else if (toolId === 'thorn_stripper') {
        playDirectorFoley('playThornStrip', 'playDeleaf');
      }
    }
    updateInspector(curStem);
    updateStudioGuidance();
    checkTwistProgress();
    markPractice(toolId === 'thorn_stripper' ? 2 : 1);
    notifyOnboard('stem_adjusted', { action: res.craftType });
    showToast(`【${flowerMeta ? flowerMeta.name : '花枝'}】${res.craftTag}完成！`);
  }

  // ============ v9 四章花艺美学百科弹窗 (#guide-modal) ============
  function openGuideModal(initialTab) {
    setTownDrawerOpen(false);
    setGuideDrawer(false);
    playBookOpenSfx();
    const modal = $('guide-modal');
    const mount = $('florist-encyclopedia-mount');
    if (mount && window.ClayFloristEncyclopedia && typeof window.ClayFloristEncyclopedia.renderInto === 'function') {
      encyclopediaHandle = window.ClayFloristEncyclopedia.renderInto(mount, initialTab);
    }
    if (modal) modal.classList.remove('hidden');
  }

  function closeGuideModal() {
    const modal = $('guide-modal');
    if (modal) modal.classList.add('hidden');
  }

  function syncFlowerCatTabs() {
    const host = $('flower-cat-tabs');
    if (!host) return;
    const ord = (!state.sandboxMode && !state.mysteryMode) ? state.currentOrder : null;
    const wantIds = (ord && ord.wantFlowers) ? ord.wantFlowers : [];
    const usedIds = workbench ? workbench.stems.map((s) => s.flowerId) : [];
    host.querySelectorAll('.fcat-tab').forEach((btn) => {
      const cat = btn.getAttribute('data-cat') || 'all';
      const active = (state.flowerCatFilter || 'all') === cat;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      const hasPendingWant = cat !== 'all' && wantIds.some((fid) => {
        if (usedIds.includes(fid)) return false;
        const fl = FLOWERS.find((x) => x.id === fid);
        return fl && fl.category === cat;
      });
      btn.classList.toggle('has-want', hasPendingWant);
    });
  }

  function syncMarketCatTabs() {
    const host = $('mkt-flower-cat-tabs');
    if (!host) return;
    host.querySelectorAll('.mkt-cat-tab').forEach((btn) => {
      const cat = btn.getAttribute('data-cat') || 'all';
      const active = (state.marketCatFilter || 'all') === cat;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  // ============ 渲染插花台左侧双模式（瓶花 / 花壳）切换栏 ============

  function arrangeSelection(style){
    if(!workbench?.stems.length){showToast('先选几枝花，再试试搭配');return}
    pushUndoState();
    const rank={main:0,line:1,fruit:2,filler:3,foliage:4};
    const entries=workbench.stems.map(stem=>({stem,f:FLOWERS.find(f=>f.id===stem.flowerId)}));
    entries.sort((a,b)=>rank[a.f.category]-rank[b.f.category]);
    const poses={
      dome:[[0,.91],[-.33,.91],[.33,.92],[-.16,1.12],[.17,1.10],[-.46,.77],[.46,.78],[.13,.73],[-.14,.74]],
      sweep:[[-.18,1.05],[.15,.92],[-.36,1.18],[.4,.76],[.02,1.19],[-.45,.85],[.25,1.04],[.03,.72],[-.21,.8]],
      fan:[[0,1.08],[.39,.9],[-.39,.9],[.21,1.13],[-.22,1.14],[.53,.77],[-.53,.77],[.12,.8],[-.13,.8]]
    };
    let side=0;
    entries.forEach(({stem,f},i)=>{
      const x=entries.length===1?0:2*i/(entries.length-1)-1;
      let [angle,height]=style==='parallel'?[0,1.06-.12*(i%3)]:poses[style][i];
      const green=f.category==='foliage';
      if(green && entries.length>1){
        angle=(side++%2?1:-1)*(style==='fan'?.54:.41);
        height=style==='sweep'?1.13:.94;
      }
      const max=workbench.vesselId==='celadon'?1.09:1.23;
      stem.heightScale=Math.max(.63,Math.min(max,height/f.naturalHeight));
      stem.angle=angle;
      stem.xOffset=Math.max(-.76,Math.min(.76,style==='parallel'?x*.7:angle*1.5));
      stem.yLift=0;
      stem.flipX=angle<0;
      stem.zLayer=entries.length-i;
    });
    workbench.selectedUid=entries[0].stem.uid;
    renderStemChips();updateStudioCount();updateStudioGuidance();
  }
  const mixMenu=document.createElement('select');
  mixMenu.id='mix-menu';
  mixMenu.setAttribute('aria-label','搭配花型与包装');
  mixMenu.add(new Option('花艺搭配',''));
  for(const [label,choices] of [['工作方式',{table:'自由花台 · 随手拿剪',vase:'瓶花 · 选花瓶',leaf:'花叶 · 调整配叶',wrap:'花壳 · 手捧花',paper:'后架取纸'}],['调整花型',{spiral:'螺旋手绑',parallel:'平行插法',dome:'圆润花团',sweep:'高低错落',fan:'自然扇形'}],['换纸与丝带',{pearl:'樱粉珍珠',porcelain:'奶油金边',sail:'海风细条',lilac:'丁香蕾丝'}]]){
    const group=document.createElement('optgroup');group.label=label;
    for(const [id,name] of Object.entries(choices))group.append(new Option(name,id));
    mixMenu.append(group);
  }
  mixMenu.onchange=()=>{
    const key=mixMenu.value;mixMenu.value='';
    if(!key)return;
    if(key==='table'){openFreeBench();return}
    if(key==='leaf'){
      if(!workbench.selectedUid)return showToast('先选一枝花，再调整配叶');
      if($('btn-deleaf').disabled)return showToast('这枝花暂时没有可用的配叶');
      $('btn-deleaf').click();return;
    }
    if(key==='paper'){
      const camera=document.querySelector('#studio-view .camera-select');
      const rack=$('wall-stock');
      if(camera.value!=='guest')rack.dataset.returnView=camera.value;
      camera.value='guest';camera.onchange();
      $('wall-stock').classList.add('picking-paper');
      setTimeout(()=>$('wall-stock').classList.remove('picking-paper'),8500);
      return showToast('选一款花纸，包好后回到原视角');
    }
    if(key==='vase'||key==='wrap'){
      const id=key==='vase'?'celadon':'kraft';
      document.querySelector('#supply-shelf [data-container="'+id+'"]')?.click();
      if(key==='vase')$('bag-button').click();return;
    }
    if(key==='spiral'){
      if(workbench.stems.some(s=>s.isRescue))return showToast('先放回需要修复的花枝');
      const amounts=FLOWERS.map(f=>(state.stock[f.id]||0)+workbench.stems.filter(s=>s.flowerId===f.id).length);
      if(amounts.reduce((s,n)=>s+n,0)<2)return showToast('请再选一枝花');
      const tieColor=workbench.ribbonColor||({bay:'peach',berry:'sakura',moon:'lavender',velvet:'burgundy',paris:'berry'})[document.documentElement.dataset.shop]||'peach';
      HandTie.open(amounts,(parts,stock)=>{
        pushUndoState();
        workbench.clearBouquet();
        state.containerTab='wrap';
        if(getContainerById(workbench.vesselId).kind!=='wrap')workbench.setVessel('kraft');
        FLOWERS.forEach((f,i)=>state.stock[f.id]=stock[i]);
        for(const p of parts){
          const f=FLOWERS[p.i],s=workbench.addStem(f.id);
          Object.assign(s,{angle:p.angle,xOffset:p.offset,zLayer:Math.round(p.depth*100),heightScale:Math.min(1.23,p.height*(1-.25*p.depth)/f.naturalHeight),flipX:p.angle<0});
        }
        workbench.setRibbonConfig({color:tieColor});
        Audio.playPaperRustle();markPractice(3);renderVesselRail();renderFlowerTray();renderStemChips();
        updateStudioCount();updateGlobalOps();updateStudioGuidance();syncCraftCustomizerUI();
        showToast('已扎好 '+parts.length+' 枝，可到后架挑花纸');
      },()=>Audio.playPlaceStem(),tieColor);return;
    }
    if(['parallel','dome','sweep','fan'].includes(key)){
      arrangeSelection(key);
      if(workbench.stems.length&&key==='parallel')showToast('枝条保持平行，用高低和留白拉开层次');
    }
    else document.querySelector('#craft-wrap-presets [data-preset="'+key+'"]')?.click();
  };
  document.getElementById('studio-view').append(mixMenu);

  function renderVesselRail() {
    const rail = $('vessel-rail-content') || $('vessel-rail');
    rail.innerHTML = '';

    const ord = (!state.sandboxMode && !state.mysteryMode) ? state.currentOrder : null;
    const wantVesselId = ord && ord.wantVessel ? ord.wantVessel : null;
    const wantVesselKind = wantVesselId ? getContainerById(wantVesselId).kind : null;

    const tabs = document.createElement('div');
    tabs.className = 'mode-tabs';
    [
      { key: 'vase', iconKey: 'vase', label: '瓶花' },
      { key: 'wrap', iconKey: 'wrap', label: '花壳' }
    ].forEach((t) => {
      const tb = document.createElement('button');
      tb.id = 'tab-mode-' + t.key;
      const needHint = wantVesselKind === t.key && state.containerTab !== t.key && workbench && workbench.vesselId !== wantVesselId;
      tb.className = 'mode-tab' + (state.containerTab === t.key ? ' active' : '') + (needHint ? ' has-wanted' : '');
      tb.innerHTML = `${ic(t.iconKey, 'clay-ic-xs')}<span>${t.label}</span>`;
      tb.addEventListener('click', () => {
        if (state.containerTab === t.key) return;
        state.containerTab = t.key;
        const list = t.key === 'wrap' ? WRAPS : VESSELS;
        const curMeta = getContainerById(workbench.vesselId);
        if (curMeta.kind !== t.key) {
          pushUndoState();
          const firstUnlocked = list.find((item) => state.unlockedVessels.includes(item.id)) || list[0];
          workbench.setVessel(firstUnlocked.id);
          if (t.key === 'wrap') {
            Audio.playPaperRustle();
            markPractice(3);
          } else {
            Audio.playCeramicClink();
          }
          showToast(t.key === 'wrap' ? '已切换至【花壳与包装纸模式】' : '已切换至【花瓶插花模式】');
        }
        renderVesselRail();
        syncCraftCustomizerUI();
        updateStudioGuidance();
      });
      tabs.appendChild(tb);
    });
    rail.appendChild(tabs);

    const shelf=$('supply-shelf');
    const scroll=shelf.scrollLeft;
    shelf.replaceChildren();
    const list = [...WRAPS,...VESSELS];
    list.forEach((v) => {
      const unlocked = state.unlockedVessels.includes(v.id);
      const active = workbench && workbench.vesselId === v.id;
      const isWanted = wantVesselId === v.id;
      const btn = document.createElement('button');
      btn.className = 'vessel-btn' + (active ? ' active' : '') + (unlocked ? '' : ' locked') + (isWanted && !active ? ' is-wanted' : '');
      const wantTag = isWanted
        ? `<span class="vessel-want-tag ${active ? 'done' : 'need'}">${active ? '✓ 已选用' : `${ic('heart', 'clay-ic-xs')} 想要`}</span>`
        : '';
      btn.innerHTML = `
        ${wantTag}
        <img src="${v.img}" alt="${v.short}" />
        <span>${v.short}</span>
        ${unlocked ? '' : `<span class="vessel-price-tag">${ic('shell', 'clay-ic-xs')} ${v.price}</span>`}
      `;
      btn.addEventListener('click', () => {
        if (!unlocked) {
          showToast(`前往「晨市与升级」即可解锁「${v.name}」`);
          openMarket();
          return;
        }
        pushUndoState();
        state.containerTab=v.kind;
        if (v.kind === 'wrap') {Audio.playPaperRustle();markPractice(3)}
        else Audio.playCeramicClink();
        workbench.setVessel(v.id);
        renderVesselRail();
        syncCraftCustomizerUI();
        updateStudioGuidance();
      });
      if(v.kind===state.containerTab)rail.appendChild(btn);
      if(v===WRAPS[0]||v===VESSELS[0]){
        const label=document.createElement('strong');
        label.textContent=v.kind==='wrap'?'花纸·花壳':'花瓶';
        shelf.append(label);
      }
      const tile=document.createElement('button');
      tile.dataset.container=v.id;
      tile.title=v.name+(unlocked?'':' · 晨市 '+v.price+' 贝壳');
      tile.setAttribute('aria-pressed',String(active));
      tile.innerHTML='<img src="'+v.img+'" alt="'+v.name+'">'+(unlocked?'':'<small>'+v.price+'</small>');
      tile.onclick=()=>btn.click();
      if(v.kind==='wrap'&&unlocked) BayPaperGrip(tile,()=>btn.click(),()=>Audio.playPaperRustle());
      shelf.append(tile);
    });

    // v3 插花台「时光光影」3 档氛围开关（晨光窗影 / 琥珀暖灯 / 星夜萤火，同步烘焙进明信片！）
    shelf.scrollLeft=scroll;
    const lightBox = document.createElement('div');
    lightBox.className = 'light-mood-box';
    lightBox.innerHTML = `<div class="light-mood-title">时光光影</div>`;
    const lightRow = document.createElement('div');
    lightRow.className = 'light-mood-row';
    const curLight = (workbench && workbench.lightingMode) || state.studioLighting || 'morning';
    [
      { key: 'morning', icon: 'sun', label: '晨光' },
      { key: 'lantern', icon: 'lantern', label: '暖灯' },
      { key: 'starlight', icon: 'moon', label: '星夜' }
    ].forEach((m) => {
      const lb = document.createElement('button');
      lb.type = 'button';
      lb.className = 'lm-btn' + (curLight === m.key ? ' active' : '');
      lb.setAttribute('data-light', m.key);
      lb.title = `切换插花台时光光影：${m.label}（同步印入高清明信片）`;
      lb.innerHTML = `${ic(m.icon, 'clay-ic-xs')}<span>${m.label}</span>`;
      lb.addEventListener('click', () => {
        state.studioLighting = m.key;
        if (workbench && typeof workbench.setLightingMode === 'function') {
          workbench.setLightingMode(m.key);
        }
        if (window.ClayAAARenderer && typeof window.ClayAAARenderer.setStudioMood === 'function') {
          window.ClayAAARenderer.setStudioMood(m.key);
        }
        if (Audio && typeof Audio.playLampSwitch === 'function') Audio.playLampSwitch();
        else Audio.playUiClick();
        renderVesselRail();
        showToast(`已切换时光光影：【${m.label}】（导出明信片将同步留存此氛围！）`);
      });
      lightRow.appendChild(lb);
    });
    lightBox.appendChild(lightRow);
    rail.appendChild(lightBox);
    syncCraftTriggerButtons();
  }

  const sampleBasin = {water:3};
  function saveBasinWater(){
    // Do not checkpoint a half-made arrangement as sold inventory.
    if(state.sandboxMode || !state.started) return;
    const store=loadSavesStore();
    if(store.auto && store.auto.dayIndex===state.dayIndex){
      store.auto.morning={...(store.auto.morning||{open:true}),water:state.morning.water};
      saveSavesStore(store);
    }
  }
  function renderFlowerTray() {
    if (!state.sandboxMode && !state.morning) state.morning={open:true,water:3};
    BayBasin.sync(state.sandboxMode?sampleBasin:state.morning,()=>state.stock,saveBasinWater,showToast,()=>Audio.playPlaceStem());
    const tray = $('flower-tray');
    tray.innerHTML = '';
    const ord = (!state.sandboxMode && !state.mysteryMode) ? state.currentOrder : null;
    const wantIds = (ord && ord.wantFlowers) ? ord.wantFlowers : [];
    const usedIds = workbench ? workbench.stems.map((s) => s.flowerId) : [];
    const activeCat = 'all';

    const filteredFlowers = activeCat === 'all'
      ? [...FLOWERS]
      : FLOWERS.filter((f) => f.category === activeCat);

    const orderedFlowers = filteredFlowers.sort((a, b) => {
      const wa = wantIds.includes(a.id) ? 0 : 1;
      const wb = wantIds.includes(b.id) ? 0 : 1;
      return wa - wb || Number(!!b.fresh)-Number(!!a.fresh);
    });

    orderedFlowers.forEach((f) => {
      const cnt = state.stock[f.id] || 0;
      const isWanted = wantIds.includes(f.id);
      const isDone = isWanted && usedIds.includes(f.id);
      const slot = document.createElement('button');
      slot.dataset.fid = f.id;
      slot.className = 'fl-slot' + (cnt <= 0 ? ' empty' : '') + (isWanted && !isDone ? ' is-wanted' : '') + (isDone ? ' is-wanted-done' : '');
      slot.title = `${f.name}${f.careTip ? ` · ${f.careTip}` : ''}`;
      const wantTag = isWanted
        ? `<span class="fl-want-tag ${isDone ? 'done' : 'need'}">${isDone ? '✓ 已入瓶' : `${ic('heart', 'clay-ic-xs')} 想要`}</span>`
        : '';
      slot.innerHTML = `
        ${wantTag}
        <span class="fl-stock">×${cnt}</span>
        <span class="fl-cost" title="单枝花材进货成本：${f.cost} 贝壳">${ic('shell', 'clay-ic-xs')}${f.cost}</span>
        <img src="${f.img}" alt="${f.name}" />
        <span class="fl-slot-name">${f.name}</span>
      `;
      slot.addEventListener('click', () => {
        if (cnt <= 0) {
          showToast(f.name+' 用完了，换一种试试吧');
          return;
        }
        if (workbench.stems.length >= 9) {
          showToast('这只花瓶已插满 9 枝，留一点童话留白更美哦！');
          return;
        }
        pushUndoState();
        state.stock[f.id]--;
        Audio.playPlaceStem();
        workbench.addStem(f.id);
        renderFlowerTray();
        updateStudioCount();
        updateGlobalOps();
        if (workbench.stems.length >= 3) markPractice(0);
        notifyOnboard('flower_added', { flowerId: f.id, stemsCount: workbench.stems.length });
      });
      tray.appendChild(slot);
    });
    syncFlowerCatTabs();
  }

  // ============ 旧花急救视觉引导（d2_1 / d4_1 预置旧花修剪焕新反馈） ============
  function updateRescueBadge() {
    const badge = $('rescue-stem-badge');
    const txt = $('rescue-stem-text');
    const icEl = $('rescue-stem-ic');
    if (!badge || !txt) return;
    const ord = (!state.sandboxMode && !state.mysteryMode) ? state.currentOrder : null;
    const extra = ord ? ORDER_EXTRAS[ord.id] : null;
    if (!ord || !extra || !extra.rescueMode || !workbench) {
      badge.classList.add('hidden');
      badge.classList.remove('revived');
      return;
    }
    const note = (RESCUE_ORDER_NOTES && RESCUE_ORDER_NOTES[ord.id]) || {
      iconKey: 'leaf',
      revivedIconKey: 'sparkle',
      badgeTitle: '旧花急救',
      pendingHint: '点选中带绿光环的旧花，用剪短、去叶或调整姿态帮它重焕生机！',
      progressHint: '已焕新 {done}/{total} 枝旧花，再照料剩下那枝吧！',
      allRevivedBadge: '旧花已全部焕新！现在可补配新花或喷洒晨露完成花束'
    };
    const rescueStems = workbench.stems.filter((s) => s.isRescue);
    const total = rescueStems.length;
    const done = rescueStems.filter((s) => s.revived).length;

    badge.classList.remove('hidden');
    if (total === 0 || done >= total) {
      badge.classList.add('revived');
      if (icEl) setIconEl(icEl, note.revivedIconKey || 'sparkle', 'clay-ic-sm');
      txt.textContent = note.allRevivedBadge;
    } else if (done === 0) {
      badge.classList.remove('revived');
      if (icEl) setIconEl(icEl, note.iconKey || 'leaf', 'clay-ic-sm');
      txt.textContent = `${note.badgeTitle}：${note.pendingHint}`;
    } else {
      badge.classList.remove('revived');
      if (icEl) setIconEl(icEl, note.iconKey || 'leaf', 'clay-ic-sm');
      const prog = (note.progressHint || '已焕新 {done}/{total} 枝旧花').replace('{done}', String(done)).replace('{total}', String(total));
      txt.textContent = `${note.badgeTitle}：${prog}`;
    }
  }

  function markRescueStemRevived(stem) {
    if (!stem || !stem.isRescue || stem.revived) return false;
    stem.revived = true;
    if (workbench && typeof workbench.spawnReviveBurst === 'function') {
      workbench.spawnReviveBurst(stem.uid);
    }
    if (Audio && typeof Audio.playRescueRefresh === 'function') {
      Audio.playRescueRefresh();
    }
    renderStemChips();
    updateRescueBadge();

    const ord = !state.sandboxMode ? state.currentOrder : null;
    const note = ord && RESCUE_ORDER_NOTES && RESCUE_ORDER_NOTES[ord.id];
    const rescueStems = workbench ? workbench.stems.filter((s) => s.isRescue) : [];
    const allDone = rescueStems.length > 0 && rescueStems.every((s) => s.revived);
    if (note) {
      showToast(allDone ? (note.allRevivedToast || '所有旧花都重焕生机啦！') : (note.revivedStemToast || '这枝旧花被你修剪得精神多啦！'));
    } else {
      showToast(allDone ? '所有旧花都重焕生机啦！' : '这枝旧花重焕生机啦！');
    }
    return true;
  }

  function updateStudioComboBanner() {
    const pill = $('studio-combo-pill');
    const txt = $('studio-combo-text');
    if (!pill || !workbench || typeof detectFloralCombos !== 'function') return;
    const combos = detectFloralCombos(workbench.stems);
    updateStudioHarmonyAura(combos);
    if (!combos.length) {
      pill.classList.add('hidden');
      lastNotifiedComboKey = '';
      return;
    }
    const key = combos.map((c) => c.id).join('+');
    const totalB = combos.reduce((acc, c) => acc + (c.bonus || 0), 0);
    const names = combos.map((c) => `「${c.name}」`).join(' · ');
    if (txt) txt.textContent = `秘传花语共鸣 ${names} (+${totalB} 贝壳)`;
    pill.classList.remove('hidden');

    let newlyFound = false;
    combos.forEach((c) => {
      if (!state.discoveredCombos.includes(c.id)) {
        state.discoveredCombos.push(c.id);
        newlyFound = true;
      }
    });
    if (newlyFound) {
      saveDiscoveredCombos();
      checkAllAchievements();
    }

    if (key !== lastNotifiedComboKey) {
      lastNotifiedComboKey = key;
      if (window.ClayAudioDirector && typeof window.ClayAudioDirector.playHarmonyBloom === 'function') {
        window.ClayAudioDirector.playHarmonyBloom();
      }
      if (Audio && typeof Audio.playComboResonance === 'function') Audio.playComboResonance();
      if (newlyFound) {
        showToast(`发现新秘传花语组合 ${names}！已收录手账簿「花语秘典」`);
      }
    }
  }

  function updateStudioCount() {
    saveDraft();
    const n = workbench ? workbench.stems.length : 0;
    const minS = (!state.sandboxMode && !state.mysteryMode && state.currentOrder && state.currentOrder.minStems) ? state.currentOrder.minStems : 3;
    $('so-cnt').textContent = state.sandboxMode ? `${n} / 9 枝` : `${n} / ${minS}+ 枝`;
    updateGlobalOps();
    updateStudioGuidance();
    updateRescueBadge();
    syncMistButtons();
    syncRibbonButtons();
    updateStudioComboBanner();
    maybeTriggerMidTwist();
    checkTwistProgress();
  }

  function renderStemChips() {
    const host = $('stem-chips');
    if (!host || !workbench) return;
    if (workbench.stems.length === 0) {
      host.innerHTML = '';
      host.classList.add('hidden');
      return;
    }
    host.classList.remove('hidden');
    host.innerHTML = '';
    workbench.stems.forEach((s, idx) => {
      const f = FLOWERS.find((x) => x.id === s.flowerId);
      const shortName = f ? f.name.replace(/奶油|淡紫|烟翠|丝绒|金秋|晨光/, '') : '花';
      const chip = document.createElement('button');
      chip.className = 'stem-chip' + (s.uid === workbench.selectedUid ? ' active' : '');
      const rescueMark = s.isRescue ? ic(s.revived ? 'sparkle' : 'leaf', 'clay-ic-xs') : '';
      chip.innerHTML = `<span>${idx + 1}.</span>${rescueMark}<span>${shortName}</span>`;
      chip.title = (f ? f.name : '') + (s.isRescue ? (s.revived ? '（已焕新旧花）' : '（待急救旧花：点选修剪/微调）') : '');
      chip.addEventListener('click', () => {
        Audio.playPlaceStem();
        workbench.selectStem(s.uid);
      });
      host.appendChild(chip);
    });
  }

  function padGuide(open){
    $('pad-guide').hidden=!open;
    $('pad-help').textContent=open?'收起':'怎么调';
    $('pad-help').setAttribute('aria-expanded',String(open));
  }

  function syncStemPad(){
    const pad=$('stem-pad');
    if(!workbench||!pad)return;
    const list=workbench.stems, i=list.findIndex(s=>s.uid===workbench.selectedUid);
    pad.hidden=!list.length;
    if(pad.hidden){padGuide(false);return;}
    const current=list[i<0?list.length-1:i];
    $('pad-next').textContent=(list.indexOf(current)+1)+' · '+FLOWERS.find(f=>f.id===current.flowerId)?.name+(list.length>1?' ›':'');
    $('pad-next').disabled=list.length===1;
    const layer=[...list].sort((a,b)=>a.zLayer-b.zLayer).indexOf(current)+1;
    $('pad-info').textContent='高度 '+Math.round(current.heightScale*100)+'% · 第 '+layer+'/'+list.length+' 层';
    $('pad-info').title='层数越大，越靠前';

    $('pad-tie').textContent=workbench.ribbonColor?'解开丝带':'一键绑丝带';
    $('pad-tie').setAttribute('aria-pressed',String(!!workbench.ribbonColor));
    for(const b of pad.querySelectorAll('[data-step]')){
      const k=b.dataset.step;
      b.disabled=(k==='front'||k==='back')&&list.length<2;
    }
  }

  function updateInspector(stem) {
    syncStemPad();
    const title = $('ins-title');
    const btns = $('ins-btns');
    renderStemChips();
    syncFloristToolRecommendations(stem);
    if (!stem) {
      title.innerHTML = '点击下方花材入瓶<br />支持画布直接拖拽摆位';
      btns.classList.add('hidden');
      return;
    }
    const f = FLOWERS.find((x) => x.id === stem.flowerId);
    const marks = [];
    if (stem.craftMarks && stem.craftMarks.slantCut) marks.push('45°斜剪');
    if (stem.craftMarks && stem.craftMarks.crossSplit) marks.push('十字破口');
    if (stem.craftMarks && stem.craftMarks.dethorned) marks.push('已理叶');
    const markSuffix = marks.length ? ` · ${marks.join('/')}` : '';
    title.textContent = `已选中：${f ? f.name : ''}（${Math.round(stem.heightScale * 100)}%${markSuffix}）`;
    const btnDeleaf = $('btn-deleaf');
    const deleafLabel = $('deleaf-label');
    if (btnDeleaf) {
      if (f && f.noLeafImg) {
        btnDeleaf.disabled = false;
        if (deleafLabel) deleafLabel.textContent = stem.noLeaf ? '复叶' : '去叶';
      } else {
        const left = (state.morning?.leaves || 0) - workbench.stems.filter(s => s.morningLeaf).length;
        btnDeleaf.disabled = !stem.morningLeaf && left <= 0;
        if (deleafLabel) deleafLabel.textContent = stem.morningLeaf ? '取下配叶' : left > 0 ? '配叶 '+left : '叶材';
      }
    }
    btns.classList.remove('hidden');
  }

  // ============ v6 神秘悬赏解谜模式、干花手作台与湖畔广场辅助控制器 ============
  function getPlazaCustomerId() {
    const walks = Array.isArray(PLAZA_WALKS) && PLAZA_WALKS.length ? PLAZA_WALKS : [];
    const walk = walks[(state.dayIndex || 0) % Math.max(1, walks.length)];
    return (walk && walk.customerId) ? walk.customerId : 'milo';
  }

  function syncMysteryStudioUI() {
    const orderBar = $('studio-order-bar');
    const mysteryBar = $('mystery-studio-bar');
    const freeBar = $('free-prompt-bar');
    const twistCard = $('studio-twist-card');
    const rescueBadge = $('rescue-stem-badge');
    const delivLbl = $('deliver-btn-label');

    if (state.mysteryMode && state.mode === 'studio') {
      pauseOnboardingForMystery();
      const puz = state.activeMysteryPuzzle || (window.ClayMystery && typeof window.ClayMystery.getActivePuzzle === 'function' ? window.ClayMystery.getActivePuzzle() : null);
      if (orderBar) orderBar.classList.add('hidden');
      if (freeBar) freeBar.classList.add('hidden');
      if (twistCard) twistCard.classList.add('hidden');
      if (rescueBadge) rescueBadge.classList.add('hidden');
      if (mysteryBar) {
        mysteryBar.classList.remove('hidden');
        if (puz) {
          if ($('msb-title')) $('msb-title').textContent = puz.title || '神秘悬赏信';
          if ($('msb-bounty')) $('msb-bounty').textContent = `赏金 +${puz.bountyCoins || 150} 贝壳`;
          if ($('msb-stem-cnt')) $('msb-stem-cnt').textContent = `${workbench ? workbench.stems.length : 0} / ${puz.minStems || 3}+ 枝`;
          const cluesHost = $('msb-clues-row');
          if (cluesHost) {
            const clues = Array.isArray(puz.clues) ? puz.clues : [];
            cluesHost.innerHTML = clues.map((c, idx) =>
              `<span class="msb-clue-chip"><b>线索${idx + 1}</b>${escapeHtmlLite(c)}</span>`
            ).join('');
          }
        }
      }
      if (delivLbl) delivLbl.textContent = '提交悬赏花束';
    } else {
      if (mysteryBar) mysteryBar.classList.add('hidden');
      if (orderBar) orderBar.classList.remove('hidden');
      if (!state.mysteryMode) resumeOnboardingAfterMystery();
    }
  }

  function openDryCraftModal() {
    setTownDrawerOpen(false);
    updateTopHud();
    if (window.ClayDryCraft && typeof window.ClayDryCraft.openModal === 'function') {
      window.ClayDryCraft.openModal();
    } else {
      playBookOpenSfx();
      const m = $('drycraft-modal');
      if (m) m.classList.remove('hidden');
    }
  }

  function openMysteryBoardModal() {
    setTownDrawerOpen(false);
    updateTopHud();
    if (window.ClayMystery && typeof window.ClayMystery.openModal === 'function') {
      window.ClayMystery.openModal();
    } else {
      playBookOpenSfx();
      const m = $('mystery-modal');
      if (m) m.classList.remove('hidden');
    }
  }

  function startMysteryInStudio(puzzle) {
    const targetPuzzle = puzzle || (window.ClayMystery && typeof window.ClayMystery.getActivePuzzle === 'function' ? window.ClayMystery.getActivePuzzle() : null);
    if (!targetPuzzle) return;
    if (!state.started) {
      Audio.init();
      state.started = true;
      if (elTitleScreen) {
        elTitleScreen.classList.add('hidden');
        elTitleScreen.classList.remove('leaving');
      }
      elTopBar.classList.remove('hidden');
    }
    closeAllModals();
    hideTownScenes();

    // 切入悬赏解谜前，将原花台上的非旧花花枝退回库存，保证干净解谜台面
    if (workbench && workbench.stems.length > 0) {
      workbench.stems.forEach((s) => {
        if (!s.isRescue) state.stock[s.flowerId] = (state.stock[s.flowerId] || 0) + 1;
      });
      workbench.clearBouquet();
      clearUndoHistory();
    }

    state.sandboxMode = false;
    syncSandboxToggleLabel(false);
    state.mysteryMode = true;
    state.activeMysteryPuzzle = targetPuzzle;
    pauseOnboardingForMystery();

    if (state.mode === 'studio') {
      elStudio.classList.remove('hidden');
      if (workbench) {
        workbench.resize();
        if (typeof workbench.setLiveAnimation === 'function') workbench.setLiveAnimation(true);
      }
      syncMysteryStudioUI();
      if ($('btn-back-lobby')) $('btn-back-lobby').textContent = '回前厅';
      renderVesselRail();
      renderFlowerTray();
      updateStudioCount();
      updateInspector(null);
    } else {
      enterStudio();
    }
    showToast(`已接下神秘悬赏【${targetPuzzle.title}】，细读顶部线索开始插花破译吧！`);
  }

  function cancelMysteryMode(silent = false) {
    if (workbench && workbench.stems.length > 0) {
      workbench.stems.forEach((s) => {
        if (!s.isRescue) state.stock[s.flowerId] = (state.stock[s.flowerId] || 0) + 1;
      });
      workbench.clearBouquet();
      clearUndoHistory();
    }
    if (window.ClayMystery && typeof window.ClayMystery.cancelActivePuzzle === 'function') {
      window.ClayMystery.cancelActivePuzzle();
    }
    state.mysteryMode = false;
    state.activeMysteryPuzzle = null;
    syncMysteryStudioUI();
    const delivLbl = $('deliver-btn-label');
    if (delivLbl) delivLbl.textContent = '完成交付';
    backToLobby();
    updateTopHud();
    if (!silent) {
      Audio.playUiClick();
      showToast('已放弃当前神秘悬赏，台上花材已全部退回库存');
    }
  }

  // 进入微距插花台（同房间顺滑推进切换）
  function enterStudio(instant = false) {
    elStudio.dataset.hasGuest=String(!state.sandboxMode&&!state.mysteryMode);
    setTownDrawerOpen(false);
    cancelLobbyChoreography();
    setAAASpeaker(null);
    state.currentOrder = state.currentOrder || getActiveOrder();
    state.mode = 'studio';
    const ord = state.currentOrder;

    if (!state.mysteryMode && !state.sandboxMode) notifyOnboard('enter_studio');
    const mountStudio = () => {
      elLobby.classList.add('hidden');
      elLobby.classList.remove('zooming-out');
      elStudio.classList.remove('hidden');
      setAAAScene('studio');
      if (window.ClayAAARenderer && typeof window.ClayAAARenderer.setStudioMood === 'function') {
        window.ClayAAARenderer.setStudioMood(state.studioLighting || 'morning');
      }
      workbench.resize();
      if (workbench && typeof workbench.setLiveAnimation === 'function') {
        workbench.setLiveAnimation(true);
      }
      if (!state.mysteryMode && workbench.stems.length === 0 && ord.wantVessel) {
        const wantMeta = getContainerById(ord.wantVessel);
        state.containerTab = wantMeta.kind;
        if (state.unlockedVessels.includes(wantMeta.id)) {
          workbench.setVessel(wantMeta.id);
        } else {
          const fallbackList = wantMeta.kind === 'wrap' ? WRAPS : VESSELS;
          const defItem = fallbackList.find((x) => state.unlockedVessels.includes(x.id)) || fallbackList[0];
          workbench.setVessel(defItem.id);
        }
      }
      const delivLbl = $('deliver-btn-label');
      if (state.mysteryMode) {
        if (delivLbl) delivLbl.textContent = '提交悬赏花束';
        $('btn-back-lobby').textContent = '回前厅';
        $('studio-twist-card').classList.add('hidden');
      } else if (state.sandboxMode) {
        if (delivLbl) delivLbl.textContent = '生成专属明信片';
        $('btn-back-lobby').textContent = '返回营业';
        $('studio-twist-card').classList.add('hidden');
      } else {
        if (delivLbl) delivLbl.textContent = '完成交付';
        $('btn-back-lobby').textContent = '回前厅';
        if (state.twistShownForOrder !== ord.id) {
          state.activeTwist = null;
          $('studio-twist-card').classList.add('hidden');
        }
        const extra = ORDER_EXTRAS[ord.id];
        if (extra && extra.rescueMode && extra.rescueStems && state.rescueInjectedForOrder !== ord.id && workbench.stems.length === 0) {
          state.rescueInjectedForOrder = ord.id;
          extra.rescueStems.forEach((spec) => {
            const rec = workbench.addStem(spec.flowerId);
            if (rec) {
              rec.xOffset = spec.xOffset;
              rec.angle = spec.angle;
              rec.heightScale = spec.heightScale;
              rec.yLift = spec.yLift;
              rec.flipX = spec.flipX;
              rec.noLeaf = spec.noLeaf;
              rec.zLayer = spec.zLayer;
              rec.isRescue = true;
              rec.revived = false;
            }
          });
          showToast(extra.rescueTip || '旧花急救挑战：先修剪去叶整理瓶中旧花，再补配新花！');
        }
      }
      syncMysteryStudioUI();
      renderVesselRail();
      renderFlowerTray();
      updateStudioCount();
      syncFreePromptBar();
      syncStudioLoupeUI(workbench && typeof workbench.isLoupeMode === 'function' ? workbench.isLoupeMode() : false);
      syncCraftCustomizerUI();
      updateInspector(workbench.stems.find((s) => s.uid === workbench.selectedUid) || null);
      renderPracticeChecklist();
      $('flower-tray').scrollLeft = 0;
      if (!state.mysteryMode && !state.sandboxMode) notifyOnboard('enter_studio');
    };

    if (!instant && window.ClayAAARenderer && typeof window.ClayAAARenderer.playTransition === 'function') {
      runAAASceneCut('步入原木花艺台', mountStudio);
    } else if (instant) {
      mountStudio();
    } else {
      elLobby.classList.add('zooming-out');
      setTimeout(mountStudio, 260);
    }
  }

  function syncFreePromptBar() {
    const bar = $('free-prompt-bar');
    const txt = $('free-prompt-text');
    if (!bar) return;
    if (!state.sandboxMode || state.mysteryMode || state.mode !== 'studio') {
      bar.classList.add('hidden');
      return;
    }
    const prompts = Array.isArray(FREE_CREATE_PROMPTS) && FREE_CREATE_PROMPTS.length
      ? FREE_CREATE_PROMPTS
      : ['自由创作灵感：用你最喜欢的 3～6 枝花材搭配时光光影，生成专属高清明信片！'];
    const p = prompts[(state.freePromptIdx || 0) % prompts.length];
    if (txt) txt.textContent = `自由灵感签：${p}`;
    bar.classList.remove('hidden');
  }

  function backToLobby(instant = false) {
    padGuide(false);
    setTownDrawerOpen(false);
    setAAASpeaker(null);
    resetStudioLoupe();
    closeCraftDrawer();
    hideGrandmaToolNote();
    const applyLobby = () => {
      if (state.mysteryMode) {
        if (workbench && workbench.stems.length > 0) {
          workbench.stems.forEach((s) => {
            if (!s.isRescue) state.stock[s.flowerId] = (state.stock[s.flowerId] || 0) + 1;
          });
          workbench.clearBouquet();
          clearUndoHistory();
        }
        if (window.ClayMystery && typeof window.ClayMystery.cancelActivePuzzle === 'function') {
          window.ClayMystery.cancelActivePuzzle();
        }
        state.mysteryMode = false;
        state.activeMysteryPuzzle = null;
        const delivLbl = $('deliver-btn-label');
        if (delivLbl) delivLbl.textContent = '完成交付';
      }
      const wasSandbox = state.sandboxMode;
      if(wasSandbox&&state.practiceBackup){
        const {stock,tableItems,trimmed,draft}=state.practiceBackup;
        Object.assign(state,{stock,tableItems,trimmed});delete state.practiceBackup;
        workbench.restoreSnapshot(draft);clearUndoHistory()
      }
      state.sandboxMode = false;
      syncSandboxToggleLabel(false);
      syncFreePromptBar();
      state.mode = 'lobby';
      syncMysteryStudioUI();
      if (workbench && typeof workbench.setLiveAnimation === 'function') {
        workbench.setLiveAnimation(false);
      }
      elStudio.classList.add('hidden');
      elLobby.classList.remove('hidden');
      setAAAScene('lobby');
      if (state.currentOrder && !isNpcWalking) {
        resetNpcClasses();
        elNpcStage.classList.remove('hidden');
        elSpeechPanel.classList.remove('hidden');
        const isOrderBodyOpen = $('speech-order-body') && !$('speech-order-body').classList.contains('hidden');
        if (elOrderSlip) elOrderSlip.classList.toggle('hidden', !isOrderBodyOpen);
        if (window.ClayBonds && typeof window.ClayBonds.renderLobbyBondPill === 'function') {
          window.ClayBonds.renderLobbyBondPill(state.currentOrder.customerId);
        }
        finishTypewriter();
      } else if (wasSandbox && !state.currentOrder) {
        presentCurrentCustomer(true);
      }
      notifyOnboard('back_lobby');
    };
    const shouldTransition = !instant && !elStudio.classList.contains('hidden');
    runAAASceneCut('回到多灵球的花店柜台', applyLobby, { instant: !shouldTransition });
  }

  function toggleSandboxMode(instantEnter = false) {
    setTownDrawerOpen(false);
    if (state.mysteryMode) {
      if (workbench && workbench.stems.length > 0) {
        workbench.stems.forEach((s) => {
          if (!s.isRescue) state.stock[s.flowerId] = (state.stock[s.flowerId] || 0) + 1;
        });
        workbench.clearBouquet();
        clearUndoHistory();
      }
      if (window.ClayMystery && typeof window.ClayMystery.cancelActivePuzzle === 'function') {
        window.ClayMystery.cancelActivePuzzle();
      }
      state.mysteryMode = false;
      state.activeMysteryPuzzle = null;
    }
    if (!state.started) {
      Audio.init();
      state.started = true;
      if (elTitleScreen) {
        elTitleScreen.classList.add('hidden');
        elTitleScreen.classList.remove('leaving');
      }
      elTopBar.classList.remove('hidden');
      updateTopHud();
    }
    if (state.sandboxMode && state.mode === 'studio') {
      backToLobby();
      showToast('已返回营业');
      return;
    }
    if(!state.sandboxMode){
      state.practiceBackup={stock:{...state.stock},tableItems:structuredClone(state.tableItems),trimmed:structuredClone(state.trimmed),draft:workbench.getSnapshot()};
      workbench.clearBouquet();clearUndoHistory()
    }
    state.sandboxMode = true;elStudio.dataset.hasGuest='false';
    syncSandboxToggleLabel(true);
    FLOWERS.forEach((f) => {
      if ((state.stock[f.id] || 0) < 3) state.stock[f.id] = 4;
    });
    if (state.mode !== 'studio') {
      enterStudio(!!instantEnter);
    } else {
      const delivLbl = $('deliver-btn-label');
      if (delivLbl) delivLbl.textContent = '生成专属明信片';
      $('btn-back-lobby').textContent = '返回营业';
      renderVesselRail();
      renderFlowerTray();
      updateStudioCount();
      syncFreePromptBar();
    }
    showToast('自由创作');
  }

  // 每日晨市特惠花车（100% 校验真实花材 ID：每天轮换 1 经典 + 1 人气稀缺 7 折，鼓励低买高赚！）
  function getDailyBargainFlowerIds() {
    const daySeed = Math.max(0, state.dayIndex || 0) + (state.freeMode ? (state.totalDelivered || 0) : 0);
    return [0,3].map(i=>FLOWERS[(daySeed*2+i)%FLOWERS.length].id);
  }

  // ============ 晨市进货与花房升级 ============
  function renderMarket() {
    updateTopHud();
    syncMarketCatTabs();
    const grid = $('mkt-flowers');
    grid.innerHTML = '';
    const bargainIds = getDailyBargainFlowerIds();
    const curWant = (!state.sandboxMode && state.currentOrder && Array.isArray(state.currentOrder.wantFlowers))
      ? state.currentOrder.wantFlowers
      : [];
    const activeMarketCat = state.marketCatFilter || 'all';
    const marketPool = activeMarketCat === 'all'
      ? [...FLOWERS]
      : FLOWERS.filter((f) => f.category === activeMarketCat);

    // 排序：客人当前想要 + 今日特惠 7 折优先置顶，方便一眼精准补货！
    const sortedFlowers = marketPool.sort((a, b) => {
      const sa = (bargainIds.includes(a.id) ? 2 : 0) + (curWant.includes(a.id) ? 3 : 0);
      const sb = (bargainIds.includes(b.id) ? 2 : 0) + (curWant.includes(b.id) ? 3 : 0);
      return sb - sa;
    });

    if(activeMarketCat==='all'){
      const day=state.freeMode?state.totalDelivered:state.dayIndex;
      const themes=['晨光','海盐','落日','初雪','草莓','微风','晚霞'];
      const j=day%7;
      const set=[[0,1,3],[0,3,4],[1,5,6],[0,3,2],[2,3,6],[1,2,4],[4,5,6]][j].map(i=>FLOWERS[i]);
      const cost=Math.round(set.reduce((n,f)=>n+f.cost,0)*.8*(state.wholesaleDiscount ? .7 : 1));
      const pack=document.createElement('button');
      pack.className='mkt-fl-card';
      pack.innerHTML='<img src="'+set[0].img+'" alt=""><span><strong>'+themes[j]+' · 今日混合包</strong><br><small>'+set.map(f=>f.name).join('、')+' 各一枝</small><br>'+cost+' 贝壳</span>';
      pack.onclick=()=>{
        if(state.coins<cost)return showToast('还差 '+(cost-state.coins)+' 贝壳');
        state.coins-=cost;FlowerBooks.purchase(state,set.length,cost);
        for(const f of set)state.stock[f.id]=(state.stock[f.id]||0)+1;
        Audio.playCoin();renderMarket();autoSaveNow();showToast(themes[j]+' · 3 枝已分类放入花篮');
      };
      grid.append(pack);
    }
    sortedFlowers.forEach((f) => {
      const basePack = f.cost * 2;
      const isBargain = bargainIds.includes(f.id);
      const isWanted = curWant.includes(f.id);
      const mult = (state.wholesaleDiscount ? 0.7 : 1) * (isBargain ? 0.7 : 1);
      const packPrice = Math.max(12, Math.round(basePack * mult));
      const hasDiscount = packPrice < basePack;
      const stockCnt = state.stock[f.id] || 0;
      const card = document.createElement('div');
      card.className = 'mkt-fl-card' + (isBargain ? ' is-daily-bargain' : '') + (isWanted ? ' is-order-wanted' : '');
      const badges = [
        stockCnt<2 ? '<span class="mkt-mini-badge badge-want">余量不足</span>' : "",
        isWanted ? '<span class="mkt-mini-badge badge-want">客人想要</span>' : '',
        isBargain ? '<span class="mkt-mini-badge badge-deal">今日特惠 7折</span>' : ''
      ].filter(Boolean).join('');
      card.innerHTML = `
        <img src="${f.img}" alt="${f.name}" />
        <div class="mkt-fl-body">
          <div class="mkt-fl-name-row"><strong>${f.name}</strong>${badges}</div>
          <div class="mkt-fl-meta-row">
            <small>${stockCnt <= 1 ? '紧缺 · ' : ''}库存 ${stockCnt} 枝</small>
            <span class="mkt-fl-price">
              ${hasDiscount ? `<s class="mkt-old-price">${basePack}</s> ` : ''}+2枝 ${ic('shell', 'clay-ic-xs')} ${packPrice}
            </span>
          </div>
        </div>
      `;
      card.addEventListener('click', () => {
        if (state.coins < packPrice) {
          showToast('贝壳还差一点，先去为小镇居民插束花换贝壳吧！');
          return;
        }
        state.coins -= packPrice;FlowerBooks.purchase(state,2,packPrice);
        state.stock[f.id] = (state.stock[f.id] || 0) + 2;
        Audio.playCoin();
        renderMarket();
        autoSaveNow();
        if (state.mode === 'studio') renderFlowerTray();
        showToast(`用 ${packPrice} 贝壳换回新鲜【${f.name}】+2 枝${isBargain ? '（今日特惠省下一笔！）' : ''}`);
      });
      grid.appendChild(card);
    });

    // 1) 每日限量花农盲盒花篮状态
    const bbMeta = BLIND_BOX_META || { price: 65, dailyLimit: 2, stemsPerBox: 4, pool: ['peony', 'fairy_kiss', 'lychee_rose', 'ranunculus'] };
    const bbLeft = Math.max(0, bbMeta.dailyLimit - (state.blindBoxBoughtToday || 0));
    const bbQuota = $('mkt-blindbox-quota');
    const bbBtn = $('btn-buy-blindbox');
    if (bbQuota) bbQuota.textContent = bbLeft > 0 ? `今日剩余 ${bbLeft} / ${bbMeta.dailyLimit}` : '今日已售罄 · 明日清晨补货';
    if (bbBtn) bbBtn.disabled = bbLeft <= 0 || state.coins < bbMeta.price;

    // 2) 名器 · 实景软装 · 鎏金神器列表
    const upList = $('mkt-upgrades');
    upList.innerHTML = '';
    UPGRADES.forEach((u) => {
      const owned = state.ownedUpgrades.includes(u.id);
      const card = document.createElement('div');
      card.className = 'mkt-up-card' + (owned ? ' owned' : '') + (u.category === 'decor' ? ' is-decor' : '');
      const tagBadge = u.tag ? `<span class="mkt-up-tag cat-${u.category || 'perk'}">${u.tag}</span>` : '';
      card.innerHTML = `
        <div>
          <div class="mkt-up-title-row">${tagBadge}<strong>${u.name}</strong></div>
          <small>${u.desc}</small>
        </div>
        <button type="button" class="buy-up-btn" ${owned ? 'disabled' : ''}>${owned ? '已拥有' : `${ic('shell', 'clay-ic-xs')} ${u.cost}`}</button>
      `;
      if (!owned) {
        card.querySelector('button').addEventListener('click', () => {
          if (state.coins < u.cost) {
            showToast('发光贝壳还不够换这项升级哦');
            return;
          }
          state.coins -= u.cost;
          state.ownedUpgrades.push(u.id);
          checkAllAchievements();
          if (u.type === 'vessel' && !state.unlockedVessels.includes(u.vesselId)) {
            state.unlockedVessels.push(u.vesselId);
          }
          if (u.tipBonus) state.tipBonus += u.tipBonus;
          if (u.priceBonus) state.priceBonus += u.priceBonus;
          if (u.wholesale) {
            state.wholesaleDiscount = true;
            ['peony', 'lychee_rose', 'fairy_kiss'].forEach((fid) => {
              state.stock[fid] = (state.stock[fid] || 0) + 1;
            });
          }
          if (u.goldenShovel) {
            state.beachDigsLeft += 2;
            state.beachBoard = null;
          }
          Audio.playSuccessChime();
          renderMarket();
          autoSaveNow();
          if (state.mode === 'studio') {
            renderVesselRail();
            renderFlowerTray();
            updateStudioGuidance();
          }
          if (u.gramophone) {
            showToast('古董留声机已摆上窗台！在右上角「设置」中可自由切换 3 首治愈曲风');
          } else if (u.goldenShovel) {
            showToast('鎏金小木铲锻造完成！今日赶海立刻 +2 铲，稀有贝壳与野生花爆率大涨');
          } else if (u.luxuryWax) {
            showToast('星空绀金与樱粉烫金火漆已入盒！制作明信片时即可选用限定印色');
          } else if (u.category === 'decor') {
            showToast(`已装扮【${u.name}】！回前厅立刻看见花房焕然一新`);
          } else {
            showToast(`已解锁：${u.name}`);
          }
        });
      }
      upList.appendChild(card);
    });

    // 3) 暖灯花祭 3 阶段共同筹备基金
    const festCnt = $('mkt-fest-cnt');
    const festPill = $('fest-progress-pill');
    const festList = $('mkt-festival-list');
    const curStage = state.festivalStage || 0;
    if (festCnt) festCnt.textContent = `${curStage}/3`;
    if (festPill) festPill.textContent = curStage >= 3 ? '已圆满筹备 3 / 3 阶段！' : `已完成 ${curStage} / 3 阶段`;
    if (festList && Array.isArray(FESTIVAL_STAGES)) {
      festList.innerHTML = '';
      FESTIVAL_STAGES.forEach((fs) => {
        const done = curStage >= fs.stage;
        const locked = fs.stage > curStage + 1;
        const card = document.createElement('div');
        card.className = 'mkt-up-card fest-stage-card' + (done ? ' owned' : '') + (locked ? ' is-locked' : '');
        const btnTxt = done
          ? '已点亮'
          : (locked ? '需先完成上一阶段' : `${ic('shell', 'clay-ic-xs')} ${fs.cost} 筹备`);
        card.innerHTML = `
          <div>
            <div class="mkt-up-title-row"><span class="mkt-up-tag cat-fest">花祭筹备</span><strong>${fs.title}</strong></div>
            <small>${fs.desc}</small>
          </div>
          <button type="button" class="buy-up-btn" ${done || locked ? 'disabled' : ''}>${btnTxt}</button>
        `;
        if (!done && !locked) {
          card.querySelector('button').addEventListener('click', () => {
            if (state.coins < fs.cost) {
              showToast(`筹备本阶段还差 ${fs.cost - state.coins} 枚发光贝壳`);
              return;
            }
            state.coins -= fs.cost;
            state.festivalStage = fs.stage;
            state.priceBonus += fs.priceBonus || 0.12;
            if (Audio && Audio.playStreakChime) Audio.playStreakChime(fs.stage + 2);
            else Audio.playSuccessChime();
            renderMarket();
            autoSaveNow();
            if (state.mode === 'studio') updateStudioGuidance();
            showToast(`花祭筹备完成【${fs.title}】！花房已点亮实景庆典装饰，全店回礼永久 +${Math.round((fs.priceBonus || 0.12) * 100)}%`);
          });
        }
        festList.appendChild(card);
      });
    }
    setMarketTab(state.marketTab || 'shop');
  }

  function setMarketTab(tabKey) {
    const valid = ['shop', 'decor', 'festival'];
    state.marketTab = valid.includes(tabKey) ? tabKey : 'shop';
    document.querySelectorAll('#mkt-tabs .mkt-tab').forEach((b) => {
      const act = b.getAttribute('data-mkt-tab') === state.marketTab;
      b.classList.toggle('active', act);
      b.setAttribute('aria-selected', act ? 'true' : 'false');
    });
    ['shop', 'decor', 'festival'].forEach((k) => {
      const p = $('mkt-panel-' + k);
      if (p) p.classList.toggle('hidden', k !== state.marketTab);
    });
  }

  function buyBlindBoxBasket() {
    const bbMeta = BLIND_BOX_META || { price: 65, dailyLimit: 2, stemsPerBox: 4, pool: ['peony', 'fairy_kiss', 'lychee_rose', 'ranunculus'] };
    if ((state.blindBoxBoughtToday || 0) >= bbMeta.dailyLimit) {
      showToast('今日盲盒花篮已经开完啦，明天清晨会重新上架 2 篮哦！');
      return;
    }
    if (state.coins < bbMeta.price) {
      showToast(`开盲盒花篮需要 ${bbMeta.price} 枚发光贝壳哦`);
      return;
    }
    state.coins -= bbMeta.price;FlowerBooks.purchase(state,bbMeta.stemsPerBox||4,bbMeta.price);
    state.blindBoxBoughtToday = (state.blindBoxBoughtToday || 0) + 1;
    const pulledObjs = [];
    let retailTotal = 0;
    for (let i = 0; i < (bbMeta.stemsPerBox || 4); i++) {
      const fid = bbMeta.pool[Math.floor(Math.random() * bbMeta.pool.length)];
      state.stock[fid] = (state.stock[fid] || 0) + 1;
      const f = FLOWERS.find((x) => x.id === fid);
      if (f) {
        pulledObjs.push(f);
        retailTotal += f.cost;
      }
    }
    Audio.playSuccessChime();
    renderMarket();
    autoSaveNow();
    if (state.mode === 'studio') renderFlowerTray();

    // 展开 4 枝依次绽放仪式条，直观展示每枝 3D 粘土花与立省贝壳！
    const revBox = $('mkt-blindbox-reveal');
    const revCards = $('mbbr-cards');
    const revSum = $('mbbr-summary');
    if (revBox && revCards && revSum) {
      const saved = Math.max(0, retailTotal - bbMeta.price);
      revSum.textContent = `开篮大吉！市价 ${retailTotal} 贝壳 → 实付 ${bbMeta.price} 贝壳${saved > 0 ? `（立省 ${saved} 贝壳！）` : ''}`;
      revCards.innerHTML = '';
      pulledObjs.forEach((f, idx) => {
        const el = document.createElement('div');
        el.className = 'mbbr-card';
        el.style.animationDelay = `${idx * 95}ms`;
        el.innerHTML = `
          <img src="${f.img}" alt="${f.name}" />
          <strong>${f.name}</strong>
          <small>+1 枝 · 值 ${f.cost} 贝壳</small>
        `;
        revCards.appendChild(el);
      });
      revBox.classList.remove('hidden');
    }
    showToast(`拆开晨露盲盒花篮！开出【${pulledObjs.map((x) => x.name).join('、')}】共 4 枝绒花`);
  }

  function openMarket() {
    setTownDrawerOpen(false);
    setAAASpeaker(null);
    resetStudioLoupe();
    closeCraftDrawer();
    hideGrandmaToolNote();
    playBookOpenSfx();
    renderMarket();
    hideTownScenes();
    elLobby.classList.add('hidden');
    elStudio.classList.add('hidden');
    if (workbench && typeof workbench.setLiveAnimation === 'function') workbench.setLiveAnimation(false);
    const mv = $('market-view');
    if (mv) mv.classList.remove('hidden');
    setAAAScene('market');
  }

  // ============ 高清 1080×1350 毛绒瓶花明信片合成器（含手写花语签 + 立体彩色/星空限定火漆封蜡印章！） ============
  const WAX_PALETTES = {
    burgundy: { outer: '#8c2a36', mid: '#b53f4e', rim: '#dfa3ab', text: '#fff0eb' },
    gold: { outer: '#a87826', mid: '#d8aa52', rim: '#fae4b0', text: '#4a2e0a' },
    sage: { outer: '#4c6e52', mid: '#729877', rim: '#c4dfc8', text: '#f6fcf7' },
    rose: { outer: '#a85a68', mid: '#d68592', rim: '#f7cfd6', text: '#fff5f7' },
    starlight: { outer: '#24365c', mid: '#3b568a', rim: '#f6dc93', text: '#fff5cc' },
    sakura: { outer: '#c96f89', mid: '#eb9eb3', rim: '#fae2a8', text: '#fff9f2' }
  };

  function composeFairyPostcard(bouquetUrl, evalRes, custName, vesselName, blessing = '', waxKey = 'burgundy', combos = []) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const W = 1080;
        const H = 1350;
        const c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        const ctx = c.getContext('2d');

        // 温暖奶油手工纸底色
        ctx.fillStyle = '#fcf6ea';
        ctx.fillRect(0, 0, W, H);

        // 细微柔和纸质颗粒
        for (let i = 0; i < 1600; i++) {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(170,136,92,0.035)' : 'rgba(255,255,255,0.08)';
          ctx.fillRect((i * 173) % W, (i * 293) % H, 2, 2);
        }

        // 香槟金复古外框（拥有鎏金火漆盒升级为双线烫金画框！）
        ctx.strokeStyle = hasLuxuryWax() ? 'rgba(214, 162, 68, 0.85)' : 'rgba(202, 158, 92, 0.58)';
        ctx.lineWidth = hasLuxuryWax() ? 4 : 3;
        ctx.strokeRect(32, 32, W - 64, H - 64);
        if (hasLuxuryWax()) {
          ctx.strokeStyle = 'rgba(214, 162, 68, 0.48)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(42, 42, W - 84, H - 84);
        }

        // 主画面：960×930 高清粘土瓶花实景
        const pad = 60;
        const picW = W - pad * 2;
        const picH = 920;
        ctx.save();
        ctx.shadowColor = 'rgba(64, 42, 18, 0.18)';
        ctx.shadowBlur = 18;
        ctx.drawImage(img, pad, pad, picW, picH);
        ctx.restore();

        ctx.strokeStyle = 'rgba(202, 158, 92, 0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(pad, pad, picW, picH);

        // 底部童话手账题字与花语祝福区
        const textY = pad + picH + 62;
        ctx.fillStyle = '#433226';
        ctx.font = '700 36px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText(`多灵球的花店 · ${evalRes.title}`, pad, textY);

        if (blessing) {
          ctx.fillStyle = '#995c26';
          ctx.font = 'italic 600 24px "PingFang SC", "Songti SC", "Microsoft YaHei", sans-serif';
          ctx.fillText(`“${blessing}”`, pad, textY + 42);
        }

        ctx.fillStyle = '#7d6856';
        ctx.font = '500 22px "PingFang SC", "Microsoft YaHei", sans-serif';
        const comboStamp = Array.isArray(combos) && combos.length
          ? `  |  ✦ 花语「${combos[0].name}」`
          : '';
        ctx.fillText(`赠予 ${custName}  |  ${vesselName}${comboStamp}`, pad, textY + (blessing ? 80 : 48));

        // 5 枚童话莫兰迪粘土色卡圆点
        evalRes.swatches.forEach((hex, idx) => {
          const cx = pad + 20 + idx * 54;
          const cy = textY + (blessing ? 132 : 114);
          ctx.fillStyle = hex;
          ctx.beginPath();
          ctx.arc(cx, cy, 17, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(90, 68, 44, 0.22)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        });

        // 右下角立体手工火漆封蜡印章（有机波浪蜡边 + 内凹浮雕环 + 多灵球的花店篆字）
        const wax = WAX_PALETTES[waxKey] || WAX_PALETTES.burgundy;
        const sx = W - pad - 64;
        const sy = textY + 86;

        ctx.save();
        ctx.shadowColor = 'rgba(54, 28, 12, 0.30)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 5;
        ctx.fillStyle = wax.outer;
        ctx.beginPath();
        for (let a = 0; a < 36; a++) {
          const ang = (a / 36) * Math.PI * 2;
          const r = 56 + Math.sin(a * 3.2) * 3.5 + Math.cos(a * 5.0) * 2.0;
          const px = sx + Math.cos(ang) * r;
          const py = sy + Math.sin(ang) * r;
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        const wg = ctx.createRadialGradient(sx - 14, sy - 14, 6, sx, sy, 48);
        wg.addColorStop(0, wax.rim);
        wg.addColorStop(0.35, wax.mid);
        wg.addColorStop(1, wax.outer);
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.arc(sx, sy, 45, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = wax.rim;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(sx, sy, 37, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = wax.text;
        ctx.font = '700 20px "PingFang SC", "Songti SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('暖灯', sx, sy - 5);
        ctx.fillText('花房', sx, sy + 22);

        resolve(c.toDataURL('image/png'));
      };
      img.src = bouquetUrl;
    });
  }

  // 按需打开「手写花语签 + 火漆封蜡」定制明信片弹窗（自由创作模式直通；故事模式改为交付后可选，绝不打断主节奏！）
  function openSealModal(forExistingWork = false) {
    if (!forExistingWork && workbench.stems.length < 2) {
      showToast('至少插入 2 枝童话鲜花再交付吧！');
      return;
    }
    state.sealingExisting = !!forExistingWork;
    const ord = forExistingWork
      ? (state.lastDeliveryCtx && state.lastDeliveryCtx.ord)
      : (!state.sandboxMode ? state.currentOrder : null);
    const hint = (ord && ord.sealHint) ? ord.sealHint : '愿今日微风温柔待你';
    const input = $('seal-blessing-input');
    if (input) input.value = hint;
    const firstChip = document.querySelector('#blessing-chips .bl-chip');
    if (firstChip) {
      firstChip.setAttribute('data-msg', hint);
      firstChip.textContent = hint;
      document.querySelectorAll('#blessing-chips .bl-chip').forEach((b) => b.classList.toggle('active', b === firstChip));
    }
    const stampLbl = $('stamp-seal-label');
    if (stampLbl) stampLbl.textContent = forExistingWork ? '盖上火漆，生成高清明信片与海报' : '盖上暖灯火漆印章，生成明信片';
    $('seal-modal').classList.remove('hidden');
  }

  // 主流程点击「完成交付」：神秘悬赏模式走破译验算，故事营业模式零打断回柜台递花，自由创作模式直通明信片定制
  function onDeliverButtonClick() {
    if (workbench.stems.length < 2) {
      showToast('至少插入 2 枝童话鲜花再交付吧！');
      return;
    }
    if (state.mysteryMode) {
      if (!window.ClayMystery || typeof window.ClayMystery.evaluateSubmission !== 'function') {
        cancelMysteryMode(true);
        return;
      }
      const coinsBefore = state.coins;
      const res = window.ClayMystery.evaluateSubmission(
        workbench.stems,
        workbench.vesselId,
        workbench.activeMist,
        workbench.ribbonColor
      );
      if (res && res.passed) {
        Audio.playSuccessChime();
        const bounty = Number(res.rewardCoins) || 0;
        if (state.coins === coinsBefore && bounty > 0) {
          state.coins += bounty;
          state.dayEarned += bounty;
          spawnFlyingCoins(bounty);
        }
        workbench.clearBouquet();
        clearUndoHistory();
        state.mysteryMode = false;
        state.activeMysteryPuzzle = null;
        const delivLbl = $('deliver-btn-label');
        if (delivLbl) delivLbl.textContent = '完成交付';
        syncMysteryStudioUI();
        backToLobby(true);
        updateTopHud();
        autoSaveNow();
        const seedTxt = res.rewardSeedName ? ` · 获赠【${res.rewardSeedName}】+1` : '';
        const mistTxt = res.matchedMist ? ' · 香气共鸣加赏' : '';
        showToast(res.feedback || `神秘悬赏【${res.title || '花语谜题'}】破译成功！+${bounty} 贝壳${seedTxt}${mistTxt}`);
      } else {
        Audio.playUiClick();
        showToast((res && res.feedback) || '还差一味关键花材……再细读一次信上的花语线索吧！');
      }
      return;
    }
    if (state.sandboxMode) {
      openSealModal(false);
    } else {
      window.admireBouquet(workbench,handleDirectCounterDelivery,openCollectModal);
    }
  }

  // ============ 故事/营业模式：零打断一镜回柜台当面递花 + 实体飞金币 + 原地暖心反馈！ ============
  function describeWork(stems){
    if(new Set(stems.map(s=>s.flowerId)).size===1)return '同一种花，也有自己的节奏';
    const span=k=>Math.max(...stems.map(s=>s[k]||0))-Math.min(...stems.map(s=>s[k]||0));
    if(span('heightScale')>.16)return '高低错落，像风吹过花园';
    if(span('angle')>.4)return '花枝舒展开了，留白很轻盈';
    return '花朵紧紧相依，像一个拥抱'
  }
  async function handleDirectCounterDelivery(spatial=false,photo=null) {
    const ord = state.currentOrder;
    const cust = CUSTOMERS[ord.customerId];
    const style=describeWork(workbench.stems);
    const prelimEval = evaluateBouquet(workbench.stems, workbench.vesselId, ord, state.unlockedVessels);

    if (document.getElementById('checkout').open) return;
    const preview = computeBouquetEconomics(workbench.stems, workbench.vesselId, ord, {
      effectiveStreak: prelimEval.grade === 'S' ? (state.sStreak || 0) + 1 : 0
    });
    const counterPng = photo||workbench.captureCounterBouquetPng(520);
    $('payFlowers').src=counterPng;
    if (!spatial && !await window.shellCheckout.scan(cust, preview, settings.muted)) return;
    state.totalDelivered = (state.totalDelivered || 0) + 1;
    if (prelimEval.grade === 'S') {
      state.sStreak = (state.sStreak || 0) + 1;
      state.bestStreak = Math.max(state.bestStreak || 0, state.sStreak);
    } else {
      state.sStreak = 0;
    }
    saveStreak();
    const streakComp = (state.sStreak >= 2 && typeof getStreakCompliment === 'function')
      ? getStreakCompliment(state.sStreak)
      : null;

    const econ = computeBouquetEconomics(workbench.stems, workbench.vesselId, ord, { effectiveStreak: state.sStreak });
    const {
      vObj, evalRes, hasShowcase, weather, hitWeatherTrend, bondRate,
      askBonus, ksBonus, mistMatch, twistBonus,
      combos, comboBonus,
      streakBonusRate, streakBonusPay,
      flowerCost, basePay, tipPay: baseTipPay, totalEarn: baseTotalEarn
    } = econ;
    if (Array.isArray(combos) && combos.length) {
      let changed = false;
      combos.forEach((c) => {
        if (!state.discoveredCombos.includes(c.id)) {
          state.discoveredCombos.push(c.id);
          changed = true;
        }
      });
      if (changed) saveDiscoveredCombos();
    }

    // v6 居民好感度羁绊 + 干花手作附赠礼 + Lv.3 挚友额外赠花种
    let dryGift = null;
    if (window.ClayDryCraft && typeof window.ClayDryCraft.hasPendingDeliveryGift === 'function' && window.ClayDryCraft.hasPendingDeliveryGift()) {
      dryGift = typeof window.ClayDryCraft.consumeDeliveryGift === 'function'
        ? window.ClayDryCraft.consumeDeliveryGift()
        : null;
    }
    const dryGiftCoins = (dryGift && Number.isFinite(Number(dryGift.bonusCoins))) ? Number(dryGift.bonusCoins) : 0;
    const dryGiftBond = (dryGift && Number.isFinite(Number(dryGift.bondGain))) ? Number(dryGift.bondGain) : 0;
    const totalEarn = baseTotalEarn + dryGiftCoins;
    const tipPay = baseTipPay + dryGiftCoins;
    const netProfit = totalEarn - flowerCost;

    let bestFriendSeedName = '';
    if (window.ClayBonds && ord && ord.customerId) {
      const bondPoints = (evalRes.grade === 'S' ? 18 : 10) + (state.askedCurrentOrder ? 8 : 0) + dryGiftBond;
      let bondAfter = null;
      if (typeof window.ClayBonds.addBond === 'function') {
        const bondRes = window.ClayBonds.addBond(ord.customerId, bondPoints, 'delivery');
        bondAfter = bondRes && bondRes.bond ? bondRes.bond : null;
      }
      if (!bondAfter && typeof window.ClayBonds.getBond === 'function') {
        bondAfter = window.ClayBonds.getBond(ord.customerId);
      }
      if (bondAfter && bondAfter.level >= 3 && bondAfter.favSeedId) {
        if (!state.planterSeeds) state.planterSeeds = createFreshSeeds();
        state.planterSeeds[bondAfter.favSeedId] = (state.planterSeeds[bondAfter.favSeedId] || 0) + 1;
        const seedMeta = Array.isArray(PLANTER_SEEDS) ? PLANTER_SEEDS.find((s) => s.id === bondAfter.favSeedId) : null;
        bestFriendSeedName = seedMeta ? seedMeta.name : bondAfter.favSeedId;
      }
      if (typeof window.ClayBonds.renderLobbyBondPill === 'function') {
        window.ClayBonds.renderLobbyBondPill(ord.customerId);
      }
    }

    // 首次治愈该居民时，获赠其专属「🎁 居民以物易物柜台纪念信物」并实景摆上贝壳柜台！
    let newlyGiftedKeepsake = null;
    if (KEEPSAKES && KEEPSAKES[ord.customerId] && !state.ownedKeepsakes.includes(ord.customerId)) {
      state.ownedKeepsakes.push(ord.customerId);
      saveKeepsakes();
      newlyGiftedKeepsake = KEEPSAKES[ord.customerId];
    }

    const coinsBeforeDelivery = state.coins;
    FlowerBooks.sale(state,workbench.stems);
    state.coins += totalEarn;
    state.dayEarned += totalEarn;
    state.salesBook=ledger(state);
    state.salesBook.net+=netProfit;
    state.salesBook.lifetimeNet+=netProfit;
    state.salesBook.gross+=totalEarn;
    ShopLook.showSales(salesRows(state));
    hudDisplayedCoins = coinsBeforeDelivery;
    state.business.closing=lastOrderToday();
    state.business.advance=!state.business.closing;
    const visits=state.business.visits ||= {};
    const oldVisit=visits[ord.customerId];
    visits[ord.customerId]={count:(oldVisit?.count||0)+1,flower:FLOWERS.find(f=>f.id===workbench.stems[0]?.flowerId)?.name||'花'};
    autoSaveNow();
    if(!spatial)await window.shellCheckout.receipt(totalEarn, flowerCost, tipPay, state.dayEarned, salesRows(state), state.salesBook.lifetimeNet);

    // 静默留存透明柜台花束与作品集记录（玩家随时可按需补盖火漆做明信片或发朋友圈！）
    resetStudioLoupe();
    const bouquetUrl = photo||workbench.captureBouquetDataUrl(960);

    const defaultBlessing = ord.sealHint || '愿今日微风温柔待你';
    let postcardUrl=bouquetUrl,thumbUrl=counterPng;
    try{
      postcardUrl=await composeFairyPostcard(bouquetUrl,evalRes,cust.name,vObj.name,defaultBlessing,state.selectedWax,combos);
      thumbUrl=await makePersistThumb(postcardUrl);
    }catch{showToast('已收款，明信片暂用花束原图')}
    state.lastPostcardDataUrl = postcardUrl;

    const workId = 'wk_' + Date.now();
    state.lastSavedWorkId = workId;
    state.lastDeliveryCtx = { bouquetUrl, evalRes, custName: cust.name, vesselName: vObj.name, ord, basePay, tipPay, totalEarn, combos };
    state.album.unshift({
      id: workId, spatial:spatial||undefined,
      postcardUrl: thumbUrl,
      showcasePng: counterPng,
      custName: cust.name,
      vesselName: vObj.name,
      grade: evalRes.grade,
      total: evalRes.total,
      title: evalRes.title,
      blessing: defaultBlessing,
      waxKey: state.selectedWax,
      favorite: false,
      createdAt: formatDateShort(),
      recipe: workbench.getSnapshot()
    });
    savePortfolio();

    // 点亮蜜桃湾心灯并解锁居民手写回信
    let unlockedNewLetter = false;
    if (!state.freeMode && ord.id && ord.letterBody) {
      if (!state.completedStoryIds.includes(ord.id)) {
        state.completedStoryIds.push(ord.id);
        state.unreadLetters++;
        saveStoryProgress();
        unlockedNewLetter = true;
      }
    }

    // 清空花台并丝滑抬镜头回到第一人称实木柜台前厅（先就位底景，待火漆仪式后绽放当面交付反馈！）
    workbench.clearBouquet();
    if (typeof workbench.setHarmonyLevel === 'function') workbench.setHarmonyLevel(0, '');
    clearUndoHistory();
    state.mode = 'lobby';
    if (workbench && typeof workbench.setLiveAnimation === 'function') {
      workbench.setLiveAnimation(false);
    }
    elStudio.classList.add('hidden');
    elLobby.classList.remove('hidden');
    setAAAScene('lobby');

    state.business.closing=lastOrderToday();
    state.business.advance=!state.business.closing;
    if (typeof window._unlockPlanterAfterOrder === 'function') window._unlockPlanterAfterOrder();
    checkAllAchievements();
    autoSaveNow();

    let deliveryProceeded = false;
    const proceed = () => {
      if (deliveryProceeded) return;
      deliveryProceeded = true;

      // 把完成的花束「咚」摆上眼前阳光贝壳柜台正中，居民当面开心连跳 + 飞金币入袋 + 温柔鞠躬欣赏花束！
      elCounterBouquetImg.src = counterPng;
      elCounterBouquet.classList.remove('hidden');
      resetNpcClasses();
      elNpcStage.classList.remove('hidden');
      void elNpcStage.offsetWidth;
      elNpcStage.classList.add('happy');
      spawnHappyHearts();
      showNpcEmote('sparkle', evalRes.total >= 88 ? '太治愈啦！好喜欢！' : '谢谢花艺师！', 2800);
      spawnFlyingCoins(totalEarn);
      if (window.ClayAAARenderer && typeof window.ClayAAARenderer.burstPetals === 'function') {
        window.ClayAAARenderer.burstPetals(0.5, 0.48, evalRes.grade === 'S' ? 28 : 16, evalRes.grade === 'S' ? 'gold' : 'celebrate');
      }
      if (window.NpcActor) {
        window.NpcActor.setCharacter('lobby', (cust && cust.walkStyle) || 'brisk');
        setTimeout(() => {
          elNpcStage.classList.remove('happy');
          if (window.NpcActor) window.NpcActor.triggerGesture('lobby', 'delight_admire');
        }, 1280);
      }

      if (newlyGiftedKeepsake && Audio.playKeepsakeGift) {
        Audio.playKeepsakeGift();
      } else {
        Audio.playSuccessChime();
      }
      if (state.sStreak >= 2 && Audio && typeof Audio.playStreakChime === 'function') {
        const sc = state.sStreak;
        setTimeout(() => Audio.playStreakChime(sc), 260);
      }
      markPractice(3);
      updateTopHud();
      if (state.sStreak >= 2) {
        const sb = $('streak-badge');
        if (sb) {
          sb.classList.remove('streak-pop');
          void sb.offsetWidth;
          sb.classList.add('streak-pop');
        }
      }

      // 原地把右侧绘本对话牌切换为「当面交付反馈视图」，同时收起心愿便签
      if (elOrderSlip) elOrderSlip.classList.add('hidden');
      elSpeechPanel.classList.remove('hidden');
      $('speech-order-body').classList.add('hidden');
      $('speech-delivery-body').classList.remove('hidden');

      $('deliv-grade').textContent = '✿';
      $('deliv-title').textContent = style;
      $('deliv-sub-scores').textContent = `心意 ${evalRes.intent}/40 · 层次 ${evalRes.comp}/35 · 色彩 ${evalRes.harmony}/25`;
      $('deliv-reply').textContent = evalRes.total >= 80 ? ord.replyHigh : ord.replyMid;
      $('deliv-coin-pill').innerHTML = `${ic('shell', 'clay-ic-xs')} <span>实收 +${totalEarn} 贝壳</span>`;
      const profitPill = $('deliv-profit-pill');
      if (profitPill) {
        profitPill.innerHTML = `${ic('leaf', 'clay-ic-xs')} <span>花材成本 ${flowerCost} · 净赚 ${netProfit >= 0 ? '+' : ''}${netProfit}</span>`;
        profitPill.classList.remove('hidden');
      }
      const bonusTags = [];
      if (dryGift) bonusTags.push(`手作附赠·${dryGift.name}+${dryGiftCoins}`);
      if (bestFriendSeedName) bonusTags.push(`挚友赠种·${bestFriendSeedName}+1`);
      if (bondRate > 0) bonusTags.push(`羁绊预算+${Math.round(bondRate * 100)}%`);
      if (askBonus > 0) bonusTags.push(`知心+${askBonus}`);
      if (mistMatch) bonusTags.push('香气共鸣+20');
      if (comboBonus > 0 && Array.isArray(combos) && combos.length) {
        bonusTags.push(`花语·${combos.map((c) => c.name).join('/')}+${comboBonus}`);
      }
      if (twistBonus > 0) bonusTags.push(`探头加戏+${twistBonus}`);
      if (streakBonusPay > 0) bonusTags.push(`暖灯连胜×${state.sStreak} +${Math.round(streakBonusRate * 100)}%(+${streakBonusPay})`);
      if (hitWeatherTrend) bonusTags.push(`${weather.label}加成`);
      if (ksBonus.flatBonus > 0 || ksBonus.tipRateBonus > 0 || ksBonus.priceRateBonus > 0) bonusTags.push('柜台信物魔力');
      if (hasShowcase) bonusTags.push('展台+10%');
      state.activeTwist = null;
      $('studio-twist-card').classList.add('hidden');
      $('deliv-tip-pill').innerHTML = bonusTags.length
        ? `${ic('sparkle', 'clay-ic-xs')} <span>含心意加赏 +${tipPay} 贝壳（${bonusTags.join(' · ')}）</span>`
        : `${ic('sparkle', 'clay-ic-xs')} <span>含美学心意 +${tipPay} 贝壳</span>`;

      const streakPill = $('deliv-streak-pill');
      if (streakPill) {
        if (state.sStreak >= 2) {
          const compText = streakComp && streakComp.text
            ? streakComp.text
            : `连续 ${state.sStreak} 束 S 级花束！暖灯光晕越发温柔`;
          const compTitle = streakComp && streakComp.title ? `${streakComp.title} · ` : '';
          streakPill.innerHTML = `${ic((streakComp && streakComp.iconKey) || 'sparkle', 'clay-ic-xs')} <span>暖灯连胜×${state.sStreak}（${compTitle}${compText}）</span>`;
          streakPill.classList.remove('hidden');
        } else {
          streakPill.classList.add('hidden');
        }
      }

      const ksPill = $('deliv-keepsake-pill');
      if (ksPill) {
        if (newlyGiftedKeepsake) {
          ksPill.innerHTML = `${ic(newlyGiftedKeepsake.iconKey || 'ribbon', 'clay-ic-xs')} <span>获赠柜台信物：${newlyGiftedKeepsake.name}（已摆上柜台）</span>`;
          ksPill.classList.remove('hidden');
        } else {
          ksPill.classList.add('hidden');
        }
      }

      const letterBtn = $('btn-deliv-open-letter');
      if (letterBtn) {
        if (!state.freeMode && ord.letterTitle) {
          letterBtn.innerHTML = unlockedNewLetter
            ? `${ic('mail', 'clay-ic-xs')} <span>新回信：${ord.letterTitle.split('·').pop().trim()} →</span>`
            : `${ic('mail', 'clay-ic-xs')} <span>查看回信手账 →</span>`;
          letterBtn.classList.remove('hidden');
        } else {
          letterBtn.classList.add('hidden');
        }
      }

      const starLbl = $('deliv-star-label');
      if (starLbl) starLbl.textContent = '摆上柜台精选';

      const dayObj = DAYS_SCHEDULE[state.dayIndex];
      const isLastOfDay = lastOrderToday();
      const nextLbl = $('deliv-next-label');
      if (nextLbl) {
        nextLbl.textContent = isLastOfDay
          ? '今日打烊'
          : '下一位顾客';
      }

      notifyOnboard('delivered', { grade: evalRes.grade, sStreak: state.sStreak });
    };

    const comboLabel = Array.isArray(combos) && combos.length ? combos.map((c) => c.name).join(' · ') : '';
    if (
      window.ClayAAACeremony &&
      typeof window.ClayAAACeremony.isEnabled === 'function' &&
      window.ClayAAACeremony.isEnabled() &&
      typeof window.ClayAAACeremony.playDeliveryShowcase === 'function'
    ) {
      if (elOrderSlip) elOrderSlip.classList.add('hidden');
      elSpeechPanel.classList.add('hidden');
      elCounterBouquetImg.src=counterPng;
      elCounterBouquet.classList.remove('hidden');
      window.ClayAAACeremony.playDeliveryShowcase({
        grade: evalRes.grade,
        totalScore: evalRes.total,
        scoreMeaning: evalRes.intent,
        scoreLayer: evalRes.comp,
        scoreColor: evalRes.harmony,
        title: evalRes.title,
        customerName: cust.name,
        customerImg: cust.img,
        bouquetDataUrl: counterPng || bouquetUrl,
        comboName: comboLabel,
        profit: netProfit,
        coins: totalEarn,
        streakCount: state.sStreak || 0
      }, proceed);
    } else {
      proceed();
    }
  }

  // ============ 按需定制火漆明信片 / 自由创作出图 ============
  async function handleDeliver(blessing = '', waxKey = 'burgundy') {
    $('seal-modal').classList.add('hidden');

    // 模式 A：故事交付后按需补盖火漆制作明信片 / 发朋友圈（绝不重复扣花材或重复加钱！）
    if (state.sealingExisting && state.lastDeliveryCtx) {
      state.sealingExisting = false;
      const ctx = state.lastDeliveryCtx;
      const postcardUrl = await composeFairyPostcard(ctx.bouquetUrl, ctx.evalRes, ctx.custName, ctx.vesselName, blessing, waxKey, ctx.combos || []);
      const thumbUrl = await makePersistThumb(postcardUrl);
      state.lastPostcardDataUrl = postcardUrl;
      const saved = state.album.find((x) => x.id === state.lastSavedWorkId);
      if (saved) {
        saved.postcardUrl = thumbUrl;
        saved.blessing = blessing;
        saved.waxKey = waxKey;
        savePortfolio();
      }

      $('res-postcard-img').src = postcardUrl;
      $('res-title').textContent = ctx.evalRes.title;
      $('res-who').textContent = `${ctx.custName} · 评分 ${ctx.evalRes.total}`;
      $('res-grade').textContent = ctx.evalRes.grade;
      $('res-reply').textContent = ctx.evalRes.total >= 80 ? ctx.ord.replyHigh : ctx.ord.replyMid;
      $('sc-intent').textContent = `${ctx.evalRes.intent}/40`;
      $('sc-comp').textContent = `${ctx.evalRes.comp}/35`;
      $('sc-harmony').textContent = `${ctx.evalRes.harmony}/25`;
      $('res-notes').textContent = ctx.evalRes.notes.length ? '花艺评语：' + ctx.evalRes.notes.join(' · ') : '';
      $('earn-base').textContent = `+${ctx.basePay} 贝壳`;
      $('earn-tip').textContent = `+${ctx.tipPay} 贝壳`;
      $('earn-total').textContent = `+${ctx.totalEarn} 贝壳`;

      const lt = $('res-letter-teaser');
      if (lt && ctx.ord && ctx.ord.letterTitle && !state.freeMode) {
        $('res-letter-text').textContent = `已点亮镇灯 (${state.completedStoryIds.length}/14)！查看【${ctx.ord.letterTitle}】→`;
        lt.classList.remove('hidden');
      } else if (lt) {
        lt.classList.add('hidden');
      }
      $('btn-next-step').textContent = '返回柜台继续营业';
      $('result-modal').classList.remove('hidden');
      return;
    }

    // 模式 B：自由创作室直接生成专属明信片并珍藏
    if (workbench.stems.length < 2) {
      showToast('至少插入 2 枝童话鲜花再生成明信片吧！');
      return;
    }

    const ord = {
      customerId: 'martha',
      budget: 0,
      wantVessel: null,
      wantFlowers: [],
      minStems: 2, maxStems: 9,
      replyHigh: '“这束纯粹出自你灵感的自由创作太美了！已为你珍藏进暖灯作品集。”',
      replyMid: '“温柔又松弛的自由创作，每一枝花都藏着好心情。”'
    };
    const cust = { name: '自由灵感藏品' };
    const vObj = getContainerById(workbench.vesselId);
    const evalRes = evaluateBouquet(workbench.stems, workbench.vesselId, ord, state.unlockedVessels);

    const bouquetUrl = workbench.captureBouquetDataUrl(960);
    const counterPng = workbench.captureCounterBouquetPng(340);
    const freeCombos = typeof detectFloralCombos === 'function' ? detectFloralCombos(workbench.stems) : [];
    const postcardUrl = await composeFairyPostcard(bouquetUrl, evalRes, cust.name, vObj.name, blessing, waxKey, freeCombos);
    const thumbUrl = await makePersistThumb(postcardUrl);
    state.lastPostcardDataUrl = postcardUrl;

    const workId = 'wk_' + Date.now();
    state.lastSavedWorkId = workId;
    state.album.unshift({
      id: workId,
      postcardUrl: thumbUrl,
      showcasePng: counterPng,
      custName: cust.name,
      vesselName: vObj.name,
      grade: evalRes.grade,
      total: evalRes.total,
      title: evalRes.title,
      blessing,
      waxKey,
      favorite: true,
      createdAt: formatDateShort(),
      recipe: workbench.getSnapshot()
    });
    savePortfolio();

    const starLbl = $('star-latest-label');
    if (starLbl) starLbl.textContent = '已入精选集';

    Audio.playSuccessChime();
    markPractice(3);
    updateTopHud();

    $('res-postcard-img').src = postcardUrl;
    $('res-title').textContent = evalRes.title;
    $('res-who').textContent = `${cust.name} · 评分 ${evalRes.total}`;
    $('res-grade').textContent = evalRes.grade;
    $('res-reply').textContent = evalRes.total >= 80 ? ord.replyHigh : ord.replyMid;
    $('sc-intent').textContent = `${evalRes.intent}/40`;
    $('sc-comp').textContent = `${evalRes.comp}/35`;
    $('sc-harmony').textContent = `${evalRes.harmony}/25`;
    $('res-notes').textContent = evalRes.notes.length ? '花艺评语：' + evalRes.notes.join(' · ') : '';
    $('earn-base').textContent = '自由创作';
    $('earn-tip').textContent = '已收录手账';
    $('earn-total').textContent = '已珍藏';
    const lt = $('res-letter-teaser');
    if (lt) lt.classList.add('hidden');
    $('btn-next-step').textContent = '继续自由创作下一束';
    $('result-modal').classList.remove('hidden');
  }

  function advanceAfterDelivery() {
    $('result-modal').classList.add('hidden');
    if (state.sandboxMode) {
      // 自由创作模式：留在插花台继续创作，并退回花材方便无限畅玩！
      workbench.stems.forEach((s) => {
        state.stock[s.flowerId] = (state.stock[s.flowerId] || 0) + 1;
      });
      workbench.clearBouquet();
      clearUndoHistory();
      renderFlowerTray();
      updateStudioCount();
      return;
    }

    // 如果是从柜台按需打开的明信片预览，点返回只需关掉弹窗留在柜台，不打断操作
    if ($('speech-delivery-body') && !$('speech-delivery-body').classList.contains('hidden') && state.mode === 'lobby') {
      return;
    }
    proceedNextCustomerFromCounter();
  }

  function proceedNextCustomerFromCounter() {
    if(isNpcWalking)return;
    notifyOnboard('next_customer');
    $('result-modal').classList.add('hidden');
    $('speech-delivery-body').classList.add('hidden');
    $('speech-order-body').classList.remove('hidden');

    exitCustomerThen(()=>{
      if(lastOrderToday()){showClosingBill();return}
      state.business.advance=false;
      state.orderIndex++;state.currentOrder=null;
      presentCurrentCustomer(true);autoSaveNow();
    });
  }

  function lastOrderToday(){
    return state.freeMode?FlowerBooks.book(state).orders>=2:state.orderIndex+1>=DAYS_SCHEDULE[state.dayIndex].orders.length;
  }
  function shopFittings(b,bill){
    const shop=$('shelf-shop');
    const items=[['shears','珍珠花剪',160],['silk','金边丝带',220],['light','星月夜灯',380]];
    const owned=b.fittings ||= {};
    shop.replaceChildren();
    for(const [key,name,cost] of items){
      const btn=document.createElement('button');btn.type='button';
      const have=key in owned;
      btn.textContent=name+' · '+(have?(owned[key]?'已摆放':'摆上'):(cost+' 贝壳'));
      btn.disabled=!have&&bill.balance<cost;
      btn.setAttribute('aria-pressed',String(!!owned[key]));
      btn.onclick=()=>{
        if(!b.closing)return;
        if(key in owned)owned[key]=!owned[key];
        else{
          if(FlowerBooks.bill(state,FLOWERS).balance<cost)return;
          state.coins-=cost;b.decorToday=(b.decorToday||0)+cost;
          b.decorSpent=(b.decorSpent||0)+cost;owned[key]=true;
        }
        Audio.playCoin();showClosingBill();updateTopHud();
      };
      shop.append(btn)
    }
    $('decor-paid').textContent='已预留补货和摊位费 · 今日布置 '+(b.decorToday||0)+' 贝壳';
  }
  function showClosingBill(){
    const b=FlowerBooks.book(state),a=FlowerBooks.bill(state,FLOWERS);
    b.closing=true;b.advance=false;shopFittings(b,a);
    $('de-kicker').textContent='第 '+b.day+' 天 · 已完成 '+(b.orders||state.orderIndex+1)+' 单';
    $('de-title').textContent='打烊结算';
    $('de-desc').textContent='按缺口补花，每七天付一次摊位费。';
    $('de-earned').textContent=state.dayEarned+' 贝壳';
    $('de-coins').textContent=(a.net>0?'+':'')+a.net+' 贝壳';
    $('de-album').textContent=a.used+' 枝';
    $('bill-qty').textContent='补货 '+a.qty+' 枝';
    $('bill-cost').textContent='−'+a.cost+' 贝壳';
    $('bill-rent').textContent=a.rent?'本周摊位费':'摊位费 · 第 '+(b.day+7-b.day%7)+' 天付 100';
    $('bill-rent-cost').textContent=a.rent?'−100 贝壳':'今日免付';
    $('bill-credit').textContent=(b.debt?'上次欠款 '+b.debt+' 贝壳  ':'')+(a.debt?'余额不足，余款 '+a.debt+' 贝壳下次付':'');
    $('bill-balance').textContent=a.balance+' 贝壳';
    $('bill-more').open=false;
    $('bill-list').replaceChildren(...a.rows.filter(r=>r.qty||r.used||r.annual).map(r=>{
      const row=document.createElement('div');row.textContent=r.name+'　今日 '+r.used+' 枝 · 补 '+r.qty+' 枝 · 今年 '+r.annual+' 枝';return row;
    }));
    $('bill-year').textContent='今日已付花款 '+(b.paidToday||0)+' · 剪损 '+(b.loss||0)+' 枝（全年 '+(b.yearLoss||0)+' 枝）。'+(b.emergencyQty?'含临时进货 '+b.emergencyQty+' 枝。':'')+'今年共用 '+b.yearUsed+' 枝，含本次共进货 '+(b.yearBought+a.qty)+' 枝，花款 '+(b.yearSpent+a.cost)+' 贝壳，摊位费 '+(b.yearRent+a.rent)+' 贝壳';
    $('next-day-label').textContent='一键补货并结账 · '+Math.min(a.due,state.coins)+' 贝壳';
    $('btn-next-day').disabled=false;
    $('dayend-modal').classList.remove('hidden');autoSaveNow();
  }

  // ============ 随时在插花台「📌 收藏作品」到个人永久作品集 ============
  function openCollectModal() {
    if (!workbench || workbench.stems.length < 1) {
      showToast('先插至少 1 枝花再收藏作品吧！');
      return;
    }
    const vObj = getContainerById(workbench.vesselId);
    const defaultTitles = ['暖灯午后', '春日初恋', '童话花信', '微风与花', '晴窗小束', '奶油浪漫'];
    const suggest = defaultTitles[state.album.length % defaultTitles.length] + ' · ' + vObj.short;
    $('collect-name-input').value = suggest;
    $('collect-fav-input').checked = true;
    $('collect-modal').classList.remove('hidden');
    setTimeout(() => $('collect-name-input').focus(), 60);
  }

  async function confirmCollectWork() {
    if (!workbench || workbench.stems.length < 1) return;
    const customName = ($('collect-name-input').value || '').trim() || '我的童话花束';
    const isFav = $('collect-fav-input').checked;
    const vObj = getContainerById(workbench.vesselId);

    const evalRes = evaluateBouquet(workbench.stems, workbench.vesselId, {
      wantVessel: null, wantFlowers: [], minStems: 2, maxStems: 9
    }, state.unlockedVessels);
    evalRes.title = customName;

    const bouquetUrl = workbench.captureBouquetDataUrl(960);
    const showcasePng = workbench.captureCounterBouquetPng(340);
    const postcardUrl = await composeFairyPostcard(bouquetUrl, evalRes, '私人珍藏', vObj.name, '愿今日微风温柔待你', state.selectedWax);
    const thumbUrl = await makePersistThumb(postcardUrl);

    state.album.unshift({
      id: 'wk_' + Date.now(),
      postcardUrl: thumbUrl,
      showcasePng,
      custName: '私人珍藏',
      vesselName: vObj.name,
      grade: evalRes.grade,
      total: evalRes.total,
      title: customName,
      favorite: isFav,
      createdAt: formatDateShort(),
      recipe: workbench.getSnapshot()
    });
    savePortfolio();
    updateTopHud();
    $('collect-modal').classList.add('hidden');
    Audio.playSuccessChime();
    showToast(isFav
      ? `已收藏《${customName}》并摆上花房前厅阳光窗台展示`
      : `已将《${customName}》永久收藏到「我的作品集」`);
  }

  // 将作品集里的某幅收藏 1:1 还原摆回插花台继续微调！
  function loadWorkToWorkbench(item) {
    if (!item || !item.recipe || !workbench) return;
    if(!state.sandboxMode){
      const have={...state.stock};
      for(const s of workbench.stems)if(!s.isRescue)have[s.flowerId]=(have[s.flowerId]||0)+1;
      for(const s of item.recipe.stems)if(!have[s.flowerId]--)return showToast('花材不足，可在自由创作里摆回这件作品');
    }
    $('album-modal').classList.add('hidden');
    if (state.mode !== 'studio') {
      enterStudio();
      setTimeout(() => loadWorkToWorkbench(item), 320);
      return;
    }
    pushUndoState();
    // 退回当前台面上的花枝
    workbench.stems.forEach((s) => {
      state.stock[s.flowerId] = (state.stock[s.flowerId] || 0) + 1;
    });
    // 还原作品容器与所有花枝（库存不足时贴心自动补齐以便欣赏微调）
    const snap = item.recipe;
    const targetVessel = state.unlockedVessels.includes(snap.vesselId)
      ? snap.vesselId
      : (getContainerById(snap.vesselId).kind === 'wrap' ? 'kraft' : 'celadon');
    state.containerTab = getContainerById(targetVessel).kind;
    snap.stems.forEach((s) => {
      if ((state.stock[s.flowerId] || 0) <= 0) state.stock[s.flowerId] = 1;
      state.stock[s.flowerId]--;
    });
    workbench.restoreSnapshot({ ...snap, vesselId: targetVessel });
    Audio.playSuccessChime();
    renderVesselRail();
    renderFlowerTray();
    updateStudioCount();
    updateInspector(workbench.stems[workbench.stems.length - 1] || null);
    showToast(`已将作品《${item.title}》1:1 摆回插花台`);
  }

  // ============ 💬 微信 / 朋友圈专属 1080×1440 晒图海报合成与四端分享 ============
  function buildSharePoster(basePostcardUrl, workTitle) {
    return new Promise((resolve) => {
      const im = new Image();
      im.onload = () => {
        const W = 1080;
        const H = 1440;
        const c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        const ctx = c.getContext('2d');

        // 温暖奶杏纸底 + 顶部轻柔暖金条
        ctx.fillStyle = '#f8efe0';
        ctx.fillRect(0, 0, W, H);

        // 主明信片完整居中绘制（1080×1350 原比例放至 1030×1288）
        const pw = 1024;
        const ph = 1280;
        const px = (W - pw) * 0.5;
        const py = 26;
        ctx.save();
        ctx.shadowColor = 'rgba(64, 42, 18, 0.18)';
        ctx.shadowBlur = 22;
        ctx.drawImage(im, px, py, pw, ph);
        ctx.restore();

        // 底部朋友圈专属邀约落款条
        const fy = py + ph + 34;
        ctx.fillStyle = '#6f553c';
        ctx.font = '700 24px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✿ 多灵球的花店 · 蜜桃海边 ✿', W * 0.5, fy + 16);

        ctx.fillStyle = '#9a826b';
        ctx.font = '500 19px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText('亲手插一束会发光的童话鲜花，愿今日微风温柔待你', W * 0.5, fy + 52);

        resolve(c.toDataURL('image/png'));
      };
      im.onerror = () => resolve(basePostcardUrl);
      im.src = basePostcardUrl;
    });
  }

  async function openShareModal(workMeta, highResUrl) {
    const title = (workMeta && workMeta.title) || '童话暖灯花束';
    const grade = (workMeta && workMeta.grade) || 'S';
    const total = (workMeta && workMeta.total) || 96;
    const blessing = (workMeta && workMeta.blessing) || '愿今日微风温柔待你';
    const vesselName = (workMeta && workMeta.vesselName) || '童话花器';
    const srcUrl = highResUrl || (workMeta && workMeta.postcardUrl) || state.lastPostcardDataUrl;
    if (!srcUrl) {
      showToast('还没有可分享的作品海报哦');
      return;
    }

    const posterUrl = await buildSharePoster(srcUrl, title);
    state.currentShareDataUrl = posterUrl;
    state.currentShareTitle = title;

    const shareUrl = window.location.href.split('?')[0];
    const isLocal = location.protocol !== 'https:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
    const linkLine = isLocal ? '' : `\n来试试亲手插一束：${shareUrl}`;

    $('share-poster-img').src = posterUrl;
    $('share-caption-text').value =
      `在《多灵球的花店》用鲜花换了一罐发光贝壳，还搭出一束《${title}》\n` +
      `【${vesselName}】 · 我的花艺作品\n` +
      `“${blessing}”\n欢迎一起晒晒你最治愈的那束花和花语吧！${linkLine}`;

    $('share-modal').classList.remove('hidden');
  }

  async function copyTextSafe(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {}
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) {}
    document.body.removeChild(ta);
    return ok;
  }

  async function triggerNativeShare() {
    const text = ($('share-caption-text').value || '').trim();
    const shareUrl = window.location.href.split('?')[0];
    const isLocal = location.protocol !== 'https:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

    // 优先使用 Web Share API Level 2 直接携带高清 PNG 海报文件呼出微信/系统分享！
    if (navigator.share && state.currentShareDataUrl) {
      try {
        const res = await fetch(state.currentShareDataUrl);
        const blob = await res.blob();
        const file = new File([blob], `WarmLantern_${state.currentShareTitle}.webp`, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `多灵球的花店 · ${state.currentShareTitle}`,
            text,
            files: [file]
          });
          showToast('已呼出系统分享面板！');
          return;
        }
        await navigator.share({
          title: `多灵球的花店 · ${state.currentShareTitle}`,
          text,
          url: isLocal ? undefined : shareUrl
        });
        showToast('已呼出系统分享面板！');
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    // 桌面浏览器或不支持原生文件分享的环境：自动复制文案 + 提示发微信/朋友圈
    await copyTextSafe(text);
    showToast('当前浏览器不支持直连分享，已自动复制朋友圈文案！可点下方保存海报发微信');
  }

  function renderAlbum() {
    const grid = $('album-grid');
    grid.innerHTML = '';
    document.querySelectorAll('#portfolio-tabs .p-tab').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-filter') === state.albumFilter);
    });

    // 精选优先排序
    const filtered = state.album
      .filter((it) => state.albumFilter === 'all' || it.favorite)
      .sort((a, b) => (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0));

    if (filtered.length === 0) {
      grid.innerHTML = state.albumFilter === 'fav'
        ? '<p style="grid-column:1/-1;text-align:center;padding:38px;color:#7a6656;">还没有标星的精选代表作——在插花台点「收藏作品」或为作品标星即可收入精选。</p>'
        : '<p style="grid-column:1/-1;text-align:center;padding:38px;color:#7a6656;">作品集还是空的——插完满意的作品点右下角「收藏作品」或交付后都会永久珍藏在这里。</p>';
      return;
    }

    filtered.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'album-item' + (item.favorite ? ' is-fav' : '');
      card.innerHTML = `
        ${item.favorite ? `<span class="album-fav-badge">${ic('star', 'clay-ic-xs')} 精选</span>` : ''}
        <img src="${item.postcardUrl}" alt="${item.title}" />
        <div class="album-meta">
          <strong>《${item.title}》</strong>
          <small>${item.vesselName}${item.createdAt ? ' · ' + item.createdAt : ''}</small>
        </div>
        <div class="album-ops">
          <button type="button" class="al-btn ${item.favorite ? 'fav-active' : ''}" data-act="fav" title="标为精选">${ic('star', 'clay-ic-xs')}</button>
          <button type="button" class="al-btn" data-act="display" ${item.recipe?'':'disabled'}>${state.business?.displayId===item.id?'撤展':'摆到花台'}</button>
          <button type="button" class="al-btn" data-act="load" title="1:1 摆回插花台继续微调" ${item.recipe ? '' : 'disabled'}>${ic('undo', 'clay-ic-xs')} 摆回</button>
          <button type="button" class="al-btn" data-act="share" title="生成晒图海报">${ic('mail', 'clay-ic-xs')} 分享</button>
          <button type="button" class="al-btn" data-act="dl" title="下载明信片">${ic('save', 'clay-ic-xs')} 存</button>
          <button type="button" class="al-btn del-btn" data-act="del" title="删除此收藏">${ic('trash', 'clay-ic-xs')}</button>
        </div>
      `;

      card.querySelector('[data-act="fav"]').addEventListener('click', () => {
        item.favorite = !item.favorite;
        savePortfolio();
        Audio.playCoin();
        updateTopHud();
        renderAlbum();
        showToast(item.favorite ? `已将《${item.title}》设为精选并摆上花房前厅展台` : `已取消《${item.title}》精选`);
      });

      card.querySelector('[data-act="display"]').onclick=()=>{
        if(!state.started||state.sandboxMode)return showToast('回到营业后再布置花台');
        const b=FlowerBooks.book(state);b.displayId=b.displayId===item.id?null:item.id;
        autoSaveNow();renderAlbum();showToast(b.displayId?'作品已摆到立体花台左侧':'已从花台撤下')
      };
      card.querySelector('[data-act="load"]').addEventListener('click', () => loadWorkToWorkbench(item));

      card.querySelector('[data-act="share"]').addEventListener('click', () => {
        Audio.playCoin();
        openShareModal(item, item.postcardUrl);
      });

      card.querySelector('[data-act="dl"]').addEventListener('click', () => {
        const a = document.createElement('a');
        a.href = item.postcardUrl;
        a.download = `WarmLantern_${item.title}.jpg`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showToast(`已下载作品《${item.title}》明信片！`);
      });

      card.querySelector('[data-act="del"]').addEventListener('click', () => {
        const idx = state.album.indexOf(item);
        if (idx >= 0) {
          state.album.splice(idx, 1);
          savePortfolio();
          updateTopHud();
          renderAlbum();
          showToast(`已从作品集移除《${item.title}》`);
        }
      });

      grid.appendChild(card);
    });
  }

  // ============ 全屏主菜单、游戏设置与 3 槽位存档管理控制器 ============
  let pendingDeleteSlotIdx = -1;
  let pendingDeleteTimer = null;

  function updateTitleScreenUI() {
    const epiEl = $('title-epigraph');
    if (epiEl && typeof TITLE_EPIGRAPH === 'string' && TITLE_EPIGRAPH.trim()) {
      epiEl.textContent = TITLE_EPIGRAPH.trim();
    }
    const latest = getLatestContinueSnapshot();
    ShopLook.showSales(salesRows(latest));
    const contBtn = $('btn-title-continue');
    const newBtn = $('btn-title-new');
    const metaEl = $('title-continue-meta');
    const confirmBar = $('title-confirm-bar');
    if (confirmBar) confirmBar.classList.add('hidden');

    if (contBtn) {
      if (latest) {
        const s = latest.summary || {};
        const dayLabel = s.dayLabel || (latest.freeMode ? '无尽自由花房' : `第 ${(Number(latest.dayIndex) || 0) + 1} 日`);
        const coins = Number.isFinite(Number(s.coins)) ? Number(s.coins) : (Number(latest.coins) || 120);
        const rName = (s.rankName || '见习').slice(0, 4);
        if (metaEl) metaEl.textContent = `${dayLabel} · ${coins} 贝壳 · ${rName}`;
        contBtn.classList.remove('hidden');
        contBtn.classList.add('title-menu-primary');
        if (newBtn) newBtn.classList.remove('title-menu-primary');
      } else {
        contBtn.classList.add('hidden');
        if (newBtn) newBtn.classList.add('title-menu-primary');
      }
    }
  }

  function hideTitleScreenThen(cb) {
    Audio.init();
    if (window.ClayAudioDirector && typeof window.ClayAudioDirector.init === 'function') {
      window.ClayAudioDirector.init();
    }
    if (Audio && typeof Audio.applySettings === 'function') {
      Audio.applySettings({
        bgmVol: settings.bgmVol,
        sfxVol: settings.sfxVol,
        ambience: settings.ambience,
        muted: settings.muted
      });
    }
    if (Audio && typeof Audio.playMenuConfirm === 'function') Audio.playMenuConfirm();
    else Audio.playUiClick();

    if (!elTitleScreen || elTitleScreen.classList.contains('hidden')) {
      setAAAScene('lobby');
      if (typeof cb === 'function') cb();
      return;
    }
    if (window.ClayAAARenderer && typeof window.ClayAAARenderer.playTransition === 'function' && !isQuickPreviewUrl()) {
      runAAASceneCut('推开多灵球的花店木门', () => {
        elTitleScreen.classList.add('hidden');
        elTitleScreen.classList.remove('leaving');
        setAAAScene('lobby');
        if (typeof cb === 'function') cb();
      });
      return;
    }
    elTitleScreen.classList.add('leaving');
    setTimeout(() => {
      elTitleScreen.classList.add('hidden');
      elTitleScreen.classList.remove('leaving');
      setAAAScene('lobby');
      if (typeof cb === 'function') cb();
    }, 240);
  }

  $('space-order').onclick=()=>openFreeBench(true);
  function openFreeBench(event){
    const spatial=event===true||event?.currentTarget?.tagName==='BUTTON';
    state.morning ||= {...BayMorning.fresh(),open:true};
    const studio=!elStudio.classList.contains('hidden');
    if(spatial&&!studio&&!state.sandboxMode&&state.currentOrder?.openDesign){
      if(workbench.stems.length)return showToast('请先完成花台上的作品');
      const order={sell:true,muted:settings.muted,commit(data){
        delete state.business.stand;
        enterStudio(true);clearUndoHistory();workbench.clearBouquet();
        workbench.setVessel(data.mode==='vase'?'celadon':'kraft');
        for(const t of data.stems){
          const f=FLOWERS[t.i],s=workbench.addStem(f.id);
          const a=t.a-data.yaw,dx=Math.cos(a)*t.radius,dz=Math.sin(a)*t.radius;
          Object.assign(s,{angle:Math.atan2(dx,t.h),xOffset:dx*2,zLayer:Math.round(dz*250),
            heightScale:Math.max(.55,Math.min(1.23,(t.h*6.5-dz)/f.naturalHeight)),flipX:dx<0});
        }
        workbench.setRibbonConfig({color:'peach'});
        handleDirectCounterDelivery(data,order.image);
      }};
      FreeFlorist.open(state,()=>renderLobbyReqVisual(state.currentOrder),autoSaveNow,'order',null,order);
      return
    }
    if(studio)workbench.setLiveAnimation?.(false);
    FreeFlorist.open(state,()=>{
      if(studio){
        clearUndoHistory();renderFlowerTray();updateStudioCount();updateStudioGuidance();
        workbench.setLiveAnimation?.(true)
      }else renderLobbyReqVisual(state.currentOrder);
    },autoSaveNow,studio?'studio':'lobby');
  }
  function beforeOpening(done) {
    if (!state.morning || state.morning.open) return done();
    return BayMorning.run(state.morning,settings,autoSaveNow,done,state.stock);
  }

  function startFreshJourney() {
    hideTitleScreenThen(() => {
      resetToFreshGameState();
      state.started = true;
      elLobby.classList.remove('hidden');
      elStudio.classList.add('hidden');
      elTopBar.classList.remove('hidden');
      updateTopHud();
      autoSaveNow();
      showDayCurtain(0, () => {
        const enterDayOneLobby = () => beforeOpening(() => {
          presentCurrentCustomer(true);

        });
        enterDayOneLobby();
      });
    });
  }

  function returnToTitleScreen(silent = false) {
    if (state.started && !state.sandboxMode) {
      autoSaveNow();
    }
    cancelLobbyChoreography();
    closeAllModals();
    setAAASpeaker(null);
    resetStudioLoupe();
    if (document.body && document.body.classList.contains('aaa-photo-mode')) {
      setPhotoModeActive(false);
    }
    if (workbench) {
      workbench.clearBouquet();
      if (typeof workbench.setLiveAnimation === 'function') workbench.setLiveAnimation(false);
    }
    clearUndoHistory();
    state.started = false;
    state.mode = 'lobby';
    state.sandboxMode = false;
    state.mysteryMode = false;
    state.activeMysteryPuzzle = null;

    syncSandboxToggleLabel(false);
    syncMysteryStudioUI();
    elTopBar.classList.add('hidden');
    elStudio.classList.add('hidden');
    hideTownScenes();
    elLobby.classList.remove('hidden');
    elNpcStage.classList.add('hidden');
    elSpeechPanel.classList.add('hidden');
    if (elOrderSlip) elOrderSlip.classList.add('hidden');
    elCounterBouquet.classList.add('hidden');
    const doorBanner = $('door-banner');
    if (doorBanner) doorBanner.classList.remove('show');
    notifyOnboard('return_title');

    updateTitleScreenUI();
    setAAAScene('title');
    if (elTitleScreen) {
      elTitleScreen.classList.remove('hidden', 'leaving');
    }
    if (!silent) {
      if (Audio && typeof Audio.playSaveChime === 'function') Audio.playSaveChime();
      showToast('进度已自动保存，欢迎回到多灵球的花店主菜单');
    }
  }

  function syncSettingsControls() {
    const bgmSlider = $('set-bgm-vol');
    const bgmVal = $('set-bgm-val');
    const sfxSlider = $('set-sfx-vol');
    const sfxVal = $('set-sfx-val');
    const ambToggle = $('set-ambience');
    const guideToggle = $('set-soft-guide');
    const retBtn = $('btn-return-title');

    const bgmPct = Math.round((settings.bgmVol ?? 0.75) * 100);
    const sfxPct = Math.round((settings.sfxVol ?? 0.85) * 100);
    if (bgmSlider) bgmSlider.value = String(bgmPct);
    if (bgmVal) bgmVal.textContent = `${bgmPct}%`;
    if (sfxSlider) sfxSlider.value = String(sfxPct);
    if (sfxVal) sfxVal.textContent = `${sfxPct}%`;
    if (ambToggle) ambToggle.checked = !!settings.ambience;
    if (guideToggle) {
      const enabled = (window.ClayOnboarding && typeof window.ClayOnboarding.isEnabled === 'function')
        ? window.ClayOnboarding.isEnabled()
        : !!settings.softGuide;
      settings.softGuide = enabled;
      guideToggle.checked = enabled;
    }
    document.querySelectorAll('#set-aaa-quality .track-pill').forEach((btn) => {
      const q = btn.getAttribute('data-quality');
      const active = q === (settings.aaaQuality || 'ultra');
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const setParallax = $('set-aaa-parallax');
    if (setParallax) setParallax.checked = !!settings.aaaParallax;
    const setParticles = $('set-aaa-particles');
    if (setParticles) setParticles.checked = !!settings.aaaParticles;
    const setCeremony = $('set-aaa-ceremony');
    if (setCeremony) setCeremony.checked = !!settings.aaaCeremony;
    const setAudioDir = $('set-aaa-audio-dir');
    if (setAudioDir) setAudioDir.checked = !!settings.aaaAudioDirector;
    if (retBtn) retBtn.classList.toggle('hidden', !state.started);
  }

  function openSettingsModal() {
    playBookOpenSfx();
    syncSettingsControls();
    $('settings-modal').classList.remove('hidden');
  }

  function resetPendingDelete() {
    pendingDeleteSlotIdx = -1;
    if (pendingDeleteTimer) {
      clearTimeout(pendingDeleteTimer);
      pendingDeleteTimer = null;
    }
  }

  function renderSaveSlots() {
    const list = $('save-slot-list');
    if (!list) return;
    const store = loadSavesStore();
    const canManualSave = !!(state.started && !state.sandboxMode);
    list.innerHTML = '';

    // 1. 自动存档卡片
    const autoSnap = store.auto;
    const autoCard = document.createElement('div');
    autoCard.className = 'save-slot-card save-slot-auto' + (autoSnap ? '' : ' save-slot-empty');
    if (autoSnap) {
      const s = autoSnap.summary || {};
      const dayLabel = s.dayLabel || `第 ${(Number(autoSnap.dayIndex) || 0) + 1} 日`;
      const coins = Number.isFinite(Number(s.coins)) ? Number(s.coins) : (Number(autoSnap.coins) || 120);
      const lit = Number.isFinite(Number(s.litCount)) ? Number(s.litCount) : 0;
      const streakTxt = (s.streak || 0) >= 2 ? ` · 连胜×${s.streak}` : '';
      autoCard.innerHTML = `
        <div class="save-slot-info">
          <div class="save-slot-head">
            <span class="save-slot-badge">自动</span>
            <strong class="save-slot-title">${dayLabel} · ${(s.rankName || '见习').slice(0, 4)}</strong>
          </div>
          <div class="save-slot-meta">${ic('shell', 'clay-ic-xs')} ${coins} 发光贝壳 · 心灯 ${lit}/14${streakTxt}</div>
          <div class="save-slot-time">保存于 ${autoSnap.savedAt || '刚刚'}</div>
        </div>
        <div class="save-slot-actions">
          <button type="button" class="save-btn-load" data-auto-load="1">${ic('book', 'clay-ic-xs')} 读取</button>
        </div>
      `;
      autoCard.querySelector('[data-auto-load]').addEventListener('click', () => {
        Audio.init();
        if (Audio && typeof Audio.playMenuConfirm === 'function') Audio.playMenuConfirm();
        applyStateSnapshot(autoSnap);
        showToast('已读取最近自动存档进度');
      });
    } else {
      autoCard.innerHTML = `
        <div class="save-slot-info">
          <div class="save-slot-head">
            <span class="save-slot-badge">自动</span>
            <strong class="save-slot-title">尚无自动记录</strong>
          </div>
          <div class="save-slot-meta">开始营业并完成花束、进货或赶海后会自动保存</div>
        </div>
      `;
    }
    list.appendChild(autoCard);

    // 2. 3 个手动存档槽位（丝带徽标：壹 / 贰 / 叁）
    const slotChinese = ['壹', '贰', '叁'];
    for (let i = 0; i < 3; i++) {
      const snap = store.slots[i];
      const slotNo = i + 1;
      const slotLabel = slotChinese[i] || String(slotNo);
      const card = document.createElement('div');
      card.className = 'save-slot-card' + (snap ? '' : ' save-slot-empty');

      if (snap) {
        const s = snap.summary || {};
        const dayLabel = s.dayLabel || `第 ${(Number(snap.dayIndex) || 0) + 1} 日`;
        const coins = Number.isFinite(Number(s.coins)) ? Number(s.coins) : (Number(snap.coins) || 120);
        const lit = Number.isFinite(Number(s.litCount)) ? Number(s.litCount) : 0;
        const streakTxt = (s.streak || 0) >= 2 ? ` · 连胜×${s.streak}` : '';
        const isConfirming = pendingDeleteSlotIdx === i;
        card.innerHTML = `
          <div class="save-slot-info">
            <div class="save-slot-head">
              <span class="save-slot-badge">${slotLabel}</span>
              <strong class="save-slot-title">${dayLabel} · ${(s.rankName || '见习').slice(0, 4)}</strong>
            </div>
            <div class="save-slot-meta">${ic('shell', 'clay-ic-xs')} ${coins} 发光贝壳 · 心灯 ${lit}/14${streakTxt}</div>
            <div class="save-slot-time">保存于 ${snap.savedAt || '刚刚'}</div>
          </div>
          <div class="save-slot-actions">
            ${canManualSave ? `<button type="button" class="save-btn-save" data-act="save">${ic('save', 'clay-ic-xs')} 覆盖</button>` : ''}
            <button type="button" class="save-btn-load" data-act="load">${ic('book', 'clay-ic-xs')} 读取</button>
            <button type="button" class="save-btn-del ${isConfirming ? 'confirming' : ''}" data-act="del">${isConfirming ? '确认删除？' : `${ic('trash', 'clay-ic-xs')} 删除`}</button>
          </div>
        `;
      } else {
        card.innerHTML = `
          <div class="save-slot-info">
            <div class="save-slot-head">
              <span class="save-slot-badge">${slotLabel}</span>
              <strong class="save-slot-title">空白手账页</strong>
            </div>
            <div class="save-slot-meta">${canManualSave ? '点击右侧「保存」记录当前多灵球的花店进度' : '进入花房营业后可随时保存至此槽位'}</div>
          </div>
          <div class="save-slot-actions">
            ${canManualSave ? `<button type="button" class="save-btn-save" data-act="save">${ic('save', 'clay-ic-xs')} 保存</button>` : ''}
          </div>
        `;
      }

      const saveBtn = card.querySelector('[data-act="save"]');
      if (saveBtn) {
        saveBtn.addEventListener('click', () => {
          resetPendingDelete();
          const curStore = loadSavesStore();
          curStore.slots[i] = buildStateSnapshot();
          if(!saveSavesStore(curStore))return;
          if (Audio && typeof Audio.playSaveChime === 'function') Audio.playSaveChime();
          else Audio.playSuccessChime();
          renderSaveSlots();
          updateTitleScreenUI();
          showToast(`已保存当前暖灯进度至【槽位 ${slotLabel}】`);
        });
      }

      const loadBtn = card.querySelector('[data-act="load"]');
      if (loadBtn && snap) {
        loadBtn.addEventListener('click', () => {
          resetPendingDelete();
          Audio.init();
          if (Audio && typeof Audio.playMenuConfirm === 'function') Audio.playMenuConfirm();
          applyStateSnapshot(snap);
          showToast(`已读取【槽位 ${slotLabel}】暖灯进度`);
        });
      }

      const delBtn = card.querySelector('[data-act="del"]');
      if (delBtn && snap) {
        delBtn.addEventListener('click', () => {
          if (pendingDeleteSlotIdx !== i) {
            resetPendingDelete();
            pendingDeleteSlotIdx = i;
            Audio.playUiClick();
            renderSaveSlots();
            pendingDeleteTimer = setTimeout(() => {
              pendingDeleteSlotIdx = -1;
              renderSaveSlots();
            }, 3500);
            return;
          }
          resetPendingDelete();
          const curStore = loadSavesStore();
          curStore.slots[i] = null;
          if(!saveSavesStore(curStore))return;
          Audio.playUiClick();
          renderSaveSlots();
          updateTitleScreenUI();
          showToast(`已清空【槽位 ${slotLabel}】存档`);
        });
      }

      list.appendChild(card);
    }
  }

  function openSaveModal() {
    resetPendingDelete();
    playBookOpenSfx();
    renderSaveSlots();
    $('save-modal').classList.remove('hidden');
  }

  // ============ 绑定所有交互事件 ============
  function bindEvents() {
    // 全屏主菜单按钮与轻柔悬停音效
    document.querySelectorAll('#title-screen .title-menu-btn').forEach((btn) => {
      btn.addEventListener('mouseenter', () => {
        if (Audio && typeof Audio.playMenuHover === 'function') Audio.playMenuHover();
      });
    });

    const btnTitleContinue = $('btn-title-continue');
    if (btnTitleContinue) {
      btnTitleContinue.addEventListener('click', () => {
        const snap = getLatestContinueSnapshot();
        if (!snap) {
          startFreshJourney();
          return;
        }
        hideTitleScreenThen(() => {
          applyStateSnapshot(snap);
          showToast('暖灯重新亮起，欢迎回到蜜桃湾花房！');
        });
      });
    }

    const btnTitleNew = $('btn-title-new');
    if (btnTitleNew) {
      btnTitleNew.addEventListener('click', () => {
        const existing = getLatestContinueSnapshot();
        const confirmBar = $('title-confirm-bar');
        if (existing && confirmBar && confirmBar.classList.contains('hidden')) {
          Audio.init();
          Audio.playUiClick();
          confirmBar.classList.remove('hidden');
          return;
        }
        startFreshJourney();
      });
    }

    const btnTitleNewYes = $('btn-title-new-yes');
    if (btnTitleNewYes) {
      btnTitleNewYes.addEventListener('click', () => {
        const confirmBar = $('title-confirm-bar');
        if (confirmBar) confirmBar.classList.add('hidden');
        startFreshJourney();
      });
    }

    const btnTitleNewNo = $('btn-title-new-no');
    if (btnTitleNewNo) {
      btnTitleNewNo.addEventListener('click', () => {
        Audio.playUiClick();
        const confirmBar = $('title-confirm-bar');
        if (confirmBar) confirmBar.classList.add('hidden');
      });
    }

    const btnTitleSaves = $('btn-title-saves');
    if (btnTitleSaves) {
      btnTitleSaves.addEventListener('click', () => {
        Audio.init();
        openSaveModal();
      });
    }

    const btnTitleFree = $('btn-title-free');
    if (btnTitleFree) {
      btnTitleFree.addEventListener('click', () => {
        hideTitleScreenThen(() => {
          state.started = true;
          elTopBar.classList.remove('hidden');
          updateTopHud();
          toggleSandboxMode(true);
        });
      });
    }

    const btnTitleSettings = $('btn-title-settings');
    if (btnTitleSettings) {
      btnTitleSettings.addEventListener('click', () => {
        Audio.init();
        openSettingsModal();
      });
    }

    // 顶栏「蜜桃湾」悬挂抽屉开关与点击外部自动收起
    const btnTownDrawer = $('btn-town-drawer');
    if (btnTownDrawer) {
      btnTownDrawer.addEventListener('click', (e) => {
        e.stopPropagation();
        const drawer = $('town-drawer');
        const nextOpen = drawer ? drawer.classList.contains('hidden') : false;
        Audio.playUiClick();
        setTownDrawerOpen(nextOpen);
      });
    }
    document.addEventListener('click', (e) => {
      const drawer = $('town-drawer');
      if (!drawer || drawer.classList.contains('hidden')) return;
      if (e.target && e.target.closest('.town-drawer-wrap')) return;
      setTownDrawerOpen(false);
    });

    // 顶栏设置入口 & 设置面板控件绑定
    const btnOpenSettings = $('btn-open-settings');
    if (btnOpenSettings) btnOpenSettings.addEventListener('click', () => { setTownDrawerOpen(false); openSettingsModal(); });
    const btnCloseSettings = $('btn-close-settings');
    if (btnCloseSettings) btnCloseSettings.addEventListener('click', () => $('settings-modal').classList.add('hidden'));
    const btnCloseSaves = $('btn-close-saves');
    if (btnCloseSaves) {
      btnCloseSaves.addEventListener('click', () => {
        resetPendingDelete();
        $('save-modal').classList.add('hidden');
      });
    }

    const setBgm = $('set-bgm-vol');
    if (setBgm) {
      setBgm.addEventListener('input', () => {
        const pct = Math.max(0, Math.min(100, Number(setBgm.value) || 0));
        settings.bgmVol = pct / 100;
        if ($('set-bgm-val')) $('set-bgm-val').textContent = `${pct}%`;
        if (Audio && typeof Audio.setBgmVolume === 'function') Audio.setBgmVolume(settings.bgmVol);
        saveSettings();
      });
    }
    const setSfx = $('set-sfx-vol');
    if (setSfx) {
      setSfx.addEventListener('input', () => {
        const pct = Math.max(0, Math.min(100, Number(setSfx.value) || 0));
        settings.sfxVol = pct / 100;
        if ($('set-sfx-val')) $('set-sfx-val').textContent = `${pct}%`;
        if (Audio && typeof Audio.setSfxVolume === 'function') Audio.setSfxVolume(settings.sfxVol);
        saveSettings();
      });
      setSfx.addEventListener('change', () => {
        Audio.init();
        Audio.playUiClick();
      });
    }

    const setAmb = $('set-ambience');
    if (setAmb) {
      setAmb.addEventListener('change', () => {
        settings.ambience = !!setAmb.checked;
        if (Audio && typeof Audio.setAmbienceEnabled === 'function') Audio.setAmbienceEnabled(settings.ambience);
        saveSettings();
        Audio.playUiClick();
        showToast(settings.ambience ? '已开启窗外天气环境音' : '已关闭窗外天气环境音');
      });
    }
    const setSoftGuide = $('set-soft-guide');
    if (setSoftGuide) {
      setSoftGuide.addEventListener('change', () => {
        settings.softGuide = !!setSoftGuide.checked;
        if (window.ClayOnboarding && typeof window.ClayOnboarding.setEnabled === 'function') {
          window.ClayOnboarding.setEnabled(settings.softGuide);
        }
        saveSettings();
        Audio.playUiClick();
        showToast(settings.softGuide ? '已开启开店轻柔软引导' : '已关闭开店软引导提示');
      });
    }
    const btnSettingsSaves = $('btn-settings-saves');
    if (btnSettingsSaves) {
      btnSettingsSaves.addEventListener('click', () => {
        $('settings-modal').classList.add('hidden');
        openSaveModal();
      });
    }
    const btnResetGuide = $('btn-reset-guide');
    if (btnResetGuide) {
      btnResetGuide.addEventListener('click', () => {
        settings.softGuide = true;
        saveSettings();
        if (window.ClayOnboarding) {
          if (typeof window.ClayOnboarding.reset === 'function') window.ClayOnboarding.reset();
          if (typeof window.ClayOnboarding.setEnabled === 'function') window.ClayOnboarding.setEnabled(true);
        }
        syncSettingsControls();
        $('settings-modal').classList.add('hidden');
        if (state.started && !state.sandboxMode && window.ClayOnboarding && typeof window.ClayOnboarding.start === 'function') {
          window.ClayOnboarding.start(true);
        }
        Audio.playUiClick();
        showToast('已重置开店轻柔软引导提示');
      });
    }
    const btnReturnTitle = $('btn-return-title');
    if (btnReturnTitle) {
      btnReturnTitle.addEventListener('click', () => {
        returnToTitleScreen(false);
      });
    }

    // ============ v8 AAA 设置控件、拍照模式 HUD 与工作台微距镜绑定 ============
    document.querySelectorAll('#set-aaa-quality .track-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = btn.getAttribute('data-quality') || 'ultra';
        settings.aaaQuality = q;
        applyAAAPreferences();
        saveSettings();
        syncSettingsControls();
        Audio.playUiClick();
        const names = { ultra: '电影级', high: '高画质', perf: '流畅' };
        showToast(`画质档位已切换为【${names[q] || '电影级'}】`);
      });
    });
    const setAaaParallax = $('set-aaa-parallax');
    if (setAaaParallax) {
      setAaaParallax.addEventListener('change', () => {
        settings.aaaParallax = !!setAaaParallax.checked;
        applyAAAPreferences();
        saveSettings();
        Audio.playUiClick();
        showToast(settings.aaaParallax ? '已开启 2.5D 景深视差' : '已关闭 2.5D 景深视差');
      });
    }
    const setAaaParticles = $('set-aaa-particles');
    if (setAaaParticles) {
      setAaaParticles.addEventListener('change', () => {
        settings.aaaParticles = !!setAaaParticles.checked;
        applyAAAPreferences();
        saveSettings();
        Audio.playUiClick();
        showToast(settings.aaaParticles ? '已开启体积光与天气粒子' : '已关闭体积光与天气粒子');
      });
    }
    const setAaaCeremony = $('set-aaa-ceremony');
    if (setAaaCeremony) {
      setAaaCeremony.addEventListener('change', () => {
        settings.aaaCeremony = !!setAaaCeremony.checked;
        applyAAAPreferences();
        saveSettings();
        Audio.playUiClick();
        showToast(settings.aaaCeremony ? '已开启结单电影级火漆演出' : '已关闭结单火漆演出，交付直达柜台');
      });
    }
    const setAaaAudioDir = $('set-aaa-audio-dir');
    if (setAaaAudioDir) {
      setAaaAudioDir.addEventListener('change', () => {
        settings.aaaAudioDirector = !!setAaaAudioDir.checked;
        applyAAAPreferences();
        saveSettings();
        Audio.playUiClick();
        showToast(settings.aaaAudioDirector ? '已开启场景多轨声景与角色拟声' : '已切换为经典八音盒声景');
      });
    }
    const btnSettingsPhoto = $('btn-settings-photo');
    if (btnSettingsPhoto) {
      btnSettingsPhoto.addEventListener('click', () => {
        Audio.playUiClick();
        setPhotoModeActive(true);
        showToast('已进入静享赏花拍照模式（按 P 或 Esc 退出）');
      });
    }
    const btnPhotoMode = $('btn-photo-mode');
    if (btnPhotoMode) {
      btnPhotoMode.addEventListener('click', () => {
        Audio.playUiClick();
        const isNowOn = !(document.body && document.body.classList.contains('aaa-photo-mode'));
        setPhotoModeActive(isNowOn);
        if (isNowOn) showToast('已进入静享赏花拍照模式（快捷键 P / Esc 退出）');
      });
    }
    const btnPhotoLetterbox = $('btn-photo-letterbox');
    if (btnPhotoLetterbox) {
      btnPhotoLetterbox.addEventListener('click', () => {
        Audio.playUiClick();
        let on = false;
        if (window.ClayAAARenderer && typeof window.ClayAAARenderer.toggleLetterbox === 'function') {
          on = window.ClayAAARenderer.toggleLetterbox();
        } else if (document.body) {
          on = document.body.classList.toggle('aaa-letterbox');
        }
        syncPhotoHudUI();
        showToast(on ? '已切换 2.39:1 宽银幕电影画幅' : '已恢复全屏满幅视角');
      });
    }
    const btnPhotoMood = $('btn-photo-mood');
    if (btnPhotoMood) {
      btnPhotoMood.addEventListener('click', () => {
        Audio.playUiClick();
        photoMoodIndex = (photoMoodIndex + 1) % PHOTO_MOOD_CYCLE.length;
        const item = PHOTO_MOOD_CYCLE[photoMoodIndex];
        if (window.ClayAAARenderer && typeof window.ClayAAARenderer.setLightingOverride === 'function') {
          window.ClayAAARenderer.setLightingOverride(item.key);
        }
        const actor = window.ClayNpcActor || window.NpcActor;
        if (actor && typeof actor.setEnvironmentMood === 'function') {
          const targetMood = item.key === 'auto' ? ((getCurrentWeather() && getCurrentWeather().id) || 'sunny') : item.key;
          actor.setEnvironmentMood(targetMood);
        }
        syncPhotoHudUI();
      });
    }
    const btnPhotoCapture = $('btn-photo-capture');
    if (btnPhotoCapture) {
      btnPhotoCapture.addEventListener('click', () => {
        if (window.ClayAAARenderer && typeof window.ClayAAARenderer.captureDioramaSnapshot === 'function') {
          window.ClayAAARenderer.captureDioramaSnapshot({ download: true });
          showToast('已留影并下载高清花房实景 PNG！');
        } else {
          Audio.playUiClick();
          showToast('拍照渲染引擎加载中，请稍后再试');
        }
      });
    }
    const btnPhotoExit = $('btn-photo-exit');
    if (btnPhotoExit) {
      btnPhotoExit.addEventListener('click', () => {
        Audio.playUiClick();
        setPhotoModeActive(false);
      });
    }
    const btnStudioLoupe = $('btn-studio-loupe');
    if (btnStudioLoupe) {
      btnStudioLoupe.addEventListener('click', () => {
        if (!workbench || typeof workbench.toggleLoupeMode !== 'function') return;
        const on = workbench.toggleLoupeMode();
        syncStudioLoupeUI(on);
        Audio.playUiClick();
        showToast(on ? '已开启 1.38× 微距鉴赏镜，移动光标细赏花瓣露珠' : '已退出微距鉴赏镜');
      });
    }

    function closeModalByIdSafe(id) {
      if (id === 'save-modal') resetPendingDelete();
      if (id === 'drycraft-modal' && window.ClayDryCraft && typeof window.ClayDryCraft.closeModal === 'function') {
        window.ClayDryCraft.closeModal();
      } else if (id === 'mystery-modal' && window.ClayMystery && typeof window.ClayMystery.closeModal === 'function') {
        window.ClayMystery.closeModal();
      } else if (id === 'story-theater-modal' && window.ClayStoryTheater && typeof window.ClayStoryTheater.closeModal === 'function') {
        window.ClayStoryTheater.closeModal();
      }
      const m = $(id);
      if (m) m.classList.add('hidden');
    }

    // 点击遮罩外缘即可优雅关闭可关闭面板（绝不卡死）
    const dismissibleModals = [
      'guide-modal', 'story-modal', 'planter-modal', 'drycraft-modal', 'mystery-modal',
      'album-modal', 'share-modal', 'collect-modal', 'seal-modal',
      'settings-modal', 'save-modal'
    ];
    dismissibleModals.forEach((id) => {
      const m = $(id);
      if (!m) return;
      m.addEventListener('click', (e) => {
        if (e.target === m) {
          closeModalByIdSafe(id);
          Audio.playUiClick();
        }
      });
    });

    // 全局 Escape 键与 P 键：优先处理结单火漆仪式 / 静享拍照模式，再平滑关闭主线剧场/手账/弹窗/幕布/侧栏
    window.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      const isEditable = tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable);

      if ((e.key === 'p' || e.key === 'P') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (isEditable) return;
        if (window.ClayAAACeremony && typeof window.ClayAAACeremony.isOpen === 'function' && window.ClayAAACeremony.isOpen()) return;
        if (isStoryTheaterOpen()) return;
        const curtainCheck = $('day-curtain');
        if (curtainCheck && !curtainCheck.classList.contains('hidden')) return;
        e.preventDefault();
        const isNowOn = !(document.body && document.body.classList.contains('aaa-photo-mode'));
        setPhotoModeActive(isNowOn);
        Audio.playUiClick();
        if (isNowOn) showToast('已进入静享赏花拍照模式（按 P 或 Esc 退出）');
        return;
      }

      if (e.key !== 'Escape') return;
      if (window.ClayAAACeremony && typeof window.ClayAAACeremony.isOpen === 'function' && window.ClayAAACeremony.isOpen()) {
        e.stopImmediatePropagation();
        window.ClayAAACeremony.skip();
        return;
      }
      if (document.body && document.body.classList.contains('aaa-photo-mode')) {
        e.stopImmediatePropagation();
        setPhotoModeActive(false);
        Audio.playUiClick();
        return;
      }
      const theaterEl = $('story-theater-modal');
      if (theaterEl && !theaterEl.classList.contains('hidden')) {
        e.stopImmediatePropagation();
        closeModalByIdSafe('story-theater-modal');
        Audio.playUiClick();
        return;
      }
      const curtain = $('day-curtain');
      if (curtain && !curtain.classList.contains('hidden')) {
        e.stopImmediatePropagation();
        dismissDayCurtainNow();
        return;
      }
      for (let i = dismissibleModals.length - 1; i >= 0; i--) {
        const mid = dismissibleModals[i];
        const m = $(mid);
        if (m && !m.classList.contains('hidden')) {
          e.stopImmediatePropagation();
          closeModalByIdSafe(mid);
          Audio.playUiClick();
          return;
        }
      }
      const townDrawer = $('town-drawer');
      if (townDrawer && !townDrawer.classList.contains('hidden')) {
        e.stopImmediatePropagation();
        setTownDrawerOpen(false);
        return;
      }
      const grandmaNote = $('grandma-tool-note');
      if (grandmaNote && !grandmaNote.classList.contains('hidden')) {
        e.stopImmediatePropagation();
        hideGrandmaToolNote();
        Audio.playUiClick();
        return;
      }
      if (state.craftDrawerOpen) {
        e.stopImmediatePropagation();
        closeCraftDrawer();
        Audio.playUiClick();
        return;
      }
      if (state.guideOpen) {
        e.stopImmediatePropagation();
        setGuideDrawer(false);
      }
    });

    // 点击章节幕布任意处立即跳过
    const curtainEl = $('day-curtain');
    if (curtainEl) {
      curtainEl.addEventListener('click', dismissDayCurtainNow);
    }

    // 点击前厅粘土居民进行 Q 弹暖心微互动
    elNpcStage.addEventListener('click', pokeLobbyCustomer);

    // 点击对话框空白处：打字中补全本句，已说完则顺滑翻到下一句！
    elSpeechPanel.addEventListener('click', (e) => {
      if (e.target && e.target.closest('button')) return;
      if ($('speech-order-body').classList.contains('hidden')) return;
      advanceLobbyDialogue();
    });
    const btnSkipDlg = $('btn-skip-dialogue');
    if (btnSkipDlg) {
      btnSkipDlg.addEventListener('click', (e) => {
        e.stopPropagation();
        skipLobbyDialogue();
      });
    }

    // 空格 / 回车键也能轻松推进对话，手感如动森般丝滑
    window.addEventListener('keydown', (e) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'button') return;
      const anyOpenModal = document.querySelector('.modal-backdrop:not(.hidden)');
      const plazaEl = $('plaza-view');
      if (plazaEl && !plazaEl.classList.contains('hidden') && !anyOpenModal) {
        e.preventDefault();
        advancePlazaDialogue();
        return;
      }
      if (state.mode === 'lobby' && !elSpeechPanel.classList.contains('hidden') && !$('speech-order-body').classList.contains('hidden')) {
        const titleOpen = elTitleScreen && !elTitleScreen.classList.contains('hidden');
        if (!anyOpenModal && !titleOpen) {
          e.preventDefault();
          advanceLobbyDialogue();
        }
      }
    });

    // ============ 蜜桃湾 · 湖畔暖灯广场实景漫步与居民偶遇 ============
    function initPlazaFireflies() {
      const host = $('plaza-fireflies');
      if (!host || host.childElementCount > 0) return;
      for (let i = 0; i < 18; i++) {
        const f = document.createElement('span');
        f.className = 'plaza-firefly';
        f.style.left = (8 + Math.random() * 84) + '%';
        f.style.top = (14 + Math.random() * 58) + '%';
        f.style.animationDuration = (4.2 + Math.random() * 4.5) + 's';
        f.style.animationDelay = (-Math.random() * 5) + 's';
        host.appendChild(f);
      }
    }

    function updatePlazaPager() {
      const dots = $('plaza-step-dots');
      const hint = $('plaza-next-hint');
      const total = Math.max(1, plazaBeats.length);
      const cur = Math.min(total, plazaBeatIdx + 1);
      if (dots) dots.textContent = `${cur} / ${total}`;
      if (hint) {
        hint.textContent = plazaIsTyping ? '轻点速览' : (cur < total ? '轻点继续 ▾' : '点可重听 ↻');
      }
    }

    function finishPlazaTypewriter() {
      if (plazaTypeTimer) {
        clearTimeout(plazaTypeTimer);
        plazaTypeTimer = null;
      }
      plazaIsTyping = false;
      setAAASpeaker(null);
      const st = $('plaza-npc-stage');
      if (st) st.classList.remove('npc-talking');
      if (window.NpcActor) {
        window.NpcActor.setTalking('plaza', false);
        window.NpcActor.setMood('plaza', 'awaiting');
      }
      const dlg = $('plaza-dialogue');
      const raw = plazaBeats[plazaBeatIdx] || '';
      if (dlg && raw) {
        const parsed = parseRichDialogue(raw);
        dlg.innerHTML = renderRichSlice(parsed, parsed.totalChars);
      }
      updatePlazaPager();
    }

    function playPlazaBeat(idx) {
      if (plazaTypeTimer) {
        clearTimeout(plazaTypeTimer);
        plazaTypeTimer = null;
      }
      plazaBeatIdx = Math.max(0, Math.min(plazaBeats.length - 1, idx));
      const raw = plazaBeats[plazaBeatIdx] || '';
      const dlg = $('plaza-dialogue');
      if (!dlg) return;
      const parsed = parseRichDialogue(raw);
      dlg.innerHTML = '';
      plazaIsTyping = true;
      const st = $('plaza-npc-stage');
      if (st) st.classList.add('npc-talking');
      if (window.NpcActor) {
        const pMood = window.NpcActor.inferMoodFromText(raw, plazaBeatIdx, plazaBeats.length);
        window.NpcActor.setMood('plaza', pMood === 'budget' ? 'greet' : pMood);
        window.NpcActor.setTalking('plaza', true);
      }
      setAAASpeaker(activePlazaCustomerId);
      updatePlazaPager();

      let pos = 0;
      let syl = 0;
      const tick = () => {
        pos++;
        dlg.innerHTML = renderRichSlice(parsed, pos);
        const tok = tokenAtParsed(parsed, pos - 1);
        const ch = tok.ch;
        const nextCh = pos < parsed.totalChars ? charAtParsed(parsed, pos) : '';
        const punct = /[！？?…~]/.test(nextCh) ? nextCh : '';
        const isPause = /[，。！？、…；：]/.test(ch);
        if (!/[，。！？、…“”\s【】·（）—~]/.test(ch)) {
          syl++;
          if (syl % 2 === 1) Audio.playVoiceBlip(plazaVoicePitch, syl, ch, punct);
          if (window.NpcActor) window.NpcActor.onSyllable('plaza', ch, syl, tok.inKeyword);
        } else if (isPause && window.NpcActor) {
          window.NpcActor.onSyllable('plaza', ch, syl, false);
        }
        if (pos >= parsed.totalChars) {
          finishPlazaTypewriter();
          return;
        }
        plazaTypeTimer = setTimeout(tick, isPause ? 125 : 34);
      };
      plazaTypeTimer = setTimeout(tick, 45);
    }

    function advancePlazaDialogue() {
      if (plazaIsTyping) {
        finishPlazaTypewriter();
        return;
      }
      if (plazaBeatIdx + 1 < plazaBeats.length) {
        if (Audio && Audio.playDialogueNext) Audio.playDialogueNext();
        playPlazaBeat(plazaBeatIdx + 1);
      } else if (plazaBeats.length > 1) {
        if (Audio && Audio.playDialogueNext) Audio.playDialogueNext();
        playPlazaBeat(0);
      }
    }

    function renderPlazaScene() {
      initPlazaFireflies();
      syncLobbyDecorAndUnlocks();
      const stage = state.festivalStage || 0;
      const stageDesc = $('plaza-stage-desc');
      if (stageDesc) {
        if (stage >= 3) stageDesc.textContent = '花祭筹备 3/3 圆满建成！暖灯长串、庆典彩旗与湖畔星光拱门正静候终章！';
        else if (stage === 2) stageDesc.textContent = '花祭筹备 2/3：暖灯串与庆典彩旗已挂满老橡树，只差最后一座湖畔星空花拱！';
        else if (stage === 1) stageDesc.textContent = '花祭筹备 1/3：河畔暖灯串已率先亮起！去晨市赞助下一阶段让广场更热闹～';
        else stageDesc.textContent = '夕阳洒在蜜桃湾湖面上，在晨市赞助花祭筹备可让这片广场一步步亮起庆典灯火！';
      }

      const walks = Array.isArray(PLAZA_WALKS) && PLAZA_WALKS.length ? PLAZA_WALKS : [];
      const walk = walks[(state.dayIndex || 0) % Math.max(1, walks.length)];
      const plazaCustId = (walk && walk.customerId) ? walk.customerId : getPlazaCustomerId();
      activePlazaCustomerId = plazaCustId;
      if (walk) {
        const cust = CUSTOMERS[walk.customerId] || CUSTOMERS.milo;
        $('plaza-npc-img').src = cust.img;
        $('plaza-npc-name').textContent = cust.name;
        $('plaza-npc-mood').textContent = walk.moodTag || '正在湖畔散步吹风';
        if (window.NpcActor) {
          window.NpcActor.setCharacter('plaza', cust.walkStyle || 'gentle');
          window.NpcActor.setMood('plaza', 'greet', { sign: 'note', signMs: 1700, forceSign: true });
        }
        plazaBeats = walk.beats || ['今晚的蜜桃湾湖风真温柔呀！'];
        plazaVoicePitch = cust.voicePitch || 520;
        playPlazaBeat(0);
      }
      if (window.ClayBonds && typeof window.ClayBonds.renderPlazaBondBar === 'function') {
        window.ClayBonds.renderPlazaBondBar(plazaCustId);
      }
      const claimBtn = $('btn-plaza-claim');
      const claimLbl = $('plaza-claim-label');
      if (claimBtn && claimLbl) {
        claimBtn.disabled = !!state.plazaClaimedToday;
        claimLbl.textContent = state.plazaClaimedToday ? '今日湖畔灵感已收下' : '收下今日湖畔灵感 (+25 贝壳)';
      }
      const lanternLbl = $('plaza-lantern-label');
      if (lanternLbl) {
        lanternLbl.textContent = state.plazaLanternWishedToday ? '再放一盏湖灯' : '放飞暖心湖灯 (+15祝福)';
      }
      renderPlazaLakeLanterns();
    }

    function renderPlazaLakeLanterns() {
      const host = $('plaza-lake-lanterns');
      if (!host) return;
      host.innerHTML = '';
      const list = Array.isArray(state.plazaLanternsToday) ? state.plazaLanternsToday.slice(-6) : [];
      list.forEach((item, idx) => {
        const el = document.createElement('div');
        el.className = 'lake-lantern';
        el.style.left = `${item.xPct}%`;
        el.style.top = `${item.yPct}%`;
        el.style.animationDelay = `${(idx * 0.7).toFixed(1)}s`;
        el.innerHTML = `
          <span class="ll-halo"></span>
          <span class="ll-body"><span class="ll-core"></span></span>
          <span class="ll-ripple"></span>
          <span class="ll-wish">${escapeHtmlLite(item.wish)}</span>
        `;
        host.appendChild(el);
      });
    }

    function releasePlazaLantern(wishText) {
      const cleanWish = String(wishText || '愿花房常亮暖灯').trim();
      if (!Array.isArray(state.plazaLanternsToday)) state.plazaLanternsToday = [];
      // 6 个精心避开居民手臂与对话卡的开阔夕阳湖湾落位
      const LAKE_SLOTS = [
        { xPct: 12, yPct: 53 },
        { xPct: 18, yPct: 58 },
        { xPct: 8,  yPct: 49 },
        { xPct: 45, yPct: 43 },
        { xPct: 15, yPct: 62 },
        { xPct: 49, yPct: 42 }
      ];
      const slot = LAKE_SLOTS[state.plazaLanternsToday.length % LAKE_SLOTS.length];
      state.plazaLanternsToday.push({
        wish: cleanWish,
        xPct: slot.xPct,
        yPct: slot.yPct
      });
      if (state.plazaLanternsToday.length > 6) {
        state.plazaLanternsToday = state.plazaLanternsToday.slice(-6);
      }
      const firstToday = !state.plazaLanternWishedToday;
      if (firstToday) {
        state.plazaLanternWishedToday = true;
        state.tempTipBonus = (state.tempTipBonus || 0) + 15;
      }
      const strip = $('plaza-wish-strip');
      if (strip) strip.classList.add('hidden');
      const lanternLbl = $('plaza-lantern-label');
      if (lanternLbl) lanternLbl.textContent = '再放一盏湖灯';
      renderPlazaLakeLanterns();
      if (Audio && typeof Audio.playKeepsakeGift === 'function') Audio.playKeepsakeGift();
      else Audio.playSuccessChime();
      checkAllAchievements();
      if (window.NpcActor) {
        window.NpcActor.setMood('plaza', 'delighted', { sign: 'heart', signMs: 2200, forceSign: true });
        window.NpcActor.triggerGesture('plaza', 'bow');
      }
      autoSaveNow();
      showToast(firstToday
        ? `暖心湖灯「${cleanWish}」已漂入湖心！获湖灯祝福：下一单交付额外 +15 贝壳`
        : `又一盏暖心湖灯「${cleanWish}」在湖面轻轻亮起啦～`);
    }

    function openPlaza() {
      setTownDrawerOpen(false);
      setAAASpeaker(null);
      resetStudioLoupe();
      playBookOpenSfx();
      const mountPlaza = () => {
        hideTownScenes();
        elLobby.classList.add('hidden');
        elStudio.classList.add('hidden');
        if (workbench && typeof workbench.setLiveAnimation === 'function') workbench.setLiveAnimation(false);
        const plazaEl = $('plaza-view');
        if (plazaEl) plazaEl.classList.remove('hidden');
        setAAAScene('plaza');
        renderPlazaScene();
      };
      runAAASceneCut('漫步湖畔暖灯广场', mountPlaza);
    }

    function closePlaza() {
      if (plazaTypeTimer) {
        clearTimeout(plazaTypeTimer);
        plazaTypeTimer = null;
      }
      plazaIsTyping = false;
      setAAASpeaker(null);
      runAAASceneCut('返回多灵球的花店', () => returnToFlowerShop());
    }

    const btnOpenPlaza = $('btn-open-plaza');
    if (btnOpenPlaza) btnOpenPlaza.addEventListener('click', openPlaza);
    const btnPlazaBack = $('btn-plaza-back');
    if (btnPlazaBack) btnPlazaBack.addEventListener('click', closePlaza);
    const btnPlazaReturn = $('btn-plaza-return');
    if (btnPlazaReturn) btnPlazaReturn.addEventListener('click', closePlaza);
    const btnPlazaMarket = $('btn-plaza-market');
    if (btnPlazaMarket) btnPlazaMarket.addEventListener('click', openMarket);
    const btnPlazaBeach = $('btn-plaza-beach');
    if (btnPlazaBeach) btnPlazaBeach.addEventListener('click', openBeachModal);
    const plazaNpcStage = $('plaza-npc-stage');
    if (plazaNpcStage) {
      plazaNpcStage.addEventListener('click', () => {
        Audio.playNpcHop(plazaVoicePitch * 0.55);
        if (window.NpcActor) window.NpcActor.triggerGesture('plaza', 'nod');
        advancePlazaDialogue();
      });
    }
    const plazaSpeechCard = $('plaza-speech-card');
    if (plazaSpeechCard) {
      plazaSpeechCard.addEventListener('click', (e) => {
        if (e.target && e.target.closest('button')) return;
        advancePlazaDialogue();
      });
    }
    const btnPlazaClaim = $('btn-plaza-claim');
    if (btnPlazaClaim) {
      btnPlazaClaim.addEventListener('click', () => {
        if (state.plazaClaimedToday) return;
        state.plazaClaimedToday = true;
        state.coins += 25;
        state.dayEarned += 25;
        Audio.playSuccessChime();
        spawnFlyingCoins(25);
        if (window.NpcActor) {
          window.NpcActor.setMood('plaza', 'delighted', { sign: 'sparkle', signMs: 1800, forceSign: true });
          window.NpcActor.triggerGesture('plaza', 'bow');
        }
        updateTopHud();
        autoSaveNow();
        btnPlazaClaim.disabled = true;
        const lbl = $('plaza-claim-label');
        if (lbl) lbl.textContent = '今日湖畔灵感已收下';
        showToast('收下湖畔散步灵感 +25 枚发光贝壳！');
      });
    }
    const btnPlazaGift = $('btn-plaza-gift');
    if (btnPlazaGift) {
      btnPlazaGift.addEventListener('click', () => {
        const plazaCustId = getPlazaCustomerId();
        if (!window.ClayBonds || typeof window.ClayBonds.giveDryGiftToResident !== 'function') return;
        const res = window.ClayBonds.giveDryGiftToResident(plazaCustId);
        if (res && res.ok) {
          if (res.reply) {
            plazaBeats = [res.reply];
            playPlazaBeat(0);
          }
          if (typeof window.ClayBonds.renderPlazaBondBar === 'function') {
            window.ClayBonds.renderPlazaBondBar(plazaCustId);
          }
          updateTopHud();
          autoSaveNow();
        }
      });
    }
    const btnPlazaLantern = $('btn-plaza-lantern');
    if (btnPlazaLantern) {
      btnPlazaLantern.addEventListener('click', () => {
        const strip = $('plaza-wish-strip');
        if (strip) {
          strip.classList.toggle('hidden');
          if (!strip.classList.contains('hidden') && Audio && Audio.playDialogueNext) {
            Audio.playDialogueNext();
          }
        }
      });
    }
    document.querySelectorAll('#plaza-wish-strip .pw-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        releasePlazaLantern(chip.getAttribute('data-wish') || chip.textContent);
      });
    });

    // 顶栏与各实景路牌无缝互访「河湾赶海」「晨露花市」「湖畔暖灯广场」
    $('btn-open-beach').addEventListener('click', openBeachModal);
    $('btn-close-beach').addEventListener('click', returnToFlowerShop);
    const btnBeachMarket = $('btn-beach-market');
    if (btnBeachMarket) btnBeachMarket.addEventListener('click', openMarket);
    const btnBeachPlaza = $('btn-beach-plaza');
    if (btnBeachPlaza) btnBeachPlaza.addEventListener('click', openPlaza);
    const btnMktBeach = $('btn-mkt-beach');
    if (btnMktBeach) btnMktBeach.addEventListener('click', openBeachModal);
    const btnMktPlaza = $('btn-mkt-plaza');
    if (btnMktPlaza) btnMktPlaza.addEventListener('click', openPlaza);
    $('btn-beach-reset').addEventListener('click', () => {
      if (state.coins < 25) {
        showToast('需要 25 枚贝壳才能雇小木船再赶一趟潮哦');
        return;
      }
      state.coins -= 25;
      const gainDigs = getDailyBeachDigs();
      state.beachDigsLeft += gainDigs;
      beachCrabsCaughtThisTide = 0;
      initBeachBoard();
      Audio.playCoin();
      updateTopHud();
      renderBeachBoard();
      scheduleRoamingCrab(3200);
      autoSaveNow();
      showToast(`新一轮退潮来啦！获得 +${gainDigs} 把${hasGoldenShovel() ? '鎏金小木铲' : '小木铲'}与全新 12 处贝壳沙丘`);
    });
    const roamingCrabBtn = $('beach-roaming-crab');
    if (roamingCrabBtn) roamingCrabBtn.addEventListener('click', catchRoamingCrab);
    const bottleNoteBox = $('beach-bottle-note');
    if (bottleNoteBox) {
      bottleNoteBox.addEventListener('click', () => {
        bottleNoteBox.classList.remove('show');
        setTimeout(() => bottleNoteBox.classList.add('hidden'), 220);
      });
    }
    document.querySelectorAll('#mist-btns .mist-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyMistSpray(btn.getAttribute('data-mist')));
    });
    document.querySelectorAll('#ribbon-dots .rb-dot').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!workbench) return;
        const key = btn.getAttribute('data-ribbon');
        pushUndoState();
        const applied = workbench.setRibbonColor(key);
        Audio.playCeramicClink();
        syncRibbonButtons();
        if (applied) {
          showToast(`已为花束系上【${getRibbonDisplayName(applied)}】，明信片与柜台陈列同步保留！`);
        } else {
          showToast('已解下丝带结，回归素雅花器本色');
        }
      });
    });
    const btnCompGuide = $('btn-comp-guide');
    if (btnCompGuide) {
      btnCompGuide.addEventListener('click', () => {
        if (!workbench) return;
        const on = workbench.setCompositionGuide(!workbench.showCompGuide);
        Audio.playUiClick();
        syncRibbonButtons();
        showToast(on ? '已开启「天·人·地」黄金三角构图参考线（不影响明信片导出）' : '已收起构图参考线');
      });
    }

    // ============ v3 柜台粘土橘猫店宠「麦芽」抚摸呼噜与每日小幸运礼 ============
    function petShopCat() {
      const stage = $('shop-cat-stage');
      const bubble = $('shop-cat-bubble');
      const fx = $('shop-cat-fx');
      if (!stage) return;
      state.catPetCount = (state.catPetCount || 0) + 1;
      stage.classList.remove('petted');
      void stage.offsetWidth;
      stage.classList.add('petted');
      setTimeout(() => stage.classList.remove('petted'), 600);

      if (window.ClayMaltAnimator && typeof window.ClayMaltAnimator.onPet === 'function') {
        window.ClayMaltAnimator.onPet();
      }
      const directorHandlesPurr = !!(
        window.ClayMaltAnimator &&
        window.ClayAudioDirector &&
        typeof window.ClayAudioDirector.isEnabled === 'function' &&
        window.ClayAudioDirector.isEnabled()
      );
      if (!directorHandlesPurr) {
        if (Audio && typeof Audio.playCatPurr === 'function') Audio.playCatPurr();
        else Audio.playUiClick();
      }

      if (fx) {
        fx.innerHTML = '';
        ['heart', 'sparkle', 'paw', 'heart', 'sparkle'].forEach((k, i) => {
          const sp = document.createElement('span');
          sp.className = 'cat-heart-pop';
          sp.innerHTML = ic(k, 'clay-ic-xs');
          sp.style.left = `${18 + i * 16}%`;
          sp.style.top = `${14 + (i % 2) * 14}%`;
          sp.style.animationDelay = `${i * 0.08}s`;
          fx.appendChild(sp);
          setTimeout(() => sp.remove(), 1300);
        });
      }

      let msg = (SHOP_CAT_LINES && SHOP_CAT_LINES.length)
        ? SHOP_CAT_LINES[(state.catPetCount - 1) % SHOP_CAT_LINES.length]
        : '呼噜呼噜～麦芽舒服地眯起了眼睛！';

      if (!state.catGiftClaimedToday && state.mode==="lobby" && state.morning?.open) {
        state.catGiftClaimedToday = true;
        const giftCoins = 18;
        const giftPool = FLOWERS.map(f=>f.id);
        const fid = giftPool[Math.floor(Math.random() * giftPool.length)];
        const fl = FLOWERS.find((x) => x.id === fid) || FLOWERS[0];
        state.coins += giftCoins;
        state.stock[fl.id] = (state.stock[fl.id] || 0) + 1;
        renderLobbyReqVisual(state.currentOrder);
        msg = `咪呜♪ 麦芽叼来每日小幸运：+${giftCoins} 贝壳 & 1 枝【${fl.name}】！`;
        spawnFlyingCoins(giftCoins);
        updateTopHud();
        checkAllAchievements();
        autoSaveNow();
        showToast(`店宠麦芽送你每日小幸运：+${giftCoins} 贝壳与 1 枝新鲜【${fl.name}】！`);
      }

      if (bubble) {
        bubble.textContent = msg;
        bubble.classList.remove('hidden');
        clearTimeout(catBubbleTimer);
        catBubbleTimer = setTimeout(() => bubble.classList.add('hidden'), 3800);
      }
    }
    const shopCatBtn = $('shop-cat-stage');
    if (shopCatBtn) shopCatBtn.addEventListener('click', petShopCat);

    // ============ v3 窗台粘土小花圃（3 盆育苗 + 浇水水珠 + 雨天自动滋润 + 盛放收割 2 枝珍稀花） ============
    function getSproutSvg(stage, maxStage) {
      if (stage <= 0) {
        return `<svg class="pot-sprout-svg" viewBox="0 0 64 56" fill="none"><ellipse cx="32" cy="48" rx="14" ry="5" fill="#7c522d"/><circle cx="32" cy="45" r="4" fill="#d8b06e" stroke="#5c3b21" stroke-width="1.6"/></svg>`;
      }
      if (stage < maxStage) {
        return `<svg class="pot-sprout-svg" viewBox="0 0 64 56" fill="none"><path d="M32 50V22" stroke="#5c3b21" stroke-width="2.4" stroke-linecap="round"/><path d="M32 34c-11-1-16-9-14-16 8 0 14 6 14 16z" fill="#a9d18e" stroke="#5c3b21" stroke-width="1.8" stroke-linejoin="round"/><path d="M32 29c11-1 16-9 14-16-8 0-14 6-14 16z" fill="#7eb067" stroke="#5c3b21" stroke-width="1.8" stroke-linejoin="round"/><circle cx="32" cy="18" r="4.5" fill="#f6c1ca" stroke="#5c3b21" stroke-width="1.6"/></svg>`;
      }
      return '';
    }

    function applyRainAutoWater() {
      const w = getCurrentWeather();
      if (!w || w.id !== 'rain') return false;
      let wateredAny = false;
      (state.planterPots || []).forEach((pot) => {
        if (pot.seedId && pot.stage < pot.maxStage && !pot.wateredToday) {
          pot.stage = Math.min(pot.maxStage, pot.stage + 1);
          pot.wateredToday = true;
          wateredAny = true;
        }
      });
      return wateredAny;
    }

    function unlockPlanterAfterOrder() {
      (state.planterPots || []).forEach((pot) => {
        if (pot.seedId && pot.stage < pot.maxStage) {
          pot.wateredToday = false;
        }
      });
      const rainHelped = applyRainAutoWater();
      updateTopHud();
      if (rainHelped) {
        showToast('窗外细雨替你自动滋润了窗台小花圃，花苞又长大了一阶！');
      }
    }
    window._unlockPlanterAfterOrder = unlockPlanterAfterOrder;

    function spawnPotWaterDrops(potCardEl) {
      if (!potCardEl) return;
      const box = potCardEl.querySelector('.pot-water-drops');
      if (!box) return;
      box.innerHTML = '';
      for (let i = 0; i < 6; i++) {
        const d = document.createElement('span');
        d.className = 'pot-drop';
        d.style.left = `${22 + i * 11}%`;
        d.style.animationDelay = `${(i * 0.06).toFixed(2)}s`;
        box.appendChild(d);
        setTimeout(() => d.remove(), 800);
      }
    }

    function renderPlanterModal() {
      const potsHost = $('planter-pots-grid');
      const seedsHost = $('planter-seed-list');
      if (!potsHost || !seedsHost) return;

      const w = getCurrentWeather();
      const wChip = $('planter-weather-chip');
      const wNote = $('planter-weather-note');
      if (wChip && wNote && w) {
        const isRain = w.id === 'rain';
        wChip.classList.toggle('is-rain', isRain);
        wNote.textContent = isRain ? '细雨绵绵 · 窗台花盆已自动免浇水滋润！' : `${w.label} · 浇水加速抽芽绽放`;
      }
      const pc = $('planter-coins');
      if (pc) pc.textContent = String(state.coins);

      const seeds = Array.isArray(PLANTER_SEEDS) ? PLANTER_SEEDS : [];
      if (!state.selectedSeedId || !seeds.some((s) => s.id === state.selectedSeedId)) {
        state.selectedSeedId = seeds[0] ? seeds[0].id : 'lily';
      }

      potsHost.innerHTML = '';
      (state.planterPots || []).forEach((pot, idx) => {
        const seedMeta = pot.seedId ? seeds.find((s) => s.id === pot.seedId) : null;
        const fl = seedMeta ? FLOWERS.find((x) => x.id === seedMeta.flowerId) : null;
        const isReady = !!(seedMeta && pot.stage >= pot.maxStage);

        const card = document.createElement('div');
        card.className = 'planter-pot-card' + (isReady ? ' is-ready' : '');
        const plantHtml = !seedMeta
          ? ''
          : (isReady && fl
              ? `<img class="pot-bloom-img" src="${fl.img}" alt="${fl.name}" />`
              : getSproutSvg(pot.stage, pot.maxStage));

        const dotsHtml = seedMeta
          ? Array.from({ length: pot.maxStage }, (_, di) => `<span class="pot-dot ${di < pot.stage ? 'filled' : ''}"></span>`).join('')
          : '';

        let statusText = '空花盆 · 选中下方花种即可播种';
        let btnHtml = `${ic('pot', 'clay-ic-xs')} <span>种下已选花种</span>`;
        let btnCls = 'btn-soft pot-act-btn';
        if (seedMeta) {
          if (isReady) {
            statusText = `盛放成熟！可收获 +${seedMeta.yieldCount} 枝新鲜【${fl ? fl.name : ''}】`;
            btnHtml = `${ic('sparkle', 'clay-ic-xs')} <span>收获 ${fl ? fl.name : '鲜花'} +${seedMeta.yieldCount}</span>`;
            btnCls = 'btn-warm pot-act-btn';
          } else if (pot.wateredToday) {
            statusText = `已喝饱水 (${pot.stage}/${pot.maxStage}) · 交付一单或明日可再浇`;
            btnHtml = `${ic('waterCan', 'clay-ic-xs')} <span>舒心成长中…</span>`;
            btnCls = 'btn-soft pot-act-btn';
          } else {
            statusText = pot.stage === 0
              ? `刚播下种球 (0/${pot.maxStage}) · 快浇点水唤醒它`
              : `抽出花苞啦 (${pot.stage}/${pot.maxStage}) · 再浇一次更近绽放`;
            btnHtml = `${ic('waterCan', 'clay-ic-xs')} <span>轻浇清泉水</span>`;
            btnCls = 'btn-warm pot-act-btn';
          }
        }

        card.innerHTML = `
          <div class="pot-stage-visual">
            <div class="pot-water-drops" aria-hidden="true"></div>
            <div class="pot-plant-layer">${plantHtml}</div>
            <div class="pot-clay-body tint-${pot.tint || 'terracotta'}"></div>
          </div>
          <div class="pot-name">${seedMeta ? (fl ? fl.name : seedMeta.name) : `窗台花盆 #${idx + 1}`}</div>
          <div class="pot-dots">${dotsHtml}</div>
          <div class="pot-status">${statusText}</div>
          <button type="button" class="${btnCls}" data-pot-idx="${idx}" ${(seedMeta && !isReady && pot.wateredToday) ? 'disabled' : ''}>${btnHtml}</button>
        `;

        const actBtn = card.querySelector('.pot-act-btn');
        if (actBtn) {
          actBtn.addEventListener('click', () => {
            if (!seedMeta) {
              const sel = seeds.find((s) => s.id === state.selectedSeedId);
              if (!sel) return;
              if ((state.planterSeeds[sel.id] || 0) <= 0) {
                showToast(`【${sel.name}】库存为 0，先点下方按钮花 ${sel.seedCost} 贝壳补充花种吧！`);
                return;
              }
              state.planterSeeds[sel.id] -= 1;
              pot.seedId = sel.id;
              pot.stage = 0;
              pot.maxStage = sel.growSteps || 2;
              pot.wateredToday = false;
              Audio.playPlaceStem();
              applyRainAutoWater();
              updateTopHud();
              renderPlanterModal();
              autoSaveNow();
              showToast(`已在 #${idx + 1} 号粘土盆种下【${sel.name}】！快点水壶浇水吧`);
            } else if (isReady) {
              const qty = seedMeta.yieldCount || 2;
              state.stock[seedMeta.flowerId] = (state.stock[seedMeta.flowerId] || 0) + qty;
              state.planterHarvested = (state.planterHarvested || 0) + 1;
              pot.seedId = null;
              pot.stage = 0;
              pot.wateredToday = false;
              Audio.playSuccessChime();
              updateTopHud();
              checkAllAchievements();
              if (state.mode === 'studio') renderFlowerTray();
              renderPlanterModal();
              autoSaveNow();
              showToast(`丰收啦！从窗台亲手剪下 +${qty} 枝新鲜【${fl ? fl.name : ''}】收入花材库！`);
            } else if (!pot.wateredToday) {
              pot.stage = Math.min(pot.maxStage, pot.stage + 1);
              pot.wateredToday = true;
              if (Audio && typeof Audio.playWaterPour === 'function') Audio.playWaterPour();
              else Audio.playMistSpray();
              spawnPotWaterDrops(card);
              updateTopHud();
              autoSaveNow();
              setTimeout(() => renderPlanterModal(), 420);
              showToast(pot.stage >= pot.maxStage
                ? `叮咚！窗台【${fl ? fl.name : ''}】绽放成熟啦，快点击收获吧！`
                : `清泉润土，【${fl ? fl.name : ''}】长高了一阶 (${pot.stage}/${pot.maxStage})！`);
            }
          });
        }
        potsHost.appendChild(card);
      });

      seedsHost.innerHTML = '';
      seeds.forEach((s) => {
        const fl = FLOWERS.find((x) => x.id === s.flowerId);
        const cnt = state.planterSeeds[s.id] || 0;
        const sc = document.createElement('div');
        sc.className = 'seed-card' + (state.selectedSeedId === s.id ? ' selected' : '');
        sc.innerHTML = `
          <img src="${fl ? fl.img : 'assets/fl_08.webp'}" alt="${s.name}" />
          <div class="seed-card-info">
            <strong>${s.name}</strong>
            <small>拥有 ${cnt} 颗 · 收获 +${s.yieldCount} 枝</small>
          </div>
          <button type="button" class="seed-buy-btn" data-buy-seed="${s.id}">+${s.seedCost} 买1颗</button>
        `;
        sc.addEventListener('click', (e) => {
          if (e.target && e.target.closest('.seed-buy-btn')) return;
          state.selectedSeedId = s.id;
          Audio.playUiClick();
          renderPlanterModal();
        });
        const buyBtn = sc.querySelector('.seed-buy-btn');
        if (buyBtn) {
          buyBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (state.coins < s.seedCost) {
              showToast('发光贝壳还差一点，先去营业或赶海赚些贝壳吧！');
              return;
            }
            state.coins -= s.seedCost;
            state.planterSeeds[s.id] = (state.planterSeeds[s.id] || 0) + 1;
            state.selectedSeedId = s.id;
            Audio.playCoin();
            updateTopHud();
            renderPlanterModal();
            autoSaveNow();
            showToast(`购入 1 颗【${s.name}】，已选中可直接点空花盆播种！`);
          });
        }
        seedsHost.appendChild(sc);
      });
    }

    function openPlanterModal() {
      setTownDrawerOpen(false);
      playBookOpenSfx();
      applyRainAutoWater();
      renderPlanterModal();
      $('planter-modal').classList.remove('hidden');
    }

    const btnOpenPlanter = $('btn-open-planter');
    if (btnOpenPlanter) btnOpenPlanter.addEventListener('click', openPlanterModal);
    const btnClosePlanter = $('btn-close-planter');
    if (btnClosePlanter) btnClosePlanter.addEventListener('click', () => $('planter-modal').classList.add('hidden'));

    // v6 干花手作台与神秘花语悬赏信弹窗开关 + 悬赏放弃按钮
    const btnOpenDryCraft = $('btn-open-drycraft');
    if (btnOpenDryCraft) btnOpenDryCraft.addEventListener('click', openDryCraftModal);
    const btnCloseDryCraft = $('btn-close-drycraft');
    if (btnCloseDryCraft) btnCloseDryCraft.addEventListener('click', () => {
      closeModalByIdSafe('drycraft-modal');
      Audio.playUiClick();
    });
    const btnOpenMystery = $('btn-open-mystery');
    if (btnOpenMystery) btnOpenMystery.addEventListener('click', openMysteryBoardModal);
    const btnCloseMystery = $('btn-close-mystery');
    if (btnCloseMystery) btnCloseMystery.addEventListener('click', () => {
      closeModalByIdSafe('mystery-modal');
      Audio.playUiClick();
    });
    const btnCancelMystery = $('btn-cancel-mystery');
    if (btnCancelMystery) btnCancelMystery.addEventListener('click', () => cancelMysteryMode(false));
    $('btn-open-story').addEventListener('click', () => { setTownDrawerOpen(false); openStoryModal(); });
    $('btn-close-story').addEventListener('click', () => $('story-modal').classList.add('hidden'));
    $('res-letter-teaser').addEventListener('click', openStoryModal);
    document.querySelectorAll('#story-tabs .story-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        Audio.playUiClick();
        setStoryTab(btn.getAttribute('data-story-tab'));
      });
    });
    const storyDiaryListEl = $('story-diary-list');
    if (storyDiaryListEl) {
      storyDiaryListEl.addEventListener('click', (e) => {
        const replayBtn = e.target && e.target.closest('[data-replay-chapter]');
        if (!replayBtn || replayBtn.disabled || replayBtn.classList.contains('locked')) return;
        const chId = replayBtn.getAttribute('data-replay-chapter');
        if (!chId) return;
        if (window.ClayStoryTheater && typeof window.ClayStoryTheater.playChapter === 'function') {
          Audio.playUiClick();
          $('story-modal').classList.add('hidden');
          window.ClayStoryTheater.playChapter(chId, {
            isReplay: true,
            onComplete: () => {
              updateTopHud();
            }
          });
        }
      });
    }
    const replayOnboardBtn = $('btn-replay-onboard');
    if (replayOnboardBtn) {
      replayOnboardBtn.addEventListener('click', () => {
        $('story-modal').classList.add('hidden');
        if (state.sandboxMode) {
          backToLobby();
        }
        if (window.ClayOnboarding && typeof window.ClayOnboarding.start === 'function') {
          settings.softGuide = true;
          saveSettings();
          window.ClayOnboarding.start(true);
          showToast('已重新开启无遮罩开店轻柔软引导');
        }
      });
    }
    $('btn-free-create').addEventListener('click', toggleSandboxMode);

    // 花艺美学课：蜜桃湾菜单打开四章花艺美学百科弹窗 (#guide-modal)，左侧竖排书签打开动态演示短片 (#guide-drawer)
    $('btn-open-guide').addEventListener('click', () => { openGuideModal(); });
    $('btn-side-guide-tab').addEventListener('click', () => setGuideDrawer(!state.guideOpen));
    $('btn-close-guide').addEventListener('click', () => setGuideDrawer(false));
    const btnCloseGuideModal = $('btn-close-guide-modal');
    if (btnCloseGuideModal) btnCloseGuideModal.addEventListener('click', () => { closeGuideModal(); Audio.playUiClick(); });
    const btnGuideModalVideo = $('btn-guide-modal-video');
    if (btnGuideModalVideo) {
      btnGuideModalVideo.addEventListener('click', () => {
        closeGuideModal();
        setGuideDrawer(true);
        Audio.playUiClick();
      });
    }
    const btnDrawerOpenEncyc = $('btn-drawer-open-encyclopedia');
    if (btnDrawerOpenEncyc) {
      btnDrawerOpenEncyc.addEventListener('click', () => openGuideModal());
    }

    // v9 插花台 28 花材分类筛选 & 晨市花材分类筛选
    document.querySelectorAll('#flower-cat-tabs .fcat-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-cat') || 'all';
        if (state.flowerCatFilter === cat) return;
        state.flowerCatFilter = cat;
        Audio.playUiClick();
        renderFlowerTray();
        const tray = $('flower-tray');
        if (tray) tray.scrollLeft = 0;
      });
    });
    document.querySelectorAll('#mkt-flower-cat-tabs .mkt-cat-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-cat') || 'all';
        if (state.marketCatFilter === cat) return;
        state.marketCatFilter = cat;
        Audio.playUiClick();
        renderMarket();
      });
    });

    // v9 包装纸高定 & 丝带高定工坊抽屉入口与切换
    const btnOpenWrapDes = $('btn-open-wrap-designer');
    if (btnOpenWrapDes) btnOpenWrapDes.addEventListener('click', () => openCraftDrawer('wrap'));
    const btnOpenRibDes = $('btn-open-ribbon-designer');
    if (btnOpenRibDes) btnOpenRibDes.addEventListener('click', () => openCraftDrawer('ribbon'));
    const btnMiniRibDes = $('btn-ribbon-designer-mini');
    if (btnMiniRibDes) btnMiniRibDes.addEventListener('click', () => openCraftDrawer('ribbon'));
    const btnCloseCraft = $('btn-close-craft-drawer');
    if (btnCloseCraft) btnCloseCraft.addEventListener('click', () => { closeCraftDrawer(); Audio.playUiClick(); });
    document.querySelectorAll('#craft-customizer-drawer .craft-mode-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        Audio.playUiClick();
        setCraftDrawerTab(btn.getAttribute('data-craft-tab') || 'wrap');
      });
    });

    // v9 外婆小纸条交互（一键改用推荐工具 / 关闭 / 翻阅五把剪刀图鉴）
    const btnCloseGtn = $('btn-close-grandma-note');
    if (btnCloseGtn) btnCloseGtn.addEventListener('click', () => { hideGrandmaToolNote(); Audio.playUiClick(); });
    const btnUseRec = $('btn-grandma-use-rec');
    if (btnUseRec) {
      btnUseRec.addEventListener('click', () => {
        const fn = pendingGrandmaRecAction;
        hideGrandmaToolNote();
        if (typeof fn === 'function') fn();
      });
    }
    const btnGtnGuide = $('btn-grandma-open-tools-guide');
    if (btnGtnGuide) {
      btnGtnGuide.addEventListener('click', () => {
        hideGrandmaToolNote();
        openGuideModal('tools');
      });
    }

    // 四堂美学演示短片切换与播放器控制
    document.querySelectorAll('#lesson-tabs .l-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-lesson'));
        syncLessonInfo(idx);
        if (tutPlayer) {
          tutPlayer.setLesson(idx, false);
          $('btn-tut-play').textContent = '暂停';
        }
      });
    });

    $('btn-tut-play').addEventListener('click', () => {
      if (!tutPlayer) return;
      const p = tutPlayer.togglePlay();
      $('btn-tut-play').textContent = p ? '暂停' : '播放';
    });
    $('btn-tut-replay').addEventListener('click', () => {
      if (!tutPlayer) return;
      tutPlayer.replay();
      $('btn-tut-play').textContent = '暂停';
    });
    $('btn-tut-voice').addEventListener('click', () => {
      if (!tutPlayer) return;
      const on = tutPlayer.toggleVoice();
      const b = $('btn-tut-voice');
      b.textContent = on ? '语音开' : '语音讲解';
      b.classList.toggle('voice-on', on);
      showToast(on ? '已开启温柔中文花艺语音讲解' : '已关闭语音讲解');
    });
    $('btn-apply-demo').addEventListener('click', applyLessonDemoToWorkbench);

    $('btn-start-arrange').addEventListener('click', () => {
      Audio.playCeramicClink();
      enterStudio();
    });
    $('btn-ask-deeper').addEventListener('click', askCurrentCustomerDeeper);
    $('weather-pill').addEventListener('click', () => {
      const w = getCurrentWeather();
      const r = getCurrentRank();
      showToast(`${w.label}（${w.trendText}）｜${r.name}：${r.desc}`);
    });
    $('btn-lobby-market').addEventListener('click', openMarket);
    $('btn-open-market').addEventListener('click', openMarket);
    $('btn-close-market').addEventListener('click', returnToFlowerShop);
    document.querySelectorAll('#mkt-tabs .mkt-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        Audio.playUiClick();
        setMarketTab(btn.getAttribute('data-mkt-tab'));
      });
    });
    const btnBuyBlindBox = $('btn-buy-blindbox');
    if (btnBuyBlindBox) btnBuyBlindBox.addEventListener('click', buyBlindBoxBasket);
    const btnCloseBbReveal = $('btn-close-bb-reveal');
    if (btnCloseBbReveal) {
      btnCloseBbReveal.addEventListener('click', () => {
        const revBox = $('mkt-blindbox-reveal');
        if (revBox) revBox.classList.add('hidden');
      });
    }
    document.querySelectorAll('#set-bgm-tracks .track-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tid = btn.getAttribute('data-track');
        if (tid !== 'waltz' && !hasGramophone()) {
          showToast('先去「蜜桃湾 · 晨市」安放「古董留声机（300 贝壳）」即可解锁全部 3 首治愈曲风！');
          return;
        }
        state.bgmTrack = tid;
        if (Audio && typeof Audio.setBgmTrack === 'function') Audio.setBgmTrack(tid);
        if (Audio && Audio.playMenuConfirm) Audio.playMenuConfirm();
        syncLobbyDecorAndUnlocks();
        autoSaveNow();
        const tObj = (BGM_TRACKS || []).find((x) => x.id === tid);
        showToast(`留声机已换片：《${tObj ? tObj.name : tid}》`);
      });
    });

    $('btn-open-album').addEventListener('click', () => {
      setTownDrawerOpen(false);
      playBookOpenSfx();
      renderAlbum();
      $('album-modal').classList.remove('hidden');
    });
    $('btn-close-album').addEventListener('click', () => $('album-modal').classList.add('hidden'));

    // 作品集筛选切换（全部 / ⭐ 我的精选）
    document.querySelectorAll('#portfolio-tabs .p-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.albumFilter = btn.getAttribute('data-filter');
        renderAlbum();
      });
    });

    // 插花台随时「📌 收藏作品」弹窗控制
    $('btn-collect-work').addEventListener('click', openCollectModal);
    $('btn-confirm-collect').addEventListener('click', confirmCollectWork);
    $('btn-cancel-collect').addEventListener('click', () => $('collect-modal').classList.add('hidden'));
    $('collect-name-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') confirmCollectWork();
    });

    // 结算弹窗一键星标最新作品进精选集并摆上前厅展台
    $('btn-star-latest').addEventListener('click', () => {
      const item = state.album.find((x) => x.id === state.lastSavedWorkId);
      if (!item) return;
      item.favorite = !item.favorite;
      savePortfolio();
      Audio.playCoin();
      updateTopHud();
      const starLbl = $('star-latest-label');
      if (starLbl) starLbl.textContent = item.favorite ? '已入精选集' : '收入精选集';
      showToast(item.favorite ? '已加入精选集并摆上花房前厅展台' : '已取消精选标记');
    });

    $('btn-mute').addEventListener('click', () => {
      const m = Audio.toggleMute();
      settings.muted = !!m;if(m)
      saveSettings();
      syncMuteIcon();
      showToast(m ? '已关闭音乐与音效' : '已开启童话八音盒音效');
    });

    // 插花台精细修剪与微调控件（每步操作均可一键撤回）
    $('btn-trim').addEventListener('click', () => {
      const snapBefore = workbench.getSnapshot();
      const stockBefore = { ...state.stock };
      const res = workbench.trimSelectedStem();
      if (!res) return;
      if (!res.trimmed) {
        showToast(res.msg);
      } else {
        undoStack.push({ wb: snapBefore, stock: stockBefore });
        if (undoStack.length > 30) undoStack.shift();
        updateGlobalOps();
        const curStem = workbench.stems.find((s) => s.uid === workbench.selectedUid);
        const revived = markRescueStemRevived(curStem);
        if (!revived) {
          if (Audio.playDeleaf) Audio.playDeleaf(); else Audio.playScissorsSnip();
        }
        updateInspector(curStem);
        updateStudioGuidance();
        markPractice(1);
        notifyOnboard('stem_adjusted', { action: 'trim' });
      }
    });
    $('btn-deleaf').addEventListener('click', () => {
      const selected = workbench.stems.find(s => s.uid === workbench.selectedUid);
      if (selected && state.morning?.leaves && !window.ClayShopData.FLOWERS.find(f=>f.id===selected.flowerId)?.noLeafImg) {
        if (!selected.morningLeaf && workbench.stems.filter(s=>s.morningLeaf).length >= state.morning.leaves) return;
        pushUndoState();
        selected.morningLeaf = !selected.morningLeaf;
        Audio.playPlaceStem();
        updateInspector(selected);
        showToast(selected.morningLeaf ? '添上清晨留下的配叶' : '配叶已放回小篮');
        return;
      }
      const snapBefore = workbench.getSnapshot();
      const stockBefore = { ...state.stock };
      const res = workbench.toggleLeafSelectedStem();
      if (!res) return;
      if (!res.ok) {
        showToast(res.msg);
      } else {
        undoStack.push({ wb: snapBefore, stock: stockBefore });
        if (undoStack.length > 30) undoStack.shift();
        updateGlobalOps();
        const curStem = workbench.stems.find((s) => s.uid === workbench.selectedUid);
        const revived = markRescueStemRevived(curStem);
        if (!revived) {
          if (Audio.playDeleaf) Audio.playDeleaf(); else Audio.playScissorsSnip();
          showToast(res.noLeaf ? `已摘除【${res.name}】多余花叶` : `已恢复【${res.name}】花叶`);
        }
        updateInspector(curStem);
        checkTwistProgress();
        markPractice(2);
        notifyOnboard('stem_adjusted', { action: 'deleaf' });
      }
    });
    const pad=$('stem-pad');
    let held=null;
    function releasePad(){
      if(held)clearTimeout(held.timer);
      held=null;
    }
    pad.addEventListener('pointerdown',e=>{
      const b=e.target.closest('[data-step]');
      if(!b||b.disabled||e.button!==0||held)return;
      b.setPointerCapture(e.pointerId);
      const press=held={id:e.pointerId,saved:false};
      function repeat(){
        if(held!==press||!b.getClientRects().length||!workbench.stems.length)return releasePad();
        adjustBranch(b,press);
        press.timer=setTimeout(repeat,155);
      }
      adjustBranch(b,press);
      press.timer=setTimeout(repeat,410);
    });
    for(const name of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(name,e=>{if(held?.id===e.pointerId)releasePad()});
    window.addEventListener('blur',releasePad);
    pad.addEventListener('contextmenu',e=>e.preventDefault());
    pad.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b||b.disabled||b.dataset.step&&e.detail>0)return;
      if(b.id==='pad-help')return padGuide($('pad-guide').hidden);
      if(b.id==='pad-undo'){releasePad();return performUndo()}
      adjustBranch(b);
    });
    function adjustBranch(b,press){
      const list=workbench.stems;
      function saveStep(){
        if(press?.saved)return;
        pushUndoState();
        if(press)press.saved=true;
        Audio.playPlaceStem();
      }
      if(!b||!list.length)return;
      let i=list.findIndex(s=>s.uid===workbench.selectedUid);
      if(i<0)i=list.length-1;
      if(b.id==='pad-next'){workbench.selectStem(list[(i+1)%list.length].uid);return}
      if(b.id==='pad-tie'){
        const color=workbench.ribbonColor||({moon:'star',velvet:'berry',berry:'berry',paris:'sakura',bay:'sakura'}[document.documentElement.dataset.shop]||'gold');
        pushUndoState();workbench.setRibbonColor(color);Audio.playCeramicClink();syncRibbonButtons();
        return;
      }
      const stem=list[i],k=b.dataset.step;
      if(workbench.selectedUid!==stem.uid)workbench.selectStem(stem.uid);
      const delta={up:['yLift',.035,-.1,.09],down:['yLift',-.035,-.1,.09],left:['xOffset',-.14,-.65,.65],right:['xOffset',.14,-.65,.65],tall:['heightScale',.07,.62,1.32],short:['heightScale',-.07,.62,1.32]}[k];
      if(delta){
        const [field,step,min,max]=delta;
        const next=Math.max(min,Math.min(max,stem[field]+step));
        if(next===stem[field])return;
        saveStep();stem[field]=next;
      }else{
        const ordered=[...list].sort((a,b)=>a.zLayer-b.zLayer);
        const index=ordered.indexOf(stem),to=index+(k==='front'?1:-1);
        if(!ordered[to])return;
        saveStep();
        [ordered[index],ordered[to]]=[ordered[to],ordered[index]];
        ordered.forEach((item,z)=>item.zLayer=z);
      }
      updateInspector(stem);updateStudioGuidance();
      notifyOnboard('stem_adjusted',{action:k});
    }
    $('btn-tilt-l').addEventListener('click', () => {
      pushUndoState();
      const curStem = workbench.stems.find((s) => s.uid === workbench.selectedUid);
      workbench.tiltSelectedStem(-0.11);
      if (!markRescueStemRevived(curStem)) Audio.playPlaceStem();
      updateStudioGuidance();
      notifyOnboard('stem_adjusted', { action: 'tilt' });
    });
    $('btn-tilt-r').addEventListener('click', () => {
      pushUndoState();
      const curStem = workbench.stems.find((s) => s.uid === workbench.selectedUid);
      workbench.tiltSelectedStem(0.11);
      if (!markRescueStemRevived(curStem)) Audio.playPlaceStem();
      updateStudioGuidance();
      notifyOnboard('stem_adjusted', { action: 'tilt' });
    });
    $('btn-flip').addEventListener('click', () => {
      pushUndoState();
      const curStem = workbench.stems.find((s) => s.uid === workbench.selectedUid);
      workbench.flipSelectedStem();
      if (!markRescueStemRevived(curStem)) Audio.playPlaceStem();
      notifyOnboard('stem_adjusted', { action: 'flip' });
    });
    $('btn-layer').addEventListener('click', () => {
      pushUndoState();
      const curStem = workbench.stems.find((s) => s.uid === workbench.selectedUid);
      workbench.toggleLayerSelectedStem();
      if (!markRescueStemRevived(curStem)) {
        Audio.playPlaceStem();
        showToast('已切换该花枝前后遮挡层次');
      }
      markPractice(2);
      notifyOnboard('stem_adjusted', { action: 'layer' });
    });
    $('btn-remove').addEventListener('click', () => {
      if (!workbench.selectedUid) return;
      pushUndoState();
      const removed = workbench.removeSelectedStem();
      if (removed) {
        state.stock[removed.flowerId] = (state.stock[removed.flowerId] || 0) + 1;
        Audio.playPlaceStem();
        renderFlowerTray();
        updateStudioCount();
        BayBasin.putBack(removed.flowerId);
        showToast('已将花枝放回贝壳花槽');
      }
    });

    $('btn-undo').addEventListener('click', performUndo);
    $('btn-clear-vase').addEventListener('click', clearAllStems);

    // ============ v4/v7 第 7 日多结局暖灯花祭终章毕业盛典 + 主题化 1080×1350 可保存毕业纪念证书 ============
    function getResolvedFinaleProfile() {
      const theaterState = getStoryTheaterState();
      if (window.ClayStoryEchoes && typeof window.ClayStoryEchoes.resolveEndingProfile === 'function') {
        return window.ClayStoryEchoes.resolveEndingProfile(state, theaterState);
      }
      return null;
    }

    function isDarkHexColor(hex) {
      if (typeof hex !== 'string') return false;
      const cleaned = hex.trim().replace(/^#/, '');
      const full = cleaned.length === 3
        ? cleaned.split('').map((c) => c + c).join('')
        : cleaned;
      if (!/^[0-9a-fA-F]{6}$/.test(full)) return false;
      const r = parseInt(full.slice(0, 2), 16);
      const g = parseInt(full.slice(2, 4), 16);
      const b = parseInt(full.slice(4, 6), 16);
      return (0.299 * r + 0.587 * g + 0.114 * b) < 128;
    }

    function openFinaleModal() {
      state.finaleCompleted = true;
      checkAllAchievements();
      autoSaveNow();
      const festStage = state.festivalStage || 0;
      const theaterState = getStoryTheaterState();
      const profile = getResolvedFinaleProfile();
      const finaleModal = $('finale-modal');
      const rawThemeKey = (profile && profile.themeKey) || theaterState.festivalTheme || 'gold';
      const themeKey = ['gold', 'sakura', 'starlight'].includes(rawThemeKey) ? rawThemeKey : 'gold';
      if (finaleModal) {
        finaleModal.classList.remove('finale-theme-gold', 'finale-theme-sakura', 'finale-theme-starlight');
        finaleModal.classList.add(`finale-theme-${themeKey}`);
      }

      const kicker = $('finale-kicker');
      const endingBadge = $('finale-ending-badge');
      const title = $('finale-title');
      const epi = $('finale-epilogue');
      if (profile) {
        const themeLabel = (profile.themePalette && profile.themePalette.label) ? profile.themePalette.label : '';
        if (kicker) kicker.textContent = profile.kicker || (festStage >= 3 ? 'GRAND FINALE · 黄金暖灯花祭全镇盛典' : 'GRAND FINALE · DAY 07 蜜桃湾暖灯花祭');
        if (endingBadge) {
          const badgeParts = [profile.title, themeLabel].filter(Boolean);
          if (badgeParts.length) {
            endingBadge.innerHTML = `${ic('sparkle', 'clay-ic-xs')} <span>${escapeHtmlLite(badgeParts.join(' · '))}</span>`;
            endingBadge.classList.remove('hidden');
          } else {
            endingBadge.classList.add('hidden');
          }
        }
        if (title) title.textContent = profile.headline || profile.title || '暖灯花祭圆满点亮 · 蜜桃湾永远为你留一盏灯';
        if (epi) epi.textContent = profile.epilogue || epi.textContent;
      } else {
        if (endingBadge) endingBadge.classList.add('hidden');
        if (kicker) kicker.textContent = festStage >= 3 ? 'GRAND FINALE · 黄金暖灯花祭全镇盛典' : 'GRAND FINALE · DAY 07 蜜桃湾暖灯花祭';
        if (title) title.textContent = festStage >= 3 ? '星空花拱下，蜜桃湾的暖灯永远为你长明' : '暖灯花祭圆满点亮 · 蜜桃湾永远为你留一盏灯';
        if (epi) {
          epi.textContent = festStage >= 3
            ? '七日归乡旅程与三阶段暖灯花祭全部圆满达成！湖畔星空花拱下灯火长明，阿莫、露露、布朗爷爷、薇薇安、诺亚、玛莎奶奶和店宠麦芽齐聚举杯——谢谢你用一束束鲜花，照亮了小镇也温柔治愈了自己。'
            : '七日童话主线全部通关！蜜桃湾 7 盏暖灯全部重新点亮，全镇居民与橘猫麦芽围在原木柜台前向你道谢。接下来可随时进入无尽自由花房，继续筹备花祭、种花与收集秘典！';
        }
      }
      const bq = Math.max(state.totalDelivered || 0, state.album.length, state.completedStoryIds.length);
      if ($('fn-bouquets')) $('fn-bouquets').textContent = `${bq} 束`;
      if ($('fn-streak')) $('fn-streak').textContent = `×${Math.max(state.bestStreak || 0, state.sStreak || 0)}`;
      if ($('fn-combos')) $('fn-combos').textContent = `${(state.discoveredCombos || []).length} / ${(FLORAL_COMBOS || []).length}`;
      if ($('fn-keepsakes')) $('fn-keepsakes').textContent = `${(state.ownedKeepsakes || []).length} / 6`;
      if ($('fn-badges')) $('fn-badges').textContent = `${(state.unlockedAchievements || []).length} / ${(SHOP_ACHIEVEMENTS || []).length}`;
      if ($('fn-festival')) $('fn-festival').textContent = `${festStage} / 3`;
      if ($('finale-endless-label')) $('finale-endless-label').textContent = state.freeMode ? '返回无尽自由花房' : '踏入无尽自由花房模式';
      if (finaleModal) finaleModal.classList.remove('hidden');
      Audio.playSuccessChime();
      if (Audio && typeof Audio.playComboResonance === 'function') setTimeout(() => Audio.playComboResonance(), 240);
    }
    window._openFinaleModal = openFinaleModal;

    async function composeFinaleCertificate() {
      const W = 1080, H = 1350;
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      const loadIm = (src) => new Promise((res) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = () => res(null);
        im.src = window.bayImages?.[src] || src;
      });

      const profile = getResolvedFinaleProfile();
      const pal = (profile && profile.themePalette) || {
        bg1: '#fffdf4',
        bg2: '#f3dfba',
        border: '#b47c32',
        accent: '#9a6220',
        seal1: '#fff2bc',
        seal2: '#e2a93f',
        seal3: '#9c6216',
        label: '琥珀暖金'
      };
      const darkBg = isDarkHexColor(pal.bg1) || isDarkHexColor(pal.bg2);
      const textMain = darkBg ? '#fff7e6' : (pal.ink || '#472508');
      const textSub = darkBg ? '#dce6ff' : (pal.accent || '#7b4d1e');
      const textQuote = darkBg ? '#f1f5ff' : (pal.ink || '#5e3916');
      const textMuted = darkBg ? '#bfd0f5' : (pal.accent || '#8b6134');
      const cardFill = darkBg ? 'rgba(255, 255, 255, 0.11)' : 'rgba(255, 253, 246, 0.94)';
      const castFill = darkBg ? 'rgba(255, 255, 255, 0.09)' : 'rgba(255, 252, 244, 0.78)';

      // 主题羊皮纸/星夜底与双层雕花边
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, pal.bg1 || '#fffdf4');
      bg.addColorStop(1, pal.bg2 || '#f3dfba');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = pal.border || '#b47c32';
      ctx.lineWidth = 6;
      ctx.strokeRect(34, 34, W - 68, H - 68);
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = pal.border || '#b47c32';
      ctx.lineWidth = 2;
      ctx.strokeRect(50, 50, W - 100, H - 100);
      ctx.restore();

      // 顶部标题与专属结局称号徽带
      ctx.textAlign = 'center';
      ctx.fillStyle = darkBg ? (pal.seal1 || '#ffe8a8') : (pal.accent || '#9a6220');
      ctx.font = '700 21px "Microsoft YaHei", sans-serif';
      const themeTagText = pal.label ? ` · ${pal.label}花祭典藏` : '';
      ctx.fillText(`PEACH BAY  ·  FLORIST · OAK TOWN FESTIVAL${themeTagText}`, W / 2, 108);

      ctx.fillStyle = textMain;
      ctx.font = '900 50px "Songti SC", "Microsoft YaHei", serif';
      ctx.fillText('蜜桃湾多灵球的花店 · 首席花艺师证书', W / 2, 174);

      const endingTitleText = (profile && profile.title) ? profile.title : '多灵球的花店 · 首席守灯人';
      ctx.save();
      const pillW = Math.min(820, Math.max(460, endingTitleText.length * 32 + 96));
      const pillX = (W - pillW) / 2;
      const pillY = 196;
      const pillH = 48;
      ctx.fillStyle = darkBg ? 'rgba(255, 232, 168, 0.16)' : 'rgba(255, 250, 238, 0.88)';
      ctx.strokeStyle = pal.border || '#b47c32';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(pillX, pillY, pillW, pillH, 24);
      } else {
        ctx.rect(pillX, pillY, pillW, pillH);
      }
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = darkBg ? (pal.seal1 || '#fff2c2') : (pal.accent || '#8c5318');
      ctx.font = '800 26px "Songti SC", "Microsoft YaHei", serif';
      ctx.fillText(`✦ ${endingTitleText} ✦`, W / 2, pillY + 33);
      ctx.restore();

      ctx.fillStyle = textSub;
      ctx.font = '600 22px "Microsoft YaHei", sans-serif';
      const rawSub = (profile && profile.certSubtitle) ? String(profile.certSubtitle) : '';
      const certSubText = (rawSub && !rawSub.includes(endingTitleText))
        ? rawSub
        : `七日归乡主线圆满通关纪念 · ${pal.label || '琥珀暖金'}花祭典藏`;
      ctx.fillText(certSubText, W / 2, 276);

      // 加载并绘制全镇 6 位居民 + 橘猫麦芽全家福
      const castSrcs = [
        'assets/npc_01.webp', 'assets/npc_02.webp', 'assets/npc_03.webp',
        'assets/npc_04.webp', 'assets/npc_05.webp', 'assets/npc_06.webp', 'assets/shop_cat.webp'
      ];
      const castImgs = await Promise.all(castSrcs.map(loadIm));
      ctx.fillStyle = castFill;
      ctx.strokeStyle = pal.border || 'rgba(196, 146, 72, 0.55)';
      ctx.lineWidth = 2;
      ctx.fillRect(78, 304, W - 156, 238);
      ctx.strokeRect(78, 304, W - 156, 238);

      const names = ['阿莫', '露露', '布朗爷爷', '薇薇安', '玛莎奶奶', '诺亚', '麦芽'];
      castImgs.forEach((im, idx) => {
        const cx = 152 + idx * 129;
        if (im) {
          const isCat = idx === 6;
          const dh = isCat ? 110 : 158;
          const dw = dh * (im.naturalWidth / Math.max(1, im.naturalHeight));
          ctx.drawImage(im, cx - dw / 2, (isCat ? 492 : 490) - dh, dw, dh);
        }
        ctx.fillStyle = darkBg ? '#f3e7cf' : '#5a3410';
        ctx.font = '700 20px "Microsoft YaHei", sans-serif';
        ctx.fillText(names[idx], cx, 524);
      });

      // 6 项生涯纪念数据牌
      const bq = Math.max(state.totalDelivered || 0, state.album.length, state.completedStoryIds.length);
      const stats = [
        ['手作童话花束', `${bq} 束`],
        ['最高暖灯连胜', `×${Math.max(state.bestStreak || 0, state.sStreak || 0)}`],
        ['秘传花语秘典', `${(state.discoveredCombos || []).length} / ${(FLORAL_COMBOS || []).length}`],
        ['故友柜台信物', `${(state.ownedKeepsakes || []).length} / 6`],
        ['花房荣誉勋章', `${(state.unlockedAchievements || []).length} / ${(SHOP_ACHIEVEMENTS || []).length}`],
        ['暖灯花祭灯火', `${state.festivalStage || 0} / 3`]
      ];
      stats.forEach((pair, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const bx = 92 + col * 308;
        const by = 582 + row * 136;
        ctx.fillStyle = cardFill;
        ctx.strokeStyle = pal.border || 'rgba(196, 146, 72, 0.58)';
        ctx.lineWidth = 2;
        ctx.fillRect(bx, by, 282, 112);
        ctx.strokeRect(bx, by, 282, 112);
        ctx.fillStyle = textMuted;
        ctx.font = '700 22px "Microsoft YaHei", sans-serif';
        ctx.fillText(pair[0], bx + 141, by + 44);
        ctx.fillStyle = textMain;
        ctx.font = '900 36px "Microsoft YaHei", sans-serif';
        ctx.fillText(pair[1], bx + 141, by + 90);
      });

      // 外婆手写闭幕题词
      ctx.fillStyle = textQuote;
      ctx.font = 'italic 700 28px "Songti SC", "Microsoft YaHei", serif';
      ctx.fillText('“花艺从来不只是把花插进瓶子——', W / 2, 932);
      ctx.fillText('它是替笨拙的人类说出爱、告别、勇气与原谅的魔法。”', W / 2, 976);
      ctx.fillStyle = textMuted;
      ctx.font = '600 22px "Microsoft YaHei", sans-serif';
      ctx.fillText(`颁发日期：${formatDateShort()}  ·  蜜桃湾多灵球的花店全体居民联署`, W / 2, 1044);

      // 底部主题色立体火漆毕业印章
      const sx = W / 2, sy = 1175;
      const wg = ctx.createRadialGradient(sx - 24, sy - 24, 6, sx, sy, 74);
      wg.addColorStop(0, pal.seal1 || '#fff2bc');
      wg.addColorStop(0.36, pal.seal2 || '#e2a93f');
      wg.addColorStop(1, pal.seal3 || '#9c6216');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(sx, sy, 70, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.seal1 || '#fff5cf';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.save();
      ctx.shadowColor = 'rgba(24, 12, 18, 0.58)';
      ctx.shadowBlur = 5;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 1.5;
      ctx.fillStyle = '#fffdf4';
      ctx.font = '900 26px "Songti SC", "Microsoft YaHei", serif';
      ctx.fillText('暖灯', sx, sy - 6);
      ctx.fillText('终章', sx, sy + 28);
      ctx.restore();

      return c.toDataURL('image/png');
    }

    const btnFinaleCert = $('btn-finale-cert');
    if (btnFinaleCert) {
      btnFinaleCert.addEventListener('click', async () => {
        Audio.playWaxSeal();
        const profile = getResolvedFinaleProfile();
        const certUrl = await composeFinaleCertificate();
        state.currentShareDataUrl = certUrl;
        state.currentShareTitle = (profile && profile.title)
          ? `多灵球的花店·${profile.title}`
          : '多灵球的花店·首席花艺师毕业证书';
        $('share-poster-img').src = certUrl;
        const endingTag = (profile && profile.title) ? `荣获【${profile.title}】称号，` : '';
        $('share-caption-text').value =
          `我通关了《多灵球的花店 · 蜜桃海边》七日归乡主线！${endingTag}点亮蜜桃湾暖灯花祭，收获 ${(state.unlockedAchievements || []).length}/${(SHOP_ACHIEVEMENTS || []).length} 枚荣誉勋章与 ${(state.discoveredCombos || []).length}/${(FLORAL_COMBOS || []).length} 组秘传花语！`;
        $('share-modal').classList.remove('hidden');
      });
    }
    const btnFinaleEndless = $('btn-finale-endless');
    if (btnFinaleEndless) {
      btnFinaleEndless.addEventListener('click', () => {
        $('finale-modal').classList.add('hidden');
        if (!state.freeMode) {
          state.freeMode = true;
          state.orderIndex = 0;
          state.currentOrder = null;
          updateTopHud();
          autoSaveNow();
          presentCurrentCustomer(true);
          showToast('已踏入「无尽自由花房模式」，蜜桃湾的暖灯永远为你亮起！');
        }
      });
    }
    const btnReplayFinale = $('btn-replay-finale');
    if (btnReplayFinale) {
      btnReplayFinale.addEventListener('click', () => {
        $('story-modal').classList.add('hidden');
        openFinaleModal();
      });
    }
    const btnNextFreePrompt = $('btn-next-free-prompt');
    if (btnNextFreePrompt) {
      btnNextFreePrompt.addEventListener('click', () => {
        state.freePromptIdx = ((state.freePromptIdx || 0) + 1) % (FREE_CREATE_PROMPTS ? FREE_CREATE_PROMPTS.length : 1);
        Audio.playUiClick();
        syncFreePromptBar();
      });
    }

    // 键盘快捷键：Esc 优雅关闭最顶层弹窗；插花台 Ctrl+Z 撤回、Delete 取回、1/2/3 切换时光光影！
    window.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName || '').toLowerCase();
      if (e.key === 'Escape') {
        const modalIds = [
          'story-theater-modal', 'guide-modal',
          'share-modal', 'collect-modal', 'seal-modal',
          'drycraft-modal', 'mystery-modal', 'planter-modal',
          'story-modal', 'album-modal', 'settings-modal', 'save-modal',
          'result-modal', 'finale-modal'
        ];
        for (const mid of modalIds) {
          const mel = $(mid);
          if (mel && !mel.classList.contains('hidden')) {
            closeModalByIdSafe(mid);
            Audio.playUiClick();
            return;
          }
        }
        const gNote = $('grandma-tool-note');
        if (gNote && !gNote.classList.contains('hidden')) { hideGrandmaToolNote(); Audio.playUiClick(); return; }
        if (state.craftDrawerOpen) { closeCraftDrawer(); Audio.playUiClick(); return; }
        if (state.guideOpen) { setGuideDrawer(false); return; }
        setTownDrawerOpen(false);
        return;
      }
      if (state.mode !== 'studio') return;
      if (tag === 'input' || tag === 'textarea' || !$('collect-modal').classList.contains('hidden') || !$('seal-modal').classList.contains('hidden') || !$('share-modal').classList.contains('hidden')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        performUndo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && workbench.selectedUid) {
        e.preventDefault();
        $('btn-remove').click();
      } else if (e.key === '1' || e.key === '2' || e.key === '3') {
        const modeMap = { '1': 'morning', '2': 'lantern', '3': 'starlight' };
        const m = modeMap[e.key];
        state.studioLighting = m;
        if (workbench && typeof workbench.setLightingMode === 'function') workbench.setLightingMode(m);
        if (window.ClayAAARenderer && typeof window.ClayAAARenderer.setStudioMood === 'function') {
          window.ClayAAARenderer.setStudioMood(m);
        }
        if (Audio && typeof Audio.playLampSwitch === 'function') Audio.playLampSwitch();
        renderVesselRail();
      }
    });

    $('btn-deliver').addEventListener('click', onDeliverButtonClick);
    $('btn-back-lobby').addEventListener('click', backToLobby);

    // 柜台当面交付反馈视图按钮（主推进 + 可选明信片 + 快捷拆信 + 一键柜台精选）
    $('btn-deliv-next').addEventListener('click', proceedNextCustomerFromCounter);
    $('btn-deliv-postcard').addEventListener('click', () => openSealModal(true));
    $('btn-deliv-open-letter').addEventListener('click', openStoryModal);
    $('btn-deliv-star').addEventListener('click', () => {
      const item = state.album.find((x) => x.id === state.lastSavedWorkId);
      if (!item) return;
      item.favorite = !item.favorite;
      savePortfolio();
      Audio.playCoin();
      updateTopHud();
      const delivStarLbl = $('deliv-star-label');
      if (delivStarLbl) delivStarLbl.textContent = item.favorite ? '已摆柜台精选' : '摆上柜台精选';
      showToast(item.favorite ? '已摆上前景贝壳柜台展示，全店人气小费 +10%' : '已取消柜台精选');
    });

    // 💌 手写花语签 + 火漆封蜡交付仪式弹窗绑定
    document.querySelectorAll('#blessing-chips .bl-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#blessing-chips .bl-chip').forEach((b) => b.classList.toggle('active', b === btn));
        $('seal-blessing-input').value = btn.getAttribute('data-msg');
      });
    });
    document.querySelectorAll('.wax-dot').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.classList.contains('locked')) {
          showToast('在晨市珍藏「星空与樱粉鎏金火漆盒（260 贝壳）」后即可解锁这款限定印色！');
          return;
        }
        state.selectedWax = btn.getAttribute('data-wax');
        document.querySelectorAll('.wax-dot').forEach((b) => b.classList.toggle('active', b === btn));
        Audio.playCeramicClink();
      });
    });
    $('btn-stamp-seal').addEventListener('click', () => {
      const btn = $('btn-stamp-seal');
      btn.classList.add('stamping');
      Audio.playWaxSeal();
      const msg = ($('seal-blessing-input').value || '').trim();
      setTimeout(() => {
        btn.classList.remove('stamping');
        handleDeliver(msg, state.selectedWax);
      }, 220);
    });
    $('btn-seal-skip').addEventListener('click', () => handleDeliver('', 'gold'));
    $('btn-seal-cancel').addEventListener('click', () => $('seal-modal').classList.add('hidden'));

    // 前厅镇店展品点击暖心提示
    ['showcase-window', 'showcase-counter'].forEach((sid) => {
      const el = $(sid);
      if (el) {
        el.addEventListener('click', () => {
          const t = el.dataset.workTitle || '精选代表作';
          Audio.playCoin();
          showToast(`镇店展品《${t}》· 为花房带来全店人气小费 +10%`);
        });
      }
    });

    // 结算页一键打开「发朋友圈 / 微信分享」弹窗
    $('btn-share-wechat').addEventListener('click', () => {
      const latest = state.album.find((x) => x.id === state.lastSavedWorkId) || state.album[0];
      openShareModal(latest, state.lastPostcardDataUrl);
    });
    $('btn-close-share').addEventListener('click', () => $('share-modal').classList.add('hidden'));
    $('btn-share-native').addEventListener('click', triggerNativeShare);
    $('btn-share-copy').addEventListener('click', async () => {
      const ok = await copyTextSafe($('share-caption-text').value || '');
      showToast(ok ? '已复制分享配文，直接粘贴即可' : '请手动全选上方文案复制哦');
    });
    $('btn-share-download').addEventListener('click', () => {
      if (!state.currentShareDataUrl) return;
      const a = document.createElement('a');
      a.href = state.currentShareDataUrl;
      a.download = `WarmLantern_Moments_${state.currentShareTitle}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('已保存 1080×1440 高清晒图海报');
    });

    $('btn-save-postcard').addEventListener('click', () => {
      if (!state.lastPostcardDataUrl) return;
      const a = document.createElement('a');
      a.href = state.lastPostcardDataUrl;
      a.download = `WarmLanternClayAtelier_Postcard_${state.album.length}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('已保存高清毛绒瓶花明信片 (PNG)！');
    });
    $('btn-next-step').addEventListener('click', advanceAfterDelivery);

    $('btn-dayend-market').addEventListener('click', () => {
      marketFromClosing=true;
      $('dayend-modal').classList.add('hidden');
      openMarket();
    });
    $('btn-next-day').addEventListener('click', () => {
      if(!FlowerBooks.book(state).closing)return;
      state.salesBook=ledger(state);
      if(!FlowerBooks.settle(state,FLOWERS))return;
      $('btn-next-day').disabled=true;
      Audio.playCoin();
      state.business.decorToday=0;$('furnish').open=false;state.morning = BayMorning.fresh();
      $('dayend-modal').classList.add('hidden');
      state.dayEarned = 0;
      state.weatherOverride = null;
      state.tempTipBonus = 0;
      state.rescueInjectedForOrder = null;
      state.blindBoxBoughtToday = 0;
      state.plazaClaimedToday = false;
      state.plazaLanternWishedToday = false;
      state.plazaLanternsToday = [];
      state.catGiftClaimedToday = false;
      (state.planterPots || []).forEach((pot) => {
        if (pot.seedId && pot.stage < pot.maxStage) pot.wateredToday = false;
      });
      state.beachDigsLeft = getDailyBeachDigs();
      state.beachBoard = null;
      state.beachDoubleNext = false;
      state.beachHaulShells = 0;
      state.beachHaulFlowers = 0;
      if (window.ClayMystery && typeof window.ClayMystery.onNewDay === 'function') window.ClayMystery.onNewDay();
      if (window.ClayBonds && typeof window.ClayBonds.onNewDay === 'function') window.ClayBonds.onNewDay();
      if (state.dayIndex >= DAYS_SCHEDULE.length - 1) {
        state.orderIndex=state.freeMode?state.orderIndex+1:0;
        state.freeMode = true;
        state.currentOrder = null;
        updateTopHud();
        autoSaveNow();
        beforeOpening(() => presentCurrentCustomer(true));
      } else {
        state.dayIndex++;
        state.orderIndex = 0;
        state.currentOrder = null;
        updateTopHud();
        autoSaveNow();
        showDayCurtain(state.dayIndex, () => beforeOpening(() => presentCurrentCustomer(true)));
      }
    });

    // 底部 16 种花材托盘支持鼠标滚轮直接横向丝滑滚动
    $('flower-tray').addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        $('flower-tray').scrollLeft += e.deltaY * 1.1;
      }
    }, { passive: false });

    // 2.5D 三层实景景深视差：鼠标在花房前厅轻移时，远景门窗、中景客人与前景实木柜台产生自然 3D 纵深差
    const parallax = { tx: 0, ty: 0, x: 0, y: 0 };
    const farLayer = $('lobby-far-layer');
    const counterLayer = $('lobby-counter-layer');
    window.addEventListener('pointermove', (e) => {
      if (state.mode !== 'lobby') return;
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      parallax.tx = (e.clientX / w - 0.5) * 2;
      parallax.ty = (e.clientY / h - 0.5) * 2;
    }, { passive: true });
    window._updateLobbyParallax = (dt) => {
      if (window.ClayAAARenderer && typeof window.ClayAAARenderer.getState === 'function' && window.ClayAAARenderer.getState().initialized) {
        return;
      }
      if (state.mode !== 'lobby') return;
      const k = Math.min(1, dt * 6.5);
      parallax.x += (parallax.tx - parallax.x) * k;
      parallax.y += (parallax.ty - parallax.y) * k;
      if (farLayer) {
        farLayer.style.transform = `translate3d(${(-parallax.x * 11).toFixed(2)}px, ${(-parallax.y * 5.5).toFixed(2)}px, 0)`;
      }
      if (counterLayer) {
        counterLayer.style.transform = `translate3d(${(parallax.x * 13).toFixed(2)}px, ${(parallax.y * 5).toFixed(2)}px, 0)`;
      }
    };

    window.addEventListener('resize', () => {
      if (workbench) workbench.resize();
    });
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    if (state.mode === 'lobby' && window._updateLobbyParallax) {
      window._updateLobbyParallax(dt);
    }
    if (workbench && state.mode === 'studio') {
      workbench.update(dt, now / 1000);
    }
    if (tutPlayer && state.guideOpen) {
      tutPlayer.update(dt);
    }
    requestAnimationFrame(loop);
  }

  function boot() {
    loadPortfolio();
    loadStoryProgress();
    loadKeepsakes();
    loadDiscoveredCombos();
    loadAchievements();
    const chapterQueryMatch = /[?&]chapter=(ch[0-7])(?:&|$)/i.exec(window.location.search);
    if (/[?&]finale=1/.test(window.location.search)) {
      setTimeout(() => {
        if (elTitleScreen) elTitleScreen.classList.add('hidden');
        if (elTopBar) elTopBar.classList.remove('hidden');
        state.started = true;
        if (typeof window._openFinaleModal === 'function') window._openFinaleModal();
      }, 380);
    } else if (chapterQueryMatch) {
      const targetChapterId = chapterQueryMatch[1].toLowerCase();
      setTimeout(() => {
        if (elTitleScreen) elTitleScreen.classList.add('hidden');
        if (elTopBar) elTopBar.classList.remove('hidden');
        if (elLobby) elLobby.classList.remove('hidden');
        state.started = true;
        updateTopHud();
        if (window.ClayStoryTheater && typeof window.ClayStoryTheater.playChapter === 'function') {
          window.ClayStoryTheater.playChapter(targetChapterId, {
            isReplay: false,
            onComplete: () => {
              updateTopHud();
              autoSaveNow();
              if (!state.currentOrder) {
                presentCurrentCustomer(false);
              }
            }
          });
        }
      }, 380);
    }
    loadStreak();
    loadSettings();
    hudDisplayedCoins = state.coins;
    initLobbyMotes();
    workbench = new window.ClayWorkbench.ClayFloralWorkbench($('atelier-canvas'), {
      onSelectChange: (stem) => updateInspector(stem),
      onLoupeChange: (enabled) => syncStudioLoupeUI(enabled),
      onBeforeDrag: () => {
        pushUndoState();
        markPractice(2);
        const dragged = workbench.draggingStem || workbench.stems.find((s) => s.uid === workbench.selectedUid);
        markRescueStemRevived(dragged);
        notifyOnboard('stem_adjusted', { action: 'drag' });
        setTimeout(updateStudioGuidance, 180);
      },
      onQuickRemove: (uid) => {
        pushUndoState();
        const removed = workbench.removeStemByUid(uid);
        if (removed) {
          state.stock[removed.flowerId] = (state.stock[removed.flowerId] || 0) + 1;
          Audio.playPlaceStem();
          renderFlowerTray();
          updateStudioCount();
          showToast('已右键取回该枝花并退回库存');
        }
      }
    });
    if (workbench && typeof workbench.setLiveAnimation === 'function') {
      workbench.setLiveAnimation(false);
    }

    // ============ v8 AAA 引擎统一启动与 Story Theater 场景桥接 ============
    if (window.ClayAAARenderer && typeof window.ClayAAARenderer.init === 'function') {
      const initWeather = getCurrentWeather();
      window.ClayAAARenderer.init({
        scene: 'title',
        weather: (initWeather && initWeather.id) || 'sunny',
        studioMood: state.studioLighting || 'morning',
        quality: settings.aaaQuality,
        parallaxEnabled: settings.aaaParallax,
        particlesEnabled: settings.aaaParticles,
        fxZIndex: 61,
        transitionZIndex: 1600,
        settingsBridge: {
          get: () => ({
            quality: settings.aaaQuality,
            parallaxEnabled: settings.aaaParallax,
            particlesEnabled: settings.aaaParticles
          }),
          set: (cfg) => {
            if (syncingAAAPrefs || !cfg || typeof cfg !== 'object') return;
            if (cfg.quality === 'ultra' || cfg.quality === 'high' || cfg.quality === 'perf') {
              settings.aaaQuality = cfg.quality;
            }
            if (typeof cfg.parallaxEnabled === 'boolean') settings.aaaParallax = cfg.parallaxEnabled;
            if (typeof cfg.particlesEnabled === 'boolean') settings.aaaParticles = cfg.particlesEnabled;
            saveSettings();
          }
        }
      });
    }
    if (window.ClayAudioDirector && typeof window.ClayAudioDirector.init === 'function') {
      window.ClayAudioDirector.init();
    }
    if (window.ClayMaltAnimator && typeof window.ClayMaltAnimator.attach === 'function') {
      window.ClayMaltAnimator.attach('#shop-cat-stage');
    }
    applyAAAPreferences();

    // 非侵入式同步主线互动剧场 (ClayStoryTheater) 打开/关闭时的 theater 场景与声线复位
    if (window.ClayStoryTheater && !window.ClayStoryTheater.__aaaSceneHooked) {
      window.ClayStoryTheater.__aaaSceneHooked = true;
      const origPlayChapter = typeof window.ClayStoryTheater.playChapter === 'function'
        ? window.ClayStoryTheater.playChapter.bind(window.ClayStoryTheater)
        : null;
      const origCloseModal = typeof window.ClayStoryTheater.closeModal === 'function'
        ? window.ClayStoryTheater.closeModal.bind(window.ClayStoryTheater)
        : null;
      const restoreAfterTheater = () => {
        if (currentAAAScene === 'theater') {
          setAAAScene(sceneBeforeTheater || 'lobby');
        }
        setAAASpeaker(null);
      };
      if (origPlayChapter) {
        window.ClayStoryTheater.playChapter = function (chapterId, opts) {
          if (currentAAAScene !== 'theater') {
            sceneBeforeTheater = currentAAAScene || 'lobby';
          }
          if (document.body && document.body.classList.contains('aaa-photo-mode')) {
            setPhotoModeActive(false);
          }
          setAAASpeaker(null);
          setAAAScene('theater');
          const safeOpts = opts && typeof opts === 'object' ? { ...opts } : {};
          const userOnComplete = safeOpts.onComplete;
          let restored = false;
          safeOpts.onComplete = function () {
            if (!restored) {
              restored = true;
              restoreAfterTheater();
            }
            if (typeof userOnComplete === 'function') {
              return userOnComplete.apply(this, arguments);
            }
          };
          return origPlayChapter(chapterId, safeOpts);
        };
      }
      if (origCloseModal) {
        window.ClayStoryTheater.closeModal = function () {
          const res = origCloseModal.apply(this, arguments);
          restoreAfterTheater();
          return res;
        };
      }
    }

    // ============ v8 QA / 鉴赏直达预览参数 (?aaa_demo=ceremony / ?aaa_photo=1 / ?aaa_settings=1) ============
    const searchStr = window.location.search || '';
    const aaaDemoMatch = /[?&]aaa_demo=([a-z0-9_-]+)/i.exec(searchStr);
    if (aaaDemoMatch && aaaDemoMatch[1].toLowerCase() === 'ceremony') {
      setTimeout(() => {
        if (elTitleScreen) elTitleScreen.classList.add('hidden');
        if (elTopBar) elTopBar.classList.remove('hidden');
        if (elLobby) elLobby.classList.remove('hidden');
        state.started = true;
        setAAAScene('lobby');
        updateTopHud();
        presentCurrentCustomer(false);

        const launchCeremonyDemo = (bouquetImg) => {
          if (!window.ClayAAACeremony || typeof window.ClayAAACeremony.playDeliveryShowcase !== 'function') return;
          window.ClayAAACeremony.setEnabled(true);
          window.ClayAAACeremony.playDeliveryShowcase({
            grade: 'S',
            totalScore: 98,
            scoreMeaning: 40,
            scoreLayer: 34,
            scoreColor: 24,
            title: '暖灯首席花艺宗师',
            customerName: '邮差少年 · 阿莫',
            customerImg: 'assets/npc_01.webp',
            bouquetDataUrl: bouquetImg || '',
            comboName: '春风拂玉 · 晨光初绽',
            profit: 86,
            coins: 158,
            streakCount: 3
          }, () => {
            updateTopHud();
          });
        };

        const sampleSpecs = [
          { flowerId: 'peony', xOffset: -0.05, yLift: 0.14, angle: -0.04, heightScale: 0.96, flipX: false, zLayer: 2 },
          { flowerId: 'lychee_rose', xOffset: -0.34, yLift: 0.04, angle: -0.26, heightScale: 0.88, flipX: false, zLayer: 1 },
          { flowerId: 'fairy_kiss', xOffset: 0.34, yLift: 0.06, angle: 0.25, heightScale: 0.90, flipX: true, zLayer: 1 },
          { flowerId: 'magnolia', xOffset: 0.08, yLift: 0.24, angle: 0.10, heightScale: 1.06, flipX: false, zLayer: 0 },
          { flowerId: 'eucalyptus', xOffset: -0.46, yLift: 0.18, angle: -0.38, heightScale: 1.04, flipX: false, zLayer: 0 }
        ];
        const tryCaptureSample = (attemptsLeft) => {
          if (!workbench) {
            launchCeremonyDemo('');
            return;
          }
          if (!workbench.ready && attemptsLeft > 0) {
            setTimeout(() => tryCaptureSample(attemptsLeft - 1), 80);
            return;
          }
          let cutout = '';
          try {
            const prevVessel = workbench.vesselId;
            workbench.clearBouquet();
            workbench.setVessel('celadon');
            workbench.setRibbonColor('gold');
            workbench.setMist('dew');
            sampleSpecs.forEach((sp) => {
              const rec = workbench.addStem(sp.flowerId);
              if (rec) {
                rec.xOffset = sp.xOffset;
                rec.yLift = sp.yLift;
                rec.angle = sp.angle;
                rec.heightScale = sp.heightScale;
                rec.flipX = sp.flipX;
                rec.zLayer = sp.zLayer;
              }
            });
            cutout = workbench.captureCounterBouquetPng(420);
            workbench.clearBouquet();
            workbench.setVessel(prevVessel || 'celadon');
          } catch (_) {}
          launchCeremonyDemo(cutout);
        };
        tryCaptureSample(12);
      }, 260);
    } else if (/[?&]aaa_photo=1(?:&|$)/i.test(searchStr)) {
      setTimeout(() => {
        if (elTitleScreen) elTitleScreen.classList.add('hidden');
        if (elTopBar) elTopBar.classList.remove('hidden');
        if (elLobby) elLobby.classList.remove('hidden');
        state.started = true;
        setAAAScene('lobby');
        updateTopHud();
        presentCurrentCustomer(false);
        setPhotoModeActive(true, { letterbox: true });
      }, 260);
    } else if (/[?&]aaa_settings=1(?:&|$)/i.test(searchStr)) {
      setTimeout(() => {
        if (elTitleScreen) elTitleScreen.classList.add('hidden');
        if (elTopBar) elTopBar.classList.remove('hidden');
        if (elLobby) elLobby.classList.remove('hidden');
        state.started = true;
        setAAAScene('lobby');
        updateTopHud();
        presentCurrentCustomer(false);
        openSettingsModal();
        const aaaSec = $('settings-aaa-section');
        if (aaaSec && typeof aaaSec.scrollIntoView === 'function') {
          setTimeout(() => aaaSec.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 120);
        }
      }, 260);
    } else if (/[?&]v9_studio=1(?:&|$)/i.test(searchStr)) {
      setTimeout(() => {
        if (elTitleScreen) elTitleScreen.classList.add('hidden');
        if (elTopBar) elTopBar.classList.remove('hidden');
        state.started = true;
        state.sandboxMode = true;
        syncSandboxToggleLabel(true);
        updateTopHud();
        FLOWERS.forEach((f) => {
          if ((state.stock[f.id] || 0) < 4) state.stock[f.id] = 5;
        });
        enterStudio(true);
        const setupV9Showcase = (attemptsLeft) => {
          if (!workbench) return;
          if (!workbench.ready && attemptsLeft > 0) {
            setTimeout(() => setupV9Showcase(attemptsLeft - 1), 80);
            return;
          }
          workbench.clearBouquet();
          state.containerTab = 'wrap';
          if (typeof workbench.applyWrapPreset === 'function') {
            workbench.applyWrapPreset('korean_milk_tea', false);
          }
          if (typeof workbench.setWrapConfig === 'function') {
            workbench.setWrapConfig({
              material: 'ouya',
              color: 'caramel',
              pattern: 'gold_edge',
              liner: 'ivory',
              edge: 'scallop',
              enabled: true
            });
          }
          if (typeof workbench.setRibbonConfig === 'function') {
            workbench.setRibbonConfig({
              color: 'burgundy',
              material: 'velvet',
              bow: 'double',
              tail: 'swallowtail'
            });
          }
          const v9Specs = [
            { flowerId: 'spiraea', xOffset: -0.36, yLift: 0.14, angle: -0.26, heightScale: 1.06, flipX: false, zLayer: 0 },
            { flowerId: 'winterberry', xOffset: 0.36, yLift: 0.12, angle: 0.24, heightScale: 1.02, flipX: false, zLayer: 0 },
            { flowerId: 'cappuccino_rose', xOffset: -0.18, yLift: 0.03, angle: -0.11, heightScale: 0.94, flipX: false, zLayer: 2 },
            { flowerId: 'ice_blue_rose', xOffset: 0.20, yLift: 0.01, angle: 0.13, heightScale: 0.92, flipX: true, zLayer: 2 },
            { flowerId: 'babys_breath', xOffset: 0.01, yLift: -0.02, angle: 0.02, heightScale: 0.88, flipX: false, zLayer: 3 }
          ];
          v9Specs.forEach((sp) => {
            const rec = workbench.addStem(sp.flowerId);
            if (rec) {
              rec.xOffset = sp.xOffset;
              rec.yLift = sp.yLift;
              rec.angle = sp.angle;
              rec.heightScale = sp.heightScale;
              rec.flipX = sp.flipX;
              rec.zLayer = sp.zLayer;
            }
          });
          renderVesselRail();
          renderFlowerTray();
          updateStudioCount();
          syncRibbonButtons();
          syncCraftCustomizerUI();
          updateInspector(workbench.stems[workbench.stems.length - 1] || null);
        };
        setupV9Showcase(20);
      }, 240);
    } else if (/[?&]v9_guide=1(?:&|$)/i.test(searchStr)) {
      setTimeout(() => {
        if (elTitleScreen) elTitleScreen.classList.add('hidden');
        if (elTopBar) elTopBar.classList.remove('hidden');
        if (elLobby) elLobby.classList.remove('hidden');
        state.started = true;
        setAAAScene('lobby');
        updateTopHud();
        presentCurrentCustomer(false);
        openGuideModal('flowers');
      }, 240);
    }
    if (window.ClayOnboarding && typeof window.ClayOnboarding.init === 'function') {
      window.ClayOnboarding.init({
        onStepChange: () => {
          if (Audio && typeof Audio.playOnboardStep === 'function') {
            Audio.playOnboardStep();
          }
        },
        onEnabledChange: (enabled) => {
          if (suppressSoftGuidePrefSync) return;
          settings.softGuide = !!enabled;
          saveSettings();
          const cb = $('set-soft-guide');
          if (cb) cb.checked = settings.softGuide;
        }
      });
      if (typeof window.ClayOnboarding.setEnabled === 'function') {
        window.ClayOnboarding.setEnabled(settings.softGuide);
      }
    }
    tutPlayer = new window.ClayTutorial.MiniTutorialVideoPlayer($('tut-video-canvas'), () => workbench.images);
    syncLessonInfo(0);
    // 注入主菜单手绘植物分隔纹并全量水合所有 [data-icon] 手绘 SVG 图标
    const botDiv = $('title-botanical-divider');
    if (botDiv && window.ClayIcons && window.ClayIcons.botanicalDivider) {
      botDiv.innerHTML = typeof window.ClayIcons.botanicalDivider === 'function'
        ? window.ClayIcons.botanicalDivider()
        : window.ClayIcons.botanicalDivider;
    }
    hydrateIcons(document);
    renderCraftCustomizerControls();
    renderFloristToolRack();
    syncMuteIcon();
    bindEvents();
    updateTopHud();
    // 启动时展示活态阳光花房背景 + 全屏主菜单（隐藏顶栏、NPC、便签与对话牌）
    elTopBar.classList.add('hidden');
    elNpcStage.classList.add('hidden');
    elSpeechPanel.classList.add('hidden');
    if (elOrderSlip) elOrderSlip.classList.add('hidden');
    elCounterBouquet.classList.add('hidden');
    updateTitleScreenUI();
    syncPhotoHudUI();
    setAAAScene('title');
    requestAnimationFrame(loop);
  }

  // ============ v6 全局桥接对象 (window.ClayGameBridge) ============
  window.ClayGameBridge = {
    getState() {
      return state;
    },
    addCoins(amount, reason) {
      const delta = Number(amount) || 0;
      state.coins = Math.max(0, (state.coins || 0) + delta);
      if (delta > 0) {
        state.dayEarned = (state.dayEarned || 0) + delta;
        spawnFlyingCoins(delta);
      }
      updateTopHud();
      autoSaveNow();
      return state.coins;
    },
    addFlower(flowerId, delta) {
      if (!flowerId) return 0;
      const d = Number(delta) || 0;
      state.stock[flowerId] = Math.max(0, (state.stock[flowerId] || 0) + d);
      if (state.mode === 'studio') renderFlowerTray();
      updateTopHud();
      autoSaveNow();
      return state.stock[flowerId];
    },
    addSeed(seedId, delta) {
      if (!seedId) return 0;
      const d = Number(delta) || 0;
      if (!state.planterSeeds) state.planterSeeds = createFreshSeeds();
      state.planterSeeds[seedId] = Math.max(0, (state.planterSeeds[seedId] || 0) + d);
      updateTopHud();
      autoSaveNow();
      return state.planterSeeds[seedId];
    },
    addBond(custId, delta, reason) {
      if (!custId) return null;
      let res = null;
      if (window.ClayBonds && typeof window.ClayBonds.addBond === 'function') {
        res = window.ClayBonds.addBond(custId, delta, reason);
      }
      if (state.currentOrder && state.currentOrder.customerId === custId && window.ClayBonds && typeof window.ClayBonds.renderLobbyBondPill === 'function') {
        window.ClayBonds.renderLobbyBondPill(custId);
      }
      autoSaveNow();
      return res;
    },
    showToast(msg) {
      showToast(msg);
    },
    playSfx(name, ...args) {
      if (!Audio || !name) return;
      if (typeof Audio[name] === 'function') {
        Audio[name](...args);
        return;
      }
      const camel = 'play' + String(name).charAt(0).toUpperCase() + String(name).slice(1);
      if (typeof Audio[camel] === 'function') {
        Audio[camel](...args);
        return;
      }
      if (typeof Audio.playUiClick === 'function') Audio.playUiClick();
    },
    getIcon(name, extraClass = '') {
      return ic(name, extraClass);
    },
    startMysteryInStudio(puzzle) {
      startMysteryInStudio(puzzle);
    },
    refreshAllHud() {
      updateTopHud();
      if (state.mode === 'studio') {
        renderFlowerTray();
        updateStudioCount();
      }
      if (state.currentOrder && window.ClayBonds && typeof window.ClayBonds.renderLobbyBondPill === 'function') {
        window.ClayBonds.renderLobbyBondPill(state.currentOrder.customerId);
      }
      const plazaEl = $('plaza-view');
      if (plazaEl && !plazaEl.classList.contains('hidden') && window.ClayBonds && typeof window.ClayBonds.renderPlazaBondBar === 'function') {
        window.ClayBonds.renderPlazaBondBar(getPlazaCustomerId());
      }
      autoSaveNow();
    },
    openDryCraft() {
      openDryCraftModal();
    },
    openMysteryBoard() {
      openMysteryBoardModal();
    },
    getPlazaCustomerId() {
      return getPlazaCustomerId();
    }
  };

  boot();
})();

