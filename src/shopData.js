// src/shopData.js — 《多灵球的花店 · 蜜桃海边》花材、花器、6位童话镇居民、7日暖心剧本与三轴美学评审引擎

(function (global) {
  'use strict';

  // 五维精品花艺分类元数据（供插花台花材筛选条与花艺百科图鉴统一调用）
  const FLOWER_CATEGORIES = [
    {
      id: 'all', name: '全部花材', short: '全部', en: 'All Botanicals', iconKey: 'flower',
      desc: '全店 36 种花材总览'
    },
    {
      id: 'main', name: '主花 · 焦点花', short: '主花', en: 'Mass & Focal', iconKey: 'flower',
      desc: '花型饱满的视觉核心与情绪主角，撑起花束主体轮廓'
    },
    {
      id: 'line', name: '线状花 · 骨架', short: '线状花', en: 'Line & Silhouette', iconKey: 'leaf',
      desc: '纤长花穗与舒展弧枝，勾勒天·人·地空间流动线条'
    },
    {
      id: 'filler', name: '散状 · 填充花', short: '填充花', en: 'Airy Filler', iconKey: 'sparkle',
      desc: '细碎轻盈小花群，柔化主花间隙营造空气呼吸感'
    },
    {
      id: 'foliage', name: '特色配叶', short: '配叶', en: 'Foliage', iconKey: 'leaf',
      desc: '雾绿与金秋特色叶材，托底收口并平衡花束明暗层次'
    },
    {
      id: 'fruit', name: '果材与草穗', short: '果材草穗', en: 'Fruits & Plumes', iconKey: 'sparkle',
      desc: '浆果枝、几何金球与柔雾羽穗，点睛独特质感与节奏'
    }
  ];

  // 28 种全高清 3D 粘土精品花房花材（fl_01~28，含五维花艺分类、花茎材质、真实养护贴士与实测 stemAnchorX）
  const FLOWERS = [
    {
      id: 'magnolia', name: '白玉兰', en: 'White Magnolia',
      img: 'assets/fl_01.webp', noLeafImg: 'assets/fl_01_noleaf.webp', cost: 14, tone: 'white', role: 'main',
      category: 'main', stemType: 'woody',
      colorHex: '#f5efe0', stemAnchorX: 0.46, naturalHeight: 1.06,
      careTip: '木本枝底十字破口增吸水，避免直吹冷风防褐边',
      note: '温润奶白花瓣，散发晨光里的清甜花香'
    },
    {
      id: 'rose', name: '奶油粉玫瑰', en: 'Blush Rose',
      img: 'assets/fl_02.webp', noLeafImg: 'assets/fl_02_noleaf.webp', cost: 18, tone: 'blush', role: 'main',
      category: 'main', stemType: 'thorny',
      colorHex: '#f0a7b4', stemAnchorX: 0.46, naturalHeight: 1.00,
      careTip: '玫瑰去刺钳除刺理净下叶，45°斜剪深水醒花防臭水',
      note: '层层卷边的柔和粉瓣，童话告白的温柔主角'
    },
    {
      id: 'hydrangea', name: '淡紫绣球', en: 'Lavender Hydrangea',
      img: 'assets/fl_03.webp', noLeafImg: 'assets/fl_03_noleaf.webp', cost: 20, tone: 'purple', role: 'main',
      category: 'main', stemType: 'herb',
      colorHex: '#b9b4e3', stemAnchorX: 0.50, naturalHeight: 0.96,
      careTip: '45°斜剪后轻刮茎芯白髓深水养护，花瓣喜喷晨露',
      note: '像云朵一样蓬松饱满，一枝便撑起温柔体积'
    },
    {
      id: 'lavender', name: '薰衣草', en: 'French Lavender',
      img: 'assets/fl_04.webp', noLeafImg: 'assets/fl_04_noleaf.webp', cost: 12, tone: 'purple', role: 'line',
      category: 'line', stemType: 'herb',
      colorHex: '#9c83cf', stemAnchorX: 0.50, naturalHeight: 1.05,
      careTip: '草本细茎45°斜剪并清净水位线下细叶，低水养更持久',
      note: '细长紫穗自带舒缓草木香，拉高整体轮廓线条'
    },
    {
      id: 'willow', name: '烟翠垂柳', en: 'Weeping Willow',
      img: 'assets/fl_05.webp', cost: 10, tone: 'green', role: 'line',
      category: 'line', stemType: 'woody',
      colorHex: '#7da868', stemAnchorX: 0.88, naturalHeight: 1.12,
      careTip: '重型木本枝剪十字破口防崩刃，中水位保持垂枝柔韧',
      note: '弧度优雅的青翠垂枝，赋予花束呼吸与流动感'
    },
    {
      id: 'camellia', name: '丝绒粉山茶', en: 'Velvet Camellia',
      img: 'assets/fl_06.webp', noLeafImg: 'assets/fl_06_noleaf.webp', cost: 18, tone: 'blush', role: 'main',
      category: 'main', stemType: 'woody',
      colorHex: '#df6c74', stemAnchorX: 0.49, naturalHeight: 0.94,
      careTip: '木本硬枝十字破口深水吸水，切忌花瓣积水防焦斑',
      note: '明艳丝绒珊瑚粉与金蕊，点亮整瓶温暖焦点'
    },
    {
      id: 'ginkgo', name: '金秋银杏', en: 'Golden Ginkgo',
      img: 'assets/fl_07.webp', cost: 16, tone: 'gold', role: 'accent',
      category: 'foliage', stemType: 'woody',
      colorHex: '#edb834', stemAnchorX: 0.49, naturalHeight: 1.02,
      careTip: '木本枝条十字破口通导管，勤换清水守住金扇光泽',
      note: '像阳光折成的金色小折扇，最适合温暖旧时光'
    },
    {
      id: 'lily', name: '晨光铃兰', en: 'Lily of the Valley',
      img: 'assets/fl_08.webp', noLeafImg: 'assets/fl_08_noleaf.webp', cost: 22, tone: 'white', role: 'accent',
      category: 'filler', stemType: 'herb',
      colorHex: '#f6f2e4', stemAnchorX: 0.62, naturalHeight: 0.88,
      careTip: '草本嫩茎45°轻斜剪，低温浅水养护避免强光直射',
      note: '串串微垂的奶白小铃铛，童话里象征幸福归来'
    },
    // ============ 第二批：市面爆火网红精品花材（fl_09~16） ============
    {
      id: 'gerbera', name: '粉橘非洲菊', en: 'Peach Gerbera',
      img: 'assets/fl_09.webp', noLeafImg: 'assets/fl_09_noleaf.webp', cost: 14, tone: 'peach', role: 'main',
      category: 'main', stemType: 'herb',
      colorHex: '#f6b492', stemAnchorX: 0.50, naturalHeight: 0.98,
      careTip: '草本绒茎极怕烂根，务必45°斜剪配5厘米极浅水',
      note: '明朗元气的粉橘卷边扶郎花，花店人气常青树'
    },
    {
      id: 'fairy_kiss', name: '仙子之吻', en: 'Fairy Kiss Rose',
      img: 'assets/fl_10.webp', noLeafImg: 'assets/fl_10_noleaf.webp', cost: 24, tone: 'blush', role: 'main',
      category: 'main', stemType: 'thorny',
      colorHex: '#f7dce0', stemAnchorX: 0.48, naturalHeight: 1.00,
      careTip: '玫瑰去刺钳轻除刺叶，外层保护瓣待入瓶后再轻摘',
      note: '奶白花瓣吻上浅粉唇边，花房里最受偏爱的仙气玫瑰'
    },
    {
      id: 'lychee_rose', name: '荔枝玫瑰', en: 'Lychee Rose',
      img: 'assets/fl_11.webp', noLeafImg: 'assets/fl_11_noleaf.webp', cost: 24, tone: 'peach', role: 'main',
      category: 'main', stemType: 'thorny',
      colorHex: '#f3a18d', stemAnchorX: 0.50, naturalHeight: 0.98,
      careTip: '先去刺理叶再45°斜剪，高水位深醒更易绽出饱满甜香',
      note: '自带荔枝甜香的水润粉橘重瓣，温柔显高级'
    },
    {
      id: 'peony', name: '莎拉芍药', en: 'Sarah Peony',
      img: 'assets/fl_12.webp', noLeafImg: 'assets/fl_12_noleaf.webp', cost: 26, tone: 'blush', role: 'main',
      category: 'main', stemType: 'herb',
      colorHex: '#f5bcc7', stemAnchorX: 0.50, naturalHeight: 0.98,
      careTip: '草本粗茎45°斜剪，轻拭花苞糖蜜助重瓣大朵盛放',
      note: '蓬松云朵般的重瓣粉芍药，五月花神般的柔美主角'
    },
    {
      id: 'tulip', name: '奶油郁金香', en: 'Butter Tulip',
      img: 'assets/fl_13.webp', noLeafImg: 'assets/fl_13_noleaf.webp', cost: 16, tone: 'gold', role: 'main',
      category: 'main', stemType: 'herb',
      colorHex: '#fae0a2', stemAnchorX: 0.50, naturalHeight: 0.95,
      careTip: '草本嫩茎具向光生长性，45°轻剪低水位保持挺拔曲线',
      note: '丝滑奶黄渐层郁金香，清甜童话花束的百搭主角'
    },
    {
      id: 'ranunculus', name: '落日洋牡丹', en: 'Sunset Ranunculus',
      img: 'assets/fl_14.webp', noLeafImg: 'assets/fl_14_noleaf.webp', cost: 20, tone: 'peach', role: 'main',
      category: 'main', stemType: 'herb',
      colorHex: '#f08f5f', stemAnchorX: 0.52, naturalHeight: 0.98,
      careTip: '中空草本茎切忌泡深水，45°斜剪配浅水防止软折',
      note: '层层旋涡般的蜜桃杏色花瓣，层层叠叠尽显温柔精致'
    },
    {
      id: 'lisianthus', name: '柔波洋桔梗', en: 'Ivory Lisianthus',
      img: 'assets/fl_15.webp', noLeafImg: 'assets/fl_15_noleaf.webp', cost: 16, tone: 'white', role: 'accent',
      category: 'filler', stemType: 'herb',
      colorHex: '#f7e7d3', stemAnchorX: 0.50, naturalHeight: 1.04,
      careTip: '草本柔茎45°斜剪，轻摘弱小绿蕾让主花波浪更舒展',
      note: '香槟波浪花瓣配螺旋小花苞，最擅柔化花束过渡层次'
    },
    {
      id: 'eucalyptus', name: '银叶尤加利', en: 'Silver Eucalyptus',
      img: 'assets/fl_16.webp', cost: 12, tone: 'green', role: 'line',
      category: 'foliage', stemType: 'woody',
      colorHex: '#98b0a1', stemAnchorX: 0.50, naturalHeight: 1.06,
      careTip: '木本银叶十字破口入中水位，自然风干亦成高级干花',
      note: '清冷高级雾绿圆叶尤加利，清雅花束的灵魂雾绿配叶'
    },
    // ============ 第三批：v9 精品花艺全谱新花材（fl_17~28，共计 28 种！） ============
    {
      id: 'cappuccino_rose', name: '卡布奇诺玫瑰', en: 'Cappuccino Rose',
      img: 'assets/fl_17.webp', noLeafImg: 'assets/fl_17_noleaf.webp', cost: 24, tone: 'caramel', role: 'main',
      category: 'main', stemType: 'thorny',
      colorHex: '#cfa583', stemAnchorX: 0.50, naturalHeight: 1.00,
      careTip: '玫瑰去刺钳除刺理净下叶，45°斜剪深水醒出复古卷边',
      note: '复古拿铁焦糖色丝绒重瓣，法式油画感花束的灵魂主角'
    },
    {
      id: 'ice_blue_rose', name: '碎冰蓝玫瑰', en: 'Ice Blue Rose',
      img: 'assets/fl_18.webp', noLeafImg: 'assets/fl_18_noleaf.webp', cost: 26, tone: 'blue', role: 'main',
      category: 'main', stemType: 'thorny',
      colorHex: '#b4d6e8', stemAnchorX: 0.50, naturalHeight: 1.00,
      careTip: '去刺钳理清茎刺入中水位，切忌往蓝白花瓣直喷水雾',
      note: '霜白花心晕开星海碎冰蓝，像捧在手心的清澈冬日晴空'
    },
    {
      id: 'sunflower', name: '向日葵', en: 'Golden Sunflower',
      img: 'assets/fl_19.webp', noLeafImg: 'assets/fl_19_noleaf.webp', cost: 16, tone: 'gold', role: 'main',
      category: 'main', stemType: 'woody',
      colorHex: '#f4be32', stemAnchorX: 0.47, naturalHeight: 1.02,
      careTip: '粗纤维硬茎宜用木本枝剪十字破口，浅水防茎杆软腐',
      note: '饱满暖阳金瓣配焦糖棕蕊，一枝便点亮整间花房晴意'
    },
    {
      id: 'iceland_poppy', name: '冰岛虞美人', en: 'Iceland Poppy',
      img: 'assets/fl_20.webp', cost: 20, tone: 'peach', role: 'main',
      category: 'main', stemType: 'herb',
      colorHex: '#f18e6b', stemAnchorX: 0.47, naturalHeight: 1.04,
      careTip: '细绒草本茎45°斜剪后可轻烫切口锁乳汁，配浅水养护',
      note: '丝绸褶皱般的蜜桃橙瓣与曼妙弯茎，随微风轻轻起舞'
    },
    {
      id: 'delphinium', name: '蓝羽飞燕草', en: 'Sky Delphinium',
      img: 'assets/fl_21.webp', cost: 18, tone: 'blue', role: 'line',
      category: 'line', stemType: 'herb',
      colorHex: '#7da8e0', stemAnchorX: 0.48, naturalHeight: 1.14,
      careTip: '中空草本高茎45°斜剪配中浅水位，最擅撑起天枝骨架',
      note: '层叠晴空蓝小花顺穗而上，宛如林间振翅的蓝羽群燕'
    },
    {
      id: 'spiraea', name: '初雪小手球', en: 'Bridal Spiraea',
      img: 'assets/fl_22.webp', cost: 16, tone: 'white', role: 'line',
      category: 'line', stemType: 'woody',
      colorHex: '#f3f0e5', stemAnchorX: 0.38, naturalHeight: 1.10,
      careTip: '木本细枝用重型枝剪十字破口，勤喷薄雾维持雪瓣水润',
      note: '修长弓形枝梢缀满雪白小花团，最擅勾勒灵动东方弧线'
    },
    {
      id: 'babys_breath', name: '星云满天星', en: "Cloud Baby's Breath",
      img: 'assets/fl_23.webp', cost: 12, tone: 'white', role: 'accent',
      category: 'filler', stemType: 'herb',
      colorHex: '#f7f5ee', stemAnchorX: 0.51, naturalHeight: 1.00,
      careTip: '草本细枝45°斜剪配清爽浅水，自然晾干亦成干花云雾',
      note: '细碎星点般的奶白小花云，轻柔填满花束间的呼吸留白'
    },
    {
      id: 'chamomile', name: '田园洋甘菊', en: 'Garden Chamomile',
      img: 'assets/fl_24.webp', cost: 12, tone: 'white', role: 'accent',
      category: 'filler', stemType: 'herb',
      colorHex: '#f6d865', stemAnchorX: 0.49, naturalHeight: 0.96,
      careTip: '草本细茎喜深水醒花，务必摘净水位线下羽叶防臭水',
      note: '奶白小瓣拥着暖黄花芯，自带玛莎奶奶小院的苹果甜香'
    },
    {
      id: 'lace_flower', name: '象牙白蕾丝', en: "Queen Anne's Lace",
      img: 'assets/fl_25.webp', cost: 14, tone: 'white', role: 'accent',
      category: 'filler', stemType: 'herb',
      colorHex: '#efece0', stemAnchorX: 0.49, naturalHeight: 1.02,
      careTip: '草本嫩茎45°斜剪高水位深醒，伞状蕾丝小花会越发舒展',
      note: '伞状镂空象牙白小花网，为法式手捧披上轻盈薄纱质感'
    },
    {
      id: 'winterberry', name: '北美冬青红果', en: 'Winterberry Branch',
      img: 'assets/fl_26.webp', cost: 22, tone: 'red', role: 'accent',
      category: 'fruit', stemType: 'woody',
      colorHex: '#d93f3b', stemAnchorX: 0.52, naturalHeight: 1.08,
      careTip: '硬质木本果枝用重型枝剪十字破口，清水插养即可赏月余',
      note: '深褐枯枝缀满漆红光亮浆果，一枝勾出冬日暖炉节庆感'
    },
    {
      id: 'craspedia', name: '暖阳黄金球', en: 'Billy Buttons',
      img: 'assets/fl_27.webp', cost: 14, tone: 'gold', role: 'accent',
      category: 'fruit', stemType: 'herb',
      colorHex: '#f1c232', stemAnchorX: 0.48, naturalHeight: 1.04,
      careTip: '直立草本圆茎45°斜剪配极浅水，极易风干成不褪色金球',
      note: '圆滚滚的绒感向日金球，在花束间跳出俏皮几何节奏'
    },
    {
      id: 'fountain_grass', name: '柔雾喷泉草', en: 'Fountain Plume',
      img: 'assets/fl_28.webp', cost: 12, tone: 'caramel', role: 'line',
      category: 'fruit', stemType: 'herb',
      colorHex: '#dcc2a3', stemAnchorX: 0.48, naturalHeight: 1.10,
      careTip: '草本禾穗45°轻剪低水位插养，亦可干插展现蓬松毛绒感',
      note: '毛茸茸的燕麦焦糖色羽穗，为花束增添慵懒柔雾质感'
    }
  ];

  // 4 款 3D 粘土/釉面童话花瓶（含精确瓶口坐标与前后双层遮罩，实现花茎真正插进瓶内！）
  FLOWERS.push(...[
  {
    "id": "iris",
    "name": "雾蓝鸢尾",
    "category": "main",
    "tone": "blue",
    "colorHex": "#9895dc",
    "cost": 16,
    "stemAnchorX": 0.46,
    "en": "iris",
    "img": "assets/fl_29.webp",
    "fresh": true,
    "role": "main",
    "stemType": "herb",
    "naturalHeight": 0.96,
    "careTip": "去掉水线下的叶片，保持瓶水清洁",
    "note": "用波浪花瓣打破花束的圆轮廓"
  },
  {
    "id": "dahlia",
    "name": "珊瑚大丽花",
    "category": "main",
    "tone": "peach",
    "colorHex": "#fa8976",
    "cost": 18,
    "stemAnchorX": 0.49,
    "en": "dahlia",
    "img": "assets/fl_30.webp",
    "fresh": true,
    "role": "main",
    "stemType": "herb",
    "naturalHeight": 0.91,
    "careTip": "去掉水线下的叶片，保持瓶水清洁",
    "note": "适合放在低处作为花束重心"
  },
  {
    "id": "orchid",
    "name": "粉蝶兰",
    "category": "line",
    "tone": "pink",
    "colorHex": "#ef92ad",
    "cost": 19,
    "stemAnchorX": 0.48,
    "en": "orchid",
    "img": "assets/fl_31.webp",
    "fresh": true,
    "role": "line",
    "stemType": "herb",
    "naturalHeight": 1.07,
    "careTip": "去掉水线下的叶片，保持瓶水清洁",
    "note": "让弧形花枝伸向花束外缘"
  },
  {
    "id": "calla",
    "name": "奶霜马蹄莲",
    "category": "line",
    "tone": "white",
    "colorHex": "#ffedcf",
    "cost": 14,
    "stemAnchorX": 0.47,
    "en": "calla",
    "img": "assets/fl_32.webp",
    "fresh": true,
    "role": "line",
    "stemType": "herb",
    "naturalHeight": 1.09,
    "careTip": "去掉水线下的叶片，保持瓶水清洁",
    "note": "单枝向上，留出花苞的弧线"
  },
  {
    "id": "fern",
    "name": "薄荷铁线蕨",
    "category": "foliage",
    "tone": "green",
    "colorHex": "#9aba6d",
    "cost": 7,
    "stemAnchorX": 0.49,
    "en": "fern",
    "img": "assets/fl_33.webp",
    "fresh": true,
    "role": "accent",
    "stemType": "herb",
    "naturalHeight": 0.97,
    "careTip": "去掉水线下的叶片，保持瓶水清洁",
    "note": "小扇叶适合填补枝间空隙"
  },
  {
    "id": "blueberry",
    "name": "蓝莓果枝",
    "category": "fruit",
    "tone": "blue",
    "colorHex": "#889ccf",
    "cost": 10,
    "stemAnchorX": 0.5,
    "en": "blueberry",
    "img": "assets/fl_34.webp",
    "fresh": true,
    "role": "accent",
    "stemType": "herb",
    "naturalHeight": 0.83,
    "careTip": "去掉水线下的叶片，保持瓶水清洁",
    "note": "蓝紫果实衬托浅色花瓣"
  },
  {
    "id": "waxflower",
    "name": "粉雪蜡花",
    "category": "filler",
    "tone": "pink",
    "colorHex": "#f8b8b2",
    "cost": 9,
    "stemAnchorX": 0.5,
    "en": "waxflower",
    "img": "assets/fl_35.webp",
    "fresh": true,
    "role": "accent",
    "stemType": "herb",
    "naturalHeight": 0.9,
    "careTip": "去掉水线下的叶片，保持瓶水清洁",
    "note": "细小花苞串起相邻的主花"
  },
  {
    "id": "mimosa",
    "name": "金绒相思",
    "category": "filler",
    "tone": "gold",
    "colorHex": "#f5d05b",
    "cost": 9,
    "stemAnchorX": 0.48,
    "en": "mimosa",
    "img": "assets/fl_36.webp",
    "fresh": true,
    "role": "accent",
    "stemType": "herb",
    "naturalHeight": 0.99,
    "careTip": "去掉水线下的叶片，保持瓶水清洁",
    "note": "毛绒黄花球点亮花束边缘"
  }
]);
  FLOWERS.forEach(f=>{f.stemAnchorX=.5});
  const VESSELS = [
    {
      id: 'celadon', kind: 'vase', plush: true, name: '薄荷绞花瓶', short: '薄荷绞花',
      img: 'assets/vase_01.webp', frontImg: 'assets/vase_01_front.webp',
      unlockedDefault: true, price: 0, bonus: 1.0,
      mouthYRatio: 0.186, mouthHalfW: 0.21, scaleH: 0.38, stemRatio: 1.17, translucent: false,
      colorHex: '#b9cb9f',
      desc: '奶油绒边与薄荷绞花织纹，适合轻盈的线条花'
    },
    {
      id: 'terracotta', kind: 'vase', plush: true, name: '草莓雏菊罐', short: '草莓雏菊',
      img: 'assets/vase_02.webp', frontImg: 'assets/vase_02_front.webp',
      unlockedDefault: true, price: 0, bonus: 1.06,
      mouthYRatio: 0.218, mouthHalfW: 0.29, scaleH: 0.28, stemRatio: 1.46, translucent: false,
      colorHex: '#efaea9',
      desc: '草莓粉圈圈绒点缀钩织雏菊，宽口适合圆形花束'
    },
    {
      id: 'seaglass', kind: 'vase', plush: true, name: '雾蓝贝壳绒瓶', short: '雾蓝贝壳',
      img: 'assets/vase_03.webp', frontImg: 'assets/vase_03_front.webp',
      unlockedDefault: false, price: 95, bonus: 1.16,
      mouthYRatio: 0.078, mouthHalfW: 0.13, scaleH: 0.37, stemRatio: 1.08, translucent: false,
      colorHex: '#9fbfda',
      desc: '雾蓝罗纹与珍珠贝壳腰绳，适合轻盈的高低花束，贝壳回礼 ×1.16'
    },
    {
      id: 'pitcher', kind: 'vase', name: '蜜桃缎带花盒', short: '缎带花盒',
      img: 'assets/vase_04.webp', frontImg: 'assets/vase_04_front.webp',
      unlockedDefault: false, price: 150, bonus: 1.28,
      mouthYRatio: 0.134, mouthHalfW: 0.38, scaleH: 0.31, stemRatio: 1.28, translucent: false,
      colorHex: '#e5a89c',
      desc: '蜜桃缎面与奶白蝴蝶结，适合低矮的团花，贝壳回礼 ×1.28'
    }
  ];

  // 4 款 3D 粘土/手工纸艺手捧花壳与包装纸（后层高挑扇形衬纸 + 前层折纸口袋与蝴蝶结！）
  VESSELS.push({id:'pearl_shell',kind:'vase',name:'蜜桃珍珠贝壳瓶',short:'贝壳瓶',
    img:'assets/fl_37.webp',frontImg:'assets/fl_37.webp',unlockedDefault:true,price:0,bonus:1,
    mouthYRatio:.055,mouthHalfW:.18,scaleH:.31,stemRatio:1.04,translucent:false,
    colorHex:'#efac89',desc:'金边贝壳瓶，适合轻盈的海边小花束'});
  const WRAPS = [
    {
      id: 'kraft', kind: 'wrap', name: '复古牛皮纸花壳', short: '复古牛皮',
      img: 'assets/wrap_01.webp', frontImg: 'assets/wrap_01_front.webp',
      unlockedDefault: true, price: 0, bonus: 1.03,
      mouthYRatio: 0.39, mouthHalfW: 0.22, scaleH: 0.49, stemRatio: 0.86, translucent: false,
      colorHex: '#b9895b',
      desc: '褶皱牛皮纸配手作麻绳蝴蝶结，森系浪漫手捧花首选'
    },
    {
      id: 'cream_silk', kind: 'wrap', name: '奶油雪梨纸花壳', short: '奶油雪梨',
      img: 'assets/wrap_02.webp', frontImg: 'assets/wrap_02_front.webp',
      unlockedDefault: true, price: 0, bonus: 1.08,
      mouthYRatio: 0.43, mouthHalfW: 0.21, scaleH: 0.49, stemRatio: 0.86, translucent: false,
      colorHex: '#e8c4c8',
      desc: '奶白褶皱雪梨纸拼柔粉内衬与烟粉丝绒结，甜美治愈'
    },
    {
      id: 'sage_linen', kind: 'wrap', name: '森系雾绿棉麻花壳', short: '雾绿棉麻',
      img: 'assets/wrap_03.webp', frontImg: 'assets/wrap_03_front.webp',
      unlockedDefault: false, price: 85, bonus: 1.18,
      mouthYRatio: 0.35, mouthHalfW: 0.23, scaleH: 0.48, stemRatio: 0.86, translucent: false,
      colorHex: '#9cb296',
      desc: '雾绿棉麻纸配香槟金缎带结，清新文艺，贝壳回礼 ×1.18'
    },
    {
      id: 'lavender_lace', kind: 'wrap', name: '法式淡紫蕾丝花壳', short: '淡紫蕾丝',
      img: 'assets/wrap_04.webp', frontImg: 'assets/wrap_04_front.webp',
      unlockedDefault: false, price: 135, bonus: 1.28,
      mouthYRatio: 0.36, mouthHalfW: 0.22, scaleH: 0.48, stemRatio: 0.86, translucent: false,
      colorHex: '#beb0cb',
      desc: '梦幻淡紫花壳饰以镂空蕾丝花边与珍珠缎带，贝壳回礼 ×1.28'
    }
  ];

  function getContainerById(id) {
    return VESSELS.find((v) => v.id === id) || WRAPS.find((w) => w.id === id) || VESSELS[0];
  }

  // 12 项童话花房正向贝壳消耗升级（名器花壳 × 大厅实景软装 × 鎏金工具与星空火漆 × 留声机金片，零房租焦虑！）
  const UPGRADES = [
    { id: 'up_sage_wrap', category: 'vessel', tag: '名器花壳', name: '换取「森系雾绿棉麻花壳」', cost: 85, desc: '解锁雾绿棉麻包装纸与金丝带，花束贝壳回礼 ×1.18（玛莎奶奶心愿）', type: 'vessel', vesselId: 'sage_linen' },
    { id: 'up_seaglass', category: 'vessel', tag: '名器花壳', name: '换取「雾蓝贝壳绒瓶」', cost: 95, desc: '解锁雾蓝罗纹绒瓶，搭配珍珠贝壳腰绳，贝壳回礼 ×1.16（诺亚心愿）', type: 'vessel', vesselId: 'seaglass' },
    { id: 'up_wholesale', category: 'tool', tag: '进货契约', name: '签约「晨露花农 7 折契约」', cost: 110, desc: '全店 36 种花材换取永久享 7 折贝壳价，且每日清晨免费送来 2 枝当季鲜花', type: 'perk', wholesale: true },
    { id: 'up_dewbox', category: 'tool', tag: '花艺手作', name: '添置「黄铜花剪与保鲜台」', cost: 125, desc: '花材更水灵饱满，所有居民订单美学心意加赏永久 +25%', type: 'perk', tipBonus: 0.25 },
    { id: 'up_lace_wrap', category: 'vessel', tag: '镇店名器', name: '珍藏「法式淡紫蕾丝花壳」', cost: 135, desc: '解锁镇店蕾丝花边手捧花壳，贝壳回礼 ×1.28（薇薇安舞台心愿）', type: 'vessel', vesselId: 'lavender_lace' },
    { id: 'up_pitcher', category: 'vessel', tag: '镇店名器', name: '珍藏「蜜桃缎带花盒」', cost: 150, desc: '解锁镇店鎏金浮雕花壶，瓶花贝壳回礼 ×1.28（团圆茶话与花祭心愿）', type: 'vessel', vesselId: 'pitcher' },
    { id: 'up_dried_curtain', category: 'decor', tag: '实景软装', name: '悬挂「拱窗干花蕾丝挂帘」', cost: 160, desc: '前厅拱窗立刻垂下随风轻晃的干花蕾丝挂串，全店心意加赏永久 +12%', type: 'perk', tipBonus: 0.12, decorClass: 'decor-curtain' },
    { id: 'up_gold_shovel', category: 'tool', tag: '赶海神器', name: '锻造「鎏金赶海小木铲」', cost: 180, desc: '河湾赶海每日免费次数升至 8 铲，稀有金珠贝、漂流瓶与野生花出率大幅提高', type: 'perk', goldenShovel: true },
    { id: 'up_lantern', category: 'decor', tag: '实景软装', name: '升级「双层星光暖灯与香薰」', cost: 200, desc: '前厅实景立刻点亮双倍暖金星尘与柔光，全店基础贝壳回礼永久 +22%', type: 'perk', priceBonus: 0.22, visualGlow: true, decorClass: 'upgraded-lantern' },
    { id: 'up_counter_candle', category: 'decor', tag: '实景软装', name: '铺设「棉麻桌旗与黄铜烛台」', cost: 240, desc: '前景贝壳柜台立刻铺上刺绣棉麻桌旗并点亮摇曳烛光，全店基础回礼永久 +16%', type: 'perk', priceBonus: 0.16, decorClass: 'decor-candle' },
    { id: 'up_wax_kit', category: 'tool', tag: '限定火漆', name: '珍藏「星空与樱粉鎏金火漆盒」', cost: 260, desc: '解锁「星空绀金」与「樱粉烫金」限定火漆印色与烫金画框，美学加赏永久 +15%', type: 'perk', tipBonus: 0.15, luxuryWax: true },
    { id: 'up_gramophone', category: 'decor', tag: '实景软装', name: '安放「古董留声机与三曲金片」', cost: 300, desc: '窗台摆上旋转金盘留声机，永久解锁 3 首花房背景乐自由切换，心意加赏 +14%', type: 'perk', tipBonus: 0.14, gramophone: true, decorClass: 'decor-gramophone' }
  ];

  // 每日限量「花农晨露盲盒花篮」（持续贝壳周转乐趣：65 贝壳必开 4 枝随机精品鲜花！）
  const BLIND_BOX_META = {
    price: 65,
    dailyLimit: 2,
    stemsPerBox: 4,
    pool: [
      'peony', 'fairy_kiss', 'lychee_rose', 'ranunculus', 'lily', 'tulip', 'lisianthus', 'eucalyptus', 'gerbera',
      'cappuccino_rose', 'ice_blue_rose', 'sunflower', 'iceland_poppy', 'delphinium', 'spiraea',
      'babys_breath', 'chamomile', 'lace_flower', 'winterberry', 'craspedia', 'fountain_grass'
    ]
  };

  // 第 7 日「暖灯花祭」3 阶段筹备基金（总计 1200 贝壳：把赚到的每一枚贝壳投入全镇盛大终章！）
  const FESTIVAL_STAGES = [
    {
      stage: 1,
      cost: 250,
      title: '阶段 I · 点亮河畔长街暖灯串',
      desc: '为蜜桃湾拱窗外与河畔步道挂起暖金灯串，前厅窗外立刻点亮星光灯带，全店订单贝壳 +10%！',
      priceBonus: 0.10,
      decorClass: 'fest-stage-1'
    },
    {
      stage: 2,
      cost: 400,
      title: '阶段 II · 定制百只槐花蜜花祭茶歇',
      desc: '联手露露面包坊与玛莎奶奶筹备花祭长桌茶歇，花房垂挂庆典织带与飘落金瓣，全店订单贝壳 +14%！',
      priceBonus: 0.14,
      decorClass: 'fest-stage-2'
    },
    {
      stage: 3,
      cost: 550,
      title: '阶段 III · 搭建湖畔星空鲜花拱门',
      desc: '为第 7 日暖灯花祭立起全镇鲜花拱门，前厅绽放梦幻星尘穹顶，解锁「黄金花祭圆满终章」与全店 +18%！',
      priceBonus: 0.18,
      decorClass: 'fest-stage-3'
    }
  ];

  // 古董留声机可切换的 3 首治愈花房背景曲目
  const BGM_TRACKS = [
    { id: 'waltz', name: '晴日花房华尔兹', desc: '柔毡钢琴与三拍竖琴' },
    { id: 'lullaby', name: '细雨窗台摇篮曲', desc: '慵懒舒缓雨夜弦乐钢琴' },
    { id: 'starlight', name: '湖畔星空八音盒', desc: '清透钢片琴星光圆舞' }
  ];

  // 6 位灵动 3D 粘土童话镇居民（含专属步态、门铃花瓣色、语调音高、互动彩蛋与独立治愈暗线档案）
  const CUSTOMERS = {
    milo: {
      id: 'milo', name: '邮差少年 · 阿莫', title: '蜜桃湾的晨间送信人', img: 'assets/npc_01.webp',
      walkStyle: 'brisk', emoteIcon: '信', emoteIconKey: 'mail', greetTag: '早安呀！', byeTag: '我去送信啦~',
      arriveNote: '背着邮差包小跑推门进来啦', voicePitch: 520, petalColor: '#f7de8c',
      arcTitle: '不敢敲门的见习邮差',
      arcTotal: 2,
      arcTeaser: '刚接班老邮差时总怕送错信、不敢敲响河畔小屋的门，还有一份藏在面包香里的心意不敢开口……',
      idleRemarks: ['邮局信箱今早沾满了露水呢！', '多灵球的花店的味道隔着半条街都能闻到~', '外婆以前总说，花比人更擅长替害羞的人敲门！']
    },
    lulu: {
      id: 'lulu', name: '面包师 · 露露', title: '街角蜂蜜面包坊女孩', img: 'assets/npc_02.webp',
      walkStyle: 'bouncy', emoteIcon: '麦', emoteIconKey: 'flower', greetTag: '可颂出炉啦！', byeTag: '请你吃羊角包~',
      arriveNote: '带着刚出炉的蜂蜜麦香蹦跳进门', voicePitch: 630, petalColor: '#f8b9c2',
      arcTitle: '找回外婆失传的蜂蜜香气',
      arcTotal: 3,
      arcTeaser: '守着外婆的老面包坊，却始终解不开隔壁面粉坊大叔的心结，也正悄悄留意着每天带走最后一个可颂的邮差……',
      idleRemarks: ['今天烤了一盘蜂蜜可颂，留了一个给你！', '外婆的笔记本里写着，好面包要配好花香~', '隔壁大叔其实嘴硬心软，只是好久没人和他好好说话啦。']
    },
    arthur: {
      id: 'arthur', name: '布朗爷爷', title: '老钟表店的温柔匠人', img: 'assets/npc_03.webp',
      walkStyle: 'gentle', emoteIcon: '钟', emoteIconKey: 'lantern', greetTag: '早安小花房', byeTag: '慢慢来，保重呀',
      arriveNote: '踩着悠闲的钟摆节拍踱步而来', voicePitch: 340, petalColor: '#e9c47c',
      arcTitle: '停在十年前秋分的旧怀表',
      arcTotal: 2,
      arcTeaser: '修好了全镇每一座钟表，唯独怀里那枚刻着老伴名字的怀表停在十年前，迟迟不敢拧动发条……',
      idleRemarks: ['老怀表走得再慢，也记得花开的时节。', '店里的黄铜吊灯，跟我钟表铺里那盏真像呢。', '慢慢修剪，好花和好钟表一样急不得。']
    },
    vivian: {
      id: 'vivian', name: '薇薇安', title: '湖畔音乐小屋的小提琴手', img: 'assets/npc_04.webp',
      walkStyle: 'glide', emoteIcon: '琴', emoteIconKey: 'sparkle', greetTag: '湖风好温柔', byeTag: '音乐会见~',
      arriveNote: '伴着湖畔清风与琴声轻步而入', voicePitch: 575, petalColor: '#d4bdf2',
      arcTitle: '封箱两年的湖畔小提琴',
      arcTotal: 2,
      arcTeaser: '曾在演出中拉断琴弦后把琴锁了两年，重新拿起琴弓时手指仍在微颤，渴望一束能陪她深呼吸的花……',
      idleRemarks: ['插花高低错落的节奏，就像一首圆舞曲。', '今晚的谱架旁，想放一束会发光的小花。', '你听，店门口的风铃声是 C 大调的呢！']
    },
    martha: {
      id: 'martha', name: '玛莎奶奶', title: '爱泡洋甘菊茶的花园奶奶', img: 'assets/npc_05.webp',
      walkStyle: 'warm', emoteIcon: '茶', emoteIconKey: 'leaf', greetTag: '花香真好闻', byeTag: '来喝洋甘菊茶呀',
      arriveNote: '提着暖暖的茶香笑眯眯走进来', voicePitch: 410, petalColor: '#f9f2dc',
      arcTitle: '等孙女推门的洋甘菊小院',
      arcTotal: 3,
      arcTeaser: '花园茶桌上总多摆着一只空茶杯，那是留给在远方打拼两年未归的孙女小艾的……',
      idleRemarks: ['孩子，累了就来奶奶院子里喝杯洋甘菊茶。', '你外婆把这盏暖灯传给你，整条街都跟着暖起来啦。', '花香能飘得很远，说不定也能飘到远方孩子心里呢。']
    },
    noah: {
      id: 'noah', name: '小画家 · 诺亚', title: '总在风车坡写生的少年', img: 'assets/npc_06.webp',
      walkStyle: 'dash', emoteIcon: '画', emoteIconKey: 'palette', greetTag: '灵感来啦！', byeTag: '回去画水彩咯！',
      arriveNote: '抱着速写本风风火火冲进花房', voicePitch: 550, petalColor: '#f5a67e',
      arcTitle: '色弱少年眼里的暖光世界',
      arcTotal: 2,
      arcTeaser: '悄悄藏着轻微辨色困难的秘密，曾因“色彩不标准”怀疑自己不配画画，正从花艺光影里寻找答案……',
      idleRemarks: ['快看这个拱窗透进来的暖光，绝佳写生色温！', '原来打动人心的不是标准色卡，而是明暗与温柔！', '等我画完这一幅，给你画张多灵球的花店插画！']
    }
  };

  // 7 日「借花传话 · 点亮蜜桃湾暖灯」完整治愈主线与 6 条角色暗线剧本（14 份委托 + 14 封暖灯手写回信）
  const DAYS_SCHEDULE = [
    {
      day: 1,
      title: '第一日 · 暖灯初亮',
      lanternName: '初春破冰灯',
      orders: [
        {
          id: 'd1_1', customerId: 'milo', budget: 90,
          storyChapter: '阿莫暗线 ① · 不敢敲的门',
          flowerMeaning: '白玉兰「真挚敬意」× 烟翠垂柳「柔风破冰」',
          sealHint: '愿这瓶白玉兰替你轻轻敲开那扇门',
          dialogue: '“早安新来的花艺师！今天是我接班送信的第一天，可河畔小屋的老船匠脾气好倔，每次都把信退回来……我不敢当面敲门，能帮我用薄荷绞花插一瓶白玉兰配垂柳，放在他窗台替我打招呼吗？”',
          reqText: '建议：薄荷绞花瓶 · 含【白玉兰】+【烟翠垂柳】· 3~6枝高低错落',
          wantVessel: 'celadon', wantFlowers: ['magnolia', 'willow'], minStems: 3, maxStems: 6,
          replyHigh: '“哇！白玉兰端庄清雅、垂柳轻轻垂下来，像在替我温柔鞠躬一样——我有勇气去河畔小屋啦！”',
          replyMid: '“好清新的小瓶花！有它替我开口，老船匠肯定不会再把门关上啦！”',
          letterTitle: '来自阿莫 · 带着薄荷糖香气的明信片',
          letterBody: '花艺师！我昨天把青玉瓶花悄悄放上河畔窗台就跑了，结果今早经过时，老船匠居然主动推开门叫住我，问这瓶玉兰是谁插的，还往我邮差包里塞了两颗薄荷糖！原来花真的能替胆小鬼敲开一扇紧闭的门！',
          letterSign: '—— 不再怕敲门的见习邮差 阿莫'
        },
        {
          id: 'd1_2', customerId: 'lulu', budget: 98,
          storyChapter: '露露暗线 ① · 失传的槐花蜜',
          flowerMeaning: '奶油粉玫瑰「温柔致谢」× 淡紫绣球「重拾团圆」',
          sealHint: '愿老街的面包香与花香永远相伴',
          dialogue: '“接手外婆的面包坊后，隔壁面粉坊的严肃大叔一直板着脸说我烤不出当年的味道，其实我知道他一直偷偷帮我留最好的面粉……我想抱一束奶油雪梨纸包的粉玫瑰和淡紫绣球去道谢，帮我切到【花壳】好吗？”',
          reqText: '建议：【花壳】奶油雪梨纸花壳 · 含【奶油粉玫瑰】+【淡紫绣球】· 4~7枝甜美手捧',
          wantVessel: 'cream_silk', wantFlowers: ['rose', 'hydrangea'], minStems: 4, maxStems: 7,
          replyHigh: '“雪梨纸和蝴蝶结把玫瑰绣球包得像一份拆开会笑的礼物！我这就趁可颂还热乎给大叔送过去！”',
          replyMid: '“包装纸和花束好温柔呀，大叔嘴上不说，心里肯定会软下来哒！”',
          letterTitle: '来自露露 · 沾着一点点糖霜的小纸条',
          letterBody: '天哪花艺师！严肃大叔看到那束雪梨纸包着的粉玫瑰和绣球时，居然红着眼眶愣了好久，转身从地窖抱出一罐十年前留给我外婆的槐花蜜！原来他不是凶，只是怕老街的手艺断掉。明天我要用这罐蜜试烤新配方！',
          letterSign: '—— 开心得像发了面的面包师 露露'
        }
      ]
    },
    {
      day: 2,
      title: '第二日 · 停摆的时光',
      lanternName: '旧时光守望灯',
      orders: [
        {
          id: 'd2_1', customerId: 'arthur', budget: 112,
          storyChapter: '布朗爷爷暗线 ① · 停在秋分的怀表',
          flowerMeaning: '金秋银杏「永恒守望」× 薰衣草「静候安宁」',
          sealHint: '时间会停，但思念与花香一直都在',
          dialogue: '“老伴走后的这十年，我修好了全镇每一座钟，唯独怀里这枚刻着她名字的怀表一直停在秋分，不敢拧动发条……今天想带一束复古牛皮纸花壳包的金秋银杏配薰衣草去山坡看看她，麻烦用剪刀修出高低层次吧。”',
          reqText: '建议：【花壳】复古牛皮纸花壳 · 含【金秋银杏】+【薰衣草】· 用花剪修出层次',
          wantVessel: 'kraft', wantFlowers: ['ginkgo', 'lavender'], minStems: 3, maxStems: 6,
          replyHigh: '“牛皮纸麻绳裹着金扇与紫穗，像一封迟到了十年、终于寄出的温柔情书……谢谢你，孩子。”',
          replyMid: '“闻着薰衣草香心里静多了，老伴最喜欢这种质朴暖和的样子。”',
          letterTitle: '来自布朗爷爷 · 压着一片干银杏叶的信笺',
          letterBody: '小花艺师：山坡上的风吹过时，牛皮纸上的麻绳沙沙作响。我把花放在碑前坐了很久，忽然想起老伴以前总笑我固执——她说花每年都会重新开，日子也该继续走。今晚回到钟表铺，我把发条钥匙从抽屉最深处拿出来了。',
          letterSign: '—— 老钟表店的 布朗'
        },
        {
          id: 'd2_2', customerId: 'vivian', budget: 118,
          storyChapter: '薇薇安暗线 ① · 颤抖的琴弓',
          flowerMeaning: '淡紫绣球「轻盈宽慰」× 晨光铃兰「幸福归来」',
          sealHint: '别怕手抖，花香会陪你拉完第一弓',
          dialogue: '“其实……两年前在城里演出拉断琴弦后，我就把小提琴锁进箱子再没敢登台。今晚想试着在湖畔重新练琴，可一握琴弓手还在抖……能给我插一瓶淡紫绣球配晨光铃兰放在谱架旁，陪我找回呼吸感吗？”',
          reqText: '建议：草莓雏菊/雾蓝贝壳 · 含【淡紫绣球】+【晨光铃兰】· 4~6枝梦幻柔和',
          wantVessel: 'terracotta', wantFlowers: ['hydrangea', 'lily'], minStems: 4, maxStems: 6,
          replyHigh: '“铃兰小铃铛垂在绣球云朵旁边，看着它，心跳好像真的慢慢安静下来了……”',
          replyMid: '“好温柔的配色，今晚有它们站在谱架旁边，我一定能拉完第一个乐章！”',
          letterTitle: '来自薇薇安 · 写在五线谱背面的短笺',
          letterBody: '亲爱的花艺师：每当我的手指发僵时，就抬头看看谱架旁那几串垂落的铃兰，跟着花枝的弧度慢慢呼吸。今晚我终于完整拉完了整首曲子，而且湖畔的春雾好像也在琴声里散了一点点。谢谢你的花替我按住了发抖的弦。',
          letterSign: '—— 重拾琴弓的 薇薇安'
        }
      ]
    },
    {
      day: 3,
      title: '第三日 · 玻璃瓶里的晴天',
      lanternName: '心光晴窗灯',
      orders: [
        {
          id: 'd3_1', customerId: 'noah', budget: 132,
          storyChapter: '诺亚暗线 ① · 辨色少年的秘密',
          flowerMeaning: '粉橘非洲菊「热烈勇气」× 金秋银杏「明暗微光」',
          sealHint: '世界不必按标准色卡上色，你的暖光最动人',
          dialogue: '“小声跟你说个秘密……我有轻微红绿色弱，上次画考被人说‘颜色不标准’，我差点把画笔全收起来。我想试着画一瓶光影对比很鲜明的静物——用粉橘非洲菊、金秋银杏配银叶尤加利，如果能装进雾蓝贝壳绒瓶就太酷了！”',
          reqText: '建议：雾蓝贝壳绒瓶（花市可解锁）· 含【粉橘非洲菊】+【金秋银杏】+【银叶尤加利】',
          wantVessel: 'seaglass', wantFlowers: ['gerbera', 'ginkgo', 'eucalyptus'], minStems: 4, maxStems: 8,
          replyHigh: '“绝了！明快的花盘、金叶和雾绿尤加利，透过雾蓝贝壳隐约透出绿茎——我终于看清光影的温度了！”',
          replyMid: '“高低明暗层次好通透，这幅静物我今天一定能画得超开心！”',
          letterTitle: '来自诺亚 · 边缘涂着暖金水彩的速写卡',
          letterBody: '花艺师你太厉害了！我对着你插的这瓶花画了一整个下午，突然想通了一件事：花艺和画画一样，打动人心的从来不是冷冰冰的标准色卡，而是花瓣承接阳光时的温度！我决定不再躲着画画，下周要在小镇办人生第一场小画展！',
          letterSign: '—— 重燃画笔的 诺亚'
        },
        {
          id: 'd3_2', customerId: 'martha', budget: 136,
          storyChapter: '玛莎奶奶暗线 ① · 多摆的一只茶杯',
          flowerMeaning: '奶油粉玫瑰「温柔牵挂」× 晨光铃兰「静待归家」',
          sealHint: '院里的洋甘菊茶还温着，随时等你推门',
          dialogue: '“花园茶桌上总多摆着一只印着雏菊的瓷茶杯，那是给在城里加班两年没回家的孙女小艾留的……周末想请邻居家孩子来热闹热闹，帮我用森系雾绿花壳（或奶油雪梨纸）包一束粉玫瑰、铃兰和薰衣草，我想拍张照发给小艾看看。”',
          reqText: '建议：【花壳】森系雾绿棉麻花壳（花市可解锁）· 含【奶油粉玫瑰】+【晨光铃兰】+【薰衣草】',
          wantVessel: 'sage_linen', wantFlowers: ['rose', 'lily', 'lavender'], minStems: 4, maxStems: 8,
          replyHigh: '“雾绿棉麻纸配着粉玫瑰和铃兰，拍进照片里就像把整个春天的家都寄给了小艾！”',
          replyMid: '“又香又温柔，小艾看到照片肯定会想起奶奶院子里的茶香。”',
          letterTitle: '来自玛莎奶奶 · 带着淡淡洋甘菊清香的信',
          letterBody: '好孩子，我把你包的那束花摆在空茶杯旁拍了照发给小艾。昨晚十一点她居然给我发了好长好长的语音，说看着雾绿棉麻纸和铃兰，在地铁上偷偷红了眼眶，还说已经在请年假了……花香真的飘到她心里去啦！',
          letterSign: '—— 眼里亮晶晶的 玛莎奶奶'
        }
      ]
    },
    {
      day: 4,
      title: '第四日 · 微风里的双向奔赴',
      lanternName: '双向心动灯',
      orders: [
        {
          id: 'd4_1', customerId: 'milo', budget: 145,
          storyChapter: '阿莫暗线 ② · 绕远路带走的最后一个可颂',
          flowerMeaning: '荔枝玫瑰「清甜心动」× 仙子之吻「童话告白」',
          sealHint: '其实每天最后一个可颂，都是我绕远路去带走的',
          dialogue: '“花艺师救急！今天是露露面包坊一周年，其实……每天傍晚带走最后一个蜂蜜可颂的人都是我，可我每次一见她就紧张得只会说‘谢谢、明天见’！帮我插一瓶荔枝玫瑰、仙子之吻配奶油粉玫瑰，这次我想亲手替自己把话送出去！”',
          reqText: '建议：雾蓝贝壳绒瓶或青玉瓶 · 含【荔枝玫瑰】+【仙子之吻】+【奶油粉玫瑰】',
          wantVessel: 'seaglass', wantFlowers: ['lychee_rose', 'fairy_kiss', 'rose'], minStems: 5, maxStems: 8,
          replyHigh: '“像奶油糖霜融进晚霞里一样甜！我这就深吸一口气，堂堂正正敲开面包坊的门！”',
          replyMid: '“好浪漫的一瓶花，我的心跳声连邮差包里的铃铛都盖不住啦！”',
          letterTitle: '来自阿莫 · 盖着歪歪扭扭红心邮戳的回信',
          letterBody: '成功了！！我把花递给露露时紧张得差点同手同脚，结果她笑着说，其实早就在玻璃窗里看见我每天故意绕过两条街来带走最后一个可颂了！她说今天下午也要来多灵球的花店，偷偷给我回一份礼物！',
          letterSign: '—— 幸福到快飘起来的 阿莫'
        },
        {
          id: 'd4_2', customerId: 'lulu', budget: 148,
          storyChapter: '露露暗线 ② · 邮局窗台的蓝紫微风',
          flowerMeaning: '淡紫绣球「默契回应」× 薰衣草「安心守候」',
          sealHint: '你负责把信送到全镇，我负责留住热乎的可颂',
          dialogue: '“嘿嘿，阿莫刚刚红着脸送了我一瓶超美的玫瑰！其实我早就猜到每天绕远路带走最后一个可颂的是他啦～帮我用薄荷绞花回插一瓶淡紫绣球、烟翠垂柳和薰衣草，让他的邮局窗台吹进来的风都是蓝紫色的！”',
          reqText: '建议：薄荷绞花瓶 · 含【淡紫绣球】+【烟翠垂柳】+【薰衣草】',
          wantVessel: 'celadon', wantFlowers: ['hydrangea', 'willow', 'lavender'], minStems: 4, maxStems: 7,
          replyHigh: '“蓝紫和嫩绿搭在青玉瓶里温柔到心坎里去了，阿莫看到肯定又要脸红一整天！”',
          replyMid: '“好清凉治愈的配色呀，谢谢多灵球的花店帮我们把两颗心系在一起！”',
          letterTitle: '来自露露 · 夹着一小朵干薰衣草的回信',
          letterBody: '花艺师，我把青玉瓶花摆上邮局窗台时，阿莫特意把他的贝雷帽放在花瓶旁边拍了三张照！而且隔壁面粉坊大叔今早也来帮忙试烤了槐花蜜可颂，整条街的暖灯好像都比前几天亮了好多呢！',
          letterSign: '—— 心里甜滋滋的 露露'
        }
      ]
    },
    {
      day: 5,
      title: '第五日 · 重逢与钟声',
      lanternName: '久别重逢灯',
      orders: [
        {
          id: 'd5_1', customerId: 'martha', budget: 165,
          storyChapter: '玛莎奶奶暗线 ② · 小艾回家啦',
          flowerMeaning: '白玉兰「纯粹挚爱」× 荔枝玫瑰「久别欢喜」× 奶油郁金香「温暖归家」',
          sealHint: '欢迎回家，小院的茶杯今天不再空着啦',
          dialogue: '“好消息好消息！小艾昨晚坐夜班列车，今天中午就要推开花园木门回家啦！奶奶高兴得手都微微发抖，想请你用最珍贵的浮雕缎带花盒，插一瓶白玉兰、荔枝玫瑰和奶油郁金香，摆在茶桌正中央迎接她！”',
          reqText: '建议：蜜桃缎带花盒（花市可解锁）· 含【白玉兰】+【荔枝玫瑰】+【奶油郁金香】',
          wantVessel: 'pitcher', wantFlowers: ['magnolia', 'lychee_rose', 'tulip'], minStems: 5, maxStems: 9,
          replyHigh: '“缎带花盒盛着玉兰、荔枝玫瑰和郁金香，简直像把整个蜜桃湾的阳光都端上了团圆茶桌！”',
          replyMid: '“端庄又温暖，小艾一推开门看见这壶花肯定会扑进我怀里！”',
          letterTitle: '来自玛莎奶奶与小艾 · 祖孙俩合写的双签名信',
          letterBody: '亲爱的花艺师：小艾一进门就抱着这只缎带花盒惊呼太美了，院子里的两只洋甘菊茶杯终于重新碰在一起啦！（小艾附笔：谢谢你替奶奶把思念包进了花里，这周的暖灯花祭，我要挽着奶奶一起来逛你的花房！）',
          letterSign: '—— 玛莎奶奶 & 终于回家的小艾'
        },
        {
          id: 'd5_2', customerId: 'arthur', budget: 162,
          storyChapter: '布朗爷爷暗线 ② · 十年后重新敲响的钟',
          flowerMeaning: '落日洋牡丹「温暖新生」× 晨光铃兰「祝愿晴朗」× 烟翠垂柳「岁月绵长」',
          sealHint: '时针重新走动，春天也重新来到钟表铺',
          dialogue: '“哈哈，今天是个大日子！我亲手拧响了老伴那枚停了十年的怀表，店里八十岁的大摆钟也跟着当当敲响啦！帮我插一瓶明媚又温润的落日洋牡丹、晨光铃兰配烟翠垂柳，敬旧时光，也敬崭新的春天！”',
          reqText: '建议：蜜桃缎带花盒或青玉瓶 · 含【落日洋牡丹】+【晨光铃兰】+【烟翠垂柳】',
          wantVessel: 'pitcher', wantFlowers: ['ranunculus', 'lily', 'willow'], minStems: 4, maxStems: 8,
          replyHigh: '“蜜桃洋牡丹像刚升起的朝阳，配上铃兰和垂柳，老钟表铺一下子年轻了五十岁！”',
          replyMid: '“明媚又灵动，老头子这心里头豁然开朗啦！”',
          letterTitle: '来自布朗爷爷 · 附着一枚精致黄铜小齿轮的信',
          letterBody: '孩子：滴答、滴答……怀表走起来的声音真好听啊。我发现，让时间重新向前走，并不会忘记老伴，反而能替她多看看今年开得这么好的花。这枚打磨好的黄铜小齿轮送你做书签，祝你的暖灯永远明亮。',
          letterSign: '—— 心情晴朗的 布朗爷爷'
        }
      ]
    },
    {
      day: 6,
      title: '第六日 · 画展与小夜曲',
      lanternName: '追光星辰灯',
      orders: [
        {
          id: 'd6_1', customerId: 'noah', budget: 175,
          storyChapter: '诺亚暗线 ② · 暖金色调的个人画展',
          flowerMeaning: '淡紫绣球「梦境画布」× 白玉兰「初心澄澈」× 银叶尤加利「清朗留白」',
          sealHint: '你的眼睛看见了别人看不见的童话光色',
          dialogue: '“我的小镇个人画展明天开幕啦！这次我不再强迫自己照抄标准色卡，而是画了我眼中最温柔的暖金色蜜桃湾。想在展厅入口摆一瓶极具层次感的主景花——淡紫绣球、白玉兰、薰衣草加上银叶尤加利！”',
          reqText: '建议：雾蓝贝壳绒瓶 · 含【淡紫绣球】+【白玉兰】+【薰衣草】+【银叶尤加利】',
          wantVessel: 'seaglass', wantFlowers: ['hydrangea', 'magnolia', 'lavender', 'eucalyptus'], minStems: 5, maxStems: 9,
          replyHigh: '“这瓶花本身就是全场最耀眼的艺术品！通透、克制又充满呼吸感，大家一定会围着它拍照！”',
          replyMid: '“意境非常空灵通透，摆在展厅入口太镇场子了！”',
          letterTitle: '来自诺亚 · 画展纪念明信片',
          letterBody: '画展大成功！！你猜全场观众停留最久的是哪一幅？是我画的《拱窗下的多灵球的花店》！好多人说画里的暖金色看得心里发烫。等明晚暖灯花祭闭幕，我想把这幅原画亲手送给你挂在店里！',
          letterSign: '—— 骄傲的小画家 诺亚'
        },
        {
          id: 'd6_2', customerId: 'vivian', budget: 180,
          storyChapter: '薇薇安暗线 ② · 重登舞台的《暖灯小夜曲》',
          flowerMeaning: '莎拉芍药「盛大绽放」× 柔波洋桔梗「真诚致意」× 晨光铃兰「幸运安可」',
          sealHint: '拉响第一弓吧，整座蜜桃湾都在为你鼓掌',
          dialogue: '“画展闭幕夜，我终于接下了复出首演的邀请，要为全镇居民演奏新作《暖灯小夜曲》！请用最梦幻的法式淡紫蕾丝花壳，帮我包一束莎拉芍药、柔波洋桔梗和晨光铃兰的谢幕手捧花，这一次我的手不再抖了！”',
          reqText: '建议：【花壳】法式淡紫蕾丝花壳（花市可解锁）· 含【莎拉芍药】+【柔波洋桔梗】+【晨光铃兰】',
          wantVessel: 'lavender_lace', wantFlowers: ['peony', 'lisianthus', 'lily'], minStems: 5, maxStems: 9,
          replyHigh: '“法式蕾丝托着盛放的莎拉芍药和洋桔梗，这是我音乐生涯里捧过最温暖、最有勇气的一束花！”',
          replyMid: '“好梦幻浪漫的舞台手捧花，今晚一定要来湖畔听我演奏呀！”',
          letterTitle: '来自薇薇安 · 附着一枚淡紫丝带的音乐会节目单',
          letterBody: '安可了三次！！当我抱着那束淡紫蕾丝莎拉芍药向全镇鞠躬时，抬头看见湖畔每一扇窗里的暖灯都亮了起来。原来治愈胆怯的不是完美无瑕的技巧，而是被这么多人温柔接住的瞬间。谢谢你，我的首席花艺师！',
          letterSign: '—— 湖畔小提琴手 薇薇安'
        }
      ]
    },
    {
      day: 7,
      title: '第七日 · 暖灯花祭',
      lanternName: '全镇暖灯复明',
      orders: [
        {
          id: 'd7_1', customerId: 'lulu', budget: 198,
          storyChapter: '露露暗线 ③ · 全镇合烤的花祭庆典',
          flowerMeaning: '莎拉芍药「盛情欢聚」× 奶油郁金香「明媚祝愿」× 金秋银杏「岁岁常青」',
          sealHint: '愿蜜桃湾的每一个清晨都飘满面包香与花香',
          dialogue: '“今天是蜜桃湾最盛大的暖灯花祭！我和隔壁大叔合烤了一百只槐花蜜可颂，阿莫、布朗爷爷、诺亚和薇薇安都在广场布置暖灯！全镇委托我来请一瓶浮雕缎带花盒盛放的庆典主花：莎拉芍药、奶油郁金香、金秋银杏和烟翠垂柳！”',
          reqText: '建议：蜜桃缎带花盒 · 含【莎拉芍药】+【奶油郁金香】+【金秋银杏】+【烟翠垂柳】',
          wantVessel: 'pitcher', wantFlowers: ['peony', 'tulip', 'ginkgo', 'willow'], minStems: 6, maxStems: 9,
          replyHigh: '“太震撼了！整座蜜桃湾的童话阳光、面包香与欢笑声，好像全都盛在这只缎带花盒里了！”',
          replyMid: '“色彩好丰盛温暖，花祭广场肯定会成为全镇最幸福的角落！”',
          letterTitle: '来自蜜桃湾广场 · 全员签名的花祭请柬',
          letterBody: '广场中央的暖灯记忆树已经亮起六盏灯啦！老船匠端来了热苹果酒，大叔摆出了金黄可颂，阿莫和露露忙着给大家分花签，诺亚在画速写，薇薇安调好了琴弦——现在全镇只等花房里最后那盏暖灯亮起！',
          letterSign: '—— 蜜桃湾全体居民 敬邀'
        },
        {
          id: 'd7_2', customerId: 'martha', budget: 220,
          storyChapter: '终章 · 外婆留下的最后一盏暖灯',
          flowerMeaning: '自由花语 · 献给蜜桃湾、外婆与温柔的你自己',
          sealHint: '愿暖灯长明，愿每一份说不出口的心意都被花温柔接住',
          dialogue: '“这一周里，你用花替阿莫敲开了门、替露露找回了槐花蜜、替布朗重启了旧怀表、替薇薇安按住了颤抖的琴弦、替诺亚点亮了光影、也替我唤回了小艾……最后这第七盏暖灯没有任何限制，选你最爱的器皿与鲜花，插一瓶送给小镇、也送给自己的《暖灯之梦》吧！”',
          reqText: '终章自由创作：任意心仪花瓶/花壳与 4~9 枝童话鲜花，尽情雕琢属于你的《暖灯之梦》',
          wantVessel: null, wantFlowers: [], minStems: 4, maxStems: 9,
          replyHigh: '“你外婆在天上看见这间重新亮起的多灵球的花店，一定正笑得合不拢嘴呢。谢谢你，蜜桃湾最温柔的听花人。”',
          replyMid: '“温柔而治愈，这就是我们心中永远亮着光的童话花房。”',
          letterTitle: '外婆夹在花艺手账末页的信 · 《多灵球的花店的秘密》',
          letterBody: '亲爱的孩子：如果你读到这封信，说明蜜桃湾的七盏暖灯已经全部被你亲手重新点亮了。花艺从来不只是把花插进瓶子——它是替笨拙的人类说出爱、告别、勇气与原谅的魔法。从此以后，这间多灵球的花店永远属于你，随时欢迎为路过的每一位旅人插一束会发光的花。',
          letterSign: '—— 永远爱你的 外婆'
        }
      ]
    }
  ];

  // 三轴童话花艺美学评审引擎（心意契合 40 + 高低层次 35 + 色彩和声 25 = 100分）
  function evaluateBouquet(stems, vesselId, order, unlockedVessels) {
    const usedIds = stems.map((s) => s.flowerId);
    const uniqueIds = [...new Set(usedIds)];
    const notes = [];

    // 1. 心意契合（满分 40）
    let intent = 20;
    if (order.wantFlowers && order.wantFlowers.length > 0) {
      let matched = 0;
      order.wantFlowers.forEach((fid) => {
        if (usedIds.includes(fid)) matched++;
      });
      const ratio = matched / order.wantFlowers.length;
      intent = Math.round(12 + ratio * 22);
      if (ratio === 1) notes.push('精准命中客人心仪花材');
      else if (ratio > 0) notes.push('部分契合客人点单花材');
    } else {
      intent = order.openDesign || uniqueIds.length >= 3 ? 34 : 26;
      notes.push('自由创作主题饱满浪漫');
    }

    const containerObj = getContainerById(vesselId);
    if (order.wantVessel) {
      if (vesselId === order.wantVessel) {
        intent = Math.min(40, intent + 6);
        notes.push(containerObj.kind === 'wrap' ? '花壳包装纸与花束氛围绝配' : '花瓶器皿与心愿绝配');
      } else if (!unlockedVessels.includes(order.wantVessel)) {
        intent = Math.min(40, intent + 4);
      }
    } else {
      intent = Math.min(40, intent + 6);
    }

    // 2. 高低错落与空间层次（满分 35）
    let comp = 16;
    const count = stems.length;
    if (count >= (order.minStems || 3) && count <= (order.maxStems || 9)) {
      comp += 8;
    } else if (count >= 2) {
      comp += 4;
    }

    // 计算高度差 + 水平扇形展开跨度（鼓励用剪刀修出长短 + 拖出舒展弧度）
    if (count >= 2) {
      const heights = stems.map((s) => s.heightScale);
      const hSpread = Math.max(...heights) - Math.min(...heights);
      const xPositions = stems.map((s) => s.xOffset);
      const xSpread = Math.max(...xPositions) - Math.min(...xPositions);
      const tilts = stems.map((s) => s.angle);
      const aSpread = Math.max(...tilts) - Math.min(...tilts);

      if (hSpread >= 0.16) {
        comp += 6;
        notes.push('高低修剪错落极富节奏感');
      } else if (hSpread >= 0.08) {
        comp += 4;
      }

      if (xSpread >= 0.28 || aSpread >= 0.35) {
        comp += 5;
        notes.push('花枝扇形舒展层次动人');
      } else {
        comp += 2;
      }
    }
    comp = Math.min(35, comp);

    // 3. 色彩和声与品种搭配（满分 25，兼容 caramel/blue/red 等 28 花材暖冷调色盘）
    let harmony = 12;
    const stemMetas = stems.map((s) => FLOWERS.find((x) => x.id === s.flowerId)).filter(Boolean);
    const roles = new Set(stemMetas.map((f) => f.role || 'main'));
    const categories = new Set(stemMetas.map((f) => f.category || 'main'));
    const tones = new Set(stemMetas.map((f) => f.tone || 'white'));

    if (roles.has('main') && (roles.has('line') || roles.has('accent'))) {
      harmony += 7;
      if (categories.size >= 3) {
        notes.push('主花、线条与填充果叶层层递进');
      } else {
        notes.push('主花与线条衬枝相得益彰');
      }
    } else if (uniqueIds.length >= 2) {
      harmony += 4;
    }

    const WARM_TONES = new Set(['blush', 'peach', 'gold', 'caramel', 'red']);
    const COOL_TONES = new Set(['blue', 'purple', 'green']);
    const NEUTRAL_TONES = new Set(['white', 'green', 'caramel']);
    const toneArr = [...tones];
    const allWarmOrNeutral = toneArr.every((t) => WARM_TONES.has(t) || NEUTRAL_TONES.has(t));
    const allCoolOrNeutral = toneArr.every((t) => COOL_TONES.has(t) || NEUTRAL_TONES.has(t));
    const isFrenchContrast = (tones.has('caramel') && tones.has('blue'))
      || (tones.has('red') && (tones.has('gold') || tones.has('green') || tones.has('white')))
      || (tones.has('blue') && tones.has('gold'));

    if (tones.size >= 2 && tones.size <= 4) {
      harmony += 6;
      if (tones.has('caramel') && tones.has('blue')) {
        notes.push('焦糖拿铁撞碎冰蓝的法式高级配色');
      } else if (tones.has('red') && (tones.has('gold') || tones.has('caramel') || tones.has('white'))) {
        notes.push('冬青红果点亮暖调庆典氛围');
      } else if (allCoolOrNeutral && tones.has('blue')) {
        notes.push('清冷晴蓝与柔白交织的空灵配色');
      } else if (allWarmOrNeutral && tones.has('caramel')) {
        notes.push('法式复古焦糖暖调温润耐看');
      } else if (allWarmOrNeutral || allCoolOrNeutral || isFrenchContrast) {
        notes.push('童话莫兰迪配色柔和高级');
      } else {
        notes.push('花束色块明快丰富富有层次');
      }
    } else if (tones.size === 1) {
      harmony += 4;
    } else {
      harmony += isFrenchContrast ? 4 : 3;
    }
    harmony = Math.min(25, harmony);

    // 4. 鼓励自由发挥机制：即便玩家不按建议花材、凭个人灵感插出高审美构图与和谐配色，一样能触发灵感惊喜加分拿 S 级！
    let freestyleSurprise = false;
    const usedDeleaf = stems.some((s) => s.noLeaf);
    if (order.wantFlowers && order.wantFlowers.length > 0 && intent < 36) {
      if (comp >= 27 && harmony >= 20 && uniqueIds.length >= 2) {
        const bonus = (comp >= 30 && harmony >= 23) ? 14 : 10;
        intent = Math.min(39, Math.max(intent + bonus, 34 + (usedDeleaf ? 3 : 0)));
        freestyleSurprise = true;
        notes.unshift('自由发挥的专属创意惊艳了客人');
      }
    }

    const total = Math.min(100, intent + comp + harmony);
    let grade = 'B';
    let title = '暖心童话瓶花';
    if (total >= 90) {
      grade = 'S';
      title = freestyleSurprise ? '自由灵感花艺大师' : '童话花艺宗师';
    } else if (total >= 78) {
      grade = 'A';
      title = freestyleSurprise ? '巧思微光雅作' : '治愈微光雅作';
    } else if (total < 62) {
      grade = 'C';
      title = '清新初绽小束';
    }

    // 提取 5 枚代表色卡点用于童话明信片
    const swatches = [];
    swatches.push(containerObj.colorHex || '#8ab097');
    uniqueIds.forEach((fid) => {
      const f = FLOWERS.find((x) => x.id === fid);
      if (f && swatches.length < 5) swatches.push(f.colorHex);
    });
    const defaults = ['#f2e7d5', '#8aa876', '#e6b2be', '#c2b8e0'];
    let di = 0;
    while (swatches.length < 5) swatches.push(defaults[di++ % defaults.length]);

    return { total, intent, comp, harmony, grade, title, notes: notes.slice(0, 3), swatches };
  }

  // 4 级花房星级进阶体系（随点亮心灯数与成交额自动晋升，提供真实贝壳回礼加成！）
  const SHOP_RANKS = [
    { level: 1, stars: '★', starCount: 1, iconKey: 'star', name: '见习花师', minLit: 0, bonus: 0, desc: '刚点亮第一盏古铜吊灯的小花房' },
    { level: 2, stars: '★★', starCount: 2, iconKey: 'star', name: '街角人气花馆', minLit: 3, bonus: 0.08, desc: '蜜桃湾巷口口碑渐起，全店贝壳回礼 +8%' },
    { level: 3, stars: '★★★', starCount: 3, iconKey: 'star', name: '蜜桃湾听花名店', minLit: 7, bonus: 0.16, desc: '全镇居民口口相传的治愈驿站，全店贝壳回礼 +16%' },
    { level: 4, stars: '★★★★', starCount: 4, iconKey: 'star', name: '童话金灯花艺殿堂', minLit: 12, bonus: 0.25, desc: '暖灯长明的童话传奇花房，全店贝壳回礼 +25%' }
  ];

  // 7 日天气光影氛围与花市流行色风向（含干净无 Emoji 文案 + weatherIconKey 供手绘 SVG 图标配对）
  const DAILY_WEATHER = [
    { id: 'sunny', weatherIconKey: 'sun', label: '晴窗晨露', trendText: '清雅白绿系 +20%', bonusTones: ['white', 'green'], bonusRate: 0.20, moodClass: 'weather-sunny' },
    { id: 'rain', weatherIconKey: 'rain', label: '细雨暖灯', trendText: '温柔紫蓝粉系 +22%', bonusTones: ['lavender', 'purple', 'blue', 'pink', 'blush', 'rose'], bonusRate: 0.22, moodClass: 'weather-rain' },
    { id: 'sunset', weatherIconKey: 'sunset', label: '鎏金午后', trendText: '复古焦糖金橘系 +25%', bonusTones: ['peach', 'gold', 'caramel', 'red'], bonusRate: 0.25, moodClass: 'weather-sunset' },
    { id: 'sunny', weatherIconKey: 'sun', label: '微风花信', trendText: '甜美粉桃焦糖系 +22%', bonusTones: ['pink', 'blush', 'peach', 'rose', 'caramel'], bonusRate: 0.22, moodClass: 'weather-sunny' },
    { id: 'sunset', weatherIconKey: 'sun', label: '暖阳重逢', trendText: '暖金红果奶白系 +24%', bonusTones: ['white', 'gold', 'pink', 'blush', 'red', 'caramel'], bonusRate: 0.24, moodClass: 'weather-sunset' },
    { id: 'rain', weatherIconKey: 'rain', label: '湖畔薄雾', trendText: '梦幻蓝紫白系 +25%', bonusTones: ['lavender', 'purple', 'blue', 'white', 'green'], bonusRate: 0.25, moodClass: 'weather-rain' },
    { id: 'sunset', weatherIconKey: 'sunset', label: '暖灯花祭夜', trendText: '全色系庆典 +30%', bonusTones: ['white', 'pink', 'blush', 'lavender', 'purple', 'green', 'rose', 'gold', 'peach', 'caramel', 'blue', 'red'], bonusRate: 0.30, moodClass: 'weather-sunset' }
  ];

  // 每单专属「轻声细问一句」二段隐藏心事 + 部分关卡的「旧花焕新急救」玩法变奏
  const ORDER_EXTRAS = {
    d1_1: {
      askBtn: '细问老船匠的脾气',
      askReply: '“其实……我偷偷观察过，老船匠每天清晨都会擦拭窗台，只是没人肯停下来听他讲以前航海的事。如果白玉兰修出高低落差、让垂柳轻轻探出瓶口，他一定会多看两眼！”',
      askHint: '知心情报：修剪一枝短白玉兰 + 保留飘逸垂柳，阿莫愿多赠知心回礼 +25 贝壳！',
      askBonus: 25
    },
    d1_2: {
      askBtn: '细问大叔为什么板着脸',
      askReply: '“外婆生前和大叔约好一起复刻老槐花蜜可颂，可外婆走后他一直觉得是我忘了老配方……要是把粉玫瑰去叶打理干净、跟绣球紧紧挨着，就像把两家老铺重新靠在一起！”',
      askHint: '知心情报：用「去叶」把主花打理清爽，露露愿多赠知心回礼 +25 贝壳！',
      askBonus: 25
    },
    d2_1: {
      askBtn: '细问那枚停摆的怀表',
      askReply: '“怀表盖里还夹着一片十年前的干银杏叶呢……爷爷手里这束旧花放了一早有点散乱了，麻烦你帮我先剪短理顺旧花枝、去掉杂叶，再添上新鲜银杏与薰衣草包进牛皮纸吧！”',
      askHint: '知心情报 · 旧花焕新急救：花台已预插 2 枝杂乱旧花，修剪去叶并添新花即可起死回生（+28 贝壳）！',
      askBonus: 28,
      rescueMode: true,
      rescueTip: '【旧花急救挑战】布朗爷爷带来了 2 枝散乱旧花！先用「剪短 / 去叶」整理旧枝，再添新鲜花材完成焕新！',
      rescueStems: [
        { flowerId: 'lavender', xOffset: -0.04, angle: 0.02, heightScale: 1.04, yLift: 0, flipX: false, noLeaf: false, zLayer: 1 },
        { flowerId: 'ginkgo', xOffset: 0.03, angle: -0.02, heightScale: 1.03, yLift: 0, flipX: false, noLeaf: false, zLayer: 2 }
      ]
    },
    d2_2: {
      askBtn: '轻声安慰薇薇安',
      askReply: '“谢谢你没有问我为什么两年不拉琴……其实断弦那天我以为大家都在笑我，可后来听说小镇的人一直在等我再拉一次。如果铃兰微微斜垂在绣球一侧，就像琴弓轻轻落下的弧度。”',
      askHint: '知心情报：把铃兰轻斜摆在绣球侧翼营造呼吸感，知心回礼 +26 贝壳！',
      askBonus: 26
    },
    d3_1: {
      askBtn: '细问诺亚眼里的色彩',
      askReply: '“我分不太清某些相近的红和绿，但我对明暗反差和光影超级敏感！要是能把明艳的非洲菊和银杏拉开明显的高低层次，再插一点雾绿尤加利压底，我一眼就能画出最绝的光感！”',
      askHint: '知心情报：拉开主花与叶材的强烈高低对比，诺亚愿加赏 +30 贝壳！',
      askBonus: 30
    },
    d3_2: {
      askBtn: '细问孙女小艾的近况',
      askReply: '“哎，小艾前天发消息说加班加到连春天开了什么花都忘了……我想拍一张带着晨露气息的雾绿手捧花发给她，最好能把玫瑰、铃兰和薰衣草排得像一小片随身花园。”',
      askHint: '知心情报：三花错落成圆润小花园手捧，玛莎奶奶加赏 +28 贝壳！',
      askBonus: 28
    },
    d4_1: {
      askBtn: '帮阿莫打气出主意',
      askReply: '“真的吗？我刚才紧张到把两枝花胡乱塞进瓶子结果歪七扭八的！求花艺师帮我把瓶里这两枝歪花救回来，再补上荔枝玫瑰和仙子之吻，我今天一定要对露露说出心里话！”',
      askHint: '知心情报 · 急救改造：帮阿莫整理他紧张塞歪的 2 枝花，再补配告白主花（+32 贝壳）！',
      askBonus: 32,
      rescueMode: true,
      rescueTip: '【告白花束急救】阿莫紧张把 2 枝花塞歪啦！快拖动摆正、修剪去叶，再添【荔枝玫瑰】和【仙子之吻】助他告白！',
      rescueStems: [
        { flowerId: 'rose', xOffset: 0.42, angle: 0.34, heightScale: 1.02, yLift: 0, flipX: false, noLeaf: false, zLayer: 1 },
        { flowerId: 'magnolia', xOffset: -0.40, angle: -0.32, heightScale: 1.04, yLift: 0, flipX: false, noLeaf: false, zLayer: 2 }
      ]
    },
    d4_2: {
      askBtn: '笑着打趣露露',
      askReply: '“哎呀别笑我啦！其实我也偷偷多烤了一只撒满紫苏糖霜的小牛角包，准备插在青玉瓶旁边一起送去邮局。蓝紫绣球配垂柳，正好配阿莫浅棕色的邮差外套呢！”',
      askHint: '知心情报：蓝紫与翠绿交错呼应，露露开心加赏 +30 贝壳！',
      askBonus: 30
    },
    d5_1: {
      askBtn: '问问小艾最爱的花',
      askReply: '“小艾小时候最爱把奶油郁金香和荔枝玫瑰混插在窗台，说像奶油草莓蛋糕一样甜！这次用缎带花盒盛满白玉兰、荔枝玫瑰和郁金香，她推门肯定一眼落泪！”',
      askHint: '知心情报：缎带花盒配奶白蜜桃甜美层次，知心加赏 +34 贝壳！',
      askBonus: 34
    },
    d5_2: {
      askBtn: '听爷爷讲老摆钟的故事',
      askReply: '“这架摆钟是我们结婚那年买下的，一晃八十年了。老头子今天特别开心，洋牡丹要剪得错落精神，就像重新滴答走动的指针一样有朝气！”',
      askHint: '知心情报：修出精神饱满的高低落差，布朗爷爷加赏 +32 贝壳！',
      askBonus: 32
    },
    d6_1: {
      askBtn: '聊聊画展最得意的那幅画',
      askReply: '“偷偷剧透：主展墙正中间画的就是多灵球的花店的拱窗！所以展厅入口这瓶花一定要有‘通透留白’，千万别插太挤，给淡紫绣球和白玉兰留一点呼吸感！”',
      askHint: '知心情报：适当给主花「去叶」留白，诺亚加赏 +35 贝壳！',
      askBonus: 35
    },
    d6_2: {
      askBtn: '问问今晚的返场曲目',
      askReply: '“返场曲名字叫《暖灯下的回信》，是写给全镇、也写给你的！蕾丝花壳里的莎拉芍药和洋桔梗一定要优雅饱满，我要抱着它向整片湖畔鞠躬！”',
      askHint: '知心情报：淡紫蕾丝配盛放芍药与灵动铃兰，薇薇安加赏 +36 贝壳！',
      askBonus: 36
    },
    d7_1: {
      askBtn: '听听花祭广场的热闹筹备',
      askReply: '“大家把七盏古铜灯都擦得锃亮，广场长桌上摆满了一百只热腾腾的槐花蜜可颂！这壶庆典主花越丰盛灿烂越好，全镇人都会围着它许愿呢！”',
      askHint: '知心情报：四季花材丰盛错落，庆典加赏 +40 贝壳！',
      askBonus: 40
    },
    d7_2: {
      askBtn: '听奶奶讲外婆当年的故事',
      askReply: '“你外婆开店第一天也像你一样，守着这盏古铜吊灯说‘我想替嘴笨的人们包一束会说话的花’。今天最后这束花不用顾虑任何要求，插一束你最想送给自己的花吧！”',
      askHint: '终章祝福：完全自由倾注你的审美，解锁外婆终章长信 +50 贝壳暖灯贺礼！',
      askBonus: 50
    }
  };

  // 6 个「蜜桃湾午后奇遇」二选一随机事件（单间穿插，打破单调、丰满节奏与经济策略）
  const TOWN_EVENTS = [
    {
      id: 'ev_farmer',
      kicker: 'MORNING CART · 蜜桃湾午后奇遇',
      icon: '篮',
      iconKey: 'basket',
      title: '晨露花农的惊喜特价花篮',
      desc: '推着独轮车的老花农路过拱窗，笑眯眯地敲了敲木门：“今早摘多了 4 枝当季精选花材（莎拉芍药、荔枝玫瑰、落日洋牡丹、仙子之吻各 1 枝，值 80 贝壳！），只要 38 枚贝壳 打包带走，要收下吗？”',
      optA: { label: '用 38 贝壳打包换下 4 枝精选鲜花（超值）', cost: 38, rewardStock: { peony: 1, lychee_rose: 1, ranunculus: 1, fairy_kiss: 1 }, toast: '大丰收！用 38 贝壳换回 4 枝精选鲜花，花架顿时丰盈起来！' },
      optB: { label: '婉拒花篮，送老花农一杯热茶（免费获赠 1 枝尤加利）', cost: 0, rewardStock: { eucalyptus: 1 }, toast: '老花农笑呵呵塞给你 1 枝新鲜【银叶尤加利】作为谢礼！' }
    },
    {
      id: 'ev_raincat',
      kicker: 'PORCH VISITOR · 蜜桃湾午后奇遇',
      icon: '雨',
      iconKey: 'rain',
      title: '躲雨的小橘猫与突然落下的春雨',
      desc: '窗外忽然飘起温柔细雨，一只湿漉漉的小橘猫蜷在花房门廊下发抖。给它裹上干毛巾并泡一小碟温羊奶吗？',
      optA: { label: '擦干小猫并喂温羊奶（-15 贝壳 · 触发「细雨暖灯」氛围 + 全日心意回礼 +25%）', cost: 15, weatherOverride: 'rain', tempTipBonus: 0.25, toast: '小橘猫发出呼噜声趴在门廊打盹！窗外细雨绵绵，今日所有订单心意回礼额外 +25%！' },
      optB: { label: '为它撑起门廊遮雨小伞（免费 · 收获客人掉落的珍珠贝壳 +20 贝壳）', cost: 0, rewardCoins: 20, toast: '小橘猫蹭了蹭你的鞋尖，衔来一枚亮晶晶的发光贝壳 +20 贝壳！' }
    },
    {
      id: 'ev_boatman',
      kicker: 'NEIGHBOR GIFT · 暖心回礼事件',
      icon: '糖',
      iconKey: 'sparkle',
      title: '河畔老船匠托人送来的薄荷糖罐',
      desc: '邮差窗口传来轻叩——之前总板着脸的河畔老船匠托人送来一只装满薄荷糖与干薰衣草的玻璃罐，还附了张纸条：“上次那瓶白玉兰，让冷清十年的河畔小屋暖和起来了。”',
      optA: { label: '收下糖罐摆上花房柜台（获得感谢回礼 +45 贝壳 + 薰衣草 ×2）', cost: 0, rewardCoins: 45, rewardStock: { lavender: 2 }, toast: '收到老船匠的暖心回礼：+45 贝壳与新鲜【薰衣草】×2！' },
      optB: { label: '把糖罐分给路过的小镇孩子（获赠 3 枝当季精选鲜花）', cost: 0, rewardStock: { tulip: 1, gerbera: 1, lisianthus: 1 }, toast: '孩子们开心地捧来【郁金香、非洲菊、洋桔梗】各 1 枝回赠给你！' }
    },
    {
      id: 'ev_traveler',
      kicker: 'MYSTERY PASSERBY · 蜜桃湾午后奇遇',
      icon: '旅',
      iconKey: 'flower',
      title: '风尘仆仆的远方旅人换一枝随身花',
      desc: '一位背着复古皮箱的旅人推门探头：“赶火车来不及等一整束啦，能挑一枝带着露水的鲜花别在我大衣领口吗？让我把蜜桃湾的春天带去下一座城。”',
      optA: { label: '赠出 1 枝库存鲜花并亲手系上麻绳（收获旅人珍藏贝壳回礼 +52 贝壳）', cost: 0, spendAnyFlower: true, rewardCoins: 52, toast: '旅人把花别在领口微笑告别，留下了珍藏的发光贝壳 +52 贝壳！' },
      optB: { label: '免费赠他一枚干花书签（旅人留下一张异国花艺明信片 +22 贝壳）', cost: 0, rewardCoins: 22, toast: '旅人惊喜致谢，留下了 +22 贝壳暖灯贝壳回礼！' }
    },
    {
      id: 'ev_miller',
      kicker: 'OLD STREET BOND · 暖心回礼事件',
      icon: '蜜',
      iconKey: 'mistHoney',
      title: '隔壁面粉坊大叔搬来了一罐槐花蜜',
      desc: '严肃的面粉坊大叔今天难得满脸笑意地站在门廊：“露露那丫头托你的花把话说到我心坎里了！这罐陈年槐花蜜送给花房泡茶，以后换取花材包装我帮你打招呼！”',
      optA: { label: '开心收下并请大叔喝杯花茶（获得 +40 贝壳与粉玫瑰/白玉兰各 +1）', cost: 0, rewardCoins: 40, rewardStock: { rose: 1, magnolia: 1 }, toast: '老街情谊满满！收获 +40 贝壳与【奶油粉玫瑰、白玉兰】各 1 枝！' },
      optB: { label: '提议把槐花蜜分一半给露露烤新面包（全镇好评，获得 +55 贝壳暖灯口碑回礼）', cost: 0, rewardCoins: 55, toast: '整条老街都飘满槐花蜜可颂香气！收获全街人气贝壳回礼 +55 贝壳！' }
    },
    {
      id: 'ev_sunset_light',
      kicker: 'GOLDEN HOUR · 蜜桃湾午后奇遇',
      icon: '暮',
      iconKey: 'sunset',
      title: '风车坡吹来一阵金色落日微风',
      desc: '午后阳光忽然变成蜂蜜般的暖金色，拱窗外的风车缓缓转动，小镇广场传来悠扬的小提琴试音。要趁着这阵金色微风，把花房窗户再推开一寸吗？',
      optA: { label: '推开拱窗迎进落日金风（切换「鎏金午后」氛围 + 获赠金秋银杏×2 & 洋牡丹×1）', cost: 0, weatherOverride: 'sunset', rewardStock: { ginkgo: 2, ranunculus: 1 }, toast: '金色晚风洒满原木柜台！顺手采回【金秋银杏】×2 与【落日洋牡丹】×1！' },
      optB: { label: '点旺古铜暖灯迎接晚客（今日剩余订单美学心意回礼额外 +20%）', cost: 0, tempTipBonus: 0.20, toast: '暖灯摇曳生辉，今日剩余订单美学心意回礼额外 +20%！' }
    }
  ];

  // 6 位居民「以物易物」专属柜台纪念信物（首次治愈该居民后亲手留下，直接摆上前景实木柜台并永久生效治愈加成）
  const KEEPSAKES = {
    milo: {
      id: 'ks_milo', customerId: 'milo', icon: '邮', iconKey: 'mail', name: '蓝漆旧邮票',
      from: '邮差阿莫的回礼',
      story: '阿莫鼓起勇气敲开河畔小屋门后，把老船匠送他的第一枚蓝漆船锚邮票留在了你的贝壳柜台上。',
      perkText: '花房魔力：每次交付额外收获 +8 枚暖心贝壳',
      flatBonus: 8
    },
    lulu: {
      id: 'ks_lulu', customerId: 'lulu', icon: '蜜', iconKey: 'mistHoney', name: '陈年槐花蜜',
      from: '面包师露露的回礼',
      story: '隔壁大叔从地窖抱出的十年槐花蜜，露露分装了一小罐摆在柜台，整间花房都飘着微甜的暖香。',
      perkText: '花房魔力：所有花束美学心意加赏永久 +8%',
      tipRateBonus: 0.08
    },
    arthur: {
      id: 'ks_arthur', customerId: 'arthur', icon: '轮', iconKey: 'gear', name: '黄铜小发条',
      from: '布朗爷爷的回礼',
      story: '爷爷亲手打磨的一枚金色钟表发条，提醒着你：花每年都会重新开，停住的时间也会重新流动。',
      perkText: '花房魔力：所有花束基础贝壳回礼永久 +8%',
      priceRateBonus: 0.08
    },
    vivian: {
      id: 'ks_vivian', customerId: 'vivian', icon: '弦', iconKey: 'sparkle', name: '湖畔松香盒',
      from: '薇薇安的回礼',
      story: '装着淡琥珀色提琴松香的小圆木盒，轻轻一闻，仿佛能听见晚风掠过湖畔琴弦的温柔和声。',
      perkText: '花房魔力：每次交付额外收获 +10 枚暖心贝壳',
      flatBonus: 10
    },
    noah: {
      id: 'ks_noah', customerId: 'noah', icon: '彩', iconKey: 'palette', name: '暖金水彩碟',
      from: '小画家诺亚的回礼',
      story: '诺亚把自己最舍不得用的那一格蜂蜜暖金色水彩留在柜台上：“这是我眼里多灵球的花店的颜色！”',
      perkText: '花房魔力：所有花束美学心意加赏永久 +10%',
      tipRateBonus: 0.10
    },
    martha: {
      id: 'ks_martha', customerId: 'martha', icon: '茶', iconKey: 'leaf', name: '洋甘菊茶罐',
      from: '玛莎奶奶的回礼',
      story: '印着小雏菊的暖白陶茶罐，每当你在花房插花累了，泡一杯温热洋甘菊，连心跳都慢慢柔软下来。',
      perkText: '花房魔力：全店贝壳回礼永久 +12%',
      priceRateBonus: 0.12
    }
  };

  // 主标题页诗意短句（一句收束，留白给阳光花房实景）
  const TITLE_EPIGRAPH = '我是多灵球。今天，想把花送给谁？';

  // 7 日绘本章节开幕卡（从都市倦怠归乡到与外婆暖灯和解的温柔七日弧光）
  const DAY_CURTAINS = [
    {
      day: 1,
      chapter: '第一章',
      title: '暖灯初亮',
      subtitle: '多灵球的花店，今天开张',
      quote: '“人累到说不出话时，手会先替心找到出口。”'
    },
    {
      day: 2,
      chapter: '第二章',
      title: '停摆的时光',
      subtitle: '细雨叩窗与不敢拧动的旧发条',
      quote: '“停在原地也没关系，修剪掉倦枝，旧时光也能重新呼吸。”'
    },
    {
      day: 3,
      chapter: '第三章',
      title: '玻璃瓶里的晴天',
      subtitle: '不按标准色卡上色的午后暖光',
      quote: '“打动人心的从来不是标准答案，而是花瓣承接阳光时的温度。”'
    },
    {
      day: 4,
      chapter: '第四章',
      title: '微风里的双向奔赴',
      subtitle: '绕远路带走的最后一个蜂蜜可颂',
      quote: '“有些话藏在嘴边太久，交给一束带着晨露的花，风会替你递过去。”'
    },
    {
      day: 5,
      chapter: '第五章',
      title: '重逢与钟声',
      subtitle: '不再空着的雏菊茶杯与重响的摆钟',
      quote: '“让指针重新走动不会忘记旧日，反而能替所爱之人多看一眼春天。”'
    },
    {
      day: 6,
      chapter: '第六章',
      title: '画展与小夜曲',
      subtitle: '湖畔薄雾里亮起的拱窗微光',
      quote: '“你以为自己只是躲进花房避雨，却不知这盏暖灯早已照亮了整条街。”'
    },
    {
      day: 7,
      chapter: '第七章',
      title: '暖灯花祭',
      subtitle: '七盏心灯齐明，归途即是故乡',
      quote: '“原以为七天只是暂停，原来把温柔递出去的每一刻，自己也早被悄悄接住。”'
    }
  ];

  // 7 篇第一人称「店主手记」：随天数逐页解锁，记录“治愈小镇，也被小镇温柔治愈”的归乡心路
  const PROTAGONIST_DIARY = [
    {
      day: 1,
      dateLabel: '归乡第 1 日 · 初春',
      title: '推开外婆的木门',
      weatherIcon: '晴晨',
      weatherIconKey: 'sun',
      entry: '离开写字楼那天，我把枯萎的窗台绿植丢在楼下，只想回外婆的老花房安静躲七天。今早擦亮古铜吊灯时指尖还发凉，直到替阿莫插完白玉兰、又闻到露露送来的热可颂香——原来专注握着花剪的十分钟里，我一次也没想起未读工作群。'
    },
    {
      day: 2,
      dateLabel: '归乡第 2 日 · 细雨',
      title: '慢下来也没关系',
      weatherIcon: '细雨',
      weatherIconKey: 'rain',
      entry: '春雨打在拱窗上沙沙作响。布朗爷爷把散乱的旧银杏和薰衣草交给我修剪，薇薇安说她两年没敢碰琴弓。看着旧花枝剪去倦叶后重新挺立，我忽然原谅了自己过去一年的精疲力竭——原来允许时间停一会儿，花还是会再开的。'
    },
    {
      day: 3,
      dateLabel: '归乡第 3 日 · 鎏金',
      title: '不必按色卡生活',
      weatherIcon: '鎏金',
      weatherIconKey: 'sunset',
      entry: '诺亚小声说他怕自己“色彩不标准”，玛莎奶奶在为城里加班的孙女留着空茶杯。听着听着眼眶忽然发酸——那个在末班地铁里忘了春天的人，不就是上周的我吗？把非洲菊插进雾蓝贝壳时，我第一次觉得，活成自己的暖色就很好。'
    },
    {
      day: 4,
      dateLabel: '归乡第 4 日 · 微风',
      title: '笨拙也很可爱',
      weatherIcon: '微风',
      weatherIconKey: 'sun',
      entry: '阿莫紧张得把告白玫瑰塞得歪七扭八，露露红着脸回赠了一瓶蓝紫绣球。帮他们把歪掉的花枝一点点理顺时，我忍不住笑出声来。傍晚关门才发现，手机在围裙口袋里安静躺了一整天，心里却被发光贝壳和花香填得满满当当。'
    },
    {
      day: 5,
      dateLabel: '归乡第 5 日 · 暖阳',
      title: '重新走动的指针',
      weatherIcon: '暖阳',
      weatherIconKey: 'sun',
      entry: '今天整条贝壳街都在发光。小艾坐夜车回了玛莎奶奶的小院，布朗爷爷拧响了停摆十年的怀表，老钟表铺的摆钟当当敲过午后。我把爷爷送的黄铜小发条摆在柜台边，摸了摸外婆的旧花剪——那些害怕重新开始的胆怯，不知什么时候松动了。'
    },
    {
      day: 6,
      dateLabel: '归乡第 6 日 · 薄雾',
      title: '原来我也是别人的灯',
      weatherIcon: '薄雾',
      weatherIconKey: 'rain',
      entry: '傍晚路过画展，诺亚主展墙上那幅最暖的画，画的竟是亮着灯的花房拱窗；夜里湖畔飘来薇薇安的《暖灯小夜曲》，每一扇窗都跟着亮了起来。我本是来小镇避风的逃兵，却在不知不觉间，成了大家愿意推门倾诉的那盏灯。'
    },
    {
      day: 7,
      dateLabel: '归乡第 7 日 · 花祭',
      title: '不走了，留下来开花店吧',
      weatherIcon: '花祭',
      weatherIconKey: 'sunset',
      entry: '七盏暖灯在广场全部亮起，柜台上摆满六位邻居的纪念信物，外婆手账末页的信也终于读完。原以为这只是借来喘口气的七天，原来替大家包好每一束花的同时，蜜桃湾早已一瓣一瓣把我拼回完整。明天早上八点，多灵球的花店照常开门。'
    }
  ];

  // 暖灯连击星光链（连续 S 级花束的治愈夸奖与连胜徽章文案，支持 2+ / 3+ / 5+ 连胜档位）
  const STREAK_COMPLIMENTS = [
    {
      minStreak: 2,
      iconKey: 'sparkle',
      badge: '暖灯连胜×2',
      title: '手感渐入佳境',
      lines: [
        '“连着两束都是 S 级佳作！街坊们都说多灵球的花店今天的手气像施了魔法~”',
        '“这两束花一摆上柜台，整条贝壳街的香气都跟着明亮起来了！”'
      ]
    },
    {
      minStreak: 3,
      iconKey: 'star',
      badge: '暖灯星光×3',
      title: '微光花艺名家',
      lines: [
        '“三连 S 级！！窗外的古铜风铃好像都在替你鼓掌，全镇都在夸你的手艺呢！”',
        '“连着三束恰到好处的层次与配色，外婆的旧花剪在你手里彻底醒过来了！”'
      ]
    },
    {
      minStreak: 5,
      iconKey: 'lantern',
      badge: '金灯传奇×5+',
      title: '蜜桃湾听花传奇',
      lines: [
        '“五连 S 级花艺奇迹！整座蜜桃湾的暖灯都在为你和鲜花一起闪耀！”',
        '“每一枝花都像听懂了你的心意——这正是童话里才会出现的暖灯花艺宗师！”'
      ]
    }
  ];

  function getStreakCompliment(streakCount) {
    const n = Math.floor(Number(streakCount) || 0);
    if (n < 2) return null;
    let tier = STREAK_COMPLIMENTS[0];
    for (let i = 0; i < STREAK_COMPLIMENTS.length; i++) {
      if (n >= STREAK_COMPLIMENTS[i].minStreak) tier = STREAK_COMPLIMENTS[i];
    }
    const line = tier.lines[n % tier.lines.length] || tier.lines[0];
    return {
      minStreak: tier.minStreak,
      iconKey: tier.iconKey,
      badge: tier.badge,
      title: tier.title,
      text: line
    };
  }

  // 旧花急救专属沉浸引导文案（对应 d2_1 布朗爷爷旧花 & d4_1 阿莫歪斜告白花束）
  const RESCUE_ORDER_NOTES = {
    d2_1: {
      orderId: 'd2_1',
      iconKey: 'leaf',
      revivedIconKey: 'sparkle',
      badgeTitle: '旧花急救 · 2 枝待整理',
      pendingHint: '点选瓶里散乱的旧银杏或薰衣草，用「剪短」「去叶」或轻拖调整，让旧枝重新呼吸！',
      progressHint: '已焕新 {done}/{total} 枝旧花！继续整理剩下那枝，再添新鲜花材吧~',
      revivedStemToast: '咔嚓一下剪去倦意，这枝旧花重新挺起腰来啦！',
      allRevivedBadge: '旧花已全部焕新！',
      allRevivedToast: '两枝旧花都重获新生啦！再搭配新鲜银杏与薰衣草包进牛皮纸吧！'
    },
    d4_1: {
      orderId: 'd4_1',
      iconKey: 'leaf',
      revivedIconKey: 'sparkle',
      badgeTitle: '告白花束急救 · 2 枝歪斜',
      pendingHint: '阿莫紧张把玫瑰与玉兰塞歪啦！点选旧枝拖回瓶口、修剪或调正角度即可救活~',
      progressHint: '已救回 {done}/{total} 枝歪花！把另一枝也扶正，阿莫就有底气敲开面包坊的门啦~',
      revivedStemToast: '歪斜的花枝扶正舒展啦，花瓣一下子精神多了！',
      allRevivedBadge: '告白旧枝已全部救回！',
      allRevivedToast: '两枝歪花全都起死回生！快补上荔枝玫瑰与仙子之吻助阿莫告白吧！'
    }
  };

  // 每单专属「喜爱花束风格」与 3 拍短句治愈对白（告别 6 行密字，让客人一点点说出来 + 高亮风格/花材/预算！）
  const ORDER_STYLES = {
    d1_1: {
      styleTag: '清雅禅意风',
      styleHint: '枝叶疏朗有高低、温柔留白',
      beat1: '早安新来的花艺师！今天是我接班送信的第一天，可河畔小屋的老船匠脾气好倔，每次都把信退回来……',
      beat2: '我想请一瓶 [[style:清雅禅意风]] 的 [[vessel:薄荷绞花]]——用 [[flower:白玉兰]] 配 [[flower:烟翠垂柳]]，清清朗朗地放他窗台替我敲门！'
    },
    d1_2: {
      styleTag: '奶油甜系风',
      styleHint: '蓬松圆润、带着烘焙般的暖甜',
      beat1: '早安呀！我刚烤出第一炉蜂蜜可颂，想送束花给总板着脸的隔壁面粉坊大叔，替外婆续上以前的情谊。',
      beat2: '想要 [[style:奶油甜系风]] 的 [[vessel:草莓雏菊]]，搭上 [[flower:奶油粉玫瑰]] 和 [[flower:淡紫绣球]]，圆润蓬松得像一块甜点！'
    },
    d2_1: {
      styleTag: '复古秋光风',
      styleHint: '温暖怀旧、旧时光里的金紫层次',
      beat1: '老伴走后，我怀里那枚刻着她名字的怀表就停在了十年前的秋分……手里的旧花也放得有些散乱了。',
      beat2: '麻烦你按 [[style:复古秋光风]] 整理好旧枝，用 [[vessel:复古牛皮]] 包起 [[flower:金秋银杏]] 和 [[flower:薰衣草]]，让我有勇气重拧发条。'
    },
    d2_2: {
      styleTag: '空灵湖雾风',
      styleHint: '轻盈垂坠、像琴弓落下的温柔弧度',
      beat1: '我把小提琴锁在箱子里整整两年了……今晚想在湖畔重新拉响第一支曲子，可握着琴弓的手还在微微发抖。',
      beat2: '能为我插一瓶 [[style:空灵湖雾风]] 的 [[vessel:薄荷绞花]] 吗？用 [[flower:晨光铃兰]] 轻斜着衬 [[flower:淡紫绣球]]，帮我慢慢深呼吸。'
    },
    d3_1: {
      styleTag: '油画暖光风',
      styleHint: '明暗反差鲜明、色彩热烈饱满',
      beat1: '小声跟你说个秘密……我有轻微红绿色弱，上次画考被人说“颜色不标准”，差点把画笔全收起来。',
      beat2: '我想画一瓶 [[style:油画暖光风]] 的静物！用 [[vessel:雾蓝贝壳]] 配 [[flower:粉橘非洲菊]]、[[flower:金秋银杏]] 和 [[flower:银叶尤加利]]，光影对比越鲜明越好！'
    },
    d3_2: {
      styleTag: '森系花园风',
      styleHint: '清甜自然、像随身捧着晨露小院',
      beat1: '我在远方大城市打拼的小孙女已经两年没回家了，昨晚发消息说累得连院子里的花长什么样都快忘了。',
      beat2: '想用 [[style:森系花园风]] 的 [[vessel:雾绿棉麻]]，把 [[flower:奶油粉玫瑰]]、[[flower:晨光铃兰]] 和 [[flower:薰衣草]] 扎成一片随身小花园拍给她！'
    },
    d4_1: {
      styleTag: '微甜告白风',
      styleHint: '蜜桃粉光、层层叠叠的温柔心意',
      beat1: '花艺师救命！我每天去买最后一只可颂其实都是为了见露露，刚才一紧张把两枝花全塞歪进瓶子里了……',
      beat2: '帮我救回歪枝，改造成 [[style:微甜告白风]] 的 [[vessel:草莓雏菊]] 吧！添上 [[flower:荔枝玫瑰]] 和 [[flower:仙子之吻]]，今天我一定要开口！'
    },
    d4_2: {
      styleTag: '晴蓝清风风',
      styleHint: '清透爽朗、像雨后拂面的微风',
      beat1: '哈哈，刚才有个满脸通红的傻邮差抱着玫瑰跑进面包坊，把可颂都撞歪啦！我也想回送他一束花呢。',
      beat2: '帮我插一瓶 [[style:晴蓝清风风]] 的 [[vessel:薄荷绞花]]，放进 [[flower:淡紫绣球]]、[[flower:烟翠垂柳]] 和 [[flower:白玉兰]]，悄悄摆在他邮局窗台！'
    },
    d5_1: {
      styleTag: '团圆暖甜风',
      styleHint: '丰润华美、像奶油草莓蛋糕般甜暖',
      beat1: '好消息好消息！小艾看到你帮我拍的那张花束明信片，昨晚连夜订了清晨的火车票，说今天要回家喝洋甘菊茶！',
      beat2: '快用 [[style:团圆暖甜风]] 的 [[vessel:缎带花盒]]，盛满 [[flower:白玉兰]]、[[flower:荔枝玫瑰]] 和 [[flower:奶油郁金香]] 摆在茶桌正中迎她进门！'
    },
    d5_2: {
      styleTag: '鎏金焕新风',
      styleHint: '明艳挺拔、带着重新起航的朝气',
      beat1: '花艺师你看——我怀里这枚停了十年的老怀表，今早终于重新“滴答、滴答”走起来啦！',
      beat2: '老头子今天想换个 [[style:鎏金焕新风]]！用 [[vessel:奶油雪梨]] 包一束 [[flower:落日洋牡丹]]、[[flower:丝绒粉山茶]] 和 [[flower:金秋银杏]] 摆在钟表店窗台！'
    },
    d6_1: {
      styleTag: '画廊留白风',
      styleHint: '通透空气感、水中花茎若隐若现',
      beat1: '我入选小镇暖光画展啦！而且主展墙正中间画的就是多灵球的花店的拱窗，大家都夸我的明暗层次好治愈！',
      beat2: '展厅入口想要一瓶 [[style:画廊留白风]] 的 [[vessel:雾蓝贝壳]]，配 [[flower:淡紫绣球]]、[[flower:白玉兰]] 和 [[flower:银叶尤加利]]，记得留出通透呼吸感！'
    },
    d6_2: {
      styleTag: '法式舞台风',
      styleHint: '优雅蓬松、适合湖畔掌声中的谢幕',
      beat1: '今晚就是我的湖畔独奏音乐会！返场曲叫《暖灯下的回信》，是写给蜜桃湾、也是写给你的。',
      beat2: '想请你用 [[style:法式舞台风]] 的 [[vessel:淡紫蕾丝]]，将 [[flower:莎拉芍药]]、[[flower:柔波洋桔梗]] 和 [[flower:晨光铃兰]] 扎成今晚的舞台花束！'
    },
    d7_1: {
      styleTag: '童话花祭风',
      styleHint: '丰盛灿烂、盛满全镇阳光与笑声',
      beat1: '今天是蜜桃湾最盛大的暖灯花祭！我和大叔合烤了一百只槐花蜜可颂，大家全在湖畔广场点暖灯啦！',
      beat2: '全镇委托我来请一瓶 [[style:童话花祭风]] 的 [[vessel:缎带花盒]]，盛满 [[flower:莎拉芍药]]、[[flower:奶油郁金香]]、[[flower:金秋银杏]] 和 [[flower:烟翠垂柳]]！'
    },
    d7_2: {
      styleTag: '暖灯本心风',
      styleHint: '不设约束、献给小镇也献给温柔的自己',
      beat1: '这一周里，你用花替全镇人敲开了心门——最后这第七盏暖灯没有任何限制，全凭你自己的心意。',
      beat2: '按你最爱的 [[style:暖灯本心风]]，任选心仪花器与鲜花，插一瓶献给外婆、蜜桃湾与你自己的《暖灯之梦》吧！'
    }
  };

  function buildOrderDialogueBeats(ord, baseBudget, stretchCap) {
    const b = Math.round(baseBudget || (ord && ord.budget) || 90);
    const cap = Math.round(stretchCap || Math.round(b * 1.24));
    const cid = (ord && ord.customerId) || 'milo';
    const budgetBeats = {
      milo: `对了，我带了约 [[budget:${b} 贝壳]] 作预算，插得丰满好看的话最多能凑到 [[budget:${cap} 贝壳]] 哦！`,
      lulu: `这次备了 [[budget:${b} 贝壳]] 预算，花束越丰盈精致，最高愿出到 [[budget:${cap} 贝壳]] 呢～`,
      arthur: `老头子带了 [[budget:${b} 贝壳]] 预算，只要手艺扎实、层次耐看，加到 [[budget:${cap} 贝壳]] 绝不亏待！`,
      vivian: `我准备了约 [[budget:${b} 贝壳]] 预算，若是层次格外动人，最多可以添到 [[budget:${cap} 贝壳]]。`,
      martha: `奶奶带了 [[budget:${b} 贝壳]] 预算，配得丰润些能给到 [[budget:${cap} 贝壳]]，孩子放心搭花吧。`,
      noah: `我这趟带了 [[budget:${b} 贝壳]] 作预算，构图和色彩出彩的话，最多能加到 [[budget:${cap} 贝壳]]！`
    };
    const b3 = budgetBeats[cid] || `我备了约 [[budget:${b} 贝壳]] 作预算，花束丰满最多可给到 [[budget:${cap} 贝壳]]。`;

    const preset = ord && ORDER_STYLES[ord.id];
    if (preset) {
      return {
        styleTag: preset.styleTag,
        styleHint: preset.styleHint,
        beats: [preset.beat1, preset.beat2, b3]
      };
    }

    // 自由来客动态生成 3 拍短句与花束风格
    const vObj = ord && ord.wantVessel ? getContainerById(ord.wantVessel) : null;
    const fNames = (ord && ord.wantFlowers || []).map((fid) => {
      const f = FLOWERS.find((x) => x.id === fid);
      return f ? f.name : '';
    }).filter(Boolean);
    const dynamicStyle = vObj && vObj.kind === 'wrap' ? '法式手捧风' : '自然庭院风';
    const vTxt = vObj ? `[[vessel:${vObj.short}]]` : '心仪花器';
    const fTxt = fNames.length ? fNames.map((n) => `[[flower:${n}]]`).join(' 与 ') : '时令鲜花';
    return {
      styleTag: dynamicStyle,
      styleHint: '舒展错落、温柔治愈',
      beats: [
        '今天的蜜桃湾微风真温柔，路过多灵球的花店闻见花香就忍不住推门进来啦！',
        `想请你用 ${vTxt} 搭一束 [[style:${dynamicStyle}]] 的鲜花，里面放上 ${fTxt}，其余由你自由发挥！`,
        b3
      ]
    };
  }

  // 湖畔暖灯广场 · 每日出门散步偶遇小镇居民闲聊（每天可领一次 +25 贝壳湖畔灵感回礼！）
  const PLAZA_WALKS = [
    {
      customerId: 'milo',
      moodTag: '正在老橡树下整理信袋',
      beats: [
        '花艺师你也出来吹风啦！刚才把那束花放上河畔窗台时，风里全是白玉兰的清香呢。',
        '这是我在湖边石栏旁捡到的 [[budget:25 枚发光贝壳]]，送给多灵球的花店当今天的散步灵感吧！'
      ]
    },
    {
      customerId: 'lulu',
      moodTag: '提着温热可颂散步路过',
      beats: [
        '傍晚的湖面金闪闪的，像刚刷完蜂蜜糖浆的牛角包！花祭那天我们要在橡树下摆长桌哦。',
        '顺路塞给你 [[budget:25 枚发光贝壳]]，谢谢你把整条贝壳街都装点得香喷喷的！'
      ]
    },
    {
      customerId: 'arthur',
      moodTag: '坐在湖畔长椅听风声',
      beats: [
        '年轻时我和老伴最爱傍晚来这棵老橡树下坐着，看对岸小屋一盏一盏亮起暖灯。',
        '慢慢经营，别像大城市那样赶时间。这 [[budget:25 枚发光贝壳]] 拿去晨市挑些好花吧！'
      ]
    },
    {
      customerId: 'vivian',
      moodTag: '对着金色湖面轻哼旋律',
      beats: [
        '夕阳落在水波上的节奏，和插花时高低错落的韵律简直一模一样呢！',
        '这 [[budget:25 枚发光贝壳]] 是在码头的琴盒旁攒的，祝多灵球的花店今晚也有好灵感～'
      ]
    },
    {
      customerId: 'noah',
      moodTag: '架着画板速写夕阳湖色',
      beats: [
        '快看！湖面反光和老橡树的暖棕树干配在一起，就是最绝的 [[style:油画暖光风]] 配色！',
        '送你 [[budget:25 枚发光贝壳]] 当写生谢礼，回头把你的花房画进我下一幅水彩里！'
      ]
    },
    {
      customerId: 'martha',
      moodTag: '端着洋甘菊花茶赏晚霞',
      beats: [
        '孩子，外婆以前开完店，也总爱来湖畔广场吹吹晚风，说看着大家亮灯心里就踏实。',
        '收下奶奶攒的 [[budget:25 枚发光贝壳]]，把花房慢慢装扮成你最喜欢的样子吧！'
      ]
    }
  ];

  // 每位小镇居民点单时自然报出预算（贴合角色性格，让玩家进花台前就心里有数！）
  function formatBudgetSpeech(ord, baseBudget, stretchCap) {
    const cid = (ord && ord.customerId) || 'milo';
    const b = Math.round(baseBudget || (ord && ord.budget) || 90);
    const cap = Math.round(stretchCap || Math.round(b * 1.24));
    const templates = {
      milo: `对了，我口袋里带了约 ${b} 枚发光贝壳作预算，花束丰满的话最多能凑到 ${cap} 枚左右哦！`,
      lulu: `这次我准备了 ${b} 枚发光贝壳作预算，搭得饱满精致还能多加到 ${cap} 枚左右呢～`,
      arthur: `老头子备了 ${b} 枚贝壳预算，只要手艺扎实、层次好看，加到 ${cap} 枚也绝不亏待！`,
      vivian: `我带了约 ${b} 枚发光贝壳作预算，若是层次特别动人，最多可以出到 ${cap} 枚左右。`,
      martha: `奶奶带了 ${b} 枚贝壳预算，花束配得丰润些能给到 ${cap} 枚上下，孩子放心搭花吧。`,
      noah: `我这趟带了 ${b} 枚发光贝壳作预算，构图和色彩出彩的话，最多能加到 ${cap} 枚！`
    };
    return templates[cid] || `我这次准备了约 ${b} 枚发光贝壳作预算，花束丰满最多可给到 ${cap} 枚左右。`;
  }

  // ============ v3 秘传花语组合（8 款诗意双花共鸣配方 · 插花实时触发 + 手账簿永久收录 + 明信片专属印签） ============
  const FLORAL_COMBOS = [
    {
      id: 'spring_jade',
      name: '春风拂玉',
      flowers: ['magnolia', 'willow'],
      bonus: 18,
      poem: '白玉兰缀清风，烟翠垂柳低头问安。',
      hint: '温润奶白玉兰 × 青翠摇曳垂枝'
    },
    {
      id: 'first_dew',
      name: '初恋晨露',
      flowers: ['rose', 'lily'],
      bonus: 22,
      poem: '奶油玫瑰藏住羞涩，铃兰替它敲响幸福。',
      hint: '柔和奶油粉玫瑰 × 奶白小铃铛'
    },
    {
      id: 'provence_dusk',
      name: '普罗旺斯晚风',
      flowers: ['hydrangea', 'lavender'],
      bonus: 20,
      poem: '云朵紫绣球枕着薰衣草香，把黄昏吹成诗。',
      hint: '淡紫云朵绣球 × 细长紫穗草木香'
    },
    {
      id: 'old_letter',
      name: '旧时光信笺',
      flowers: ['camellia', 'eucalyptus'],
      bonus: 20,
      poem: '丝绒山茶落进银叶之间，像夹在旧书里的温暖书签。',
      hint: '珊瑚粉山茶 × 雾绿银叶圆叶'
    },
    {
      id: 'fairy_waltz',
      name: '童话圆舞曲',
      flowers: ['peony', 'fairy_kiss'],
      bonus: 28,
      poem: '重瓣芍药与仙子之吻旋转起舞，满屋尽是梦的芬芳。',
      hint: '重瓣莎拉芍药 × 浅粉唇边仙气玫瑰'
    },
    {
      id: 'lantern_sunset',
      name: '暖灯落霞',
      flowers: ['ranunculus', 'ginkgo'],
      bonus: 24,
      poem: '蜜桃洋牡丹映着金秋银杏叶，像黄昏里不灭的一盏暖灯。',
      hint: '蜜桃杏色旋涡花瓣 × 金色阳光小折扇'
    },
    {
      id: 'cream_tea',
      name: '奶酪下午茶',
      flowers: ['tulip', 'lisianthus'],
      bonus: 20,
      poem: '奶黄郁金香遇上香槟波浪桔梗，是蜜桃湾最松软的午后。',
      hint: '丝滑奶黄郁金香 × 香槟波浪洋桔梗'
    },
    {
      id: 'peach_sky',
      name: '蜜桃晴空',
      flowers: ['gerbera', 'lychee_rose'],
      bonus: 24,
      poem: '元气非洲菊托起甜香荔枝玫瑰，把晴天的笑意打包送给你。',
      hint: '明朗粉橘扶郎 × 甜润荔枝重瓣玫瑰'
    }
  ];

  function detectFloralCombos(stems) {
    if (!Array.isArray(stems) || stems.length < 2) return [];
    const present = new Set(stems.map((s) => s && s.flowerId).filter(Boolean));
    return FLORAL_COMBOS.filter(c=>c.flowers.every(fid=>present.has(fid))).sort((a,b)=>b.flowers.length-a.flowers.length || b.bonus-a.bonus).slice(0,1);
  }

  // ============ v3 窗台粘土小花圃：珍稀花种目录（花市购种 / 河湾赶海拾获 / 亲手浇水收割 2 枝鲜花！） ============
  const PLANTER_SEEDS = [
    { id: 'lily', name: '晨光铃兰种球', flowerId: 'lily', seedCost: 18, yieldCount: 2, growSteps: 2, potTint: 'celadon', desc: '浇水 2 次即可在窗台开出 2 枝晨光铃兰（省逾 55% 成本！）' },
    { id: 'peony', name: '莎拉芍药花种', flowerId: 'peony', seedCost: 22, yieldCount: 2, growSteps: 3, potTint: 'terracotta', desc: '细心照料 3 阶收获 2 枝重瓣莎拉芍药（市价 52 贝壳）' },
    { id: 'fairy_kiss', name: '仙子之吻花种', flowerId: 'fairy_kiss', seedCost: 20, yieldCount: 2, growSteps: 3, potTint: 'cream', desc: '晒够阳光收获 2 枝人气仙子之吻玫瑰' },
    { id: 'ranunculus', name: '落日洋牡丹块根', flowerId: 'ranunculus', seedCost: 16, yieldCount: 2, growSteps: 2, potTint: 'terracotta', desc: '窗台暖光下快熟收获 2 枝蜜桃落日洋牡丹' },
    { id: 'lychee_rose', name: '荔枝玫瑰嫩苗', flowerId: 'lychee_rose', seedCost: 20, yieldCount: 2, growSteps: 3, potTint: 'celadon', desc: '收获 2 枝香甜重瓣荔枝玫瑰' },
    { id: 'tulip', name: '奶油郁金香种球', flowerId: 'tulip', seedCost: 14, yieldCount: 2, growSteps: 2, potTint: 'cream', desc: '2 阶即绽放 2 枝丝滑奶黄郁金香' }
  ];

  // ============ v3 店宠橘猫「麦芽」治愈互动台词 ============
  const SHOP_CAT_LINES = [
    '呼噜呼噜～麦芽把肚皮晒得暖烘烘的，铜铃叮当响了一声！',
    '咪呜～麦芽轻轻用毛茸茸的小脑袋蹭了蹭你的手背。',
    '呼噜～窗外微风吹过，麦芽眯起眼睛帮你守着柜台上的鲜花呢。',
    '喵呜♪ 麦芽闻到你袖口的花香，舒服地踩起了小奶糕！',
    '呼噜呼噜～麦芽歪着头打量着今天的客人，尾巴轻轻摇了两下。'
  ];

  // ============ v4 终章：12 枚蜜桃湾花房荣誉勋章（贯穿全玩法里程碑，手账簿第 4 页签永久收藏） ============
  const SHOP_ACHIEVEMENTS = [
    { id: 'first_bloom', name: '初绽暖灯', iconKey: 'sparkle', desc: '亲手完成第一束蜜桃湾居民委托花束' },
    { id: 'deep_listener', name: '知心聆听者', iconKey: 'chat', desc: '细问居民隐藏心事并解锁更高预算上限' },
    { id: 'floral_alchemist', name: '花语炼金师', iconKey: 'book', desc: '在插花台成功触发至少 1 组秘传花语共鸣' },
    { id: 'floral_master', name: '秘典收藏家', iconKey: 'trophy', desc: '集齐 4 组以上秘传花语配方收入手账秘典' },
    { id: 'malt_friend', name: '麦芽的偏爱', iconKey: 'paw', desc: '为麦芽挑一束花，将作品标为精选' },
    { id: 'cove_hunter', name: '退潮寻宝人', iconKey: 'crab', desc: '在蜜桃海湾退潮海滩挖宝或捉住害羞小螃蟹' },
    { id: 'lake_wisher', name: '湖灯许愿人', iconKey: 'lantern', desc: '在湖畔暖灯广场放飞一盏暖心许愿湖灯' },
    { id: 'window_gardener', name: '窗台小园丁', iconKey: 'pot', desc: '在窗台粘土小花圃亲手种出并收获珍稀鲜花' },
    { id: 'streak_three', name: '暖灯三连星', iconKey: 'star', desc: '连续 3 束花获得 S 级童话花艺宗师评级' },
    { id: 'cozy_atelier', name: '软装生活家', iconKey: 'home', desc: '在晨市添置至少 2 件花房软装或雅器藏品' },
    { id: 'all_keepsakes', name: '满堂故友信', iconKey: 'mail', desc: '集齐 6 位小镇居民赠予的柜台纪念信物' },
    { id: 'festival_graduate', name: '暖灯花祭终章', iconKey: 'waxSeal', desc: '通关七日归乡主线，点亮蜜桃湾暖灯花祭盛典' }
  ];

  // ============ v4 自由创作室：12 支治愈花艺灵感主题签（点击换一签，自由创作永不缺灵感） ============
  const FREE_CREATE_PROMPTS = [
    '雨夜旧书店窗台：以雾绿尤加利搭配奶白系花材，切换「星夜」光影试试',
    '橡树湖畔六点晚霞：用蜜桃色落日洋牡丹与银杏叶配一瓶「暖灯落霞」',
    '清晨面包店礼赠：选奶油雪梨花壳，插一束甜润粉橘系的「蜜桃晴空」',
    '春日初见告白：用奶油粉玫瑰与晨光铃兰触发「初恋晨露」，系上樱花粉丝带',
    '湖畔清雅茶席：薄荷绞花瓶 + 白玉兰 × 烟翠垂柳，修剪出天·人·地高低层次',
    '普罗旺斯微风：淡紫绣球与薰衣草搭出柔雾紫韵，喷上「星雾」定格仙气',
    '旧时光手写信：丝绒粉山茶配银叶尤加利，切至「琥珀暖灯」光影拍一张复古明信片',
    '童话五月圆舞曲：重瓣莎拉芍药与仙子之吻同瓶盛放，系上奶油金真丝结',
    '奶酪下午茶时光：奶油郁金香配香槟柔波洋桔梗，装进草莓雏菊满溢暖意',
    '雾蓝贝壳水光瓶：挑选 3 枝清透线条花材，欣赏磨砂瓶身内透出的水中嫩茎',
    '不对称黄金三角挑战：打开右侧「构图线」，把 5 枝花精准落入天·人·地三点',
    '多灵球的花店镇店招牌：融合你最爱的 6 枝花材与真丝结，收藏进作品集摆上柜台！'
  ];

  global.ClayShopData = {
    TITLE_EPIGRAPH,
    FLOWER_CATEGORIES,
    FLOWERS,
    VESSELS,
    WRAPS,
    getContainerById,
    UPGRADES,
    CUSTOMERS,
    DAYS_SCHEDULE,
    DAY_CURTAINS,
    PROTAGONIST_DIARY,
    STREAK_COMPLIMENTS,
    getStreakCompliment,
    RESCUE_ORDER_NOTES,
    SHOP_RANKS,
    DAILY_WEATHER,
    ORDER_EXTRAS,
    TOWN_EVENTS,
    KEEPSAKES,
    BLIND_BOX_META,
    FESTIVAL_STAGES,
    BGM_TRACKS,
    ORDER_STYLES,
    buildOrderDialogueBeats,
    PLAZA_WALKS,
    formatBudgetSpeech,
    FLORAL_COMBOS,
    detectFloralCombos,
    PLANTER_SEEDS,
    SHOP_CAT_LINES,
    SHOP_ACHIEVEMENTS,
    FREE_CREATE_PROMPTS,
    evaluateBouquet
  };
})(window);
