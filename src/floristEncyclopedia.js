// src/floristEncyclopedia.js — 《多灵球的花店》精品花艺百科与外婆手作图鉴 (window.ClayFloristEncyclopedia)
// 四大实景交互章节：五维精品花材谱 / 包装纸材质与配色学 / 丝带面料与燕尾剪法 / 外婆的五把专职剪刀
// 严格零 OS Emoji，自包含作用域样式（.fe-root），单点事件委托，零全局污染。

(function (global) {
  'use strict';

  const STYLE_ID = 'clay-florist-encyclopedia-style';

  // 统一暖灯绘本配色（与 src/icons.js 及 style.css 严格同源）
  const PAL = {
    ink: '#5c3b21',
    inkDeep: '#3f2817',
    cream: '#fff6e4',
    parchment: '#f2dfc0',
    gold: '#f2be5c',
    honey: '#d9973b',
    sage: '#8db382',
    sageLt: '#c2dab8',
    clay: '#d9806e',
    rose: '#e5a0a6',
    seafoam: '#8dc7c0',
    aquaLt: '#cdece8',
    lavender: '#c5b4e3',
    wood: '#b57f4b',
    woodDk: '#8c5a2f',
    steel: '#cfd6dc',
    steelDk: '#8b97a2'
  };

  // ============ 1. 章节元数据 ============

  const CHAPTERS = [
    {
      id: 'flowers',
      order: 1,
      badge: '第一章',
      shortLabel: '五维花材谱',
      title: '五维精品花材谱',
      subtitle: '主花焦点 · 线状骨架 · 散状星雾 · 特色配叶 · 果材草穗',
      icon: 'flower'
    },
    {
      id: 'papers',
      order: 2,
      badge: '第二章',
      shortLabel: '纸材与配色',
      title: '包装纸材质与配色学',
      subtitle: '6 大精品花店包装纸手感、折边工艺与 4 套高阶配色公式',
      icon: 'wrap'
    },
    {
      id: 'ribbons',
      order: 3,
      badge: '第三章',
      shortLabel: '丝带与燕尾',
      title: '丝带面料与燕尾剪法',
      subtitle: '5 大织物垂坠气质、V 型燕尾剪法图解与 45° 防散丝秘诀',
      icon: 'ribbon'
    },
    {
      id: 'tools',
      order: 4,
      badge: '第四章',
      shortLabel: '五把专职剪',
      title: '外婆的五把专职剪刀',
      subtitle: '精品花店「专剪专用」黄金守则、养护禁忌与真实剪声试听',
      icon: 'shears'
    }
  ];

  // ============ 2. 第一章：五维花材架构与真实养护档案 ============

  const FLOWER_ROLES = [
    {
      id: 'focal',
      name: '主花 / 焦点花',
      en: 'Mass & Focal',
      ratio: '30%',
      accent: '#d9806e',
      bg: '#fdf0ec',
      desc: '花径饱满、色彩或形态最具存在感，决定整束花的视觉重心与气质基调。',
      examples: '玫瑰、芍药、绣球、白玉兰、山茶、洋牡丹、郁金香、非洲菊、向日葵'
    },
    {
      id: 'line',
      name: '线状花',
      en: 'Line Flowers',
      ratio: '20%',
      accent: '#7a9e6b',
      bg: '#eff6ec',
      desc: '茎秆修长或枝条飘逸，负责立起花束的不等边三角骨架、高度延伸与风动走势。',
      examples: '烟翠垂柳、薰衣草、雪柳（喷雪花）、飞燕草、紫罗兰、金鱼草'
    },
    {
      id: 'filler',
      name: '散状填充花',
      en: 'Filler Flowers',
      ratio: '20%',
      accent: '#b48fd4',
      bg: '#f5f0fb',
      desc: '一枝多头、花朵轻盈细碎，温柔填补主花之间的空隙，让花束显得蓬松透气。',
      examples: '柔波洋桔梗、晨光铃兰、满天星、洋甘菊、腊梅、小雏菊'
    },
    {
      id: 'foliage',
      name: '特色配叶',
      en: 'Foliage',
      ratio: '20%',
      accent: '#5d8764',
      bg: '#edf4ee',
      desc: '奠定花束的色调呼吸感与高级雾绿底色，托起花头并自然遮掩交错茎脚。',
      examples: '银叶尤加利、金秋银杏、雪松、铁线蕨、龟背叶、琴叶榕'
    },
    {
      id: 'fruit',
      name: '果材与草穗',
      en: 'Fruits & Plumes',
      ratio: '10%',
      accent: '#d4943a',
      bg: '#fcf4e4',
      desc: '饱满浆果与绒感禾穗自带季节颗粒感与自然野趣，寥寥两枝便能点亮整束格调。',
      examples: '北美冬青、雪果、火龙珠、蒲苇芦苇穗、兔尾草、黄金麦穗'
    }
  ];

  // 与 ClayFloristCraft.getFlowerStemType 保持 100% 一致的枝干归类与五维花型映射
  const THORNY_IDS = new Set([
    'rose', 'fairy_kiss', 'lychee_rose', 'cappuccino_rose', 'ice_blue_rose',
    'juliet_rose', 'ecuador_rose', 'spray_rose', 'red_rose'
  ]);

  const WOODY_IDS = new Set([
    'magnolia', 'willow', 'ginkgo', 'camellia', 'eucalyptus',
    'winterberry', 'spiraea', 'sunflower', 'hydrangea_woody', 'olive', 'pine'
  ]);

  const CURATED_ROLE_MAP = {
    // 主花 / 焦点花
    magnolia: 'focal',
    rose: 'focal',
    hydrangea: 'focal',
    camellia: 'focal',
    gerbera: 'focal',
    fairy_kiss: 'focal',
    lychee_rose: 'focal',
    cappuccino_rose: 'focal',
    ice_blue_rose: 'focal',
    peony: 'focal',
    tulip: 'focal',
    ranunculus: 'focal',
    sunflower: 'focal',
    iceland_poppy: 'focal',
    dahlia: 'focal',
    anemone: 'focal',
    calla: 'focal',
    protea: 'focal',
    // 线状花
    lavender: 'line',
    willow: 'line',
    spiraea: 'line',
    delphinium: 'line',
    snapdragon: 'line',
    stock: 'line',
    larkspur: 'line',
    forsythia: 'line',
    // 散状填充花
    lily: 'filler',
    lisianthus: 'filler',
    babys_breath: 'filler',
    gypsophila: 'filler',
    chamomile: 'filler',
    lace_flower: 'filler',
    waxflower: 'filler',
    astilbe: 'filler',
    daisy: 'filler',
    forget_me_not: 'filler',
    // 特色配叶
    eucalyptus: 'foliage',
    ginkgo: 'foliage',
    fern: 'foliage',
    ruscus: 'foliage',
    olive: 'foliage',
    dusty_miller: 'foliage',
    monstera: 'foliage',
    // 果材与草穗
    winterberry: 'fruit',
    craspedia: 'fruit',
    fountain_grass: 'fruit',
    hypericum: 'fruit',
    pampas: 'fruit',
    bunny_tail: 'fruit',
    wheat: 'fruit',
    reed: 'fruit',
    snowberry: 'fruit',
    cotton: 'fruit'
  };

  // 每种花材的真实世界花艺养护心法
  const CURATED_CARE_TIPS = {
    magnolia: {
      careBadge: '十字破口',
      tip: '木本枝条须用重型枝剪修短，再于切口轻劈十字裂口助导管吸水。'
    },
    rose: {
      careBadge: '去刺防烂水',
      tip: '先以去刺钳顺茎刮净水线下刺叶，再 45° 斜剪根部，换水更清澈耐放。'
    },
    hydrangea: {
      careBadge: '深水醒花',
      tip: '绣球极喜水，斜剪后可轻刮茎底白髓并深水养护，花瓣可轻喷细雾。'
    },
    lavender: {
      careBadge: '45°斜剪',
      tip: '水位宜浅，摘净下部细叶防发黄；自然风干后亦能留存淡雅草木香。'
    },
    willow: {
      careBadge: '木本破口',
      tip: '柔韧垂枝用木本枝剪利落截断并十字破口，顺弧度留白展现流动感。'
    },
    camellia: {
      careBadge: '木本斜剪',
      tip: '山茶枝干偏硬，用重型枝剪避免崩刃；远离暖风直吹可减少落瓣。'
    },
    ginkgo: {
      careBadge: '木本破口',
      tip: '木质小枝须重型枝剪修整，切口十字劈开能令金黄折扇叶更挺括。'
    },
    lily: {
      careBadge: '45°斜剪',
      tip: '柔嫩草茎用坂源花剪轻柔 45° 斜剪，浅水插养并避开直射强光。'
    },
    gerbera: {
      careBadge: '浅水斜剪',
      tip: '非洲菊花茎带细绒易泡软，水深 3–5 厘米即可，每次换水斜剪 1 厘米。'
    },
    fairy_kiss: {
      careBadge: '去刺理叶',
      tip: '刮净水线下芒刺与残叶防细菌臭水，外层保护瓣待交付前再轻柔剥除。'
    },
    lychee_rose: {
      careBadge: '去刺醒花',
      tip: '去刺理叶后 45° 斜剪深水醒花 2 小时，重瓣荔枝香会在暖灯下层层舒展。'
    },
    cappuccino_rose: {
      careBadge: '去刺防烂水',
      tip: '复古焦糖玫瑰须彻底清净水下叶刺，斜剪导管令奶咖色花瓣更持久挺拔。'
    },
    ice_blue_rose: {
      careBadge: '去刺控湿',
      tip: '去刺后 45° 斜剪入冷水，花头避免直接喷水以保持冰蓝通透质感。'
    },
    peony: {
      careBadge: '45°斜剪',
      tip: '花苞表面若有自然蜜露，可用微湿棉片轻拭花萼助其舒展绽放。'
    },
    tulip: {
      careBadge: '浅水留余量',
      tip: '郁金香具向光伸长习性，插花时可略低 2 厘米并浅水养，次日曲线更曼妙。'
    },
    ranunculus: {
      careBadge: '中空轻剪',
      tip: '洋牡丹花茎柔脆中空，用锋利坂源花剪利落 45° 斜剪，浅水防茎腐。'
    },
    lisianthus: {
      careBadge: '45°斜剪',
      tip: '洋桔梗分支优雅，摘除过密水下侧叶并 45° 斜剪，轻松维持 10 天鲜活。'
    },
    eucalyptus: {
      careBadge: '木本破口',
      tip: '硬木茎用重型枝剪截短并十字破口，清冷果香能令整束花持久清新。'
    },
    winterberry: {
      careBadge: '木本破口',
      tip: '北美冬青为木质果枝，重型枝剪修型并十字破口，红果观果期可达数周。'
    },
    spiraea: {
      careBadge: '木本十字口',
      tip: '雪柳枝条细韧带木质芯，须用木本枝剪斜截后劈口，令串串碎白花更水灵。'
    },
    sunflower: {
      careBadge: '粗杆枝剪',
      tip: '向日葵茎杆粗壮纤维厚，宜用木本枝剪斜切并摘去水下大叶防浊水。'
    },
    babys_breath: {
      careBadge: '45°斜剪',
      tip: '草本细枝用坂源花剪轻修分叉，浅水插养亦是绝佳的天然风干花材。'
    },
    chamomile: {
      careBadge: '去下叶斜剪',
      tip: '小洋甘菊细叶极易泡烂，务须将水线下羽叶清理干净再 45° 斜剪。'
    },
    pampas: {
      careBadge: '干材免水',
      tip: '芦苇草穗可斜剪定长后直接搭配手捧花束，轻抖即可令绒穗蓬松如云。'
    },
    delphinium: {
      careBadge: '45°斜剪',
      tip: '飞燕草高挑线状花茎忌重压，45° 斜剪后插于高口花器更显挺拔修长。'
    },
    iceland_poppy: {
      careBadge: '烫根封浆',
      tip: '冰岛虞美人折茎会渗乳汁，45° 斜剪后轻烫茎底数秒锁浆，花瓣更舒展挺括。'
    },
    lace_flower: {
      careBadge: '45°斜剪',
      tip: '象牙白蕾丝伞序轻柔爱净水，理净水下碎叶后 45° 斜剪，瞬间增添仙气空气感。'
    },
    craspedia: {
      careBadge: '干鲜两宜',
      tip: '暖阳黄金球浅水斜剪可赏明黄质感，自然风干后亦能作不褪色的暖调果材点缀。'
    },
    fountain_grass: {
      careBadge: '轻抖蓬松',
      tip: '柔雾喷泉草斜剪定长后轻抖舒展绒穗，浅水或干配皆能赋予花束晚风流动感。'
    }
  };

  // ============ 3. 第二章：6 大包装纸材质 & 4 套经典配色公式 ============

  const PAPER_CATALOG = [
    {
      id: 'ouya',
      name: '雾面欧雅纸',
      en: 'Ouya Matte Film',
      tags: ['防水挺括', '双面撞色', '韩式首选'],
      summary: '精品花店出镜率第一的防水哑光高分子纸。纸身挺括自带骨感，不怕保水棉浸湿软塌，正反双色折叠即可展现利落韩式高级层次。',
      tip: '将方纸错角斜折露出背面撞色边，围绕花束外廓错落包叠 3–5 张最显立体。',
      palette: ['#f3ebe0', '#e3d3be', '#c9a675']
    },
    {
      id: 'tissue',
      name: '柔皱雪梨纸',
      en: 'Translucent Tissue Paper',
      tags: ['云雾半透', '空气内衬', '柔化边界'],
      summary: '轻薄如晨雾的半透明薄纸，单独支撑力弱，却是花艺师最离不开的「呼吸内衬」——轻轻揉松塞在花颈内侧，瞬间柔化主花与外纸的生硬交界。',
      tip: '先在掌心自然捏出细密空气褶皱再轻抚展开，能撑出饱满云朵蓬松感。',
      palette: ['#fffcf7', '#f6e7e9', '#dfbcc2']
    },
    {
      id: 'kraft',
      name: '复古牛皮纸',
      en: 'Vintage Kraft Paper',
      tags: ['原浆纤维', '立体折骨', '森系自然'],
      summary: '未漂白原浆木纤维压制，表面可见温润细微植物斑点，折痕干净有力，天生自带田园手作温度与旧时光滤镜。',
      tip: '搭配奶白雪梨纸做内衬与天然麻绳束腰，既有挺阔轮廓又不失温柔层次。',
      palette: ['#c89b6e', '#a9794c', '#7a522e']
    },
    {
      id: 'newspaper',
      name: '法式英文报',
      en: 'French Vintage Newsprint',
      tags: ['铜版排印', '复古文艺', '街角花集'],
      summary: '暖米色做旧纸面印有古典外文专栏与植物版画线框，轻松还原巴黎左岸旧书店与清晨鲜花市集的松弛随性氛围。',
      tip: '避免过分对称的工整折法，稍微倾斜纸角、露出边栏插画字样更有法式味道。',
      palette: ['#f4ead4', '#decba8', '#7d684f']
    },
    {
      id: 'linen',
      name: '日杂棉麻纸',
      en: 'Japanese Linen Paper',
      tags: ['经纬布纹', '低饱和温柔', '侘寂雅致'],
      summary: '揉入天然麻纤维与细密十字经纬肌理，兼具纸张的定型挺度与棉麻织物的温和触感，在暖灯下呈现细腻漫反射哑光。',
      tip: '特别适合配白玉兰、烟翠垂柳、洋桔梗等清雅花材，搭配香槟金或雾绿缎带。',
      palette: ['#cdd7c6', '#a4b59d', '#6e8368']
    },
    {
      id: 'fishtail',
      name: '梦幻鱼尾纱',
      en: 'Fishtail Gauze Mesh',
      tags: ['菱格网纱', '珍珠波边', '仙气蓬松'],
      summary: '轻盈半透菱格纱网配自带微卷定型的珍珠滚边，单层轻透若羽翼，层叠抓皱后如人鱼尾摆般浪漫灵动，深受告白花束喜爱。',
      tip: '沿花束腰部向两侧轻拉抓出波浪褶皱，与雾面欧雅纸里外叠用既仙又有骨。',
      palette: ['#f9eef2', '#e9cad5', '#c89ab0']
    }
  ];

  const COLOR_FORMULAS = [
    {
      id: 'morandi',
      name: '莫兰迪同色系',
      en: 'Morandi Tone-on-Tone',
      mood: '静谧高级 · 温柔耐看',
      desc: '统一降低饱和度，用邻近灰调渐变拉开层次，绝不抢夺花瓣本身的细腻光泽。',
      swatches: [
        { label: '雾灰欧雅', hex: '#e5e2dc' },
        { label: '雾绿内衬', hex: '#c8d7c7' },
        { label: '烟灰豆沙', hex: '#d8a5ad' },
        { label: '淡紫绣球', hex: '#b9b4e3' }
      ]
    },
    {
      id: 'caramel',
      name: '法式焦糖撞色',
      en: 'French Caramel Contrast',
      mood: '秋日电影 · 醇厚复古',
      desc: '以焦糖拿铁与奶杏铺底，衬托蜜桃、奶黄与酒红丝带的浓郁油画光影对比。',
      swatches: [
        { label: '焦糖外纸', hex: '#b67a4e' },
        { label: '奶杏雪梨', hex: '#f5e6cf' },
        { label: '落日蜜桃', hex: '#f08f5f' },
        { label: '酒红丝绒', hex: '#7f2e3a' }
      ]
    },
    {
      id: 'noir',
      name: '暗黑墨黑高级感',
      en: 'Midnight Noir Couture',
      mood: '高定聚光 · 极简气场',
      desc: '墨黑欧雅纸犹如画廊暗幕，瞬间提亮奶白、冰蓝或正红主花，点缀鎏金边更显华贵。',
      swatches: [
        { label: '法式墨黑', hex: '#2e2928' },
        { label: '香槟烫金', hex: '#d9b25f' },
        { label: '奶白主花', hex: '#f7f1e3' },
        { label: '暖金缎带', hex: '#cfa04e' }
      ]
    },
    {
      id: 'woodland',
      name: '森系牛皮 + 雪梨内衬',
      en: 'Woodland Kraft & Tissue',
      mood: '自然呼吸 · 治愈手作',
      desc: '外层牛皮纸硬挺粗犷、内层雪梨纸柔软朦胧，刚柔质地反差最显清新治愈。',
      swatches: [
        { label: '复古牛皮', hex: '#b9895b' },
        { label: '云雾雪梨', hex: '#fbf4e6' },
        { label: '雾绿尤加利', hex: '#8aa892' },
        { label: '天然麻绳', hex: '#a68559' }
      ]
    }
  ];

  const WRAP_EDGE_NOTES = [
    { id: 'classic', name: '经典韩式多瓣折边', desc: '层次分明、花冠外廓舒展大方，百搭所有花束。' },
    { id: 'scallop', name: '法式柔波花瓣边', desc: '长刃纸剪修出柔和圆弧波边，令少女感与浪漫度倍增。' },
    { id: 'pointed', name: '复古尖角信封边', desc: '利落三角尖峰收束如火漆信封，最配英文报与墨黑高定风。' }
  ];

  // ============ 4. 第三章：5 大丝带面料与燕尾剪法 ============

  const RIBBON_CATALOG = [
    {
      id: 'silk',
      name: '哑光真丝缎带',
      en: 'Matte Silk Satin',
      feel: '柔润微光 · 顺滑垂坠',
      bestBow: '经典蝴蝶结 / 法式双层结',
      desc: '剔除了廉价涤纶的刺眼反光，仅留温润珍珠柔泽；系结挺括又不僵硬，是最稳妥的精品花店常备丝带。',
      color: '#e5a0a6',
      hi: '#f9d8dc',
      deep: '#b26871'
    },
    {
      id: 'velvet',
      name: '复古丝绒带',
      en: 'Vintage Velvet',
      feel: '丰厚绒感 · 油画沉静',
      bestBow: '经典蝴蝶结 / 慵懒长飘带',
      desc: '细密短绒吸收余光，呈现深邃浓郁的复古质地；系结时留意绒面统一朝外，秋冬、焦糖与墨黑花束灵魂绝配。',
      color: '#8f3b49',
      hi: '#be6a78',
      deep: '#561c26'
    },
    {
      id: 'chiffon',
      name: '手撕毛边雪纺',
      en: 'Hand-Torn Chiffon',
      feel: '轻盈飘逸 · 自然须边',
      bestBow: '慵懒长飘带',
      desc: '半透轻纱顺织纹手工撕出柔软细密毛边，微风拂过即轻轻飘荡，赋予自然花园风花束油画般的呼吸感。',
      color: '#d9c5e6',
      hi: '#f2e8f8',
      deep: '#9f86b2'
    },
    {
      id: 'organza',
      name: '半透欧根纱',
      en: 'Sheer Organza',
      feel: '清透定型 · 仙气光晕',
      bestBow: '法式双层结',
      desc: '薄如蝉翼却自带细韧筋骨，叠打双层法式结能撑起蓬松立体花翼，阳光穿透时泛出淡淡珍珠虹光。',
      color: '#cde4df',
      hi: '#eefaf7',
      deep: '#82aba2'
    },
    {
      id: 'twine',
      name: '天然麻绳',
      en: 'Natural Jute Twine',
      feel: '双股捻合 · 田园质朴',
      bestBow: '素净小活结 / 多圈缠绕',
      desc: '原生态黄麻纤维双股绞捻而成，于花腰稳稳多绕三至四圈再系一枚利落小活结，与复古牛皮纸浑然天成。',
      color: '#b89464',
      hi: '#dfc297',
      deep: '#7d5d36'
    }
  ];

  // ============ 5. 第四章：外婆的五把专职剪刀（含 Grandma Notes 速查数据） ============

  const TOOLS_DATA = [
    {
      id: 'floral_shears',
      name: '坂源斜口花剪',
      shortName: '斜口花剪',
      en: 'Sakagen Floral Shears',
      badge: '草本柔茎专剪',
      targetLabel: '玫瑰切根 · 郁金香 · 芍药 · 绣球 · 洋桔梗',
      technique: '45° 斜剪吸水',
      rule: '以 45° 斜角干脆一刀剪断草本花茎，大幅拓宽维管束吸水断面，并防止茎底紧贴瓶底堵住水路。',
      forbid: '绝不可拿去硬啃粗壮木本硬枝！薄刃碳钢遇硬木极易卷刃或崩缺。',
      grandmaNote: '坂源花剪刃薄如柳叶，专爱温柔的草本鲜茎；遇到木本硬枝可要换重型枝剪呀。',
      careTip: '45°斜剪吸水，草本鲜花保鲜第一步',
      mismatchHint: '修剪草本柔茎时，请换上「坂源斜口花剪」利落 45° 斜剪哦。',
      soundMethod: 'playScissorsSnip',
      soundSource: 'ClayAudio',
      soundLabel: '试听花剪清脆咔嚓'
    },
    {
      id: 'woody_shears',
      name: '重型木本枝剪',
      shortName: '木本枝剪',
      en: 'Heavy Woody Secateurs',
      badge: '木本硬枝专剪',
      targetLabel: '白玉兰 · 垂柳 · 银杏 · 山茶 · 尤加利 · 冬青 · 雪柳 · 向日葵',
      technique: '十字破口促吸水',
      rule: '弧形厚钢弯刃轻松咬断木质枝条，剪完再于茎底纵向轻劈 1–2 厘米十字裂口，令木质导管大口喝水、花期翻倍。',
      forbid: '切勿拿去裁剪包装纸或丝带，粗壮弯刃会压皱咬烂纸布纤维。',
      grandmaNote: '玉兰、银杏、垂柳这类木本硬枝筋骨足，用重型枝剪配十字破口才不伤剪刀又好吸水。',
      careTip: '重型枝剪防崩刃，茎底十字破口更耐养',
      mismatchHint: '木本硬枝或粗壮花杆，要请出「重型木本枝剪」才不会崩坏薄刃哦。',
      soundMethod: 'playWoodySnap',
      soundSource: 'ClayAudioDirector',
      soundLabel: '试听木枝厚实脆断'
    },
    {
      id: 'thorn_stripper',
      name: '玫瑰去刺钳',
      shortName: '玫瑰去刺钳',
      en: 'Rose Thorn Stripper',
      badge: '除刺理叶专用',
      targetLabel: '奶油粉玫瑰 · 仙子之吻 · 荔枝玫瑰 · 卡布奇诺 · 碎冰蓝',
      technique: '顺茎向下除刺去下叶',
      rule: '轻合弧形去刺槽，沿玫瑰花茎自上而下利落一捋，一次性弹落水线下芒刺与杂叶，既保护双手，更杜绝叶片泡水腐败发臭。',
      forbid: '下压力道宜柔顺贴合，切忌用力死夹剥破整层绿色茎皮伤及吸水导管。',
      grandmaNote: '玫瑰的刺和泡在水里的叶子最容易让瓶水变浑发臭，先用去刺钳顺茎轻捋干净吧。',
      careTip: '除刺去下叶，守住瓶水清澈不发臭',
      mismatchHint: '带刺玫瑰理茎除刺，用「玫瑰去刺钳」顺着花茎往下一捋最顺手啦。',
      soundMethod: 'playThornStrip',
      soundSource: 'ClayAudioDirector',
      soundLabel: '试听玫瑰顺茎刮刺'
    },
    {
      id: 'paper_scissors',
      name: '长刃包装纸剪',
      shortName: '长刃纸剪',
      en: 'Long-Blade Paper Scissors',
      badge: '裁纸修边专用',
      targetLabel: '欧雅纸 · 雪梨纸 · 牛皮纸 · 英文报 · 棉麻纸 · 鱼尾纱',
      technique: '长刃顺滑推剪修边',
      rule: '细长平直刀刃一次推进即可裁出笔直折边或柔美波浪花瓣边，轻松塑造花束挺阔外廓。',
      forbid: '绝对不可沾染鲜花茎汁与水汽！酸性花汁会迅速腐蚀长刃并留渍弄脏浅色包装纸。',
      grandmaNote: '纸剪最怕花汁和水汽，一旦生锈或粘胶，雪白的欧雅纸和雪梨纸可就会沾花啦。',
      careTip: '专剪干燥包装纸，绝不触碰鲜花茎汁',
      mismatchHint: '修剪包装纸花壳边口，一定要用干燥锋利的「长刃包装纸剪」呀。',
      soundMethod: 'playPaperCut',
      soundSource: 'ClayAudioDirector',
      soundLabel: '试听长刃干爽裁纸'
    },
    {
      id: 'ribbon_shears',
      name: '鹤形丝带布剪',
      shortName: '丝带布剪',
      en: 'Crane Ribbon Shears',
      badge: '丝带燕尾专用',
      targetLabel: '真丝缎带 · 复古丝绒 · 雪纺 · 欧根纱 · 天然麻绳',
      technique: 'V 型燕尾 & 45° 斜切',
      rule: '精磨细尖布刃专用于软质织物，轻轻一合就能裁出如镜面般利落的 V 型燕尾口与 45° 斜角，丝带垂坠绝不拉丝。',
      forbid: '万万不可剪纸！纸张含细微矿物填料与粗纤维，哪怕只剪一次纸也会磨钝微观刃口，往后剪丝带必起毛边！',
      grandmaNote: '外婆的鹤形小布剪只准亲吻丝带与锦缎——拿去剪过一次纸，丝带尾端就再也剪不出利落燕尾了。',
      careTip: '专剪丝带织物，绝不剪纸以防起毛边',
      mismatchHint: '修剪丝带燕尾与斜角，请捧起最精致的「鹤形丝带布剪」哦。',
      soundMethod: 'playRibbonSnip',
      soundSource: 'ClayAudioDirector',
      soundLabel: '试听丝带轻柔剪布'
    }
  ];

  // ============ 6. 扁平双色绘本 SVG 插图库（零 OS Emoji） ============

  function getIconSvg(name, extraClass) {
    if (global.ClayIcons && typeof global.ClayIcons.get === 'function') {
      return global.ClayIcons.get(name, extraClass || '');
    }
    const cls = extraClass ? `clay-ic ${extraClass}` : 'clay-ic';
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="${PAL.gold}" stroke="${PAL.ink}" stroke-width="1.75"/></svg>`;
  }

  // 五把专职工具的精雕扁平双色 SVG 插图 (88x88)
  function getToolIllustration(toolId) {
    const I = PAL.ink;
    switch (toolId) {
      case 'floral_shears':
        // 坂源斜口花剪：标志性日系宽圆环釉色手柄 + 宽口利落斜钢刃 + 黄铜铆钉
        return `<svg class="fe-tool-svg" viewBox="0 0 88 88" fill="none" aria-hidden="true" focusable="false">
          <circle cx="44" cy="44" r="38" fill="#fbf0d9" stroke="#e4c89b" stroke-width="1.4"/>
          <path d="M40 43 L28 16 C31 14 36 16 40 23 L47 41 Z" fill="${PAL.steel}" stroke="${I}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M48 43 L60 16 C57 14 52 16 48 23 L41 41 Z" fill="#eef2f5" stroke="${I}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M35 24 L42 38" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" opacity="0.75"/>
          <path d="M41 45 C33 50 23 57 22 66 C21.5 72 28 75 34 72 C39 69.5 41 61 43 51" fill="none" stroke="${PAL.clay}" stroke-width="6.5" stroke-linecap="round"/>
          <path d="M41 45 C33 50 23 57 22 66 C21.5 72 28 75 34 72 C39 69.5 41 61 43 51" fill="none" stroke="${I}" stroke-width="2" stroke-linecap="round"/>
          <path d="M47 45 C55 50 65 57 66 66 C66.5 72 60 75 54 72 C49 69.5 47 61 45 51" fill="none" stroke="${PAL.clay}" stroke-width="6.5" stroke-linecap="round"/>
          <path d="M47 45 C55 50 65 57 66 66 C66.5 72 60 75 54 72 C49 69.5 47 61 45 51" fill="none" stroke="${I}" stroke-width="2" stroke-linecap="round"/>
          <circle cx="44" cy="43" r="4.2" fill="${PAL.gold}" stroke="${I}" stroke-width="1.8"/>
          <circle cx="44" cy="43" r="1.4" fill="${I}"/>
          <path d="M62 24 L69 17 M62 24 L70 24" stroke="${PAL.sage}" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M66 20 A5 5 0 0 1 67 24" stroke="${PAL.honey}" stroke-width="1.5" fill="none"/>
        </svg>`;

      case 'woody_shears':
        // 重型木本枝剪：厚实弯月钢口 + 核桃木/鼠尾草人体工学长柄 + 中央螺旋回位弹簧
        return `<svg class="fe-tool-svg" viewBox="0 0 88 88" fill="none" aria-hidden="true" focusable="false">
          <circle cx="44" cy="44" r="38" fill="#f1f4e8" stroke="#c7d6bc" stroke-width="1.4"/>
          <path d="M39 40 C27 32 25 20 35 14 C38 19 42 25 49 36 Z" fill="${PAL.steelDk}" stroke="${I}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M48 40 C58 29 59 18 46 13 C48 21 44 28 38 38 Z" fill="#e8edf1" stroke="${I}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M41 44 C31 53 26 62 24 72 C24 75 28 76 31 74 C36 66 40 57 44 48 Z" fill="${PAL.wood}" stroke="${I}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M47 44 C57 53 62 62 64 72 C64 75 60 76 57 74 C52 66 48 57 44 48 Z" fill="${PAL.sage}" stroke="${I}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M38 56 L50 58 M37 61 L51 63 M36 66 L52 68" stroke="${PAL.honey}" stroke-width="2.1" stroke-linecap="round"/>
          <circle cx="44" cy="41" r="4.6" fill="${PAL.gold}" stroke="${I}" stroke-width="1.9"/>
          <circle cx="44" cy="41" r="1.6" fill="${I}"/>
          <circle cx="67" cy="24" r="6.5" fill="${PAL.parchment}" stroke="${I}" stroke-width="1.6"/>
          <path d="M67 19.5 V28.5 M62.5 24 H71.5" stroke="${PAL.woodDk}" stroke-width="1.8" stroke-linecap="round"/>
        </svg>`;

      case 'thorn_stripper':
        // 玫瑰去刺钳：经典双弧形半圆刮槽 + 弹性防滑手柄 + 玫瑰刺剥落示意
        return `<svg class="fe-tool-svg" viewBox="0 0 88 88" fill="none" aria-hidden="true" focusable="false">
          <circle cx="44" cy="44" r="38" fill="#faeeef" stroke="#e4c2c7" stroke-width="1.4"/>
          <path d="M22 18 L22 70" stroke="${PAL.sage}" stroke-width="4" stroke-linecap="round"/>
          <path d="M22 18 L22 70" stroke="${I}" stroke-width="1.4" stroke-linecap="round"/>
          <path d="M20 26 L14 23 L20 30 Z M24 58 L30 55 L24 62 Z" fill="${PAL.clay}" stroke="${I}" stroke-width="1.1" stroke-linejoin="round"/>
          <path d="M35 30 C28 33 28 45 35 48 L43 44 C38 42 38 36 43 34 Z" fill="${PAL.steel}" stroke="${I}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M43 34 L69 27 C72 26.5 74 30 71 32 L45 40 Z" fill="${PAL.rose}" stroke="${I}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M43 44 L69 53 C72 54 73 50 70 48 L45 40 Z" fill="${PAL.clay}" stroke="${I}" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="45" cy="40" r="3.6" fill="${PAL.gold}" stroke="${I}" stroke-width="1.7"/>
          <path d="M55 35 C58 38 58 42 55 45" stroke="${I}" stroke-width="1.6" stroke-linecap="round"/>
          <path d="M22 44 L22 65" stroke="${PAL.honey}" stroke-width="1.6" stroke-dasharray="3 3" stroke-linecap="round"/>
          <path d="M18.5 61 L22 66.5 L25.5 61" stroke="${PAL.honey}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`;

      case 'paper_scissors':
        // 长刃包装纸剪：修长笔直精钢剪刃 + 大小非对称暖金指环 + 纸边裁线
        return `<svg class="fe-tool-svg" viewBox="0 0 88 88" fill="none" aria-hidden="true" focusable="false">
          <circle cx="44" cy="44" r="38" fill="#fdf5e3" stroke="#e4cca0" stroke-width="1.4"/>
          <path d="M18 22 H40 L34 38 H18 Z" fill="${PAL.cream}" stroke="${I}" stroke-width="1.5" stroke-linejoin="round"/>
          <path d="M22 27 H33 M22 32 H30" stroke="${PAL.wood}" stroke-width="1.2" stroke-linecap="round" opacity="0.65"/>
          <path d="M51 45 L24 14 L29 12 L55 41 Z" fill="#eef3f6" stroke="${I}" stroke-width="1.9" stroke-linejoin="round"/>
          <path d="M48 47 L18 24 L21 19 L52 42 Z" fill="${PAL.steel}" stroke="${I}" stroke-width="1.9" stroke-linejoin="round"/>
          <ellipse cx="64" cy="54" rx="7.5" ry="6" transform="rotate(-24 64 54)" fill="${PAL.gold}" stroke="${I}" stroke-width="2"/>
          <ellipse cx="64" cy="54" rx="3.8" ry="2.8" transform="rotate(-24 64 54)" fill="#fdf5e3" stroke="${I}" stroke-width="1.5"/>
          <ellipse cx="52" cy="67" rx="10" ry="6.2" transform="rotate(-24 52 67)" fill="${PAL.honey}" stroke="${I}" stroke-width="2"/>
          <ellipse cx="52" cy="67" rx="6" ry="3.2" transform="rotate(-24 52 67)" fill="#fdf5e3" stroke="${I}" stroke-width="1.5"/>
          <circle cx="48" cy="44" r="3.2" fill="${PAL.gold}" stroke="${I}" stroke-width="1.6"/>
        </svg>`;

      case 'ribbon_shears':
      default:
        // 鹤形丝带布剪：古典鎏金仙鹤羽翼手柄 + 纤细鹤喙尖钢刃 + 丝带燕尾剪影
        return `<svg class="fe-tool-svg" viewBox="0 0 88 88" fill="none" aria-hidden="true" focusable="false">
          <circle cx="44" cy="44" r="38" fill="#f6effa" stroke="#d8c6e8" stroke-width="1.4"/>
          <path d="M16 17 H30 V35 L23 28 L16 35 Z" fill="${PAL.rose}" stroke="${I}" stroke-width="1.5" stroke-linejoin="round"/>
          <path d="M45 43 L24 14 L27 13 L49 39 Z" fill="#f2f6f9" stroke="${I}" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M44 45 L18 23 L20 20 L48 41 Z" fill="${PAL.steel}" stroke="${I}" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M47 41 C52 43 56 48 54 55 C50 53 45 49 44 44 Z" fill="${PAL.gold}" stroke="${I}" stroke-width="1.7" stroke-linejoin="round"/>
          <path d="M49 45 C52 47 53 50 52 52" stroke="${I}" stroke-width="1.2" stroke-linecap="round"/>
          <circle cx="64" cy="54" r="7.5" fill="${PAL.gold}" stroke="${I}" stroke-width="2"/>
          <circle cx="64" cy="54" r="3.9" fill="#f6effa" stroke="${I}" stroke-width="1.5"/>
          <circle cx="51" cy="67" r="7.5" fill="${PAL.gold}" stroke="${I}" stroke-width="2"/>
          <circle cx="51" cy="67" r="3.9" fill="#f6effa" stroke="${I}" stroke-width="1.5"/>
          <circle cx="45" cy="42" r="2.8" fill="${PAL.cream}" stroke="${I}" stroke-width="1.5"/>
          <path d="M62 23 L64 27 L68 29 L64 31 L62 35 L60 31 L56 29 L60 27 Z" fill="${PAL.gold}" stroke="${I}" stroke-width="1.1" stroke-linejoin="round"/>
        </svg>`;
    }
  }

  // 6 大包装纸材质纹理小插图 SVG (68x56)
  function getPaperSwatchSvg(paper) {
    const I = PAL.ink;
    const c0 = paper.palette[0];
    const c1 = paper.palette[1];
    const c2 = paper.palette[2];
    switch (paper.id) {
      case 'ouya':
        return `<svg class="fe-mat-svg" viewBox="0 0 68 56" fill="none" aria-hidden="true">
          <rect x="6" y="7" width="44" height="40" rx="5" fill="${c1}" stroke="${I}" stroke-width="1.6"/>
          <path d="M18 11 L60 11 L60 49 L18 49 Z" fill="${c0}" stroke="${I}" stroke-width="1.6" stroke-linejoin="round"/>
          <path d="M18 11 L30 22 L18 22 Z" fill="${c2}" stroke="${I}" stroke-width="1.3" stroke-linejoin="round"/>
          <rect x="22" y="15" width="34" height="30" rx="2" fill="none" stroke="${c2}" stroke-width="1.2"/>
        </svg>`;
      case 'tissue':
        return `<svg class="fe-mat-svg" viewBox="0 0 68 56" fill="none" aria-hidden="true">
          <path d="M10 15 Q22 7 34 14 Q47 8 58 16 L54 46 Q41 51 31 44 Q19 50 11 43 Z" fill="${c1}" stroke="${I}" stroke-width="1.5" stroke-linejoin="round"/>
          <path d="M16 20 Q28 13 39 19 Q50 14 57 22 L53 43 Q41 47 31 41 Q21 46 14 39 Z" fill="${c0}" fill-opacity="0.86" stroke="${c2}" stroke-width="1.3"/>
          <path d="M24 22 Q29 31 24 39 M38 20 Q34 30 40 39 M48 23 Q45 31 49 38" stroke="${c2}" stroke-width="1.2" stroke-linecap="round"/>
        </svg>`;
      case 'kraft':
        return `<svg class="fe-mat-svg" viewBox="0 0 68 56" fill="none" aria-hidden="true">
          <polygon points="10,48 16,10 54,10 58,48" fill="${c0}" stroke="${I}" stroke-width="1.6" stroke-linejoin="round"/>
          <path d="M35 10 L32 48" stroke="${c2}" stroke-width="1.4" opacity="0.65"/>
          <circle cx="23" cy="20" r="1.2" fill="${c2}"/><circle cx="45" cy="18" r="1.1" fill="${c2}"/>
          <circle cx="27" cy="34" r="1.3" fill="${c2}"/><circle cx="48" cy="32" r="1.2" fill="${c2}"/>
          <circle cx="41" cy="41" r="1.1" fill="${c2}"/><circle cx="20" cy="41" r="1" fill="${c2}"/>
        </svg>`;
      case 'newspaper':
        return `<svg class="fe-mat-svg" viewBox="0 0 68 56" fill="none" aria-hidden="true">
          <rect x="9" y="8" width="50" height="40" rx="3" fill="${c0}" stroke="${I}" stroke-width="1.6"/>
          <path d="M15 15 H53" stroke="${I}" stroke-width="2" stroke-linecap="round"/>
          <path d="M15 21 H31 M15 26 H31 M15 31 H28 M15 36 H31 M15 41 H26" stroke="${c2}" stroke-width="1.3" stroke-linecap="round"/>
          <rect x="36" y="21" width="17" height="14" rx="1.5" fill="${c1}" stroke="${c2}" stroke-width="1.2"/>
          <path d="M44.5 24 C42 27 42 30 44.5 32 C47 30 47 27 44.5 24 Z" fill="${PAL.sage}" stroke="${I}" stroke-width="1"/>
          <path d="M36 40 H53" stroke="${c2}" stroke-width="1.3" stroke-linecap="round"/>
        </svg>`;
      case 'linen':
        return `<svg class="fe-mat-svg" viewBox="0 0 68 56" fill="none" aria-hidden="true">
          <rect x="9" y="8" width="50" height="40" rx="5" fill="${c0}" stroke="${I}" stroke-width="1.6"/>
          <path d="M14 16 H54 M14 24 H54 M14 32 H54 M14 40 H54" stroke="${c1}" stroke-width="1.25"/>
          <path d="M18 12 V44 M28 12 V44 M38 12 V44 M48 12 V44" stroke="${c2}" stroke-width="1.1" opacity="0.55"/>
        </svg>`;
      case 'fishtail':
      default:
        return `<svg class="fe-mat-svg" viewBox="0 0 68 56" fill="none" aria-hidden="true">
          <path d="M10 14 Q22 8 34 14 Q46 8 58 14 L56 44 Q45 49 34 44 Q23 49 12 44 Z" fill="${c0}" stroke="${I}" stroke-width="1.5"/>
          <path d="M18 15 L44 43 M30 13 L54 39 M14 26 L31 44 M50 15 L24 43 M38 13 L14 39 M54 26 L37 44" stroke="${c1}" stroke-width="1.15"/>
          <circle cx="14" cy="13" r="1.5" fill="#fff" stroke="${c2}" stroke-width="1"/>
          <circle cx="24" cy="11" r="1.5" fill="#fff" stroke="${c2}" stroke-width="1"/>
          <circle cx="34" cy="14" r="1.5" fill="#fff" stroke="${c2}" stroke-width="1"/>
          <circle cx="44" cy="11" r="1.5" fill="#fff" stroke="${c2}" stroke-width="1"/>
          <circle cx="54" cy="13" r="1.5" fill="#fff" stroke="${c2}" stroke-width="1"/>
        </svg>`;
    }
  }

  // 5 大丝带面料质感小插图 SVG (72x36)
  function getRibbonSwatchSvg(rib) {
    const I = PAL.ink;
    if (rib.id === 'twine') {
      return `<svg class="fe-rib-svg" viewBox="0 0 72 36" fill="none" aria-hidden="true">
        <path d="M6 18 C18 9 30 27 42 18 C54 9 60 23 66 17" stroke="${rib.color}" stroke-width="5.5" stroke-linecap="round"/>
        <path d="M6 18 C18 9 30 27 42 18 C54 9 60 23 66 17" stroke="${I}" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="4 4"/>
        <path d="M12 15 L16 20 M24 19 L28 14 M36 20 L40 15 M48 15 L52 20" stroke="${rib.deep}" stroke-width="1.3" stroke-linecap="round"/>
      </svg>`;
    }
    if (rib.id === 'chiffon') {
      return `<svg class="fe-rib-svg" viewBox="0 0 72 36" fill="none" aria-hidden="true">
        <path d="M8 10 Q24 6 40 11 Q54 15 64 10 L62 26 Q50 30 36 25 Q22 21 8 26 Z" fill="${rib.color}" fill-opacity="0.72" stroke="${I}" stroke-width="1.4"/>
        <path d="M12 10 L11 7 M20 9 L20 6 M30 9 L31 6 M42 11 L43 8 M54 12 L55 9" stroke="${rib.deep}" stroke-width="1" stroke-linecap="round"/>
        <path d="M14 25 L13 28 M26 24 L26 27 M38 25 L39 28 M50 27 L51 30" stroke="${rib.deep}" stroke-width="1" stroke-linecap="round"/>
      </svg>`;
    }
    if (rib.id === 'organza') {
      return `<svg class="fe-rib-svg" viewBox="0 0 72 36" fill="none" aria-hidden="true">
        <path d="M8 10 H64 L57 18 L64 26 H8 Z" fill="${rib.color}" fill-opacity="0.58" stroke="${rib.deep}" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M10 12.5 H61 M10 23.5 H61" stroke="${PAL.gold}" stroke-width="1.3" stroke-dasharray="2 2"/>
        <path d="M18 11 L30 25 M36 11 L48 25" stroke="#ffffff" stroke-width="2.2" opacity="0.72"/>
      </svg>`;
    }
    if (rib.id === 'velvet') {
      return `<svg class="fe-rib-svg" viewBox="0 0 72 36" fill="none" aria-hidden="true">
        <path d="M8 9 H64 L56 18 L64 27 H8 Z" fill="${rib.color}" stroke="${I}" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M11 12.5 H57" stroke="${rib.hi}" stroke-width="2.2" stroke-linecap="round" opacity="0.65"/>
        <path d="M11 23.5 H57" stroke="${rib.deep}" stroke-width="2.6" stroke-linecap="round" opacity="0.75"/>
      </svg>`;
    }
    // matte silk
    return `<svg class="fe-rib-svg" viewBox="0 0 72 36" fill="none" aria-hidden="true">
      <path d="M8 9 H64 L56 18 L64 27 H8 Z" fill="${rib.color}" stroke="${I}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M10 15 Q32 11 54 16" stroke="${rib.hi}" stroke-width="3" stroke-linecap="round" opacity="0.82"/>
      <path d="M10 23 H55" stroke="${rib.deep}" stroke-width="1.2" opacity="0.55"/>
    </svg>`;
  }

  // V 型燕尾剪法（Swallowtail Cut）+ 45° 斜切口实景 3 步分解图解 SVG
  function buildSwallowtailDiagramSvg() {
    const I = PAL.ink;
    return `<svg class="fe-diagram-svg" viewBox="0 0 540 176" fill="none" role="img" aria-label="V型燕尾剪法与45度斜角切口步骤图解">
      <defs>
        <linearGradient id="feRibGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#eab1b7"/>
          <stop offset="50%" stop-color="#f5ccd0"/>
          <stop offset="100%" stop-color="#dc939b"/>
        </linearGradient>
        <linearGradient id="feRibFoldGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#d58790"/>
          <stop offset="100%" stop-color="#edb5bc"/>
        </linearGradient>
      </defs>

      <!-- Step 1 Card -->
      <rect x="6" y="8" width="164" height="160" rx="14" fill="#fffaf0" stroke="#dfc193" stroke-width="1.4"/>
      <rect x="18" y="18" width="44" height="20" rx="10" fill="${PAL.gold}" stroke="${I}" stroke-width="1.2"/>
      <text x="40" y="32" text-anchor="middle" font-size="11" font-weight="700" fill="${PAL.inkDeep}">STEP 1</text>
      <text x="70" y="32" font-size="12" font-weight="700" fill="${PAL.inkDeep}">纵向对折丝带</text>

      <!-- Unfolded ribbon -> folded center line -->
      <rect x="60" y="48" width="56" height="74" rx="2" fill="url(#feRibGrad)" stroke="${I}" stroke-width="1.6"/>
      <line x1="88" y1="44" x2="88" y2="128" stroke="${PAL.clay}" stroke-width="1.6" stroke-dasharray="4 3"/>
      <path d="M52 84 C52 72 60 68 70 72" stroke="${I}" stroke-width="1.5" stroke-linecap="round" fill="none"/>
      <path d="M66 68 L72 72.5 L65.5 75.5" stroke="${I}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M124 84 C124 72 116 68 106 72" stroke="${I}" stroke-width="1.5" stroke-linecap="round" fill="none"/>
      <path d="M110 68 L104 72.5 L110.5 75.5" stroke="${I}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <text x="88" y="144" text-anchor="middle" font-size="10.5" fill="#785b42">沿红色中线左右对齐对折</text>
      <text x="88" y="158" text-anchor="middle" font-size="10" fill="#9a7957">折痕在左 · 开口边在右</text>

      <!-- Arrow 1 -> 2 -->
      <path d="M174 88 H186 M182 83 L187 88 L182 93" stroke="${PAL.honey}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>

      <!-- Step 2 Card -->
      <rect x="190" y="8" width="164" height="160" rx="14" fill="#fffaf0" stroke="#dfc193" stroke-width="1.4"/>
      <rect x="202" y="18" width="44" height="20" rx="10" fill="${PAL.gold}" stroke="${I}" stroke-width="1.2"/>
      <text x="224" y="32" text-anchor="middle" font-size="11" font-weight="700" fill="${PAL.inkDeep}">STEP 2</text>
      <text x="254" y="32" font-size="12" font-weight="700" fill="${PAL.inkDeep}">45° 斜向下裁</text>

      <!-- Folded ribbon strip: left = fold spine, right = open outer edges -->
      <rect x="242" y="48" width="32" height="76" rx="1.5" fill="url(#feRibFoldGrad)" stroke="${I}" stroke-width="1.6"/>
      <line x1="242" y1="46" x2="242" y2="126" stroke="${PAL.clay}" stroke-width="2.2"/>
      <text x="224" y="72" text-anchor="middle" font-size="9.5" font-weight="700" fill="${PAL.clay}">折痕</text>
      <text x="292" y="72" text-anchor="middle" font-size="9.5" fill="#785b42">开口边</text>

      <!-- Exact Swallowtail cut geometry: higher on fold spine (y=90) -> lower on open outer corner (y=122) -->
      <polygon points="242,90 274,122 242,124" fill="#f7e3cf" fill-opacity="0.72"/>
      <line x1="236" y1="84" x2="282" y2="128" stroke="${I}" stroke-width="1.9" stroke-dasharray="5 3"/>
      <!-- Mini crane scissor cue on cut line -->
      <circle cx="294" cy="108" r="5" fill="${PAL.gold}" stroke="${I}" stroke-width="1.4"/>
      <circle cx="305" cy="117" r="5" fill="${PAL.gold}" stroke="${I}" stroke-width="1.4"/>
      <path d="M291 104 L274 96 M301 113 L279 112" stroke="${I}" stroke-width="1.6" stroke-linecap="round"/>
      <text x="272" y="144" text-anchor="middle" font-size="10.5" fill="#785b42">从折痕中线高处斜剪至外角</text>
      <text x="272" y="158" text-anchor="middle" font-size="10" fill="#9a7957">布剪一刀利落剪断勿拉扯</text>

      <!-- Arrow 2 -> 3 -->
      <path d="M358 88 H370 M366 83 L371 88 L366 93" stroke="${PAL.honey}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>

      <!-- Step 3 Card -->
      <rect x="374" y="8" width="160" height="160" rx="14" fill="#fffaf0" stroke="#dfc193" stroke-width="1.4"/>
      <rect x="386" y="18" width="44" height="20" rx="10" fill="${PAL.sageLt}" stroke="${I}" stroke-width="1.2"/>
      <text x="408" y="32" text-anchor="middle" font-size="11" font-weight="700" fill="${PAL.inkDeep}">STEP 3</text>
      <text x="438" y="32" font-size="12" font-weight="700" fill="${PAL.inkDeep}">展开成品对比</text>

      <!-- Finished Swallowtail (left) -->
      <path d="M394 48 H442 V124 L418 96 L394 124 Z" fill="url(#feRibGrad)" stroke="${I}" stroke-width="1.6" stroke-linejoin="round"/>
      <text x="418" y="142" text-anchor="middle" font-size="10.5" font-weight="700" fill="${PAL.inkDeep}">V 型燕尾口</text>
      <text x="418" y="156" text-anchor="middle" font-size="9.5" fill="#8b6b49">古典对称优雅</text>

      <!-- Finished 45° Bias Cut (right) -->
      <path d="M466 48 H514 V124 L466 96 Z" fill="${PAL.sageLt}" stroke="${I}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M466 96 H488" stroke="${PAL.honey}" stroke-width="1.2" stroke-dasharray="3 2"/>
      <text x="490" y="142" text-anchor="middle" font-size="10.5" font-weight="700" fill="${PAL.inkDeep}">45° 斜切口</text>
      <text x="490" y="156" text-anchor="middle" font-size="9.5" fill="#8b6b49">修长垂坠防散丝</text>
    </svg>`;
  }

  // ============ 7. 动态读取花材数据与五维智能归类 ============

  function getFlowerStemType(flower) {
    if (global.ClayFloristCraft && typeof global.ClayFloristCraft.getFlowerStemType === 'function') {
      try {
        const res = global.ClayFloristCraft.getFlowerStemType(flower);
        if (res === 'thorny' || res === 'woody' || res === 'herb') return res;
      } catch (_) {}
    }
    if (!flower) return 'herb';
    if (flower.stemType === 'thorny' || flower.stemType === 'woody' || flower.stemType === 'herb') {
      return flower.stemType;
    }
    const id = String(flower.id || '').toLowerCase();
    const name = String(flower.name || '');
    if (THORNY_IDS.has(id) || id.includes('rose') || name.includes('玫瑰')) return 'thorny';
    if (WOODY_IDS.has(id)) return 'woody';
    return 'herb';
  }

  function classifyFlowerRole(flower) {
    if (!flower) return 'focal';
    const raw = String(flower.floristRole || flower.category || flower.fiveRole || flower.group || '').toLowerCase();
    if (raw) {
      if (raw === 'focal' || raw === 'mass' || raw === 'main') return 'focal';
      if (raw === 'line') return 'line';
      if (raw === 'filler' || raw === 'accent') return 'filler';
      if (raw === 'foliage' || raw === 'leaf' || raw === 'leaves') return 'foliage';
      if (raw === 'fruit' || raw === 'plume' || raw === 'berry' || raw === 'fruits') return 'fruit';
    }
    const id = String(flower.id || '').toLowerCase();
    if (CURATED_ROLE_MAP[id]) return CURATED_ROLE_MAP[id];

    // 兼容 shopData.js 经典 3 角色（main / line / accent）
    const legacy = String(flower.role || '').toLowerCase();
    if (legacy === 'line') return 'line';
    if (legacy === 'accent') return 'filler';
    return 'focal';
  }

  function getFlowerCareInfo(flower) {
    const id = String((flower && flower.id) || '').toLowerCase();
    const role = classifyFlowerRole(flower);
    const stemType = getFlowerStemType(flower);
    const curated = CURATED_CARE_TIPS[id];

    const stemMeta = stemType === 'thorny'
      ? { stemLabel: '带刺玫瑰', stemClass: 'stem-thorny', recommendedToolId: 'thorn_stripper', toolLabel: '玫瑰去刺钳 + 斜口剪' }
      : stemType === 'woody'
        ? { stemLabel: '木本硬枝', stemClass: 'stem-woody', recommendedToolId: 'woody_shears', toolLabel: '重型木本枝剪' }
        : { stemLabel: '草本柔茎', stemClass: 'stem-herb', recommendedToolId: 'floral_shears', toolLabel: '坂源斜口花剪' };

    const defaultCare = stemType === 'thorny'
      ? { careBadge: '去刺防烂水', tip: '先用玫瑰去刺钳顺茎刮净水下刺叶，再以 45° 斜剪根部深水醒花。' }
      : stemType === 'woody'
        ? { careBadge: '十字破口', tip: '使用重型木本枝剪利落修短，并于茎底劈开十字裂口加速导管吸水。' }
        : { careBadge: '45°斜剪', tip: '使用坂源斜口花剪 45° 斜剪增大吸水面积，并保持瓶水清爽。' };

    const customTip = flower && (flower.careTip || flower.careNote);

    return {
      role,
      stemType,
      stemLabel: stemMeta.stemLabel,
      stemClass: stemMeta.stemClass,
      recommendedToolId: stemMeta.recommendedToolId,
      toolLabel: stemMeta.toolLabel,
      careBadge: (flower && flower.careBadge) || (curated && curated.careBadge) || defaultCare.careBadge,
      careTip: customTip || (curated && curated.tip) || defaultCare.tip
    };
  }

  function getShopFlowers() {
    if (global.ClayShopData && Array.isArray(global.ClayShopData.FLOWERS)) {
      return global.ClayShopData.FLOWERS;
    }
    return [];
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ============ 8. 自包含作用域样式注入（零外泄、桌面与 390px 移动全适配） ============

  function ensureStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .fe-root {
        box-sizing: border-box;
        width: 100%;
        max-width: 100%;
        color: var(--wood-dark, #3f2817);
        font-family: var(--font-ui, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif);
        line-height: 1.55;
      }
      .fe-root *, .fe-root *::before, .fe-root *::after {
        box-sizing: border-box;
      }
      .fe-root .clay-ic {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 18px;
        height: 18px;
        flex: 0 0 auto;
        vertical-align: middle;
      }
      .fe-root .clay-ic-sm {
        width: 15px;
        height: 15px;
      }

      /* 顶部分章书签栏 */
      .fe-tabs {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
        margin-bottom: 14px;
      }
      .fe-tab {
        appearance: none;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 9px 8px;
        border-radius: 14px;
        border: 1.5px solid rgba(185, 130, 69, 0.38);
        background: rgba(255, 250, 238, 0.85);
        color: #6b4928;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
        transition: transform 0.16s ease, background 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
        min-width: 0;
      }
      .fe-tab:hover {
        transform: translateY(-1px);
        border-color: #d9973b;
        background: #fff9eb;
      }
      .fe-tab.is-active {
        background: linear-gradient(135deg, #f8e0a1 0%, #dfa54e 100%);
        border-color: #b97c2b;
        color: #3b220a;
        box-shadow: 0 6px 14px rgba(154, 102, 34, 0.24);
      }
      .fe-tab-txt {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      /* 章节导语抬头卡 */
      .fe-hero {
        position: relative;
        padding: 13px 16px;
        border-radius: 16px;
        background: linear-gradient(135deg, #fffaf0 0%, #f6e7cc 100%);
        border: 1.4px solid rgba(185, 130, 69, 0.42);
        margin-bottom: 14px;
      }
      .fe-hero-kicker {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.7px;
        color: #9e6828;
        text-transform: uppercase;
        margin-bottom: 3px;
      }
      .fe-hero-title {
        font-family: var(--font-book, Georgia, serif);
        font-size: 17px;
        font-weight: 700;
        color: #3f2410;
        margin: 0 0 4px 0;
      }
      .fe-hero-desc {
        font-size: 12.2px;
        color: #6b4e34;
        margin: 0;
      }

      /* 通用小节标题 */
      .fe-sec-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        margin: 14px 0 9px;
      }
      .fe-sec-title {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-family: var(--font-book, Georgia, serif);
        font-size: 14.5px;
        font-weight: 700;
        color: #462812;
        margin: 0;
      }
      .fe-sec-sub {
        font-size: 11px;
        color: #876646;
      }

      /* ===== 第一章：五维花材谱 ===== */
      .fe-role-strip {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 7px;
        margin-bottom: 12px;
      }
      .fe-role-card {
        appearance: none;
        text-align: left;
        padding: 9px 9px 8px;
        border-radius: 13px;
        border: 1.4px solid rgba(185, 130, 69, 0.30);
        background: #fffcf5;
        cursor: pointer;
        transition: transform 0.14s ease, border-color 0.14s ease, box-shadow 0.14s ease;
        display: flex;
        flex-direction: column;
        gap: 3px;
        min-width: 0;
      }
      .fe-role-card:hover {
        transform: translateY(-1.5px);
        border-color: #d9973b;
      }
      .fe-role-card.is-active {
        border-color: #c6862e;
        box-shadow: 0 5px 14px rgba(145, 95, 32, 0.18);
        background: #fff7e3;
      }
      .fe-role-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
      }
      .fe-role-dot {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        flex: 0 0 auto;
        border: 1px solid rgba(63, 40, 23, 0.25);
      }
      .fe-role-ratio {
        font-size: 10px;
        font-weight: 700;
        padding: 1px 6px;
        border-radius: 999px;
        background: rgba(217, 151, 59, 0.16);
        color: #825219;
      }
      .fe-role-name {
        font-size: 12px;
        font-weight: 700;
        color: #3f2511;
        line-height: 1.25;
      }
      .fe-role-en {
        font-size: 9.8px;
        color: #8b6a48;
      }
      .fe-role-desc {
        font-size: 10.8px;
        color: #674b32;
        line-height: 1.4;
        margin-top: 2px;
      }

      .fe-filter-bar {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 11px;
      }
      .fe-chip {
        appearance: none;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 5px 10px;
        border-radius: 999px;
        border: 1.2px solid rgba(185, 130, 69, 0.40);
        background: #fffcf5;
        color: #6b4928;
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.14s ease, border-color 0.14s ease;
      }
      .fe-chip:hover {
        border-color: #d9973b;
      }
      .fe-chip.is-active {
        background: #5c3b21;
        border-color: #5c3b21;
        color: #fff6e4;
      }
      .fe-chip-cnt {
        font-size: 10.5px;
        opacity: 0.85;
      }

      .fe-flower-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(100%, 228px), 1fr));
        gap: 10px;
      }
      .fe-flower-card {
        display: flex;
        gap: 10px;
        padding: 10px;
        border-radius: 14px;
        background: #fffcf6;
        border: 1.3px solid rgba(185, 130, 69, 0.34);
        box-shadow: 0 3px 10px rgba(72, 44, 18, 0.06);
        min-width: 0;
      }
      .fe-fl-thumb {
        position: relative;
        width: 56px;
        height: 64px;
        flex: 0 0 56px;
        border-radius: 12px;
        background: radial-gradient(circle at 50% 40%, #fffdf8 0%, #f3e4c9 100%);
        border: 1px solid rgba(185, 130, 69, 0.30);
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }
      .fe-fl-thumb img {
        width: 50px;
        height: 58px;
        object-fit: contain;
        display: block;
      }
      .fe-fl-swatch {
        position: absolute;
        left: 4px;
        bottom: 4px;
        width: 10px;
        height: 10px;
        border-radius: 50%;
        border: 1.2px solid rgba(63, 40, 23, 0.42);
      }
      .fe-fl-body {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .fe-fl-head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 6px;
      }
      .fe-fl-name {
        font-size: 13px;
        font-weight: 700;
        color: #3f2410;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .fe-fl-en {
        font-size: 10px;
        color: #8f6e4d;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .fe-fl-badges {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .fe-badge {
        display: inline-flex;
        align-items: center;
        padding: 1.5px 6px;
        border-radius: 999px;
        font-size: 10px;
        font-weight: 700;
        line-height: 1.35;
        border: 1px solid transparent;
      }
      .fe-badge.stem-herb {
        background: #eaf4e7;
        color: #365d38;
        border-color: rgba(93, 135, 100, 0.32);
      }
      .fe-badge.stem-woody {
        background: #f4e6d2;
        color: #6d431d;
        border-color: rgba(154, 102, 48, 0.34);
      }
      .fe-badge.stem-thorny {
        background: #fae7ea;
        color: #8c3442;
        border-color: rgba(201, 92, 104, 0.34);
      }
      .fe-badge.care-pill {
        background: #fdf3dc;
        color: #8b5918;
        border-color: rgba(217, 151, 59, 0.38);
      }
      .fe-fl-tip {
        font-size: 11px;
        color: #5e442c;
        line-height: 1.42;
        margin: 0;
      }
      .fe-empty-note {
        padding: 14px 16px;
        border-radius: 14px;
        background: #fff9eb;
        border: 1.3px dashed rgba(185, 130, 69, 0.48);
        font-size: 12px;
        color: #6b4c2f;
      }

      /* ===== 第二章：包装纸材质与配色学 ===== */
      .fe-paper-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(100%, 250px), 1fr));
        gap: 10px;
      }
      .fe-paper-card {
        padding: 11px 12px;
        border-radius: 14px;
        background: #fffcf6;
        border: 1.3px solid rgba(185, 130, 69, 0.34);
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .fe-paper-top {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .fe-mat-svg {
        width: 64px;
        height: 52px;
        flex: 0 0 64px;
      }
      .fe-paper-meta h4 {
        font-size: 13.5px;
        font-weight: 700;
        color: #3f2410;
        margin: 0;
      }
      .fe-paper-en {
        font-size: 10.5px;
        color: #8c6b4a;
        display: block;
        margin-bottom: 4px;
      }
      .fe-tags-row {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .fe-mini-tag {
        font-size: 10px;
        font-weight: 600;
        padding: 1px 6px;
        border-radius: 999px;
        background: #f5e8d0;
        color: #6d4721;
      }
      .fe-paper-desc {
        font-size: 11.4px;
        color: #5b4129;
        margin: 0;
      }
      .fe-paper-tip {
        font-size: 11px;
        color: #7c5222;
        background: #fdf4e1;
        border-left: 3px solid #d9973b;
        padding: 5px 8px;
        border-radius: 0 8px 8px 0;
        margin: 0;
      }

      .fe-formula-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
        gap: 10px;
      }
      .fe-formula-card {
        padding: 11px 12px;
        border-radius: 14px;
        background: linear-gradient(180deg, #fffdf8 0%, #f8edd8 100%);
        border: 1.3px solid rgba(185, 130, 69, 0.36);
      }
      .fe-formula-head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 6px;
        margin-bottom: 5px;
      }
      .fe-formula-head h4 {
        font-size: 13px;
        font-weight: 700;
        color: #3f2410;
        margin: 0;
      }
      .fe-formula-mood {
        font-size: 10.5px;
        color: #936129;
        font-weight: 600;
      }
      .fe-swatch-strip {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 6px;
        margin: 8px 0;
      }
      .fe-swatch-chip {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 3px;
        padding: 5px 3px;
        border-radius: 10px;
        background: rgba(255, 255, 255, 0.72);
        border: 1px solid rgba(185, 130, 69, 0.25);
      }
      .fe-swatch-dot {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        border: 1.5px solid rgba(63, 40, 23, 0.32);
        box-shadow: inset 0 2px 4px rgba(255, 255, 255, 0.35);
      }
      .fe-swatch-lbl {
        font-size: 9.8px;
        color: #5c4128;
        font-weight: 600;
        text-align: center;
        line-height: 1.2;
      }
      .fe-edge-bar {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
        margin-top: 4px;
      }
      .fe-edge-item {
        padding: 8px 10px;
        border-radius: 12px;
        background: #fffcf5;
        border: 1.2px solid rgba(185, 130, 69, 0.32);
      }
      .fe-edge-item strong {
        display: block;
        font-size: 11.8px;
        color: #462812;
        margin-bottom: 2px;
      }
      .fe-edge-item span {
        font-size: 10.8px;
        color: #6b4e34;
      }

      /* ===== 第三章：丝带面料与燕尾剪法 ===== */
      .fe-ribbon-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(100%, 230px), 1fr));
        gap: 10px;
      }
      .fe-ribbon-card {
        padding: 10px 12px;
        border-radius: 14px;
        background: #fffcf6;
        border: 1.3px solid rgba(185, 130, 69, 0.34);
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .fe-ribbon-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .fe-rib-svg {
        width: 68px;
        height: 34px;
        flex: 0 0 68px;
      }
      .fe-ribbon-card h4 {
        font-size: 13px;
        font-weight: 700;
        color: #3f2410;
        margin: 0;
      }
      .fe-ribbon-feel {
        font-size: 10.5px;
        color: #8c5c26;
        font-weight: 600;
      }
      .fe-ribbon-bow {
        font-size: 10.5px;
        color: #4f6f54;
        background: #edf5ec;
        border-radius: 8px;
        padding: 3px 7px;
        font-weight: 600;
        width: fit-content;
      }
      .fe-diagram-box {
        padding: 12px;
        border-radius: 16px;
        background: linear-gradient(180deg, #fffdf8 0%, #f7ebd6 100%);
        border: 1.4px solid rgba(185, 130, 69, 0.42);
      }
      .fe-diagram-svg {
        width: 100%;
        height: auto;
        display: block;
      }
      .fe-why-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
        margin-top: 10px;
      }
      .fe-why-card {
        padding: 9px 10px;
        border-radius: 12px;
        background: #fffcf6;
        border: 1.2px solid rgba(185, 130, 69, 0.30);
      }
      .fe-why-card strong {
        display: block;
        font-size: 11.8px;
        color: #462812;
        margin-bottom: 3px;
      }
      .fe-why-card p {
        font-size: 11px;
        color: #634830;
        margin: 0;
      }

      /* ===== 第四章：外婆的五把专职剪刀 ===== */
      .fe-tool-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .fe-tool-card {
        display: flex;
        align-items: flex-start;
        gap: 13px;
        padding: 12px 14px;
        border-radius: 16px;
        background: #fffcf6;
        border: 1.4px solid rgba(185, 130, 69, 0.38);
        box-shadow: 0 4px 12px rgba(72, 44, 18, 0.07);
      }
      .fe-tool-art {
        width: 78px;
        height: 78px;
        flex: 0 0 78px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .fe-tool-svg {
        width: 78px;
        height: 78px;
        display: block;
      }
      .fe-tool-body {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .fe-tool-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 6px;
      }
      .fe-tool-title-wrap {
        display: flex;
        align-items: baseline;
        flex-wrap: wrap;
        gap: 6px;
      }
      .fe-tool-title-wrap h4 {
        font-family: var(--font-book, Georgia, serif);
        font-size: 15px;
        font-weight: 700;
        color: #3f2410;
        margin: 0;
      }
      .fe-tool-en {
        font-size: 10.5px;
        color: #8c6b4a;
      }
      .fe-tool-sound-btn {
        appearance: none;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 4px 10px;
        border-radius: 999px;
        border: 1.2px solid #c98f3f;
        background: linear-gradient(135deg, #fff5dc 0%, #f6dea8 100%);
        color: #533110;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        transition: transform 0.14s ease, box-shadow 0.14s ease;
      }
      .fe-tool-sound-btn:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 10px rgba(154, 102, 34, 0.22);
      }
      .fe-tool-sound-btn.is-playing {
        background: linear-gradient(135deg, #f3ce74 0%, #d9973b 100%);
        color: #331c07;
      }
      .fe-tool-meta-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .fe-tool-tech {
        font-size: 11px;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 999px;
        background: #eaf4e7;
        color: #325934;
        border: 1px solid rgba(93, 135, 100, 0.34);
      }
      .fe-tool-targets {
        font-size: 11px;
        color: #7c5b3b;
      }
      .fe-tool-rule {
        font-size: 11.8px;
        color: #4f351e;
        margin: 0;
      }
      .fe-tool-forbid {
        font-size: 11.2px;
        color: #8e313e;
        background: #fdf0f1;
        border-left: 3px solid #c95c68;
        padding: 5px 8px;
        border-radius: 0 8px 8px 0;
        margin: 0;
      }
      .fe-grandma-note {
        margin-top: 12px;
        padding: 12px 14px;
        border-radius: 14px;
        background: linear-gradient(135deg, #fff6e0 0%, #f3dfbc 100%);
        border: 1.4px solid rgba(185, 130, 69, 0.48);
        font-size: 12px;
        color: #4c2f16;
      }
      .fe-grandma-note strong {
        font-family: var(--font-book, Georgia, serif);
        color: #3f220c;
      }

      /* 移动端 & 窄抽屉响应式适配（保证 390px 零水平溢出） */
      @media (max-width: 720px) {
        .fe-tabs {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 6px;
        }
        .fe-role-strip {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .fe-edge-bar,
        .fe-why-grid {
          grid-template-columns: 1fr;
        }
        .fe-tool-card {
          flex-direction: column;
          gap: 9px;
        }
        .fe-tool-art {
          width: 66px;
          height: 66px;
          flex: 0 0 66px;
        }
        .fe-tool-svg {
          width: 66px;
          height: 66px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  // ============ 9. 各章节视图渲染器 ============

  function renderFlowersChapter(activeRoleFilter) {
    const flowers = getShopFlowers();
    const roleCounts = { all: flowers.length, focal: 0, line: 0, filler: 0, foliage: 0, fruit: 0 };

    const enriched = flowers.map((f) => {
      const info = getFlowerCareInfo(f);
      if (roleCounts[info.role] !== undefined) roleCounts[info.role]++;
      return { flower: f, info };
    });

    const filtered = activeRoleFilter === 'all'
      ? enriched
      : enriched.filter((item) => item.info.role === activeRoleFilter);

    const roleMap = Object.create(null);
    FLOWER_ROLES.forEach((r) => { roleMap[r.id] = r; });

    const roleOverviewHtml = FLOWER_ROLES.map((r) => {
      const isAct = activeRoleFilter === r.id;
      return `<button type="button" class="fe-role-card${isAct ? ' is-active' : ''}" data-fe-role-filter="${r.id}" title="点击按「${escapeHtml(r.name)}」筛选花材">
        <div class="fe-role-top">
          <span class="fe-role-dot" style="background:${r.accent};"></span>
          <span class="fe-role-ratio">配比 ${r.ratio}</span>
        </div>
        <div class="fe-role-name">${escapeHtml(r.name)}</div>
        <div class="fe-role-en">${escapeHtml(r.en)}</div>
        <div class="fe-role-desc">${escapeHtml(r.desc)}</div>
      </button>`;
    }).join('');

    const filterChipsHtml = [
      `<button type="button" class="fe-chip${activeRoleFilter === 'all' ? ' is-active' : ''}" data-fe-role-filter="all">全部花材 <span class="fe-chip-cnt">(${roleCounts.all})</span></button>`
    ].concat(FLOWER_ROLES.map((r) => (
      `<button type="button" class="fe-chip${activeRoleFilter === r.id ? ' is-active' : ''}" data-fe-role-filter="${r.id}">${escapeHtml(r.name)} <span class="fe-chip-cnt">(${roleCounts[r.id]})</span></button>`
    ))).join('');

    let gridHtml = '';
    if (filtered.length > 0) {
      gridHtml = `<div class="fe-flower-grid">${filtered.map(({ flower, info }) => {
        const rMeta = roleMap[info.role] || FLOWER_ROLES[0];
        const swatchHex = flower.colorHex || '#f2dfc0';
        const imgHtml = flower.img
          ? `<img src="${escapeHtml(flower.img)}" alt="${escapeHtml(flower.name)}" loading="lazy" decoding="async" />`
          : getIconSvg('flower');
        return `<article class="fe-flower-card" data-flower-id="${escapeHtml(flower.id)}">
          <div class="fe-fl-thumb">
            ${imgHtml}
            <span class="fe-fl-swatch" style="background:${escapeHtml(swatchHex)};" aria-hidden="true"></span>
          </div>
          <div class="fe-fl-body">
            <div class="fe-fl-head">
              <strong class="fe-fl-name">${escapeHtml(flower.name)}</strong>
              ${flower.en ? `<span class="fe-fl-en">${escapeHtml(flower.en)}</span>` : ''}
            </div>
            <div class="fe-fl-badges">
              <span class="fe-badge" style="background:${rMeta.bg};color:${PAL.inkDeep};border-color:${rMeta.accent}66;">${escapeHtml(rMeta.name)}</span>
              <span class="fe-badge ${info.stemClass}">${escapeHtml(info.stemLabel)}</span>
              <span class="fe-badge care-pill">${escapeHtml(info.careBadge)}</span>
            </div>
            <p class="fe-fl-tip">${escapeHtml(info.careTip)}</p>
          </div>
        </article>`;
      }).join('')}</div>`;
    } else {
      const targetRole = roleMap[activeRoleFilter];
      gridHtml = `<div class="fe-empty-note">
        <strong>${escapeHtml(targetRole ? targetRole.name : '当季花材')}花材手记：</strong>
        ${targetRole ? `常见代表品种有 ${escapeHtml(targetRole.examples)}。${escapeHtml(targetRole.desc)}` : '当前花房花架正在晨市补货中，欢迎稍后前往晨市挑选当季鲜花。'}
      </div>`;
    }

    return `
      <div class="fe-hero">
        <div class="fe-hero-kicker">${getIconSvg('flower', 'clay-ic-sm')}<span>CHAPTER 01 · BOTANICAL FIVE-ROLE ARCHITECTURE</span></div>
        <h3 class="fe-hero-title">五维精品花材谱</h3>
        <p class="fe-hero-desc">真实精品花艺师从不把花堆成一团，而是按「焦点主花 · 线状骨架 · 散状填充 · 特色配叶 · 果材草穗」五个维度搭出有呼吸感的花束结构。轻点下方任意维度卡片，即可筛看对应鲜花与真实养护秘诀。</p>
      </div>
      <div class="fe-role-strip">${roleOverviewHtml}</div>
      <div class="fe-sec-head">
        <h4 class="fe-sec-title">${getIconSvg('leaf', 'clay-ic-sm')}<span>多灵球的花店在架鲜花图谱</span></h4>
        <span class="fe-sec-sub">已同步收录 ${flowers.length} 种鲜花 · 实时标注枝干与吸水技法</span>
      </div>
      <div class="fe-filter-bar" role="group" aria-label="按五维角色筛选花材">${filterChipsHtml}</div>
      ${gridHtml}
    `;
  }

  function renderPapersChapter() {
    const papersHtml = PAPER_CATALOG.map((p) => `
      <article class="fe-paper-card" data-paper-id="${escapeHtml(p.id)}">
        <div class="fe-paper-top">
          ${getPaperSwatchSvg(p)}
          <div class="fe-paper-meta">
            <h4>${escapeHtml(p.name)}</h4>
            <span class="fe-paper-en">${escapeHtml(p.en)}</span>
            <div class="fe-tags-row">
              ${p.tags.map((t) => `<span class="fe-mini-tag">${escapeHtml(t)}</span>`).join('')}
            </div>
          </div>
        </div>
        <p class="fe-paper-desc">${escapeHtml(p.summary)}</p>
        <p class="fe-paper-tip"><strong>手艺诀窍：</strong>${escapeHtml(p.tip)}</p>
      </article>
    `).join('');

    const formulasHtml = COLOR_FORMULAS.map((f) => `
      <article class="fe-formula-card" data-formula-id="${escapeHtml(f.id)}">
        <div class="fe-formula-head">
          <h4>${escapeHtml(f.name)}</h4>
          <span class="fe-formula-mood">${escapeHtml(f.mood)}</span>
        </div>
        <div class="fe-swatch-strip">
          ${f.swatches.map((sw) => `
            <div class="fe-swatch-chip">
              <span class="fe-swatch-dot" style="background:${escapeHtml(sw.hex)};" title="${escapeHtml(sw.label)} ${escapeHtml(sw.hex)}"></span>
              <span class="fe-swatch-lbl">${escapeHtml(sw.label)}</span>
            </div>
          `).join('')}
        </div>
        <p class="fe-paper-desc">${escapeHtml(f.desc)}</p>
      </article>
    `).join('');

    const edgesHtml = WRAP_EDGE_NOTES.map((e) => `
      <div class="fe-edge-item">
        <strong>${escapeHtml(e.name)}</strong>
        <span>${escapeHtml(e.desc)}</span>
      </div>
    `).join('');

    return `
      <div class="fe-hero">
        <div class="fe-hero-kicker">${getIconSvg('wrap', 'clay-ic-sm')}<span>CHAPTER 02 · WRAPPING TEXTILES & COLOR PALETTES</span></div>
        <h3 class="fe-hero-title">包装纸材质与配色学</h3>
        <p class="fe-hero-desc">包装纸是花束的礼服：外层靠欧雅纸、牛皮纸或棉麻纸立起建筑感骨架，内层靠雪梨纸与鱼尾纱柔化空气边界。选对纸材与配色公式，普通花材也能绽放精品花店质感。</p>
      </div>
      <div class="fe-sec-head">
        <h4 class="fe-sec-title">${getIconSvg('layer', 'clay-ic-sm')}<span>6 大精品花店常用包装纸</span></h4>
        <span class="fe-sec-sub">外廓立骨 × 内衬空气感</span>
      </div>
      <div class="fe-paper-grid">${papersHtml}</div>
      <div class="fe-sec-head">
        <h4 class="fe-sec-title">${getIconSvg('palette', 'clay-ic-sm')}<span>4 套零失误花店配色公式</span></h4>
        <span class="fe-sec-sub">外纸 · 雪梨内衬 · 主花 · 丝带四重呼应</span>
      </div>
      <div class="fe-formula-grid">${formulasHtml}</div>
      <div class="fe-sec-head">
        <h4 class="fe-sec-title">${getIconSvg('shears', 'clay-ic-sm')}<span>长刃包装纸剪 · 花壳修边三式</span></h4>
        <span class="fe-sec-sub">工作台选用包装纸剪即可切换边型</span>
      </div>
      <div class="fe-edge-bar">${edgesHtml}</div>
    `;
  }

  function renderRibbonsChapter() {
    const ribbonsHtml = RIBBON_CATALOG.map((r) => `
      <article class="fe-ribbon-card" data-ribbon-id="${escapeHtml(r.id)}">
        <div class="fe-ribbon-top">
          <div>
            <h4>${escapeHtml(r.name)}</h4>
            <span class="fe-ribbon-feel">${escapeHtml(r.feel)}</span>
          </div>
          ${getRibbonSwatchSvg(r)}
        </div>
        <span class="fe-ribbon-bow">推荐结型：${escapeHtml(r.bestBow)}</span>
        <p class="fe-paper-desc">${escapeHtml(r.desc)}</p>
      </article>
    `).join('');

    return `
      <div class="fe-hero">
        <div class="fe-hero-kicker">${getIconSvg('ribbon', 'clay-ic-sm')}<span>CHAPTER 03 · RIBBON TEXTILES & SWALLOWTAIL CUT</span></div>
        <h3 class="fe-hero-title">丝带面料与燕尾剪法</h3>
        <p class="fe-hero-desc">如果包装纸是花束的礼服，丝带便是系在腰间的最后一句情诗。不同织物的光泽与垂坠感截然不同，而尾端那一记利落的 V 型燕尾或 45° 斜切，正是手作精品与随意捆扎的分水岭。</p>
      </div>
      <div class="fe-sec-head">
        <h4 class="fe-sec-title">${getIconSvg('ribbon', 'clay-ic-sm')}<span>5 大精品丝带织物手感</span></h4>
        <span class="fe-sec-sub">真丝 · 丝绒 · 雪纺 · 欧根纱 · 麻绳</span>
      </div>
      <div class="fe-ribbon-grid">${ribbonsHtml}</div>
      <div class="fe-sec-head">
        <h4 class="fe-sec-title">${getIconSvg('shears', 'clay-ic-sm')}<span>V 型燕尾剪法（Swallowtail Cut）与 45° 斜切口图解</span></h4>
        <span class="fe-sec-sub">请务必使用鹤形丝带布剪操作</span>
      </div>
      <div class="fe-diagram-box">
        ${buildSwallowtailDiagramSvg()}
        <div class="fe-why-grid">
          <div class="fe-why-card">
            <strong>锁住经纬防散丝（Anti-Fray）</strong>
            <p>织物经纬纱呈 90° 交织，平剪会令横纱整排抽脱；45° 斜切与 V 型燕尾令纱线斜向错位互锁，久放依然利落不脱丝。</p>
          </div>
          <div class="fe-why-card">
            <strong>收窄尾重显垂坠（Elevated Drape）</strong>
            <p>尖锐轻盈的尾角能顺重力自然垂落，打破平口截断的厚重感，令花束下半身线条更修长灵动。</p>
          </div>
          <div class="fe-why-card">
            <strong>雪纺毛边的法式例外</strong>
            <p>唯独手撕雪纺丝带刻意顺布纹轻撕出细密毛边，配慵懒长飘带营造温柔松弛的法式田园质感。</p>
          </div>
        </div>
      </div>
    `;
  }

  function renderToolsChapter() {
    const toolsHtml = TOOLS_DATA.map((t) => `
      <article class="fe-tool-card" data-tool-id="${escapeHtml(t.id)}">
        <div class="fe-tool-art">${getToolIllustration(t.id)}</div>
        <div class="fe-tool-body">
          <div class="fe-tool-head">
            <div class="fe-tool-title-wrap">
              <h4>${escapeHtml(t.name)}</h4>
              <span class="fe-tool-en">${escapeHtml(t.en)}</span>
            </div>
            <button type="button" class="fe-tool-sound-btn" data-fe-sound="${escapeHtml(t.id)}" title="${escapeHtml(t.soundLabel)}">
              ${getIconSvg('soundOn', 'clay-ic-sm')}
              <span>试听剪声</span>
            </button>
          </div>
          <div class="fe-tool-meta-row">
            <span class="fe-tool-tech">${escapeHtml(t.badge)} · ${escapeHtml(t.technique)}</span>
            <span class="fe-tool-targets">适用：${escapeHtml(t.targetLabel)}</span>
          </div>
          <p class="fe-tool-rule">${escapeHtml(t.rule)}</p>
          <p class="fe-tool-forbid"><strong>外婆禁忌：</strong>${escapeHtml(t.forbid)}</p>
        </div>
      </article>
    `).join('');

    return `
      <div class="fe-hero">
        <div class="fe-hero-kicker">${getIconSvg('shears', 'clay-ic-sm')}<span>CHAPTER 04 · GRANDMA'S FIVE SPECIALIZED TOOLS</span></div>
        <h3 class="fe-hero-title">外婆的五把专职剪刀</h3>
        <p class="fe-hero-desc">每一间真正讲究的花房里，工作台上都整齐排着五把各司其职的剪钳。「专剪专用」不是挑剔，而是让鲜花喝饱水、纸边洁净如新、丝带尾端如丝绸般顺滑的百年手艺。</p>
      </div>
      <div class="fe-tool-list">${toolsHtml}</div>
      <div class="fe-grandma-note">
        <strong>外婆手账附注：</strong>在插花台用错工具时绝不会扣分，外婆只会轻敲木桌提醒你换上更顺手的那一把——慢慢记住每把剪刀的脾气，就是成为真正花艺师的开始。
      </div>
    `;
  }

  // ============ 10. 音效试听与交互控制器 ============

  function playUiTick() {
    try {
      const audio = global.ClayAudio || global.clayAudio;
      if (audio && typeof audio.playUiClick === 'function') {
        audio.playUiClick();
      }
    } catch (_) {}
  }

  function playToolPreviewSound(toolId) {
    try {
      const director = global.ClayAudioDirector;
      const audio = global.ClayAudio || global.clayAudio;
      if (toolId === 'floral_shears') {
        if (audio && typeof audio.playScissorsSnip === 'function') {
          audio.playScissorsSnip();
          return true;
        }
      } else if (toolId === 'woody_shears') {
        if (director && typeof director.playWoodySnap === 'function') {
          director.playWoodySnap();
          return true;
        }
      } else if (toolId === 'thorn_stripper') {
        if (director && typeof director.playThornStrip === 'function') {
          director.playThornStrip();
          return true;
        }
      } else if (toolId === 'paper_scissors') {
        if (director && typeof director.playPaperCut === 'function') {
          director.playPaperCut();
          return true;
        }
      } else if (toolId === 'ribbon_shears') {
        if (director && typeof director.playRibbonSnip === 'function') {
          director.playRibbonSnip();
          return true;
        }
      }
      playUiTick();
    } catch (_) {}
    return false;
  }

  function isValidTab(tabId) {
    return CHAPTERS.some((c) => c.id === tabId);
  }

  // 模块记忆状态（记住玩家上次浏览的章节与五维筛选，重新打开弹窗自然衔接）
  let rememberedTab = 'flowers';
  let rememberedRoleFilter = 'all';

  function renderInto(containerEl, initialTab) {
    if (!containerEl || typeof containerEl !== 'object') return null;

    ensureStyles();

    if (typeof initialTab === 'string' && isValidTab(initialTab)) {
      rememberedTab = initialTab;
    } else if (!isValidTab(rememberedTab)) {
      rememberedTab = 'flowers';
    }

    let currentTab = rememberedTab;
    let currentRoleFilter = rememberedRoleFilter;

    const tabsHtml = CHAPTERS.map((ch) => {
      const isAct = ch.id === currentTab;
      return `<button type="button" class="fe-tab${isAct ? ' is-active' : ''}" role="tab" aria-selected="${isAct ? 'true' : 'false'}" data-fe-tab="${ch.id}">
        ${getIconSvg(ch.icon, 'clay-ic-sm')}
        <span class="fe-tab-txt">${escapeHtml(ch.shortLabel)}</span>
      </button>`;
    }).join('');

    function buildPanelContent(tabId) {
      if (tabId === 'papers') return renderPapersChapter();
      if (tabId === 'ribbons') return renderRibbonsChapter();
      if (tabId === 'tools') return renderToolsChapter();
      return renderFlowersChapter(currentRoleFilter);
    }

    containerEl.innerHTML = `
      <div class="fe-root" data-active-tab="${escapeHtml(currentTab)}">
        <div class="fe-tabs" role="tablist" aria-label="暖灯花艺图鉴章节">${tabsHtml}</div>
        <div class="fe-panel" role="tabpanel">${buildPanelContent(currentTab)}</div>
      </div>
    `;

    const rootEl = containerEl.querySelector('.fe-root');
    const panelEl = rootEl ? rootEl.querySelector('.fe-panel') : null;

    function syncTabButtons() {
      if (!rootEl) return;
      rootEl.setAttribute('data-active-tab', currentTab);
      const btns = rootEl.querySelectorAll('[data-fe-tab]');
      for (let i = 0; i < btns.length; i++) {
        const b = btns[i];
        const active = b.getAttribute('data-fe-tab') === currentTab;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      }
    }

    function setTab(nextTab, silent) {
      if (!isValidTab(nextTab)) return currentTab;
      const changed = nextTab !== currentTab;
      currentTab = nextTab;
      rememberedTab = nextTab;
      syncTabButtons();
      if (panelEl) {
        panelEl.innerHTML = buildPanelContent(currentTab);
      }
      if (changed && !silent) playUiTick();
      return currentTab;
    }

    function refresh() {
      syncTabButtons();
      if (panelEl) {
        panelEl.innerHTML = buildPanelContent(currentTab);
      }
    }

    // 单一事件委托：零全局监听器残留、切换章节不重复绑定
    if (rootEl && typeof rootEl.addEventListener === 'function') {
      rootEl.addEventListener('click', (evt) => {
        const target = evt && evt.target;
        if (!target || typeof target.closest !== 'function') return;

        const tabBtn = target.closest('[data-fe-tab]');
        if (tabBtn && rootEl.contains(tabBtn)) {
          const nextTab = tabBtn.getAttribute('data-fe-tab');
          if (nextTab && isValidTab(nextTab)) {
            setTab(nextTab, false);
          }
          return;
        }

        const roleBtn = target.closest('[data-fe-role-filter]');
        if (roleBtn && rootEl.contains(roleBtn)) {
          const nextRole = roleBtn.getAttribute('data-fe-role-filter') || 'all';
          currentRoleFilter = (currentRoleFilter === nextRole && nextRole !== 'all') ? 'all' : nextRole;
          rememberedRoleFilter = currentRoleFilter;
          if (currentTab === 'flowers' && panelEl) {
            panelEl.innerHTML = renderFlowersChapter(currentRoleFilter);
          }
          playUiTick();
          return;
        }

        const soundBtn = target.closest('[data-fe-sound]');
        if (soundBtn && rootEl.contains(soundBtn)) {
          const toolId = soundBtn.getAttribute('data-fe-sound');
          playToolPreviewSound(toolId);
          soundBtn.classList.add('is-playing');
          setTimeout(() => {
            try {
              soundBtn.classList.remove('is-playing');
            } catch (_) {}
          }, 260);
        }
      });
    }

    return {
      root: rootEl,
      getActiveTab: () => currentTab,
      setTab,
      refresh
    };
  }

  function getChapters() {
    return CHAPTERS.map((c) => ({
      id: c.id,
      order: c.order,
      badge: c.badge,
      shortLabel: c.shortLabel,
      title: c.title,
      subtitle: c.subtitle,
      icon: c.icon
    }));
  }

  function getToolTips() {
    const map = Object.create(null);
    TOOLS_DATA.forEach((t) => {
      map[t.id] = {
        id: t.id,
        name: t.name,
        shortName: t.shortName,
        en: t.en,
        badge: t.badge,
        technique: t.technique,
        rule: t.rule,
        forbid: t.forbid,
        careTip: t.careTip,
        mismatchHint: t.mismatchHint,
        grandmaNote: t.grandmaNote,
        soundMethod: t.soundMethod
      };
    });
    return map;
  }

  global.ClayFloristEncyclopedia = {
    renderInto,
    getChapters,
    getToolTips,
    getActiveTab: () => rememberedTab,
    getToolIllustration,
    classifyFlowerRole,
    getFlowerStemType,
    getFlowerCareInfo
  };
})(typeof window !== 'undefined' ? window : globalThis);
