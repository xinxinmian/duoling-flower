// src/onboarding.js — 《多灵球的花店 · 蜜桃海边》零遮罩贴身视觉引导（动态手绘箭头浮标 + 呼吸金环，手把手带你完成第一束花！）
// ZERO 黑幕遮罩 / ZERO 强制拦截 / ZERO 系统 Emoji（全部使用 window.ClayIcons）

(function (global) {
  'use strict';

  const STORAGE_KEY = 'duoling_peach_onboard_v1';
  const ENABLED_STORAGE_KEY = 'duoling_peach_softguide_enabled_v1';
  const CALLOUT_ID = 'soft-guide-callout';
  const GLOW_CLASS = 'soft-guide-glow';

  const STEP_IDS = [
    'lobby_listen',
    'lobby_ask',
    'lobby_start',
    'studio_flower_1',
    'studio_flower_2',
    'studio_flower_3',
    'studio_adjust',
    'studio_mist',
    'studio_deliver',
    'lobby_celebrate'
  ];

  // 打开主菜单、幕布、全屏小镇场景或任意手账弹窗时自动静默隐藏，绝不干扰画面
  const CONCEAL_SELECTORS = [
    '#title-screen',
    '#day-curtain',
    '#market-view',
    '#beach-view',
    '#plaza-view',
    '#settings-modal',
    '#save-modal',
    '#seal-modal',
    '#result-modal',
    '#event-modal',
    '#dayend-modal',
    '#story-modal',
    '#album-modal',
    '#share-modal',
    '#collect-modal'
  ];

  const internal = {
    initialized: false,
    enabled: true,
    active: false,
    stepIndex: 0,
    didAsk: false,
    didAdjust: false,
    didMist: false,
    flowersAddedCount: 0,
    glowTargets: [],
    lastScrolledFid: '',
    rafId: 0,
    pollTimer: 0,
    settleTimers: [],
    observer: null,
    dom: null,
    opts: {
      storageKey: STORAGE_KEY,
      enabledKey: ENABLED_STORAGE_KEY,
      onStepChange: null,
      onComplete: null,
      onSkip: null,
      onEnabledChange: null,
      getContext: null
    }
  };

  function $(id) {
    return document.getElementById(id);
  }

  function safeGet(key) {
    try { return global.localStorage ? global.localStorage.getItem(key) : null; } catch (_) { return null; }
  }

  function safeSet(key, val) {
    try { if (global.localStorage) global.localStorage.setItem(key, val); } catch (_) {}
  }

  function safeRemove(key) {
    try { if (global.localStorage) global.localStorage.removeItem(key); } catch (_) {}
  }

  function readPersistedEnabled() {
    const raw = safeGet(internal.opts.enabledKey || ENABLED_STORAGE_KEY);
    return !(raw === '0' || raw === 'false');
  }

  function svgIcon(name, cls) {
    if (global.ClayIcons && typeof global.ClayIcons.get === 'function') {
      return global.ClayIcons.get(name, cls || '');
    }
    return '';
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    let cur = el;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      if (cur.classList && cur.classList.contains('hidden')) return false;
      cur = cur.parentElement;
    }
    const st = global.getComputedStyle ? global.getComputedStyle(el) : null;
    if (st && (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) <= 0.02)) {
      return false;
    }
    const r = el.getBoundingClientRect();
    return r.width >= 6 && r.height >= 6;
  }

  function isInStudio() {
    const s = $('studio-view');
    return !!(s && !s.classList.contains('hidden'));
  }

  function isInLobby() {
    const l = $('lobby-view');
    return !!(l && !l.classList.contains('hidden') && !isInStudio());
  }

  function isSandbox() {
    const who = $('so-who');
    return !!(who && /自由创作/.test(who.textContent || ''));
  }

  function isDeliveryVisible() {
    const d = $('speech-delivery-body');
    return !!(d && isVisible(d));
  }

  function hasConcealingScreen() {
    for (let i = 0; i < CONCEAL_SELECTORS.length; i++) {
      const el = document.querySelector(CONCEAL_SELECTORS[i]);
      if (el && isVisible(el)) return true;
    }
    return false;
  }

  function getStemCount() {
    const chips = document.querySelectorAll('#stem-chips .stem-chip');
    if (chips.length > 0) return chips.length;
    const cnt = $('so-cnt');
    if (cnt) {
      const m = (cnt.textContent || '').match(/^(\d+)/);
      if (m) return parseInt(m[1], 10) || 0;
    }
    return internal.flowersAddedCount;
  }

  function isLayerReady() {
    const chips = document.querySelectorAll('#so-checklist .wish-chip');
    for (let i = 0; i < chips.length; i++) {
      if (/高低层次/.test(chips[i].textContent || '') && chips[i].classList.contains('done')) return true;
    }
    return false;
  }

  function isMistActive() {
    return !!document.querySelector('#mist-btns .mist-btn.active');
  }

  function getFlowerName(slot) {
    const n = slot && slot.querySelector('.fl-slot-name');
    return n ? (n.textContent || '').trim() : '这枝鲜花';
  }

  function findNextFlowerSlot(preferSecond) {
    const wantedNeed = Array.from(document.querySelectorAll('#flower-tray .fl-slot.is-wanted:not(.empty)'));
    if (wantedNeed.length > 0) {
      return preferSecond && wantedNeed.length > 1 ? wantedNeed[1] : wantedNeed[0];
    }
    const wantedDone = Array.from(document.querySelectorAll('#flower-tray .fl-slot.is-wanted-done:not(.empty)'));
    if (wantedDone.length > 0) return wantedDone[0];
    const anySlot = document.querySelector('#flower-tray .fl-slot:not(.empty)');
    return anySlot || null;
  }

  // ============ 9 步「零遮罩 · 先听客人说完再贴身带你插完第一束花」步骤定义 ============
  const STEP_DEFS = {
    lobby_listen: {
      badge: '开店指引',
      icon: 'chat',
      preferSide: 'top',
      getTarget() {
        const actions = $('speech-actions');
        if (actions && isVisible(actions)) return null;
        const stage = $('speech-dialogue-stage');
        if (!stage || !isVisible(stage)) return null;
        const panel = $('speech-panel');
        return panel && isVisible(panel) ? panel : stage;
      },
      getTitle() { return '先听听客人的故事吧'; },
      getText() { return '听听客人今天为什么来。想多聊两句，就顺着话问下去。'; }
    },
    lobby_ask: {
      badge: '开店指引 1/8',
      icon: 'chat',
      preferSide: 'top',
      getTarget() {
        const btn = $('btn-ask-deeper');
        if (btn && !btn.classList.contains('asked') && isVisible(btn)) return btn;
        return null;
      },
      getAnchor(target) {
        const vw = global.innerWidth || 1280;
        const panel = $('speech-panel');
        return (vw >= 861 && panel && isVisible(panel)) ? panel : target;
      },
      getTitle() { return '看看顾客的留言'; },
      getText() { return '可以接着问问他的故事，也可以直接开始插花。'; }
    },
    lobby_start: {
      badge: '开店指引 2/8',
      icon: 'shears',
      preferSide: 'top',
      getTarget() {
        const btn = $('btn-start-arrange');
        return btn && isVisible(btn) ? btn : null;
      },
      getAnchor(target) {
        const vw = global.innerWidth || 1280;
        const panel = $('speech-panel');
        return (vw >= 861 && panel && isVisible(panel)) ? panel : target;
      },
      getTitle() { return '入座开始插第一束花'; },
      getText() { return '选「开始插花」，试着搭配第一枝花。'; }
    },
    studio_flower_1: {
      badge: '插花指引 3/8',
      icon: 'flower',
      preferSide: 'top',
      getTarget() {
        const slot = findNextFlowerSlot(false);
        return slot && isVisible(slot) ? slot : null;
      },
      getTitle(t) { return `挑一枝主花`; },
      getText(t) { return `从花篮里挑一枝你喜欢的花，先定下主色。`; }
    },
    studio_flower_2: {
      badge: '插花指引 4/8',
      icon: 'leaf',
      preferSide: 'top',
      getTarget() {
        const slot = findNextFlowerSlot(false);
        return slot && isVisible(slot) ? slot : null;
      },
      getTitle(t) { return `再添一枝`; },
      getText(t) { return `同色可以很安静，换个颜色也可以。`; }
    },
    studio_flower_3: {
      badge: '插花指引 5/8',
      icon: 'sparkle',
      preferSide: 'top',
      getTarget() {
        const slot = findNextFlowerSlot(false);
        return slot && isVisible(slot) ? slot : null;
      },
      getTitle(t) { return `留白，还是再添一枝？`; },
      getText(t) { return `两枝就能交付。也可以再添一枝，试试花艺搭配。`; }
    },
    studio_adjust: {
      badge: '插花指引 6/8',
      icon: 'shears',
      preferSide: 'left',
      getTarget() {
        const trim = $('btn-trim');
        if (trim && isVisible(trim)) return trim;
        const chip = document.querySelector('#stem-chips .stem-chip');
        if (chip && isVisible(chip)) return chip;
        return $('tool-switch');
      },
      getTitle() { return '修剪出高低错落层次'; },
      getText() { return '打开「修剪与造型」选「剪短」，也可以在画面中拖动花枝。'; }
    },
    studio_mist: {
      badge: '插花指引 7/8',
      icon: 'mistDew',
      preferSide: 'left',
      getTarget() {
        const dew = document.querySelector('#mist-btns .mist-btn[data-mist="dew"]');
        if (dew && isVisible(dew)) return dew;
        return $('tool-switch');
      },
      getTitle() { return '最后看一眼花束'; },
      getText() { return '喜欢现在的样子就可以交付，喷雾随你选择。'; }
    },
    studio_deliver: {
      badge: '插花指引 8/8',
      icon: 'sparkle',
      preferSide: 'top',
      getTarget() {
        const btn = $('btn-deliver');
        return btn && isVisible(btn) ? btn : null;
      },
      getTitle() { return '第一束童话花大功告成！'; },
      getText() { return '点这里「完成交付」，瞄准顾客手机上的粉色爱心码收款！'; }
    },
    lobby_celebrate: {
      badge: '新手毕业',
      icon: 'compass',
      preferSide: 'bottom',
      showFinishBtn: true,
      getTarget() {
        const town = $('btn-town-drawer');
        if (town && isVisible(town)) return town;
        const ks = document.querySelector('#counter-keepsakes .ks-token');
        return ks && isVisible(ks) ? ks : null;
      },
      getTitle() { return '太棒啦，你已经学会开花房咯！'; },
      getText() { return '获赠的信物已摆上柜台；以后随时点「蜜桃湾」出门逛晨露花市、去河湾挖沙赶海、去湖畔散步！'; }
    }
  };

  function ensureDom() {
    if (internal.dom && internal.dom.root && internal.dom.root.isConnected) {
      return internal.dom;
    }
    const existing = $(CALLOUT_ID);
    if (existing) existing.remove();

    const root = document.createElement('div');
    root.id = CALLOUT_ID;
    root.className = 'sg-callout hidden';
    root.setAttribute('role', 'status');
    root.setAttribute('aria-live', 'polite');

    root.innerHTML = `
      <div class="sg-callout-card">
        <div class="sg-callout-head">
          <span class="sg-callout-badge">
            <span class="sg-callout-ic" aria-hidden="true"></span>
            <span class="sg-callout-step">开店指引 1/8</span>
          </span>
          <button type="button" class="sg-callout-skip" title="随时收起新手引导">跳过引导</button>
        </div>
        <strong class="sg-callout-title"></strong>
        <p class="sg-callout-text"></p>
        <div class="sg-callout-foot hidden">
          <button type="button" class="sg-callout-finish">知道啦，自由开店</button>
        </div>
        <div class="sg-callout-pointer" aria-hidden="true">
          <svg viewBox="0 0 28 24" class="sg-ptr-svg">
            <path d="M14,2 L14,17 M7,12 L14,20 L21,12" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
      </div>
    `;

    document.body.appendChild(root);

    const dom = {
      root,
      card: root.querySelector('.sg-callout-card'),
      ic: root.querySelector('.sg-callout-ic'),
      step: root.querySelector('.sg-callout-step'),
      title: root.querySelector('.sg-callout-title'),
      text: root.querySelector('.sg-callout-text'),
      foot: root.querySelector('.sg-callout-foot'),
      skipBtn: root.querySelector('.sg-callout-skip'),
      finishBtn: root.querySelector('.sg-callout-finish'),
      pointer: root.querySelector('.sg-callout-pointer')
    };

    dom.skipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      api.skip();
    });
    dom.finishBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      completeOnboarding(false);
    });

    internal.dom = dom;
    return dom;
  }

  function clearGlow() {
    internal.glowTargets.forEach((el) => {
      if (el && el.classList) el.classList.remove(GLOW_CLASS);
    });
    internal.glowTargets = [];
  }

  function setGlow(target) {
    clearGlow();
    if (target && target.classList) {
      target.classList.add(GLOW_CLASS);
      internal.glowTargets = [target];
    }
  }

  function conceal() {
    clearGlow();
    if (internal.dom && internal.dom.root) {
      internal.dom.root.classList.add('is-concealed');
    }
  }

  function teardown() {
    clearGlow();
    if (internal.dom && internal.dom.root) {
      internal.dom.root.classList.add('hidden', 'is-concealed');
    }
  }

  function getStepId() {
    return STEP_IDS[internal.stepIndex] || null;
  }

  function setStep(id, silent) {
    const idx = STEP_IDS.indexOf(id);
    if (idx < 0) return;
    const changed = idx !== internal.stepIndex;
    internal.stepIndex = idx;
    if (changed && !silent && typeof internal.opts.onStepChange === 'function') {
      try { internal.opts.onStepChange(id, idx, STEP_IDS.length); } catch (_) {}
    }
    scheduleSync();
  }

  function reconcileState() {
    const stepId = getStepId();
    if (!stepId) return;

    if (isInLobby()) {
      if (isDeliveryVisible()) {
        if (stepId !== 'lobby_celebrate') setStep('lobby_celebrate', true);
        return;
      }
      const actionsEl = $('speech-actions');
      const actionsVisible = !!(actionsEl && isVisible(actionsEl));
      if (!actionsVisible) {
        if (stepId !== 'lobby_listen') setStep('lobby_listen', true);
        return;
      }
      if (stepId === 'lobby_listen') {
        setStep(internal.didAsk ? 'lobby_start' : 'lobby_ask', false);
        return;
      }
      if (stepId.startsWith('studio_')) {
        setStep(internal.didAsk ? 'lobby_start' : 'lobby_ask', true);
        return;
      }
      if (stepId === 'lobby_ask') {
        const askBtn = $('btn-ask-deeper');
        if (internal.didAsk || !askBtn || askBtn.classList.contains('asked')) {
          setStep('lobby_start', true);
        }
      }
      return;
    }

    if (isInStudio()) {
      const cnt = getStemCount();
      if (cnt > internal.flowersAddedCount) internal.flowersAddedCount = cnt;

      if (stepId === 'lobby_listen' || stepId === 'lobby_ask' || stepId === 'lobby_start') {
        setStep(cnt >= 3 ? 'studio_adjust' : (cnt >= 2 ? 'studio_flower_3' : (cnt >= 1 ? 'studio_flower_2' : 'studio_flower_1')), true);
        return;
      }
      if (stepId === 'studio_flower_1' && cnt >= 1) {
        setStep('studio_flower_2', false);
        return;
      }
      if (stepId === 'studio_flower_2' && cnt >= 2) {
        setStep('studio_flower_3', false);
        return;
      }
      if (stepId === 'studio_flower_3' && cnt >= 3) {
        setStep(internal.didAdjust ? (internal.didMist || isMistActive() ? 'studio_deliver' : 'studio_mist') : 'studio_adjust', false);
        return;
      }
      if (stepId === 'studio_adjust' && internal.didAdjust) {
        setStep(internal.didMist || isMistActive() ? 'studio_deliver' : 'studio_mist', false);
        return;
      }
      if (stepId === 'studio_mist' && (internal.didMist || isMistActive())) {
        setStep('studio_deliver', false);
        return;
      }
      if (cnt === 0 && (stepId === 'studio_adjust' || stepId === 'studio_mist' || stepId === 'studio_deliver')) {
        setStep('studio_flower_1', true);
      }
    }
  }

  // 把浮标气泡精准锚定在目标元素正上方/左侧/下方，永不出屏！
  function positionCallout(dom, target, preferSide) {
    const r = target.getBoundingClientRect();
    const vw = global.innerWidth || 1280;
    const vh = global.innerHeight || 800;
    const isMobile = vw <= 640;

    // 先解除隐藏测量真实宽高
    dom.root.classList.remove('hidden', 'is-concealed');
    const cw = dom.card.offsetWidth || (isMobile ? 250 : 284);
    const ch = dom.card.offsetHeight || 108;
    const gap = 18;
    const pad = 10;

    let side = preferSide || 'top';
    if (isMobile && (side === 'left' || side === 'right')) {
      side = r.top > ch + gap + 50 ? 'top' : 'bottom';
    }
    if (side === 'top' && r.top < ch + gap + 48) side = 'bottom';
    if (side === 'bottom' && vh - r.bottom < ch + gap + 12) side = 'top';
    if (side === 'left' && r.left < cw + gap + 12) side = 'top';

    let left = 0;
    let top = 0;
    if (side === 'top') {
      left = r.left + r.width / 2 - cw / 2;
      top = r.top - ch - gap;
    } else if (side === 'bottom') {
      left = r.left + r.width / 2 - cw / 2;
      top = r.bottom + gap;
    } else if (side === 'left') {
      left = r.left - cw - gap;
      top = r.top + r.height / 2 - ch / 2;
    } else {
      left = r.right + gap;
      top = r.top + r.height / 2 - ch / 2;
    }

    const group=target.closest('#lobby-dialogue-group');
    if(group && !isMobile){
      const frame=group.getBoundingClientRect();
      left=frame.left+(frame.width-cw)/2;
      if(frame.top>=ch+gap+52){
        side='top';top=frame.top-ch-gap
      }else if(vh-frame.bottom>ch+gap){
        side='bottom';top=frame.bottom+gap
      }else{
        side='top';top=52;left=vw-cw-pad;
      }
    }
    left = Math.max(pad, Math.min(vw - cw - pad, left));
    top = Math.max(pad + 42, Math.min(vh - ch - pad, top));

    dom.root.style.left = Math.round(left) + 'px';
    dom.root.style.top = Math.round(top) + 'px';
    dom.root.dataset.side = side;

    // 精准对齐箭头尖端指向目标中心！
    if (side === 'top' || side === 'bottom') {
      const targetCx = r.left + r.width / 2;
      const arrowX = Math.max(22, Math.min(cw - 22, targetCx - left));
      dom.pointer.style.left = Math.round(arrowX) + 'px';
      dom.pointer.style.top = '';
    } else {
      const targetCy = r.top + r.height / 2;
      const arrowY = Math.max(22, Math.min(ch - 22, targetCy - top));
      dom.pointer.style.top = Math.round(arrowY) + 'px';
      dom.pointer.style.left = '';
    }
  }

  function syncNow() {
    internal.rafId = 0;
    if (!internal.active || !internal.enabled) {
      teardown();
      return;
    }
    const dom = ensureDom();
    reconcileState();
    if (!internal.active || !internal.enabled) {
      teardown();
      return;
    }
    const stepId = getStepId();
    const def = stepId ? STEP_DEFS[stepId] : null;
    if (!def) {
      completeOnboarding(true);
      return;
    }
    if (hasConcealingScreen() || isSandbox()) {
      conceal();
      return;
    }

    const target = def.getTarget();
    if (!target) {
      conceal();
      return;
    }

    // 在插花台指向底栏某朵花时，自动丝滑滚进视野中央，让玩家一眼看见！
    if (target.classList && target.classList.contains('fl-slot')) {
      const fid = target.dataset.fid || '';
      if (fid && fid !== internal.lastScrolledFid) {
        internal.lastScrolledFid = fid;
        try {
          target.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        } catch (_) {}
      }
    }

    setGlow(target);
    dom.ic.innerHTML = svgIcon(def.icon || 'sparkle', 'clay-ic-xs');
    dom.step.textContent = def.badge || '开店指引';
    dom.title.textContent = typeof def.getTitle === 'function' ? def.getTitle(target) : '';
    dom.text.textContent = typeof def.getText === 'function' ? def.getText(target) : '';
    dom.foot.classList.toggle('hidden', !def.showFinishBtn);
    dom.skipBtn.classList.toggle('hidden', !!def.showFinishBtn);

    const anchorEl = (typeof def.getAnchor === 'function' ? def.getAnchor(target) : null) || target;
    positionCallout(dom, anchorEl, def.preferSide);
  }

  function scheduleSync() {
    if (!internal.active || !internal.enabled) return;
    if (internal.rafId) return;
    internal.rafId = global.requestAnimationFrame(syncNow);
  }

  function scheduleSettle() {
    internal.settleTimers.forEach((t) => global.clearTimeout(t));
    internal.settleTimers = [];
    [120, 360].forEach((ms) => {
      internal.settleTimers.push(global.setTimeout(scheduleSync, ms));
    });
  }

  function onPassiveClick(e) {
    if (!internal.active || !internal.enabled || !e.target || !e.target.closest) return;
    const stepId = getStepId();
    if (stepId === 'lobby_celebrate' && (e.target.closest('#btn-town-drawer') || e.target.closest('#btn-deliv-next'))) {
      completeOnboarding(false);
      return;
    }
    if (stepId === 'studio_adjust' && e.target.closest('#btn-trim, #btn-deleaf, #btn-tilt-l, #btn-tilt-r, #btn-flip, #btn-layer')) {
      internal.didAdjust = true;
    }
    scheduleSettle();
  }

  function attachWatchers() {
    detachWatchers();
    global.addEventListener('resize', scheduleSync, { passive: true });
    document.addEventListener('click', onPassiveClick, true);
    const tray = $('flower-tray');
    if (tray) tray.addEventListener('scroll', scheduleSync, { passive: true });

    if (typeof MutationObserver === 'function') {
      const appEl = $('app') || document.body;
      internal.observer = new MutationObserver(scheduleSync);
      internal.observer.observe(appEl, {
        attributes: true,
        attributeFilter: ['class'],
        childList: true,
        subtree: true
      });
    }
    internal.pollTimer = global.setInterval(() => {
      if (internal.active && internal.enabled) scheduleSync();
    }, 350);
  }

  function detachWatchers() {
    global.removeEventListener('resize', scheduleSync);
    document.removeEventListener('click', onPassiveClick, true);
    const tray = $('flower-tray');
    if (tray) tray.removeEventListener('scroll', scheduleSync);
    if (internal.observer) {
      internal.observer.disconnect();
      internal.observer = null;
    }
    if (internal.pollTimer) {
      global.clearInterval(internal.pollTimer);
      internal.pollTimer = 0;
    }
    if (internal.rafId) {
      global.cancelAnimationFrame(internal.rafId);
      internal.rafId = 0;
    }
    internal.settleTimers.forEach((t) => global.clearTimeout(t));
    internal.settleTimers = [];
  }

  function completeOnboarding(silent) {
    internal.active = false;
    safeSet(internal.opts.storageKey || STORAGE_KEY, 'done');
    detachWatchers();
    teardown();
    if (!silent && typeof internal.opts.onComplete === 'function') {
      try { internal.opts.onComplete(); } catch (_) {}
    }
  }

  const api = {
    init(opts) {
      if (opts && typeof opts === 'object') Object.assign(internal.opts, opts);
      internal.enabled = readPersistedEnabled();
      internal.initialized = true;
      return api;
    },

    start(force) {
      if (!internal.initialized) api.init();
      if (!force) return false; // 仅在设置中主动重看
      const forceRun = Boolean(force);
      if (forceRun) {
        internal.enabled = true;
        safeSet(internal.opts.enabledKey || ENABLED_STORAGE_KEY, '1');
        safeRemove(internal.opts.storageKey || STORAGE_KEY);
      } else {
        internal.enabled = readPersistedEnabled();
        if (!internal.enabled || safeGet(internal.opts.storageKey || STORAGE_KEY) === 'done') {
          return false;
        }
      }

      internal.active = true;
      internal.didAsk = false;
      internal.didAdjust = false;
      internal.didMist = false;
      internal.flowersAddedCount = 0;
      internal.lastScrolledFid = '';
      internal.stepIndex = isInStudio() ? 3 : 0;

      ensureDom();
      attachWatchers();
      scheduleSync();
      scheduleSettle();
      return true;
    },

    notify(eventName, payload) {
      if (!internal.active || !internal.enabled) return;
      const ev = String(eventName || '');
      if (ev === 'dialogue_done') {
        if (getStepId() === 'lobby_listen') setStep(internal.didAsk ? 'lobby_start' : 'lobby_ask', false);
        scheduleSettle();
      } else if (ev === 'ask_more') {
        internal.didAsk = true;
        if (getStepId() === 'lobby_ask') setStep('lobby_start', false);
      } else if (ev === 'enter_studio') {
        internal.lastScrolledFid = '';
        setStep('studio_flower_1', false);
        scheduleSettle();
      } else if (ev === 'flower_added') {
        const cnt = (payload && Number(payload.stemsCount)) || getStemCount();
        internal.flowersAddedCount = Math.max(internal.flowersAddedCount + 1, cnt);
        if (cnt === 1 && getStepId() === 'studio_flower_1') setStep('studio_flower_2', false);
        else if (cnt === 2 && (getStepId() === 'studio_flower_1' || getStepId() === 'studio_flower_2')) setStep('studio_flower_3', false);
        else if (cnt >= 3 && getStepId().startsWith('studio_flower_')) setStep('studio_adjust', false);
        scheduleSettle();
      } else if (ev === 'stem_adjusted') {
        internal.didAdjust = true;
        if (getStepId() === 'studio_adjust') setStep(internal.didMist || isMistActive() ? 'studio_deliver' : 'studio_mist', false);
        scheduleSettle();
      } else if (ev === 'mist_sprayed') {
        internal.didMist = true;
        if (getStepId() === 'studio_mist' || getStepId() === 'studio_adjust') setStep('studio_deliver', false);
        scheduleSettle();
      } else if (ev === 'delivered') {
        setStep('lobby_celebrate', false);
        scheduleSettle();
      } else if (ev === 'beach_opened' || ev === 'next_customer') {
        if (getStepId() === 'lobby_celebrate') completeOnboarding(false);
      } else if (ev === 'return_title') {
        conceal();
      } else {
        scheduleSync();
      }
    },

    setEnabled(bool) {
      internal.enabled = Boolean(bool);
      safeSet(internal.opts.enabledKey || ENABLED_STORAGE_KEY, internal.enabled ? '1' : '0');
      if (!internal.enabled) {
        teardown();
      } else if (internal.active) {
        scheduleSync();
      } else if (safeGet(internal.opts.storageKey || STORAGE_KEY) !== 'done' && (isInLobby() || isInStudio())) {
        api.start(false);
      }
      if (typeof internal.opts.onEnabledChange === 'function') {
        try { internal.opts.onEnabledChange(internal.enabled); } catch (_) {}
      }
      return internal.enabled;
    },

    isEnabled() { return internal.enabled; },

    skip() {
      internal.active = false;
      safeSet(internal.opts.storageKey || STORAGE_KEY, 'done');
      detachWatchers();
      teardown();
      if (typeof internal.opts.onSkip === 'function') {
        try { internal.opts.onSkip(); } catch (_) {}
      }
    },

    reset() {
      internal.active = false;
      internal.enabled = true;
      safeSet(internal.opts.enabledKey || ENABLED_STORAGE_KEY, '1');
      safeRemove(internal.opts.storageKey || STORAGE_KEY);
      detachWatchers();
      teardown();
    },

    isActive() { return internal.active && internal.enabled; },
    isDone() { return safeGet(internal.opts.storageKey || STORAGE_KEY) === 'done'; },
    getStep() { return internal.active ? getStepId() : null; },
    reposition() { scheduleSync(); }
  };

  global.ClayOnboarding = api;
})(window);
