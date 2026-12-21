// src/aaaCeremony.js — 《多灵球的花店 · 蜜桃海边》AAA 电影级花束交付展示 & 立体火漆盖章仪式
// 暴露全局对象 window.ClayAAACeremony：
//   - playDeliveryShowcase(payload, onComplete) -> Promise
//   - isOpen() / skip() / setEnabled(bool) / isEnabled() / getState()
// 零系统 Emoji：全部徽章与火漆印章采用 ClayIcons 或纯手工矢量 SVG。

(function (global) {
  'use strict';

  const STORAGE_KEY = 'clay_aaa_ceremony_enabled';
  const STYLE_ID = 'aaa-ceremony-fallback-style';
  const OVERLAY_ID = 'aaa-ceremony-overlay';

  const BEAT1_END_MS = 450;
  const BEAT2_END_MS = 1350;
  const BEAT3_END_MS = 2150;
  const AUTO_COMPLETE_DELAY_MS = 1250; // Beat 3 落印后留出短拍供欣赏 S/A/B 浮雕火漆，随后自动顺滑收尾
  const CLICK_GUARD_MS = 180;          // 防止“完成交付”点击事件抖动在首帧误跳过仪式
  const CLOSE_FADE_MS = 220;

  let enabled = true;
  try {
    const saved = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
    if (saved === '0' || saved === 'false') enabled = false;
  } catch (_) {}

  let activeSession = null;

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function easeOutCubic(t) {
    const u = 1 - clamp(t, 0, 1);
    return 1 - u * u * u;
  }

  function easeOutBack(t) {
    const x = clamp(t, 0, 1);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function isReducedMotion() {
    try {
      return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (_) {
      return false;
    }
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function iconMarkup(name, extraClass) {
    if (global.ClayIcons && typeof global.ClayIcons.get === 'function') {
      return global.ClayIcons.get(name, extraClass || 'clay-ic-sm');
    }
    // 兜底极简暖釉星辉 SVG（零 Emoji）
    return '<svg class="clay-ic clay-ic-sm" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3.2c.6 4.4 2.4 6.2 6.8 6.8-4.4.6-6.2 2.4-6.8 6.8-.6-4.4-2.4-6.2-6.8-6.8 4.4-.6 6.2-2.4 6.8-6.8z" fill="#f2be5c" stroke="#5c3b21" stroke-width="1.65" stroke-linejoin="round"/></svg>';
  }

  function normalizeGrade(raw) {
    const g = String(raw || 'A').trim().toUpperCase();
    if (g === 'S' || g === 'A' || g === 'B' || g === 'C') return g;
    return 'A';
  }

  function getGradeTheme(grade) {
    if (grade === 'S') {
      return {
        waxOuter: '#b92e36',
        waxMid: '#d64549',
        waxDeep: '#781920',
        rimGold: '#ffe38d',
        letterFill: '#fff4cb',
        letterStroke: '#7f2419',
        subLabel: 'LANTERN MASTERPIECE',
        palette: ['#ffd873', '#f497a9', '#fff4d2', '#e4635d', '#a9d09c']
      };
    }
    if (grade === 'A') {
      return {
        waxOuter: '#c46427',
        waxMid: '#e0833c',
        waxDeep: '#7d3a12',
        rimGold: '#ffe7b2',
        letterFill: '#fff8e2',
        letterStroke: '#6d3310',
        subLabel: 'ATELIER CRAFT',
        palette: ['#f7c96e', '#f2a28c', '#fff4da', '#99c28a']
      };
    }
    if (grade === 'B') {
      return {
        waxOuter: '#577e60',
        waxMid: '#769f7d',
        waxDeep: '#36523c',
        rimGold: '#f2e6c2',
        letterFill: '#fff9eb',
        letterStroke: '#304935',
        subLabel: 'COZY BLOSSOM',
        palette: ['#a7cc9c', '#f5d58c', '#fff5de', '#e8b0a8']
      };
    }
    return {
      waxOuter: '#84654b',
      waxMid: '#a58264',
      waxDeep: '#523b28',
      rimGold: '#efe2c7',
      letterFill: '#fff7e8',
      letterStroke: '#4a3423',
      subLabel: 'GENTLE GIFT',
      palette: ['#e5c99b', '#f2e2c4', '#c9d7b6']
    };
  }

  // 手工浮雕粘土火漆印章 SVG（有机蜡滴外缘 + 凹刻双环 + 桂冠叶饰 + 浮雕字母）
  function buildWaxSealSvg(grade) {
    const th = getGradeTheme(grade);
    const idPrefix = 'waxSeal_' + grade + '_' + Math.floor(Math.random() * 10000);
    const laurel = (grade === 'S' || grade === 'A')
      ? `<g fill="none" stroke="${th.rimGold}" stroke-width="1.8" stroke-linecap="round" opacity="0.88">
           <path d="M27 72c-7-10-7-28 2-40"/>
           <path d="M23 58l-4-4M22 48l-4-3M25 39l-3-4M27 66l-5-2"/>
           <path d="M93 72c7-10 7-28-2-40"/>
           <path d="M97 58l4-4M98 48l4-3M95 39l3-4M93 66l5-2"/>
         </g>`
      : '';
    const crownStar = grade === 'S'
      ? `<path d="M60 19l2.1 4.4 4.8.7-3.5 3.4.8 4.8L60 30l-4.2 2.3.8-4.8-3.5-3.4 4.8-.7L60 19z" fill="${th.rimGold}" stroke="${th.waxDeep}" stroke-width="1.1" stroke-linejoin="round"/>`
      : '';

    return `<svg class="aaa-wax-seal-svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="${idPrefix}_body" cx="34%" cy="28%" r="72%">
          <stop offset="0%" stop-color="${th.waxMid}"/>
          <stop offset="62%" stop-color="${th.waxOuter}"/>
          <stop offset="100%" stop-color="${th.waxDeep}"/>
        </radialGradient>
        <radialGradient id="${idPrefix}_well" cx="62%" cy="68%" r="72%">
          <stop offset="0%" stop-color="${th.waxMid}"/>
          <stop offset="70%" stop-color="${th.waxOuter}"/>
          <stop offset="100%" stop-color="${th.waxDeep}"/>
        </radialGradient>
        <linearGradient id="${idPrefix}_spec" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="rgba(255,250,234,0.52)"/>
          <stop offset="48%" stop-color="rgba(255,245,220,0.08)"/>
          <stop offset="100%" stop-color="rgba(255,240,200,0)"/>
        </linearGradient>
      </defs>
      <!-- 有机手压蜡滴外缘 -->
      <path d="M60 6c8 0 13 4.8 20 6.2 7.5 1.5 15.2.8 20.6 6.2 5.4 5.4 4.8 13.4 6.6 20.8 1.7 7 6.8 12.2 6.8 20.8 0 8.2-4.8 13.6-6.5 20.6-1.8 7.5-1.2 15.6-6.9 21-5.6 5.4-13.5 4.4-20.8 6.2-7 1.7-12.1 6.2-19.8 6.2-8 0-13.4-4.7-20.6-6.4-7.3-1.7-15.1-.9-20.5-6.3-5.3-5.3-4.6-13.1-6.5-20.5C10.6 73.6 6 68.1 6 60c0-8.4 4.9-13.6 6.7-20.9 1.8-7.4 1.1-15.4 6.5-20.8 5.5-5.5 13.6-4.7 21-6.5C47.2 10.1 52.3 6 60 6z"
            fill="url(#${idPrefix}_body)" stroke="${th.waxDeep}" stroke-width="2.2"/>
      <!-- 外缘哑光蜡脂柔光弧 -->
      <path d="M24 38c6-16 22-25 40-24" fill="none" stroke="rgba(255,248,230,0.42)" stroke-width="3.6" stroke-linecap="round"/>
      <!-- 压印内凹火漆盘 -->
      <circle cx="60" cy="60" r="41" fill="url(#${idPrefix}_well)" stroke="${th.waxDeep}" stroke-width="2.2"/>
      <circle cx="60" cy="60" r="36.5" fill="none" stroke="${th.rimGold}" stroke-width="1.6" stroke-dasharray="3.2 2.4" opacity="0.88"/>
      <circle cx="60" cy="60" r="33" fill="url(#${idPrefix}_spec)"/>
      ${laurel}
      ${crownStar}
      <!-- 立体浮雕评级字母 -->
      <text x="60" y="75" text-anchor="middle" font-family="Georgia, 'Songti SC', serif" font-size="46" font-weight="900"
            fill="${th.waxDeep}" opacity="0.48" transform="translate(1.8, 2.6)">${escHtml(grade)}</text>
      <text x="60" y="75" text-anchor="middle" font-family="Georgia, 'Songti SC', serif" font-size="46" font-weight="900"
            fill="${th.letterFill}" stroke="${th.letterStroke}" stroke-width="1.5" paint-order="stroke">${escHtml(grade)}</text>
    </svg>`;
  }

  // 环绕花束的暖金粘土花瓣与微光星环 SVG
  function buildOrbitHaloSvg() {
    return `<svg class="aaa-orbit-svg" viewBox="0 0 320 320" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="aaaOrbitGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="rgba(255,236,184,0.42)"/>
          <stop offset="62%" stop-color="rgba(255,212,132,0.12)"/>
          <stop offset="100%" stop-color="rgba(255,212,132,0)"/>
        </radialGradient>
      </defs>
      <circle cx="160" cy="160" r="142" fill="url(#aaaOrbitGlow)"/>
      <circle cx="160" cy="160" r="118" fill="none" stroke="rgba(255,232,170,0.42)" stroke-width="1.4" stroke-dasharray="6 9"/>
      <g class="aaa-orbit-petals">
        <path d="M160 28c7 6 7 15 0 21-7-6-7-15 0-21z" fill="#ffd988" stroke="#8a5a26" stroke-width="1.1"/>
        <path d="M272 110c9 2 14 10 11 19-9-2-14-10-11-19z" fill="#f7b7bd" stroke="#8a4b44" stroke-width="1.1"/>
        <path d="M254 242c-2 9-10 14-19 11 2-9 10-14 19-11z" fill="#ffe6a8" stroke="#8a5a26" stroke-width="1.1"/>
        <path d="M84 252c-9-2-14-10-11-19 9 2 14 10 11 19z" fill="#b7d7a8" stroke="#4f6c45" stroke-width="1.1"/>
        <path d="M46 122c3-9 11-14 20-10-3 9-11 14-20 10z" fill="#f9c7c1" stroke="#8a4b44" stroke-width="1.1"/>
        <path d="M114 48l1.6 4.2 4.2 1.6-4.2 1.6-1.6 4.2-1.6-4.2-4.2-1.6 4.2-1.6z" fill="#fff6d6"/>
        <path d="M236 66l1.4 3.6 3.6 1.4-3.6 1.4-1.4 3.6-1.4-3.6-3.6-1.4 3.6-1.4z" fill="#ffe08c"/>
        <path d="M276 190l1.5 3.8 3.8 1.5-3.8 1.5-1.5 3.8-1.5-3.8-3.8-1.5 3.8-1.5z" fill="#fff4d2"/>
        <path d="M52 192l1.4 3.6 3.6 1.4-3.6 1.4-1.4 3.6-1.4-3.6-3.6-1.4 3.6-1.4z" fill="#ffe6a2"/>
      </g>
    </svg>`;
  }

  function buildFallbackBouquetSvg() {
    return `<svg class="aaa-bouquet-fallback-svg" viewBox="0 0 180 200" aria-hidden="true" focusable="false">
      <ellipse cx="90" cy="176" rx="44" ry="12" fill="rgba(54,30,12,0.28)"/>
      <path d="M62 114h56l-9 56a12 12 0 0 1-12 10H83a12 12 0 0 1-12-10l-9-56z" fill="#8dc7c0" stroke="#5c3b21" stroke-width="3" stroke-linejoin="round"/>
      <path d="M90 114V60M76 114L60 72M104 114l16-42" stroke="#5b7e53" stroke-width="4" stroke-linecap="round"/>
      <circle cx="90" cy="56" r="22" fill="#f7c5ca" stroke="#5c3b21" stroke-width="2.6"/>
      <circle cx="62" cy="74" r="18" fill="#ffe29a" stroke="#5c3b21" stroke-width="2.6"/>
      <circle cx="118" cy="74" r="18" fill="#fff6e2" stroke="#5c3b21" stroke-width="2.6"/>
      <circle cx="90" cy="56" r="7" fill="#f2be5c"/>
    </svg>`;
  }

  // 注入低优先级独立兜底样式（插在首个 <link rel="stylesheet"> 之前，确保 style.css 可无痛覆写增强！）
  function ensureFallbackStyles() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .aaa-ceremony-overlay {
        position: fixed;
        inset: 0;
        z-index: 9500;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.24s ease;
        user-select: none;
        -webkit-user-select: none;
        overflow: hidden;
      }
      .aaa-ceremony-overlay.hidden { display: none !important; }
      .aaa-ceremony-overlay.is-open { opacity: 1; pointer-events: auto; }
      .aaa-ceremony-overlay.is-closing { opacity: 0; pointer-events: none; }

      .aaa-ceremony-backdrop {
        position: absolute;
        inset: 0;
        background:
          radial-gradient(ellipse 68% 60% at 38% 36%, rgba(88, 52, 22, 0.36) 0%, rgba(28, 16, 8, 0.80) 64%, rgba(16, 9, 4, 0.90) 100%);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
      }

      /* Beat 1: 暖金体积聚光灯自顶斜照 */
      .aaa-ceremony-spotlight {
        position: absolute;
        top: -12%;
        left: 50%;
        width: min(760px, 118vw);
        height: 122%;
        transform: translateX(-56%) scaleY(0.18);
        transform-origin: 50% 0%;
        opacity: 0;
        pointer-events: none;
        background: conic-gradient(
          from 164deg at 50% 0%,
          rgba(255, 226, 152, 0) 0deg,
          rgba(255, 228, 164, 0.26) 14deg,
          rgba(255, 240, 194, 0.38) 20deg,
          rgba(255, 222, 148, 0.22) 27deg,
          rgba(255, 222, 148, 0) 40deg
        );
        filter: blur(10px);
        transition: transform 0.56s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.44s ease;
      }
      .aaa-ceremony-overlay.beat-1 .aaa-ceremony-spotlight,
      .aaa-ceremony-overlay.beat-2 .aaa-ceremony-spotlight,
      .aaa-ceremony-overlay.beat-3 .aaa-ceremony-spotlight {
        transform: translateX(-56%) scaleY(1);
        opacity: 1;
      }

      .aaa-ceremony-stage {
        position: relative;
        z-index: 2;
        width: min(860px, 95vw);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 16px;
        will-change: transform;
      }

      .aaa-ceremony-grid {
        width: 100%;
        display: grid;
        grid-template-columns: minmax(250px, 0.92fr) minmax(300px, 1.08fr);
        align-items: center;
        gap: 24px;
      }

      /* 左侧：花束聚光舞台 + 环绕花瓣光环 + 微笑顾客徽章 */
      .aaa-ceremony-showcase-col {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-height: 310px;
      }

      .aaa-ceremony-orbit-ring {
        position: absolute;
        width: 310px;
        height: 310px;
        pointer-events: none;
        opacity: 0;
        transform: scale(0.72);
        transition: opacity 0.52s ease, transform 0.62s cubic-bezier(0.22, 1.24, 0.36, 1);
      }
      .aaa-ceremony-overlay.beat-1 .aaa-ceremony-orbit-ring,
      .aaa-ceremony-overlay.beat-2 .aaa-ceremony-orbit-ring,
      .aaa-ceremony-overlay.beat-3 .aaa-ceremony-orbit-ring {
        opacity: 1;
        transform: scale(1);
      }
      .aaa-orbit-svg {
        width: 100%;
        height: 100%;
        animation: aaaCeremonyOrbitSpin 16s linear infinite;
      }
      @keyframes aaaCeremonyOrbitSpin {
        from { transform: rotate(0deg); }
        to   { transform: rotate(360deg); }
      }

      .aaa-ceremony-bouquet-wrap {
        position: relative;
        z-index: 2;
        width: 240px;
        height: 252px;
        display: flex;
        align-items: center;
        justify-content: center;
        opacity: 0;
        transform: translateY(44px) scale(0.76);
        transition: transform 0.52s cubic-bezier(0.22, 1.32, 0.36, 1), opacity 0.34s ease;
      }
      .aaa-ceremony-overlay.beat-1 .aaa-ceremony-bouquet-wrap,
      .aaa-ceremony-overlay.beat-2 .aaa-ceremony-bouquet-wrap,
      .aaa-ceremony-overlay.beat-3 .aaa-ceremony-bouquet-wrap {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
      .aaa-ceremony-bouquet-wrap::after {
        content: "";
        position: absolute;
        bottom: 8px;
        left: 50%;
        width: 152px;
        height: 24px;
        transform: translateX(-50%);
        border-radius: 50%;
        background: radial-gradient(ellipse, rgba(255, 224, 148, 0.52) 0%, rgba(42, 22, 8, 0.45) 56%, rgba(42, 22, 8, 0) 78%);
        filter: blur(4px);
        z-index: -1;
      }
      .aaa-ceremony-bouquet-img,
      .aaa-bouquet-fallback-svg {
        max-width: 100%;
        max-height: 100%;
        object-fit: contain;
        filter: drop-shadow(0 16px 24px rgba(24, 12, 4, 0.52));
      }

      .aaa-ceremony-customer-badge {
        position: relative;
        z-index: 3;
        margin-top: -10px;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        padding: 6px 14px 6px 7px;
        border-radius: 999px;
        background: linear-gradient(180deg, rgba(255, 250, 238, 0.96), rgba(244, 225, 189, 0.96));
        border: 1.8px solid #c9944c;
        box-shadow: 0 10px 24px rgba(24, 12, 4, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.75);
        color: #4f2c12;
        opacity: 0;
        transform: translateY(16px) scale(0.92);
        transition: transform 0.44s cubic-bezier(0.22, 1.24, 0.36, 1) 0.14s, opacity 0.32s ease 0.14s;
      }
      .aaa-ceremony-overlay.beat-1 .aaa-ceremony-customer-badge,
      .aaa-ceremony-overlay.beat-2 .aaa-ceremony-customer-badge,
      .aaa-ceremony-overlay.beat-3 .aaa-ceremony-customer-badge {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
      .aaa-ceremony-cust-avatar {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        object-fit: cover;
        object-position: 50% 18%;
        background: radial-gradient(circle, #fff5dc 0%, #e9cba0 100%);
        border: 2px solid #d59d52;
        flex-shrink: 0;
      }
      .aaa-ceremony-cust-icon {
        width: 38px;
        height: 38px;
        border-radius: 50%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: radial-gradient(circle, #fff5dc 0%, #e9cba0 100%);
        border: 2px solid #d59d52;
        flex-shrink: 0;
      }
      .aaa-ceremony-cust-meta {
        display: flex;
        flex-direction: column;
        line-height: 1.25;
      }
      .aaa-ceremony-cust-name {
        font-size: 13.5px;
        font-weight: 800;
        color: #4b2910;
      }
      .aaa-ceremony-cust-note {
        font-size: 11px;
        font-weight: 700;
        color: #8f5c2d;
      }

      /* 右侧：丝绸羊皮纸评鉴卡 */
      .aaa-ceremony-ledger {
        position: relative;
        padding: 22px 24px 20px;
        border-radius: 22px;
        background: linear-gradient(165deg, #fffaf0 0%, #f7ead0 54%, #eed7b0 100%);
        border: 2px solid #c99754;
        box-shadow:
          0 22px 54px rgba(14, 7, 2, 0.56),
          inset 0 0 0 5px rgba(255, 250, 240, 0.55),
          inset 0 1px 0 rgba(255, 255, 255, 0.85);
        color: #4f2d14;
        opacity: 0;
        transform: translateY(20px) scale(0.96);
        transition: opacity 0.36s ease, transform 0.44s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .aaa-ceremony-overlay.beat-2 .aaa-ceremony-ledger,
      .aaa-ceremony-overlay.beat-3 .aaa-ceremony-ledger {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
      .aaa-ceremony-ledger::before {
        content: "";
        position: absolute;
        inset: 8px;
        border-radius: 15px;
        border: 1px dashed rgba(164, 114, 58, 0.36);
        pointer-events: none;
      }

      .aaa-ceremony-corner {
        position: absolute;
        width: 24px;
        height: 24px;
        pointer-events: none;
        opacity: 0.72;
      }
      .aaa-ceremony-corner.tl { top: 6px; left: 6px; }
      .aaa-ceremony-corner.br { bottom: 6px; right: 6px; transform: rotate(180deg); }

      .aaa-ceremony-kicker {
        font-size: 10.5px;
        font-weight: 800;
        letter-spacing: 0.14em;
        color: #9b6734;
        text-transform: uppercase;
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .aaa-ceremony-header-row {
        margin-top: 6px;
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 12px;
        padding-right: 74px;
      }
      .aaa-ceremony-title {
        margin: 0;
        font-size: 21px;
        font-weight: 900;
        color: #4c270e;
        line-height: 1.25;
      }
      .aaa-ceremony-total-box {
        display: inline-flex;
        align-items: baseline;
        gap: 2px;
        flex-shrink: 0;
      }
      .aaa-ceremony-total-num {
        font-family: Georgia, 'Songti SC', serif;
        font-size: 38px;
        font-weight: 900;
        line-height: 1;
        color: #b5452d;
        text-shadow: 0 2px 0 rgba(255, 248, 232, 0.9);
      }
      .aaa-ceremony-total-unit {
        font-size: 13px;
        font-weight: 800;
        color: #8b5629;
      }

      /* Beat 2: 3 条丝绸羊皮纸评分条 */
      .aaa-ceremony-bars {
        margin-top: 16px;
        display: flex;
        flex-direction: column;
        gap: 11px;
      }
      .aaa-ceremony-bar-row {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .aaa-ceremony-bar-meta {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 12.5px;
        font-weight: 800;
        color: #5e391b;
      }
      .aaa-ceremony-bar-label {
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }
      .aaa-ceremony-bar-val {
        font-variant-numeric: tabular-nums;
        color: #7d4a20;
      }
      .aaa-ceremony-bar-track {
        position: relative;
        height: 11px;
        border-radius: 999px;
        background: rgba(128, 86, 46, 0.16);
        box-shadow: inset 0 1.5px 3px rgba(68, 38, 14, 0.18);
        overflow: hidden;
      }
      .aaa-ceremony-bar-fill {
        height: 100%;
        width: 0%;
        border-radius: 999px;
        position: relative;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.55);
      }
      .aaa-ceremony-bar-fill.bar-meaning {
        background: linear-gradient(90deg, #df7f7b 0%, #ee9f87 55%, #f6c289 100%);
      }
      .aaa-ceremony-bar-fill.bar-layer {
        background: linear-gradient(90deg, #6fa077 0%, #92bc87 58%, #c0d69b 100%);
      }
      .aaa-ceremony-bar-fill.bar-color {
        background: linear-gradient(90deg, #d9943b 0%, #edb753 56%, #f8d67a 100%);
      }

      /* 秘传花语共鸣金色丝带横幅 */
      .aaa-ceremony-combo-ribbon {
        margin-top: 14px;
        padding: 8px 14px;
        border-radius: 12px;
        background: linear-gradient(90deg, #e5a93c 0%, #f9d676 48%, #e2a438 100%);
        border: 1.5px solid #9d6319;
        box-shadow: 0 6px 16px rgba(154, 96, 20, 0.28), inset 0 1px 0 rgba(255, 252, 232, 0.85);
        color: #542c08;
        font-size: 13px;
        font-weight: 900;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        opacity: 0;
        transform: scale(0.84) translateY(8px);
        transition: opacity 0.34s ease, transform 0.44s cubic-bezier(0.22, 1.38, 0.36, 1);
      }
      .aaa-ceremony-combo-ribbon.bloom {
        opacity: 1;
        transform: scale(1) translateY(0);
      }

      /* 奖励微徽章条 */
      .aaa-ceremony-rewards {
        margin-top: 14px;
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .aaa-ceremony-chip {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 4px 10px;
        border-radius: 999px;
        background: rgba(255, 250, 238, 0.88);
        border: 1.4px solid rgba(182, 128, 66, 0.56);
        font-size: 12px;
        font-weight: 800;
        color: #5a3415;
      }
      .aaa-ceremony-chip.chip-streak {
        background: linear-gradient(180deg, #fff5d0, #f5d379);
        border-color: #b4731d;
        color: #5c2e04;
      }

      /* Beat 3: 物理浮雕粘土火漆印章 */
      .aaa-ceremony-seal-slot {
        position: absolute;
        top: -18px;
        right: -16px;
        width: 112px;
        height: 112px;
        pointer-events: none;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .aaa-ceremony-seal-ring {
        position: absolute;
        inset: 4px;
        border-radius: 50%;
        border: 3px solid rgba(255, 224, 134, 0.85);
        opacity: 0;
        transform: scale(0.55);
      }
      .aaa-ceremony-seal-ring.burst {
        animation: aaaSealShockwave 0.56s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }
      @keyframes aaaSealShockwave {
        0%   { opacity: 0.92; transform: scale(0.55); }
        100% { opacity: 0; transform: scale(1.62); }
      }
      .aaa-ceremony-wax-seal {
        width: 106px;
        height: 106px;
        opacity: 0;
        transform: scale(2.35) rotate(-18deg);
        filter: drop-shadow(0 10px 18px rgba(46, 16, 8, 0.45));
        will-change: transform, opacity;
      }
      .aaa-ceremony-wax-seal.slammed {
        opacity: 1;
        animation: aaaWaxStampSlam 0.46s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      @keyframes aaaWaxStampSlam {
        0%   { opacity: 0.25; transform: scale(2.3) rotate(-16deg); }
        44%  { opacity: 1;    transform: scale(0.92) rotate(-6deg); }
        72%  { opacity: 1;    transform: scale(1.04) rotate(-8.5deg); }
        100% { opacity: 1;    transform: scale(1.0) rotate(-7.5deg); }
      }
      .aaa-wax-seal-svg {
        width: 100%;
        height: 100%;
        display: block;
      }
      .aaa-seal-petal {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 11px;
        height: 7px;
        border-radius: 70% 30% 70% 30%;
        pointer-events: none;
        box-shadow: 0 2px 4px rgba(32, 14, 4, 0.28);
        opacity: 0;
        animation: aaaSealPetalFly 0.82s cubic-bezier(0.16, 0.9, 0.3, 1) forwards;
      }
      @keyframes aaaSealPetalFly {
        0%   { opacity: 0.96; transform: translate(-50%, -50%) scale(0.45) rotate(0deg); }
        70%  { opacity: 0.92; }
        100% { opacity: 0; transform: translate(calc(-50% + var(--px, 40px)), calc(-50% + var(--py, -30px))) scale(1.05) rotate(var(--pr, 120deg)); }
      }

      /* 底部「轻点继续」控制区 */
      .aaa-ceremony-footer {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        margin-top: 2px;
      }
      .aaa-ceremony-continue-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 10px 28px;
        border-radius: 999px;
        border: 2px solid #f5cf7a;
        background: linear-gradient(180deg, #fff5da 0%, #efc269 100%);
        color: #4f290c;
        font-size: 14.5px;
        font-weight: 900;
        letter-spacing: 0.06em;
        cursor: pointer;
        box-shadow: 0 10px 26px rgba(18, 9, 3, 0.44), inset 0 1px 0 rgba(255, 255, 255, 0.85);
        opacity: 0;
        transform: translateY(12px) scale(0.94);
        transition: opacity 0.34s ease, transform 0.38s cubic-bezier(0.22, 1.24, 0.36, 1), filter 0.16s ease;
      }
      .aaa-ceremony-overlay.beat-3 .aaa-ceremony-continue-btn {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
      .aaa-ceremony-continue-btn:hover {
        filter: brightness(1.06);
      }
      .aaa-ceremony-skip-hint {
        font-size: 11.5px;
        font-weight: 700;
        color: rgba(255, 239, 206, 0.72);
        letter-spacing: 0.04em;
      }

      /* 移动端（390×844）紧凑居中适配 */
      @media (max-width: 760px) {
        .aaa-ceremony-overlay { padding: 14px; }
        .aaa-ceremony-grid {
          grid-template-columns: 1fr;
          gap: 12px;
        }
        .aaa-ceremony-showcase-col { min-height: 196px; }
        .aaa-ceremony-orbit-ring { width: 224px; height: 224px; }
        .aaa-ceremony-bouquet-wrap { width: 174px; height: 184px; }
        .aaa-ceremony-ledger { padding: 16px 16px 15px; border-radius: 18px; }
        .aaa-ceremony-header-row { padding-right: 64px; }
        .aaa-ceremony-title { font-size: 17.5px; }
        .aaa-ceremony-total-num { font-size: 31px; }
        .aaa-ceremony-seal-slot { width: 88px; height: 88px; top: -14px; right: -10px; }
        .aaa-ceremony-wax-seal { width: 84px; height: 84px; }
      }
    `;
    const head = document.head || document.documentElement;
    const firstLink = head.querySelector('link[rel="stylesheet"]');
    if (firstLink) {
      head.insertBefore(style, firstLink);
    } else {
      head.appendChild(style);
    }
  }

  function ensureOverlayElement() {
    if (typeof document === 'undefined') return null;
    let el = document.getElementById(OVERLAY_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = OVERLAY_ID;
      el.className = 'aaa-ceremony-overlay hidden';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', '花束交付评级展示');
      const host = document.getElementById('app') || document.body;
      host.appendChild(el);
    } else if (!el.classList.contains('aaa-ceremony-overlay')) {
      el.classList.add('aaa-ceremony-overlay');
    }
    return el;
  }

  function finishSession(session, immediate) {
    if (!session || session.done) return;
    session.done = true;

    if (session.rafId) {
      global.cancelAnimationFrame(session.rafId);
      session.rafId = 0;
    }
    for (let i = 0; i < session.timers.length; i++) {
      clearTimeout(session.timers[i]);
    }
    session.timers.length = 0;

    if (session.onKeyDown && typeof document !== 'undefined') {
      document.removeEventListener('keydown', session.onKeyDown, true);
    }
    if (session.overlay && session.onOverlayClick) {
      session.overlay.removeEventListener('click', session.onOverlayClick);
    }

    const finalize = () => {
      if (session.finalized) return;
      session.finalized = true;
      if (session.overlay) {
        session.overlay.classList.remove('is-open', 'is-closing', 'beat-1', 'beat-2', 'beat-3', 'grade-S', 'grade-A', 'grade-B', 'grade-C');
        session.overlay.classList.add('hidden');
        session.overlay.innerHTML = '';
      }
      if (activeSession === session) {
        activeSession = null;
      }
      if (typeof session.onComplete === 'function') {
        try {
          session.onComplete();
        } catch (err) {
          if (global.console && console.error) console.error('[ClayAAACeremony] onComplete error:', err);
        }
      }
      if (typeof session.resolvePromise === 'function') {
        session.resolvePromise();
      }
    };

    if (immediate || !session.overlay || isReducedMotion()) {
      finalize();
      return;
    }

    session.overlay.classList.add('is-closing');
    setTimeout(finalize, CLOSE_FADE_MS);
  }

  function playDeliveryShowcase(payload, onComplete) {
    // 若已有展示在运行，先原子收敛前一场，绝不丢回调或残留监听
    if (activeSession) {
      finishSession(activeSession, true);
    }

    const safeOnComplete = typeof onComplete === 'function' ? onComplete : null;

    if (!enabled || typeof document === 'undefined') {
      if (safeOnComplete) {
        try { safeOnComplete(); } catch (_) {}
      }
      return Promise.resolve();
    }

    ensureFallbackStyles();
    const overlay = ensureOverlayElement();
    if (!overlay) {
      if (safeOnComplete) {
        try { safeOnComplete(); } catch (_) {}
      }
      return Promise.resolve();
    }

    const p = payload || {};
    const grade = normalizeGrade(p.grade);
    const theme = getGradeTheme(grade);
    const totalScore = clamp(Math.round(Number(p.totalScore) || 0), 0, 100);

    const hasMeaning = p.scoreMeaning != null && !isNaN(Number(p.scoreMeaning));
    const hasLayer = p.scoreLayer != null && !isNaN(Number(p.scoreLayer));
    const hasColor = p.scoreColor != null && !isNaN(Number(p.scoreColor));

    const scoreMeaning = hasMeaning ? Math.max(0, Math.round(Number(p.scoreMeaning))) : Math.round(totalScore * 0.40);
    const scoreLayer = hasLayer ? Math.max(0, Math.round(Number(p.scoreLayer))) : Math.round(totalScore * 0.35);
    const scoreColor = hasColor ? Math.max(0, Math.round(Number(p.scoreColor))) : Math.max(0, totalScore - scoreMeaning - scoreLayer);

    const maxMeaning = p.maxMeaning || (scoreMeaning > 40 ? 100 : 40);
    const maxLayer = p.maxLayer || (scoreLayer > 35 ? 100 : 35);
    const maxColor = p.maxColor || (scoreColor > 25 ? 100 : 25);

    const title = String(p.title || (grade === 'S' ? '童话花艺宗师' : (grade === 'A' ? '暖灯花艺名家' : '温柔手作花束')));
    const customerName = String(p.customerName || (p.isFreeOrMystery ? '暖灯花艺馆留念' : '蜜桃湾居民'));
    const customerImg = p.customerImg ? String(p.customerImg) : '';
    const bouquetDataUrl = p.bouquetDataUrl ? String(p.bouquetDataUrl) : '';
    const comboName = Array.isArray(p.comboName)
      ? p.comboName.filter(Boolean).join(' · ')
      : String(p.comboName || '').trim();
    const coins = Number(p.coins);
    const profit = Number(p.profit);
    const streakCount = Math.floor(Number(p.streakCount) || 0);
    const isFreeOrMystery = !!p.isFreeOrMystery;

    const kickerLabel = isFreeOrMystery
      ? 'WARM LANTERN ARCHIVE · 暖灯手作品鉴'
      : 'WARM LANTERN DELIVERY · 蜜桃湾花束品鉴';
    const customerMoodNote = isFreeOrMystery
      ? '多灵球的花店专属收藏'
      : (grade === 'S' ? '眼眸亮晶晶地赞叹着！' : (grade === 'A' ? '满心欢喜地捧住花束' : '温柔收下了这份心意'));

    const cornerTl = (global.ClayIcons && typeof global.ClayIcons.filigreeCorner === 'function')
      ? `<span class="aaa-ceremony-corner tl">${global.ClayIcons.filigreeCorner()}</span>`
      : '';
    const cornerBr = (global.ClayIcons && typeof global.ClayIcons.filigreeCorner === 'function')
      ? `<span class="aaa-ceremony-corner br">${global.ClayIcons.filigreeCorner()}</span>`
      : '';

    const rewardChips = [];
    if (!isNaN(coins) && coins > 0) {
      rewardChips.push(`<span class="aaa-ceremony-chip chip-coins">${iconMarkup('shell', 'clay-ic-xs')}<span>+${Math.round(coins)} 贝壳</span></span>`);
    }
    if (!isNaN(profit) && profit !== 0 && !isFreeOrMystery) {
      const sign = profit > 0 ? '+' : '';
      rewardChips.push(`<span class="aaa-ceremony-chip chip-profit">${iconMarkup('sparkle', 'clay-ic-xs')}<span>净赚 ${sign}${Math.round(profit)}</span></span>`);
    }
    if (streakCount >= 2) {
      rewardChips.push(`<span class="aaa-ceremony-chip chip-streak">${iconMarkup('trophy', 'clay-ic-xs')}<span>暖灯连胜 ×${streakCount}</span></span>`);
    }

    const bouquetHtml = bouquetDataUrl
      ? `<img class="aaa-ceremony-bouquet-img" src="${escHtml(bouquetDataUrl)}" alt="交付花束成品" />`
      : buildFallbackBouquetSvg();

    const customerAvatarHtml = customerImg
      ? `<img class="aaa-ceremony-cust-avatar" src="${escHtml(customerImg)}" alt="${escHtml(customerName)}" />`
      : `<span class="aaa-ceremony-cust-icon">${iconMarkup('lantern', 'clay-ic-sm')}</span>`;

    const comboHtml = comboName
      ? `<div class="aaa-ceremony-combo-ribbon" id="aaa-ceremony-combo">
           ${iconMarkup('sparkle', 'clay-ic-xs')}
           <span>秘传花语共鸣 · ${escHtml(comboName)}</span>
           ${iconMarkup('sparkle', 'clay-ic-xs')}
         </div>`
      : '';

    const rewardsHtml = rewardChips.length
      ? `<div class="aaa-ceremony-rewards">${rewardChips.join('')}</div>`
      : '';

    overlay.innerHTML = `
      <div class="aaa-ceremony-backdrop" aria-hidden="true"></div>
      <div class="aaa-ceremony-spotlight" aria-hidden="true"></div>
      <div class="aaa-ceremony-stage" id="aaa-ceremony-stage">
        <div class="aaa-ceremony-grid">
          <div class="aaa-ceremony-showcase-col">
            <div class="aaa-ceremony-orbit-ring" aria-hidden="true">${buildOrbitHaloSvg()}</div>
            <div class="aaa-ceremony-bouquet-wrap">${bouquetHtml}</div>
            <div class="aaa-ceremony-customer-badge">
              ${customerAvatarHtml}
              <div class="aaa-ceremony-cust-meta">
                <span class="aaa-ceremony-cust-name">${escHtml(customerName)}</span>
                <span class="aaa-ceremony-cust-note">${escHtml(customerMoodNote)}</span>
              </div>
            </div>
          </div>

          <div class="aaa-ceremony-ledger">
            ${cornerTl}
            ${cornerBr}
            <div class="aaa-ceremony-kicker">
              ${iconMarkup('waxSeal', 'clay-ic-xs')}
              <span>${kickerLabel}</span>
            </div>
            <div class="aaa-ceremony-header-row">
              <h3 class="aaa-ceremony-title">${escHtml(title)}</h3>
              <div class="aaa-ceremony-total-box" aria-live="polite">
                <span class="aaa-ceremony-total-num" id="aaa-ceremony-total-num">0</span>
                <span class="aaa-ceremony-total-unit">分</span>
              </div>
            </div>

            <div class="aaa-ceremony-bars">
              <div class="aaa-ceremony-bar-row">
                <div class="aaa-ceremony-bar-meta">
                  <span class="aaa-ceremony-bar-label">${iconMarkup('heart', 'clay-ic-xs')}<span>心意契合</span></span>
                  <span class="aaa-ceremony-bar-val" id="aaa-bar-val-meaning">0 / ${maxMeaning}</span>
                </div>
                <div class="aaa-ceremony-bar-track">
                  <div class="aaa-ceremony-bar-fill bar-meaning" id="aaa-bar-fill-meaning"></div>
                </div>
              </div>
              <div class="aaa-ceremony-bar-row">
                <div class="aaa-ceremony-bar-meta">
                  <span class="aaa-ceremony-bar-label">${iconMarkup('layer', 'clay-ic-xs')}<span>空间层次</span></span>
                  <span class="aaa-ceremony-bar-val" id="aaa-bar-val-layer">0 / ${maxLayer}</span>
                </div>
                <div class="aaa-ceremony-bar-track">
                  <div class="aaa-ceremony-bar-fill bar-layer" id="aaa-bar-fill-layer"></div>
                </div>
              </div>
              <div class="aaa-ceremony-bar-row">
                <div class="aaa-ceremony-bar-meta">
                  <span class="aaa-ceremony-bar-label">${iconMarkup('palette', 'clay-ic-xs')}<span>色彩氛围</span></span>
                  <span class="aaa-ceremony-bar-val" id="aaa-bar-val-color">0 / ${maxColor}</span>
                </div>
                <div class="aaa-ceremony-bar-track">
                  <div class="aaa-ceremony-bar-fill bar-color" id="aaa-bar-fill-color"></div>
                </div>
              </div>
            </div>

            ${comboHtml}
            ${rewardsHtml}

            <div class="aaa-ceremony-seal-slot" aria-label="评级火漆印章 ${escHtml(grade)}">
              <div class="aaa-ceremony-seal-ring" id="aaa-ceremony-seal-ring" aria-hidden="true"></div>
              <div class="aaa-ceremony-wax-seal" id="aaa-ceremony-wax-seal">${buildWaxSealSvg(grade)}</div>
            </div>
          </div>
        </div>

        <div class="aaa-ceremony-footer">
          <button type="button" class="aaa-ceremony-continue-btn" id="aaa-ceremony-continue-btn">
            ${iconMarkup('sparkle', 'clay-ic-xs')}
            <span>轻点继续</span>
          </button>
          <span class="aaa-ceremony-skip-hint">轻点任意处或按 Space / Esc 可随时跳过</span>
        </div>
      </div>
    `;

    overlay.classList.remove('hidden', 'is-closing', 'beat-1', 'beat-2', 'beat-3', 'grade-S', 'grade-A', 'grade-B', 'grade-C');
    overlay.classList.add('grade-' + grade);
    void overlay.offsetWidth;
    overlay.classList.add('is-open', 'beat-1');

    const elStage = overlay.querySelector('#aaa-ceremony-stage');
    const elTotal = overlay.querySelector('#aaa-ceremony-total-num');
    const elFillMeaning = overlay.querySelector('#aaa-bar-fill-meaning');
    const elFillLayer = overlay.querySelector('#aaa-bar-fill-layer');
    const elFillColor = overlay.querySelector('#aaa-bar-fill-color');
    const elValMeaning = overlay.querySelector('#aaa-bar-val-meaning');
    const elValLayer = overlay.querySelector('#aaa-bar-val-layer');
    const elValColor = overlay.querySelector('#aaa-bar-val-color');
    const elCombo = overlay.querySelector('#aaa-ceremony-combo');
    const elSeal = overlay.querySelector('#aaa-ceremony-wax-seal');
    const elSealRing = overlay.querySelector('#aaa-ceremony-seal-ring');
    const elContinueBtn = overlay.querySelector('#aaa-ceremony-continue-btn');

    let resolvePromise = null;
    const promise = new Promise((resolve) => { resolvePromise = resolve; });

    const startTs = performance.now();
    const reduced = isReducedMotion();
    const session = {
      overlay,
      startTs,
      beat: 1,
      elapsedMs: 0,
      done: false,
      finalized: false,
      rafId: 0,
      timers: [],
      onComplete: safeOnComplete,
      resolvePromise,
      onKeyDown: null,
      onOverlayClick: null,
      beat2Entered: false,
      comboBloomed: false,
      beat3Entered: false,
      impactFired: false,
      lastTickAt: 0,
      lastTickScore: -1,
      autoScheduled: false
    };
    activeSession = session;

    session.onKeyDown = (e) => {
      if (session.done) return;
      if (e.code === 'Space' || e.key === ' ' || e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        finishSession(session, true);
      }
    };
    document.addEventListener('keydown', session.onKeyDown, true);

    session.onOverlayClick = (e) => {
      if (session.done) return;
      const isContinueBtn = elContinueBtn && (e.target === elContinueBtn || elContinueBtn.contains(e.target));
      if (!isContinueBtn && (performance.now() - startTs) < CLICK_GUARD_MS) return;
      e.stopPropagation();
      finishSession(session, true);
    };
    overlay.addEventListener('click', session.onOverlayClick);

    const scheduleTimer = (fn, ms) => {
      const id = setTimeout(() => {
        if (!session.done) fn();
      }, ms);
      session.timers.push(id);
      return id;
    };

    const triggerStampImpact = () => {
      if (session.impactFired || session.done) return;
      session.impactFired = true;

      if (elSealRing) elSealRing.classList.add('burst');

      // 前景火漆槽位轻量粘土花瓣四射（独立于 #aaa-fx-canvas 层级，保证前景清晰可见）
      const sealSlot = elSeal && elSeal.parentNode;
      if (sealSlot && !reduced) {
        const pCount = grade === 'S' ? 14 : (grade === 'A' ? 10 : 7);
        for (let i = 0; i < pCount; i++) {
          const dot = document.createElement('span');
          dot.className = 'aaa-seal-petal';
          const angle = (Math.PI * 2 * i) / pCount + (Math.random() - 0.5) * 0.35;
          const dist = 54 + Math.random() * 58;
          dot.style.background = theme.palette[i % theme.palette.length];
          dot.style.setProperty('--px', `${(Math.cos(angle) * dist).toFixed(1)}px`);
          dot.style.setProperty('--py', `${(Math.sin(angle) * dist + 14).toFixed(1)}px`);
          dot.style.setProperty('--pr', `${Math.round((Math.random() - 0.5) * 320)}deg`);
          sealSlot.appendChild(dot);
          scheduleTimer(() => { if (dot.parentNode) dot.parentNode.removeChild(dot); }, 900);
        }
      }

      // 音频导演：火漆重击与和弦华彩
      try {
        if (global.ClayAudioDirector && typeof global.ClayAudioDirector.playStampSlam === 'function') {
          global.ClayAudioDirector.playStampSlam(grade);
        }
      } catch (_) {}

      // 图形渲染器：从火漆印章物理圆心炸开暖金/玫瑰花瓣粒子
      try {
        if (global.ClayAAARenderer && typeof global.ClayAAARenderer.burstPetals === 'function') {
          let bx = (global.innerWidth || 1280) * 0.68;
          let by = (global.innerHeight || 800) * 0.34;
          if (elSeal && typeof elSeal.getBoundingClientRect === 'function') {
            const rect = elSeal.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              bx = rect.left + rect.width * 0.5;
              by = rect.top + rect.height * 0.5;
            }
          }
          const count = grade === 'S' ? 42 : (grade === 'A' ? 28 : 18);
          global.ClayAAARenderer.burstPetals(bx, by, count, theme.palette);
        }
      } catch (_) {}
    };

    const frame = (now) => {
      if (session.done) return;
      const elapsed = now - startTs;
      session.elapsedMs = elapsed;

      // Beat 2 (450ms - 1350ms): 评分条丝滑推进 + 总分滚动 + 节拍音效 + 花语共鸣丝带
      if (elapsed >= BEAT1_END_MS) {
        if (!session.beat2Entered) {
          session.beat2Entered = true;
          session.beat = 2;
          overlay.classList.add('beat-2');
        }

        const b2Span = BEAT2_END_MS - BEAT1_END_MS; // 900ms
        const rawP = clamp((elapsed - BEAT1_END_MS) / b2Span, 0, 1);
        const easedTotal = easeOutCubic(rawP);

        // 三条评分错峰轻微起跑，令视觉节奏更具电影层次
        const pM = easeOutCubic(clamp((elapsed - BEAT1_END_MS) / (b2Span * 0.78), 0, 1));
        const pL = easeOutCubic(clamp((elapsed - (BEAT1_END_MS + 110)) / (b2Span * 0.78), 0, 1));
        const pC = easeOutCubic(clamp((elapsed - (BEAT1_END_MS + 210)) / (b2Span * 0.76), 0, 1));

        const curTotal = Math.round(totalScore * easedTotal);
        const curM = Math.round(scoreMeaning * pM);
        const curL = Math.round(scoreLayer * pL);
        const curC = Math.round(scoreColor * pC);

        if (elTotal) elTotal.textContent = String(curTotal);
        if (elValMeaning) elValMeaning.textContent = `${curM} / ${maxMeaning}`;
        if (elValLayer) elValLayer.textContent = `${curL} / ${maxLayer}`;
        if (elValColor) elValColor.textContent = `${curC} / ${maxColor}`;

        if (elFillMeaning) elFillMeaning.style.width = `${clamp((scoreMeaning / maxMeaning) * pM * 100, 0, 100).toFixed(2)}%`;
        if (elFillLayer) elFillLayer.style.width = `${clamp((scoreLayer / maxLayer) * pL * 100, 0, 100).toFixed(2)}%`;
        if (elFillColor) elFillColor.style.width = `${clamp((scoreColor / maxColor) * pC * 100, 0, 100).toFixed(2)}%`;

        // 节流触发滚分清脆滴答音（约每 85ms 一次，与进度 ratio 0..1 同步升调）
        if (rawP < 0.99 && curTotal !== session.lastTickScore && (now - session.lastTickAt) >= 85) {
          session.lastTickAt = now;
          session.lastTickScore = curTotal;
          try {
            if (global.ClayAudioDirector && typeof global.ClayAudioDirector.playScoreTick === 'function') {
              global.ClayAudioDirector.playScoreTick(rawP);
            }
          } catch (_) {}
        }

        // 若存在秘传花语组合，在 Beat 2 中后段绽放金色丝带
        if (elCombo && !session.comboBloomed && elapsed >= BEAT1_END_MS + 520) {
          session.comboBloomed = true;
          elCombo.classList.add('bloom');
          try {
            if (global.ClayAudioDirector && typeof global.ClayAudioDirector.playHarmonyBloom === 'function') {
              global.ClayAudioDirector.playHarmonyBloom();
            }
          } catch (_) {}
        }
      }

      // Beat 3 (1350ms - 2150ms): 物理浮雕火漆重击 + 微震 + 展示「轻点继续」
      if (elapsed >= BEAT2_END_MS) {
        if (!session.beat3Entered) {
          session.beat3Entered = true;
          session.beat = 3;
          overlay.classList.add('beat-3');
          if (elTotal) elTotal.textContent = String(totalScore);
          if (elValMeaning) elValMeaning.textContent = `${scoreMeaning} / ${maxMeaning}`;
          if (elValLayer) elValLayer.textContent = `${scoreLayer} / ${maxLayer}`;
          if (elValColor) elValColor.textContent = `${scoreColor} / ${maxColor}`;
          if (elFillMeaning) elFillMeaning.style.width = `${clamp((scoreMeaning / maxMeaning) * 100, 0, 100).toFixed(2)}%`;
          if (elFillLayer) elFillLayer.style.width = `${clamp((scoreLayer / maxLayer) * 100, 0, 100).toFixed(2)}%`;
          if (elFillColor) elFillColor.style.width = `${clamp((scoreColor / maxColor) * 100, 0, 100).toFixed(2)}%`;
          if (elCombo && !session.comboBloomed) {
            session.comboBloomed = true;
            elCombo.classList.add('bloom');
          }
          if (elSeal) elSeal.classList.add('slammed');
        }

        // 印章在 ~185ms 后落到底部（scale 2.3 -> 0.92 接触瞬间），触发冲击声效、花瓣爆发与 3px 微震
        const sinceBeat3 = elapsed - BEAT2_END_MS;
        if (sinceBeat3 >= 175 && !session.impactFired) {
          triggerStampImpact();
        }

        if (elStage && !reduced) {
          const shakeT = sinceBeat3 - 175;
          if (shakeT >= 0 && shakeT < 260) {
            const decay = 1 - shakeT / 260;
            const amp = 3.0 * decay * decay;
            const sx = Math.sin(shakeT * 0.085) * amp;
            const sy = Math.cos(shakeT * 0.11) * amp * 0.85;
            elStage.style.transform = `translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, 0)`;
          } else if (elStage.style.transform) {
            elStage.style.transform = '';
          }
        }
      }

      if (elapsed >= BEAT3_END_MS) {
        if (elStage && elStage.style.transform) elStage.style.transform = '';
        if (!session.autoScheduled) {
          session.autoScheduled = true;
          scheduleTimer(() => finishSession(session, false), AUTO_COMPLETE_DELAY_MS);
        }
        return;
      }

      session.rafId = global.requestAnimationFrame(frame);
    };

    session.rafId = global.requestAnimationFrame(frame);
    return promise;
  }

  function isOpen() {
    return !!(activeSession && !activeSession.done);
  }

  function skip() {
    if (activeSession) {
      finishSession(activeSession, true);
    }
  }

  function setEnabled(flag) {
    enabled = !!flag;
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
      }
    } catch (_) {}
    if (!enabled && activeSession) {
      finishSession(activeSession, true);
    }
    return enabled;
  }

  function isEnabled() {
    return enabled;
  }

  function getState() {
    return {
      open: isOpen(),
      enabled,
      beat: activeSession ? activeSession.beat : 0,
      elapsedMs: activeSession ? Math.round(activeSession.elapsedMs) : 0
    };
  }

  global.ClayAAACeremony = {
    playDeliveryShowcase,
    isOpen,
    skip,
    setEnabled,
    isEnabled,
    getState
  };
})(window);
