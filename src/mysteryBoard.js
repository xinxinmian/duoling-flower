// src/mysteryBoard.js — 《多灵球的花店 · 蜜桃海边》蜜桃湾神秘花语悬赏信支线解谜系统 (window.ClayMystery)
// 6 封手写诗意花语推理悬赏信 · 零扰动主线 · 完整适配 #mystery-modal / ClayGameBridge / 移动端响应式

(function (global) {
  'use strict';

  const STORAGE_KEY = 'duoling_peach_mystery_v1';
  const HINT_COST = 10;
  const MIST_BONUS_COINS = 25;
  const RIBBON_BONUS_COINS = 15;
  const STYLE_TAG_ID = 'clay-mystery-base-style';

  const MIST_META = {
    dew: { id: 'dew', name: '晨露', iconKey: 'mistDew' },
    honey: { id: 'honey', name: '蜜橘', iconKey: 'mistHoney' },
    star: { id: 'star', name: '星雾', iconKey: 'mistStar' }
  };

  const FALLBACK_FLOWER_NAMES = {
    magnolia: '白玉兰',
    rose: '奶油粉玫瑰',
    hydrangea: '淡紫绣球',
    lavender: '薰衣草',
    willow: '烟翠垂柳',
    camellia: '丝绒粉山茶',
    ginkgo: '金秋银杏',
    lily: '晨光铃兰',
    gerbera: '粉橘非洲菊',
    fairy_kiss: '仙子之吻',
    lychee_rose: '荔枝玫瑰',
    peony: '莎拉芍药',
    tulip: '奶油郁金香',
    ranunculus: '落日洋牡丹',
    lisianthus: '柔波洋桔梗',
    eucalyptus: '银叶尤加利'
  };

  const FALLBACK_SEED_NAMES = {
    lily: '晨光铃兰种球',
    peony: '莎拉芍药花种',
    fairy_kiss: '仙子之吻花种',
    ranunculus: '落日洋牡丹块根',
    lychee_rose: '荔枝玫瑰嫩苗',
    tulip: '奶油郁金香种球'
  };

  const CLUE_LABELS = ['线索一', '线索二', '线索三'];

  // 6 封手写蜜桃湾神秘花语悬赏信（letter 与 clues 严禁出现原始花名；hintText 提供 10 贝壳解锁的清晰植物提示）
  const PUZZLES = [
    {
      id: 'm1',
      title: '河岸书屋的匿名信',
      sender: '河岸书屋的守灯人',
      letter: '春雾还未散尽时，有人把这封带着水汽的信悄悄压在了河岸书屋的木窗下。信里求一束能在晨光里替人温柔叩门的清雅花礼，只留三行暗语，不肯写明花名。',
      clues: [
        '主花如温润奶白瓷盏，于清晨绽放淡雅清甜香气，常用来寄托「真挚敬意」',
        '配以青翠柔韧、如烟轻垂的细长枝条，随河风摆动，带来呼吸感与「柔风破冰」的温柔',
        '若在花瓣间轻洒一缕清透水光的晨间薄雾，仿佛河岸初醒的微露（点睛加赏）'
      ],
      hintText: '花语解密：核心花材为【白玉兰】+【烟翠垂柳】，再自由补足至少 3 枝成束；喷洒「晨露」香雾 (+25 贝壳) 或系上真丝带 (+15 贝壳) 可享额外加赏！',
      reqFlowers: ['magnolia', 'willow'],
      bonusMist: 'dew',
      minStems: 3,
      bountyCoins: 145,
      rewardSeedId: 'lily'
    },
    {
      id: 'm2',
      title: '暮色琴房的失眠来客',
      sender: '湖畔琴房的夜读人',
      letter: '傍晚六点半的湖风刚掠过窗棂，一封封着淡紫蜡印的信被塞进门缝，纸角还沾着一点松香。写信人说近来夜夜难眠，只盼一瓶把黄昏吹成安眠诗的柔紫芳束。',
      clues: [
        '主花似晚霞染过的蓬松淡紫云团，圆润饱满，一枝便撑起安稳轻盈的怀抱',
        '细长紫穗自带南法草木幽香，舒缓心绪、拉高轮廓线条，伴人静候安宁入梦',
        '若轻拂一缕梦幻微光般的夜幕星尘香雾，更能抚平琴房里的失眠长夜（点睛加赏）'
      ],
      hintText: '花语解密：核心花材为【淡紫绣球】+【薰衣草】，再自由补足至少 3 枝成束；喷洒「星雾」香雾 (+25 贝壳) 或系上真丝带 (+15 贝壳) 可享额外加赏！',
      reqFlowers: ['hydrangea', 'lavender'],
      bonusMist: 'star',
      minStems: 3,
      bountyCoins: 155,
      rewardSeedId: 'tulip'
    },
    {
      id: 'm3',
      title: '旧书店夹页里的珊瑚红',
      sender: '旧书店二楼的修书匠',
      letter: '整理百年前的蜜桃湾诗集时，一页泛黄扉页里滑出一张夹着淡淡草叶香的悬赏短笺。藏书人想重现夹在旧时光书页里那一抹明艳又不失清冷的温柔书签。',
      clues: [
        '主花有着丝绒质感般的珊瑚粉红层叠花瓣与点点金蕊，明艳温热，瞬间点亮焦点',
        '搭配一枝清冷雅致的雾绿银霜圆叶配枝，衬出纸墨留白般的克制书卷气',
        '两味花材合鸣即成「旧时光信笺」，自由补足至少 3 枝并系真丝结更具收藏雅韵'
      ],
      hintText: '花语解密：核心花材为【丝绒粉山茶】+【银叶尤加利】，共需至少 3 枝花材；系上真丝带结 (+15 贝壳) 还可获得额外加赏！',
      reqFlowers: ['camellia', 'eucalyptus'],
      bonusMist: null,
      minStems: 3,
      bountyCoins: 155,
      rewardSeedId: 'ranunculus'
    },
    {
      id: 'm4',
      title: '烘焙师的蜂蜜下午茶暗号',
      sender: '拐角麦香烘焙坊的神秘老客',
      letter: '烤炉熄火后的午后三点，暖灯柜台收到一封散发着黄油与柑橘甜香的折叠便签。寄信人约老友共赴一场松软甜蜜的蜜桃湾下午茶，托花房按暗号配一束奶香茶桌花。',
      clues: [
        '主花呈丝滑奶黄渐层杯状花形，温柔清甜，像刚抹上厚厚黄油的午后点心',
        '副花拥有香槟色波浪卷边花瓣与精巧螺旋小花苞，最擅柔化花束的奶油过渡层次',
        '若再轻喷一缕暖金蜜橘甜香微雾，整张茶桌便满溢午后阳光滋味（点睛加赏）'
      ],
      hintText: '花语解密：核心花材为【奶油郁金香】+【柔波洋桔梗】，至少插满 3 枝；喷洒「蜜橘」香雾 (+25 贝壳) 或系上真丝带 (+15 贝壳) 可享额外加赏！',
      reqFlowers: ['tulip', 'lisianthus'],
      bonusMist: 'honey',
      minStems: 3,
      bountyCoins: 160,
      rewardSeedId: 'peony'
    },
    {
      id: 'm5',
      title: '五月花神的童话圆舞曲',
      sender: '林间露台的编舞师',
      letter: '一阵带着甜香的南风把这张烫金边缘的请柬吹落门廊，落款只画着半枚舞鞋。写信人正筹备一场属于五月的花园舞会，寻一束宛如两位童话主角共舞的梦幻芳束。',
      clues: [
        '盛大蓬松如云朵的重瓣粉花，被花匠们尊为「五月花神」，天生自带华美主角光环',
        '另一味花瓣奶白、边缘轻吻着一抹浅粉唇彩，宛若林间精灵轻落指尖的仙气花朵',
        '双花相拥可共鸣「童话圆舞曲」，搭配至少 3 枝高低错落并系上丝带尤为动人'
      ],
      hintText: '花语解密：核心花材为【莎拉芍药】+【仙子之吻】，至少插满 3 枝；系上真丝带结 (+15 贝壳) 还可获得额外悬赏贝壳！',
      reqFlowers: ['peony', 'fairy_kiss'],
      bonusMist: null,
      minStems: 3,
      bountyCoins: 180,
      rewardSeedId: 'fairy_kiss'
    },
    {
      id: 'm6',
      title: '秋日暖灯与蜜桃霞光',
      sender: '风车坡上的守望旅人',
      letter: '夕阳将风车坡染成蜂蜜色时，门铃轻响，柜台多了一封折成扇形的暖橙信纸。旅人想留住黄昏里永不熄灭的温暖微光，邀花艺师以两味秋霞花语定格这一刻。',
      clues: [
        '主花瓣层层旋涡卷叠，透出晚霞般的蜜桃杏橙暖色，精致饱满如落日余晖',
        '配以仿佛把阳光折成的金色小折扇叶枝，风吹叶动，最适合珍藏温暖旧时光',
        '若轻洒一缕柑橘蜂蜜般的暖金香雾，便如点亮黄昏里不灭的暖灯（点睛加赏）'
      ],
      hintText: '花语解密：核心花材为【落日洋牡丹】+【金秋银杏】，至少插满 3 枝；喷洒「蜜橘」香雾 (+25 贝壳) 或系上真丝带 (+15 贝壳) 可享额外加赏！',
      reqFlowers: ['ranunculus', 'ginkgo'],
      bonusMist: 'honey',
      minStems: 3,
      bountyCoins: 175,
      rewardSeedId: 'lychee_rose'
    }
  ];

  const PUZZLE_MAP = Object.create(null);
  PUZZLES.forEach((p) => {
    PUZZLE_MAP[p.id] = p;
  });

  const state = {
    solvedIds: [],
    revealedHintIds: [],
    activePuzzleId: null
  };

  let selectedPuzzleId = PUZZLES[0].id;

  function getBridge() {
    return global.ClayGameBridge || null;
  }

  function getIcon(name, extraClass) {
    const bridge = getBridge();
    if (bridge && typeof bridge.getIcon === 'function') {
      return bridge.getIcon(name, extraClass || '');
    }
    if (global.ClayIcons && typeof global.ClayIcons.get === 'function') {
      return global.ClayIcons.get(name, extraClass || '');
    }
    return '';
  }

  function playSfx(methodName) {
    const bridge = getBridge();
    if (bridge && typeof bridge.playSfx === 'function') {
      bridge.playSfx(methodName);
      return;
    }
    if (global.ClayAudio && typeof global.ClayAudio[methodName] === 'function') {
      try {
        global.ClayAudio[methodName]();
      } catch (_) {}
    }
  }

  function showToast(msg) {
    const bridge = getBridge();
    if (bridge && typeof bridge.showToast === 'function') {
      bridge.showToast(msg);
    }
  }

  function refreshAllHud() {
    const bridge = getBridge();
    if (bridge && typeof bridge.refreshAllHud === 'function') {
      bridge.refreshAllHud();
    }
  }

  function getGameState() {
    const bridge = getBridge();
    if (bridge && typeof bridge.getState === 'function') {
      return bridge.getState() || {};
    }
    return {};
  }

  function getFlowerName(fid) {
    const flowers = global.ClayShopData && Array.isArray(global.ClayShopData.FLOWERS)
      ? global.ClayShopData.FLOWERS
      : null;
    if (flowers) {
      const found = flowers.find((f) => f && f.id === fid);
      if (found && found.name) return found.name;
    }
    return FALLBACK_FLOWER_NAMES[fid] || fid;
  }

  function getSeedName(seedId) {
    const seeds = global.ClayShopData && Array.isArray(global.ClayShopData.PLANTER_SEEDS)
      ? global.ClayShopData.PLANTER_SEEDS
      : null;
    if (seeds) {
      const found = seeds.find((s) => s && s.id === seedId);
      if (found && found.name) return found.name;
    }
    return FALLBACK_SEED_NAMES[seedId] || '珍稀花种';
  }

  function getMistInfo(mistId) {
    return mistId && MIST_META[mistId] ? MIST_META[mistId] : null;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function uniqueValidPuzzleIds(list) {
    if (!Array.isArray(list)) return [];
    const out = [];
    const seen = Object.create(null);
    for (let i = 0; i < list.length; i++) {
      const id = String(list[i] || '');
      if (PUZZLE_MAP[id] && !seen[id]) {
        seen[id] = true;
        out.push(id);
      }
    }
    return out;
  }

  function saveToStorage() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(getState()));
      }
    } catch (_) {}
  }

  function getFeaturedPuzzleId() {
    if (state.activePuzzleId && PUZZLE_MAP[state.activePuzzleId] && !state.solvedIds.includes(state.activePuzzleId)) {
      return state.activePuzzleId;
    }
    const nextUnsolved = PUZZLES.find((p) => !state.solvedIds.includes(p.id));
    return nextUnsolved ? nextUnsolved.id : PUZZLES[0].id;
  }

  function clonePuzzle(puzzle) {
    if (!puzzle) return null;
    return {
      id: puzzle.id,
      title: puzzle.title,
      sender: puzzle.sender,
      letter: puzzle.letter,
      clues: puzzle.clues.slice(),
      hintText: puzzle.hintText,
      reqFlowers: puzzle.reqFlowers.slice(),
      bonusMist: puzzle.bonusMist,
      minStems: puzzle.minStems,
      bountyCoins: puzzle.bountyCoins,
      rewardSeedId: puzzle.rewardSeedId,
      hintRevealed: state.revealedHintIds.includes(puzzle.id)
    };
  }

  function getState() {
    return {
      solvedIds: state.solvedIds.slice(),
      revealedHintIds: state.revealedHintIds.slice(),
      activePuzzleId: state.activePuzzleId || null
    };
  }

  function loadState(saved) {
    let source = saved;
    if (source === undefined) {
      try {
        const raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
        if (raw) source = JSON.parse(raw);
      } catch (_) {
        source = null;
      }
    }

    if (source && typeof source === 'object') {
      state.solvedIds = uniqueValidPuzzleIds(source.solvedIds);
      state.revealedHintIds = uniqueValidPuzzleIds(source.revealedHintIds);
      const act = typeof source.activePuzzleId === 'string' && PUZZLE_MAP[source.activePuzzleId]
        ? source.activePuzzleId
        : null;
      state.activePuzzleId = act && !state.solvedIds.includes(act) ? act : null;
    } else {
      state.solvedIds = [];
      state.revealedHintIds = [];
      state.activePuzzleId = null;
    }

    selectedPuzzleId = getFeaturedPuzzleId();
    saveToStorage();
    if (isModalOpen()) renderModal();
    return getState();
  }

  function resetState() {
    state.solvedIds = [];
    state.revealedHintIds = [];
    state.activePuzzleId = null;
    selectedPuzzleId = PUZZLES[0].id;
    saveToStorage();
    if (isModalOpen()) renderModal();
    refreshAllHud();
    return getState();
  }

  function onNewDay() {
    if (state.activePuzzleId && state.solvedIds.includes(state.activePuzzleId)) {
      state.activePuzzleId = null;
    }
    selectedPuzzleId = getFeaturedPuzzleId();
    saveToStorage();
    if (isModalOpen()) renderModal();
  }

  function getActivePuzzle() {
    if (!state.activePuzzleId || !PUZZLE_MAP[state.activePuzzleId]) return null;
    return clonePuzzle(PUZZLE_MAP[state.activePuzzleId]);
  }

  function cancelActivePuzzle() {
    const prev = state.activePuzzleId;
    state.activePuzzleId = null;
    saveToStorage();
    if (isModalOpen()) renderModal();
    refreshAllHud();
    return Boolean(prev);
  }

  function hasUnsolvedToday() {
    return state.solvedIds.length < PUZZLES.length;
  }

  function evaluateSubmission(stems, vesselId, activeMist, ribbonColor) {
    const puzzle = state.activePuzzleId ? PUZZLE_MAP[state.activePuzzleId] : null;
    if (!puzzle) {
      return {
        passed: false,
        feedback: '当前没有正在破译的神秘悬赏信，请先从悬赏信箱接取一封吧！'
      };
    }

    const safeStems = Array.isArray(stems) ? stems : [];
    if (safeStems.length === 0) {
      return {
        passed: false,
        title: puzzle.title,
        feedback: '花器里还没有鲜花哦，先按信上的花语线索插上花材吧！'
      };
    }

    const presentIds = new Set();
    for (let i = 0; i < safeStems.length; i++) {
      const item = safeStems[i];
      const fid = typeof item === 'string' ? item : (item && item.flowerId);
      if (fid) presentIds.add(fid);
    }

    const matchedReq = puzzle.reqFlowers.filter((fid) => presentIds.has(fid));
    const missingCount = puzzle.reqFlowers.length - matchedReq.length;

    if (missingCount > 0) {
      const feedback = matchedReq.length > 0
        ? '已经猜中一味关键花材啦！还差一味关键花材……再细读一次信上的花语线索吧！'
        : '信上提到的两味关键花材还没对上呢……再细读一次信上的花语线索吧！';
      return {
        passed: false,
        title: puzzle.title,
        feedback,
        matchedCount: matchedReq.length,
        totalReq: puzzle.reqFlowers.length
      };
    }

    if (safeStems.length < 2) {
      return {
        passed: false,
        title: puzzle.title,
        feedback: '至少需要 2 枝以上花材成束，再添一枝呼应信中花语吧！'
      };
    }

    const matchedMist = Boolean(puzzle.bonusMist && activeMist && activeMist === puzzle.bonusMist);
    const hasRibbon = Boolean(ribbonColor);
    const richStems = safeStems.length >= (puzzle.minStems || 3);
    const mistBonus = matchedMist ? MIST_BONUS_COINS : 0;
    const ribbonBonus = hasRibbon ? RIBBON_BONUS_COINS : 0;
    const rewardCoins = puzzle.bountyCoins + mistBonus + ribbonBonus;
    const rewardSeedName = getSeedName(puzzle.rewardSeedId);

    if (!state.solvedIds.includes(puzzle.id)) {
      state.solvedIds.push(puzzle.id);
    }
    state.activePuzzleId = null;
    selectedPuzzleId = getFeaturedPuzzleId();
    saveToStorage();

    const bridge = getBridge();
    if (bridge && typeof bridge.addCoins === 'function') {
      bridge.addCoins(rewardCoins, 'mystery');
    }
    if (bridge && typeof bridge.addSeed === 'function' && puzzle.rewardSeedId) {
      bridge.addSeed(puzzle.rewardSeedId, 1);
    }
    refreshAllHud();

    const bonusParts = [];
    if (matchedMist) {
      const mistInfo = getMistInfo(puzzle.bonusMist);
      bonusParts.push(`${mistInfo ? mistInfo.name : '契合'}香雾点睛 +${MIST_BONUS_COINS}`);
    }
    if (hasRibbon) {
      bonusParts.push(`真丝丝带 +${RIBBON_BONUS_COINS}`);
    }
    const bonusText = bonusParts.length ? `（${bonusParts.join(' · ')}）` : '';
    const stemPraise = richStems ? '层次饱满、' : '';
    const feedback = `破译成功！「${puzzle.title}」花语${stemPraise}完美契合${bonusText}，获得 ${rewardCoins} 枚贝壳与「${rewardSeedName}」×1！`;

    return {
      passed: true,
      puzzleId: puzzle.id,
      title: puzzle.title,
      feedback,
      rewardCoins,
      bountyCoins: puzzle.bountyCoins,
      mistBonus,
      ribbonBonus,
      rewardSeedId: puzzle.rewardSeedId,
      rewardSeedName,
      matchedMist,
      hasRibbon,
      richStems,
      vesselId: vesselId || null,
      solvedCount: state.solvedIds.length,
      totalCount: PUZZLES.length
    };
  }

  function isModalOpen() {
    if (typeof document === 'undefined') return false;
    const modal = document.getElementById('mystery-modal');
    return Boolean(modal && !modal.classList.contains('hidden'));
  }

  function ensureBaseStyles() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_TAG_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_TAG_ID;
    // 使用 :where(...) 零特异性基础规则，确保独立美观与 390px 移动端零溢出，且 style.css 中任意样式均可无冲突覆盖
    style.textContent = `
      :where(#mystery-body) {
        display: flex;
        flex-direction: column;
        gap: 14px;
        min-width: 0;
        max-width: 100%;
        color: var(--wood-dark, #3f2817);
      }
      :where(.ms-topbar) {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 12px;
        border-radius: 14px;
        background: rgba(255, 249, 236, 0.85);
        border: 1px solid rgba(185, 130, 69, 0.36);
        font-size: 12.5px;
      }
      :where(.ms-topbar-left),
      :where(.ms-topbar-coins) {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }
      :where(.ms-topbar-coins) {
        font-weight: 700;
        color: #8f5718;
        padding: 3px 10px;
        border-radius: 999px;
        background: rgba(246, 224, 174, 0.55);
        border: 1px solid rgba(185, 130, 69, 0.4);
      }
      :where(.ms-letter-box) {
        position: relative;
        padding: 18px 18px 16px;
        border-radius: 18px;
        background: linear-gradient(180deg, #fffaf0 0%, #f6e7cb 100%);
        border: 1.5px solid rgba(185, 130, 69, 0.58);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.85), 0 8px 20px rgba(68, 40, 14, 0.12);
        display: flex;
        flex-direction: column;
        gap: 12px;
        min-width: 0;
        max-width: 100%;
      }
      :where(.ms-letter-box.is-solved) {
        background: linear-gradient(180deg, #f8fbf2 0%, #ecf3e1 100%);
        border-color: rgba(93, 135, 100, 0.52);
      }
      :where(.ms-letter-head) {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        min-width: 0;
      }
      :where(.ms-letter-meta) {
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
        flex: 1;
      }
      :where(.ms-letter-kicker) {
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.7px;
        color: #9e652a;
        text-transform: uppercase;
      }
      :where(.ms-letter-title) {
        font-family: var(--font-book, Georgia, serif);
        font-size: 19px;
        line-height: 1.3;
        color: #3a1f09;
        word-break: break-word;
      }
      :where(.ms-letter-sender) {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 12.5px;
        color: var(--muted, #785b42);
      }
      :where(.ms-wax-seal) {
        flex-shrink: 0;
        width: 48px;
        height: 48px;
        border-radius: 50%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: radial-gradient(circle at 35% 32%, #e07c74 0%, #b7454d 68%, #8c2d35 100%);
        border: 2px solid rgba(255, 232, 198, 0.78);
        box-shadow: 0 5px 12px rgba(122, 34, 42, 0.34), inset 0 1px 2px rgba(255, 255, 255, 0.45);
      }
      :where(.ms-wax-seal.is-solved) {
        background: radial-gradient(circle at 35% 32%, #8ec191 0%, #5c8a62 72%, #3f6645 100%);
        box-shadow: 0 5px 12px rgba(54, 96, 60, 0.3);
      }
      :where(.ms-wax-seal svg) {
        width: 26px;
        height: 26px;
      }
      :where(.ms-letter-quote) {
        font-family: var(--font-book, Georgia, serif);
        font-size: 14px;
        line-height: 1.72;
        color: #4b2d16;
        padding: 10px 14px;
        border-left: 3px solid #c98942;
        background: rgba(255, 252, 245, 0.72);
        border-radius: 0 12px 12px 0;
        word-break: break-word;
      }
      :where(.ms-clue-list) {
        list-style: none;
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 0;
        padding: 0;
      }
      :where(.ms-clue-item) {
        display: flex;
        align-items: flex-start;
        gap: 9px;
        padding: 9px 12px;
        border-radius: 12px;
        background: rgba(255, 251, 242, 0.88);
        border: 1px dashed rgba(176, 126, 70, 0.48);
        font-size: 13px;
        line-height: 1.55;
        color: #462b15;
        min-width: 0;
      }
      :where(.ms-clue-tag) {
        flex-shrink: 0;
        display: inline-flex;
        align-items: center;
        padding: 2px 8px;
        border-radius: 999px;
        background: #f0d7a5;
        color: #6b3f11;
        font-size: 11px;
        font-weight: 700;
        margin-top: 1px;
      }
      :where(.ms-clue-text) {
        flex: 1;
        min-width: 0;
        word-break: break-word;
      }
      :where(.ms-reward-row) {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
        align-items: center;
      }
      :where(.ms-reward-pill) {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 600;
        background: rgba(246, 224, 174, 0.56);
        border: 1px solid rgba(185, 130, 69, 0.45);
        color: #6f4112;
        max-width: 100%;
      }
      :where(.ms-reward-pill.is-seed) {
        background: rgba(210, 231, 200, 0.65);
        border-color: rgba(93, 135, 100, 0.48);
        color: #2f5737;
      }
      :where(.ms-reward-pill.is-bonus) {
        background: rgba(250, 232, 236, 0.72);
        border-color: rgba(201, 92, 104, 0.36);
        color: #843741;
      }
      :where(.ms-hint-box) {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        padding: 10px 12px;
        border-radius: 12px;
        background: rgba(255, 244, 212, 0.92);
        border: 1.5px solid rgba(217, 151, 59, 0.65);
        font-size: 12.8px;
        line-height: 1.58;
        color: #5b340e;
        word-break: break-word;
      }
      :where(.ms-solved-banner) {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px 12px;
        border-radius: 12px;
        background: rgba(215, 236, 205, 0.78);
        border: 1.5px solid rgba(93, 135, 100, 0.52);
        font-size: 13px;
        font-weight: 600;
        color: #2b5233;
        word-break: break-word;
      }
      :where(.ms-stock-notice) {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px 8px;
        padding: 8px 12px;
        border-radius: 12px;
        font-size: 12.2px;
        line-height: 1.5;
        background: rgba(255, 250, 238, 0.82);
        border: 1px solid rgba(185, 130, 69, 0.35);
        color: #6b4b2e;
        word-break: break-word;
      }
      :where(.ms-stock-notice.is-ready) {
        background: rgba(226, 241, 219, 0.65);
        border-color: rgba(93, 135, 100, 0.42);
        color: #2e5635;
      }
      :where(.ms-stock-chip) {
        display: inline-flex;
        align-items: center;
        padding: 1px 8px;
        border-radius: 999px;
        font-size: 11.5px;
        font-weight: 600;
        background: rgba(242, 223, 192, 0.72);
        color: #5c3b21;
      }
      :where(.ms-stock-chip.is-missing) {
        background: rgba(244, 210, 206, 0.78);
        color: #8b3333;
      }
      :where(.ms-actions) {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding-top: 4px;
      }
      :where(.ms-actions button) {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        min-width: 0;
        max-width: 100%;
      }
      :where(.ms-accept-btn) {
        flex: 1 1 210px;
      }
      :where(.ms-hint-btn) {
        flex: 0 1 auto;
      }
      :where(.ms-wall-section) {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 12px 14px;
        border-radius: 16px;
        background: rgba(247, 235, 211, 0.72);
        border: 1.5px solid rgba(185, 130, 69, 0.38);
        min-width: 0;
      }
      :where(.ms-wall-head) {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      :where(.ms-wall-title) {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 13.5px;
        font-weight: 700;
        color: #4d2c12;
      }
      :where(.ms-wall-sub) {
        font-size: 11.5px;
        color: var(--muted, #785b42);
      }
      :where(.ms-wall-grid) {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
      }
      :where(.ms-wall-item) {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 4px;
        padding: 9px 10px;
        border-radius: 12px;
        border: 1.5px solid rgba(185, 130, 69, 0.38);
        background: rgba(255, 251, 242, 0.88);
        color: #462a14;
        cursor: pointer;
        text-align: left;
        min-width: 0;
        width: 100%;
        transition: transform 0.14s ease, border-color 0.14s ease, box-shadow 0.14s ease;
      }
      :where(.ms-wall-item:hover) {
        transform: translateY(-1px);
        border-color: #d9973b;
      }
      :where(.ms-wall-item.is-selected) {
        border-color: #c98324;
        background: #fff9ea;
        box-shadow: 0 0 0 2px rgba(217, 151, 59, 0.28);
      }
      :where(.ms-wall-item.is-solved) {
        background: rgba(232, 243, 224, 0.85);
        border-color: rgba(93, 135, 100, 0.48);
      }
      :where(.ms-wall-row) {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        width: 100%;
        font-size: 11px;
      }
      :where(.ms-wall-num) {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-weight: 700;
        color: #8c5a24;
      }
      :where(.ms-wall-status) {
        padding: 1px 6px;
        border-radius: 999px;
        font-size: 10.5px;
        font-weight: 700;
        background: rgba(238, 219, 184, 0.8);
        color: #6b4318;
        white-space: nowrap;
      }
      :where(.ms-wall-item.is-solved .ms-wall-status) {
        background: rgba(183, 218, 174, 0.85);
        color: #264d2d;
      }
      :where(.ms-wall-item.is-active .ms-wall-status) {
        background: rgba(246, 206, 128, 0.9);
        color: #6b3c09;
      }
      :where(.ms-wall-name) {
        font-size: 12.2px;
        font-weight: 700;
        color: #3d220d;
        line-height: 1.35;
        width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      :where(.ms-wall-bounty) {
        font-size: 11px;
        color: var(--muted, #785b42);
      }
      @media (max-width: 640px) {
        :where(.ms-letter-box) {
          padding: 14px 12px;
          gap: 10px;
        }
        :where(.ms-letter-title) {
          font-size: 16.5px;
        }
        :where(.ms-wax-seal) {
          width: 40px;
          height: 40px;
        }
        :where(.ms-wax-seal svg) {
          width: 22px;
          height: 22px;
        }
        :where(.ms-actions) {
          flex-direction: column;
          align-items: stretch;
        }
        :where(.ms-actions button) {
          width: 100%;
          padding-left: 14px;
          padding-right: 14px;
        }
        :where(.ms-wall-grid) {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
    `;
    document.head.appendChild(style);
  }

  function buildStockNoticeHtml(puzzle, isSolved, isHintRevealed) {
    if (isSolved) return '';
    const gameState = getGameState();
    const stock = gameState && gameState.stock ? gameState.stock : null;
    if (!stock) return '';

    let totalStems = 0;
    Object.keys(stock).forEach((k) => {
      totalStems += Math.max(0, Number(stock[k]) || 0);
    });

    const missingIds = puzzle.reqFlowers.filter((fid) => (Number(stock[fid]) || 0) <= 0);
    const hasAllReq = missingIds.length === 0;
    const hasEnoughStems = totalStems >= (puzzle.minStems || 3);

    if (hasAllReq && hasEnoughStems) {
      if (isHintRevealed) {
        const chips = puzzle.reqFlowers.map((fid) => {
          const cnt = Number(stock[fid]) || 0;
          return `<span class="ms-stock-chip">${escapeHtml(getFlowerName(fid))} ×${cnt}</span>`;
        }).join('');
        return `
          <div class="ms-stock-notice is-ready">
            ${getIcon('check', 'clay-ic-xs')}
            <span>所需关键花材已备齐，随时可进花台解谜：</span>
            ${chips}
          </div>
        `;
      }
      return `
        <div class="ms-stock-notice is-ready">
          ${getIcon('check', 'clay-ic-xs')}
          <span>花架库存充裕，线索对应的关键花材均已在架，随时可以进花台破译！</span>
        </div>
      `;
    }

    if (isHintRevealed) {
      const chips = puzzle.reqFlowers.map((fid) => {
        const cnt = Number(stock[fid]) || 0;
        const cls = cnt > 0 ? 'ms-stock-chip' : 'ms-stock-chip is-missing';
        const suffix = cnt > 0 ? `×${cnt}` : '缺货';
        return `<span class="${cls}">${escapeHtml(getFlowerName(fid))} ${suffix}</span>`;
      }).join('');
      return `
        <div class="ms-stock-notice">
          ${getIcon('basket', 'clay-ic-xs')}
          <span>花架提醒：部分花材尚缺，可先去「晨市与升级」选购或在「窗台小花圃」培育：</span>
          ${chips}
        </div>
      `;
    }

    const lackText = missingIds.length > 0
      ? `线索对应的关键花材目前尚缺 ${missingIds.length} 味，可先轻翻花语提示，或去「晨市与升级 / 窗台小花圃」备齐鲜花后再来破译！`
      : `关键花材都在花架上啦！当前总花枝不足 ${puzzle.minStems} 枝，也可先去「晨市与升级 / 窗台小花圃」补充几枝配花。`;
    return `
      <div class="ms-stock-notice">
        ${getIcon('basket', 'clay-ic-xs')}
        <span>${escapeHtml(lackText)}</span>
      </div>
    `;
  }

  function renderModal() {
    if (typeof document === 'undefined') return;
    ensureBaseStyles();
    const body = document.getElementById('mystery-body');
    if (!body) return;

    const puzzle = PUZZLE_MAP[selectedPuzzleId] || PUZZLE_MAP[getFeaturedPuzzleId()] || PUZZLES[0];
    selectedPuzzleId = puzzle.id;

    const idx = PUZZLES.findIndex((p) => p.id === puzzle.id);
    const numLabel = `0${idx + 1}`;
    const isSolved = state.solvedIds.includes(puzzle.id);
    const isActive = state.activePuzzleId === puzzle.id;
    const isHintRevealed = state.revealedHintIds.includes(puzzle.id);
    const solvedCount = state.solvedIds.length;
    const gameState = getGameState();
    const coins = Number.isFinite(Number(gameState.coins)) ? Math.floor(Number(gameState.coins)) : 0;
    const seedName = getSeedName(puzzle.rewardSeedId);
    const mistInfo = getMistInfo(puzzle.bonusMist);

    const cluesHtml = puzzle.clues.map((line, i) => `
      <li class="ms-clue-item">
        <span class="ms-clue-tag">${escapeHtml(CLUE_LABELS[i] || `线索 ${i + 1}`)}</span>
        <span class="ms-clue-text">${escapeHtml(line)}</span>
      </li>
    `).join('');

    const bonusPillText = puzzle.bonusMist
      ? `契合信中香雾 +${MIST_BONUS_COINS} · 真丝带 +${RIBBON_BONUS_COINS}`
      : `系真丝带结 +${RIBBON_BONUS_COINS} 贝壳`;

    let solvedBannerHtml = '';
    if (isSolved) {
      const answerFlowers = puzzle.reqFlowers.map((fid) => `【${getFlowerName(fid)}】`).join(' + ');
      const mistNote = mistInfo ? ` · 推荐香雾「${mistInfo.name}」` : '';
      solvedBannerHtml = `
        <div class="ms-solved-banner">
          ${getIcon('check', 'clay-ic-sm')}
          <span>已破译归档！花语真解：${escapeHtml(answerFlowers)}${escapeHtml(mistNote)}</span>
        </div>
      `;
    }

    const hintBoxHtml = (!isSolved && isHintRevealed)
      ? `
        <div class="ms-hint-box" id="ms-hint-box">
          ${getIcon('book', 'clay-ic-sm')}
          <span>${escapeHtml(puzzle.hintText)}</span>
        </div>
      `
      : '';

    const stockNoticeHtml = buildStockNoticeHtml(puzzle, isSolved, isHintRevealed);

    let actionsHtml = '';
    if (!isSolved) {
      const hintBtnLabel = isHintRevealed
        ? '已翻开提示（免费重读）'
        : `轻翻花语提示 (-${HINT_COST} 贝壳)`;
      const acceptBtnLabel = isActive
        ? '继续悬赏 · 进花台解谜'
        : '接下悬赏 · 进花台解谜';
      actionsHtml = `
        <div class="ms-actions">
          <button type="button" id="btn-mystery-hint" class="btn-soft ms-hint-btn" data-ms-action="hint" data-ms-id="${escapeHtml(puzzle.id)}">
            ${getIcon('book', 'clay-ic-sm')}
            <span>${escapeHtml(hintBtnLabel)}</span>
          </button>
          <button type="button" id="btn-mystery-accept" class="btn-warm ms-accept-btn" data-ms-action="accept" data-ms-id="${escapeHtml(puzzle.id)}">
            ${getIcon('shears', 'clay-ic-sm')}
            <span>${escapeHtml(acceptBtnLabel)}</span>
          </button>
        </div>
      `;
    } else {
      const nextUnsolved = PUZZLES.find((p) => !state.solvedIds.includes(p.id));
      actionsHtml = nextUnsolved
        ? `
          <div class="ms-actions">
            <button type="button" class="btn-warm ms-accept-btn" data-ms-action="select" data-ms-id="${escapeHtml(nextUnsolved.id)}">
              ${getIcon('mail', 'clay-ic-sm')}
              <span>查看下一封未破译悬赏信：${escapeHtml(nextUnsolved.title)}</span>
            </button>
          </div>
        `
        : `
          <div class="ms-actions">
            <div class="ms-solved-banner" style="width:100%">
              ${getIcon('trophy', 'clay-ic-sm')}
              <span>蜜桃湾全部 6 封神秘花语悬赏信均已圆满破译！随时可重温每封来信。</span>
            </div>
          </div>
        `;
    }

    const wallItemsHtml = PUZZLES.map((p, i) => {
      const pSolved = state.solvedIds.includes(p.id);
      const pActive = state.activePuzzleId === p.id;
      const pSelected = p.id === puzzle.id;
      const cls = [
        'ms-wall-item',
        pSelected ? 'is-selected' : '',
        pSolved ? 'is-solved' : '',
        pActive ? 'is-active' : ''
      ].filter(Boolean).join(' ');
      const statusIcon = pSolved ? 'check' : (pActive ? 'sparkle' : 'mail');
      const statusText = pSolved ? '已破译' : (pActive ? '解谜中' : '待破译');
      return `
        <button type="button" class="${cls}" data-ms-action="select" data-ms-id="${escapeHtml(p.id)}" aria-pressed="${pSelected ? 'true' : 'false'}">
          <div class="ms-wall-row">
            <span class="ms-wall-num">${getIcon(statusIcon, 'clay-ic-xs')} #${i + 1}</span>
            <span class="ms-wall-status">${statusText}</span>
          </div>
          <span class="ms-wall-name">${escapeHtml(p.title)}</span>
          <span class="ms-wall-bounty">悬赏 ${p.bountyCoins} 贝壳</span>
        </button>
      `;
    }).join('');

    body.innerHTML = `
      <div class="ms-topbar">
        <div class="ms-topbar-left">
          ${getIcon('mail', 'clay-ic-sm')}
          <span>蜜桃湾神秘花语悬赏信 · 按信中暗语配花赢取高额贝壳与珍稀花种</span>
        </div>
        <span class="ms-topbar-coins" title="当前可用发光贝壳">
          ${getIcon('shell', 'clay-ic-xs')}
          <span>${coins} 贝壳</span>
        </span>
      </div>

      <article class="ms-letter-box${isSolved ? ' is-solved' : ''}">
        <div class="ms-letter-head">
          <div class="ms-letter-meta">
            <span class="ms-letter-kicker">${isSolved ? `SOLVED ARCHIVE #${numLabel} · 已破译悬赏信` : `MYSTERY LETTER #${numLabel} · 匿名花语悬赏`}</span>
            <h3 class="ms-letter-title">${escapeHtml(puzzle.title)}</h3>
            <span class="ms-letter-sender">
              ${getIcon('diary', 'clay-ic-xs')}
              <span>寄信人：${escapeHtml(puzzle.sender)}</span>
            </span>
          </div>
          <div class="ms-wax-seal${isSolved ? ' is-solved' : ''}" aria-hidden="true">
            ${getIcon(isSolved ? 'check' : 'waxSeal')}
          </div>
        </div>

        <p class="ms-letter-quote">${escapeHtml(puzzle.letter)}</p>

        <ol class="ms-clue-list" aria-label="花语推理线索">
          ${cluesHtml}
        </ol>

        <div class="ms-reward-row">
          <span class="ms-reward-pill">
            ${getIcon('shell', 'clay-ic-xs')}
            <span>悬赏 ${puzzle.bountyCoins} 贝壳</span>
          </span>
          <span class="ms-reward-pill is-seed">
            ${getIcon('pot', 'clay-ic-xs')}
            <span>赠 ${escapeHtml(seedName)} ×1</span>
          </span>
          <span class="ms-reward-pill is-bonus">
            ${getIcon('sparkle', 'clay-ic-xs')}
            <span>${escapeHtml(bonusPillText)}</span>
          </span>
        </div>

        ${solvedBannerHtml}
        ${hintBoxHtml}
        ${stockNoticeHtml}
        ${actionsHtml}
      </article>

      <section class="ms-wall-section" aria-label="已破译悬赏墙">
        <div class="ms-wall-head">
          <span class="ms-wall-title">
            ${getIcon('waxSeal', 'clay-ic-sm')}
            <span>已破译悬赏墙 (${solvedCount} / ${PUZZLES.length})</span>
          </span>
          <span class="ms-wall-sub">点选任意悬赏信切换阅览或接取</span>
        </div>
        <div class="ms-wall-grid">
          ${wallItemsHtml}
        </div>
      </section>
    `;

    bindBodyEvents(body);
  }

  function bindBodyEvents(body) {
    if (!body || body.dataset.mysteryBound === '1') return;
    body.dataset.mysteryBound = '1';
    body.addEventListener('click', (ev) => {
      const btn = ev.target && ev.target.closest ? ev.target.closest('[data-ms-action]') : null;
      if (!btn) return;
      const action = btn.getAttribute('data-ms-action');
      const id = btn.getAttribute('data-ms-id');
      if (action === 'select') {
        selectPuzzle(id);
      } else if (action === 'hint') {
        revealHint(id);
      } else if (action === 'accept') {
        acceptPuzzle(id);
      }
    });
  }

  function selectPuzzle(id) {
    if (!id || !PUZZLE_MAP[id]) return;
    selectedPuzzleId = id;
    playSfx('playBookTurn');
    renderModal();
  }

  function revealHint(id) {
    const puzzle = PUZZLE_MAP[id || selectedPuzzleId];
    if (!puzzle) return;

    if (state.solvedIds.includes(puzzle.id) || state.revealedHintIds.includes(puzzle.id)) {
      playSfx('playBookTurn');
      showToast('这封信的花语提示已经免费展开啦，细读后再去花台解谜吧！');
      renderModal();
      return true;
    }

    const gameState = getGameState();
    const coins = Number.isFinite(Number(gameState.coins)) ? Number(gameState.coins) : 0;
    if (coins < HINT_COST) {
      playSfx('playUiClick');
      showToast(`贝壳还差一点点哦，轻翻花语提示需要 ${HINT_COST} 枚贝壳～`);
      return false;
    }

    const bridge = getBridge();
    if (bridge && typeof bridge.addCoins === 'function') {
      bridge.addCoins(-HINT_COST, 'mystery_hint');
    }

    state.revealedHintIds.push(puzzle.id);
    saveToStorage();
    playSfx('playPaperRustle');
    showToast(`轻翻信纸背面（-${HINT_COST} 贝壳），花语解密提示已展开！`);
    refreshAllHud();
    renderModal();
    return true;
  }

  function acceptPuzzle(id) {
    const puzzle = PUZZLE_MAP[id || selectedPuzzleId];
    if (!puzzle) return false;

    if (state.solvedIds.includes(puzzle.id)) {
      showToast('这封神秘悬赏信已经破译归档啦，挑一封新的来信吧！');
      return false;
    }

    state.activePuzzleId = puzzle.id;
    selectedPuzzleId = puzzle.id;
    saveToStorage();
    playSfx('playWaxSeal');
    closeModal();
    refreshAllHud();

    const bridge = getBridge();
    if (bridge && typeof bridge.startMysteryInStudio === 'function') {
      bridge.startMysteryInStudio(clonePuzzle(puzzle));
    }
    return true;
  }

  function openModal(puzzleId) {
    if (typeof document === 'undefined') return;
    if (puzzleId && PUZZLE_MAP[puzzleId]) {
      selectedPuzzleId = puzzleId;
    } else {
      selectedPuzzleId = getFeaturedPuzzleId();
    }
    const modal = document.getElementById('mystery-modal');
    if (!modal) return;
    renderModal();
    modal.classList.remove('hidden');
    if (global.ClayIcons && typeof global.ClayIcons.hydrate === 'function') {
      try {
        global.ClayIcons.hydrate(modal);
      } catch (_) {}
    }
    playSfx('playBookTurn');
  }

  function closeModal() {
    if (typeof document === 'undefined') return;
    const modal = document.getElementById('mystery-modal');
    if (modal) {
      modal.classList.add('hidden');
    }
  }

  // 启动时自动从 localStorage 恢复悬赏解谜进度
  loadState();

  global.ClayMystery = {
    PUZZLES,
    getState,
    loadState,
    resetState,
    onNewDay,
    openModal,
    closeModal,
    getActivePuzzle,
    cancelActivePuzzle,
    evaluateSubmission,
    hasUnsolvedToday,
    renderModal,
    selectPuzzle,
    revealHint
  };
})(window);
