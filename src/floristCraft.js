// src/floristCraft.js — 《多灵球的花店》v9 精品高定花艺工艺引擎
// 涵盖：6材质×12色×8图案×9内衬×3裁边自定义包装纸 + 5面料×12色×3结型×3尾口高定丝带 + 5把专职花艺工具校验与 HiDPI 多层渲染

(function (global) {
  'use strict';

  // =========================================================================
  // 1. 包装纸工艺目录（6 材质 × 12 色 × 8 图案 × 9 雪梨内衬 × 3 裁边）
  // =========================================================================

  const WRAP_MATERIALS = [
    {
      id: 'ouya',
      name: '雾面欧雅纸',
      short: '欧雅纸',
      desc: '防水哑光双面挺括，韩式花束首选',
      alpha: 0.99,
      crispness: 0.92,
      specular: 0.24
    },
    {
      id: 'kraft',
      name: '复古牛皮纸',
      short: '牛皮纸',
      desc: '厚实原浆纤维，森系自然手作感',
      alpha: 1.0,
      crispness: 0.85,
      specular: 0.10
    },
    {
      id: 'tissue',
      name: '柔皱雪梨纸',
      short: '雪梨纸',
      desc: '半透轻柔空气褶皱，朦胧梦幻',
      alpha: 0.89,
      crispness: 0.45,
      specular: 0.18
    },
    {
      id: 'newspaper',
      name: '法式英文报',
      short: '英文报',
      desc: '复古暖米旧报版面与手绘花草',
      alpha: 0.98,
      crispness: 0.78,
      specular: 0.08
    },
    {
      id: 'linen',
      name: '日杂棉麻纸',
      short: '棉麻纸',
      desc: '柔和经纬布纹，温柔文艺质感',
      alpha: 0.96,
      crispness: 0.70,
      specular: 0.12
    },
    {
      id: 'fishtail',
      name: '梦幻鱼尾纱',
      short: '鱼尾纱',
      desc: '轻盈半透菱格网纱与珍珠柔边',
      alpha: 0.83,
      crispness: 0.56,
      specular: 0.34
    }
  ];

  const WRAP_COLORS = [
    { id: 'cream',      name: '奶油杏',   base: '#f2e4cf', light: '#fdf6ea', dark: '#d2bc9b', inner: '#faf0df', stroke: '#8c7253' },
    { id: 'mist',       name: '雾灰白',   base: '#e5e3de', light: '#f6f5f2', dark: '#c0bdb5', inner: '#f2f1ed', stroke: '#78746d' },
    { id: 'kraft',      name: '复古卡其', base: '#c79b6b', light: '#dfba8f', dark: '#996d40', inner: '#d7b288', stroke: '#684424' },
    { id: 'caramel',    name: '焦糖拿铁', base: '#b5784d', light: '#d2996f', dark: '#844e29', inner: '#e5c7a7', stroke: '#583118' },
    { id: 'sakura',     name: '樱花粉',   base: '#f1c7cf', light: '#fde5ea', dark: '#d298a4', inner: '#fbe9ed', stroke: '#935c69' },
    { id: 'dusty_rose', name: '烟灰豆沙', base: '#cfa0a4', light: '#e5c3c6', dark: '#a37076', inner: '#ecd6d8', stroke: '#70444a' },
    { id: 'haze_blue',  name: '雾霾蓝',   base: '#9bb3c4', light: '#c4d6e2', dark: '#6f899d', inner: '#dae5ed', stroke: '#465c6e' },
    { id: 'sage',       name: '鼠尾草绿', base: '#a3b8a0', light: '#c8d9c5', dark: '#758e72', inner: '#dde7db', stroke: '#485e46' },
    { id: 'lavender',   name: '薰衣草紫', base: '#bfb2d4', light: '#ded6ec', dark: '#9182ab', inner: '#ebe5f5', stroke: '#5d4f78' },
    { id: 'butter',     name: '奶黄鹅绒', base: '#f4df9e', light: '#fef2cb', dark: '#d3b768', inner: '#fbf4d8', stroke: '#8c7131' },
    { id: 'burgundy',   name: '复古酒红', base: '#873340', light: '#af505f', dark: '#561923', inner: '#c77f8a', stroke: '#3a0e16' },
    { id: 'noir',       name: '法式墨黑', base: '#2c2b32', light: '#4a4854', dark: '#16151a', inner: '#3f3d47', stroke: '#0d0c10' }
  ];

  const WRAP_PATTERNS = [
    { id: 'solid',     name: '纯色极简',   short: '纯色',   desc: '凸显纸张本身的高级哑光肌理与折纸光影' },
    { id: 'gold_edge', name: '韩式鎏金边', short: '鎏金边', desc: '沿着每瓣纸缘烫印精致香槟金线框，清冷又贵气' },
    { id: 'gingham',   name: '日杂细格纹', short: '细格纹', desc: '温柔通透的双色格纹，宛若午后野餐布艺' },
    { id: 'polka',     name: '法式小波点', short: '小波点', desc: '复古俏皮的微间距小圆点，法式街头少女感' },
    { id: 'stripe',    name: '经典细条纹', short: '细条纹', desc: '修长利落的竖向细纹，拉高整束花艺视觉比例' },
    { id: 'newsprint', name: '复古英文报', short: '英文报', desc: '巴黎旧书摊般的双栏铅字排版与线描花草框' },
    { id: 'botanical', name: '压印暗纹花草', short: '暗纹花草', desc: '同色系压纹植物枝叶，凑近微距可见浮雕巧思' },
    { id: 'lace_mesh', name: '蕾丝镂空网纱', short: '蕾丝网纱', desc: '浪漫细密的菱格网底配柔美花边绣孔' }
  ];

  const LINER_COLORS = [
    { id: 'none',      name: '无内衬',   hex: null,      light: null,      stroke: null },
    { id: 'ivory',     name: '象牙雪梨', hex: '#fbf5e9', light: '#ffffff', stroke: '#ddd0b9' },
    { id: 'blush',     name: '柔粉雾纱', hex: '#f8d7df', light: '#fff1f5', stroke: '#d8a6b3' },
    { id: 'champagne', name: '香槟暖杏', hex: '#f5e1c2', light: '#fef4e3', stroke: '#d4b78c' },
    { id: 'sky',       name: '晴空浅蓝', hex: '#d5e6f2', light: '#eff7fc', stroke: '#a6c0d5' },
    { id: 'sage',      name: '嫩芽雾绿', hex: '#d6e3d1', light: '#eff6ed', stroke: '#a6bd9d' },
    { id: 'lilac',     name: '丁香薄紫', hex: '#e2d8ef', light: '#f4effa', stroke: '#b9a9cf' },
    { id: 'peach',     name: '蜜桃奶橘', hex: '#f9dac6', light: '#fff1e7', stroke: '#daa78a' },
    { id: 'charcoal',  name: '烟墨轻纱', hex: '#494852', light: '#706e7a', stroke: '#2c2b32' }
  ];

  const WRAP_EDGES = [
    { id: 'classic', name: '经典韩式多瓣折边', short: '韩式折边', desc: '舒展挺括的多层斜折花瓣，最衬圆润大气的韩式花束' },
    { id: 'scallop', name: '法式柔波花瓣边',   short: '法式波浪', desc: '长刃纸剪修出的柔美云朵波浪边，甜美浪漫富有空气感' },
    { id: 'pointed', name: '复古尖角信封边',   short: '复古尖角', desc: '挺拔利落的巴黎信封尖角折顶，干练文艺显高挑' }
  ];

  // =========================================================================
  // 2. 高定丝带工坊目录（5 面料 × 12 色 × 3 结型 × 3 尾口剪法）
  // =========================================================================

  const RIBBON_MATERIALS = [
    { id: 'silk',    name: '哑光真丝缎带', short: '真丝缎带', desc: '柔润丝绸漫反射光泽与优雅垂坠感' },
    { id: 'velvet',  name: '复古丝绒带',   short: '丝绒带',   desc: '浓密天鹅绒哑光深芯配微亮绒缘，复古高贵' },
    { id: 'chiffon', name: '手撕毛边雪纺', short: '毛边雪纺', desc: '轻薄半透空气感雪纺配手工毛边细须' },
    { id: 'organza', name: '半透欧根纱',   short: '欧根纱',   desc: '薄如蝉翼的微闪透纱配鎏金定型丝边' },
    { id: 'twine',   name: '天然麻绳',     short: '天然麻绳', desc: '双股手工捻织剑麻绳，森系田园手作温度' }
  ];

  const RIBBON_COLORS = [
    // 严格保留 5 个历史兼容键：gold / berry / sage / sakura / star
    { id: 'gold',     name: '香槟流金', base: '#e2b254', hi: '#fff3c6', deep: '#9e6c1e', edge: '#5a3812' },
    { id: 'berry',    name: '浆果酒玫', base: '#b84252', hi: '#f6b3bd', deep: '#781f2e', edge: '#4a121c' },
    { id: 'sage',     name: '雾松浅绿', base: '#6c9574', hi: '#cce6cc', deep: '#406346', edge: '#243d28' },
    { id: 'sakura',   name: '初樱浅粉', base: '#e698ad', hi: '#ffe4ed', deep: '#b05d74', edge: '#693041' },
    { id: 'star',     name: '星夜雾蓝', base: '#4d6ea8', hi: '#b7d3fa', deep: '#2a4270', edge: '#182848' },
    // 新增 7 款设计师色系
    { id: 'ivory',    name: '象牙奶白', base: '#efe6d5', hi: '#fffdf7', deep: '#c4b69d', edge: '#7d6e58' },
    { id: 'caramel',  name: '焦糖暖棕', base: '#b57444', hi: '#e7ba90', deep: '#7c4823', edge: '#4a2811' },
    { id: 'noir',     name: '法式丝黑', base: '#2c2b33', hi: '#6a6778', deep: '#141318', edge: '#09080c' },
    { id: 'lavender', name: '烟紫丁香', base: '#9e8cc4', hi: '#dfd4f4', deep: '#69578f', edge: '#3e3259' },
    { id: 'peach',    name: '蜜桃奶杏', base: '#eda98a', hi: '#ffe1d0', deep: '#b86f50', edge: '#73402a' },
    { id: 'burgundy', name: '勃艮第红', base: '#782230', hi: '#c26272', deep: '#4a0f1a', edge: '#2b070e' },
    { id: 'ice_blue', name: '冰川浅蓝', base: '#8ebcd4', hi: '#dbf1fb', deep: '#55849e', edge: '#2e5166' }
  ];

  const RIBBON_BOWS = [
    { id: 'classic',    name: '经典蝴蝶结', short: '经典结', desc: '饱满对称双耳蝴蝶结，百搭隽永' },
    { id: 'double',     name: '法式双层结', short: '双层结', desc: '四耳蓬松叠层高定结，宛如法式礼盒' },
    { id: 'long_drape', name: '慵懒长飘带', short: '长飘带', desc: '轻盈单结垂落双长丝尾，随风起舞最显仙气' }
  ];

  const RIBBON_TAILS = [
    { id: 'swallowtail', name: 'V 型燕尾口',   short: 'V型燕尾', desc: '对折斜剪而成的经典燕尾缺口，防止散丝且精致挺括' },
    { id: 'angled',      name: '45° 斜角切口', short: '45°斜角', desc: '干脆利落的 45° 斜角切边，现代花店最爱的修长线条' },
    { id: 'frayed',      name: '手撕自然毛边', short: '手撕毛边', desc: '轻抽纬线呈现的温柔手工须边，法式复古油画感' }
  ];

  // =========================================================================
  // 3. 预设组合（映射 4 款历史 WRAPS ID + 4 款精品花店推荐）
  // =========================================================================

  const WRAP_PRESETS = {
    kraft: {
      id: 'kraft',
      name: '复古牛皮森系',
      vesselId: 'kraft',
      wrapConfig: { material: 'kraft', color: 'kraft', pattern: 'solid', liner: 'ivory', edge: 'pointed', enabled: true },
      ribbonConfig: { color: 'caramel', material: 'twine', bow: 'classic', tail: 'frayed' }
    },
    cream_silk: {
      id: 'cream_silk',
      name: '奶油雪梨甜美',
      vesselId: 'cream_silk',
      wrapConfig: { material: 'tissue', color: 'cream', pattern: 'solid', liner: 'blush', edge: 'scallop', enabled: true },
      ribbonConfig: { color: 'sakura', material: 'chiffon', bow: 'classic', tail: 'frayed' }
    },
    sage_linen: {
      id: 'sage_linen',
      name: '雾绿棉麻日杂',
      vesselId: 'sage_linen',
      wrapConfig: { material: 'linen', color: 'sage', pattern: 'botanical', liner: 'champagne', edge: 'classic', enabled: true },
      ribbonConfig: { color: 'gold', material: 'silk', bow: 'classic', tail: 'swallowtail' }
    },
    lavender_lace: {
      id: 'lavender_lace',
      name: '淡紫蕾丝法式',
      vesselId: 'lavender_lace',
      wrapConfig: { material: 'fishtail', color: 'lavender', pattern: 'lace_mesh', liner: 'lilac', edge: 'scallop', enabled: true },
      ribbonConfig: { color: 'lavender', material: 'organza', bow: 'double', tail: 'swallowtail' }
    },
    korean_milk_tea: {
      id: 'korean_milk_tea',
      name: '韩式焦糖奶茶',
      vesselId: 'cream_silk',
      wrapConfig: { material: 'ouya', color: 'caramel', pattern: 'gold_edge', liner: 'champagne', edge: 'classic', enabled: true },
      ribbonConfig: { color: 'ivory', material: 'silk', bow: 'double', tail: 'swallowtail' }
    },
    french_news: {
      id: 'french_news',
      name: '法式晨报街角',
      vesselId: 'kraft',
      wrapConfig: { material: 'newspaper', color: 'cream', pattern: 'newsprint', liner: 'ivory', edge: 'pointed', enabled: true },
      ribbonConfig: { color: 'burgundy', material: 'velvet', bow: 'long_drape', tail: 'angled' }
    },
    midnight_noir: {
      id: 'midnight_noir',
      name: '暗黑墨黑鎏金',
      vesselId: 'kraft',
      wrapConfig: { material: 'ouya', color: 'noir', pattern: 'gold_edge', liner: 'charcoal', edge: 'classic', enabled: true },
      ribbonConfig: { color: 'gold', material: 'velvet', bow: 'double', tail: 'swallowtail' }
    },
    sakura_gauze: {
      id: 'sakura_gauze',
      name: '樱粉鱼尾柔纱',
      vesselId: 'cream_silk',
      wrapConfig: { material: 'fishtail', color: 'sakura', pattern: 'polka', liner: 'blush', edge: 'scallop', enabled: true },
      ribbonConfig: { color: 'sakura', material: 'organza', bow: 'long_drape', tail: 'angled' }
    }
  };

  const shelfStyles = [
    ['pearl','樱粉珍珠','tissue','sakura','polka','ivory','scallop','ivory','silk','classic'],
    ['porcelain','奶油金边','ouya','cream','gold_edge','champagne','pointed','caramel','velvet','long_drape'],
    ['sail','海风细条','linen','haze_blue','stripe','ivory','classic','ivory','silk','swallowtail'],
    ['lilac','丁香蕾丝','fishtail','lavender','lace_mesh','lilac','scallop','lavender','organza','double']
  ];
  for(const [id,name,material,color,pattern,liner,edge,ribbon,fabric,bow] of shelfStyles){
    WRAP_PRESETS[id]={id,name,vesselId:'cream_silk',wrapConfig:{material,color,pattern,liner,edge,enabled:true},
      ribbonConfig:{color:ribbon,material:fabric,bow:bow==='swallowtail'?'classic':bow,tail:edge==='scallop'?'angled':'swallowtail'}};
  }
  const WRAP_PRESET_LIST = Object.keys(WRAP_PRESETS).map((k) => WRAP_PRESETS[k]);

  const DEFAULT_WRAP_CONFIG = {
    material: 'ouya',
    color: 'cream',
    pattern: 'solid',
    liner: 'ivory',
    edge: 'classic',
    enabled: false
  };

  const DEFAULT_RIBBON_CONFIG = {
    color: null,
    material: 'silk',
    bow: 'classic',
    tail: 'swallowtail'
  };

  // =========================================================================
  // 4. 外婆的五把专职花艺工具（FLORIST_TOOLS）与智能教学校验器
  // =========================================================================

  const FLORIST_TOOLS = [
    {
      id: 'floral_shears',
      name: '坂源斜口花剪',
      short: '斜口花剪',
      actionLabel: '45°斜剪草本',
      craftType: 'slant45',
      targetKind: 'stem_cut',
      rule: '专剪草本鲜花与玫瑰花茎，45° 大斜口增加吸水面积，避免切口平贴瓶底',
      accentHex: '#d7a44b'
    },
    {
      id: 'woody_shears',
      name: '重型木本枝剪',
      short: '木本枝剪',
      actionLabel: '十字破口硬枝',
      craftType: 'cross_split',
      targetKind: 'stem_cut',
      rule: '专剪玉兰、垂柳、银杏、冬青等木质硬枝，剪出十字破口加倍吸水且不崩刃',
      accentHex: '#9d6a42'
    },
    {
      id: 'thorn_stripper',
      name: '玫瑰去刺钳',
      short: '去刺理叶钳',
      actionLabel: '刮刺理叶',
      craftType: 'dethorn',
      targetKind: 'stem_prep',
      rule: '顺着花茎轻刮去除尖刺与水位线下杂叶，护手又防止叶子浸水发臭',
      accentHex: '#6c9a6e'
    },
    {
      id: 'paper_scissors',
      name: '长刃包装纸剪',
      short: '长刃纸剪',
      actionLabel: '裁剪花壳边口',
      craftType: 'wrap_edge',
      targetKind: 'wrap',
      rule: '长直锋利专剪包装纸，一刀裁出韩式折边/法式柔波/复古尖角，绝不沾花汁',
      accentHex: '#c68a5c'
    },
    {
      id: 'ribbon_shears',
      name: '鹤形丝带布剪',
      short: '丝带布剪',
      actionLabel: '修剪丝带尾端',
      craftType: 'ribbon_tail',
      targetKind: 'ribbon',
      rule: '细尖锋利专剪丝带织物，俐落剪出 V 型燕尾/45°斜口/手撕毛边，绝不剪纸防卷刃',
      accentHex: '#c97c93'
    }
  ];

  const THORNY_IDS = new Set([
    'fairy_kiss', 'lychee_rose', 'cappuccino_rose', 'ice_blue_rose'
  ]);

  const WOODY_IDS = new Set([
    'magnolia', 'willow', 'ginkgo', 'camellia', 'eucalyptus', 'winterberry', 'spiraea', 'sunflower'
  ]);

  function getFlowerStemType(flowerMeta) {
    if (!flowerMeta) return 'herb';
    const id = typeof flowerMeta === 'string' ? flowerMeta : (flowerMeta.id || flowerMeta.flowerId || '');
    if (THORNY_IDS.has(id)) return 'thorny';
    if (WOODY_IDS.has(id)) return 'woody';
    return 'herb';
  }

  function validateToolAction(toolId, targetKind, flowerMeta) {
    const kind = targetKind || 'stem_cut';
    const fname = (flowerMeta && typeof flowerMeta === 'object' && flowerMeta.name)
      ? flowerMeta.name
      : '这枝花';
    const stemType = getFlowerStemType(flowerMeta);

    if (kind === 'stem_cut') {
      if (stemType === 'woody') {
        if (toolId === 'woody_shears') {
          return {
            ok: true,
            craftTag: '十字破口',
            craftType: 'cross_split',
            recommendedToolId: 'woody_shears',
            grandmaNote: `利落！给木本硬枝【${fname}】剪出十字破口，就像多开了四扇喝水的小窗，保鲜期能翻倍呢。`
          };
        }
        const notes = {
          floral_shears: `哎呀乖孩子，【${fname}】是硬挺的木本枝，用轻巧的坂源花剪硬剪会崩刃的——换【重型木本枝剪】剪十字破口更顺手哦。`,
          thorn_stripper: `玫瑰去刺钳只负责顺枝刮刺理叶，截短【${fname}】硬枝并剪十字破口要用【重型木本枝剪】呀。`,
          paper_scissors: `外婆的铁律还记得吗？长刃纸剪沾上植物汁液就会发黏生锈，剪【${fname}】请换【重型木本枝剪】哦。`,
          ribbon_shears: `鹤形丝带布剪的细尖最金贵啦，去剪硬木枝会立刻卷口起毛边，快换【重型木本枝剪】来剪十字破口吧。`
        };
        return {
          ok: false,
          craftTag: '宜换木本枝剪',
          craftType: 'cross_split',
          recommendedToolId: 'woody_shears',
          grandmaNote: notes[toolId] || `【${fname}】属于木本硬枝，用【重型木本枝剪】剪十字破口最护剪又吸水哦。`
        };
      }

      // herb or thorny stem cut -> floral_shears 45° slant cut
      if (toolId === 'floral_shears') {
        return {
          ok: true,
          craftTag: '45°斜剪',
          craftType: 'slant45',
          recommendedToolId: 'floral_shears',
          grandmaNote: `漂亮的一记 45° 大斜剪！切面变大还不平贴瓶底，【${fname}】马上就能大口喝到清晨露水啦。`
        };
      }
      const notes = {
        woody_shears: `重型木本剪刃口太厚，容易把【${fname}】柔嫩的吸水导管压扁哦——换【坂源斜口花剪】轻快斜剪 45° 最畅快。`,
        thorn_stripper: stemType === 'thorny'
          ? `先用去刺钳替【${fname}】刮刺理叶很细心，不过截短花茎斜剪 45° 还是要换【坂源斜口花剪】哦。`
          : `【${fname}】花茎柔嫩无刺，用去刺钳容易刮伤表皮；请换【坂源斜口花剪】利落斜剪 45° 呀。`,
        paper_scissors: `长刃纸剪要保持干爽才能把欧雅纸裁得笔直，沾了花汁会发黏生锈，修剪【${fname}】请换【坂源斜口花剪】哦。`,
        ribbon_shears: `鹤形丝带布剪沾上花汁水汽就会变钝拉丝，让它专心剪丝带燕尾，剪【${fname}】请换【坂源斜口花剪】吧。`
      };
      return {
        ok: false,
        craftTag: '宜换斜口花剪',
        craftType: 'slant45',
        recommendedToolId: 'floral_shears',
        grandmaNote: notes[toolId] || `修剪【${fname}】花茎时，用【坂源斜口花剪】做 45° 斜剪最利于花朵吸水哦。`
      };
    }

    if (kind === 'stem_prep') {
      if (toolId === 'thorn_stripper') {
        return {
          ok: true,
          craftTag: '刮刺理叶',
          craftType: 'dethorn',
          recommendedToolId: 'thorn_stripper',
          grandmaNote: stemType === 'thorny'
            ? `顺着【${fname}】花茎一刮到底，小刺和水位线下杂叶全清干净啦！既不扎手，瓶水也能清澈一周不发臭。`
            : `轻轻理去【${fname}】下端浸水杂叶，露出清爽花茎，花束更透气干净，也延长瓶插花期呢。`
        };
      }
      const notes = {
        floral_shears: `用花剪一片片去刺容易误伤花茎表皮，换【玫瑰去刺钳】顺枝一夹一拉，刮刺理叶既快又安全哦。`,
        woody_shears: `重型木本剪太沉啦，用来刮刺会把花茎勒出伤痕——换成圆口柔护的【玫瑰去刺钳】轻轻理叶刮刺吧。`,
        paper_scissors: `长刃纸剪碰不得湿润叶汁，清理【${fname}】下叶与玫瑰刺要请出专属【玫瑰去刺钳】呀。`,
        ribbon_shears: `鹤形丝带布剪只剪干爽真丝，去刺理叶请换成顺手的【玫瑰去刺钳】哦。`
      };
      return {
        ok: false,
        craftTag: '宜换玫瑰去刺钳',
        craftType: 'dethorn',
        recommendedToolId: 'thorn_stripper',
        grandmaNote: notes[toolId] || `给【${fname}】刮刺理叶时，用【玫瑰去刺钳】既不伤枝又能保持花瓶水质清澈哦。`
      };
    }

    if (kind === 'wrap') {
      if (toolId === 'paper_scissors') {
        return {
          ok: true,
          craftTag: '裁纸修边',
          craftType: 'wrap_edge',
          recommendedToolId: 'paper_scissors',
          grandmaNote: '干脆利落！长刃包装纸剪一刀走到底，纸边不起锯齿，花壳立刻多出几分高定折纸层次感。'
        };
      }
      const notes = {
        ribbon_shears: '嘘——这是花店头号大忌！纸张纤维里含细微矿粉，拿丝带布剪去裁纸，下次剪丝带就会拉丝起毛边哦，快换【长刃包装纸剪】！',
        floral_shears: '刚剪过鲜花的坂源花剪带着草木汁液和水汽，裁包装纸会弄花雾面纸边，换干爽的【长刃包装纸剪】才漂亮呀。',
        woody_shears: '木本枝剪刀刃厚短，裁包装纸会压出折皱锯齿，修整花壳边口请用【长刃包装纸剪】哦。',
        thorn_stripper: '玫瑰去刺钳是圆口刮刺夹，没法裁纸呢；修剪花壳边口请换【长刃包装纸剪】吧。'
      };
      return {
        ok: false,
        craftTag: '宜换长刃纸剪',
        craftType: 'wrap_edge',
        recommendedToolId: 'paper_scissors',
        grandmaNote: notes[toolId] || '裁剪花束包装纸边口时，请使用专职干爽的【长刃包装纸剪】哦。'
      };
    }

    // targetKind === 'ribbon'
    if (toolId === 'ribbon_shears') {
      return {
        ok: true,
        craftTag: '剪燕尾',
        craftType: 'ribbon_tail',
        recommendedToolId: 'ribbon_shears',
        grandmaNote: '细尖一合，切口俐落不起毛边！修出燕尾或 45° 斜角，丝带随风轻摆时便像绸浪般优雅。'
      };
    }
    const ribbonNotes = {
      paper_scissors: '剪过纸的长刃纸剪刃口有微小钝角，拿去剪真丝雪纺容易打滑咬丝，换锋利的【鹤形丝带布剪】才能一剪成燕尾哦。',
      floral_shears: '坂源花剪刃面沾着花汁，碰到浅色真丝会留下淡绿汁印，修剪丝带尾端请换【鹤形丝带布剪】呀。',
      woody_shears: '重型木本剪剪不了轻柔丝带，快换成轻盈细尖的【鹤形丝带布剪】来修出漂亮燕尾口吧。',
      thorn_stripper: '去刺钳只负责整理花茎，剪丝带尾端要请出精致的【鹤形丝带布剪】哦。'
    };
    return {
      ok: false,
      craftTag: '宜换丝带布剪',
      craftType: 'ribbon_tail',
      recommendedToolId: 'ribbon_shears',
      grandmaNote: ribbonNotes[toolId] || '修剪丝带尾端时，用专职的【鹤形丝带布剪】才能剪出不起毛边的高级燕尾哦。'
    };
  }

  // =========================================================================
  // 5. 查询与配置归一化辅助工具
  // =========================================================================

  function findById(list, id, fallbackIdx = 0) {
    if (id) {
      for (let i = 0; i < list.length; i++) {
        if (list[i].id === id) return list[i];
      }
    }
    return list[fallbackIdx] || list[0];
  }

  function getWrapMaterial(id) { return findById(WRAP_MATERIALS, id, 0); }
  function getWrapColor(id)    { return findById(WRAP_COLORS, id, 0); }
  function getWrapPattern(id)  { return findById(WRAP_PATTERNS, id, 0); }
  function getLinerColor(id)   { return findById(LINER_COLORS, id, 0); }
  function getWrapEdge(id)     { return findById(WRAP_EDGES, id, 0); }
  function getWrapPreset(id)   { return (id && WRAP_PRESETS[id]) ? WRAP_PRESETS[id] : null; }

  function getRibbonMaterial(id) { return findById(RIBBON_MATERIALS, id, 0); }
  function getRibbonColor(id)    { return findById(RIBBON_COLORS, id, 0); }
  function getRibbonBow(id)      { return findById(RIBBON_BOWS, id, 0); }
  function getRibbonTail(id)     { return findById(RIBBON_TAILS, id, 0); }
  function getFloristTool(id)    { return findById(FLORIST_TOOLS, id, 0); }

  function normalizeWrapConfig(cfg) {
    const src = (cfg && typeof cfg === 'object') ? cfg : {};
    return {
      material: getWrapMaterial(src.material).id,
      color: getWrapColor(src.color).id,
      pattern: getWrapPattern(src.pattern).id,
      liner: getLinerColor(src.liner !== undefined ? src.liner : DEFAULT_WRAP_CONFIG.liner).id,
      edge: getWrapEdge(src.edge).id,
      enabled: Boolean(src.enabled)
    };
  }

  function normalizeRibbonConfig(cfg) {
    const src = (cfg && typeof cfg === 'object') ? cfg : {};
    const color = src.color ? getRibbonColor(src.color).id : null;
    return {
      color,
      material: getRibbonMaterial(src.material).id,
      bow: getRibbonBow(src.bow).id,
      tail: getRibbonTail(src.tail).id
    };
  }

  // =========================================================================
  // 6. 色彩与确定性几何数学工具（零 Math.random()，60FPS 零闪烁）
  // =========================================================================

  function parseHex(hex) {
    const h = String(hex || '#e8dcc8').replace('#', '');
    const full = h.length === 3
      ? (h[0] + h[0] + h[1] + h[1] + h[2] + h[2])
      : h.padEnd(6, '0');
    const n = parseInt(full.slice(0, 6), 16);
    return {
      r: (n >> 16) & 255,
      g: (n >> 8) & 255,
      b: n & 255
    };
  }

  function hexToRgba(hex, alpha) {
    const { r, g, b } = parseHex(hex);
    return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
  }

  function colorLuminance(hex) {
    const { r, g, b } = parseHex(hex);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }

  function isDarkSwatch(col) {
    return colorLuminance(col.base) < 0.44;
  }

  // 确定性伪随机哈希，用于牛皮纸纤维点与雪纺毛边须，永不抖动
  function hash01(seed) {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  // 构建带有 3 种裁边风格（classic / scallop / pointed）的折纸片外轮廓路径
  // 局部坐标：底部支点在 (0, 0)，向上展开至高度 -H，顶部宽度 [-topW/2, +topW/2]，底部收束宽 [-botW/2, +botW/2]
  function traceSheetPath(ctx, topW, botW, H, edgeStyle, inset = 0) {
    const hwTop = Math.max(8, topW * 0.5 - inset);
    const hwBot = Math.max(4, botW * 0.5 - inset * 0.4);
    const topY = -H + inset;
    const botY = -inset * 0.35;

    ctx.beginPath();
    ctx.moveTo(-hwBot, botY);
    // 左侧优雅微弧展开
    ctx.quadraticCurveTo(-hwTop * 0.96, -H * 0.52, -hwTop, topY + (edgeStyle === 'pointed' ? H * 0.14 : H * 0.04));

    if (edgeStyle === 'scallop') {
      // 法式柔波花瓣边（5 瓣柔和云朵波浪）
      const lobes = 5;
      const startX = -hwTop;
      const startY = topY + H * 0.05;
      const spanX = hwTop * 2;
      const amp = Math.max(4.5, Math.min(13, H * 0.068));
      for (let i = 0; i < lobes; i++) {
        const x0 = startX + (spanX * i) / lobes;
        const x1 = startX + (spanX * (i + 1)) / lobes;
        const xm = (x0 + x1) * 0.5;
        const archLift = Math.sin(((i + 0.5) / lobes) * Math.PI) * H * 0.055;
        const valleyY = startY - Math.sin(((i + 1) / lobes) * Math.PI) * H * 0.025;
        ctx.quadraticCurveTo(xm, startY - amp - archLift, x1, i === lobes - 1 ? startY : valleyY);
      }
    } else if (edgeStyle === 'pointed') {
      // 复古尖角信封边（挺拔利落的巴黎双肩折顶 + 中央尖峰）
      const shoulderY = topY + H * 0.14;
      const peakY = topY - H * 0.075;
      ctx.lineTo(-hwTop * 0.54, topY + H * 0.04);
      ctx.lineTo(0, peakY);
      ctx.lineTo(hwTop * 0.54, topY + H * 0.04);
      ctx.lineTo(hwTop, shoulderY);
    } else {
      // classic 经典韩式多瓣折边（微翘舒展双翼 + 柔润微拱顶缘）
      const cornerLift = H * 0.02;
      ctx.quadraticCurveTo(-hwTop * 0.55, topY - cornerLift, 0, topY - H * 0.045);
      ctx.quadraticCurveTo(hwTop * 0.55, topY - cornerLift, hwTop, topY + H * 0.04);
    }

    // 右侧优雅微弧收束回束腰
    ctx.quadraticCurveTo(hwTop * 0.96, -H * 0.52, hwBot, botY);
    ctx.closePath();
  }

  // 在已裁切的纸片局部坐标系内叠加 6 种材质真实微肌理
  function drawMaterialTexture(ctx, topW, H, matId, col, seed, lightSide) {
    const hw = topW * 0.54;
    const darkPaper = isDarkSwatch(col);

    ctx.save();
    if (matId === 'ouya') {
      // 雾面欧雅纸：挺括双面哑光微光泽 + 中脊优雅折痕反光
      const sheen = ctx.createLinearGradient(-hw, -H * 0.85, hw, -H * 0.15);
      sheen.addColorStop(0, darkPaper ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.06)');
      sheen.addColorStop(lightSide > 0 ? 0.68 : 0.32, darkPaper ? 'rgba(255,248,236,0.16)' : 'rgba(255,255,255,0.28)');
      sheen.addColorStop(1, 'rgba(0,0,0,0.06)');
      ctx.fillStyle = sheen;
      ctx.fillRect(-hw, -H * 1.1, hw * 2, H * 1.15);

      // 细微防水涂布斜向折脊光
      ctx.strokeStyle = darkPaper ? 'rgba(255,248,236,0.14)' : 'rgba(255,255,255,0.34)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -H * 0.94);
      ctx.quadraticCurveTo(lightSide * hw * 0.08, -H * 0.45, 0, -4);
      ctx.stroke();
    } else if (matId === 'kraft') {
      // 复古牛皮纸：原浆长短植物纤维 + 天然手作折痕 + 暖木颗粒点
      const pulpDark = darkPaper ? 'rgba(255,235,205,0.12)' : hexToRgba(col.stroke, 0.22);
      const pulpLight = darkPaper ? 'rgba(255,245,220,0.10)' : hexToRgba(col.light, 0.36);
      ctx.lineWidth = 0.85;
      for (let i = 0; i < 34; i++) {
        const rx = (hash01(seed * 19 + i * 3.1) * 2 - 1) * hw;
        const ry = -hash01(seed * 23 + i * 5.7) * H * 0.96;
        const len = 3 + hash01(seed * 7 + i * 2.3) * 8;
        const ang = (hash01(seed * 11 + i * 4.1) - 0.5) * 1.1;
        ctx.strokeStyle = i % 3 === 0 ? pulpLight : pulpDark;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + Math.cos(ang) * len, ry + Math.sin(ang) * len);
        ctx.stroke();
      }
      // 细微纸浆颗粒点
      ctx.fillStyle = pulpDark;
      for (let i = 0; i < 24; i++) {
        const rx = (hash01(seed * 31 + i * 6.3) * 2 - 1) * hw;
        const ry = -hash01(seed * 37 + i * 2.9) * H * 0.95;
        const r = 0.55 + hash01(seed + i) * 0.85;
        ctx.beginPath();
        ctx.arc(rx, ry, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // 柔和手揉斜折纹
      ctx.strokeStyle = darkPaper ? 'rgba(255,240,210,0.08)' : hexToRgba(col.dark, 0.24);
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-hw * 0.45, -H * 0.78);
      ctx.lineTo(hw * 0.12, -H * 0.34);
      ctx.moveTo(hw * 0.42, -H * 0.66);
      ctx.lineTo(-hw * 0.08, -H * 0.22);
      ctx.stroke();
    } else if (matId === 'tissue') {
      // 柔皱雪梨纸：轻盈空气褶皱波纹（明暗交替半透柔折）
      const pleatCount = 6;
      for (let i = 0; i < pleatCount; i++) {
        const frac = (i + 0.5) / pleatCount;
        const px = (frac * 2 - 1) * hw * 0.85;
        const pg = ctx.createLinearGradient(px - hw * 0.14, -H * 0.5, px + hw * 0.14, -H * 0.5);
        pg.addColorStop(0, 'rgba(255,255,255,0)');
        pg.addColorStop(0.42, darkPaper ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.34)');
        pg.addColorStop(0.62, hexToRgba(col.dark, darkPaper ? 0.22 : 0.16));
        pg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.moveTo(px * 0.28, 0);
        ctx.quadraticCurveTo(px * 0.72, -H * 0.48, px - hw * 0.12, -H * 1.02);
        ctx.lineTo(px + hw * 0.12, -H * 1.02);
        ctx.quadraticCurveTo(px * 0.76, -H * 0.48, px * 0.38, 0);
        ctx.closePath();
        ctx.fill();
      }
    } else if (matId === 'newspaper') {
      // 法式英文报：复古暖纸微斑 + 报纸折痕纹理（正文版面也会在图案/本材质层绘制）
      ctx.fillStyle = darkPaper ? 'rgba(255, 244, 214, 0.05)' : 'rgba(176, 146, 102, 0.08)';
      ctx.fillRect(-hw, -H * 1.08, hw * 2, H * 1.12);
      // 自动渲染法式报刊双栏版式（若图案未另选 newsprint，避免双重重叠）
      drawNewsprintOverlay(ctx, topW, H, col, seed, 0.78);
    } else if (matId === 'linen') {
      // 日杂棉麻纸：纵横交织经纬麻线肌理
      const step = Math.max(4.5, Math.min(7.2, topW * 0.055));
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = darkPaper ? 'rgba(255,248,236,0.11)' : hexToRgba(col.stroke, 0.13);
      ctx.beginPath();
      for (let x = -hw; x <= hw; x += step) {
        ctx.moveTo(x, -H * 1.06);
        ctx.lineTo(x + (hash01(seed + x) - 0.5) * 1.4, 2);
      }
      ctx.stroke();

      ctx.strokeStyle = darkPaper ? 'rgba(255,248,236,0.08)' : hexToRgba(col.light, 0.28);
      ctx.beginPath();
      for (let y = -H * 1.04; y <= 0; y += step * 1.08) {
        ctx.moveTo(-hw, y);
        ctx.lineTo(hw, y + (hash01(seed * 3 + y) - 0.5) * 1.2);
      }
      ctx.stroke();
    } else if (matId === 'fishtail') {
      // 梦幻鱼尾纱：半透斜菱格细纱网 + 珍珠柔光渐变
      const meshStep = Math.max(6.5, Math.min(10, topW * 0.085));
      ctx.strokeStyle = darkPaper ? 'rgba(255,250,245,0.22)' : 'rgba(255,255,255,0.44)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      for (let d = -H - hw; d <= hw + H; d += meshStep) {
        ctx.moveTo(d, -H * 1.08);
        ctx.lineTo(d + H * 0.82, 4);
        ctx.moveTo(d, -H * 1.08);
        ctx.lineTo(d - H * 0.82, 4);
      }
      ctx.stroke();

      // 鱼尾纱上沿梦幻珍珠虹光柔晕
      const pearl = ctx.createLinearGradient(0, -H * 1.05, 0, -H * 0.48);
      pearl.addColorStop(0, 'rgba(255, 252, 248, 0.42)');
      pearl.addColorStop(0.35, hexToRgba(col.light, 0.18));
      pearl.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = pearl;
      ctx.fillRect(-hw, -H * 1.08, hw * 2, H * 0.62);
    }
    ctx.restore();
  }

  // 法式英文报版面绘制（报头、分隔线、双栏仿铅字行、手绘植物方框插图）
  function drawNewsprintOverlay(ctx, topW, H, col, seed, opacityScale = 1) {
    const darkPaper = isDarkSwatch(col);
    const ink = darkPaper ? `rgba(242, 232, 208, ${(0.56 * opacityScale).toFixed(3)})` : hexToRgba(col.stroke, 0.52 * opacityScale);
    const softInk = darkPaper ? `rgba(242, 232, 208, ${(0.34 * opacityScale).toFixed(3)})` : hexToRgba(col.stroke, 0.30 * opacityScale);
    const hw = topW * 0.44;
    const headerY = -H * 0.84;

    ctx.save();
    // 报头双横线
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-hw, headerY);
    ctx.lineTo(hw, headerY);
    ctx.moveTo(-hw, headerY + 3.2);
    ctx.lineTo(hw, headerY + 3.2);
    ctx.stroke();

    // 复古法文花房小报刊名（清晰矢量字，微距下优雅精致）
    const fontSize = Math.max(5.5, Math.min(8.5, topW * 0.082));
    ctx.fillStyle = ink;
    ctx.font = `700 ${fontSize.toFixed(1)}px Georgia, "Times New Roman", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(seed % 2 === 0 ? 'LE PETIT FLEURISTE' : 'GAZETTE DE FLORE', 0, headerY - 1.5);

    // 双栏竖分隔线
    ctx.strokeStyle = softInk;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(0, headerY + 6);
    ctx.lineTo(0, -H * 0.14);
    ctx.stroke();

    // 左栏仿铅字横排段落行
    const rowStep = Math.max(4.4, H * 0.042);
    ctx.strokeStyle = softInk;
    ctx.lineWidth = 0.9;
    let rowIdx = 0;
    for (let y = headerY + 10; y < -H * 0.18; y += rowStep) {
      const wL = hw * (0.64 + hash01(seed * 13 + rowIdx) * 0.28);
      ctx.beginPath();
      ctx.moveTo(-hw * 0.94, y);
      ctx.lineTo(-hw * 0.94 + wL, y);
      ctx.stroke();

      // 右栏上半部放一个手绘植物框插图，下半部排铅字行
      if (y > headerY + H * 0.24) {
        const wR = hw * (0.58 + hash01(seed * 17 + rowIdx) * 0.32);
        ctx.beginPath();
        ctx.moveTo(hw * 0.08, y);
        ctx.lineTo(hw * 0.08 + wR, y);
        ctx.stroke();
      }
      rowIdx++;
    }

    // 右上复古手绘植物方框插图
    const bx = hw * 0.10;
    const by = headerY + 9;
    const bw = hw * 0.78;
    const bh = H * 0.21;
    if (bw > 10 && bh > 12) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.8;
      ctx.strokeRect(bx, by, bw, bh);
      // 框内精致小花茎与叶片线稿
      const fcx = bx + bw * 0.5;
      const fcy = by + bh * 0.42;
      ctx.beginPath();
      ctx.moveTo(fcx, by + bh * 0.86);
      ctx.quadraticCurveTo(fcx - bw * 0.08, by + bh * 0.60, fcx, fcy);
      ctx.moveTo(fcx, by + bh * 0.68);
      ctx.quadraticCurveTo(fcx + bw * 0.24, by + bh * 0.60, fcx + bw * 0.26, by + bh * 0.50);
      ctx.moveTo(fcx, by + bh * 0.72);
      ctx.quadraticCurveTo(fcx - bw * 0.22, by + bh * 0.64, fcx - bw * 0.24, by + bh * 0.54);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(fcx, fcy, Math.max(2.2, bw * 0.14), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 在已裁切的纸片上叠加 8 种装饰图案（solid / gold_edge / gingham / polka / stripe / newsprint / botanical / lace_mesh）
  function drawPatternOverlay(ctx, topW, botW, H, patternId, matId, edgeStyle, col, seed) {
    if (!patternId || patternId === 'solid') return;
    const hw = topW * 0.56;
    const darkPaper = isDarkSwatch(col);

    ctx.save();
    if (patternId === 'gold_edge') {
      // 韩式鎏金边：双层金属香槟金细线紧贴外廓内缩 4.5px（完美贴合经典/波浪/尖角三种边型！）
      const goldGrad = ctx.createLinearGradient(-hw, -H, hw, -H * 0.1);
      goldGrad.addColorStop(0, '#c89231');
      goldGrad.addColorStop(0.32, '#fce59d');
      goldGrad.addColorStop(0.55, '#dfa842');
      goldGrad.addColorStop(0.78, '#fff0bc');
      goldGrad.addColorStop(1, '#b87f24');

      traceSheetPath(ctx, topW, botW, H, edgeStyle, Math.max(3.8, topW * 0.042));
      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = Math.max(1.8, Math.min(3.0, topW * 0.024));
      ctx.lineJoin = 'round';
      ctx.stroke();

      // 极细第二层内金丝
      traceSheetPath(ctx, topW, botW, H, edgeStyle, Math.max(7.2, topW * 0.075));
      ctx.strokeStyle = 'rgba(250, 224, 148, 0.52)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    } else if (patternId === 'gingham') {
      // 日杂细格纹
      const cell = Math.max(9, Math.min(14, topW * 0.11));
      const bandW = cell * 0.46;
      const stripeCol = darkPaper ? 'rgba(255, 248, 236, 0.13)' : hexToRgba(col.dark, 0.24);
      ctx.fillStyle = stripeCol;
      for (let x = -hw; x <= hw; x += cell) {
        ctx.fillRect(x, -H * 1.1, bandW, H * 1.15);
      }
      for (let y = -H * 1.1; y <= 4; y += cell) {
        ctx.fillRect(-hw, y, hw * 2, bandW);
      }
    } else if (patternId === 'polka') {
      // 法式小波点（菱形错位排列）
      const step = Math.max(11, Math.min(16, topW * 0.135));
      const r = Math.max(1.6, Math.min(2.8, step * 0.175));
      ctx.fillStyle = darkPaper ? 'rgba(255, 244, 218, 0.36)' : 'rgba(255, 253, 246, 0.56)';
      let row = 0;
      for (let y = -H * 1.02; y <= -4; y += step * 0.86) {
        const off = (row % 2) * (step * 0.5);
        for (let x = -hw; x <= hw; x += step) {
          ctx.beginPath();
          ctx.arc(x + off, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
        row++;
      }
    } else if (patternId === 'stripe') {
      // 经典细条纹（沿折纸片方向优雅展开）
      const step = Math.max(7.5, Math.min(11.5, topW * 0.095));
      ctx.strokeStyle = darkPaper ? 'rgba(255, 246, 224, 0.20)' : hexToRgba(col.stroke, 0.22);
      ctx.lineWidth = Math.max(1.2, step * 0.22);
      ctx.beginPath();
      for (let x = -hw; x <= hw; x += step) {
        ctx.moveTo(x, -H * 1.08);
        ctx.lineTo(x * 0.42, 4);
      }
      ctx.stroke();
    } else if (patternId === 'newsprint') {
      // 若材质已是 newspaper 则轻微增强版面墨韵，否则绘制完整双栏法式报刊
      drawNewsprintOverlay(ctx, topW, H, col, seed, matId === 'newspaper' ? 0.35 : 0.95);
    } else if (patternId === 'botanical') {
      // 压印暗纹花草（优雅同色浮雕枝叶）
      const debossDark = darkPaper ? 'rgba(255, 244, 218, 0.22)' : hexToRgba(col.stroke, 0.24);
      const debossLight = darkPaper ? 'rgba(255, 252, 240, 0.14)' : 'rgba(255, 255, 255, 0.40)';
      const sprigs = [
        { x: -hw * 0.38, y: -H * 0.55, s: 0.92, rot: -0.22 },
        { x: hw * 0.32,  y: -H * 0.66, s: 0.86, rot: 0.26 },
        { x: 0,          y: -H * 0.32, s: 0.78, rot: 0.08 }
      ];
      for (let k = 0; k < sprigs.length; k++) {
        const sp = sprigs[k];
        const stemL = Math.max(16, H * 0.22) * sp.s;
        for (let pass = 0; pass < 2; pass++) {
          ctx.save();
          ctx.translate(sp.x + (pass === 1 ? 0.8 : 0), sp.y + (pass === 1 ? -0.8 : 0));
          ctx.rotate(sp.rot);
          ctx.strokeStyle = pass === 0 ? debossDark : debossLight;
          ctx.lineWidth = 1.05;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, stemL * 0.5);
          ctx.quadraticCurveTo(stemL * 0.14, 0, 0, -stemL * 0.55);
          ctx.stroke();
          // 4 枚对称压纹小叶
          for (let lf = -1; lf <= 1; lf += 2) {
            for (let row = 0; row < 2; row++) {
              const ly = -stemL * (0.05 + row * 0.28);
              ctx.beginPath();
              ctx.ellipse(lf * stemL * 0.18, ly, stemL * 0.16, stemL * 0.075, lf * -0.48, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
          // 顶端五瓣压纹小花
          ctx.beginPath();
          ctx.arc(0, -stemL * 0.60, Math.max(2.0, stemL * 0.11), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    } else if (patternId === 'lace_mesh') {
      // 蕾丝镂空网纱（细腻菱格底纹 + 顶部法式绣花蕾丝边）
      const laceCol = darkPaper ? 'rgba(255, 248, 240, 0.30)' : 'rgba(255, 255, 255, 0.62)';
      const laceShadow = darkPaper ? 'rgba(10, 8, 16, 0.24)' : hexToRgba(col.stroke, 0.18);
      const step = Math.max(8, Math.min(12, topW * 0.095));
      ctx.strokeStyle = laceCol;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      for (let d = -H - hw; d <= hw + H; d += step) {
        ctx.moveTo(d, -H * 1.06);
        ctx.lineTo(d + H * 0.55, -H * 0.22);
        ctx.moveTo(d, -H * 1.06);
        ctx.lineTo(d - H * 0.55, -H * 0.22);
      }
      ctx.stroke();

      // 靠近纸缘的法式小圆孔蕾丝花带
      const holeCount = 7;
      for (let i = 0; i < holeCount; i++) {
        const u = (i + 0.5) / holeCount;
        const lx = (u * 2 - 1) * topW * 0.40;
        const ly = -H * 0.85 - Math.sin(u * Math.PI) * H * 0.04;
        ctx.fillStyle = laceShadow;
        ctx.beginPath();
        ctx.arc(lx, ly + 0.8, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = laceCol;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(lx, ly, 2.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 绘制单片完整包装折纸（阴影 -> 立体色彩渐变 -> 材质肌理 -> 图案 -> 鱼尾纱珍珠卷边 -> 边缘精描）
  function drawPaperSheet(ctx, opts) {
    const {
      x, y, rot, topW, botW, H,
      mat, col, patternId, edgeStyle,
      lightSide, shadeBias, seed,
      flipInnerFace
    } = opts;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = mat.alpha;

    // 1. 纸片立体投影（突出层叠折纸的厚度）
    ctx.save();
    traceSheetPath(ctx, topW, botW, H, edgeStyle, 0);
    ctx.shadowColor = 'rgba(38, 22, 10, 0.22)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetX = -lightSide * 2.2;
    ctx.shadowOffsetY = 2.8;

    const grad = ctx.createLinearGradient(
      -topW * 0.52 * lightSide, -H * 0.88,
      topW * 0.52 * lightSide, -H * 0.12
    );
    const cLight = flipInnerFace ? col.inner : col.light;
    const cBase = flipInnerFace ? col.light : col.base;
    grad.addColorStop(0, shadeBias > 0 ? cBase : col.dark);
    grad.addColorStop(0.42, cBase);
    grad.addColorStop(0.82, cLight);
    grad.addColorStop(1, cBase);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    // 2. 纸片内部底端朝向束腰的收口压暗（营造花束立体收拢弧度）
    ctx.save();
    traceSheetPath(ctx, topW, botW, H, edgeStyle, 0);
    ctx.clip();

    const waistShadow = ctx.createLinearGradient(0, -H * 0.35, 0, 4);
    waistShadow.addColorStop(0, 'rgba(0, 0, 0, 0)');
    waistShadow.addColorStop(1, hexToRgba(col.dark, 0.42));
    ctx.fillStyle = waistShadow;
    ctx.fillRect(-topW, -H * 0.4, topW * 2, H * 0.5);

    // 材质表层微纹理
    drawMaterialTexture(ctx, topW, H, mat.id, col, seed, lightSide);

    // 图案叠层
    drawPatternOverlay(ctx, topW, botW, H, patternId, mat.id, edgeStyle, col, seed);

    // 鱼尾纱专属珍珠微褶柔边（沿顶缘绽放轻盈波浪珍珠亮丝）
    if (mat.id === 'fishtail') {
      ctx.strokeStyle = 'rgba(255, 253, 248, 0.78)';
      ctx.lineWidth = 2.6;
      traceSheetPath(ctx, topW, botW, H, 'scallop', 1.2);
      ctx.stroke();
    }
    ctx.restore();

    // 3. 精致克制的纸边轮廓线
    traceSheetPath(ctx, topW, botW, H, edgeStyle, 0);
    ctx.strokeStyle = hexToRgba(col.stroke, mat.id === 'fishtail' ? 0.38 : 0.55);
    ctx.lineWidth = 1.15;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.restore();
  }

  // 绘制柔和半透雪梨纸内衬褶皱（环绕花颈蓬松绽放）
  function drawInnerTissueLiner(ctx, cx, mouthY, vw, vh, liner, layer, lightSide) {
    if (!liner || !liner.hex) return;
    ctx.save();
    const isBack = layer === 'back';
    const puffs = isBack
      ? [
          { dx: -vw * 0.25, dy: -vh * 0.04, rx: vw * 0.16, ry: vh * 0.14, rot: -0.32 },
          { dx: -vw * 0.11, dy: -vh * 0.09, rx: vw * 0.17, ry: vh * 0.15, rot: -0.12 },
          { dx:  vw * 0.02, dy: -vh * 0.10, rx: vw * 0.18, ry: vh * 0.16, rot:  0.04 },
          { dx:  vw * 0.15, dy: -vh * 0.08, rx: vw * 0.16, ry: vh * 0.14, rot:  0.18 },
          { dx:  vw * 0.26, dy: -vh * 0.03, rx: vw * 0.15, ry: vh * 0.13, rot:  0.34 }
        ]
      : [
          { dx: -vw * 0.13, dy: vh * 0.022, rx: vw * 0.13, ry: vh * 0.075, rot: -0.18 },
          { dx:  vw * 0.13, dy: vh * 0.022, rx: vw * 0.13, ry: vh * 0.075, rot:  0.18 }
        ];

    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      ctx.save();
      ctx.translate(cx + p.dx, mouthY + p.dy);
      ctx.rotate(p.rot);
      ctx.globalAlpha = isBack ? 0.78 : 0.72;

      const g = ctx.createRadialGradient(
        lightSide * p.rx * 0.22, -p.ry * 0.35, p.rx * 0.08,
        0, 0, Math.max(p.rx, p.ry) * 1.15
      );
      g.addColorStop(0, liner.light);
      g.addColorStop(0.55, liner.hex);
      g.addColorStop(1, hexToRgba(liner.stroke, 0.72));

      ctx.fillStyle = g;
      ctx.strokeStyle = hexToRgba(liner.stroke, 0.48);
      ctx.lineWidth = 0.95;

      // 云朵状柔皱雪梨折瓣
      ctx.beginPath();
      const lobes = 5;
      for (let k = 0; k <= lobes; k++) {
        const a0 = Math.PI + (k / lobes) * Math.PI;
        const rMod = 1 + (k % 2 === 0 ? 0.10 : -0.06);
        const px = Math.cos(a0) * p.rx * rMod;
        const py = Math.sin(a0) * p.ry * rMod;
        if (k === 0) ctx.moveTo(px, py);
        else {
          const am = Math.PI + ((k - 0.5) / lobes) * Math.PI;
          const cx1 = Math.cos(am) * p.rx * 1.14;
          const cy1 = Math.sin(am) * p.ry * 1.14;
          ctx.quadraticCurveTo(cx1, cy1, px, py);
        }
      }
      ctx.quadraticCurveTo(p.rx * 0.55, p.ry * 0.58, 0, p.ry * 0.68);
      ctx.quadraticCurveTo(-p.rx * 0.55, p.ry * 0.58, -p.rx * 1.10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 细微雪梨纸柔折线
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(-p.rx * 0.28, -p.ry * 0.62);
      ctx.quadraticCurveTo(-p.rx * 0.10, -p.ry * 0.10, 0, p.ry * 0.36);
      ctx.moveTo(p.rx * 0.25, -p.ry * 0.58);
      ctx.quadraticCurveTo(p.rx * 0.08, -p.ry * 0.10, 0, p.ry * 0.36);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // =========================================================================
  // 7. HiDPI 多层包装纸渲染器：drawCustomWrapBack / drawCustomWrapFront
  // =========================================================================

  function drawCustomWrapBack(ctx, vr, wrapCfg, lightingProfile, elapsed) {
    if (!ctx || !vr) return;
    const cfg = normalizeWrapConfig(wrapCfg);
    const mat = getWrapMaterial(cfg.material);
    const col = getWrapColor(cfg.color);
    const liner = getLinerColor(cfg.liner);
    const prof = lightingProfile || { lightSide: 1 };
    const lightSide = prof.lightSide || 1;

    const cx = vr.vx + vr.vw * 0.5;
    const vw = vr.vw;
    const vh = vr.vh;
    const mouthY = vr.mouthY;
    const waistY = mouthY + vh * 0.255;
    const crownH = Math.max(vh * 0.58, waistY - (vr.vy - vh * 0.03));

    ctx.save();

    // 1. 5 瓣高定建筑感后景折纸（由外向内层层扇形舒展，严丝合缝托起整束鲜花）
    const backSheets = [
      { dx: -vw * 0.06, dy: vh * 0.01, rot: -0.40, topW: vw * 0.48, botW: vw * 0.16, H: crownH * 0.90, shade: -1, seed: 11, inner: false },
      { dx:  vw * 0.06, dy: vh * 0.01, rot:  0.40, topW: vw * 0.48, botW: vw * 0.16, H: crownH * 0.90, shade:  1, seed: 19, inner: false },
      { dx: -vw * 0.03, dy: -vh * 0.01, rot: -0.20, topW: vw * 0.54, botW: vw * 0.18, H: crownH * 1.02, shade: -1, seed: 29, inner: true },
      { dx:  vw * 0.03, dy: -vh * 0.01, rot:  0.20, topW: vw * 0.54, botW: vw * 0.18, H: crownH * 1.02, shade:  1, seed: 37, inner: false },
      { dx:  0,         dy: -vh * 0.015, rot: 0.0,  topW: vw * 0.56, botW: vw * 0.20, H: crownH * 1.07, shade:  1, seed: 43, inner: false }
    ];

    for (let i = 0; i < backSheets.length; i++) {
      const sh = backSheets[i];
      drawPaperSheet(ctx, {
        x: cx + sh.dx,
        y: waistY + sh.dy,
        rot: sh.rot,
        topW: sh.topW,
        botW: sh.botW,
        H: sh.H,
        mat,
        col,
        patternId: cfg.pattern,
        edgeStyle: cfg.edge,
        lightSide,
        shadeBias: sh.shade * lightSide,
        seed: sh.seed,
        flipInnerFace: sh.inner && mat.id === 'ouya'
      });
    }

    // 2. 轻柔半透内衬雪梨纸（藏在主纸与花枝之间，衬出梦幻空气蓬松感）
    if (liner && liner.hex) {
      drawInnerTissueLiner(ctx, cx, mouthY, vw, vh, liner, 'back', lightSide);
    }

    // 3. 花壳内膛深邃柔和暗影，令插进花束的枝干真正沉入纸袋怀抱
    const throatW = Math.max(vr.mouthHalfW * 1.38, vw * 0.30);
    const throatG = ctx.createRadialGradient(cx, mouthY + vh * 0.06, throatW * 0.12, cx, mouthY + vh * 0.08, throatW * 1.15);
    throatG.addColorStop(0, hexToRgba(col.stroke, 0.42));
    throatG.addColorStop(0.58, hexToRgba(col.dark, 0.22));
    throatG.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = throatG;
    ctx.beginPath();
    ctx.ellipse(cx, mouthY + vh * 0.07, throatW, vh * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawCustomWrapFront(ctx, vr, wrapCfg, lightingProfile, elapsed) {
    if (!ctx || !vr) return;
    const cfg = normalizeWrapConfig(wrapCfg);
    const mat = getWrapMaterial(cfg.material);
    const col = getWrapColor(cfg.color);
    const liner = getLinerColor(cfg.liner);
    const prof = lightingProfile || { lightSide: 1 };
    const lightSide = prof.lightSide || 1;

    const cx = vr.vx + vr.vw * 0.5;
    const vw = vr.vw;
    const vh = vr.vh;
    const mouthY = vr.mouthY;
    const waistY = mouthY + vh * 0.255;
    const bottomY = vr.bottomY;
    const skirtH = Math.max(vh * 0.26, bottomY - waistY);

    ctx.save();

    // 1. 束腰下方优雅张开的折纸下摆裙（贴合原木桌面，宛若精品手捧花底座）
    const skirtFlaps = [
      { dx: -vw * 0.04, rot: Math.PI + 0.24, topW: vw * 0.38, botW: vw * 0.13, H: skirtH * 0.98, shade: -1, seed: 61 },
      { dx:  vw * 0.04, rot: Math.PI - 0.24, topW: vw * 0.38, botW: vw * 0.13, H: skirtH * 0.98, shade:  1, seed: 67 },
      { dx:  0,         rot: Math.PI,        topW: vw * 0.44, botW: vw * 0.16, H: skirtH * 1.02, shade:  1, seed: 73 }
    ];
    for (let i = 0; i < skirtFlaps.length; i++) {
      const fl = skirtFlaps[i];
      drawPaperSheet(ctx, {
        x: cx + fl.dx,
        y: waistY - vh * 0.015,
        rot: fl.rot,
        topW: fl.topW,
        botW: fl.botW,
        H: fl.H,
        mat,
        col,
        patternId: cfg.pattern,
        edgeStyle: cfg.edge,
        lightSide,
        shadeBias: fl.shade * lightSide,
        seed: fl.seed,
        flipInnerFace: false
      });
    }

    // 2. 前口轻盈雪梨内衬小折角（若启用内衬，柔化花枝根部与硬纸边缘的衔接）
    if (liner && liner.hex) {
      drawInnerTissueLiner(ctx, cx, mouthY, vw, vh, liner, 'front', lightSide);
    }

    // 3. 前景左右交叠韩式/法式斜折花壳口袋（精确包覆花茎下半段并呈现双面翻折立体折痕！）
    const frontH = Math.max(vh * 0.30, (waistY - mouthY) + vh * 0.085);
    // 左前襟（略向中心斜包）
    drawPaperSheet(ctx, {
      x: cx - vw * 0.025,
      y: waistY + vh * 0.025,
      rot: -0.26,
      topW: vw * 0.56,
      botW: vw * 0.20,
      H: frontH * 1.03,
      mat,
      col,
      patternId: cfg.pattern,
      edgeStyle: cfg.edge,
      lightSide,
      shadeBias: -1 * lightSide,
      seed: 83,
      flipInnerFace: false
    });

    // 右前襟（叠压在左前襟前方，带有自然交错折影与双面翻边层次）
    drawPaperSheet(ctx, {
      x: cx + vw * 0.028,
      y: waistY + vh * 0.028,
      rot: 0.24,
      topW: vw * 0.56,
      botW: vw * 0.20,
      H: frontH * 1.00,
      mat,
      col,
      patternId: cfg.pattern,
      edgeStyle: cfg.edge,
      lightSide,
      shadeBias: 1 * lightSide,
      seed: 97,
      flipInnerFace: mat.id === 'ouya'
    });

    // 正中前翻领小折袋（收拢 V 型花领口，干净遮住全部花茎底端）
    drawPaperSheet(ctx, {
      x: cx,
      y: waistY + vh * 0.022,
      rot: 0.02,
      topW: vw * 0.42,
      botW: vw * 0.17,
      H: frontH * 0.78,
      mat,
      col,
      patternId: cfg.pattern,
      edgeStyle: cfg.edge,
      lightSide,
      shadeBias: 1,
      seed: 109,
      flipInnerFace: false
    });

    // 4. 束腰处聚拢褶皱压痕（细腻放射短折线，强化丝带系紧后的手工手感）
    ctx.save();
    ctx.strokeStyle = hexToRgba(col.stroke, 0.34);
    ctx.lineWidth = 1.05;
    ctx.lineCap = 'round';
    const pinchAngles = [-0.62, -0.34, -0.10, 0.12, 0.36, 0.62];
    for (let i = 0; i < pinchAngles.length; i++) {
      const a = pinchAngles[i];
      const lenUp = vh * (0.06 + (i % 2) * 0.022);
      const lenDn = vh * (0.055 + ((i + 1) % 2) * 0.018);
      ctx.beginPath();
      ctx.moveTo(cx + Math.sin(a) * vw * 0.04, waistY);
      ctx.lineTo(cx + Math.sin(a) * vw * 0.16, waistY - Math.cos(a) * lenUp);
      ctx.moveTo(cx + Math.sin(a) * vw * 0.04, waistY + 2);
      ctx.lineTo(cx + Math.sin(a) * vw * 0.14, waistY + Math.cos(a) * lenDn);
      ctx.stroke();
    }

    // 5. 环境光柔和受光面提亮（让自定义包装纸与晨光/暖灯/星夜三时段融为一体）
    const glowX = cx + lightSide * vw * 0.18;
    const glowY = mouthY + vh * 0.16;
    const ambient = ctx.createRadialGradient(glowX, glowY, vw * 0.04, glowX, glowY, vw * 0.48);
    ambient.addColorStop(0, prof.glazeColor ? prof.glazeColor.replace(/[\d.]+\)$/, (mat.specular * 0.75).toFixed(3) + ')') : 'rgba(255,250,235,0.16)');
    ambient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = ambient;
    ctx.beginPath();
    ctx.ellipse(glowX, glowY, vw * 0.36, vh * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  // =========================================================================
  // 8. HiDPI 5面料×12色×3结型×3尾口 高定丝带渲染器：drawCustomRibbon
  // =========================================================================

  // 根据 3 种尾口剪法（swallowtail / angled / frayed）绘制单条自然飘带
  function drawRibbonTail(ctx, opts) {
    const {
      dir, bowS, lenMult, widthMult,
      sway1, sway2, col, matId, tailStyle, sheenTint
    } = opts;

    const L = bowS * 1.88 * lenMult;
    const W0 = bowS * 0.14 * widthMult;
    const W1 = bowS * 0.46 * widthMult;
    const midFlex = sway2 * bowS * (lenMult > 1.3 ? 3.2 : 2.1);
    const tipFlex = sway2 * bowS * (lenMult > 1.3 ? 6.2 : 4.2);

    ctx.save();
    ctx.rotate(dir * (lenMult > 1.3 ? 0.08 : 0.11) + sway1 * (dir > 0 ? 1.12 : 0.88));

    // 天然麻绳专属：双股捻织圆绳垂尾
    if (matId === 'twine') {
      const tipX = dir * bowS * (lenMult > 1.3 ? 0.72 : 0.56) + tipFlex;
      const tipY = L * 0.96;
      const c1x = dir * bowS * 0.22 + midFlex * 0.45;
      const c1y = L * 0.34;
      const c2x = dir * bowS * 0.54 + midFlex;
      const c2y = L * 0.68;
      const cordW = Math.max(2.6, bowS * 0.155);

      ctx.strokeStyle = col.edge;
      ctx.lineWidth = cordW + 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(dir * bowS * 0.05, bowS * 0.10);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, tipX, tipY);
      ctx.stroke();

      ctx.strokeStyle = col.base;
      ctx.lineWidth = cordW;
      ctx.beginPath();
      ctx.moveTo(dir * bowS * 0.05, bowS * 0.10);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, tipX, tipY);
      ctx.stroke();

      // 麻绳双股捻织高光斜纹
      ctx.save();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = col.hi;
      ctx.lineWidth = Math.max(1.0, cordW * 0.42);
      if (typeof ctx.setLineDash === 'function') ctx.setLineDash([2.8, 3.2]);
      ctx.beginPath();
      ctx.moveTo(dir * bowS * 0.05, bowS * 0.10);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, tipX, tipY);
      ctx.stroke();
      if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);

      // 麻绳尾端根据 tailStyle 呈现精致区别：燕尾双散结 / 斜切收束 / 蓬松散须流苏
      if (tailStyle === 'frayed') {
        ctx.strokeStyle = col.hi;
        ctx.lineWidth = 0.95;
        for (let f = -2; f <= 2; f++) {
          ctx.beginPath();
          ctx.moveTo(tipX, tipY);
          ctx.lineTo(tipX + f * 2.2 + dir * 1.4, tipY + 6.5 + Math.abs(f) * 1.4);
          ctx.stroke();
        }
      } else if (tailStyle === 'swallowtail') {
        // 麻绳双叉小节
        ctx.strokeStyle = col.base;
        ctx.lineWidth = cordW * 0.65;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(tipX - 3.2, tipY + 6.5);
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(tipX + 3.2, tipY + 6.5);
        ctx.stroke();
      } else {
        // 斜切收口小绳结
        ctx.fillStyle = col.deep;
        ctx.beginPath();
        ctx.arc(tipX, tipY, cordW * 0.62, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();
      return;
    }

    // 织物丝带（silk / velvet / chiffon / organza）
    const outX = dir * (bowS * 0.80 * (lenMult > 1.3 ? 1.12 : 1.0)) + tipFlex;
    const inX  = outX - dir * W1;
    const midOutX = dir * bowS * 0.56 + midFlex;
    const midInX  = midOutX - dir * (W0 + W1) * 0.45;

    const tg = ctx.createLinearGradient(0, bowS * 0.10, outX, L);
    if (matId === 'velvet') {
      tg.addColorStop(0, col.edge);
      tg.addColorStop(0.26, col.deep);
      tg.addColorStop(0.62, col.base);
      tg.addColorStop(0.88, col.deep);
      tg.addColorStop(1, col.edge);
    } else if (matId === 'organza') {
      tg.addColorStop(0, hexToRgba(col.base, 0.72));
      tg.addColorStop(0.45, hexToRgba(col.hi, 0.56));
      tg.addColorStop(1, hexToRgba(col.base, 0.68));
    } else {
      tg.addColorStop(0, col.deep);
      tg.addColorStop(0.28, col.base);
      tg.addColorStop(0.66, col.hi);
      tg.addColorStop(1, col.base);
    }

    ctx.save();
    if (matId === 'chiffon') ctx.globalAlpha = 0.86;
    if (matId === 'organza') ctx.globalAlpha = 0.80;

    ctx.fillStyle = tg;
    ctx.strokeStyle = matId === 'organza' ? '#e2b54d' : (matId === 'chiffon' ? hexToRgba(col.deep, 0.55) : col.edge);
    ctx.lineWidth = matId === 'organza' ? 1.55 : (matId === 'chiffon' ? 0.9 : 1.15);

    ctx.beginPath();
    ctx.moveTo(dir * W0 * 0.65, bowS * 0.12);
    ctx.bezierCurveTo(
      dir * bowS * 0.30 + midFlex * 0.38, L * 0.33,
      midOutX, L * 0.66,
      outX, L * (tailStyle === 'angled' ? 0.92 : 0.98)
    );

    // 3 种尾口剪法精准造型
    if (tailStyle === 'swallowtail') {
      const notchX = (outX + inX) * 0.5 + tipFlex * 0.04;
      ctx.lineTo(notchX, L * 0.83);
      ctx.lineTo(inX, L * 1.01);
    } else if (tailStyle === 'angled') {
      // 45° 利落斜切口（外沿短、内沿长或优雅斜落）
      ctx.lineTo(inX, L * 1.06);
    } else {
      // frayed 手撕自然波折毛边
      const segs = 5;
      for (let s = 1; s <= segs; s++) {
        const t = s / segs;
        const fx = outX + (inX - outX) * t;
        const jag = (s % 2 === 1 ? -1 : 1) * bowS * 0.065;
        ctx.lineTo(fx, L * 0.97 + jag);
      }
    }

    ctx.bezierCurveTo(
      midInX, L * 0.68,
      dir * bowS * 0.12 + midFlex * 0.22, L * 0.36,
      0, bowS * 0.16
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 面料专属光感与毛边刻画
    ctx.save();
    ctx.shadowColor = 'transparent';
    if (matId === 'silk') {
      ctx.strokeStyle = sheenTint;
      ctx.lineWidth = Math.max(1.1, bowS * 0.075);
      ctx.beginPath();
      ctx.moveTo(dir * bowS * 0.09, bowS * 0.28);
      ctx.quadraticCurveTo((midOutX + midInX) * 0.5, L * 0.54, (outX + inX) * 0.5, L * 0.80);
      ctx.stroke();
    } else if (matId === 'velvet') {
      // 丝绒深芯柔雾 + 双侧亮绒边缘光
      ctx.strokeStyle = hexToRgba(col.hi, 0.52);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(dir * W0 * 0.65, bowS * 0.14);
      ctx.bezierCurveTo(dir * bowS * 0.30 + midFlex * 0.38, L * 0.33, midOutX, L * 0.66, outX, L * 0.92);
      ctx.stroke();
    } else if (matId === 'organza') {
      // 欧根纱清透高光条 + 另一侧金边呼应
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
      ctx.lineWidth = Math.max(1.2, bowS * 0.07);
      ctx.beginPath();
      ctx.moveTo(dir * bowS * 0.08, bowS * 0.25);
      ctx.quadraticCurveTo((midOutX + midInX) * 0.5, L * 0.52, (outX + inX) * 0.5, L * 0.84);
      ctx.stroke();
    } else if (matId === 'chiffon') {
      // 手撕雪纺侧缘飘逸细须
      ctx.strokeStyle = hexToRgba(col.hi, 0.62);
      ctx.lineWidth = 0.7;
      for (let f = 1; f <= 6; f++) {
        const u = f / 7;
        const ex = dir * W0 * 0.65 + (outX - dir * W0 * 0.65) * u;
        const ey = bowS * 0.14 + (L * 0.92 - bowS * 0.14) * u;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex + dir * (2.2 + (f % 2) * 1.4), ey + 1.5);
        ctx.stroke();
      }
    }

    // frayed 手撕尾端飘逸细丝须（所有面料选 frayed 时都清晰可见！）
    if (tailStyle === 'frayed') {
      ctx.strokeStyle = hexToRgba(col.hi, 0.78);
      ctx.lineWidth = 0.8;
      for (let w = 0; w < 6; w++) {
        const t = (w + 0.5) / 6;
        const wx = outX + (inX - outX) * t;
        const wLen = bowS * (0.18 + (w % 3) * 0.08);
        ctx.beginPath();
        ctx.moveTo(wx, L * 0.96);
        ctx.quadraticCurveTo(wx + tipFlex * 0.12 + (w % 2 === 0 ? 1.5 : -1.5), L * 0.96 + wLen * 0.55, wx + tipFlex * 0.18, L * 0.96 + wLen);
        ctx.stroke();
      }
    }

    ctx.restore();
    ctx.restore();
    ctx.restore();
  }

  // 绘制单侧蝴蝶结耳环（支持经典/双层/慵懒单结 × 5 种面料）
  function drawBowLoop(ctx, opts) {
    const {
      dir, bowS, scaleX, scaleY, tilt,
      col, matId, sheenTint, isBackLayer
    } = opts;

    const sx = bowS * scaleX;
    const sy = bowS * scaleY;

    ctx.save();
    ctx.scale(dir, 1);
    ctx.rotate(tilt);

    if (matId === 'twine') {
      // 天然麻绳精致环耳
      const cordW = Math.max(2.6, bowS * 0.155);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bowS * 0.08, 0);
      ctx.bezierCurveTo(sx * 0.45, -sy * 0.88, sx * 1.34, -sy * 0.56, sx * 1.18, sy * 0.06);
      ctx.bezierCurveTo(sx * 1.08, sy * 0.58, sx * 0.42, sy * 0.46, bowS * 0.08, bowS * 0.10);
      ctx.strokeStyle = col.edge;
      ctx.lineWidth = cordW + 1.6;
      ctx.stroke();
      ctx.strokeStyle = isBackLayer ? col.deep : col.base;
      ctx.lineWidth = cordW;
      ctx.stroke();
      ctx.save();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = col.hi;
      ctx.lineWidth = Math.max(1.0, cordW * 0.4);
      if (typeof ctx.setLineDash === 'function') ctx.setLineDash([2.8, 3.0]);
      ctx.stroke();
      if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
      ctx.restore();
      ctx.restore();
      return;
    }

    if (matId === 'chiffon') ctx.globalAlpha = isBackLayer ? 0.78 : 0.88;
    if (matId === 'organza') ctx.globalAlpha = isBackLayer ? 0.70 : 0.84;

    const lg = ctx.createLinearGradient(sx * 0.08, -sy * 0.58, sx * 1.28, sy * 0.52);
    if (matId === 'velvet') {
      lg.addColorStop(0, col.hi);
      lg.addColorStop(0.24, col.base);
      lg.addColorStop(0.58, col.deep);
      lg.addColorStop(0.86, isBackLayer ? col.edge : col.base);
      lg.addColorStop(1, col.edge);
    } else if (matId === 'organza') {
      lg.addColorStop(0, hexToRgba(col.hi, 0.88));
      lg.addColorStop(0.42, hexToRgba(col.base, 0.58));
      lg.addColorStop(0.78, hexToRgba(col.hi, 0.74));
      lg.addColorStop(1, hexToRgba(col.deep, 0.82));
    } else {
      lg.addColorStop(0, isBackLayer ? col.base : col.hi);
      lg.addColorStop(0.32, isBackLayer ? col.hi : '#fffaf0');
      lg.addColorStop(0.36, col.hi);
      lg.addColorStop(0.64, col.base);
      lg.addColorStop(1, col.deep);
    }

    ctx.fillStyle = lg;
    ctx.strokeStyle = matId === 'organza' ? '#e2b54d' : (matId === 'chiffon' ? hexToRgba(col.deep, 0.58) : col.edge);
    ctx.lineWidth = matId === 'organza' ? 1.6 : 1.25;

    ctx.beginPath();
    ctx.moveTo(bowS * 0.12, 0);
    ctx.bezierCurveTo(sx * 0.48, -sy * 0.84, sx * 1.40, -sy * 0.64, sx * 1.30, sy * 0.06);
    ctx.bezierCurveTo(sx * 1.24, sy * 0.66, sx * 0.46, sy * 0.58, bowS * 0.12, bowS * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 内折深影与绸缎高光
    ctx.save();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = matId === 'organza' ? 'rgba(40, 20, 12, 0.12)' : 'rgba(40, 18, 10, 0.24)';
    ctx.beginPath();
    ctx.moveTo(bowS * 0.16, bowS * 0.03);
    ctx.quadraticCurveTo(sx * 0.54, -sy * 0.14, sx * 0.78, sy * 0.06);
    ctx.quadraticCurveTo(sx * 0.52, sy * 0.24, bowS * 0.16, bowS * 0.11);
    ctx.closePath();
    ctx.fill();

    if (matId !== 'velvet') {
      ctx.strokeStyle = sheenTint;
      ctx.lineWidth = Math.max(1.1, bowS * 0.085);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx * 0.28, -sy * 0.18);
      ctx.quadraticCurveTo(sx * 0.74, -sy * 0.46, sx * 1.06, -sy * 0.16);
      ctx.stroke();
    } else {
      // 丝绒外缘柔亮天鹅绒反光弧
      ctx.strokeStyle = hexToRgba(col.hi, 0.62);
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx * 0.34, -sy * 0.44);
      ctx.quadraticCurveTo(sx * 0.96, -sy * 0.54, sx * 1.20, -sy * 0.12);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  function drawCustomRibbon(ctx, vr, ribbonCfg, elapsed = 0, allowLiveMotion = true, lightingMode = 'morning') {
    if (!ctx || !vr || !ribbonCfg) return;
    const cfg = normalizeRibbonConfig(ribbonCfg);
    if (!cfg.color) return;

    const col = getRibbonColor(cfg.color);
    const matId = cfg.material;
    const bowStyle = cfg.bow;
    const tailStyle = cfg.tail;

    const isWrap = vr.vMeta && vr.vMeta.kind === 'wrap';
    const cx = vr.vx + vr.vw * 0.5;
    const cy = vr.mouthY + vr.vh * (isWrap ? 0.255 : 0.145);
    const bandW = Math.max(vr.mouthHalfW * (isWrap ? 1.06 : 1.06), vr.vw * (isWrap ? 0.255 : 0.22));
    const bowS = Math.max(12, Math.min(28, vr.vw * 0.148));
    const tMove = allowLiveMotion ? (elapsed || 0) : 0.9;
    const lm = lightingMode || 'morning';
    const sheenTint = lm === 'starlight'
      ? 'rgba(222, 234, 255, 0.58)'
      : (lm === 'lantern' ? 'rgba(255, 238, 184, 0.62)' : 'rgba(255, 252, 240, 0.60)');

    ctx.save();
    ctx.translate(cx, cy);
    ctx.shadowColor = lm === 'starlight' ? 'rgba(14, 18, 44, 0.34)' : 'rgba(42, 22, 8, 0.28)';
    ctx.shadowBlur = 6.5;
    ctx.shadowOffsetY = 3.2;

    // 1. 环绕瓶颈/花束束腰的定制织带环（麻绳呈 3 圈紧密缠绕，其余面料呈宽绸环）
    if (matId === 'twine') {
      const cordW = Math.max(2.5, bowS * 0.145);
      for (let r = -1; r <= 1; r++) {
        const ryOff = r * cordW * 0.92;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-bandW * 0.88, -bowS * 0.06 + ryOff);
        ctx.quadraticCurveTo(0, bowS * 0.24 + ryOff, bandW * 0.88, -bowS * 0.06 + ryOff);
        ctx.strokeStyle = col.edge;
        ctx.lineWidth = cordW + 1.4;
        ctx.stroke();
        ctx.strokeStyle = r === 0 ? col.base : col.deep;
        ctx.lineWidth = cordW;
        ctx.stroke();

        ctx.save();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = col.hi;
        ctx.lineWidth = Math.max(0.9, cordW * 0.42);
        if (typeof ctx.setLineDash === 'function') ctx.setLineDash([2.6, 3.0]);
        ctx.stroke();
        if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
        ctx.restore();
      }
    } else {
      ctx.save();
      if (matId === 'chiffon') ctx.globalAlpha = 0.88;
      if (matId === 'organza') ctx.globalAlpha = 0.78;

      ctx.strokeStyle = matId === 'organza' ? '#e8c468' : col.deep;
      ctx.lineWidth = Math.max(6.0, bowS * (matId === 'velvet' ? 0.42 : 0.37));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-bandW * 0.89, -bowS * 0.06);
      ctx.quadraticCurveTo(0, bowS * 0.27, bandW * 0.89, -bowS * 0.06);
      ctx.stroke();

      const bandGrad = ctx.createLinearGradient(-bandW * 0.85, 0, bandW * 0.85, 0);
      bandGrad.addColorStop(0, col.deep);
      bandGrad.addColorStop(0.28, col.base);
      bandGrad.addColorStop(0.52, matId === 'velvet' ? col.base : col.hi);
      bandGrad.addColorStop(0.76, col.base);
      bandGrad.addColorStop(1, col.deep);
      ctx.strokeStyle = bandGrad;
      ctx.lineWidth = Math.max(4.2, bowS * (matId === 'velvet' ? 0.31 : 0.27));
      ctx.beginPath();
      ctx.moveTo(-bandW * 0.86, -bowS * 0.07);
      ctx.quadraticCurveTo(0, bowS * 0.23, bandW * 0.86, -bowS * 0.07);
      ctx.stroke();

      ctx.save();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = matId === 'velvet' ? hexToRgba(col.hi, 0.44) : sheenTint;
      ctx.lineWidth = Math.max(1.0, bowS * 0.065);
      ctx.beginPath();
      ctx.moveTo(-bandW * 0.64, -bowS * 0.06);
      ctx.quadraticCurveTo(0, bowS * 0.14, bandW * 0.64, -bowS * 0.06);
      ctx.stroke();
      ctx.restore();
      ctx.restore();
    }

    // 2. 两条垂落飘带（慵懒长飘带明显更修长飘逸，经典/双层结端庄大方）
    const tailLenMult = bowStyle === 'long_drape' ? 1.54 : (bowStyle === 'double' ? 1.12 : 1.0);
    const tailWidthMult = bowStyle === 'long_drape' ? 0.90 : 1.0;
    for (let idx = 0; idx < 2; idx++) {
      const dir = idx === 0 ? -1 : 1;
      const sway1 = allowLiveMotion ? (Math.sin(tMove * 1.65 + dir * 0.55) * (bowStyle === 'long_drape' ? 0.085 : 0.064)) : 0;
      const sway2 = allowLiveMotion ? (Math.sin(tMove * 3.45 + dir * 1.45) * 0.044 + Math.cos(tMove * 2.25) * 0.016) : 0;
      const asymLen = bowStyle === 'long_drape' ? (dir > 0 ? tailLenMult * 1.08 : tailLenMult * 0.92) : tailLenMult;
      drawRibbonTail(ctx, {
        dir,
        bowS,
        lenMult: asymLen,
        widthMult: tailWidthMult,
        sway1,
        sway2,
        col,
        matId,
        tailStyle,
        sheenTint
      });
    }

    // 3. 3 种蝴蝶结造型（classic 经典双耳 / double 法式四耳双层 / long_drape 慵懒小单耳长飘）
    const earFlutter = allowLiveMotion ? Math.sin(tMove * 1.95) * 0.025 : 0;
    if (bowStyle === 'double') {
      // 后排大耳结（微上扬展开，层次豪华）
      for (const dir of [-1, 1]) {
        drawBowLoop(ctx, {
          dir, bowS, scaleX: 1.24, scaleY: 1.16,
          tilt: -0.24 + earFlutter * dir,
          col, matId, sheenTint, isBackLayer: true
        });
      }
      // 前排挺括小耳结（饱满前凸）
      for (const dir of [-1, 1]) {
        drawBowLoop(ctx, {
          dir, bowS, scaleX: 0.92, scaleY: 0.88,
          tilt: 0.14 + earFlutter * dir * 1.2,
          col, matId, sheenTint, isBackLayer: false
        });
      }
    } else if (bowStyle === 'long_drape') {
      // 慵懒长飘带：轻柔微垂小巧法式单耳，重心全留给优雅长飘尾
      for (const dir of [-1, 1]) {
        drawBowLoop(ctx, {
          dir, bowS, scaleX: dir > 0 ? 0.86 : 0.72, scaleY: 0.62,
          tilt: 0.24 + earFlutter * dir * 1.4,
          col, matId, sheenTint, isBackLayer: false
        });
      }
    } else {
      // classic 经典蝴蝶结
      for (const dir of [-1, 1]) {
        drawBowLoop(ctx, {
          dir, bowS, scaleX: 1.0, scaleY: 1.0,
          tilt: earFlutter * dir,
          col, matId, sheenTint, isBackLayer: false
        });
      }
    }

    // 4. 中心饱满绳结
    const kg = ctx.createRadialGradient(-bowS * 0.09, -bowS * 0.09, 1, 0, 0, bowS * 0.38);
    if (matId === 'velvet') {
      kg.addColorStop(0, col.hi);
      kg.addColorStop(0.35, col.base);
      kg.addColorStop(0.75, col.deep);
      kg.addColorStop(1, col.edge);
    } else {
      kg.addColorStop(0, col.hi);
      kg.addColorStop(0.55, col.base);
      kg.addColorStop(1, col.deep);
    }
    ctx.fillStyle = kg;
    ctx.strokeStyle = matId === 'organza' ? '#e8c468' : col.edge;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(0, bowS * 0.05, bowS * (matId === 'twine' ? 0.24 : 0.29), bowS * (matId === 'twine' ? 0.21 : 0.24), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (matId === 'twine') {
      ctx.save();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = col.hi;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-bowS * 0.14, -bowS * 0.02);
      ctx.lineTo(bowS * 0.14, bowS * 0.12);
      ctx.moveTo(-bowS * 0.12, bowS * 0.12);
      ctx.lineTo(bowS * 0.12, -bowS * 0.02);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.save();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = sheenTint;
      ctx.beginPath();
      ctx.ellipse(-bowS * 0.06, -bowS * 0.02, bowS * 0.10, bowS * 0.055, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  // =========================================================================
  // 9. 导出公共 API（window.ClayFloristCraft）
  // =========================================================================

  global.ClayFloristCraft = {
    WRAP_MATERIALS,
    WRAP_COLORS,
    WRAP_PATTERNS,
    LINER_COLORS,
    WRAP_EDGES,
    WRAP_PRESETS,
    WRAP_PRESET_LIST,
    DEFAULT_WRAP_CONFIG,

    RIBBON_MATERIALS,
    RIBBON_COLORS,
    RIBBON_BOWS,
    RIBBON_TAILS,
    DEFAULT_RIBBON_CONFIG,

    FLORIST_TOOLS,

    getWrapMaterial,
    getWrapColor,
    getWrapPattern,
    getLinerColor,
    getWrapEdge,
    getWrapPreset,
    normalizeWrapConfig,

    getRibbonMaterial,
    getRibbonColor,
    getRibbonBow,
    getRibbonTail,
    normalizeRibbonConfig,

    getFloristTool,
    getFlowerStemType,
    validateToolAction,

    drawCustomWrapBack,
    drawCustomWrapFront,
    drawCustomRibbon
  };
})(typeof window !== 'undefined' ? window : globalThis);
