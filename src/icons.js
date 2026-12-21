// src/icons.js — 《多灵球的花店 · 蜜桃海边》统一手绘暖釉 SVG 图标库 (window.ClayIcons)
// Palette-locked: 暖深棕手绘墨线 (#5c3b21, stroke-width 1.75) × 暖金/奶油/鼠尾草绿/陶土红/海盐薄荷水彩填色

(function (global) {
  'use strict';

  const INK = '#5c3b21';
  const CREAM = '#fff6e4';
  const PARCHMENT = '#f2dfc0';
  const GOLD = '#f2be5c';
  const HONEY = '#dfa03c';
  const SAGE = '#8db382';
  const SAGE_LT = '#c2dab8';
  const CLAY = '#d9806e';
  const ROSE = '#e5a0a6';
  const SEAFOAM = '#8dc7c0';
  const AQUA_LT = '#cdece8';
  const LAVENDER = '#c5b4e3';
  const WOOD = '#b57f4b';
  const WOOD_DK = '#8c5a2f';

  // 42 个核心图标 + 常用扩展工作台/分享图标（全部基于 24×24 手绘暖釉风格）
  const PATHS = {
    lantern: `
      <path d="M9 4h6M12 2v2" stroke="${INK}" stroke-width="1.75" stroke-linecap="round"/>
      <path d="M8.5 7.5C8.5 5.6 10 4.5 12 4.5s3.5 1.1 3.5 3v9.2c0 1.4-1.3 2.5-3.5 2.5s-3.5-1.1-3.5-2.5V7.5z" fill="${GOLD}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <ellipse cx="12" cy="12" rx="1.8" ry="2.8" fill="${CREAM}"/>
      <path d="M7 7.5h10M7.5 16.5h9M10 19.3h4M12 19.3v2" stroke="${INK}" stroke-width="1.75" stroke-linecap="round"/>
      <path d="M4 11.5h1.5M18.5 11.5H20" stroke="${HONEY}" stroke-width="1.75" stroke-linecap="round"/>
    `,

    shell: `
      <path d="M12 4.2c4.8 0 8.5 3.3 8.5 7.4 0 2.9-2.2 5.4-5.2 6.8L14 20h-4l-1.3-1.6c-3-1.4-5.2-3.9-5.2-6.8 0-4.1 3.7-7.4 8.5-7.4z" fill="${CREAM}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M12 4.5V18M8.3 5.4l2.4 12.6M15.7 5.4l-2.4 12.6M5.2 8.2l4.4 9.6M18.8 8.2l-4.4 9.6" stroke="${HONEY}" stroke-width="1.35" stroke-linecap="round"/>
      <path d="M10 20h4" stroke="${INK}" stroke-width="1.75" stroke-linecap="round"/>
    `,

    sun: `
      <circle cx="12" cy="12" r="4.5" fill="${GOLD}" stroke="${INK}" stroke-width="1.75"/>
      <path d="M12 3v2.1M12 18.9V21M3 12h2.1M18.9 12H21M5.6 5.6l1.5 1.5M16.9 16.9l1.5 1.5M18.4 5.6l-1.5 1.5M7.1 16.9l-1.5 1.5" stroke="${INK}" stroke-width="1.75" stroke-linecap="round"/>
    `,

    rain: `
      <path d="M7.2 14.5h9.8a3.2 3.2 0 0 0 .4-6.38A4.8 4.8 0 0 0 8 7.5a3.5 3.5 0 0 0-.8 7z" fill="${CREAM}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M8.5 17.5l-1 2.4M12.5 17.5l-1 2.4M16.5 17.5l-1 2.4" stroke="${SEAFOAM}" stroke-width="1.9" stroke-linecap="round"/>
    `,

    sunset: `
      <path d="M6.5 15.5a5.5 5.5 0 0 1 11 0" fill="${CLAY}" stroke="${INK}" stroke-width="1.75" stroke-linecap="round"/>
      <path d="M12 5.2v2M6.2 7.8l1.4 1.4M17.8 7.8l-1.4 1.4" stroke="${HONEY}" stroke-width="1.75" stroke-linecap="round"/>
      <path d="M3 15.8h18M5.5 19h13" stroke="${INK}" stroke-width="1.75" stroke-linecap="round"/>
    `,

    shears: `
      <circle cx="6.8" cy="17.2" r="2.7" fill="${GOLD}" stroke="${INK}" stroke-width="1.75"/>
      <circle cx="17.2" cy="17.2" r="2.7" fill="${GOLD}" stroke="${INK}" stroke-width="1.75"/>
      <path d="M8.7 15.1L16.5 4.2M15.3 15.1L7.5 4.2" stroke="${INK}" stroke-width="1.85" stroke-linecap="round"/>
      <circle cx="12" cy="10.8" r="1.2" fill="${CREAM}" stroke="${INK}" stroke-width="1.3"/>
    `,

    chat: `
      <path d="M4.5 11.2c0-3.9 3.4-6.7 7.5-6.7s7.5 2.8 7.5 6.7-3.4 6.6-7.5 6.6c-1.1 0-2.2-.2-3.2-.6L5 19.2l1.1-3.1c-1-1.3-1.6-3-1.6-4.9z" fill="${CREAM}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <circle cx="9" cy="11.3" r="1" fill="${INK}"/>
      <circle cx="12" cy="11.3" r="1" fill="${INK}"/>
      <circle cx="15" cy="11.3" r="1" fill="${INK}"/>
    `,

    book: `
      <path d="M4.2 5.5c2.8-.6 5.6.2 7.8 1.9 2.2-1.7 5-2.5 7.8-1.9v12.8c-2.8-.6-5.6.2-7.8 1.9-2.2-1.7-5-2.5-7.8-1.9V5.5z" fill="${CREAM}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M12 7.4v12.8" stroke="${INK}" stroke-width="1.6"/>
      <path d="M15.2 6.2v4.8l1.3-1 1.3 1V5.7" fill="${CLAY}" stroke="${INK}" stroke-width="1.35" stroke-linejoin="round"/>
    `,

    wave: `
      <path d="M3 14.5c2.2-2.4 4.4-2.4 6.6 0 2.2 2.4 4.4 2.4 6.6 0 1.4-1.5 2.9-2 4.8-1.3" fill="none" stroke="${SEAFOAM}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M3 10.5c2.4-2.8 5.2-3 7.5-.4 1.6 1.8 4 1.8 5.7 0 1.3-1.4 3-1.9 4.8-1" fill="none" stroke="${INK}" stroke-width="1.75" stroke-linecap="round"/>
      <path d="M4 18.2c2.2-1.7 4.4-1.7 6.6 0 2.2 1.7 4.4 1.7 6.6 0 1-.8 2-1.2 3-1.2" fill="none" stroke="${INK}" stroke-width="1.65" stroke-linecap="round"/>
    `,

    shovel: `
      <path d="M14.8 4.4l4.8 4.8-1.8 1.8-1.4-1.4-4.7 4.7" fill="none" stroke="${INK}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M10.2 12.2l1.6 1.6-3.7 5.1c-1.1 1.4-2.8 1.4-3.6.6-.8-.8-.8-2.5.6-3.6l5.1-3.7z" fill="${GOLD}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M16.2 5.8l2 2" stroke="${WOOD}" stroke-width="2.4" stroke-linecap="round"/>
    `,

    basket: `
      <path d="M7.5 10.2L10 5.2M16.5 10.2L14 5.2" stroke="${INK}" stroke-width="1.75" stroke-linecap="round"/>
      <path d="M4 10.2h16l-1.6 8.3a2 2 0 0 1-2 1.6H7.6a2 2 0 0 1-2-1.6L4 10.2z" fill="${PARCHMENT}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M5.2 14.2h13.6M9.2 10.4l.6 9.5M14.8 10.4l-.6 9.5" stroke="${WOOD}" stroke-width="1.4" stroke-linecap="round"/>
    `,

    palette: `
      <path d="M12 4.2c4.8 0 8.3 3.2 8.3 7.2 0 2.2-1.4 3.4-3.1 3.4h-1.6c-1 0-1.6.7-1.6 1.5 0 .4.2.9.5 1.3.4.5.2 2.2-2.2 2.2-4.8 0-8.6-3.5-8.6-7.9 0-4.3 3.7-7.7 8.3-7.7z" fill="${PARCHMENT}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <circle cx="8.3" cy="10.2" r="1.2" fill="${CLAY}"/>
      <circle cx="11.6" cy="7.9" r="1.2" fill="${GOLD}"/>
      <circle cx="15.4" cy="9.2" r="1.2" fill="${SAGE}"/>
      <circle cx="8.8" cy="14.2" r="1.2" fill="${SEAFOAM}"/>
    `,

    gallery: `
      <rect x="4" y="4.8" width="16" height="14.4" rx="2.5" fill="${CREAM}" stroke="${INK}" stroke-width="1.75"/>
      <path d="M6.5 16l3.7-4.2 3 3.1 2.2-2.3 2.5 3.4" fill="${SAGE_LT}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
      <circle cx="15.3" cy="8.8" r="1.5" fill="${GOLD}"/>
    `,

    lesson: `
      <path d="M6.5 5.2h10.8a2 2 0 0 1 0 4H7.8v9.6a1.8 1.8 0 0 1-3.6 0V7.2a2 2 0 0 1 2.3-2z" fill="${PARCHMENT}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M7.8 18.8h10a2 2 0 0 0 2-2V9.2H7.8" fill="${CREAM}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M11 12.6h5.5M11 15.6h3.8" stroke="${WOOD}" stroke-width="1.6" stroke-linecap="round"/>
    `,

    gear: `
      <path d="M12 3.2l1.2 2.1 2.3-.4.5 2.3 2.3.5-.4 2.3 2.1 1.2-1.2 2.1.4 2.3-2.3.5-.5 2.3-2.3-.4-1.2 2.1-1.2-2.1-2.3.4-.5-2.3-2.3-.5.4-2.3L4 12l1.2-2.1-.4-2.3 2.3-.5.5-2.3 2.3.4L12 3.2z" fill="${GOLD}" stroke="${INK}" stroke-width="1.65" stroke-linejoin="round"/>
      <circle cx="12" cy="12" r="2.8" fill="${CREAM}" stroke="${INK}" stroke-width="1.75"/>
    `,

    save: `
      <path d="M5.5 4.2h11.2a2 2 0 0 1 2 2v11.6a2 2 0 0 1-2 2H5.5a1.5 1.5 0 0 1-1.5-1.5V5.7a1.5 1.5 0 0 1 1.5-1.5z" fill="${WOOD}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M7.5 4.4v15.2" stroke="${INK}" stroke-width="1.5"/>
      <rect x="10.2" y="7.5" width="5.5" height="3.6" rx="1" fill="${CREAM}" stroke="${INK}" stroke-width="1.35"/>
      <path d="M12.5 14.5v5.3l1.4-1.1 1.4 1.1v-5.3" fill="${CLAY}" stroke="${INK}" stroke-width="1.35" stroke-linejoin="round"/>
    `,

    soundOn: `
      <path d="M4.5 9.8h3.4l4.6-3.8v12l-4.6-3.8H4.5a1 1 0 0 1-1-1v-2.4a1 1 0 0 1 1-1z" fill="${GOLD}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M15.8 9.2a3.8 3.8 0 0 1 0 5.6M18.3 6.8a7 7 0 0 1 0 10.4" fill="none" stroke="${INK}" stroke-width="1.75" stroke-linecap="round"/>
    `,

    soundOff: `
      <path d="M4.5 9.8h3.4l4.6-3.8v12l-4.6-3.8H4.5a1 1 0 0 1-1-1v-2.4a1 1 0 0 1 1-1z" fill="${PARCHMENT}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M15.5 9.4l4.6 5.2M20.1 9.4l-4.6 5.2" stroke="${CLAY}" stroke-width="1.9" stroke-linecap="round"/>
    `,

    sparkle: `
      <path d="M12 3.2c.6 4.4 2.4 6.2 6.8 6.8-4.4.6-6.2 2.4-6.8 6.8-.6-4.4-2.4-6.2-6.8-6.8 4.4-.6 6.2-2.4 6.8-6.8z" fill="${GOLD}" stroke="${INK}" stroke-width="1.65" stroke-linejoin="round"/>
      <path d="M18.6 15.8c.2 1.4.8 2 2.2 2.2-1.4.2-2 .8-2.2 2.2-.2-1.4-.8-2-2.2-2.2 1.4-.2 2-.8 2.2-2.2z" fill="${CREAM}" stroke="${INK}" stroke-width="1.25" stroke-linejoin="round"/>
    `,

    leaf: `
      <path d="M5.5 18.8C5.5 10.8 10.2 5.4 19 4.8c-.4 8.6-5.2 13.7-13.5 14z" fill="${SAGE}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M5.2 19.2c3.2-3.4 6.6-6.6 10.8-10" stroke="${INK}" stroke-width="1.65" stroke-linecap="round"/>
    `,

    bottle: `
      <rect x="9.8" y="3.2" width="4.4" height="2.4" rx="0.8" fill="${WOOD}" stroke="${INK}" stroke-width="1.5"/>
      <path d="M10.2 5.6v2.8l-3.2 3.4a3 3 0 0 0-.8 2v4.4a2.4 2.4 0 0 0 2.4 2.4h6.8a2.4 2.4 0 0 0 2.4-2.4v-4.4a3 3 0 0 0-.8-2l-3.2-3.4V5.6" fill="${AQUA_LT}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M9.6 14.2l4.8-1.8-.9 4.2-3.9.9z" fill="${PARCHMENT}" stroke="${INK}" stroke-width="1.35" stroke-linejoin="round"/>
    `,

    crab: `
      <ellipse cx="12" cy="14.2" rx="5.5" ry="4" fill="${CLAY}" stroke="${INK}" stroke-width="1.75"/>
      <path d="M7.5 11.4L5.2 8.2c-.8-1.1.4-2.4 1.6-1.8l1.2.7M16.5 11.4l2.3-3.2c.8-1.1-.4-2.4-1.6-1.8l-1.2.7" fill="none" stroke="${INK}" stroke-width="1.75" stroke-linecap="round"/>
      <path d="M6.4 15.2l-2.4 1.6M6.8 17.2l-2 2M17.6 15.2l2.4 1.6M17.2 17.2l2 2" stroke="${INK}" stroke-width="1.65" stroke-linecap="round"/>
      <circle cx="10.2" cy="13.4" r="0.9" fill="${INK}"/>
      <circle cx="13.8" cy="13.4" r="0.9" fill="${INK}"/>
    `,

    waxSeal: `
      <path d="M9.5 16l-1.4 4.6 2.5-1.2 1.4 1.6M14.5 16l1.4 4.6-2.5-1.2-1.4 1.6" fill="${GOLD}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
      <circle cx="12" cy="10.8" r="6" fill="${CLAY}" stroke="${INK}" stroke-width="1.75"/>
      <circle cx="12" cy="10.8" r="3.4" fill="none" stroke="${CREAM}" stroke-width="1.4"/>
    `,

    star: `
      <path d="M12 3.6l2.5 5.1 5.6.8-4.1 4 1 5.6-5-2.7-5 2.7 1-5.6-4.1-4 5.6-.8L12 3.6z" fill="${GOLD}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
    `,

    home: `
      <path d="M3.8 11.4L12 4.4l8.2 7" fill="none" stroke="${INK}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M6.2 9.8v9.4a1.2 1.2 0 0 0 1.2 1.2h9.2a1.2 1.2 0 0 0 1.2-1.2V9.8" fill="${CREAM}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M10.2 20.4v-4.8a1.8 1.8 0 0 1 3.6 0v4.8" fill="${GOLD}" stroke="${INK}" stroke-width="1.5"/>
    `,

    undo: `
      <path d="M8.5 7.5L4.4 11.2l4.1 3.7" fill="none" stroke="${INK}" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M5 11.2h9.2a4.8 4.8 0 1 1 0 9.6H11" fill="none" stroke="${INK}" stroke-width="1.85" stroke-linecap="round"/>
    `,

    trash: `
      <path d="M4.8 7.2h14.4M9.2 7.2V5a1 1 0 0 1 1-1h3.6a1 1 0 0 1 1 1v2.2" stroke="${INK}" stroke-width="1.75" stroke-linecap="round"/>
      <path d="M6.6 7.4l1 11.4a1.6 1.6 0 0 0 1.6 1.4h5.6a1.6 1.6 0 0 0 1.6-1.4l1-11.4" fill="${PARCHMENT}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M10.2 10.6v6.2M13.8 10.6v6.2" stroke="${WOOD_DK}" stroke-width="1.6" stroke-linecap="round"/>
    `,

    mistDew: `
      <path d="M12 4.2c3.4 4.4 5.8 7.5 5.8 10.3a5.8 5.8 0 1 1-11.6 0c0-2.8 2.4-5.9 5.8-10.3z" fill="${AQUA_LT}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M9.6 14.8c0 1.6 1 2.7 2.4 2.9" stroke="${SEAFOAM}" stroke-width="1.8" stroke-linecap="round"/>
    `,

    mistHoney: `
      <path d="M8.5 5.5h7M9.2 5.5v2.2c-2.2 1.2-3.4 3.4-3.4 6 0 3.3 2.5 5.8 6.2 5.8s6.2-2.5 6.2-5.8c0-2.6-1.2-4.8-3.4-6V5.5" fill="${GOLD}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M8.8 13.5c1.6 1.2 4.8 1.2 6.4 0" stroke="${CREAM}" stroke-width="1.6" stroke-linecap="round"/>
    `,

    mistStar: `
      <path d="M15.8 15.6a6.4 6.4 0 0 1-7.4-9.8 6.8 6.8 0 1 0 9.6 9.6 6 6 0 0 1-2.2.2z" fill="${LAVENDER}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M16.8 5.2l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6.6-1.6z" fill="${GOLD}" stroke="${INK}" stroke-width="1.15" stroke-linejoin="round"/>
    `,

    bell: `
      <path d="M12 4v1.6M6.8 15.6v-3.8a5.2 5.2 0 1 1 10.4 0v3.8l1.6 2H5.2l1.6-2z" fill="${GOLD}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M10.2 18a2 2 0 0 0 3.6 0" stroke="${INK}" stroke-width="1.75" stroke-linecap="round"/>
    `,

    mail: `
      <rect x="3.8" y="6" width="16.4" height="12" rx="2.2" fill="${CREAM}" stroke="${INK}" stroke-width="1.75"/>
      <path d="M4.5 7l7.5 5.8L19.5 7" fill="none" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <circle cx="12" cy="12.6" r="1.7" fill="${CLAY}" stroke="${INK}" stroke-width="1.2"/>
    `,

    check: `
      <path d="M5.2 12.6l4.4 4.5 9.2-9.8" fill="none" stroke="${SAGE}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M5.2 12.6l4.4 4.5 9.2-9.8" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
    `,

    close: `
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
    `,

    compass: `
      <circle cx="12" cy="12" r="8.2" fill="${CREAM}" stroke="${INK}" stroke-width="1.75"/>
      <polygon points="15.6,8.4 13.4,13.4 8.4,15.6 10.6,10.6" fill="${CLAY}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <circle cx="12" cy="12" r="1.2" fill="${GOLD}"/>
    `,

    ribbon: `
      <path d="M12 11.4C9.5 7.8 5.2 7 4.8 9.8c-.4 2.5 3.6 3.5 7.2 1.6zM12 11.4c2.5-3.6 6.8-4.4 7.2-1.6.4 2.5-3.6 3.5-7.2 1.6z" fill="${ROSE}" stroke="${INK}" stroke-width="1.65" stroke-linejoin="round"/>
      <path d="M11 12.4l-2.8 6.8M13 12.4l2.8 6.8" stroke="${INK}" stroke-width="1.75" stroke-linecap="round"/>
      <circle cx="12" cy="11.6" r="1.6" fill="${GOLD}" stroke="${INK}" stroke-width="1.4"/>
    `,

    pin: `
      <path d="M9 4.5h6l-.9 4.8 2.4 2.5v1.4H7.5v-1.4l2.4-2.5L9 4.5z" fill="${CLAY}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M12 13.2v6.6" stroke="${INK}" stroke-width="1.85" stroke-linecap="round"/>
    `,

    play: `
      <polygon points="8,5.6 18.6,12 8,18.4" fill="${GOLD}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    `,

    newLeaf: `
      <path d="M12 19.2V10.5" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M12 12.2C12 8.2 8.6 5.6 5.2 6c.4 3.8 2.8 6.4 6.8 6.2z" fill="${SAGE_LT}" stroke="${INK}" stroke-width="1.65" stroke-linejoin="round"/>
      <path d="M12 11.4c0-4 3.4-6.4 6.8-6-.4 3.8-2.8 6.2-6.8 6z" fill="${SAGE}" stroke="${INK}" stroke-width="1.65" stroke-linejoin="round"/>
      <path d="M7.5 19.6h9" stroke="${WOOD}" stroke-width="1.75" stroke-linecap="round"/>
    `,

    diary: `
      <rect x="5.4" y="4" width="13.4" height="16" rx="2.2" fill="${PARCHMENT}" stroke="${INK}" stroke-width="1.75"/>
      <path d="M8.6 4.2v15.6" stroke="${WOOD_DK}" stroke-width="1.5"/>
      <path d="M11.2 9h5M11.2 12.5h4.2M11.2 16h3.2" stroke="${INK}" stroke-width="1.45" stroke-linecap="round"/>
    `,

    flower: `
      <circle cx="12" cy="7.2" r="2.8" fill="${CREAM}" stroke="${INK}" stroke-width="1.55"/>
      <circle cx="16.5" cy="10.6" r="2.8" fill="${ROSE}" stroke="${INK}" stroke-width="1.55"/>
      <circle cx="14.8" cy="15.8" r="2.8" fill="${CREAM}" stroke="${INK}" stroke-width="1.55"/>
      <circle cx="9.2" cy="15.8" r="2.8" fill="${ROSE}" stroke="${INK}" stroke-width="1.55"/>
      <circle cx="7.5" cy="10.6" r="2.8" fill="${CREAM}" stroke="${INK}" stroke-width="1.55"/>
      <circle cx="12" cy="12" r="2.3" fill="${GOLD}" stroke="${INK}" stroke-width="1.55"/>
    `,

    clip: `
      <path d="M15.6 7.4l-6.4 6.4a2.2 2.2 0 1 0 3.1 3.1l6.8-6.8a3.8 3.8 0 0 0-5.4-5.4L6.9 11.5a5.4 5.4 0 0 0 7.6 7.6l5.4-5.4" fill="none" stroke="${INK}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
    `,

    // 实用补充图标（花瓶/花壳/工作台微调/分享/下载/复制/爱心），防止任何动态按钮缺图标
    vase: `
      <path d="M9.4 4.5h5.2l-.8 3.2c2.5 1.4 3.8 4 3.4 7.1-.3 2.5-1.9 4.7-5.2 4.7s-4.9-2.2-5.2-4.7c-.4-3.1.9-5.7 3.4-7.1l-.8-3.2z" fill="${SEAFOAM}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M9.6 13.8c1.5.9 3.3.9 4.8 0" stroke="${CREAM}" stroke-width="1.5" stroke-linecap="round"/>
    `,

    wrap: `
      <path d="M5.2 7.2L12 19.6l6.8-12.4-4.2 1.6L12 5.4 9.4 8.8 5.2 7.2z" fill="${PARCHMENT}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M9.2 14.5h5.6" stroke="${CLAY}" stroke-width="1.9" stroke-linecap="round"/>
    `,

    heart: `
      <path d="M12 19.2s-6.8-4.3-7.6-8.4c-.5-2.6 1.4-4.9 4-4.9 1.6 0 2.9.9 3.6 2.1.7-1.2 2-2.1 3.6-2.1 2.6 0 4.5 2.3 4 4.9-.8 4.1-7.6 8.4-7.6 8.4z" fill="${ROSE}" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
    `,

    tiltLeft: `
      <path d="M9 6.5L5.2 10l3.8 3.5" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M6 10h7.5a5 5 0 0 1 5 5v3" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
    `,

    tiltRight: `
      <path d="M15 6.5l3.8 3.5-3.8 3.5" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M18 10h-7.5a5 5 0 0 0-5 5v3" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
    `,

    flip: `
      <path d="M6.5 8.5h11M14.5 5.5l3 3-3 3M17.5 15.5h-11M9.5 12.5l-3 3 3 3" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    `,

    layer: `
      <polygon points="12,5 19.5,9.2 12,13.4 4.5,9.2" fill="${CREAM}" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M5.2 13.6L12 17.5l6.8-3.9M5.2 17L12 20.4 18.8 17" fill="none" stroke="${INK}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>
    `,

    share: `
      <path d="M12 14.5V5M8.4 8.4L12 4.8l3.6 3.6" fill="none" stroke="${INK}" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M5.5 13.5v4.8a1.4 1.4 0 0 0 1.4 1.4h10.2a1.4 1.4 0 0 0 1.4-1.4v-4.8" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
    `,

    download: `
      <path d="M12 5v9.8M8.4 11.4L12 15l3.6-3.6" fill="none" stroke="${INK}" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M5.5 17.8h13" stroke="${INK}" stroke-width="1.9" stroke-linecap="round"/>
    `,

    copy: `
      <rect x="8.5" y="4.8" width="10.2" height="12.2" rx="2" fill="${CREAM}" stroke="${INK}" stroke-width="1.7"/>
      <path d="M6.2 8.2v9.4a2 2 0 0 0 2 2h7.6" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>
    `,

    trophy: `
      <path d="M7.5 5.2h9v4.5a4.5 4.5 0 0 1-9 0V5.2z" fill="${GOLD}" stroke="${INK}" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M7.5 6.8H5a1.8 1.8 0 0 0 0 3.6h2.5M16.5 6.8H19a1.8 1.8 0 0 1 0 3.6h-2.5M12 14.2v4.4M8.8 19h6.4" fill="none" stroke="${INK}" stroke-width="1.75" stroke-linecap="round"/>
    `,

    paw: `
      <ellipse cx="12" cy="15.4" rx="4.4" ry="3.6" fill="${ROSE}" stroke="${INK}" stroke-width="1.7"/>
      <circle cx="6.6" cy="11.2" r="1.9" fill="${PARCHMENT}" stroke="${INK}" stroke-width="1.6"/>
      <circle cx="10" cy="8.2" r="1.95" fill="${PARCHMENT}" stroke="${INK}" stroke-width="1.6"/>
      <circle cx="14" cy="8.2" r="1.95" fill="${PARCHMENT}" stroke="${INK}" stroke-width="1.6"/>
      <circle cx="17.4" cy="11.2" r="1.9" fill="${PARCHMENT}" stroke="${INK}" stroke-width="1.6"/>
    `,

    waterCan: `
      <path d="M6.8 10.5h7.8v7.6a1.6 1.6 0 0 1-1.6 1.6H8.4a1.6 1.6 0 0 1-1.6-1.6v-7.6z" fill="${SEAFOAM}" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M6.8 11.4c-2.6 0-3.2 4.8 0 5.4" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M8.5 10.5V8.4a2.2 2.2 0 0 1 4.4 0v2.1" fill="none" stroke="${INK}" stroke-width="1.65"/>
      <path d="M14.6 14.8l5-4.4" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
      <ellipse cx="19.8" cy="9.9" rx="1.2" ry="1.8" transform="rotate(-38 19.8 9.9)" fill="${GOLD}" stroke="${INK}" stroke-width="1.35"/>
      <path d="M21.2 12.6v1.4M19.5 13.8v1.4" stroke="${AQUA_LT}" stroke-width="1.5" stroke-linecap="round"/>
    `,

    pot: `
      <path d="M12 11.5V6.6" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M12 8.8c-2.5-.2-4-1.8-3.8-3.8 2.2 0 3.7 1.3 3.8 3.8z" fill="${SAGE_LT}" stroke="${INK}" stroke-width="1.45" stroke-linejoin="round"/>
      <path d="M12 8.2c2.5-.2 4-1.8 3.8-3.8-2.2 0-3.7 1.3-3.8 3.8z" fill="${SAGE}" stroke="${INK}" stroke-width="1.45" stroke-linejoin="round"/>
      <rect x="6" y="11.2" width="12" height="2.6" rx="1.1" fill="${CLAY}" stroke="${INK}" stroke-width="1.65"/>
      <path d="M7.2 13.8h9.6l-1.1 5.6a1.4 1.4 0 0 1-1.4 1.1H9.7a1.4 1.4 0 0 1-1.4-1.1l-1.1-5.6z" fill="${WOOD}" stroke="${INK}" stroke-width="1.65" stroke-linejoin="round"/>
    `,

    moon: `
      <path d="M16.2 14.8a6.2 6.2 0 0 1-7.4-9.2 6.8 6.8 0 1 0 9.8 9.1c-.8.2-1.6.2-2.4.1z" fill="${GOLD}" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M17.2 5.4l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5-1.5-.5 1.5-.5.5-1.5z" fill="${CREAM}" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>
    `
  };

  // 建立大小写与 kebab-case 自动映射表，防止调用方拼写差异
  const NORMALIZED = Object.create(null);
  Object.keys(PATHS).forEach((key) => {
    NORMALIZED[key] = key;
    NORMALIZED[key.toLowerCase()] = key;
    const kebab = key.replace(/([A-Z])/g, '-$1').toLowerCase();
    NORMALIZED[kebab] = key;
  });

  function resolveName(raw) {
    if (!raw) return 'sparkle';
    const s = String(raw).trim();
    if (NORMALIZED[s]) return NORMALIZED[s];
    const lower = s.toLowerCase();
    if (NORMALIZED[lower]) return NORMALIZED[lower];
    const stripped = lower.replace(/[-_\s]/g, '');
    if (NORMALIZED[stripped]) return NORMALIZED[stripped];
    return 'sparkle';
  }

  function escapeClass(cls) {
    return cls ? String(cls).replace(/[^a-zA-Z0-9_\-\s]/g, '').trim() : '';
  }

  function get(name, extraClass) {
    const key = resolveName(name);
    const body = PATHS[key] || PATHS.sparkle;
    const extra = escapeClass(extraClass);
    const cls = extra ? `clay-ic clay-ic-${key} ${extra}` : `clay-ic clay-ic-${key}`;
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">${body}</svg>`;
  }

  function filigreeCorner(extraClass) {
    const extra = escapeClass(extraClass);
    const cls = extra ? `clay-ornament clay-filigree-corner ${extra}` : 'clay-ornament clay-filigree-corner';
    return `<svg class="${cls}" viewBox="0 0 32 32" fill="none" aria-hidden="true" focusable="false">
      <path d="M3 29C3 14.5 14.5 3 29 3" stroke="${WOOD}" stroke-width="1.5" stroke-linecap="round" opacity="0.72"/>
      <path d="M6.5 24.5C7 15.5 15.5 7 24.5 6.5" stroke="${HONEY}" stroke-width="1.15" stroke-linecap="round" opacity="0.6"/>
      <path d="M12.5 12.5c-2.2-1.8-4.8-1.5-5.6.4 1.9.8 3.9 1 5.6-.4z" fill="${SAGE_LT}" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>
      <path d="M16.5 9.2c-1.1-2.5-.2-4.6 1.5-5.2.9 1.7.7 3.7-1.5 5.2z" fill="${SAGE}" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>
      <circle cx="9.6" cy="9.6" r="1.6" fill="${GOLD}" stroke="${INK}" stroke-width="1.05"/>
    </svg>`;
  }

  function botanicalDivider(extraClass) {
    const extra = escapeClass(extraClass);
    const cls = extra ? `clay-ornament clay-botanical-divider ${extra}` : 'clay-ornament clay-botanical-divider';
    return `<svg class="${cls}" viewBox="0 0 180 20" fill="none" aria-hidden="true" focusable="false">
      <path d="M8 10h62M110 10h62" stroke="${WOOD}" stroke-width="1.35" stroke-linecap="round" opacity="0.65"/>
      <path d="M58 10c4-4.2 9-4.2 12 0-3 4.2-8 4.2-12 0z" fill="${SAGE_LT}" stroke="${INK}" stroke-width="1.15" stroke-linejoin="round"/>
      <path d="M122 10c-4-4.2-9-4.2-12 0 3 4.2 8 4.2 12 0z" fill="${SAGE_LT}" stroke="${INK}" stroke-width="1.15" stroke-linejoin="round"/>
      <circle cx="90" cy="6.6" r="2.2" fill="${CREAM}" stroke="${INK}" stroke-width="1.15"/>
      <circle cx="93.4" cy="10" r="2.2" fill="${ROSE}" stroke="${INK}" stroke-width="1.15"/>
      <circle cx="90" cy="13.4" r="2.2" fill="${CREAM}" stroke="${INK}" stroke-width="1.15"/>
      <circle cx="86.6" cy="10" r="2.2" fill="${ROSE}" stroke="${INK}" stroke-width="1.15"/>
      <circle cx="90" cy="10" r="1.9" fill="${GOLD}" stroke="${INK}" stroke-width="1.1"/>
      <circle cx="44" cy="10" r="1.5" fill="${HONEY}"/>
      <circle cx="136" cy="10" r="1.5" fill="${HONEY}"/>
    </svg>`;
  }

  function hydrate(root) {
    const scope = root && typeof root.querySelectorAll === 'function' ? root : document;
    if (!scope) return 0;
    let count = 0;

    const nodes = [];
    if (scope !== document && scope.hasAttribute && (scope.hasAttribute('data-icon') || scope.hasAttribute('data-ornament'))) {
      nodes.push(scope);
    }
    const found = scope.querySelectorAll('[data-icon], [data-ornament]');
    for (let i = 0; i < found.length; i++) {
      nodes.push(found[i]);
    }

    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      const orn = el.getAttribute('data-ornament');
      if (orn) {
        if (el.dataset.ornamentHydrated === orn && el.querySelector('svg')) continue;
        const extraCls = el.getAttribute('data-icon-class') || '';
        el.innerHTML = orn === 'filigreeCorner' ? filigreeCorner(extraCls) : botanicalDivider(extraCls);
        el.dataset.ornamentHydrated = orn;
        count++;
        continue;
      }

      const name = el.getAttribute('data-icon');
      if (!name) continue;
      const canonical = resolveName(name);
      if (el.dataset.iconHydrated === canonical && el.querySelector('svg')) continue;
      const extraCls = el.getAttribute('data-icon-class') || '';
      if (el.classList && el.classList.contains('clay-ic')) {
        const body = PATHS[canonical] || PATHS.sparkle;
        const extra = escapeClass(extraCls);
        const svgCls = extra ? `clay-ic-svg clay-ic-${canonical} ${extra}` : `clay-ic-svg clay-ic-${canonical}`;
        el.innerHTML = `<svg class="${svgCls}" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">${body}</svg>`;
      } else {
        el.innerHTML = get(canonical, extraCls);
      }
      el.dataset.iconHydrated = canonical;
      count++;
    }
    return count;
  }

  function has(name) {
    if (!name) return false;
    const s = String(name).trim();
    return !!(NORMALIZED[s] || NORMALIZED[s.toLowerCase()]);
  }

  global.ClayIcons = {
    get,
    hydrate,
    has,
    filigreeCorner,
    botanicalDivider,
    names: Object.keys(PATHS)
  };
})(window);
