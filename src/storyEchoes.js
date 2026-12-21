// src/storyEchoes.js — 《多灵球的花店 · 蜜桃海边》跨日叙事回响、外婆压花密笺与三线终章解析引擎 (window.ClayStoryEchoes)

(function (global) {
  'use strict';

  const STYLE_ID = 'clay-story-echoes-style';

  // 安全获取主线剧场状态（若调用方未显式传入，自动兜底读取 ClayStoryTheater.getState()）
  function resolveTheaterState(theaterState) {
    if (theaterState && typeof theaterState === 'object') return theaterState;
    if (global.ClayStoryTheater && typeof global.ClayStoryTheater.getState === 'function') {
      try {
        const s = global.ClayStoryTheater.getState();
        if (s && typeof s === 'object') return s;
      } catch (_) {}
    }
    return {
      watchedIds: [],
      choices: {},
      traits: { tender: 0, radiant: 0 },
      festivalTheme: 'gold'
    };
  }

  function escapeHtml(raw) {
    return String(raw == null ? '' : raw)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function ic(name, extraClass) {
    if (global.ClayIcons && typeof global.ClayIcons.get === 'function') {
      return global.ClayIcons.get(name, extraClass || '');
    }
    return '';
  }

  function getFlowerMeta(flowerId) {
    const list = (global.ClayShopData && Array.isArray(global.ClayShopData.FLOWERS))
      ? global.ClayShopData.FLOWERS
      : [];
    return list.find((f) => f && f.id === flowerId) || null;
  }

  function normalizeThemeKey(raw) {
    const k = String(raw || '').trim().toLowerCase();
    if (k === 'b' || k.includes('sakura') || k.includes('pink') || k.includes('blossom')) return 'sakura';
    if (k === 'c' || k.includes('starlight') || k.includes('star') || k.includes('blue') || k.includes('night')) return 'starlight';
    return 'gold';
  }

  function extractLiveChoices(chObj) {
    if (!chObj || typeof chObj !== 'object') return null;
    if (Array.isArray(chObj.choices) && chObj.choices.length) return chObj.choices;
    if (Array.isArray(chObj.options) && chObj.options.length) return chObj.options;
    if (Array.isArray(chObj.beats)) {
      for (let i = chObj.beats.length - 1; i >= 0; i--) {
        const b = chObj.beats[i];
        if (b && Array.isArray(b.choices) && b.choices.length) return b.choices;
      }
    }
    if (Array.isArray(chObj.lines)) {
      for (let i = chObj.lines.length - 1; i >= 0; i--) {
        const b = chObj.lines[i];
        if (b && Array.isArray(b.choices) && b.choices.length) return b.choices;
      }
    }
    return null;
  }

  function findLiveChoiceMatch(chId, raw) {
    if (!raw || !global.ClayStoryTheater || !Array.isArray(global.ClayStoryTheater.CHAPTERS)) return null;
    const ch = global.ClayStoryTheater.CHAPTERS.find((c) => c && c.id === chId);
    const list = extractLiveChoices(ch);
    if (!list) return null;
    const rawKey = typeof raw === 'object' ? String(raw.id || raw.key || raw.choice || raw.trait || '') : String(raw);
    const low = rawKey.trim().toLowerCase();
    return list.find((opt, idx) => {
      if (!opt) return false;
      const idxKey = idx === 0 ? 'a' : (idx === 1 ? 'b' : 'c');
      return String(opt.id || '').toLowerCase() === low
        || String(opt.key || '').toLowerCase() === low
        || String(opt.trait || '').toLowerCase() === low
        || String(opt.festivalTheme || opt.theme || '').toLowerCase() === low
        || idxKey === low;
    }) || null;
  }

  function getFestivalThemeKey(theaterState) {
    const ts = resolveTheaterState(theaterState);
    if (ts.festivalTheme) return normalizeThemeKey(ts.festivalTheme);
    const c6 = ts.choices && ts.choices.ch6;
    if (c6) {
      const liveOpt = findLiveChoiceMatch('ch6', c6);
      if (liveOpt && (liveOpt.festivalTheme || liveOpt.theme)) {
        return normalizeThemeKey(liveOpt.festivalTheme || liveOpt.theme);
      }
      const val = typeof c6 === 'object' ? (c6.festivalTheme || c6.theme || c6.id || c6.key) : c6;
      return normalizeThemeKey(val);
    }
    return 'gold';
  }

  function getTraits(theaterState) {
    const ts = resolveTheaterState(theaterState);
    const t = ts.traits && typeof ts.traits === 'object' ? ts.traits : {};
    const tender = Math.max(0, Number(t.tender) || 0);
    const radiant = Math.max(0, Number(t.radiant) || 0);
    return { tender, radiant };
  }

  // 解析某一幕的抉择倾向（优先对照实时章节选项，再兼容 'a'/'b'、'tender'/'radiant'、对象结构）
  function readChapterTrait(theaterState, chId) {
    const ts = resolveTheaterState(theaterState);
    const choices = ts.choices && typeof ts.choices === 'object' ? ts.choices : {};
    const raw = choices[chId];
    if (raw == null) return null;

    const liveOpt = findLiveChoiceMatch(chId, raw);
    if (liveOpt && (liveOpt.trait === 'tender' || liveOpt.trait === 'radiant')) {
      return liveOpt.trait;
    }

    if (typeof raw === 'object') {
      if (raw.trait === 'tender' || raw.trait === 'radiant') return raw.trait;
      const key = String(raw.id || raw.key || raw.choice || '').toLowerCase();
      if (key === 'a' || key === '0' || key === 'opta' || key.includes('tender')) return 'tender';
      if (key === 'b' || key === '1' || key === 'optb' || key.includes('radiant')) return 'radiant';
      return null;
    }

    const s = String(raw).trim().toLowerCase();
    if (s === 'a' || s === '0' || s === 'opta' || s === 'choice_a' || s.endsWith('_a') || s.includes('tender')) {
      return 'tender';
    }
    if (s === 'b' || s === '1' || s === 'optb' || s === 'choice_b' || s.endsWith('_b') || s.includes('radiant')) {
      return 'radiant';
    }
    return null;
  }

  // 8 幕主线剧场的标准目录（优先与 window.ClayStoryTheater.CHAPTERS 自动同步，缺失时无缝兜底）
  const FALLBACK_CHAPTERS = [
    {
      id: 'ch0',
      day: 0,
      badge: '序幕',
      title: '外婆留下的黄铜钥匙',
      subtitle: '归乡推门 · 与橘猫麦芽初遇',
      iconKey: 'lantern',
      choiceLabels: {
        tender: '轻抚麦芽，先点亮窗边那盏黄铜暖灯',
        radiant: '推开木窗深呼吸，把招牌擦得亮晶晶'
      }
    },
    {
      id: 'ch1',
      day: 1,
      badge: '第 1 幕',
      title: '未寄出的第一张压花信',
      subtitle: '阿莫与麦芽 · 白玉兰旧书签的秘密',
      iconKey: 'mail',
      choiceLabels: {
        tender: '把旧白玉兰夹回手账，守住不收房租的约定',
        radiant: '借暖灯光亮起新章，把花房收拾得焕然一新'
      }
    },
    {
      id: 'ch2',
      day: 2,
      badge: '第 2 幕',
      title: '老钟表铺的十年前旧合影',
      subtitle: '布朗爷爷与露露 · 十年前的暖灯花祭',
      iconKey: 'gear',
      choiceLabels: {
        tender: '轻声许诺陪他们一点点复原记忆里的花祭',
        radiant: '兴致勃勃约定今年把暖灯花祭办得更灿烂'
      }
    },
    {
      id: 'ch3',
      day: 3,
      badge: '第 3 幕',
      title: '雨夜来电与告别焦虑',
      subtitle: '诺亚与麦芽 · 细雨窗台的自我和解',
      iconKey: 'rain',
      choiceLabels: {
        tender: '温和却坚定地关掉旧群，专注眼前的花香',
        radiant: '拍下窗台刚开的鲜花，回赠同样疲惫的旧友'
      }
    },
    {
      id: 'ch4',
      day: 4,
      badge: '第 4 幕',
      title: '可颂与晚风的心动暗号',
      subtitle: '阿莫与露露 · 面包坊一周年花签祝福',
      iconKey: 'heart',
      choiceLabels: {
        tender: '愿每晚最后一个可颂，都刚好留给绕远路的人',
        radiant: '祝面包香与花香，把整条贝壳街都晒得甜甜的'
      }
    },
    {
      id: 'ch5',
      day: 5,
      badge: '第 5 幕',
      title: '老橡树下的重逢与钟声',
      subtitle: '玛莎奶奶与布朗爷爷 · 归家茶杯与重响发条',
      iconKey: 'bell',
      choiceLabels: {
        tender: '为重逢与守望泡一壶温热的洋甘菊花茶',
        radiant: '趁钟声晴朗，在窗台播下迎接花祭的新花种'
      }
    },
    {
      id: 'ch6',
      day: 6,
      badge: '第 6 幕',
      title: '花祭前夜：点亮哪一色星光？',
      subtitle: '薇薇安与诺亚 · 亲手定下明日暖灯花祭主色',
      iconKey: 'sparkle',
      themeLabels: {
        gold: '琥珀暖金 · 蜂蜜阳光般的老街灯海',
        sakura: '晨雾樱粉 · 湖畔微风里的柔粉花雨',
        starlight: '星夜青蓝 · 静谧深邃的湖面星河灯影'
      }
    },
    {
      id: 'ch7',
      day: 7,
      badge: '第 7 幕',
      title: '外婆的最后一页手账：花房真正的名字',
      subtitle: '全镇暖灯齐明 · 献给守灯人的终章寄语',
      iconKey: 'book',
      choiceLabels: {
        tender: '以温柔倾听之名，替蜜桃湾永远留一盏灯',
        radiant: '以逐光新生之名，把花房的春天延续下去'
      }
    }
  ];

  // ============================================================================
  // 1. 跨日小镇连续性回响（ORDER_ECHOES · 覆盖 d1_2 ~ d7_2 全部 13 笔后续主线委托）
  // ============================================================================
  const ORDER_ECHOES = {
    d1_2: {
      orderId: 'd1_2',
      customerId: 'lulu',
      iconKey: 'mail',
      echoTag: '街角传闻 · 阿莫的薄荷糖',
      echoLine: '刚才烤可颂时隔着玻璃看见阿莫一路小跑回邮局，正美滋滋把老船匠塞给他的薄荷糖往邮差包里收呢——看来你的花真的替他敲开了门！',
      resolve(ts) {
        const c0 = readChapterTrait(ts, 'ch0');
        if (c0 === 'tender') {
          return {
            badge: '街角回响 · 暖灯与薄荷糖',
            text: '刚才在街角碰见阿莫正开心数着河畔老船匠给的薄荷糖呢！而且远远望见你今早点亮的那盏窗边黄铜灯，连我心里也跟着暖和起来了。'
          };
        }
        if (c0 === 'radiant') {
          return {
            badge: '街角回响 · 新牌与薄荷糖',
            text: '刚才看见阿莫一路小跑把河畔老船匠送的薄荷糖揣进邮差包里，笑得合不拢嘴！加上你把木招牌擦得亮晶晶的，今天整条贝壳街都有朝气啦。'
          };
        }
        return { badge: this.echoTag, text: this.echoLine };
      }
    },

    d2_1: {
      orderId: 'd2_1',
      customerId: 'arthur',
      iconKey: 'mistHoney',
      echoTag: '老街晨香 · 露露的新烤可颂',
      echoLine: '今早推开钟表铺门，整条贝壳街都飘着露露新烤的槐花蜜可颂香——听说隔壁面粉坊大叔昨晚真从地窖抱出陈年槐花蜜送她了。',
      resolve(ts) {
        const c1 = readChapterTrait(ts, 'ch1');
        if (c1 === 'tender') {
          return {
            badge: '老街回响 · 槐花蜜与玉兰香',
            text: '一路走来全是露露烤槐花蜜可颂的甜香，连阿莫送信路过钟表铺时都笑着说起你昨晚替外婆收好旧白玉兰的事，老街又活过来啦。'
          };
        }
        if (c1 === 'radiant') {
          return {
            badge: '老街回响 · 满街麦香晨光',
            text: '今早贝壳街飘满露露新烤的蜂蜜可颂香，面粉坊大叔嘴硬了那么多年，终究还是被你那束粉玫瑰哄软了心肠呢。'
          };
        }
        return { badge: this.echoTag, text: this.echoLine };
      }
    },

    d2_2: {
      orderId: 'd2_2',
      customerId: 'vivian',
      iconKey: 'lantern',
      echoTag: '雨中微光 · 拱窗暖灯',
      echoLine: '冒着细雨从湖畔走过来时，隔老远就望见花房拱窗里暖融融的微光，方才还碰见布朗爷爷捧着牛皮纸花束轻轻往山坡走，背影比从前松弛了好多。',
      resolve(ts) {
        const c0 = readChapterTrait(ts, 'ch0');
        if (c0 === 'tender') {
          return {
            badge: '雨窗微光 · 窗边黄铜暖灯',
            text: '细雨里走过贝壳街，你第一天亲手点亮的那盏窗边黄铜暖灯像一颗安静打着拍子的星；方才路上遇见布朗爷爷，连他眉间的愁云也散了些。'
          };
        }
        if (c0 === 'radiant') {
          return {
            badge: '雨窗微光 · 擦亮的木招牌',
            text: '哪怕下着春雨，你擦得亮晶晶的木招牌与敞开的窗棂还是让人一眼就心安；方才在坡口遇见布朗爷爷，他也笑着夸你插的银杏真暖和。'
          };
        }
        return { badge: this.echoTag, text: this.echoLine };
      }
    },

    d3_1: {
      orderId: 'd3_1',
      customerId: 'noah',
      iconKey: 'sparkle',
      echoTag: '湖畔琴声 · 两年后的第一曲',
      echoLine: '昨晚我在湖畔收拾画板时，居然听见薇薇安的小屋飘出了一整首完整的小提琴曲！整片春雾都像被琴声染亮了！',
      resolve(ts) {
        const c2 = readChapterTrait(ts, 'ch2');
        if (c2 === 'tender') {
          return {
            badge: '湖畔回响 · 琴声与花祭约定',
            text: '昨晚在湖边听见薇薇安拉完了整首曲子，超级动人！而且听说你答应陪布朗爷爷和露露慢慢找回十年前的暖灯花祭，我也要用画笔记下来！'
          };
        }
        if (c2 === 'radiant') {
          return {
            badge: '湖畔回响 · 琴声与新花祭',
            text: '昨晚薇薇安的琴声顺着湖风飘过风车坡，两年来头一回拉完一整首！听说花房还要重启盛大的暖灯花祭，我的画笔都按捺不住啦！'
          };
        }
        return { badge: this.echoTag, text: this.echoLine };
      }
    },

    d3_2: {
      orderId: 'd3_2',
      customerId: 'martha',
      iconKey: 'palette',
      echoTag: '花园偶遇 · 抱回画笔的少年',
      echoLine: '方才诺亚抱着速写本一阵风似的路过奶奶院门，眼里亮晶晶的，直说花房让他重新看见阳光的温度了——奶奶也想借你的花，把这份暖意寄给远方的小艾。',
      resolve(ts) {
        const c2 = readChapterTrait(ts, 'ch2');
        if (c2 === 'tender') {
          return {
            badge: '小院回响 · 光影与旧花祭',
            text: '方才诺亚高高兴兴抱着画板从院门外跑过，说你的花让他不再害怕配色；听布朗说你也惦记着重启旧时的暖灯花祭，整条街都跟着盼起来啦。'
          };
        }
        return { badge: this.echoTag, text: this.echoLine };
      }
    },

    d4_1: {
      orderId: 'd4_1',
      customerId: 'milo',
      iconKey: 'rain',
      echoTag: '晨间送信 · 归家好消息',
      echoLine: '今早替玛莎奶奶转交小艾的明信片回执时，奶奶高兴得直擦眼角，说孙女已经在请年假准备回家啦！看见大家都鼓起勇气，我今天也绝不退缩！',
      resolve(ts) {
        const c3 = readChapterTrait(ts, 'ch3');
        if (c3 === 'tender') {
          return {
            badge: '雨后清晨 · 安静的暖灯与勇气',
            text: '今早去给玛莎奶奶送信，听说小艾要请假回家了！昨晚雨夜路过花房，看见你静静关掉喧闹、守着暖灯修花的样子，忽然觉得我也该把心里话讲出口！'
          };
        }
        if (c3 === 'radiant') {
          return {
            badge: '雨后清晨 · 寄往远方的花影',
            text: '今早玛莎奶奶告诉我小艾要请年假回家啦！诺亚还说你昨晚拍了窗台鲜花去安慰城里的老朋友——你的花连远方都能照亮，一定也能帮我敲开露露的心门！'
          };
        }
        return { badge: this.echoTag, text: this.echoLine };
      }
    },

    d4_2: {
      orderId: 'd4_2',
      customerId: 'lulu',
      iconKey: 'heart',
      echoTag: '街角甜闻 · 红着脸的傻邮差',
      echoLine: '你刚替阿莫救回来的玫瑰一捧进店，连隔壁面粉坊大叔都在围裙后面偷偷憋笑！玛莎奶奶方才也来订了槐花蜜面包，说要留给快回家的小艾吃呢～',
      resolve() {
        return { badge: this.echoTag, text: this.echoLine };
      }
    },

    d5_1: {
      orderId: 'd5_1',
      customerId: 'martha',
      iconKey: 'ribbon',
      echoTag: '贝壳街喜讯 · 携手路过的年轻人',
      echoLine: '今早推开花园木门，正好看见阿莫和露露手挽手从街角走过，邮局窗台上还摆着那瓶蓝紫绣球呢——今天轮到奶奶的小院迎来团圆啦！',
      resolve(ts) {
        const c4 = readChapterTrait(ts, 'ch4');
        if (c4 === 'tender') {
          return {
            badge: '贝壳街喜讯 · 留给绕远路人的可颂',
            text: '今早阿莫和露露牵着手路过院墙，阿莫一路笑着念叨你替他们挑的那句“把最后一个可颂留给绕远路的人”——今天小艾坐夜车回家，这句祝福也落进奶奶院里啦！'
          };
        }
        if (c4 === 'radiant') {
          return {
            badge: '贝壳街喜讯 · 晒得甜甜的贝壳街',
            text: '露露今早送面包来时笑着说，你给他们写的那句“把整条贝壳街都晒得甜甜的”真灵验！如今小艾也踏上归途，咱们这条街真是喜事连连呀！'
          };
        }
        return { badge: this.echoTag, text: this.echoLine };
      }
    },

    d5_2: {
      orderId: 'd5_2',
      customerId: 'arthur',
      iconKey: 'bell',
      echoTag: '隔壁欢声 · 碰响的两只雏菊茶杯',
      echoLine: '方才老头子鼓起勇气拧响旧怀表那一刻，隔壁玛莎小院正好传来小艾推门回家的笑声——停住的时光和空着的茶杯，今天竟一起圆满了！',
      resolve() {
        return { badge: this.echoTag, text: this.echoLine };
      }
    },

    d6_1: {
      orderId: 'd6_1',
      customerId: 'noah',
      iconKey: 'palette',
      echoTag: '写生见闻 · 钟声与重逢画卷',
      echoLine: '昨天布朗爷爷钟表铺的大摆钟当当敲响时，我正好画下玛莎奶奶和小艾碰茶杯的那一幕！展厅布展时好多街坊围着我画的《拱窗下的多灵球的花店》问这是哪家仙境呢！',
      resolve(ts) {
        const c5 = readChapterTrait(ts, 'ch5');
        if (c5 === 'tender') {
          return {
            badge: '写生见闻 · 老橡树下的重逢暖光',
            text: '昨晚老橡树下玛莎奶奶与布朗爷爷喝着洋甘菊茶聊起往事的画面，温柔得像翻开的童话绘本，我都画进今天画展的压轴角落里啦！'
          };
        }
        if (c5 === 'radiant') {
          return {
            badge: '写生见闻 · 响彻全街的晴朗钟声',
            text: '昨天老橡树下的摆钟一敲响，感觉整条街都被刷上了崭新的蜂蜜暖金！今天画展开幕，展厅入口非得摆一瓶你的主景花不可！'
          };
        }
        return { badge: this.echoTag, text: this.echoLine };
      }
    },

    d6_2: {
      orderId: 'd6_2',
      customerId: 'vivian',
      iconKey: 'sparkle',
      echoTag: '画展前夕 · 望见亮灯的拱窗',
      echoLine: '刚从诺亚画展预展走出来，我在那幅《拱窗下的多灵球的花店》前站了好久——透过他的眼睛看见这间花房有多亮，今晚登台握琴弓的手一下子彻底稳下来了。',
      resolve(ts) {
        const c5 = readChapterTrait(ts, 'ch5');
        if (c5 === 'tender') {
          return {
            badge: '画展回响 · 归家茶香与定心弓弦',
            text: '刚看完诺亚画展里的拱窗画作，又听见布朗爷爷重响的摆钟与玛莎小院的笑声——感觉整座小镇都在温柔托住我的琴弓，今晚一定能拉出最动人的乐章。'
          };
        }
        return { badge: this.echoTag, text: this.echoLine };
      }
    },

    d7_1: {
      orderId: 'd7_1',
      customerId: 'lulu',
      iconKey: 'lantern',
      echoTag: '花祭晨光 · 满城安可与灯海',
      echoLine: '昨晚薇薇安的《暖灯小夜曲》安可了三次，湖畔每一扇窗都跟着亮了起来！今天全镇广场已经按你选的配色挂满灯带，就等这壶庆典主花登场啦！',
      resolve(ts) {
        const theme = getFestivalThemeKey(ts);
        if (theme === 'sakura') {
          return {
            badge: '花祭实况 · 晨雾樱粉长街',
            text: '昨晚薇薇安的琴声让整片湖都亮了起来！今早大家按你选的【晨雾樱粉】替老橡树系上柔粉织带与花串，连烤可颂的香气都变得粉扑扑的啦！'
          };
        }
        if (theme === 'starlight') {
          return {
            badge: '花祭实况 · 星夜青蓝湖灯',
            text: '昨晚薇薇安安可了三次！今早大家按你定下的【星夜青蓝】在湖畔老橡树下挂起蓝金星灯，风一吹就像把一整条银河请进了蜜桃湾广场！'
          };
        }
        return {
          badge: '花祭实况 · 琥珀暖金灯海',
          text: '昨晚薇薇安的《暖灯小夜曲》让整座湖畔响起掌声！今早全镇按你选的【琥珀暖金】牵起暖金灯串，老橡树下像浸在刚熬好的槐花蜜阳光里！'
        };
      }
    },

    d7_2: {
      orderId: 'd7_2',
      customerId: 'martha',
      iconKey: 'flower',
      echoTag: '七日回响 · 每一盏被你点亮的灯',
      echoLine: '阿莫和露露的笑声、布朗重走的老怀表、薇薇安的琴声、诺亚的画布和小艾推开的木门，全都是从你这张贝壳柜台开始的——这最后一盏暖灯，该轮到你为自己点亮啦。',
      resolve(ts) {
        const theme = getFestivalThemeKey(ts);
        const { tender, radiant } = getTraits(ts);
        const themeWord = theme === 'sakura'
          ? '晨雾樱粉'
          : (theme === 'starlight' ? '星夜青蓝' : '琥珀暖金');
        if (radiant > tender) {
          return {
            badge: `终章回响 · ${themeWord}与逐光诗意`,
            text: `窗外广场已经披上你亲手挑的【${themeWord}】庆典星光！这七天里你用明朗又热烈的花艺唤醒了整座蜜桃湾，如今这第七盏暖灯，请尽情献给外婆与闪闪发光的你自己。`
          };
        }
        return {
          badge: `终章回响 · ${themeWord}与温柔守望`,
          text: `湖畔老橡树已经亮起你选的【${themeWord}】花祭灯火。这七天里，你安静倾听了六位邻居说不出口的心事，如今第七盏暖灯，也该温柔地接住归乡的你自己了。`
        };
      }
    }
  };

  function getOrderEcho(orderId, theaterState) {
    if (!orderId || !ORDER_ECHOES[orderId]) return null;
    const entry = ORDER_ECHOES[orderId];
    const ts = resolveTheaterState(theaterState);
    const resolved = typeof entry.resolve === 'function'
      ? entry.resolve(ts)
      : { badge: entry.echoTag, text: entry.echoLine };
    if (!resolved || !resolved.text) return null;
    const badge = resolved.badge || entry.echoTag || '蜜桃湾回响';
    const text = resolved.text || entry.echoLine || '';
    return {
      orderId: entry.orderId,
      badge,
      text,
      echoTag: badge,
      echoLine: text,
      iconKey: entry.iconKey || 'sparkle'
    };
  }

  // ============================================================================
  // 2. 外婆的 7 张压花密笺（GRANDMA_SECRET_NOTES · 与 FLOWERS 真实花材一一对应）
  // ============================================================================
  const GRANDMA_SECRET_NOTES = [
    {
      day: 1,
      flowerId: 'magnolia',
      title: '不收房租的木门与小橘猫麦芽',
      body: '我在房契末页写明这间花房永不收租——若是连给人歇脚的小屋都要按月催债，逃离喧嚣的旅人怎么敢安心推门？那年雪夜，一只还没白玉兰花苞大的小橘猫冻得发抖，一头钻进黄铜暖灯下打起了呼噜，毛尖闻着像温热的大麦茶，我便唤它「麦芽」，请它替我守着门口的第一束光。',
      signature: '—— 外婆夹在白玉兰标本页旁的铅笔眉批'
    },
    {
      day: 2,
      flowerId: 'ginkgo',
      title: '二十年前秋分修好的老挂钟',
      body: '二十年前那个下大雨的秋分，花房墙上的旧木钟突然停摆，我正对着几枝淋蔫的花发愁，年轻的布朗拎着黄铜螺丝刀从钟表铺一路小跑过来，蹲在柜台边替我调了一整个下午的齿轮。他死活不肯收贝壳，只红着脸讨了两片金秋银杏叶，说要夹进老伴随身带着的旧怀表里。',
      signature: '—— 外婆压在金秋银杏折扇背面的旧便签'
    },
    {
      day: 3,
      flowerId: 'gerbera',
      title: '不必按标准色卡开花的理由',
      body: '曾有城里来的评委对着我插的花皱眉，说粉橘非洲菊配金秋银杏“不够符合教科书上的标准色卡”。我笑着把那瓶花摆上了最晒太阳的拱窗台——当午后光线穿过花瓣时，路过的孩子们全都停下来眯眼笑。美从来不是冷冰冰的色号，只要能让人心里一暖，就是最好的配色。',
      signature: '—— 外婆记在旧调色本边角的小字'
    },
    {
      day: 4,
      flowerId: 'lychee_rose',
      title: '蜜桃湾害羞年轻人的牵线秘方',
      body: '偷偷记下一条花房不外传的小秘方：若是瞧见镇上有两个笨拙的年轻人，一个总绕远路去买最后一个面包，一个总在玻璃窗后偷偷留着热可颂，千万别急着点破——递一枝甜香荔枝玫瑰让他亲手把歪斜的花枝理顺吧。人一旦把歪掉的花扶正，嘴边藏了许久的心意就会顺着花香溜出来。',
      signature: '—— 偷笑的外婆 · 蜜桃湾非正式月老'
    },
    {
      day: 5,
      flowerId: 'ranunculus',
      title: '从拱窗牵到老橡树的七盏黄铜灯',
      body: '十年前第一次办暖灯花祭，我和布朗、玛莎踩着木梯，把七盏黄铜暖灯一路从花房拱窗牵到了湖畔的老橡树下。每一盏灯对应一周里的一天，不是为了炫耀热闹，只是想让坐夜班列车归乡的孩子刚走出站台，就能顺着落日洋牡丹般暖橙的灯影，一眼认出回家的方向。',
      signature: '—— 外婆画着七盏小灯草图的折页'
    },
    {
      day: 6,
      flowerId: 'lily',
      title: '写给在霓虹里走累了的你',
      body: '上回听你在电话里强撑着说“大城市一切都好”，可你连呼吸都透着赶末班地铁的紧绷，外婆挂了电话便悄悄把这串晨光铃兰压进了手账里。傻孩子，要是哪天在霓虹灯下实在走不动了，什么成绩都不必拿来证明，推开蜜桃湾的木门，安安心心给自己插七天无所事事的花吧。',
      signature: '—— 永远替你温着花茶与铃兰的外婆'
    },
    {
      day: 7,
      flowerId: 'peony',
      title: '《多灵球的花店真正的秘密》',
      body: '翻到这里，说明你已经替小镇点亮了全部七盏暖灯。其实多灵球的花店真正的秘密，从来不是什么绝世插花技法——这间小小的粘土花房从不需要一位背熟所有花名的大师，它只一直在等一个肯把暖灯留到傍晚、肯安静听完别人笨拙心事的人。谢谢你回来，我的首席守灯人。',
      signature: '—— 外婆留在手账封底的最后一页压花密笺'
    }
  ];

  // ============================================================================
  // 3. 节日主题配色 & 三线个性化结局解析器 (resolveEndingProfile)
  // ============================================================================
  const FESTIVAL_THEMES = {
    gold: {
      key: 'gold',
      label: '琥珀暖金',
      bg1: '#fffdf4',
      bg2: '#f3dfba',
      border: '#b47c32',
      accent: '#9a6220',
      seal1: '#fff2bc',
      seal2: '#e2a93f',
      seal3: '#9c6216',
      ink: '#472508',
      sceneDesc: '琥珀暖金灯海顺着拱窗一路铺到湖畔老橡树，整座小镇像浸在温热的槐花蜜阳光里'
    },
    sakura: {
      key: 'sakura',
      label: '晨雾樱粉',
      bg1: '#fff9fb',
      bg2: '#f5dbe3',
      border: '#b8637a',
      accent: '#9e4862',
      seal1: '#ffe6ee',
      seal2: '#d97894',
      seal3: '#8d3752',
      ink: '#4b2030',
      sceneDesc: '晨雾樱粉的织带与花瓣在老橡树下随湖风轻舞，把夜色染成柔软甜暖的童话梦境'
    },
    starlight: {
      key: 'starlight',
      label: '星夜青蓝',
      bg1: '#f4f9fc',
      bg2: '#d5e4f0',
      border: '#4a7396',
      accent: '#2e5578',
      seal1: '#e0f1ff',
      seal2: '#5a89b5',
      seal3: '#264566',
      ink: '#1e344b',
      sceneDesc: '星夜青蓝的湖畔星灯倒映在波光里，仿佛整条银河沿着老橡树的枝桠轻轻落进了花房'
    }
  };

  function resolveEndingProfile(gameState, theaterState) {
    const gs = (gameState && typeof gameState === 'object') ? gameState : {};
    const ts = resolveTheaterState(theaterState);

    const festStage = Math.max(0, Number(gs.festivalStage) || 0);
    const keepsakeCount = Array.isArray(gs.ownedKeepsakes) ? gs.ownedKeepsakes.length : 0;
    const { tender, radiant } = getTraits(ts);
    const themeKey = getFestivalThemeKey(ts);
    const themeMeta = FESTIVAL_THEMES[themeKey] || FESTIVAL_THEMES.gold;
    const themePalette = {
      bg1: themeMeta.bg1,
      bg2: themeMeta.bg2,
      border: themeMeta.border,
      accent: themeMeta.accent,
      seal1: themeMeta.seal1,
      seal2: themeMeta.seal2,
      seal3: themeMeta.seal3,
      label: themeMeta.label,
      ink: themeMeta.ink
    };

    const keepsakeLine = keepsakeCount >= 6
      ? '贝壳柜台上整齐排开六位邻里亲手相赠的全部 6 件纪念信物，记录着每一段被花朵接住的心事。'
      : (keepsakeCount > 0
        ? `贝壳柜台边珍藏着 ${keepsakeCount} 件邻里留下的心意信物，在暖灯下轻轻发着微光。`
        : '贝壳柜台上的黄铜暖灯与店宠麦芽静静陪伴在侧，映照着整条街的温柔灯火。');

    let branch = 'B';
    let branchKey = 'warm_listener';
    let title = '温柔花语 · 蜜桃湾心灵治愈师';
    let kicker = `WARM FINALE · ${themePalette.label}暖灯治愈终章`;
    let headline = `${themePalette.label}灯火下，你以温柔倾听治愈了整座蜜桃湾`;
    let epilogue = '';

    if (festStage >= 3) {
      branch = 'A';
      branchKey = 'grand_festival';
      title = '星空花祭 · 蜜桃湾首席守灯人';
      kicker = `TRUE FINALE · ${themePalette.label}星空花祭盛典`;
      headline = `${themePalette.label}星空花拱下，蜜桃湾的暖灯永远为你长明`;
      epilogue = `七日归乡旅程与三阶段暖灯花祭全部圆满落成！${themeMeta.sceneDesc}。阿莫与露露分送着热气腾腾的槐花蜜可颂，布朗爷爷的怀表伴着薇薇安的《暖灯小夜曲》轻快滴答，诺亚在画布前举杯，玛莎奶奶与归家的小艾挽手微笑，橘猫麦芽蹲在花拱下打着呼噜——${keepsakeLine}外婆留下的老花房，终于在你手中迎来了最璀璨的新生。`;
    } else if (tender >= radiant) {
      branch = 'B';
      branchKey = 'warm_listener';
      title = '温柔花语 · 蜜桃湾心灵治愈师';
      kicker = `WARM FINALE · ${themePalette.label}温柔听花终章`;
      headline = `${themePalette.label}花祭夜色里，每一份笨拙心意都被你温柔接住`;
      epilogue = `七日七盏暖灯全部重新点亮！今夜的湖畔广场流淌着你亲手定下的【${themePalette.label}】微光，${themeMeta.sceneDesc}。阿莫不再害怕敲门，露露寻回了槐花蜜香气，布朗爷爷拧响了十年前的旧怀表，薇薇安与诺亚重拾热爱，小艾也回到了玛莎奶奶的茶桌旁。${keepsakeLine}你用安静倾听治愈了蜜桃湾，也被小镇一瓣一瓣温柔接住。`;
    } else {
      branch = 'C';
      branchKey = 'radiant_poet';
      title = '逐光新生 · 童话暖灯花艺诗人';
      kicker = `RADIANT FINALE · ${themePalette.label}逐光诗意终章`;
      headline = `${themePalette.label}星光映窗，你为蜜桃湾写下最明朗的花艺诗篇`;
      epilogue = `七日归乡主线圆满收官！你以【${themePalette.label}】点亮了蜜桃湾的暖灯花祭，${themeMeta.sceneDesc}。从帮阿莫与露露把贝壳街晒得香甜，到助诺亚办起暖光画展、陪薇薇安重返湖畔舞台，再到见证布朗爷爷与玛莎小院迎来新晴——${keepsakeLine}带着橘猫麦芽的呼噜声，这间花房将成为你面向未来最明亮的童话起点。`;
    }

    const certSubtitle = `荣誉称号：${title} · ${themePalette.label}花祭纪念`;

    return {
      branch,
      branchKey,
      title,
      themeKey,
      themeClass: `finale-theme-${themeKey}`,
      themePalette,
      kicker,
      headline,
      epilogue,
      certSubtitle,
      traits: {
        tender,
        radiant,
        dominant: tender >= radiant ? 'tender' : 'radiant',
        label: tender >= radiant ? '温柔倾听' : '率真逐光'
      },
      festivalStage: festStage,
      keepsakeCount
    };
  }

  // ============================================================================
  // 4. 手账「七日主线剧情回放 + 外婆的 7 张压花密笺」HTML 渲染器
  // ============================================================================
  function ensureStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .se-timeline-root {
        grid-column: 1 / -1;
        display: flex;
        flex-direction: column;
        gap: 14px;
        width: 100%;
        min-width: 0;
        box-sizing: border-box;
      }
      .se-timeline-root *,
      .se-timeline-root *::before,
      .se-timeline-root *::after {
        box-sizing: border-box;
      }
      .se-block {
        background: linear-gradient(180deg, #fffdf7 0%, #f7ebd2 100%);
        border: 2px solid #bd8747;
        border-radius: 16px;
        padding: 13px 14px 14px;
        box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.85), 0 4px 0 rgba(118, 74, 30, 0.22);
        min-width: 0;
      }
      .se-block-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        padding-bottom: 9px;
        margin-bottom: 10px;
        border-bottom: 1.5px dashed rgba(182, 134, 72, 0.44);
      }
      .se-block-title {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        margin: 0;
        font-family: var(--font-book, serif);
        font-size: 14.5px;
        font-weight: 900;
        color: #46270e;
      }
      .se-count-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 2px 10px;
        border-radius: 999px;
        background: rgba(226, 174, 84, 0.24);
        border: 1px solid rgba(180, 122, 42, 0.5);
        color: #704111;
        font-size: 11px;
        font-weight: 800;
      }
      .se-persona-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        margin-bottom: 10px;
      }
      .se-persona-chip {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 3px 9px;
        border-radius: 999px;
        background: rgba(255, 252, 244, 0.9);
        border: 1.2px solid rgba(186, 136, 72, 0.48);
        color: #623b16;
        font-size: 11px;
        font-weight: 700;
      }
      .se-persona-chip.is-theme-sakura {
        background: #fff3f7;
        border-color: rgba(184, 99, 122, 0.55);
        color: #82314a;
      }
      .se-persona-chip.is-theme-starlight {
        background: #eff6fc;
        border-color: rgba(74, 115, 150, 0.55);
        color: #294c6e;
      }
      .se-chapters-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 9px;
      }
      .se-chapter-btn {
        appearance: none;
        width: 100%;
        min-width: 0;
        text-align: left;
        font-family: inherit;
        padding: 10px 11px;
        border-radius: 13px;
        border: 1.8px solid #b88242;
        background: linear-gradient(180deg, #fffdf8 0%, #f6e7c7 100%);
        box-shadow: inset 0 1.5px 0 rgba(255, 255, 255, 0.9), 0 3px 0 rgba(124, 78, 30, 0.24);
        display: flex;
        flex-direction: column;
        gap: 5px;
        cursor: pointer;
        transition: transform 0.14s ease, box-shadow 0.14s ease, border-color 0.14s ease;
      }
      .se-chapter-btn:hover:not(.is-locked) {
        transform: translateY(-2px);
        border-color: #d48c28;
        box-shadow: inset 0 1.5px 0 rgba(255, 255, 255, 0.95), 0 5px 0 rgba(124, 78, 30, 0.26), 0 8px 16px rgba(84, 48, 12, 0.12);
      }
      .se-chapter-btn:active:not(.is-locked) {
        transform: translateY(1px);
        box-shadow: 0 1px 0 rgba(124, 78, 30, 0.28);
      }
      .se-chapter-btn.is-watched {
        border-color: #c28024;
        background: linear-gradient(180deg, #fffaf0 0%, #f9e6ba 100%);
      }
      .se-chapter-btn.is-locked {
        cursor: default;
        opacity: 0.72;
        border-style: dashed;
        border-color: rgba(164, 124, 76, 0.55);
        background: linear-gradient(180deg, rgba(255, 251, 242, 0.72) 0%, rgba(242, 229, 204, 0.72) 100%);
        box-shadow: none;
      }
      .se-ch-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        flex-wrap: wrap;
      }
      .se-ch-badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 1.5px 7px;
        border-radius: 999px;
        background: rgba(212, 152, 62, 0.22);
        border: 1px solid rgba(182, 122, 42, 0.42);
        color: #774612;
        font-size: 10.5px;
        font-weight: 800;
      }
      .se-ch-action {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        font-size: 10.5px;
        font-weight: 800;
        color: #8c5214;
      }
      .se-ch-title {
        font-family: var(--font-book, serif);
        font-size: 13px;
        font-weight: 900;
        color: #42240c;
        line-height: 1.35;
        word-break: break-word;
      }
      .se-ch-sub {
        font-size: 11px;
        color: #765331;
        line-height: 1.45;
      }
      .se-ch-choice {
        margin-top: 2px;
        padding: 4px 8px;
        border-radius: 8px;
        background: rgba(255, 253, 246, 0.85);
        border: 1px solid rgba(190, 140, 74, 0.42);
        color: #5c3715;
        font-size: 11px;
        line-height: 1.45;
        word-break: break-word;
      }
      .se-ch-choice strong {
        color: #8b4c14;
      }
      .se-notes-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
      }
      .se-note-card {
        position: relative;
        min-width: 0;
        padding: 12px 13px;
        border-radius: 14px;
        background:
          repeating-linear-gradient(180deg, transparent 0px, transparent 23px, rgba(196, 152, 94, 0.13) 23px, rgba(196, 152, 94, 0.13) 24px),
          linear-gradient(180deg, #fffdf8 0%, #f8edd6 100%);
        border: 1.8px solid #bd894c;
        box-shadow: inset 0 1.5px 0 rgba(255, 255, 255, 0.9), 0 3px 0 rgba(124, 78, 30, 0.2);
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .se-note-card.is-locked {
        opacity: 0.72;
        border-style: dashed;
        box-shadow: none;
      }
      .se-note-head {
        display: flex;
        align-items: center;
        gap: 9px;
        min-width: 0;
      }
      .se-note-flower-wrap {
        flex: 0 0 42px;
        width: 42px;
        height: 42px;
        border-radius: 11px;
        background: radial-gradient(circle at center, #fffdf8 0%, #f1dfc0 100%);
        border: 1.5px solid rgba(182, 130, 64, 0.55);
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }
      .se-note-flower {
        width: 36px;
        height: 36px;
        object-fit: contain;
        filter: drop-shadow(0 2px 3px rgba(72, 40, 14, 0.18));
      }
      .se-note-meta {
        flex: 1 1 auto;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .se-note-day {
        font-size: 10.5px;
        font-weight: 800;
        color: #8b561c;
      }
      .se-note-title {
        margin: 0;
        font-family: var(--font-book, serif);
        font-size: 13px;
        font-weight: 900;
        color: #43240c;
        line-height: 1.35;
        word-break: break-word;
      }
      .se-note-body {
        margin: 0;
        font-size: 12px;
        line-height: 1.72;
        color: #5b391a;
        word-break: break-word;
      }
      .se-note-sign {
        margin-top: auto;
        text-align: right;
        font-family: var(--font-book, serif);
        font-size: 11px;
        font-weight: 700;
        color: #885928;
      }
      .se-diary-divider {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 2px 2px 0;
        color: #7b4e1e;
        font-family: var(--font-book, serif);
        font-size: 13px;
        font-weight: 900;
      }
      .se-diary-divider::before,
      .se-diary-divider::after {
        content: "";
        flex: 1 1 auto;
        height: 1.5px;
        background: linear-gradient(90deg, transparent, rgba(186, 134, 68, 0.55), transparent);
      }
      @media (max-width: 680px) {
        .se-chapters-grid,
        .se-notes-grid {
          grid-template-columns: minmax(0, 1fr);
        }
        .se-block {
          padding: 11px 10px 12px;
        }
        .se-chapter-btn,
        .se-note-card {
          padding: 10px 10px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function resolveChapterCatalog() {
    const live = (global.ClayStoryTheater && Array.isArray(global.ClayStoryTheater.CHAPTERS))
      ? global.ClayStoryTheater.CHAPTERS
      : [];
    return FALLBACK_CHAPTERS.map((fb) => {
      const match = live.find((c) => c && c.id === fb.id);
      if (!match) return fb;
      return {
        ...fb,
        title: match.title || fb.title,
        subtitle: match.subtitle || match.location || fb.subtitle,
        badge: match.badge || match.dayLabel || fb.badge,
        liveChoices: extractLiveChoices(match)
      };
    });
  }

  function describeRecordedChoice(ch, ts) {
    const choices = ts.choices && typeof ts.choices === 'object' ? ts.choices : {};
    const raw = choices[ch.id];

    if (ch.id === 'ch6') {
      const hasCh6 = raw != null || (Array.isArray(ts.watchedIds) && ts.watchedIds.includes('ch6'));
      if (!hasCh6) return '';
      const tKey = getFestivalThemeKey(ts);
      const tLabel = (ch.themeLabels && ch.themeLabels[tKey]) || (FESTIVAL_THEMES[tKey] && FESTIVAL_THEMES[tKey].label) || '琥珀暖金';
      return `已定花祭主色：${tLabel}`;
    }

    if (raw == null) return '';

    // 优先匹配实时章节对象的选项标签
    if (Array.isArray(ch.liveChoices) && ch.liveChoices.length) {
      const rawKey = typeof raw === 'object' ? (raw.id || raw.key || raw.trait) : String(raw);
      const found = ch.liveChoices.find((opt, idx) => {
        if (!opt) return false;
        const idxKey = idx === 0 ? 'a' : (idx === 1 ? 'b' : 'c');
        return opt.id === rawKey || opt.key === rawKey || opt.trait === rawKey || idxKey === String(rawKey).toLowerCase();
      });
      if (found && (found.label || found.text)) {
        const traitTag = found.trait === 'radiant' ? '率真逐光' : (found.trait === 'tender' ? '温柔倾听' : '');
        return traitTag ? `${found.label || found.text}（${traitTag}）` : (found.label || found.text);
      }
    }

    const trait = readChapterTrait(ts, ch.id);
    if (trait && ch.choiceLabels && ch.choiceLabels[trait]) {
      const traitTag = trait === 'radiant' ? '率真逐光' : '温柔倾听';
      return `${ch.choiceLabels[trait]}（${traitTag}）`;
    }
    if (typeof raw === 'object' && (raw.label || raw.text)) {
      return String(raw.label || raw.text);
    }
    return '';
  }

  function getGrandmaNotes(dayIndex, freeMode, theaterState) {
    const ts = resolveTheaterState(theaterState);
    const watchedIds = Array.isArray(ts.watchedIds) ? ts.watchedIds : [];
    let highestWatchedDay = 1;
    watchedIds.forEach((id) => {
      const m = /^ch(\d+)$/.exec(String(id || ''));
      if (m) {
        const n = Number(m[1]);
        if (n >= 1 && n <= 7 && n > highestWatchedDay) highestWatchedDay = n;
      }
    });
    const baseDay = freeMode ? 7 : Math.min(7, Math.max(1, (Number(dayIndex) || 0) + 1));
    const maxUnlockedDay = freeMode ? 7 : Math.max(baseDay, highestWatchedDay);

    return GRANDMA_SECRET_NOTES.map((note) => {
      const flower = getFlowerMeta(note.flowerId);
      return {
        ...note,
        unlocked: !!freeMode || note.day <= maxUnlockedDay,
        flowerName: flower ? flower.name : '压花标本',
        flowerImg: flower ? flower.img : 'assets/fl_01.webp'
      };
    });
  }

  function renderStoryTimelineHtml(dayIndex, freeMode, theaterState) {
    ensureStyles();

    const ts = resolveTheaterState(theaterState);
    const watchedIds = Array.isArray(ts.watchedIds) ? ts.watchedIds : [];
    const safeDayIndex = Math.max(0, Number(dayIndex) || 0);
    const catalog = resolveChapterCatalog();

    // 同步 ClayStoryTheater.getUnlockedChapters（若存在），再与进度/已观看集合并集
    const unlockedSet = new Set(['ch0']);
    if (global.ClayStoryTheater && typeof global.ClayStoryTheater.getUnlockedChapters === 'function') {
      try {
        const list = global.ClayStoryTheater.getUnlockedChapters(safeDayIndex, !!freeMode);
        if (Array.isArray(list)) {
          list.forEach((item) => {
            const cid = typeof item === 'string' ? item : (item && item.id);
            if (cid) unlockedSet.add(cid);
          });
        }
      } catch (_) {}
    }
    watchedIds.forEach((cid) => {
      if (cid) unlockedSet.add(cid);
    });
    catalog.forEach((ch) => {
      if (freeMode || ch.day === 0 || safeDayIndex >= ch.day) {
        unlockedSet.add(ch.id);
      }
    });

    const watchedCount = catalog.filter((ch) => watchedIds.includes(ch.id)).length;
    const { tender, radiant } = getTraits(ts);
    const themeKey = getFestivalThemeKey(ts);
    const themeMeta = FESTIVAL_THEMES[themeKey] || FESTIVAL_THEMES.gold;
    const hasChosenTheme = watchedIds.includes('ch6') || !!(ts.choices && ts.choices.ch6) || (ts.festivalTheme && ts.festivalTheme !== 'gold');

    const chaptersHtml = catalog.map((ch) => {
      const isWatched = watchedIds.includes(ch.id);
      const isUnlocked = unlockedSet.has(ch.id);
      const choiceText = describeRecordedChoice(ch, ts);

      if (!isUnlocked) {
        return `
          <div class="se-chapter-btn is-locked" aria-disabled="true">
            <div class="se-ch-top">
              <span class="se-ch-badge">${ic('ribbon', 'clay-ic-xs')} ${escapeHtml(ch.badge)}</span>
              <span class="se-ch-action">第 ${ch.day} 日傍晚解锁</span>
            </div>
            <div class="se-ch-title">未启封主线篇章</div>
            <div class="se-ch-sub">完成第 ${ch.day} 日营业委托后，傍晚暖灯剧场将自动拉开帷幕……</div>
          </div>
        `;
      }

      const statusLabel = isWatched ? '重温本幕' : '点击观看';
      const choiceBlock = choiceText
        ? `<div class="se-ch-choice"><strong>你的抉择：</strong>${escapeHtml(choiceText)}</div>`
        : `<div class="se-ch-sub">${escapeHtml(ch.subtitle)}</div>`;

      return `
        <button type="button" class="se-chapter-btn is-unlocked ${isWatched ? 'is-watched' : ''}" data-replay-chapter="${escapeHtml(ch.id)}">
          <div class="se-ch-top">
            <span class="se-ch-badge">${ic(ch.iconKey || 'lantern', 'clay-ic-xs')} ${escapeHtml(ch.badge)}</span>
            <span class="se-ch-action">${ic('play', 'clay-ic-xs')} ${statusLabel}</span>
          </div>
          <div class="se-ch-title">《${escapeHtml(ch.title)}》</div>
          ${choiceBlock}
        </button>
      `;
    }).join('');

    const notes = getGrandmaNotes(safeDayIndex, !!freeMode, ts);
    const unlockedNotesCnt = notes.filter((n) => n.unlocked).length;

    const notesHtml = notes.map((note) => {
      if (!note.unlocked) {
        return `
          <article class="se-note-card is-locked">
            <div class="se-note-head">
              <div class="se-note-flower-wrap">${ic('ribbon', 'clay-ic-sm')}</div>
              <div class="se-note-meta">
                <span class="se-note-day">第 ${note.day} 日压花密笺 · 尚未启封</span>
                <h4 class="se-note-title">外婆藏在标本页里的秘密</h4>
              </div>
            </div>
            <p class="se-note-body">推进至第 ${note.day} 日营业后，这枚压着当季鲜花的铅笔眉批将会悄然浮现……</p>
          </article>
        `;
      }

      return `
        <article class="se-note-card">
          <div class="se-note-head">
            <div class="se-note-flower-wrap">
              <img class="se-note-flower" src="${escapeHtml(note.flowerImg)}" alt="${escapeHtml(note.flowerName)}" />
            </div>
            <div class="se-note-meta">
              <span class="se-note-day">第 ${note.day} 日压花 · ${escapeHtml(note.flowerName)}</span>
              <h4 class="se-note-title">${escapeHtml(note.title)}</h4>
            </div>
          </div>
          <p class="se-note-body">${escapeHtml(note.body)}</p>
          <div class="se-note-sign">${escapeHtml(note.signature)}</div>
        </article>
      `;
    }).join('');

    const personaSummary = `
      <div class="se-persona-bar">
        <span class="se-persona-chip">${ic('heart', 'clay-ic-xs')} 温柔倾听 ${tender}</span>
        <span class="se-persona-chip">${ic('sun', 'clay-ic-xs')} 率真逐光 ${radiant}</span>
        <span class="se-persona-chip is-theme-${escapeHtml(themeKey)}">${ic('lantern', 'clay-ic-xs')} 花祭主色：${escapeHtml(hasChosenTheme ? themeMeta.label : `${themeMeta.label}（待第 6 日定色）`)}</span>
      </div>
    `;

    return `
      <section class="se-timeline-root" aria-label="七日主线剧情回放与外婆压花密笺">
        <div class="se-block se-replay-block">
          <div class="se-block-head">
            <h3 class="se-block-title">${ic('book', 'clay-ic-sm')} 主线剧场章节回放</h3>
            <span class="se-count-pill">已点亮 ${watchedCount} / ${catalog.length} 幕</span>
          </div>
          ${personaSummary}
          <div class="se-chapters-grid">${chaptersHtml}</div>
        </div>

        <div class="se-block se-notes-block">
          <div class="se-block-head">
            <h3 class="se-block-title">${ic('flower', 'clay-ic-sm')} 外婆的压花密笺</h3>
            <span class="se-count-pill">已收集 ${unlockedNotesCnt} / ${notes.length} 笺</span>
          </div>
          <div class="se-notes-grid">${notesHtml}</div>
        </div>

        <div class="se-diary-divider">
          ${ic('diary', 'clay-ic-xs')} 店主归乡手记
        </div>
      </section>
    `;
  }

  // 页面加载时预注入样式（Node 环境下安全跳过）
  ensureStyles();

  global.ClayStoryEchoes = {
    ORDER_ECHOES,
    GRANDMA_SECRET_NOTES,
    FESTIVAL_THEMES,
    getOrderEcho,
    getGrandmaNotes,
    renderStoryTimelineHtml,
    resolveEndingProfile,
    ensureStyles
  };
})(typeof window !== 'undefined' ? window : globalThis);
