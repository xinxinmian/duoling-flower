// src/storyTheater.js — 《多灵球的花店 · 蜜桃海边》绘本主线互动剧场 (window.ClayStoryTheater)
// 8 幕手工主线章节（序幕 + 第 1~7 日傍晚转折与终章）· 双角色粘土立绘演出 · 打字机柔声配音 · 性格与花祭主题分支 · 零 OS Emoji

(function (global) {
  'use strict';

  const STORAGE_KEY = 'duoling_peach_theater_v1';
  const TYPEWRITER_MS = 28;
  const EPILOGUE_AUTO_CLOSE_MS = 2300;

  // 角色演出档案（严格对应 assets/ 真实 3D 粘土立绘与 shopData.js 语音音高）
  const ACTORS = {
    duoling: { id:'duoling', get name(){return '花艺师 · '+this.shortName}, get shortName(){return window.ShopLook?.owner||'多灵球'}, img:'assets/owner.webp', pitch:560, accent:'#6287a4', iconKey:'flower' },
    milo: {
      id: 'milo',
      name: '邮差少年 · 阿莫',
      shortName: '阿莫',
      img: 'assets/npc_01.webp',
      pitch: 520,
      accent: '#d99a3a',
      iconKey: 'mail'
    },
    lulu: {
      id: 'lulu',
      name: '面包师 · 露露',
      shortName: '露露',
      img: 'assets/npc_02.webp',
      pitch: 630,
      accent: '#dc7c8b',
      iconKey: 'flower'
    },
    arthur: {
      id: 'arthur',
      name: '布朗爷爷',
      shortName: '布朗爷爷',
      img: 'assets/npc_03.webp',
      pitch: 340,
      accent: '#b9823c',
      iconKey: 'gear'
    },
    vivian: {
      id: 'vivian',
      name: '薇薇安',
      shortName: '薇薇安',
      img: 'assets/npc_04.webp',
      pitch: 575,
      accent: '#9174c4',
      iconKey: 'sparkle'
    },
    martha: {
      id: 'martha',
      name: '玛莎奶奶',
      shortName: '玛莎奶奶',
      img: 'assets/npc_05.webp',
      pitch: 410,
      accent: '#6f9664',
      iconKey: 'leaf'
    },
    noah: {
      id: 'noah',
      name: '小画家 · 诺亚',
      shortName: '诺亚',
      img: 'assets/npc_06.webp',
      pitch: 550,
      accent: '#d67c52',
      iconKey: 'palette'
    },
    malt: {
      id: 'malt',
      name: '店宠橘猫 · 麦芽',
      shortName: '麦芽',
      img: 'assets/shop_cat.webp',
      pitch: 680,
      accent: '#df9142',
      iconKey: 'paw',
      isPet: true
    },
    grandma: {
      id: 'grandma',
      name: '外婆的压花手账',
      shortName: '外婆回音',
      img: null,
      pitch: 440,
      accent: '#c88d32',
      iconKey: 'lantern',
      isVoiceover: true
    },
    narrator: {
      id: 'narrator',
      name: '暖灯手账 · 旁白',
      shortName: '旁白',
      img: null,
      pitch: 470,
      accent: '#8c6138',
      iconKey: 'book',
      isVoiceover: true
    }
  };

  const FESTIVAL_THEMES = {
    gold: {
      key: 'gold',
      label: '琥珀暖金',
      color: '#e5a93c',
      glow: 'rgba(242, 190, 92, 0.42)'
    },
    sakura: {
      key: 'sakura',
      label: '晨雾樱粉',
      color: '#e592a5',
      glow: 'rgba(229, 146, 165, 0.42)'
    },
    starlight: {
      key: 'starlight',
      label: '星夜青蓝',
      color: '#5c82b8',
      glow: 'rgba(104, 148, 206, 0.42)'
    }
  };

  const LANTERN_CONSTELLATION = [
    { id: 'milo', label: '阿莫', color: '#f7de8c' },
    { id: 'lulu', label: '露露', color: '#f8b9c2' },
    { id: 'arthur', label: '布朗', color: '#e9c47c' },
    { id: 'vivian', label: '薇薇安', color: '#d4bdf2' },
    { id: 'martha', label: '玛莎', color: '#cde0b8' },
    { id: 'noah', label: '诺亚', color: '#f5a67e' }
  ];

  const SEED_NAME_FALLBACK = {
    lily: '晨光铃兰种球',
    peony: '莎拉芍药花种',
    fairy_kiss: '仙子之吻花种',
    ranunculus: '落日洋牡丹块根',
    lychee_rose: '荔枝玫瑰嫩苗',
    tulip: '奶油郁金香种球'
  };

  // ============ 8 幕手工精雕主线章节 ============
  const CHAPTERS = [
    {
      id: 'ch0',
      day: 0,
      chapterNum: '序幕',
      title: '外婆留下的黄铜钥匙',
      kicker: 'PROLOGUE · 归乡初晨',
      backdrop: 'assets/bay.webp',
      mood: 'morning',
      cast: { left: 'duoling', right: 'malt' },
      beats: [
        {
          speaker: 'duoling',
          text: '麦芽，我回来啦！外婆的钥匙还在围裙口袋里呢。听，贝壳风铃响了，咱们开门迎客吧。'
        },
        {
          speaker: 'malt',
          sfx: 'playCatPurr',
          text: '“咪呜——呼噜呼噜♪” 一只圆滚滚的小橘猫从沙发边走来，颈间的铜铃轻轻响了两声。它把脑袋往你掌心里一拱，趴下了。原来，已经有谁在等你开门了。'
        },
        {
          speaker: 'narrator',
          text: '贝壳柜台正中摊开着外婆的《七盏暖灯手账》，扉页落着温柔钢笔字：“孩子，不必急着做厉害的大人。替小镇点亮七盏暖灯之前，先让自己喘一口气吧。”'
        }
      ],
      choicePrompt: '晨光正漫过花房拱窗，新生活的第一刻，你想先——',
      choices: [
        {
          id: 'a',
          label: '轻抚麦芽，先点亮窗边那盏黄铜暖灯',
          summaryLabel: '先点亮窗边那盏黄铜暖灯',
          trait: 'tender',
          traitTag: '温柔倾听',
          iconKey: 'lantern',
          reward: { coins: 15 },
          rewardLabel: '+15 发光贝壳',
          epilogue: '黄铜暖灯流淌出蜂蜜般的琥珀微光，麦芽舒服地蜷进灯影里打呼噜，小爪子还替你拍出了 15 枚亮晶晶的旧贝壳。'
        },
        {
          id: 'b',
          label: '推开木窗深呼吸，把招牌擦得亮晶晶',
          summaryLabel: '推开木窗擦亮花房招牌',
          trait: 'radiant',
          traitTag: '率真逐光',
          iconKey: 'sun',
          reward: { seedId: 'tulip', seedQty: 1 },
          rewardLabel: '+1 奶油郁金香种球',
          epilogue: '带着晨露的春风涌满整间花房，窗台缝里藏着外婆留下的小纸包——里面正是一枚饱满的奶油郁金香种球！'
        }
      ]
    },
    {
      id: 'ch1',
      day: 1,
      chapterNum: '第一幕',
      title: '未寄出的第一张压花信',
      kicker: 'DAY 1 DUSK · 免租花房的秘密',
      backdrop: 'assets/bay.webp',
      mood: 'dusk',
      cast: { left: 'milo', right: 'malt' },
      beats: [
        {
          speaker: 'narrator',
          text: '第一日傍晚打烊前，麦芽从收银木匣深处扒出一枚压着干白玉兰的旧书签——背面竟折着花房契约，落着“永久免租 · 仅以花香偿付”的暖红火漆印。'
        },
        {
          speaker: 'milo',
          text: '“呀，那是我爷爷当老邮差时替你外婆见证的约定！”阿莫扶了扶贝雷帽，眼里闪着佩服的光，“外婆说，只要店里还有人愿替街坊扎一束解开心结的花，这屋子就永远免租。”'
        },
        {
          speaker: 'malt',
          sfx: 'playCatPurr',
          text: '“呼噜～喵呜♪” 麦芽轻轻把小肉垫按在白玉兰书签旁，冲你慢慢眨了眨琥珀色的眼睛。'
        },
        {
          speaker: 'milo',
          text: '“而且河畔老船匠今早真的把那瓶白玉兰摆上窗台啦！第一天就让贝壳街暖起来，新任花艺师，这枚白玉兰书签你打算怎么安放呢？”'
        }
      ],
      choicePrompt: '指尖抚过外婆留下的干白玉兰书签，你微笑着决定——',
      choices: [
        {
          id: 'a',
          label: '把白玉兰书签夹进手账首页，请阿莫喝杯热花茶',
          summaryLabel: '珍藏白玉兰书签并邀阿莫喝茶',
          trait: 'tender',
          traitTag: '温柔倾听',
          iconKey: 'book',
          reward: { bonds: [{ custId: 'milo', delta: 12 }] },
          rewardLabel: '阿莫心意 +12',
          epilogue: '阿莫捧着冒热气的花茶杯红了耳尖：“这是我送信以来最暖的傍晚！明天一早我也准时来给花房送好消息！”'
        },
        {
          id: 'b',
          label: '把免租契约挂在暖灯下，约好明天元气营业',
          summaryLabel: '把暖灯契约高挂窗前元气营业',
          trait: 'radiant',
          traitTag: '率真逐光',
          iconKey: 'shell',
          reward: { coins: 20 },
          rewardLabel: '+20 发光贝壳',
          epilogue: '阿莫笑着掏出老船匠夹在信里的 20 枚发光贝壳：“有你接过外婆的钥匙，贝壳街这下热闹定了！”'
        }
      ]
    },
    {
      id: 'ch2',
      day: 2,
      chapterNum: '第二幕',
      title: '老钟表铺的十年前旧合影',
      kicker: 'DAY 2 DUSK · 停办多年的花祭记忆',
      backdrop: 'assets/scene_market.jpg',
      mood: 'dusk',
      cast: { left: 'arthur', right: 'lulu' },
      beats: [
        {
          speaker: 'narrator',
          text: '细雨渐歇的黄昏，布朗爷爷收起油纸伞走上柜台，露露也提着温热的蜂蜜可颂纸袋跟了进来。两人小心翼翼摊开了一张泛黄的十年前合影。'
        },
        {
          speaker: 'arthur',
          text: '“你看这儿——十年前的第一届暖灯花祭，你外婆把七盏黄铜灯从花房一路挂到湖畔老橡树，我老伴和露露的外婆就并肩站在鲜花拱门下笑呢。”'
        },
        {
          speaker: 'lulu',
          text: '“后来老街慢慢冷清，花祭也停了好几年……可这两天闻见你店里的花香，连隔壁板着脸的面粉坊大叔都悄悄问我，今年还能不能再办一次花祭！”'
        },
        {
          speaker: 'arthur',
          text: '“老头子修表还行，重新聚起整条街的心气可得靠你们年轻人。孩子，你愿意和我们一道，把十年前的暖灯花祭重新点亮吗？”'
        }
      ],
      choicePrompt: '望着旧合影里暖金色的湖畔花拱门，你认真回应——',
      choices: [
        {
          id: 'a',
          label: '握住爷爷与露露的手：“我们一起把花祭温柔地重启吧”',
          summaryLabel: '与布朗爷爷和露露约定重启花祭',
          trait: 'tender',
          traitTag: '温柔倾听',
          iconKey: 'heart',
          reward: { bonds: [{ custId: 'arthur', delta: 10 }, { custId: 'lulu', delta: 10 }] },
          rewardLabel: '布朗爷爷 & 露露心意各 +10',
          epilogue: '布朗爷爷眼眶微微泛暖，露露开心击掌：“太好啦！我这就和面粉坊大叔把百只槐花蜜可颂排进花祭菜单！”'
        },
        {
          id: 'b',
          label: '眼睛发亮地立下约定：“要办成比十年前更灿烂的花祭！”',
          summaryLabel: '立志点亮最灿烂的一届暖灯花祭',
          trait: 'radiant',
          traitTag: '率真逐光',
          iconKey: 'pot',
          reward: { seedId: 'ranunculus', seedQty: 1 },
          rewardLabel: '+1 落日洋牡丹块根',
          epilogue: '布朗爷爷爽朗大笑，从大衣袋里摸出一枚珍藏的落日洋牡丹块根：“好心气！拿去种在窗台，花祭那天一定最耀眼！”'
        }
      ]
    },
    {
      id: 'ch3',
      day: 3,
      chapterNum: '第三幕',
      title: '雨夜来电与告别焦虑',
      kicker: 'DAY 3 RAIN · 与都市倦怠温柔道别',
      backdrop: 'assets/bay.webp',
      mood: 'rain',
      cast: { left: 'noah', right: 'malt' },
      beats: [
        {
          speaker: 'narrator',
          text: '春雨沙沙叩着拱窗，围裙兜里的手机忽然接连震动——大城市前同事群里仍在争吵排期、改稿与无休止的指标，冷蓝色的屏幕光一瞬刺痛了眼眶。'
        },
        {
          speaker: 'malt',
          sfx: 'playCatPurr',
          text: '“咪呜……” 麦芽轻轻跳上原木桌，用暖烘烘的小脑袋把亮屏的手机顶到一旁，尾巴一圈圈卷在你的手腕上。'
        },
        {
          speaker: 'noah',
          text: '在檐下避雨的诺亚探进门来，递过一块干毛巾：“你刚才皱眉的表情，和我上次被说‘色感不标准’时一模一样。可花开从来不需要向谁交报表，对吧？”'
        },
        {
          speaker: 'narrator',
          text: '窗外是温柔的蜜桃湾春雨，屋内飘着白玉兰、非洲菊与暖茶的气息。这一次，夜晚不再属于无尽焦虑——你看着熄了又亮的旧工作群，做出了选择。'
        }
      ],
      choicePrompt: '面对闪烁不停的大城市旧群消息，你深吸一口花香，决定——',
      choices: [
        {
          id: 'a',
          label: '温和却坚定地关掉旧群，专注眼前的花香',
          summaryLabel: '从容告别旧工作群，专注眼前花香',
          trait: 'tender',
          traitTag: '温柔倾听',
          iconKey: 'moon',
          reward: { coins: 25 },
          rewardLabel: '+25 发光贝壳',
          epilogue: '关掉提示音的那一秒，压在胸口整整一年的倦意悄然化开。诺亚笑着把画展预支的 25 枚发光贝壳推到桌前：“敬自由又安静的雨夜！”'
        },
        {
          id: 'b',
          label: '拍下窗台刚开的鲜花回赠给同样疲惫的旧友',
          summaryLabel: '拍下窗台鲜花把暖意寄给旧友',
          trait: 'radiant',
          traitTag: '率真逐光',
          iconKey: 'sparkle',
          reward: { seedId: 'lily', seedQty: 1, bonds: [{ custId: 'noah', delta: 12 }] },
          rewardLabel: '+1 晨光铃兰种球 · 诺亚心意 +12',
          epilogue: '片刻后旧友回复“谢谢，我也决定今晚早点下班了”。诺亚眼里亮起暖光，把晨光铃兰种球塞给你：“你的花香，真的能照到那么远的城市呀！”'
        }
      ]
    },
    {
      id: 'ch4',
      day: 4,
      chapterNum: '第四幕',
      title: '可颂与晚风的心动暗号',
      kicker: 'DAY 4 BREEZE · 贝壳街心动特辑',
      backdrop: 'assets/scene_plaza.jpg',
      mood: 'sunset',
      cast: { left: 'milo', right: 'lulu' },
      beats: [
        {
          speaker: 'narrator',
          text: '第四日黄昏，湖畔晚风暖得像刷了一层槐花蜜。阿莫扶着歪掉的邮差帽，露露拎着热腾腾的面包纸袋，两人红着脸一起挤到了花房柜台前。'
        },
        {
          speaker: 'milo',
          text: '“那个……今天是露露面包坊一周年，我们要把你帮着插的两瓶花摆在一起留念！可、可我刚提笔写花签，紧张得连写错三个字……”'
        },
        {
          speaker: 'lulu',
          text: '“噗嗤，平时送信写回执字迹明明最端正啦！”露露笑弯了眼睛，把蘸水笔递到你手里，“首席听花人，请替我们选一句周年纪念花签暗号吧！”'
        },
        {
          speaker: 'narrator',
          text: '夕阳把两张年轻的笑脸染成温柔蜜桃色，风铃随风叮当摇晃，整条贝壳街似乎都竖起了耳朵，等着听你的祝福。'
        }
      ],
      choicePrompt: '蘸好暖金墨水，你在阿莫与露露的周年花签上写下——',
      choices: [
        {
          id: 'a',
          label: '愿每晚最后一个可颂，都刚好留给绕远路的人',
          summaryLabel: '题签「最后一个可颂留给绕远路的人」',
          trait: 'tender',
          traitTag: '温柔倾听',
          iconKey: 'mail',
          reward: { bonds: [{ custId: 'milo', delta: 15 }, { custId: 'lulu', delta: 15 }] },
          rewardLabel: '阿莫 & 露露心意各 +15',
          epilogue: '阿莫瞬间从耳朵红到帽檐，露露却笑着把花签小心收进围裙口袋：“这是贝壳街最精准、也最温柔的秘密暗号啦！”'
        },
        {
          id: 'b',
          label: '祝面包香与花香，把整条贝壳街都晒得甜甜的',
          summaryLabel: '题签「愿面包香与花香晒甜贝壳街」',
          trait: 'radiant',
          traitTag: '率真逐光',
          iconKey: 'flower',
          reward: { bonds: [{ custId: 'milo', delta: 15 }, { custId: 'lulu', delta: 15 }] },
          rewardLabel: '阿莫 & 露露心意各 +15',
          epilogue: '两人齐声欢呼着把花签系在玫瑰枝上，露露塞给你一只刚出炉的蜂蜜可颂，阿莫笑得比湖面晚霞还要明亮！'
        }
      ]
    },
    {
      id: 'ch5',
      day: 5,
      chapterNum: '第五幕',
      title: '老橡树下的重逢与钟声',
      kicker: 'DAY 5 GOLDEN · 重响的摆钟与归家茶',
      backdrop: 'assets/scene_beach.jpg',
      mood: 'sunset',
      cast: { left: 'martha', right: 'arthur' },
      beats: [
        {
          speaker: 'narrator',
          text: '金色河湾飘来悠长清越的钟声——当、当、当！停摆十年的老钟表铺大摆钟重新敲响，玛莎奶奶与布朗爷爷正并肩站在花房外的河畔木桥边。'
        },
        {
          speaker: 'martha',
          text: '“好孩子，小艾刚喝完两杯热洋甘菊茶，枕着我的肩头睡沉了。她行李箱最上面，还好好夹着你替奶奶拍的那张花束明信片呢。”'
        },
        {
          speaker: 'arthur',
          text: '“哈哈，我怀里那枚停了十年的老怀表也重新‘滴答、滴答’走起来咯！”爷爷摩挲着铜盖，笑得豁然开朗，“时间走动起来才明白，春天从来没走远。”'
        },
        {
          speaker: 'martha',
          text: '“你外婆以前总说，多灵球的花店是替小镇保管思念的地方。孩子，今夜河风正好，奶奶和老布朗都想给你添一份花房的心意。”'
        }
      ],
      choicePrompt: '听着河风里绵长的钟声，你微笑着回应两位长辈——',
      choices: [
        {
          id: 'a',
          label: '邀两位长辈在暖灯下再添一壶热茶，细听外婆旧事',
          summaryLabel: '与玛莎奶奶和布朗爷爷围灯话旧',
          trait: 'tender',
          traitTag: '温柔倾听',
          iconKey: 'pot',
          reward: {
            bonds: [{ custId: 'martha', delta: 12 }, { custId: 'arthur', delta: 12 }],
            seedId: 'peony',
            seedQty: 1
          },
          rewardLabel: '玛莎 & 布朗心意各 +12 · +1 莎拉芍药花种',
          epilogue: '玛莎奶奶笑眯眯地把一粒珍藏的莎拉芍药花种放进你掌心：“外婆最偏爱五月芍药，今年让它在你的窗台盛放吧。”'
        },
        {
          id: 'b',
          label: '约定明早一起为花祭扎满整条贝壳街的迎宾花环',
          summaryLabel: '相约携手筹备贝壳街花祭花环',
          trait: 'radiant',
          traitTag: '率真逐光',
          iconKey: 'shell',
          reward: {
            bonds: [{ custId: 'martha', delta: 10 }, { custId: 'arthur', delta: 10 }],
            coins: 35
          },
          rewardLabel: '玛莎 & 布朗心意各 +10 · +35 发光贝壳',
          epilogue: '布朗爷爷精神抖擞地递来一袋 35 枚发光贝壳：“一言为定！明早我把全套黄铜工具箱都搬来帮你搭花拱门！”'
        }
      ]
    },
    {
      id: 'ch6',
      day: 6,
      chapterNum: '第六幕',
      title: '花祭前夜：点亮哪一色星光？',
      kicker: 'DAY 6 EVE · 决定第七日花祭主色调',
      backdrop: 'assets/scene_plaza.jpg',
      mood: 'starlight',
      cast: { left: 'vivian', right: 'noah' },
      beats: [
        {
          speaker: 'narrator',
          text: '花祭前夜，湖畔老橡树下晚雾温柔。薇薇安轻轻试着《暖灯小夜曲》的尾音，诺亚在画架旁高高举起三卷泛着柔光的丝绸彩灯带。'
        },
        {
          speaker: 'vivian',
          text: '“刚才音乐会散场时，我看见对岸一扇扇拱窗跟着琴声亮了起来。明天就是第七日暖灯花祭——最后的庆典主色，全镇一致决定交给你这位花房主人来定！”'
        },
        {
          speaker: 'noah',
          text: '“我调了三套最童话的光色：像古铜吊灯的「琥珀暖金」、像玫瑰晨雾的「晨雾樱粉」，还有像自由湖空的「星夜青蓝」！明天的盛典和毕业证书都会染上你选的那抹星光！”'
        },
        {
          speaker: 'narrator',
          text: '湖风卷起零星花瓣，七日归乡即将迎来最灿烂的盛典。抬头望着老橡树枝头待亮的彩灯，你决定把明日的暖灯花祭点亮成——'
        }
      ],
      choicePrompt: '选定第七日「暖灯花祭」主色调（将永久印刻在终章盛典与毕业证书上）：',
      choices: [
        {
          id: 'a',
          label: '琥珀暖金 · 像外婆古铜吊灯般永不熄灭的蜂蜜暖光',
          summaryLabel: '选定花祭主题「琥珀暖金」',
          trait: 'tender',
          traitTag: '琥珀暖金主题',
          festivalTheme: 'gold',
          themeColor: '#e5a93c',
          iconKey: 'lantern',
          reward: {
            bonds: [{ custId: 'vivian', delta: 12 }, { custId: 'noah', delta: 12 }],
            coins: 25
          },
          rewardLabel: '主题：琥珀暖金 · 薇薇安 & 诺亚心意 +12 · +25 贝壳',
          epilogue: '暖金灯串试亮的一瞬，整棵老橡树宛若童话里的黄金穹顶！诺亚激动举起画笔：“这就是蜜桃湾最经典、最治愈的暖灯光色！”'
        },
        {
          id: 'b',
          label: '晨雾樱粉 · 如奶油玫瑰与春风落瓣般柔甜梦幻',
          summaryLabel: '选定花祭主题「晨雾樱粉」',
          trait: 'tender',
          traitTag: '晨雾樱粉主题',
          festivalTheme: 'sakura',
          themeColor: '#e592a5',
          iconKey: 'flower',
          reward: {
            bonds: [{ custId: 'vivian', delta: 12 }, { custId: 'noah', delta: 12 }],
            seedId: 'fairy_kiss',
            seedQty: 1
          },
          rewardLabel: '主题：晨雾樱粉 · 薇薇安 & 诺亚心意 +12 · +1 仙子之吻花种',
          epilogue: '漫天柔粉星光映进湖水，薇薇安轻拉出一串清甜泛音，把一粒仙子之吻花种放进你手心：“明天的花祭一定会甜进童话里。”'
        },
        {
          id: 'c',
          label: '星夜青蓝 · 似湖畔微光与自由夜空般清澈辽阔',
          summaryLabel: '选定花祭主题「星夜青蓝」',
          trait: 'radiant',
          traitTag: '星夜青蓝主题',
          festivalTheme: 'starlight',
          themeColor: '#5c82b8',
          iconKey: 'mistStar',
          reward: {
            bonds: [{ custId: 'vivian', delta: 12 }, { custId: 'noah', delta: 12 }],
            seedId: 'lychee_rose',
            seedQty: 1
          },
          rewardLabel: '主题：星夜青蓝 · 薇薇安 & 诺亚心意 +12 · +1 荔枝玫瑰嫩苗',
          epilogue: '清透的星夜青蓝在橡树冠顶缓缓流淌，湖面倒映出整片星河！诺亚赞叹着把荔枝玫瑰嫩苗交给你：“自由、澄澈、独一无二！”'
        }
      ]
    },
    {
      id: 'ch7',
      day: 7,
      chapterNum: '终章',
      title: '外婆的最后一页手账：花房真正的名字',
      kicker: 'FINALE EVE · 七灯齐明之夜',
      backdrop: 'assets/bay.webp',
      mood: 'finale',
      showLanterns: true,
      cast: { center: 'malt' },
      beats: [
        {
          speaker: 'narrator',
          text: '第七日暮色降临，拱窗外贝壳街的六盏暖灯尽数点亮——阿莫、露露、布朗爷爷、薇薇安、玛莎奶奶与诺亚的灯火在夜风里连成一条发光的河。'
        },
        {
          speaker: 'malt',
          sfx: 'playCatPurr',
          text: '“呼噜呼噜～喵呜♪” 麦芽跃上橡木桌，用粉嫩鼻尖轻轻推开了外婆花艺手账的最后一页，一张夹着干白玉兰与金秋银杏的信笺滑落掌心。'
        },
        {
          speaker: 'grandma',
          text: (st) => {
            const themeInfo = FESTIVAL_THEMES[st.festivalTheme] || FESTIVAL_THEMES.gold;
            const tender = (st.traits && st.traits.tender) || 0;
            const radiant = (st.traits && st.traits.radiant) || 0;
            const stylePhrase = radiant > tender
              ? '率真逐光、敢把晴天递给别人的明亮心意'
              : '细心倾听、温柔接住每一份笨拙心事的耐心';
            return `“亲爱的孩子：看见窗外由你亲手选定的「${themeInfo.label}」星光了吗？这七天里，你以${stylePhrase}，早就替外婆重新唤醒了这间花房真正的名字。”`;
          }
        },
        {
          speaker: 'grandma',
          text: '“它从来不只是一间卖花的铺子，而是让疲惫旅人能够放心停靠、重新爱上生活的『归途花房』。推开门吧，全镇正举着暖灯，在湖畔广场等你赴约。”'
        }
      ],
      choicePrompt: '合上外婆的压花手账，摸了摸麦芽暖烘烘的耳朵，你准备步入暖灯花祭终章——',
      choices: [
        {
          id: 'a',
          label: '轻触门檐铜铃：“外婆，我会替大家长守这盏暖灯”',
          summaryLabel: '立誓长守蜜桃湾暖灯',
          trait: 'tender',
          traitTag: '温柔守护',
          iconKey: 'lantern',
          reward: { coins: 40 },
          rewardLabel: '+40 发光贝壳 · 开启花祭终章',
          epilogue: '风铃漾出清澈的大调和声，七盏暖灯在同一刻盛放——属于你的第七日暖灯花祭盛典，就此启幕！'
        },
        {
          id: 'b',
          label: '挂出「明日照常营业」木牌，笑着迈向湖畔花祭',
          summaryLabel: '挂出明日营业木牌奔赴花祭',
          trait: 'radiant',
          traitTag: '逐光新生',
          iconKey: 'sparkle',
          reward: { coins: 40 },
          rewardLabel: '+40 发光贝壳 · 开启花祭终章',
          epilogue: '门外传来全镇街坊的欢呼与悠扬琴声，七日归乡化作崭新的人生起点——暖灯花祭盛典，为你开启！'
        }
      ]
    }
  ];

  const CHAPTER_MAP = Object.create(null);
  for (let i = 0; i < CHAPTERS.length; i++) {
    CHAPTER_MAP[CHAPTERS[i].id] = CHAPTERS[i];
  }

  // ============ 持久化状态 ============

  function createEmptyState() {
    return {
      watchedIds: [],
      choices: {},
      traits: { tender: 0, radiant: 0 },
      festivalTheme: 'gold'
    };
  }

  let theaterState = createEmptyState();
  let activeSession = null;
  let styleInjected = false;
  let keydownBound = false;

  function normalizeThemeKey(key) {
    if (key === 'sakura' || key === 'starlight' || key === 'gold') return key;
    return 'gold';
  }

  function recomputeTraitsFromChoices(choicesMap) {
    let tender = 0;
    let radiant = 0;
    if (choicesMap && typeof choicesMap === 'object') {
      for (let i = 0; i < CHAPTERS.length; i++) {
        const ch = CHAPTERS[i];
        const chosenId = choicesMap[ch.id];
        if (!chosenId) continue;
        const found = ch.choices.find((c) => c.id === chosenId);
        if (found && found.trait === 'radiant') radiant++;
        else if (found && found.trait === 'tender') tender++;
      }
    }
    return { tender, radiant };
  }

  function persist() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(theaterState));
      }
    } catch (_) {}
  }

  function applySaved(saved, shouldPersist) {
    const fresh = createEmptyState();
    if (saved && typeof saved === 'object') {
      if (Array.isArray(saved.watchedIds)) {
        const seen = Object.create(null);
        for (let i = 0; i < saved.watchedIds.length; i++) {
          const id = String(saved.watchedIds[i] || '');
          if (CHAPTER_MAP[id] && !seen[id]) {
            seen[id] = true;
            fresh.watchedIds.push(id);
          }
        }
      }
      if (saved.choices && typeof saved.choices === 'object') {
        Object.keys(saved.choices).forEach((chId) => {
          const ch = CHAPTER_MAP[chId];
          const val = String(saved.choices[chId] || '');
          if (ch && ch.choices.some((c) => c.id === val)) {
            fresh.choices[chId] = val;
            if (!fresh.watchedIds.includes(chId)) fresh.watchedIds.push(chId);
          }
        });
      }
      // 优先以真实选择重算性格值，若有外部注入 traits 且无 choices 时兼容保留
      const computed = recomputeTraitsFromChoices(fresh.choices);
      if (computed.tender > 0 || computed.radiant > 0) {
        fresh.traits = computed;
      } else if (saved.traits && typeof saved.traits === 'object') {
        fresh.traits = {
          tender: Math.max(0, Math.floor(Number(saved.traits.tender) || 0)),
          radiant: Math.max(0, Math.floor(Number(saved.traits.radiant) || 0))
        };
      }
      if (saved.festivalTheme) {
        fresh.festivalTheme = normalizeThemeKey(saved.festivalTheme);
      } else if (fresh.choices.ch6) {
        const c6 = CHAPTER_MAP.ch6.choices.find((c) => c.id === fresh.choices.ch6);
        if (c6 && c6.festivalTheme) fresh.festivalTheme = normalizeThemeKey(c6.festivalTheme);
      }
    }
    theaterState = fresh;
    if (shouldPersist !== false) persist();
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

  function getState() {
    return {
      watchedIds: [...theaterState.watchedIds],
      choices: { ...theaterState.choices },
      traits: {
        tender: Number(theaterState.traits && theaterState.traits.tender) || 0,
        radiant: Number(theaterState.traits && theaterState.traits.radiant) || 0
      },
      festivalTheme: normalizeThemeKey(theaterState.festivalTheme)
    };
  }

  function loadState(saved) {
    applySaved(saved, true);
    return getState();
  }

  function resetState() {
    theaterState = createEmptyState();
    persist();
    return getState();
  }

  function isChapterWatched(chapterId) {
    return theaterState.watchedIds.includes(chapterId);
  }

  function getChapterById(chapterId) {
    return CHAPTER_MAP[chapterId] || null;
  }

  function getChoiceInfo(chapterId, choiceId) {
    const ch = CHAPTER_MAP[chapterId];
    if (!ch || !choiceId) return null;
    return ch.choices.find((c) => c.id === choiceId) || null;
  }

  function getUnlockedChapters(dayIndex, freeMode) {
    const dayIdxNum = typeof dayIndex === 'number' && Number.isFinite(dayIndex) ? dayIndex : 0;
    const isFree = Boolean(freeMode);
    const result = [];
    for (let i = 0; i < CHAPTERS.length; i++) {
      const ch = CHAPTERS[i];
      const watched = theaterState.watchedIds.includes(ch.id);
      const unlocked = isFree || watched || ch.day === 0 || ch.day <= dayIdxNum;
      if (!unlocked) continue;
      const chosenId = theaterState.choices[ch.id] || null;
      const chosenObj = chosenId ? ch.choices.find((c) => c.id === chosenId) : null;
      result.push({
        id: ch.id,
        day: ch.day,
        chapterNum: ch.chapterNum,
        title: ch.title,
        kicker: ch.kicker,
        backdrop: ch.backdrop,
        mood: ch.mood,
        watched,
        chosenId,
        chosenLabel: chosenObj ? chosenObj.label : null,
        chosenSummary: chosenObj ? (chosenObj.summaryLabel || chosenObj.label) : null,
        chosenTrait: chosenObj ? chosenObj.trait : null,
        chosenTheme: chosenObj && chosenObj.festivalTheme ? chosenObj.festivalTheme : null
      });
    }
    return result;
  }

  // ============ 桥接与辅助工具 ============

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

  function playSfx(name) {
    const args = Array.prototype.slice.call(arguments, 1);
    try {
      if (global.ClayGameBridge && typeof global.ClayGameBridge.playSfx === 'function') {
        global.ClayGameBridge.playSfx.apply(global.ClayGameBridge, [name].concat(args));
        return;
      }
      if (global.ClayAudio && typeof global.ClayAudio[name] === 'function') {
        global.ClayAudio[name].apply(global.ClayAudio, args);
      }
    } catch (_) {}
  }

  function showToast(msg) {
    if (!msg) return;
    try {
      if (global.ClayGameBridge && typeof global.ClayGameBridge.showToast === 'function') {
        global.ClayGameBridge.showToast(msg);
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
    return SEED_NAME_FALLBACK[seedId] || '珍稀花种';
  }

  function getResidentShortName(custId) {
    const actor = ACTORS[custId];
    return actor ? actor.shortName : custId;
  }

  function applyChoiceRewards(choice) {
    const reward = choice && choice.reward;
    if (!reward) return '';
    const bridge = global.ClayGameBridge || null;
    const parts = [];

    if (reward.coins && reward.coins > 0) {
      try {
        if (bridge && typeof bridge.addCoins === 'function') {
          bridge.addCoins(reward.coins, 'story_theater');
        }
      } catch (_) {}
      parts.push(`+${reward.coins} 发光贝壳`);
    }

    if (reward.seedId) {
      const qty = Math.max(1, Number(reward.seedQty) || 1);
      try {
        if (bridge && typeof bridge.addSeed === 'function') {
          bridge.addSeed(reward.seedId, qty);
        }
      } catch (_) {}
      parts.push(`+${qty} ${getSeedName(reward.seedId)}`);
    }

    if (reward.flowerId) {
      const qty = Math.max(1, Number(reward.flowerQty) || 1);
      try {
        if (bridge && typeof bridge.addFlower === 'function') {
          bridge.addFlower(reward.flowerId, qty);
        }
      } catch (_) {}
      parts.push(`鲜花 ×${qty}`);
    }

    if (Array.isArray(reward.bonds) && reward.bonds.length > 0) {
      const bondLabels = [];
      for (let i = 0; i < reward.bonds.length; i++) {
        const b = reward.bonds[i];
        if (!b || !b.custId || !b.delta) continue;
        try {
          if (bridge && typeof bridge.addBond === 'function') {
            bridge.addBond(b.custId, b.delta, 'story_theater');
          } else if (global.ClayBonds && typeof global.ClayBonds.addBond === 'function') {
            global.ClayBonds.addBond(b.custId, b.delta, 'story_theater');
          }
        } catch (_) {}
        bondLabels.push(`${getResidentShortName(b.custId)}心意 +${b.delta}`);
      }
      if (bondLabels.length) parts.push(bondLabels.join(' · '));
    }

    try {
      if (bridge && typeof bridge.refreshAllHud === 'function') {
        bridge.refreshAllHud();
      }
    } catch (_) {}

    return parts.join(' · ');
  }

  // ============ 自包含暖灯绘本剧场样式（完美兼容桌面 1280x800 与移动 390x844） ============

  function ensureStyles() {
    if (styleInjected || typeof document === 'undefined') return;
    if (document.getElementById('clay-story-theater-styles')) {
      styleInjected = true;
      return;
    }
    const style = document.createElement('style');
    style.id = 'clay-story-theater-styles';
    style.textContent = `
      #story-theater-modal {
        z-index: 1200;
        padding: 12px;
        box-sizing: border-box;
      }
      #story-theater-modal .story-theater-frame {
        position: relative;
        width: min(920px, calc(100vw - 24px));
        max-width: 100%;
        max-height: calc(100dvh - 24px);
        border-radius: 26px;
        overflow: hidden;
        padding: 0;
        background: #23160d;
        border: 2px solid rgba(242, 198, 114, 0.52);
        box-shadow: 0 26px 72px rgba(20, 10, 4, 0.62), 0 0 0 1px rgba(255, 240, 206, 0.14) inset;
        box-sizing: border-box;
      }
      .st-root {
        position: relative;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        min-height: min(610px, calc(100dvh - 28px));
        max-height: calc(100dvh - 28px);
        width: 100%;
        color: #4b2f19;
        overflow: hidden;
        box-sizing: border-box;
      }
      .st-backdrop {
        position: absolute;
        inset: 0;
        z-index: 0;
        overflow: hidden;
        pointer-events: none;
      }
      .st-backdrop img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        transform: scale(1.04);
        filter: saturate(1.04) brightness(0.76);
        transition: filter 0.45s ease;
      }
      .st-scrim {
        position: absolute;
        inset: 0;
        background: linear-gradient(
          180deg,
          rgba(32, 18, 9, 0.56) 0%,
          rgba(38, 22, 11, 0.24) 42%,
          rgba(26, 15, 7, 0.78) 100%
        );
      }
      .st-root.st-mood-morning .st-scrim {
        background: linear-gradient(
          180deg,
          rgba(54, 34, 18, 0.44) 0%,
          rgba(255, 226, 168, 0.10) 40%,
          rgba(34, 20, 10, 0.72) 100%
        );
      }
      .st-root.st-mood-rain .st-backdrop img {
        filter: saturate(0.84) brightness(0.58) hue-rotate(-6deg);
      }
      .st-root.st-mood-rain .st-scrim {
        background: linear-gradient(
          180deg,
          rgba(20, 30, 44, 0.62) 0%,
          rgba(28, 38, 52, 0.32) 44%,
          rgba(20, 16, 14, 0.84) 100%
        );
      }
      .st-root.st-mood-sunset .st-scrim {
        background: linear-gradient(
          180deg,
          rgba(66, 30, 18, 0.48) 0%,
          rgba(232, 144, 78, 0.14) 42%,
          rgba(32, 16, 10, 0.76) 100%
        );
      }
      .st-root.st-mood-starlight .st-backdrop img,
      .st-root.st-mood-finale .st-backdrop img {
        filter: saturate(0.95) brightness(0.56);
      }
      .st-root.st-mood-starlight .st-scrim,
      .st-root.st-mood-finale .st-scrim {
        background: linear-gradient(
          180deg,
          rgba(18, 24, 48, 0.64) 0%,
          rgba(42, 34, 58, 0.28) 44%,
          rgba(22, 14, 12, 0.82) 100%
        );
      }
      .st-rain-veil {
        position: absolute;
        inset: 0;
        background-image: repeating-linear-gradient(
          -14deg,
          rgba(210, 232, 248, 0.14) 0px,
          rgba(210, 232, 248, 0.14) 1px,
          transparent 1px,
          transparent 26px
        );
        opacity: 0.42;
        animation: stRainDrift 1.6s linear infinite;
        pointer-events: none;
      }
      @keyframes stRainDrift {
        from { background-position: 0 0; }
        to { background-position: -32px 96px; }
      }
      .st-motes {
        position: absolute;
        inset: 0;
        pointer-events: none;
        overflow: hidden;
      }
      .st-mote {
        position: absolute;
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(255, 244, 198, 0.95) 0%, rgba(242, 186, 86, 0.35) 55%, transparent 72%);
        animation: stMoteFloat 5.6s ease-in-out infinite;
      }
      @keyframes stMoteFloat {
        0%, 100% { transform: translateY(0px) scale(0.86); opacity: 0.35; }
        50% { transform: translateY(-16px) scale(1.18); opacity: 0.9; }
      }
      .st-topbar {
        position: relative;
        z-index: 3;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 14px 18px 8px;
        box-sizing: border-box;
      }
      .st-chapter-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        padding: 7px 14px;
        border-radius: 999px;
        background: rgba(255, 247, 231, 0.92);
        border: 1.5px solid rgba(210, 152, 70, 0.56);
        box-shadow: 0 6px 16px rgba(26, 14, 6, 0.28);
        color: #56351c;
        max-width: calc(100% - 108px);
      }
      .st-chapter-badge-text {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }
      .st-chapter-kicker {
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 0.08em;
        color: #9e6a32;
        text-transform: uppercase;
        line-height: 1.15;
      }
      .st-chapter-title {
        font-size: 14px;
        font-weight: 800;
        color: #4b2d17;
        line-height: 1.25;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .st-replay-pill {
        flex-shrink: 0;
        padding: 2px 8px;
        border-radius: 999px;
        background: rgba(141, 179, 130, 0.24);
        border: 1px solid rgba(111, 150, 100, 0.45);
        color: #3f5d36;
        font-size: 11px;
        font-weight: 800;
      }
      .st-skip-btn {
        flex-shrink: 0;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 8px 13px;
        border-radius: 999px;
        border: 1.5px solid rgba(255, 236, 198, 0.48);
        background: rgba(44, 26, 14, 0.68);
        color: #fff3dc;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
        backdrop-filter: blur(6px);
        transition: transform 0.16s ease, background 0.16s ease, border-color 0.16s ease;
      }
      .st-skip-btn:hover {
        background: rgba(74, 44, 22, 0.86);
        border-color: rgba(242, 196, 106, 0.82);
        transform: translateY(-1px);
      }
      .st-skip-btn:active {
        transform: translateY(0);
      }
      .st-lantern-bar {
        position: relative;
        z-index: 3;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        flex-wrap: wrap;
        padding: 2px 16px 0;
      }
      .st-lantern-bead {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 3px 10px;
        border-radius: 999px;
        background: rgba(34, 21, 12, 0.62);
        border: 1px solid rgba(246, 210, 130, 0.42);
        color: #fff4df;
        font-size: 11px;
        font-weight: 700;
      }
      .st-lantern-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        box-shadow: 0 0 10px currentColor;
      }
      .st-stage {
        position: relative;
        z-index: 2;
        flex: 1 1 auto;
        display: flex;
        align-items: flex-end;
        justify-content: space-around;
        gap: 14px;
        padding: 6px 26px 0;
        min-height: 200px;
        pointer-events: none;
        box-sizing: border-box;
      }
      .st-stage.st-stage-single {
        justify-content: center;
      }
      .st-actor {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: flex-end;
        width: 44%;
        max-width: 310px;
        transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), filter 0.32s ease, opacity 0.32s ease;
        transform-origin: bottom center;
      }
      .st-stage-single .st-actor {
        width: auto;
        max-width: 330px;
      }
      .st-actor img {
        display: block;
        max-height: 268px;
        max-width: 100%;
        width: auto;
        height: auto;
        object-fit: contain;
        user-select: none;
        -webkit-user-drag: none;
        filter: drop-shadow(0 12px 18px rgba(22, 12, 4, 0.42));
      }
      .st-actor.is-pet img {
        max-height: 225px;
      }
      .st-actor.is-active {
        transform: translateY(-6px) scale(1.045);
        opacity: 1;
        z-index: 2;
        animation: stActorBounce 0.42s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .st-actor.is-active img {
        filter: drop-shadow(0 14px 24px rgba(245, 198, 102, 0.48)) drop-shadow(0 6px 12px rgba(22, 12, 4, 0.45));
      }
      .st-actor.is-dim {
        transform: translateY(4px) scale(0.93);
        opacity: 0.78;
        filter: brightness(0.76) saturate(0.84);
      }
      .st-actor.is-neutral {
        transform: translateY(0) scale(0.98);
        opacity: 0.95;
      }
      @keyframes stActorBounce {
        0% { transform: translateY(4px) scale(0.98); }
        45% { transform: translateY(-12px) scale(1.06); }
        100% { transform: translateY(-6px) scale(1.045); }
      }
      .st-console {
        position: relative;
        z-index: 4;
        margin: -6px 16px 16px;
        padding: 15px 18px 14px;
        border-radius: 22px;
        background: linear-gradient(180deg, rgba(255, 250, 239, 0.97) 0%, rgba(246, 232, 206, 0.97) 100%);
        border: 2px solid rgba(196, 142, 74, 0.62);
        box-shadow: 0 14px 36px rgba(24, 12, 4, 0.42), 0 1px 0 rgba(255, 255, 255, 0.86) inset;
        max-height: 58vh;
        overflow-y: auto;
        box-sizing: border-box;
      }
      .st-console-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 8px;
      }
      .st-speaker-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 12px;
        border-radius: 999px;
        background: rgba(214, 152, 66, 0.16);
        border: 1.5px solid rgba(190, 128, 52, 0.42);
        color: #563419;
        font-size: 13px;
        font-weight: 800;
      }
      .st-progress-pill {
        font-size: 12px;
        font-weight: 800;
        color: #8a5d34;
        padding: 3px 10px;
        border-radius: 999px;
        background: rgba(154, 108, 60, 0.11);
      }
      .st-dialogue-box {
        cursor: pointer;
        user-select: none;
        padding: 2px 2px 4px;
      }
      .st-dialogue-text {
        margin: 0;
        min-height: 54px;
        font-size: 15.5px;
        line-height: 1.68;
        color: #462a14;
        font-weight: 600;
        word-break: break-word;
      }
      .st-dialogue-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-top: 10px;
        padding-top: 8px;
        border-top: 1px dashed rgba(176, 124, 68, 0.28);
      }
      .st-tap-hint {
        font-size: 12px;
        color: #8b623c;
        font-weight: 600;
      }
      .st-next-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 8px 18px;
        border-radius: 999px;
        border: 1.5px solid #c58432;
        background: linear-gradient(180deg, #f5c96e 0%, #e4a33d 100%);
        color: #4a2a0e;
        font-size: 13.5px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(172, 104, 24, 0.25);
        transition: transform 0.15s ease, filter 0.15s ease;
      }
      .st-next-btn:hover {
        filter: brightness(1.04);
        transform: translateY(-1px);
      }
      .st-next-btn:active {
        transform: translateY(0);
      }
      .st-choices-wrap {
        margin-top: 10px;
        padding-top: 10px;
        border-top: 1.5px dashed rgba(182, 128, 66, 0.34);
        animation: stFadeSlideUp 0.28s ease;
      }
      @keyframes stFadeSlideUp {
        from { opacity: 0; transform: translateY(8px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .st-choice-prompt {
        display: flex;
        align-items: center;
        gap: 6px;
        margin: 0 0 10px;
        font-size: 13px;
        font-weight: 800;
        color: #7c4d24;
      }
      .st-choices-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
      }
      .st-choices-grid.is-three {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
      .st-choice-btn {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 6px;
        width: 100%;
        padding: 11px 13px;
        border-radius: 16px;
        border: 1.5px solid rgba(186, 132, 68, 0.44);
        background: linear-gradient(180deg, #fffdf7 0%, #f9eed9 100%);
        color: #492c15;
        text-align: left;
        cursor: pointer;
        box-sizing: border-box;
        transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease, background 0.16s ease;
      }
      .st-choice-btn:hover:not(:disabled) {
        transform: translateY(-2px);
        border-color: #d68d2e;
        background: linear-gradient(180deg, #fffef9 0%, #fcebd0 100%);
        box-shadow: 0 8px 20px rgba(154, 96, 30, 0.18);
      }
      .st-choice-btn:disabled {
        opacity: 0.72;
        cursor: default;
      }
      .st-choice-btn.is-selected {
        border-color: #c97f22;
        background: linear-gradient(180deg, #fff7e0 0%, #f8dfad 100%);
        box-shadow: 0 0 0 2px rgba(232, 168, 62, 0.34);
      }
      .st-choice-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        width: 100%;
      }
      .st-choice-tag {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 2px 9px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 800;
        background: rgba(214, 152, 66, 0.16);
        color: #7c4c1b;
      }
      .st-choice-tag.is-radiant {
        background: rgba(224, 134, 88, 0.18);
        color: #8f4320;
      }
      .st-choice-swatch {
        width: 10px;
        height: 10px;
        border-radius: 50%;
        border: 1.5px solid rgba(92, 59, 33, 0.45);
        flex-shrink: 0;
      }
      .st-choice-label {
        font-size: 13.5px;
        font-weight: 800;
        line-height: 1.44;
        color: #452913;
        word-break: break-word;
      }
      .st-choice-reward {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 11.5px;
        font-weight: 700;
        color: #547247;
      }
      .st-choice-reward.is-replay {
        color: #8d6b4b;
      }
      .st-epilogue-card {
        margin-top: 6px;
        padding: 13px 15px;
        border-radius: 16px;
        background: linear-gradient(180deg, rgba(255, 250, 236, 0.96) 0%, rgba(250, 234, 200, 0.94) 100%);
        border: 1.5px solid rgba(212, 150, 58, 0.56);
        animation: stFadeSlideUp 0.28s ease;
      }
      .st-epilogue-text {
        margin: 0 0 10px;
        font-size: 14.5px;
        line-height: 1.65;
        font-weight: 700;
        color: #4b2d16;
      }
      .st-epilogue-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
      }
      .st-reward-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 4px 11px;
        border-radius: 999px;
        background: rgba(141, 179, 130, 0.22);
        border: 1px solid rgba(105, 146, 94, 0.42);
        color: #3e5c35;
        font-size: 12px;
        font-weight: 800;
      }
      .st-reward-pill.is-replay {
        background: rgba(180, 140, 96, 0.18);
        border-color: rgba(162, 118, 72, 0.36);
        color: #785330;
      }

      /* 移动端 390x844 完整自适应：双立绘并排清晰可见、0px 横向溢出、选项一键直达 */
      @media (max-width: 640px) {
        #story-theater-modal {
          padding: 8px;
        }
        #story-theater-modal .story-theater-frame {
          width: calc(100vw - 16px);
          max-height: calc(100dvh - 16px);
          border-radius: 20px;
        }
        .st-root {
          min-height: min(560px, calc(100dvh - 18px));
          max-height: calc(100dvh - 18px);
        }
        .st-topbar {
          padding: 10px 10px 4px;
          gap: 6px;
        }
        .st-chapter-badge {
          padding: 5px 10px;
          gap: 6px;
          max-width: calc(100% - 88px);
        }
        .st-chapter-kicker {
          font-size: 9px;
        }
        .st-chapter-title {
          font-size: 12.5px;
        }
        .st-skip-btn {
          padding: 6px 10px;
          font-size: 11.5px;
        }
        .st-lantern-bar {
          gap: 5px;
          padding: 2px 10px 0;
        }
        .st-lantern-bead {
          padding: 2px 7px;
          font-size: 10px;
        }
        .st-stage {
          min-height: 156px;
          padding: 4px 10px 0;
          gap: 6px;
        }
        .st-actor {
          width: 47%;
          max-width: 175px;
        }
        .st-actor img {
          max-height: 182px;
        }
        .st-actor.is-pet img {
          max-height: 158px;
        }
        .st-console {
          margin: -4px 10px 10px;
          padding: 12px 12px 11px;
          border-radius: 17px;
          max-height: 62dvh;
        }
        .st-speaker-pill {
          font-size: 12px;
          padding: 3px 10px;
        }
        .st-dialogue-text {
          font-size: 14px;
          line-height: 1.58;
          min-height: 46px;
        }
        .st-choices-grid,
        .st-choices-grid.is-three {
          grid-template-columns: 1fr;
          gap: 8px;
        }
        .st-choice-btn {
          padding: 9px 11px;
          border-radius: 13px;
          gap: 4px;
        }
        .st-choice-label {
          font-size: 13px;
          line-height: 1.38;
        }
        .st-epilogue-text {
          font-size: 13.5px;
        }
        .st-next-btn {
          padding: 7px 14px;
          font-size: 12.5px;
        }
      }
    `;
    document.head.appendChild(style);
    styleInjected = true;
  }

  // ============ 会话清理与键盘处理 ============

  function clearSessionTimers(sess) {
    if (!sess) return;
    if (sess.typeTimer) {
      clearInterval(sess.typeTimer);
      sess.typeTimer = null;
    }
    if (sess.autoCloseTimer) {
      clearTimeout(sess.autoCloseTimer);
      sess.autoCloseTimer = null;
    }
  }

  function handleKeyDown(e) {
    if (!activeSession) return;
    if (e.key !== ' ' && e.key !== 'Enter') return;
    const tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
    if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (activeSession.phase === 'dialogue') {
      e.preventDefault();
      advanceDialogue();
    } else if (activeSession.phase === 'epilogue') {
      e.preventDefault();
      finishAndClose(false);
    }
  }

  function bindGlobalKeys() {
    if (keydownBound || typeof document === 'undefined') return;
    document.addEventListener('keydown', handleKeyDown);
    keydownBound = true;
  }

  function unbindGlobalKeys() {
    if (!keydownBound || typeof document === 'undefined') return;
    document.removeEventListener('keydown', handleKeyDown);
    keydownBound = false;
  }

  function hideSoftGuideDefensively() {
    try {
      if (typeof document === 'undefined') return;
      const callout = document.getElementById('soft-guide-callout');
      if (callout) callout.classList.add('hidden');
    } catch (_) {}
  }

  // ============ 演出渲染核心 ============

  function resolveBeatText(beat) {
    if (!beat) return '';
    if (typeof beat.text === 'function') {
      try {
        return String(beat.text(getState()) || '');
      } catch (_) {
        return '';
      }
    }
    return String(beat.text || '');
  }

  function buildMotesHtml() {
    const coords = [
      { left: '12%', top: '26%', delay: '0s' },
      { left: '28%', top: '18%', delay: '1.1s' },
      { left: '52%', top: '14%', delay: '2.2s' },
      { left: '74%', top: '24%', delay: '0.7s' },
      { left: '86%', top: '34%', delay: '1.8s' },
      { left: '42%', top: '38%', delay: '2.9s' }
    ];
    return coords.map((m) => (
      `<span class="st-mote" style="left:${m.left};top:${m.top};animation-delay:${m.delay};"></span>`
    )).join('');
  }

  function buildLanternBarHtml() {
    const items = LANTERN_CONSTELLATION.map((item) => (
      `<span class="st-lantern-bead">` +
        `<span class="st-lantern-dot" style="background:${item.color};color:${item.color};"></span>` +
        `<span>${escapeHtml(item.label)}</span>` +
      `</span>`
    )).join('');
    return `<div class="st-lantern-bar" aria-label="蜜桃湾六盏暖灯">${items}</div>`;
  }

  function buildActorHtml(actorId, slot) {
    const actor = ACTORS[actorId];
    if (!actor || !actor.img) return '';
    const petCls = actor.isPet ? ' is-pet' : '';
    return (
      `<div class="st-actor st-actor-${slot}${petCls} is-neutral" data-actor-id="${escapeHtml(actor.id)}">` +
        `<img src="${escapeHtml(actor.img)}" alt="${escapeHtml(actor.name)}" draggable="false" />` +
      `</div>`
    );
  }

  function renderShell(sess) {
    const ch = sess.chapter;
    const isSingle = Boolean(ch.cast && ch.cast.center && !ch.cast.left && !ch.cast.right);
    let stageHtml = '';
    if (isSingle) {
      stageHtml = buildActorHtml(ch.cast.center, 'center');
    } else {
      if (ch.cast && ch.cast.left) stageHtml += buildActorHtml(ch.cast.left, 'left');
      if (ch.cast && ch.cast.right) stageHtml += buildActorHtml(ch.cast.right, 'right');
    }

    const replayBadge = sess.isReplay
      ? '<span class="st-replay-pill">剧情回放</span>'
      : '';
    const rainVeil = ch.mood === 'rain' ? '<div class="st-rain-veil" aria-hidden="true"></div>' : '';
    const lanternBar = ch.showLanterns ? buildLanternBarHtml() : '';

    sess.bodyEl.innerHTML = (
      `<div class="st-root st-mood-${escapeHtml(ch.mood || 'morning')}" data-chapter-id="${escapeHtml(ch.id)}">` +
        `<div class="st-backdrop" aria-hidden="true">` +
          `<img src="${escapeHtml(ch.backdrop)}" alt="" draggable="false" />` +
          `<div class="st-scrim"></div>` +
          rainVeil +
          `<div class="st-motes">${buildMotesHtml()}</div>` +
        `</div>` +
        `<div class="st-topbar">` +
          `<div class="st-chapter-badge">` +
            getIcon('lantern', 'clay-ic-sm') +
            `<div class="st-chapter-badge-text">` +
              `<span class="st-chapter-kicker">${escapeHtml(ch.kicker)}</span>` +
              `<span class="st-chapter-title">${escapeHtml(ch.chapterNum)} · ${escapeHtml(ch.title)}</span>` +
            `</div>` +
            replayBadge +
          `</div>` +
          `<button type="button" id="st-btn-skip" class="st-skip-btn">` +
            getIcon('close', 'clay-ic-xs') +
            `<span>跳过本幕</span>` +
          `</button>` +
        `</div>` +
        lanternBar +
        `<div class="st-stage${isSingle ? ' st-stage-single' : ''}" id="st-stage">${stageHtml}</div>` +
        `<div class="st-console" id="st-console">` +
          `<div class="st-console-head">` +
            `<span class="st-speaker-pill" id="st-speaker-pill"></span>` +
            `<span class="st-progress-pill" id="st-progress-pill">1 / ${ch.beats.length}</span>` +
          `</div>` +
          `<div class="st-dialogue-box" id="st-dialogue-box" role="button" tabindex="0" aria-label="推进对话">` +
            `<p class="st-dialogue-text" id="st-dialogue-text"></p>` +
            `<div class="st-dialogue-footer" id="st-dialogue-footer">` +
              `<span class="st-tap-hint" id="st-tap-hint">轻点对话框继续</span>` +
              `<button type="button" class="st-next-btn" id="st-btn-next">` +
                `<span id="st-btn-next-label">下一句</span>` +
                getIcon('play', 'clay-ic-xs') +
              `</button>` +
            `</div>` +
          `</div>` +
          `<div class="st-choices-wrap hidden" id="st-choices-wrap"></div>` +
          `<div class="st-epilogue-card hidden" id="st-epilogue-card"></div>` +
        `</div>` +
      `</div>`
    );

    const skipBtn = sess.bodyEl.querySelector('#st-btn-skip');
    if (skipBtn) {
      skipBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        playSfx('playUiClick');
        finishAndClose(true);
      });
    }

    const dlgBox = sess.bodyEl.querySelector('#st-dialogue-box');
    const nextBtn = sess.bodyEl.querySelector('#st-btn-next');
    if (dlgBox) {
      dlgBox.addEventListener('click', (e) => {
        if (e.target && e.target.closest && e.target.closest('button')) return;
        if (activeSession && activeSession.phase === 'dialogue') {
          advanceDialogue();
        }
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (activeSession && activeSession.phase === 'dialogue') {
          advanceDialogue();
        }
      });
    }
  }

  function updateStageHighlight(sess, speakerId) {
    if (!sess || !sess.bodyEl) return;
    const actorEls = sess.bodyEl.querySelectorAll('.st-actor');
    const actorMeta = ACTORS[speakerId] || ACTORS.narrator;
    const isVoiceover = Boolean(actorMeta.isVoiceover);

    for (let i = 0; i < actorEls.length; i++) {
      const el = actorEls[i];
      const id = el.getAttribute('data-actor-id');
      el.classList.remove('is-active', 'is-dim', 'is-neutral');
      if (isVoiceover) {
        el.classList.add('is-neutral');
      } else if (id === speakerId) {
        // 强制重排使弹性跃动在切换说话人时再次播放
        void el.offsetWidth;
        el.classList.add('is-active');
        if(id==='malt')el.dispatchEvent(new Event('malt-story',{bubbles:true}));
      } else {
        el.classList.add('is-dim');
      }
    }
  }

  function renderBeat(sess, beatIdx) {
    if (!sess || !sess.chapter) return;
    clearSessionTimers(sess);
    const ch = sess.chapter;
    const beat = ch.beats[beatIdx];
    if (!beat) {
      showChoicesPhase(sess);
      return;
    }

    sess.beatIdx = beatIdx;
    sess.phase = 'dialogue';
    sess.fullText = resolveBeatText(beat);
    sess.charIdx = 0;
    sess.typing = true;

    const speaker = ACTORS[beat.speaker] || ACTORS.narrator;
    const speakerEl = sess.bodyEl.querySelector('#st-speaker-pill');
    const progressEl = sess.bodyEl.querySelector('#st-progress-pill');
    const textEl = sess.bodyEl.querySelector('#st-dialogue-text');
    const hintEl = sess.bodyEl.querySelector('#st-tap-hint');
    const nextLbl = sess.bodyEl.querySelector('#st-btn-next-label');
    const footerEl = sess.bodyEl.querySelector('#st-dialogue-footer');
    const choicesWrap = sess.bodyEl.querySelector('#st-choices-wrap');
    const epilogueEl = sess.bodyEl.querySelector('#st-epilogue-card');

    if (speakerEl) {
      speakerEl.style.borderColor = speaker.accent;
      speakerEl.innerHTML = `${getIcon(speaker.iconKey || 'chat', 'clay-ic-xs')}<span>${escapeHtml(speaker.name)}</span>`;
    }
    if (progressEl) {
      progressEl.textContent = `${beatIdx + 1} / ${ch.beats.length}`;
    }
    if (textEl) textEl.textContent = '';
    if (footerEl) footerEl.classList.remove('hidden');
    if (choicesWrap) choicesWrap.classList.add('hidden');
    if (epilogueEl) epilogueEl.classList.add('hidden');

    const isLastBeat = beatIdx >= ch.beats.length - 1;
    if (hintEl) hintEl.textContent = '轻点立即显示全文';
    if (nextLbl) nextLbl.textContent = isLastBeat ? '做出选择' : '下一句';

    updateStageHighlight(sess, speaker.id);

    if (beat.sfx) {
      playSfx(beat.sfx);
    }

    const full = sess.fullText;
    sess.typeTimer = setInterval(() => {
      if (!activeSession || activeSession !== sess) {
        clearSessionTimers(sess);
        return;
      }
      sess.charIdx++;
      if (textEl) {
        textEl.textContent = full.slice(0, sess.charIdx);
      }
      const chChar = full.charAt(sess.charIdx - 1);
      if (sess.charIdx % 3 === 1 && chChar && !/[\s，。！？、…“”：；—·「」『』（）]/.test(chChar)) {
        playSfx('playVoiceBlip', speaker.pitch || 500, sess.charIdx);
      }
      if (sess.charIdx >= full.length) {
        finishTypingCurrentBeat(sess);
      }
    }, TYPEWRITER_MS);
  }

  function finishTypingCurrentBeat(sess) {
    if (!sess) return;
    if (sess.typeTimer) {
      clearInterval(sess.typeTimer);
      sess.typeTimer = null;
    }
    sess.typing = false;
    sess.charIdx = sess.fullText.length;
    const textEl = sess.bodyEl && sess.bodyEl.querySelector('#st-dialogue-text');
    const hintEl = sess.bodyEl && sess.bodyEl.querySelector('#st-tap-hint');
    if (textEl) textEl.textContent = sess.fullText;
    const isLast = sess.beatIdx >= sess.chapter.beats.length - 1;
    if (hintEl) hintEl.textContent = isLast ? '轻点进入本幕抉择' : '轻点继续下一句';
  }

  function advanceDialogue() {
    const sess = activeSession;
    if (!sess || sess.phase !== 'dialogue') return;
    if (sess.typing) {
      finishTypingCurrentBeat(sess);
      return;
    }
    playSfx('playDialogueNext');
    if (sess.beatIdx < sess.chapter.beats.length - 1) {
      renderBeat(sess, sess.beatIdx + 1);
    } else {
      showChoicesPhase(sess);
    }
  }

  function showChoicesPhase(sess) {
    if (!sess || !sess.bodyEl) return;
    clearSessionTimers(sess);
    sess.phase = 'choice';

    const ch = sess.chapter;
    const footerEl = sess.bodyEl.querySelector('#st-dialogue-footer');
    const choicesWrap = sess.bodyEl.querySelector('#st-choices-wrap');
    const progressEl = sess.bodyEl.querySelector('#st-progress-pill');
    if (footerEl) footerEl.classList.add('hidden');
    if (progressEl) progressEl.textContent = '心意抉择';
    if (!choicesWrap) return;

    const grantable = !sess.isReplay && !sess.wasAlreadyWatched;
    const prevChosenId = theaterState.choices[ch.id] || null;
    const isThree = ch.choices.length >= 3;

    const cardsHtml = ch.choices.map((c) => {
      const tagCls = c.trait === 'radiant' ? ' is-radiant' : '';
      const swatchHtml = c.themeColor
        ? `<span class="st-choice-swatch" style="background:${escapeHtml(c.themeColor)};"></span>`
        : '';
      const prevBadge = prevChosenId === c.id
        ? `<span class="st-replay-pill">上次选择</span>`
        : '';
      const rewardText = grantable
        ? (c.rewardLabel || '推动主线剧情')
        : (c.festivalTheme ? `可切换花祭主题为「${escapeHtml((FESTIVAL_THEMES[c.festivalTheme] || FESTIVAL_THEMES.gold).label)}」` : '剧情回放 · 不重复领奖');
      const rewardCls = grantable ? '' : ' is-replay';

      return (
        `<button type="button" class="st-choice-btn" data-choice-id="${escapeHtml(c.id)}">` +
          `<div class="st-choice-top">` +
            `<span class="st-choice-tag${tagCls}">` +
              swatchHtml +
              getIcon(c.iconKey || 'sparkle', 'clay-ic-xs') +
              `<span>${escapeHtml(c.traitTag || '心意选择')}</span>` +
            `</span>` +
            prevBadge +
          `</div>` +
          `<span class="st-choice-label">${escapeHtml(c.label)}</span>` +
          `<span class="st-choice-reward${rewardCls}">` +
            getIcon(grantable ? 'sparkle' : 'book', 'clay-ic-xs') +
            `<span>${escapeHtml(rewardText)}</span>` +
          `</span>` +
        `</button>`
      );
    }).join('');

    choicesWrap.innerHTML = (
      `<p class="st-choice-prompt">` +
        getIcon('lantern', 'clay-ic-xs') +
        `<span>${escapeHtml(ch.choicePrompt || '请做出你的心意选择：')}</span>` +
      `</p>` +
      `<div class="st-choices-grid${isThree ? ' is-three' : ''}">${cardsHtml}</div>`
    );
    choicesWrap.classList.remove('hidden');

    const btns = choicesWrap.querySelectorAll('.st-choice-btn');
    for (let i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', (e) => {
        e.stopPropagation();
        const cid = btns[i].getAttribute('data-choice-id');
        handleChoiceSelect(sess, cid);
      });
    }

    // 移动端滚动到底部确保所有选项触手可及
    const consoleEl = sess.bodyEl.querySelector('#st-console');
    if (consoleEl) {
      setTimeout(() => {
        try {
          consoleEl.scrollTop = consoleEl.scrollHeight;
        } catch (_) {}
      }, 30);
    }
  }

  function handleChoiceSelect(sess, choiceId) {
    if (!sess || sess.choiceLocked || !sess.chapter) return;
    const ch = sess.chapter;
    const choice = ch.choices.find((c) => c.id === choiceId);
    if (!choice) return;

    sess.choiceLocked = true;
    sess.phase = 'epilogue';

    // 锁定并高亮已选项
    const btns = sess.bodyEl.querySelectorAll('.st-choice-btn');
    for (let i = 0; i < btns.length; i++) {
      btns[i].disabled = true;
      if (btns[i].getAttribute('data-choice-id') === choiceId) {
        btns[i].classList.add('is-selected');
      }
    }

    // 记录选择、性格与花祭主题并持久化
    const shouldGrantReward = !sess.isReplay && !sess.wasAlreadyWatched;
    if (!theaterState.watchedIds.includes(ch.id)) {
      theaterState.watchedIds.push(ch.id);
    }
    theaterState.choices[ch.id] = choice.id;
    theaterState.traits = recomputeTraitsFromChoices(theaterState.choices);
    if (choice.festivalTheme) {
      theaterState.festivalTheme = normalizeThemeKey(choice.festivalTheme);
    }
    persist();

    // 播放温暖回响音效
    if (ch.id === 'ch6' || ch.id === 'ch7') {
      playSfx('playKeepsakeGift');
    } else {
      playSfx('playSuccessChime');
    }

    // 仅首次通关发放奖励，回放绝不重复发放！
    let rewardSummary = '';
    if (shouldGrantReward) {
      rewardSummary = applyChoiceRewards(choice);
      const themeNote = choice.festivalTheme
        ? `已定格花祭主题「${(FESTIVAL_THEMES[choice.festivalTheme] || FESTIVAL_THEMES.gold).label}」`
        : '';
      const toastParts = [];
      if (themeNote) toastParts.push(themeNote);
      if (rewardSummary) toastParts.push(rewardSummary);
      if (toastParts.length) {
        showToast(`${ch.chapterNum}抉择完成：${toastParts.join(' · ')}`);
      }
    } else if (choice.festivalTheme) {
      const themeInfo = FESTIVAL_THEMES[choice.festivalTheme] || FESTIVAL_THEMES.gold;
      showToast(`已将第七日花祭星光主题更新为「${themeInfo.label}」（剧情回放不重复领奖）`);
    } else {
      showToast(`已重温「${ch.title}」（剧情回放不重复发放奖励）`);
    }

    // 展示一句即时余韵收束卡片 + 一键继续按钮 + 温和自动收幕
    const choicesWrap = sess.bodyEl.querySelector('#st-choices-wrap');
    const epilogueEl = sess.bodyEl.querySelector('#st-epilogue-card');
    const progressEl = sess.bodyEl.querySelector('#st-progress-pill');
    if (choicesWrap) choicesWrap.classList.add('hidden');
    if (progressEl) progressEl.textContent = '本幕余韵';

    if (epilogueEl) {
      const pillText = shouldGrantReward
        ? (rewardSummary || choice.rewardLabel || '主线心意已铭记')
        : (choice.festivalTheme
            ? `花祭主题已更新：${(FESTIVAL_THEMES[choice.festivalTheme] || FESTIVAL_THEMES.gold).label}`
            : '剧情回放 · 不重复领奖');
      const pillCls = shouldGrantReward ? '' : ' is-replay';
      const finishLabel = sess.isReplay ? '结束回放' : '继续旅程';

      epilogueEl.innerHTML = (
        `<p class="st-epilogue-text">${escapeHtml(choice.epilogue || '花房暖灯轻轻一闪，替你记下了这份温柔决定。')}</p>` +
        `<div class="st-epilogue-foot">` +
          `<span class="st-reward-pill${pillCls}">` +
            getIcon(shouldGrantReward ? 'sparkle' : 'book', 'clay-ic-xs') +
            `<span>${escapeHtml(pillText)}</span>` +
          `</span>` +
          `<button type="button" id="st-btn-finish" class="st-next-btn">` +
            `<span>${finishLabel}</span>` +
            getIcon('check', 'clay-ic-xs') +
          `</button>` +
        `</div>`
      );
      epilogueEl.classList.remove('hidden');

      const finishBtn = epilogueEl.querySelector('#st-btn-finish');
      if (finishBtn) {
        finishBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          playSfx('playUiClick');
          finishAndClose(false);
        });
      }
      epilogueEl.addEventListener('click', (e) => {
        if (e.target && e.target.closest && e.target.closest('button')) return;
        finishAndClose(false);
      });
    }

    const consoleEl = sess.bodyEl.querySelector('#st-console');
    if (consoleEl) {
      setTimeout(() => {
        try {
          consoleEl.scrollTop = consoleEl.scrollHeight;
        } catch (_) {}
      }, 30);
    }

    // 温和自动关闭：让玩家欣赏完一句余韵后无缝衔接到下一环节（也可随时轻点提前关闭）
    sess.autoCloseTimer = setTimeout(() => {
      if (activeSession === sess) {
        finishAndClose(false);
      }
    }, EPILOGUE_AUTO_CLOSE_MS);
  }

  function finishAndClose(wasSkipped) {
    const sess = activeSession;
    if (!sess) {
      if (typeof document !== 'undefined') {
        const modal = document.getElementById('story-theater-modal');
        if (modal) modal.classList.add('hidden');
      }
      return;
    }

    clearSessionTimers(sess);
    activeSession = null;
    unbindGlobalKeys();

    // 若非回放模式且玩家跳过本幕，同样记录为已观看防止卡死主线循环（不发放选项奖励）
    if (wasSkipped && !sess.isReplay && sess.chapter) {
      if (!theaterState.watchedIds.includes(sess.chapter.id)) {
        theaterState.watchedIds.push(sess.chapter.id);
        persist();
      }
    }

    if (sess.modalEl) {
      sess.modalEl.classList.add('hidden');
    }

    if (!sess.completed && typeof sess.onComplete === 'function') {
      sess.completed = true;
      const cb = sess.onComplete;
      const payload = {
        chapterId: sess.chapter ? sess.chapter.id : null,
        skipped: Boolean(wasSkipped),
        isReplay: Boolean(sess.isReplay),
        state: getState()
      };
      try {
        cb(payload);
      } catch (_) {}
    }
  }

  // ============ 公共 API ============

  function playChapter(chapterId, opts) {
    const options = opts && typeof opts === 'object' ? opts : {};
    const ch = CHAPTER_MAP[chapterId];
    if (!ch) {
      if (typeof options.onComplete === 'function') {
        try {
          options.onComplete({ chapterId, skipped: true, missing: true, state: getState() });
        } catch (_) {}
      }
      return false;
    }

    if (typeof document === 'undefined') return false;
    const modalEl = document.getElementById('story-theater-modal');
    const bodyEl = document.getElementById('story-theater-body');
    if (!modalEl || !bodyEl) {
      if (typeof options.onComplete === 'function') {
        try {
          options.onComplete({ chapterId, skipped: true, missingDom: true, state: getState() });
        } catch (_) {}
      }
      return false;
    }

    // 清理尚未结束的旧剧场计时器（不触发旧回调）
    if (activeSession) {
      clearSessionTimers(activeSession);
      activeSession.completed = true;
      activeSession = null;
    }

    ensureStyles();
    hideSoftGuideDefensively();

    const sess = {
      chapter: ch,
      isReplay: Boolean(options.isReplay),
      wasAlreadyWatched: theaterState.watchedIds.includes(ch.id),
      onComplete: typeof options.onComplete === 'function' ? options.onComplete : null,
      modalEl,
      bodyEl,
      beatIdx: 0,
      phase: 'dialogue',
      fullText: '',
      charIdx: 0,
      typing: false,
      typeTimer: null,
      autoCloseTimer: null,
      choiceLocked: false,
      completed: false
    };

    activeSession = sess;
    renderShell(sess);
    modalEl.classList.remove('hidden');
    bindGlobalKeys();
    playSfx('playChapterCurtain');
    renderBeat(sess, 0);
    return true;
  }

  function closeModal() {
    if (activeSession) {
      finishAndClose(!activeSession.choiceLocked);
      return;
    }
    if (typeof document !== 'undefined') {
      const modalEl = document.getElementById('story-theater-modal');
      if (modalEl) modalEl.classList.add('hidden');
    }
  }

  // 启动时自动从 localStorage 恢复剧场进度
  loadFromStorage();

  global.ClayStoryTheater = {
    CHAPTERS,
    FESTIVAL_THEMES,
    getState,
    loadState,
    resetState,
    playChapter,
    closeModal,
    isChapterWatched,
    getUnlockedChapters,
    getChapterById,
    getChoiceInfo
  };
})(window);
