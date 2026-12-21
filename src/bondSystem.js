// src/bondSystem.js — 《多灵球的花店 · 蜜桃海边》6 位小镇居民好感度羁绊与湖畔赠礼系统 (window.ClayBonds)
// 零 OS Emoji · 手绘暖釉 SVG 图标 · 3 档羁绊成长 · 湖畔干花赠礼联动

(function (global) {
  'use strict';

  const STORAGE_KEY = 'duoling_peach_bonds_v1';
  const RESIDENT_IDS = ['milo', 'lulu', 'arthur', 'vivian', 'martha', 'noah'];

  const BOND_TIERS = [
    {
      level: 1,
      levelName: '初识',
      minPoints: 0,
      maxPoints: 39,
      nextPoints: 40,
      budgetBonusRate: 0,
      perkText: '交付 S 级花束或广场赠礼可升温羁绊'
    },
    {
      level: 2,
      levelName: '熟客',
      minPoints: 40,
      maxPoints: 84,
      nextPoints: 85,
      budgetBonusRate: 0.12,
      perkText: '熟客偏爱：点单基础预算永久 +12%'
    },
    {
      level: 3,
      levelName: '挚友',
      minPoints: 85,
      maxPoints: 100,
      nextPoints: 100,
      budgetBonusRate: 0.25,
      perkText: '暖灯挚友：基础预算永久 +25% · 每次交付额外赠花种'
    }
  ];

  // 6 位蜜桃湾居民专属偏爱稀有花种、分阶暖心台词与湖畔干花赠礼回话
  const RESIDENT_BOND_META = {
    milo: {
      id: 'milo',
      shortName: '阿莫',
      favSeedId: 'lily',
      lv1Quote: '邮差包里还带着晨露气味，每次路过多灵球的花店，脚步都会不自觉慢下来呢。',
      lv2Quote: '现在推开多灵球的花店的木门，比敲河畔小屋还自在！以后送信顺路，我天天替你捎来好消息～',
      lv3Quote: '你教会我用花替害羞的心意敲门，如今这里就是我在蜜桃湾最安心的驿站。这颗晨光铃兰种球，愿幸福常留你窗台！',
      giftReply: '哇，这是你亲手压制的干花手作吗？我要小心翼翼夹进邮差日志的第一页！收下这些贝壳和晨光铃兰种球吧，以后送信想起你都会微笑呢！'
    },
    lulu: {
      id: 'lulu',
      shortName: '露露',
      favSeedId: 'tulip',
      lv1Quote: '面包坊的蜂蜜麦香和花房的清甜最搭啦，有空常来尝刚出炉的可颂呀！',
      lv2Quote: '每次闻见你店里的花香，揉面团都有新灵感！以后来订花，可颂和贝壳预算都给你留最丰厚的那份～',
      lv3Quote: '外婆的手艺和你外婆的暖灯，在咱们手里重新连在一起啦！奶油郁金香种球送给你，愿我们像花香和麦香一样永远作伴！',
      giftReply: '天哪，这件干花手作也太精致啦！我要摆在面包坊的玻璃柜正中央让大家欣赏！这是刚攒好的发光贝壳和奶油郁金香种球，请你一定收下～'
    },
    arthur: {
      id: 'arthur',
      shortName: '布朗爷爷',
      favSeedId: 'ranunculus',
      lv1Quote: '好花和老钟表一样急不得，慢慢修剪，时光总会报以温柔。',
      lv2Quote: '老头子活了大半辈子，最懂得珍惜实在手艺。你在暖灯下侍弄花枝的样子，让整条老街都暖和起来咯。',
      lv3Quote: '谢谢你让停摆十年的旧怀表重新走动。往后岁月还长，老钟表铺的窗台永远留给你的花——这枚落日洋牡丹块根，送给老头子的忘年挚友！',
      giftReply: '哟，竟是你亲手压出的干花手作！色泽留得这么妥帖，真是难得的静心工夫。收下这袋贝壳与落日洋牡丹块根，摆去窗台晒晒暖阳吧！'
    },
    vivian: {
      id: 'vivian',
      shortName: '薇薇安',
      favSeedId: 'fairy_kiss',
      lv1Quote: '湖风拂过花瓣的弧度，总让我想起温柔的大调圆舞曲。',
      lv2Quote: '谱架旁只要摆着你搭的花，握琴弓的手就会变得笃定。你是蜜桃湾最懂花香韵律的知音。',
      lv3Quote: '曾经我把琴锁了两年，是你的暖灯花束替我按住了微颤的弦。这颗仙子之吻花种送给你，下一首小夜曲，永远有你的一份席位。',
      giftReply: '这份干花手作像被封存进琥珀里的温柔乐句……我想把它挂在琴盒内衬上！请收下这些贝壳和仙子之吻花种，愿湖畔微风常伴你左右。'
    },
    martha: {
      id: 'martha',
      shortName: '玛莎奶奶',
      favSeedId: 'peony',
      lv1Quote: '孩子，忙完手里的花枝，随时来奶奶院子里喝杯温热洋甘菊茶呀。',
      lv2Quote: '瞧你照看多灵球的花店这股温柔劲儿，真像极了当年的你外婆。奶奶点花从不吝惜，好手艺值得最好的心意。',
      lv3Quote: '谢谢你用花香替我唤回了远方的小艾，如今你也是奶奶心里最疼爱的自家孩子。这粒莎拉芍药花种留给你，愿你的窗台岁岁盛放！',
      giftReply: '哎呀，这手作干花真是巧夺天工，闻着还有淡淡草木清香呢！奶奶把这包发光贝壳和莎拉芍药花种塞给你，晚上可得早点歇息，别累着呀！'
    },
    noah: {
      id: 'noah',
      shortName: '诺亚',
      favSeedId: 'lychee_rose',
      lv1Quote: '拱窗透进来的蜂蜜色光影，每天都能给我的速写本带来新灵感！',
      lv2Quote: '是你让我明白，打动人心的从不是冷冰冰的标准色卡，而是花瓣承接阳光的温度！以后你的每一束花都是我的头号写生模特！',
      lv3Quote: '画展里大家驻足最久的，正是我画的多灵球的花店！这株荔枝玫瑰嫩苗送给我最棒的艺术搭档，等它开花，我给你画一整本水彩花谱！',
      giftReply: '太酷了吧！干花的肌理和暖棕色影简直就是现成的自然拼贴画！我要夹在速写本最宝贝的那一页！收下这些贝壳和荔枝玫瑰嫩苗吧！'
    }
  };

  const FALLBACK_SEED_NAMES = {
    lily: '晨光铃兰种球',
    peony: '莎拉芍药花种',
    fairy_kiss: '仙子之吻花种',
    ranunculus: '落日洋牡丹块根',
    lychee_rose: '荔枝玫瑰嫩苗',
    tulip: '奶油郁金香种球'
  };

  function createEmptyState() {
    const points = {};
    for (let i = 0; i < RESIDENT_IDS.length; i++) {
      points[RESIDENT_IDS[i]] = 0;
    }
    return {
      points,
      giftedToday: {}
    };
  }

  for (const g of global.neighbors || []) {
    const id='visitor'+g.id,c=global.ClayShopData.CUSTOMERS[id];
    RESIDENT_IDS.push(id);
    RESIDENT_BOND_META[id]={id,shortName:c.name,favSeedId:'tulip',lv1Quote:g.traits,lv2Quote:c.byeTag,lv3Quote:'走到这儿总想进来坐一坐。',giftReply:'谢谢你，还记得我上次来。'};
  }
  let bondState = createEmptyState();

  function clampPoints(val) {
    const n = Math.round(Number(val) || 0);
    if (n < 0) return 0;
    if (n > 100) return 100;
    return n;
  }

  function normalizeCustId(custId) {
    if (custId && Object.prototype.hasOwnProperty.call(RESIDENT_BOND_META, custId)) {
      return custId;
    }
    return 'milo';
  }

  function isKnownResident(custId) {
    return !!(custId && Object.prototype.hasOwnProperty.call(RESIDENT_BOND_META, custId));
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getIcon(name, extraClass) {
    const cls = extraClass || 'clay-ic-xs';
    try {
      if (global.ClayGameBridge && typeof global.ClayGameBridge.getIcon === 'function') {
        return global.ClayGameBridge.getIcon(name, cls);
      }
      if (global.ClayIcons && typeof global.ClayIcons.get === 'function') {
        return global.ClayIcons.get(name, cls);
      }
    } catch (_) {}
    return '';
  }

  function showToast(msg) {
    try {
      if (global.ClayGameBridge && typeof global.ClayGameBridge.showToast === 'function') {
        global.ClayGameBridge.showToast(msg);
      }
    } catch (_) {}
  }

  function playSfx(methodName) {
    try {
      if (global.ClayGameBridge && typeof global.ClayGameBridge.playSfx === 'function') {
        global.ClayGameBridge.playSfx(methodName);
        return;
      }
      if (global.ClayAudio && typeof global.ClayAudio[methodName] === 'function') {
        global.ClayAudio[methodName]();
      }
    } catch (_) {}
  }

  function getSeedName(seedId) {
    try {
      const seeds = global.ClayShopData && Array.isArray(global.ClayShopData.PLANTER_SEEDS)
        ? global.ClayShopData.PLANTER_SEEDS
        : null;
      if (seeds) {
        const found = seeds.find((s) => s && s.id === seedId);
        if (found && found.name) return found.name;
      }
    } catch (_) {}
    return FALLBACK_SEED_NAMES[seedId] || '珍稀花种';
  }

  function getResidentDisplayName(custId) {
    const cid = normalizeCustId(custId);
    try {
      const cust = global.ClayShopData && global.ClayShopData.CUSTOMERS && global.ClayShopData.CUSTOMERS[cid];
      if (cust && cust.name) return cust.name;
    } catch (_) {}
    return RESIDENT_BOND_META[cid].shortName;
  }

  function resolveTier(points) {
    const pts = clampPoints(points);
    if (pts >= 85) return BOND_TIERS[2];
    if (pts >= 40) return BOND_TIERS[1];
    return BOND_TIERS[0];
  }

  function persist() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(bondState));
      }
    } catch (_) {}
  }

  function loadFromStorage() {
    try {
      if (!global.localStorage) return;
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        applySaved(parsed, false);
      }
    } catch (_) {}
  }

  function applySaved(saved, shouldPersist) {
    const fresh = createEmptyState();
    if (saved && typeof saved === 'object') {
      const srcPoints = saved.points && typeof saved.points === 'object' ? saved.points : {};
      for (let i = 0; i < RESIDENT_IDS.length; i++) {
        const id = RESIDENT_IDS[i];
        fresh.points[id] = clampPoints(srcPoints[id]);
      }
      const srcGifted = saved.giftedToday && typeof saved.giftedToday === 'object' ? saved.giftedToday : {};
      for (let i = 0; i < RESIDENT_IDS.length; i++) {
        const id = RESIDENT_IDS[i];
        if (srcGifted[id]) fresh.giftedToday[id] = true;
      }
    }
    bondState = fresh;
    if (shouldPersist !== false) persist();
  }

  function getState() {
    const pointsCopy = {};
    for (let i = 0; i < RESIDENT_IDS.length; i++) {
      const id = RESIDENT_IDS[i];
      pointsCopy[id] = clampPoints(bondState.points[id]);
    }
    const giftedCopy = {};
    Object.keys(bondState.giftedToday).forEach((k) => {
      if (isKnownResident(k) && bondState.giftedToday[k]) {
        giftedCopy[k] = true;
      }
    });
    return {
      points: pointsCopy,
      giftedToday: giftedCopy
    };
  }

  function loadState(saved) {
    applySaved(saved, true);
    return getState();
  }

  function resetState() {
    bondState = createEmptyState();
    persist();
    return getState();
  }

  function onNewDay() {
    bondState.giftedToday = {};
    persist();
    return getState();
  }

  function getBond(custId) {
    const cid = normalizeCustId(custId);
    const meta = RESIDENT_BOND_META[cid];
    const points = clampPoints(bondState.points[cid]);
    const tier = resolveTier(points);
    const pct = points;
    const quote = tier.level === 3
      ? meta.lv3Quote
      : (tier.level === 2 ? meta.lv2Quote : meta.lv1Quote);

    return {
      custId: cid,
      points,
      level: tier.level,
      levelName: tier.levelName,
      nextPoints: tier.nextPoints,
      pct,
      budgetBonusRate: tier.budgetBonusRate,
      perkText: tier.perkText,
      favSeedId: meta.favSeedId,
      favSeedName: getSeedName(meta.favSeedId),
      quote,
      giftedToday: !!bondState.giftedToday[cid]
    };
  }

  function syncActiveDomForResident(custId) {
    if (typeof document === 'undefined') return;
    const pill = document.getElementById('lobby-bond-pill');
    if (pill && pill.dataset && pill.dataset.custId === custId) {
      renderLobbyBondPill(custId);
    }
    const plazaBar = document.getElementById('plaza-bond-bar');
    if (plazaBar && plazaBar.dataset && plazaBar.dataset.custId === custId) {
      renderPlazaBondBar(custId);
    }
  }

  function addBond(custId, delta, reason) {
    const cid = normalizeCustId(custId);
    const prevBond = getBond(cid);
    const prevLevel = prevBond.level;
    const amount = Math.round(Number(delta) || 0);
    const nextPts = clampPoints(prevBond.points + amount);

    bondState.points[cid] = nextPts;
    persist();

    const bond = getBond(cid);
    const newLevel = bond.level;
    const leveledUp = newLevel > prevLevel;

    if (leveledUp) {
      playSfx('playSuccessChime');
      if (reason !== 'plaza_gift') {
        const displayName = getResidentDisplayName(cid);
        showToast(`与${displayName}的羁绊升至 Lv.${newLevel} ${bond.levelName}！${bond.perkText}`);
      }
    }

    syncActiveDomForResident(cid);

    return {
      prevLevel,
      newLevel,
      leveledUp,
      bond
    };
  }

  function getGiftableCount() {
    try {
      if (global.ClayDryCraft && typeof global.ClayDryCraft.getGiftableItems === 'function') {
        const list = global.ClayDryCraft.getGiftableItems();
        return Array.isArray(list) ? list.length : 0;
      }
    } catch (_) {}
    return 0;
  }

  function giveDryGiftToResident(custId) {
    let rawId = custId;
    if (!rawId && global.ClayGameBridge && typeof global.ClayGameBridge.getPlazaCustomerId === 'function') {
      try {
        rawId = global.ClayGameBridge.getPlazaCustomerId();
      } catch (_) {}
    }
    const cid = normalizeCustId(rawId);
    const meta = RESIDENT_BOND_META[cid];

    const dryCraft = global.ClayDryCraft;
    const giftable = dryCraft && typeof dryCraft.getGiftableItems === 'function'
      ? dryCraft.getGiftableItems()
      : [];

    if (!Array.isArray(giftable) || giftable.length === 0) {
      showToast('还没有手作干花礼物哦！先去「蜜桃湾 → 干花手作台」压一枝书签或干花束吧～');
      renderPlazaBondBar(cid);
      return { ok: false };
    }

    const item = dryCraft && typeof dryCraft.consumeOneGift === 'function'
      ? dryCraft.consumeOneGift()
      : null;

    if (!item) {
      showToast('还没有手作干花礼物哦！先去「蜜桃湾 → 干花手作台」压一枝书签或干花束吧～');
      renderPlazaBondBar(cid);
      return { ok: false };
    }

    const itemName = item.name || '手作干花礼';
    const bondGain = Math.max(1, Math.round(Number(item.bondGain) || 30));
    const coinsGain = 35;
    const seedId = meta.favSeedId;
    const seedName = getSeedName(seedId);

    bondState.giftedToday[cid] = true;
    const bondRes = addBond(cid, bondGain, 'plaza_gift');

    try {
      if (global.ClayGameBridge && typeof global.ClayGameBridge.addCoins === 'function') {
        global.ClayGameBridge.addCoins(coinsGain, 'bond_gift');
      }
    } catch (_) {}

    try {
      if (global.ClayGameBridge && typeof global.ClayGameBridge.addSeed === 'function') {
        global.ClayGameBridge.addSeed(seedId, 1);
      }
    } catch (_) {}

    playSfx('playKeepsakeGift');

    try {
      if (global.NpcActor) {
        if (typeof global.NpcActor.setMood === 'function') {
          global.NpcActor.setMood('plaza', 'delighted', {
            sign: 'heart',
            signMs: 2400,
            forceSign: true
          });
        }
        if (typeof global.NpcActor.triggerGesture === 'function') {
          global.NpcActor.triggerGesture('plaza', 'bow');
        }
      }
    } catch (_) {}

    if (bondRes.leveledUp) {
      showToast(
        `赠出「${itemName}」给${meta.shortName}！羁绊升至 Lv.${bondRes.newLevel} ${bondRes.bond.levelName} · +${coinsGain} 贝壳 · 获赠【${seedName}】！`
      );
    } else {
      showToast(
        `赠出「${itemName}」给${meta.shortName}！心意 +${bondGain} · +${coinsGain} 贝壳 · 获赠【${seedName}】！`
      );
    }

    renderPlazaBondBar(cid);
    syncActiveDomForResident(cid);

    try {
      if (global.ClayGameBridge && typeof global.ClayGameBridge.refreshAllHud === 'function') {
        global.ClayGameBridge.refreshAllHud();
      }
    } catch (_) {}

    return {
      ok: true,
      itemName,
      reply: meta.giftReply,
      bondGain,
      coinsGain,
      seedId,
      seedName,
      leveledUp: bondRes.leveledUp,
      bond: bondRes.bond
    };
  }

  function renderLobbyBondPill(custId) {
    if (typeof document === 'undefined') return null;
    const el = document.getElementById('lobby-bond-pill');
    if (!el) return null;

    const cid = normalizeCustId(custId);
    const bond = getBond(cid);

    el.dataset.custId = cid;
    el.dataset.level = String(bond.level);
    el.classList.remove('bond-lv-1', 'bond-lv-2', 'bond-lv-3');
    el.classList.add('bond-lv-' + bond.level);
    el.title = bond.perkText;

    const heartIc = getIcon(bond.level === 3 ? 'sparkle' : 'heart', 'clay-ic-xs');
    el.innerHTML = `${heartIc}<span>Lv.${bond.level} ${escapeHtml(bond.levelName)} · 心意 ${bond.points}/100</span>`;
    return bond;
  }

  function renderPlazaBondBar(custId) {
    if (typeof document === 'undefined') return null;
    const cid = normalizeCustId(custId);
    const bond = getBond(cid);
    const giftCount = getGiftableCount();

    const bar = document.getElementById('plaza-bond-bar');
    if (bar) {
      bar.dataset.custId = cid;
      bar.dataset.level = String(bond.level);
      bar.classList.remove('bond-lv-1', 'bond-lv-2', 'bond-lv-3');
      bar.classList.add('bond-lv-' + bond.level);

      const nextTierLabel = bond.level === 1 ? '熟客' : '挚友';
      const remainPts = Math.max(0, bond.nextPoints - bond.points);
      const progressNote = bond.level < 3
        ? `距${nextTierLabel}还差 ${remainPts}`
        : '挚友圆满';
      const todayBadge = bond.giftedToday
        ? `<span class="pbb-today-tag" style="display:inline-flex;align-items:center;gap:3px;padding:1px 7px;border-radius:999px;background:rgba(141,179,130,0.22);color:#46633d;font-size:11px;font-weight:700;">${getIcon('check', 'clay-ic-xs')}<span>今日已赠礼</span></span>`
        : '';

      bar.innerHTML = `
        <div class="pbb-head" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12px;color:#5c3b21;">
          <span class="pbb-level" style="display:inline-flex;align-items:center;gap:5px;font-weight:800;">
            ${getIcon(bond.level === 3 ? 'sparkle' : 'heart', 'clay-ic-xs')}
            <span>羁绊 Lv.${bond.level} · ${escapeHtml(bond.levelName)}</span>
            ${todayBadge}
          </span>
          <span class="pbb-pts" style="font-size:11.5px;color:#7c5330;font-weight:700;">
            心意 <strong>${bond.points}</strong>/100 · ${escapeHtml(progressNote)}
          </span>
        </div>
        <div class="pbb-track" style="width:100%;height:7px;border-radius:999px;background:rgba(139,94,52,0.16);overflow:hidden;margin:5px 0 6px;">
          <div class="pbb-fill" style="width:${bond.pct}%;height:100%;border-radius:999px;background:linear-gradient(90deg,#e59aa5 0%,#f2be5c 100%);transition:width 0.35s ease;"></div>
        </div>
        <div class="pbb-meta" style="display:flex;align-items:center;justify-content:space-between;gap:6px 12px;flex-wrap:wrap;font-size:11.5px;color:#6e4928;line-height:1.4;">
          <span class="pbb-perk" style="display:inline-flex;align-items:center;gap:4px;">
            ${getIcon('sparkle', 'clay-ic-xs')}
            <span>${escapeHtml(bond.perkText)}</span>
          </span>
          <span class="pbb-seed" style="display:inline-flex;align-items:center;gap:4px;color:#577049;font-weight:700;">
            ${getIcon('pot', 'clay-ic-xs')}
            <span>偏爱回赠：${escapeHtml(bond.favSeedName)}</span>
          </span>
        </div>
      `;
    }

    const giftBtn = document.getElementById('btn-plaza-gift');
    const giftLabel = document.getElementById('plaza-gift-label');
    const labelText = giftCount > 0
      ? `赠干花礼 (${giftCount}件)`
      : '赠干花礼 (0件)';

    if (giftLabel) {
      giftLabel.textContent = labelText;
    } else if (giftBtn) {
      giftBtn.innerHTML = `${getIcon('ribbon', 'clay-ic-sm')}<span>${escapeHtml(labelText)}</span>`;
    }

    if (giftBtn) {
      giftBtn.dataset.giftCount = String(giftCount);
      giftBtn.classList.toggle('has-gifts', giftCount > 0);
      giftBtn.title = giftCount > 0
        ? `赠出 1 件手作干花礼：心意 +30、贝壳 +35、获赠${bond.favSeedName}`
        : '尚无手作干花礼，可前往「蜜桃湾 → 干花手作台」制作';
    }

    return bond;
  }

  function getStoryVillagerBondHtml(custId) {
    const cid = normalizeCustId(custId);
    const bond = getBond(cid);
    const bonusBadge = bond.budgetBonusRate > 0
      ? `<span class="sbs-bonus" style="display:inline-flex;align-items:center;gap:3px;padding:1px 7px;border-radius:999px;background:rgba(242,190,92,0.28);color:#7a4b16;font-size:11px;font-weight:800;">预算 +${Math.round(bond.budgetBonusRate * 100)}%</span>`
      : '';

    return `
      <div class="story-bond-strip bond-lv-${bond.level}" data-cust-id="${escapeHtml(cid)}" data-level="${bond.level}" style="margin:8px 0 10px;padding:8px 10px;border-radius:12px;background:rgba(255,247,232,0.85);border:1px solid rgba(181,127,75,0.28);box-sizing:border-box;max-width:100%;">
        <div class="sbs-head" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12px;color:#5c3b21;">
          <span class="sbs-level" style="display:inline-flex;align-items:center;gap:5px;font-weight:800;">
            ${getIcon(bond.level === 3 ? 'sparkle' : 'heart', 'clay-ic-xs')}
            <span>羁绊 Lv.${bond.level} · ${escapeHtml(bond.levelName)}</span>
            ${bonusBadge}
          </span>
          <span class="sbs-pts" style="font-size:11.5px;font-weight:700;color:#7e5532;">心意 ${bond.points}/100</span>
        </div>
        <div class="sbs-track" style="width:100%;height:7px;border-radius:999px;background:rgba(139,94,52,0.15);overflow:hidden;margin:6px 0;">
          <div class="sbs-fill" style="width:${bond.pct}%;height:100%;border-radius:999px;background:linear-gradient(90deg,#e59aa5 0%,#f2be5c 100%);transition:width 0.35s ease;"></div>
        </div>
        <div class="sbs-perk" style="display:flex;align-items:center;justify-content:space-between;gap:6px 10px;flex-wrap:wrap;font-size:11.5px;color:#6e4928;line-height:1.45;">
          <span style="display:inline-flex;align-items:center;gap:4px;">
            ${getIcon('sparkle', 'clay-ic-xs')}
            <span>${escapeHtml(bond.perkText)}</span>
          </span>
          <span style="display:inline-flex;align-items:center;gap:4px;color:#577049;font-weight:700;">
            ${getIcon('pot', 'clay-ic-xs')}
            <span>心仪花种：${escapeHtml(bond.favSeedName)}</span>
          </span>
        </div>
        <div class="sbs-quote" style="margin-top:5px;padding-top:5px;border-top:1px dashed rgba(181,127,75,0.24);font-size:11.5px;color:#7a5638;line-height:1.5;word-break:break-word;">
          “${escapeHtml(bond.quote)}”
        </div>
      </div>
    `;
  }

  // 初始化时自动从 localStorage 恢复已存好感度
  loadFromStorage();

  global.ClayBonds = {
    BOND_TIERS,
    RESIDENT_BOND_META,
    getState,
    loadState,
    resetState,
    onNewDay,
    getBond,
    addBond,
    giveDryGiftToResident,
    renderLobbyBondPill,
    renderPlazaBondBar,
    getStoryVillagerBondHtml
  };
})(window);
