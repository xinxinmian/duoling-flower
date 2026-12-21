// src/tutorialPlayer.js — 《多灵球的花店》侧面迷你动态教学短视频播放器（真实 3D 粘土素材 60FPS 实景演示 + 中文语音旁白）

(function (global) {
  'use strict';

  const LESSONS = [
    {
      id: 0,
      short: '01 三角',
      title: '不等边三角骨架（天·人·地）',
      mantra: '先立最高主枝，再斜展侧枝，低处剪短聚焦点——告别一字排平！',
      voice: '第一课，不等边三角构图。先插一枝最高白玉兰立骨架，再斜插垂柳向旁舒展，最后用剪刀剪短一朵芍药聚在低处，高低错落最显高级。',
      duration: 7.6,
      recipe: {
        containerId: 'celadon',
        stems: [
          { flowerId: 'magnolia', xOffset: -0.10, angle: -0.06, heightScale: 1.05, yLift: 0.04, flipX: false, noLeaf: false, zLayer: 1 },
          { flowerId: 'willow', xOffset: 0.34, angle: 0.22, heightScale: 0.98, yLift: 0.0, flipX: false, noLeaf: false, zLayer: 0 },
          { flowerId: 'peony', xOffset: -0.34, angle: -0.22, heightScale: 0.78, yLift: -0.04, flipX: false, noLeaf: true, zLayer: 2 }
        ]
      }
    },
    {
      id: 1,
      short: '02 配色',
      title: '6 : 3 : 1 莫兰迪克制配色',
      mantra: '60% 奶白粉主调 + 30% 雾绿淡紫过渡 + 10% 珊瑚亮点睛！',
      voice: '第二课，六三一黄金配色。百分之六十用仙子之吻和芍药定温柔主调，百分之三十搭银叶尤加利柔和过渡，最后点缀一朵亮色山茶，高级感拉满。',
      duration: 7.6,
      recipe: {
        containerId: 'terracotta',
        stems: [
          { flowerId: 'fairy_kiss', xOffset: -0.18, angle: -0.12, heightScale: 1.02, yLift: 0.03, flipX: false, noLeaf: true, zLayer: 1 },
          { flowerId: 'peony', xOffset: 0.24, angle: 0.16, heightScale: 0.90, yLift: -0.01, flipX: false, noLeaf: true, zLayer: 2 },
          { flowerId: 'eucalyptus', xOffset: -0.44, angle: -0.28, heightScale: 1.00, yLift: 0.02, flipX: true, noLeaf: false, zLayer: 0 },
          { flowerId: 'camellia', xOffset: 0.06, angle: 0.04, heightScale: 0.76, yLift: -0.05, flipX: false, noLeaf: true, zLayer: 3 }
        ]
      }
    },
    {
      id: 2,
      short: '03 打叶',
      title: '紧簇主花 · 一键去叶魔术',
      mantra: '多朵大主花紧挨时点「🍃 去叶」，多余绿叶散去，花束瞬间通透高级！',
      voice: '第三课，花艺师打叶秘诀。多朵山茶或玫瑰紧簇打包时，绿叶容易互相遮挡。选中主花点一下去叶，多余绿叶瞬间摘净，花束立刻干净精致。',
      duration: 7.2,
      recipe: {
        containerId: 'cream_silk',
        stems: [
          { flowerId: 'fairy_kiss', xOffset: -0.04, angle: -0.04, heightScale: 1.00, yLift: 0.02, flipX: false, noLeaf: true, zLayer: 0 },
          { flowerId: 'lychee_rose', xOffset: -0.34, angle: -0.20, heightScale: 0.86, yLift: -0.03, flipX: false, noLeaf: true, zLayer: 2 },
          { flowerId: 'peony', xOffset: 0.34, angle: 0.20, heightScale: 0.84, yLift: -0.03, flipX: false, noLeaf: true, zLayer: 1 },
          { flowerId: 'eucalyptus', xOffset: 0.48, angle: 0.32, heightScale: 0.96, yLift: 0.01, flipX: false, noLeaf: false, zLayer: 0 }
        ]
      }
    },
    {
      id: 3,
      short: '04 比例',
      title: '1 : 1.3 比例与双模式换装',
      mantra: '瓶花讲究瓶高与花高 1:1.3，左侧一键切「💐 花壳」秒变法式手捧花！',
      voice: '第四课，器皿比例与双模式。瓶花讲究瓶身与花冠大约一比一点三的黄金比例，随时点左侧花壳标签，还能保留全部鲜花一秒打包成法式手捧花束。',
      duration: 7.4,
      recipe: {
        containerId: 'kraft',
        stems: [
          { flowerId: 'gerbera', xOffset: -0.22, angle: -0.15, heightScale: 0.96, yLift: 0.01, flipX: false, noLeaf: true, zLayer: 1 },
          { flowerId: 'tulip', xOffset: 0.20, angle: 0.14, heightScale: 1.02, yLift: 0.03, flipX: false, noLeaf: false, zLayer: 0 },
          { flowerId: 'lisianthus', xOffset: 0.42, angle: 0.26, heightScale: 0.92, yLift: -0.01, flipX: false, noLeaf: true, zLayer: 2 },
          { flowerId: 'eucalyptus', xOffset: -0.45, angle: -0.28, heightScale: 0.98, yLift: 0.0, flipX: true, noLeaf: false, zLayer: 0 }
        ]
      }
    }
  ];

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const x = Math.max(0, Math.min(1, t));
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function easeInOut(t) {
    const x = Math.max(0, Math.min(1, t));
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }

  class MiniTutorialVideoPlayer {
    constructor(canvas, getImagesFn) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.getImages = getImagesFn; // 复用主插花台已加载的高清 3D 粘土图片缓存，0 重复加载！

      this.lessonIdx = 0;
      this.time = 0;
      this.playing = true;
      this.active = false; // 抽屉展开时才渲染，收起时 0 CPU 占用！
      this.voiceOn = false;

      this.w = 276;
      this.h = 186;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    setActive(isActive) {
      this.active = isActive;
      if (isActive) {
        this.time = 0;
        this.playing = true;
      } else {
        this.stopVoice();
      }
    }

    setLesson(idx, autoSpeak = false) {
      this.lessonIdx = Math.max(0, Math.min(LESSONS.length - 1, idx));
      this.time = 0;
      this.playing = true;
      if (autoSpeak || this.voiceOn) {
        this.speakCurrent();
      } else {
        this.stopVoice();
      }
    }

    togglePlay() {
      this.playing = !this.playing;
      return this.playing;
    }

    replay() {
      this.time = 0;
      this.playing = true;
      if (this.voiceOn) this.speakCurrent();
    }

    toggleVoice() {
      this.voiceOn = !this.voiceOn;
      if (this.voiceOn) {
        this.speakCurrent();
      } else {
        this.stopVoice();
      }
      return this.voiceOn;
    }

    speakCurrent() {}
    stopVoice() {}

    _drawMiniContainerAndStems(ctx, imgs, containerId, stems, caption) {
      const w = this.w, h = this.h;
      const cMeta = ClayShopData.getContainerById(containerId);
      const isWrap = cMeta.kind === 'wrap';

      // 柔和微缩桌面暖光背景
      const wb = imgs.wb;
      if (wb && wb.complete && wb.naturalWidth > 0) {
        const sc = Math.max(w / wb.naturalWidth, h / wb.naturalHeight);
        ctx.drawImage(wb, (w - wb.naturalWidth * sc) * 0.5, (h - wb.naturalHeight * sc) * 0.55, wb.naturalWidth * sc, wb.naturalHeight * sc);
      } else {
        ctx.fillStyle = '#e7d5bc';
        ctx.fillRect(0, 0, w, h);
      }

      const vIm = imgs['v_' + containerId];
      const vfIm = imgs['vf_' + containerId];
      const aspect = vIm && vIm.naturalHeight ? vIm.naturalWidth / vIm.naturalHeight : 0.78;
      const vh = h * (isWrap ? 0.56 : 0.44);
      const vw = vh * aspect;
      const bottomY = h * 0.86;
      const vx = w * 0.5 - vw * 0.5;
      const vy = bottomY - vh;
      const mouthY = vy + vh * cMeta.mouthYRatio;
      const mouthHalfW = vw * cMeta.mouthHalfW;

      // 接触影
      ctx.fillStyle = 'rgba(42, 24, 10, 0.30)';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, bottomY - 2, vw * 0.52, vh * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();

      if (vIm && vIm.complete) ctx.drawImage(vIm, vx, vy, vw, vh);

      // 绘制各演示花枝
      stems.forEach((s) => {
        if (s.pop <= 0.01) return;
        const fMeta = ClayShopData.FLOWERS.find((f) => f.id === s.flowerId);
        const key = (s.noLeaf && fMeta && fMeta.noLeafImg) ? ('fl_' + s.flowerId + '_noleaf') : ('fl_' + s.flowerId);
        const im = imgs[key] || imgs['fl_' + s.flowerId];
        if (!im || !im.complete) return;

        const fAsp = im.naturalHeight ? im.naturalWidth / im.naturalHeight : 0.62;
        const stemH = vh * (cMeta.stemRatio || 1.08) * (fMeta ? fMeta.naturalHeight : 1) * s.heightScale;
        const stemW = stemH * fAsp;
        const px = w * 0.5 + s.xOffset * mouthHalfW;
        const py = mouthY + 2;
        const dip = vh * (isWrap ? 0.19 : 0.21);

        ctx.save();
        ctx.beginPath();
        if (s.flowerId === 'willow') {
          ctx.rect(0, 0, w, bottomY - 6);
        } else {
          ctx.rect(0, 0, w, mouthY + 4);
          ctx.rect(w * 0.5 - mouthHalfW * 1.05, mouthY + 2, mouthHalfW * 2.1, vh * 0.45);
        }
        ctx.clip();

        ctx.translate(px, py);
        ctx.rotate(s.angle);
        const sc = easeOutBack(s.pop);
        ctx.scale(sc * (s.flipX ? -1 : 1), sc);
        ctx.drawImage(im, -stemW * (fMeta ? fMeta.stemAnchorX : 0.5), -stemH + dip, stemW, stemH);
        ctx.restore();
      });

      if (vfIm && vfIm.complete) ctx.drawImage(vfIm, vx, vy, vw, vh);

      // 底部精致半透明字幕条
      if (caption) {
        ctx.fillStyle = 'rgba(42, 28, 16, 0.72)';
        ctx.fillRect(0, h - 28, w, 28);
        ctx.fillStyle = '#fff8ea';
        ctx.font = '600 11px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(caption, w * 0.5, h - 10);
      }

      return { vx, vy, vw, vh, mouthY, bottomY };
    }

    update(dt) {
      if (!this.active) return;
      const lesson = LESSONS[this.lessonIdx];
      if (this.playing) {
        this.time = (this.time + dt) % lesson.duration;
      }

      const imgs = this.getImages ? this.getImages() : {};
      const ctx = this.ctx;
      const w = this.w, h = this.h;
      const t = this.time;

      ctx.clearRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      if (this.lessonIdx === 0) {
        // 🎬 短片 01：不等边三角骨架（逐枝入瓶 + 动画花剪剪短低处花 + 亮起金色三角线）
        const p1 = Math.min(1, Math.max(0, (t - 0.3) / 0.65));
        const p2 = Math.min(1, Math.max(0, (t - 2.0) / 0.65));
        const p3 = Math.min(1, Math.max(0, (t - 3.6) / 0.65));
        const trimProg = easeInOut((t - 4.7) / 0.55);
        const peonyH = 1.04 - trimProg * 0.26;
        const caption =
          t < 2.0 ? '① 先立最高【天枝】白玉兰定高度' :
          t < 3.6 ? '② 斜插【人枝】垂柳向右自然舒展' :
          t < 5.5 ? '③ 剪刀咔嚓修短【地枝】芍药聚焦点' :
          '✨ 高低错落，呈现优雅不等边三角！';

        this._drawMiniContainerAndStems(ctx, imgs, 'celadon', [
          { flowerId: 'willow', xOffset: 0.36, angle: 0.24, heightScale: 0.96, pop: p2 },
          { flowerId: 'magnolia', xOffset: -0.08, angle: -0.06, heightScale: 1.04, pop: p1 },
          { flowerId: 'peony', xOffset: -0.36, angle: -0.22, heightScale: peonyH, noLeaf: true, pop: p3 }
        ], caption);

        // 剪刀闪烁特效
        if (t > 4.4 && t < 5.4) {
          ctx.save();
          ctx.font = '22px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('✂️', w * 0.40, h * 0.44 - (t - 4.4) * 14);
          ctx.restore();
        }
        // 金色不等边三角提示线
        if (t > 5.4) {
          const a = Math.min(0.92, (t - 5.4) * 1.4);
          ctx.save();
          ctx.strokeStyle = `rgba(255, 232, 152, ${a.toFixed(2)})`;
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(w * 0.47, h * 0.14);
          ctx.lineTo(w * 0.69, h * 0.34);
          ctx.lineTo(w * 0.34, h * 0.40);
          ctx.closePath();
          ctx.stroke();
          ctx.restore();
        }

      } else if (this.lessonIdx === 1) {
        // 🎬 短片 02：6:3:1 莫兰迪克制配色逐层叠色
        const p1 = Math.min(1, Math.max(0, (t - 0.3) / 0.6));
        const p2 = Math.min(1, Math.max(0, (t - 1.4) / 0.6));
        const p3 = Math.min(1, Math.max(0, (t - 3.0) / 0.65));
        const p4 = Math.min(1, Math.max(0, (t - 4.8) / 0.65));
        const caption =
          t < 2.8 ? '60% 主调：仙子之吻 + 莎拉芍药打底' :
          t < 4.7 ? '30% 过渡：银叶尤加利柔和衔接' :
          '10% 点睛：一朵珊瑚山茶点亮视觉中心！';

        this._drawMiniContainerAndStems(ctx, imgs, 'terracotta', [
          { flowerId: 'eucalyptus', xOffset: -0.44, angle: -0.28, heightScale: 1.00, flipX: true, pop: p3 },
          { flowerId: 'fairy_kiss', xOffset: -0.14, angle: -0.10, heightScale: 1.02, noLeaf: true, pop: p1 },
          { flowerId: 'peony', xOffset: 0.28, angle: 0.18, heightScale: 0.90, noLeaf: true, pop: p2 },
          { flowerId: 'camellia', xOffset: 0.04, angle: 0.02, heightScale: 0.76, noLeaf: true, pop: p4 }
        ], caption);

        // 左上角实时亮起的 6:3:1 色条
        ctx.save();
        ctx.fillStyle = 'rgba(255,250,240,0.88)';
        ctx.fillRect(10, 10, 96, 18);
        ctx.fillStyle = '#f5c2cd'; ctx.fillRect(14, 14, 52 * Math.min(1, p1 + p2 * 0.5), 10);
        ctx.fillStyle = '#98b0a1'; ctx.fillRect(68, 14, 24 * p3, 10);
        ctx.fillStyle = '#df6c74'; ctx.fillRect(94, 14, 8 * p4, 10);
        ctx.restore();

      } else if (this.lessonIdx === 2) {
        // 🎬 短片 03：带叶拥挤 vs 一键「🍃 去叶」魔术对比！
        const stripped = t >= 3.2;
        const caption =
          t < 2.7 ? '带叶紧簇时，绿叶容易互相遮挡花瓣' :
          t < 3.7 ? '✂️ 点击右侧「🍃 去叶」摘净多余绿叶！' :
          '✨ 瞬间清爽干净，高级精品花束质感！';

        this._drawMiniContainerAndStems(ctx, imgs, 'cream_silk', [
          { flowerId: 'fairy_kiss', xOffset: -0.02, angle: -0.03, heightScale: 0.98, noLeaf: stripped, pop: 1 },
          { flowerId: 'camellia', xOffset: -0.34, angle: -0.18, heightScale: 0.85, noLeaf: stripped, pop: 1 },
          { flowerId: 'peony', xOffset: 0.34, angle: 0.18, heightScale: 0.84, noLeaf: stripped, pop: 1 }
        ], caption);

        // 摘叶飘落绿叶动画
        if (t >= 3.0 && t <= 4.3) {
          const dtL = t - 3.0;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - dtL / 1.3);
          for (let i = 0; i < 6; i++) {
            const lx = w * 0.35 + i * 16 + Math.sin(dtL * 4 + i) * 10;
            const ly = h * 0.36 + dtL * 55 + (i % 2) * 12;
            ctx.fillStyle = '#5c8a56';
            ctx.beginPath();
            ctx.ellipse(lx, ly, 6, 3.5, dtL * 3 + i, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.font = '22px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🍃', w * 0.5, h * 0.25 - dtL * 14);
          ctx.restore();
        }

      } else {
        // 🎬 短片 04：1:1.3 瓶花黄金比例 ↔ 闪光一键切换花壳包装！
        const isWrapPhase = t >= 3.7;
        const caption =
          !isWrapPhase ? '🏺 瓶花黄金比例：瓶高 1 : 花露高 1.3' :
          '💐 点左侧「花壳」一键换装法式手捧花！';

        this._drawMiniContainerAndStems(ctx, imgs, isWrapPhase ? 'cream_silk' : 'celadon', [
          { flowerId: 'eucalyptus', xOffset: -0.42, angle: -0.26, heightScale: 0.96, flipX: true, pop: 1 },
          { flowerId: 'gerbera', xOffset: -0.14, angle: -0.10, heightScale: 0.94, noLeaf: true, pop: 1 },
          { flowerId: 'tulip', xOffset: 0.22, angle: 0.14, heightScale: 1.00, pop: 1 },
          { flowerId: 'lychee_rose', xOffset: 0.12, angle: 0.06, heightScale: 0.80, noLeaf: true, pop: 1 }
        ], caption);

        // 1:1.3 比例标尺
        if (!isWrapPhase) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 236, 178, 0.92)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(w * 0.23, h * 0.86); ctx.lineTo(w * 0.23, h * 0.44);
          ctx.moveTo(w * 0.23, h * 0.42); ctx.lineTo(w * 0.23, h * 0.14);
          ctx.stroke();
          ctx.fillStyle = '#fff5d6';
          ctx.font = '700 10px sans-serif';
          ctx.fillText('1', w * 0.16, h * 0.68);
          ctx.fillText('1.3', w * 0.13, h * 0.30);
          ctx.restore();
        } else if (t < 4.25) {
          ctx.fillStyle = `rgba(255, 248, 224, ${(1 - (t - 3.7) / 0.55) * 0.65})`;
          ctx.fillRect(0, 0, w, h);
        }
      }

      // 顶部迷你进度条（短视频播放器既视感！）
      const prog = Math.max(0, Math.min(1, t / lesson.duration));
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(0, 0, w, 3.5);
      ctx.fillStyle = '#f6cf78';
      ctx.fillRect(0, 0, w * prog, 3.5);
    }
  }

  global.ClayTutorial = { LESSONS, MiniTutorialVideoPlayer };
})(window);
