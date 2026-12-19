(function () {
  'use strict';

  const DS = globalThis.DSTranslate;
  if (!DS || globalThis.__deepseekTranslateLoaded) return;
  globalThis.__deepseekTranslateLoaded = true;

  const HOST_TAG = 'deepseek-translate-root';
  const MAX_TEXT_LENGTH = DS.LIMITS.maxTextLength;
  const COPY_SUCCESS_LABEL = '已复制';

  const ICONS = {
    logo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.7 6.3h4.5c4.1 0 6.9 2.3 6.9 5.7s-2.8 5.7-6.9 5.7H6.7V6.3Z" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><path d="m18.2 2.3.72 2.06 2.06.72-2.06.72-.72 2.06-.72-2.06-2.06-.72 2.06-.72.72-2.06Z" fill="currentColor"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    swap: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h11m0 0-3.5-3.5M18 7l-3.5 3.5M17 17H6m0 0 3.5-3.5M6 17l3.5 3.5"/></svg>',
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="11" height="11" rx="2.5"/><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8"/></svg>',
    retry: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.7-3.5L4 9m0-5v5h5M4 13a8 8 0 0 0 14.7 3.5L20 15m0 5v-5h-5"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m11 3 1.6 4.4L17 9l-4.4 1.6L11 15l-1.6-4.4L5 9l4.4-1.6L11 3Z"/><path d="m18.5 14.5.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z"/></svg>'
  };

  const PANEL_TEMPLATE = [
    '<button type="button" class="dt-trigger" id="dt-trigger" hidden aria-label="用 DeepSeek 翻译选中的文字" title="点击翻译选中文字">',
    '  <span class="dt-logo">' + ICONS.logo + '</span>',
    '  <span class="dt-trigger-label">DeepSeek 翻译</span>',
    '  <span class="dt-trigger-key">Alt+A</span>',
    '</button>',
    '<section class="dt-panel" id="dt-panel" role="dialog" aria-label="DeepSeek 划词翻译" tabindex="-1" hidden>',
    '  <header class="dt-head" id="dt-drag-handle">',
    '    <div class="dt-brand">',
    '      <span class="dt-logo">' + ICONS.logo + '</span>',
    '      <span class="dt-brand-name">DeepSeek 翻译</span>',
    '      <span class="dt-brand-tag">划词</span>',
    '    </div>',
    '    <div class="dt-head-tools">',
    '      <span class="dt-model-pill" id="dt-model-pill">deepseek-chat</span>',
    '      <button type="button" class="dt-iconbtn" data-panel-action="close" aria-label="关闭翻译面板" title="关闭 (Esc)">' + ICONS.close + '</button>',
    '    </div>',
    '  </header>',
    '  <div class="dt-langs">',
    '    <label class="dt-lang">',
    '      <span class="dt-sr">源语言</span>',
    '      <select class="dt-select" id="dt-source" aria-label="源语言"></select>',
    '      <span class="dt-chevron">' + ICONS.chevron + '</span>',
    '    </label>',
    '    <button type="button" class="dt-swap" data-panel-action="swap" aria-label="交换语言" title="交换语言">' + ICONS.swap + '</button>',
    '    <label class="dt-lang">',
    '      <span class="dt-sr">目标语言</span>',
    '      <select class="dt-select" id="dt-target" aria-label="目标语言"></select>',
    '      <span class="dt-chevron">' + ICONS.chevron + '</span>',
    '    </label>',
    '  </div>',
    '  <div class="dt-source-box">',
    '    <div class="dt-box-head"><span class="dt-kicker">原文</span><span class="dt-char-count" id="dt-char-count"></span></div>',
    '    <div class="dt-source-text" id="dt-source-text" dir="auto"></div>',
    '  </div>',
    '  <div class="dt-result" id="dt-result" data-state="loading">',
    '    <div class="dt-result-head">',
    '      <span class="dt-kicker">译文</span>',
    '      <span class="dt-ai-badge"><i></i>DeepSeek</span>',
    '    </div>',
    '    <div class="dt-result-body" id="dt-result-body" aria-live="polite" aria-busy="true"></div>',
    '    <div class="dt-result-actions" id="dt-result-actions" hidden></div>',
    '  </div>',
    '  <footer class="dt-foot">',
    '    <span class="dt-foot-meta" id="dt-foot-meta"></span>',
    '    <div class="dt-foot-actions">',
    '      <button type="button" class="dt-softbtn" id="dt-copy-btn" data-panel-action="copy" disabled>' + ICONS.copy + '<span>复制译文</span></button>',
    '      <button type="button" class="dt-softbtn dt-primary-soft" id="dt-retry-btn" data-panel-action="retry" disabled>' + ICONS.retry + '<span>重试</span></button>',
    '    </div>',
    '  </footer>',
    '</section>',
    '<div class="dt-toast" id="dt-toast" role="status" aria-live="polite" hidden></div>'
  ].join('\n');

  const STYLE_TEXT = `
    :host { all: initial; }
    *, *::before, *::after { box-sizing: border-box; }
    [hidden] { display: none !important; }
    .dt-layer {
      --dt-pink: #d9367c;
      --dt-pink-deep: #c62c6d;
      --dt-pink-soft: #fff0f6;
      --dt-ink: #222738;
      --dt-muted: #72798b;
      --dt-line: #e8eaf1;
      position: fixed;
      inset: 0;
      pointer-events: none;
      color: var(--dt-ink);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif;
      font-size: 14px;
      font-weight: 400;
      line-height: 1.5;
      letter-spacing: 0;
      text-align: left;
      -webkit-font-smoothing: antialiased;
      text-rendering: optimizeLegibility;
    }
    .dt-layer button, .dt-layer select { font: inherit; margin: 0; }
    .dt-layer button { cursor: pointer; -webkit-tap-highlight-color: transparent; }
    .dt-layer button:disabled { cursor: not-allowed; }
    .dt-layer button:focus-visible, .dt-layer select:focus-visible { outline: 2px solid var(--dt-pink); outline-offset: 2px; }
    .dt-layer svg { display: block; width: 1em; height: 1em; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
    .dt-layer svg [fill="currentColor"] { fill: currentColor; stroke: none; }
    .dt-logo {
      width: 28px;
      height: 28px;
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      background: linear-gradient(145deg, #ee5d9d 0%, #db3d82 48%, #cf2f75 100%);
      border-radius: 9px;
      box-shadow: 0 4px 11px rgba(217, 54, 124, .24);
    }
    .dt-logo svg { width: 75%; height: 75%; stroke-width: 2.15; }
    .dt-trigger {
      position: fixed;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      height: 38px;
      padding: 0 8px 0 7px;
      border: 1px solid rgba(225, 228, 237, .98);
      border-radius: 12px;
      background: #fff;
      color: #252a3a;
      box-shadow: 0 9px 26px rgba(32, 35, 61, .17), 0 2px 6px rgba(32, 35, 61, .06);
      pointer-events: auto;
      white-space: nowrap;
      user-select: none;
      animation: dt-pop-in .16s ease-out both;
      transition: background .15s ease, border-color .15s ease, box-shadow .15s ease;
    }
    .dt-trigger:hover { background: #fff9fb; border-color: #efb7d0; box-shadow: 0 10px 28px rgba(161, 54, 106, .2), 0 2px 6px rgba(32, 35, 61, .05); }
    .dt-trigger .dt-logo { width: 24px; height: 24px; border-radius: 7px; box-shadow: none; }
    .dt-trigger-label { font-size: 12.5px; font-weight: 650; line-height: 1; letter-spacing: .01em; }
    .dt-trigger-key {
      display: inline-flex;
      align-items: center;
      height: 20px;
      padding: 0 5px;
      border: 1px solid #e7e9ef;
      border-radius: 6px;
      color: #858b9b;
      background: #f7f8fa;
      font-size: 10px;
      font-weight: 600;
      line-height: 1;
      letter-spacing: .01em;
    }
    .dt-panel {
      position: fixed;
      width: 404px;
      max-width: calc(100vw - 24px);
      max-height: calc(100vh - 24px);
      overflow: auto;
      padding: 14px 14px 12px;
      display: flex;
      flex-direction: column;
      pointer-events: auto;
      background: #fff;
      border: 1px solid rgba(230, 232, 240, .96);
      border-radius: 20px;
      box-shadow: 0 24px 70px rgba(28, 31, 56, .2), 0 4px 14px rgba(28, 31, 56, .07);
      animation: dt-panel-in .18s ease-out both;
      scrollbar-width: thin;
    }
    .dt-panel:focus { outline: none; }
    .dt-panel.dt-dragging { user-select: none; }
    .dt-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      min-height: 30px;
      padding: 0 2px 2px;
      cursor: grab;
      touch-action: none;
      user-select: none;
    }
    .dt-panel.dt-dragging .dt-head { cursor: grabbing; }
    .dt-brand { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .dt-brand-name { font-size: 14px; font-weight: 750; letter-spacing: -.01em; white-space: nowrap; }
    .dt-brand-tag {
      display: inline-flex;
      align-items: center;
      height: 20px;
      padding: 0 6px;
      border-radius: 6px;
      background: var(--dt-pink-soft);
      color: var(--dt-pink-deep);
      font-size: 10.5px;
      font-weight: 650;
      line-height: 1;
      white-space: nowrap;
    }
    .dt-head-tools { display: flex; align-items: center; gap: 6px; min-width: 0; }
    .dt-model-pill {
      display: inline-block;
      max-width: 118px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      padding: 4px 7px;
      border-radius: 8px;
      background: #f4f5f8;
      color: #72798a;
      font-size: 10.5px;
      font-weight: 600;
      line-height: 1.2;
    }
    .dt-iconbtn {
      width: 28px;
      height: 28px;
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      border: 0;
      border-radius: 9px;
      background: transparent;
      color: #7c8395;
      transition: background .15s ease, color .15s ease;
    }
    .dt-iconbtn:hover { background: #f3f4f7; color: var(--dt-ink); }
    .dt-iconbtn svg { width: 17px; height: 17px; }
    .dt-langs {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 30px minmax(0, 1fr);
      align-items: center;
      gap: 6px;
      margin-top: 10px;
    }
    .dt-lang { position: relative; display: block; min-width: 0; }
    .dt-select {
      display: block;
      width: 100%;
      height: 36px;
      padding: 0 27px 0 11px;
      border: 1px solid #e7e9f0;
      border-radius: 11px;
      background: #f5f6f9;
      color: #2b3040;
      font-size: 12.5px;
      font-weight: 600;
      line-height: 1.2;
      text-overflow: ellipsis;
      white-space: nowrap;
      cursor: pointer;
      appearance: none;
      -webkit-appearance: none;
      transition: background .15s ease, border-color .15s ease, box-shadow .15s ease;
    }
    .dt-select:hover { background: #f1f3f7; }
    .dt-select:focus { outline: none; border-color: rgba(217, 54, 124, .55); background: #fff; box-shadow: 0 0 0 3px rgba(217, 54, 124, .1); }
    .dt-chevron { position: absolute; top: 50%; right: 9px; width: 14px; height: 14px; margin-top: -7px; color: #8d93a3; pointer-events: none; }
    .dt-chevron svg { width: 100%; height: 100%; stroke-width: 2; }
    .dt-swap {
      width: 30px;
      height: 30px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      border: 1px solid #e7e9f0;
      border-radius: 10px;
      background: #fff;
      color: #72798a;
      transition: color .15s ease, background .15s ease, border-color .15s ease;
    }
    .dt-swap:hover { color: var(--dt-pink); background: var(--dt-pink-soft); border-color: #efbfd4; }
    .dt-swap svg { width: 15px; height: 15px; }
    .dt-source-box {
      margin-top: 10px;
      padding: 10px 12px 10px;
      border: 1px solid #edf0f4;
      border-radius: 14px;
      background: #f7f8fa;
    }
    .dt-box-head, .dt-result-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .dt-kicker { color: #747b8d; font-size: 11.5px; font-weight: 700; line-height: 1.4; letter-spacing: .03em; }
    .dt-char-count { color: #8a90a0; font-size: 10.5px; font-weight: 500; line-height: 1.4; }
    .dt-source-text {
      margin-top: 4px;
      max-height: 76px;
      overflow: auto;
      color: #4c5366;
      font-size: 13px;
      line-height: 1.65;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      word-break: break-word;
      scrollbar-width: thin;
    }
    .dt-result {
      margin-top: 10px;
      padding: 11px 13px 10px;
      border: 1px solid #edf0f4;
      border-radius: 15px;
      background: #fafafb;
      transition: background .2s ease, border-color .2s ease;
    }
    .dt-result[data-state="streaming"], .dt-result[data-state="done"] { background: #fff9fb; border-color: #f4d9e5; }
    .dt-result[data-state="error"] { background: #fffafa; border-color: #f2dddd; }
    .dt-ai-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 2px 7px;
      border: 1px solid #f3d9e4;
      border-radius: 999px;
      background: #fff;
      color: #944266;
      font-size: 10px;
      font-weight: 650;
      line-height: 1.45;
      white-space: nowrap;
    }
    .dt-ai-badge i { display: block; width: 5px; height: 5px; border-radius: 50%; background: var(--dt-pink); box-shadow: 0 0 0 2px rgba(217, 54, 124, .12); }
    .dt-result-body {
      margin-top: 5px;
      min-height: 26px;
      max-height: 220px;
      overflow: auto;
      color: #202535;
      font-size: 15px;
      line-height: 1.7;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      word-break: break-word;
      scrollbar-width: thin;
      scroll-behavior: smooth;
    }
    .dt-result-body.dt-error-body { white-space: normal; color: #7b4d4d; font-size: 12.5px; line-height: 1.65; }
    .dt-error-title { margin: 0 0 1px; color: #a13d48; font-size: 12.5px; font-weight: 700; }
    .dt-error-message { margin: 0; }
    .dt-truncated-note {
      margin-top: 8px;
      padding-top: 7px;
      border-top: 1px dashed #eccfda;
      color: #976177;
      font-size: 11.5px;
      line-height: 1.55;
      white-space: normal;
    }
    .dt-skeleton { display: flex; flex-direction: column; gap: 7px; padding: 3px 0 2px; }
    .dt-skeleton span {
      display: block;
      height: 8px;
      border-radius: 99px;
      background: linear-gradient(90deg, #e9ebf0 20%, #f6f7f9 38%, #e9ebf0 56%);
      background-size: 300% 100%;
      animation: dt-shimmer 1.4s ease-in-out infinite;
    }
    .dt-loading-label { margin-top: 4px; color: #7e8596; font-size: 11.5px; line-height: 1.45; }
    .dt-result-actions { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 8px; }
    .dt-config-btn {
      height: 30px;
      padding: 0 11px;
      border: 0;
      border-radius: 9px;
      background: var(--dt-pink);
      color: #fff;
      font-size: 11.5px;
      font-weight: 650;
      line-height: 1.2;
    }
    .dt-config-btn:hover { background: var(--dt-pink-deep); }
    .dt-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 11px; padding: 0 2px; }
    .dt-foot-meta { min-width: 0; overflow: hidden; color: #858c9c; font-size: 10.5px; line-height: 1.4; text-overflow: ellipsis; white-space: nowrap; }
    .dt-foot-actions { display: flex; align-items: center; gap: 6px; flex: 0 0 auto; }
    .dt-softbtn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      height: 31px;
      padding: 0 9px;
      border: 1px solid #e6e9f0;
      border-radius: 9px;
      background: #fff;
      color: #555c6e;
      font-size: 11.5px;
      font-weight: 600;
      line-height: 1.2;
      white-space: nowrap;
      transition: background .15s ease, border-color .15s ease, color .15s ease, opacity .15s ease;
    }
    .dt-softbtn svg { width: 13px; height: 13px; flex: 0 0 auto; }
    .dt-softbtn:hover:not(:disabled) { background: #f8f9fb; border-color: #d8dce6; }
    .dt-softbtn:disabled { opacity: .43; }
    .dt-primary-soft { border-color: #f2d4e1; background: var(--dt-pink-soft); color: var(--dt-pink-deep); }
    .dt-primary-soft:hover:not(:disabled) { background: #ffe7f0; border-color: #ebbad1; }
    .dt-toast {
      position: fixed;
      left: 50%;
      bottom: 24px;
      z-index: 2;
      max-width: calc(100vw - 32px);
      padding: 9px 14px;
      border-radius: 11px;
      background: rgba(31, 35, 51, .94);
      color: #fff;
      box-shadow: 0 10px 30px rgba(24, 27, 45, .25);
      font-size: 12.5px;
      line-height: 1.45;
      text-align: center;
      pointer-events: none;
      animation: dt-pop-in .16s ease-out both;
    }
    .dt-sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
    @keyframes dt-pop-in { from { opacity: 0; transform: translateY(4px) scale(.985); } to { opacity: 1; transform: translateY(0) scale(1); } }
    @keyframes dt-panel-in { from { opacity: 0; transform: translateY(7px) scale(.985); } to { opacity: 1; transform: translateY(0) scale(1); } }
    @keyframes dt-shimmer { 0% { background-position: 100% 0; } 100% { background-position: 0 0; } }
    @media (prefers-reduced-motion: reduce) {
      .dt-layer *, .dt-layer *::before, .dt-layer *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }
    }
  `;

  let host = null;
  let shadow = null;
  let els = null;
  let prefs = DS.sanitizePrefs({});
  let hasApiKey = false;
  let prefsLoaded = false;
  let prefsRefreshSeq = 0;
  let triggerVisible = false;
  let pendingSelection = null;
  let selectionTimer = null;
  let lastPointer = { x: 0, y: 0 };

  let panelOpen = false;
  let panelText = '';
  let panelAnchor = null;
  let panelPinned = false;
  let panelState = 'idle';
  let panelResult = '';
  let panelPort = null;
  let panelSeq = 0;
  let panelError = null;
  let dragState = null;
  let toastTimer = null;
  let copyResetTimer = null;

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), Math.max(min, max));
  }

  function isInsideHost(event) {
    if (!host) return false;
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
    if (path.indexOf(host) !== -1) return true;
    const target = event.target;
    return target === host || (target instanceof Node && host.contains(target));
  }

  async function refreshPrefs() {
    const seq = ++prefsRefreshSeq;
    try {
      const data = await DS.loadPrefs();
      // Rapid option changes can overlap. Never let an older read win over
      // a newer snapshot or over a preference changed from the panel itself.
      if (seq !== prefsRefreshSeq) return;
      prefs = data.prefs;
      hasApiKey = data.hasApiKey;
      prefsLoaded = true;
      if (panelOpen && els) {
        els.sourceSelect.value = prefs.sourceLang;
        els.targetSelect.value = prefs.targetLang;
        updatePanelMeta();
      }
    } catch (_error) {
      if (seq === prefsRefreshSeq) prefsLoaded = true;
    }
  }

  function persistPrefs(patch) {
    prefsRefreshSeq += 1;
    prefs = DS.sanitizePrefs(Object.assign({}, prefs, patch));
    try {
      chrome.storage.local.set(patch).catch(function () {});
    } catch (_error) {
      // The local copy still works for this page.
    }
    updatePanelMeta();
  }

  function createUI() {
    if (host) return;

    host = document.createElement(HOST_TAG);
    host.setAttribute('data-deepseek-translate', 'root');
    const importantStyles = {
      all: 'initial',
      position: 'fixed',
      inset: '0',
      'z-index': '2147483647',
      'pointer-events': 'none',
      display: 'block'
    };
    Object.keys(importantStyles).forEach(function (key) {
      host.style.setProperty(key, importantStyles[key], 'important');
    });

    shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = STYLE_TEXT;
    const layer = document.createElement('div');
    layer.className = 'dt-layer';
    layer.innerHTML = PANEL_TEMPLATE;
    shadow.append(style, layer);

    const $ = function (selector) { return shadow.querySelector(selector); };
    els = {
      layer: layer,
      trigger: $('#dt-trigger'),
      panel: $('#dt-panel'),
      head: $('#dt-drag-handle'),
      modelPill: $('#dt-model-pill'),
      close: $('[data-panel-action="close"]'),
      sourceSelect: $('#dt-source'),
      targetSelect: $('#dt-target'),
      swap: $('[data-panel-action="swap"]'),
      sourceText: $('#dt-source-text'),
      charCount: $('#dt-char-count'),
      result: $('#dt-result'),
      resultBody: $('#dt-result-body'),
      resultActions: $('#dt-result-actions'),
      footMeta: $('#dt-foot-meta'),
      copyBtn: $('#dt-copy-btn'),
      retryBtn: $('#dt-retry-btn'),
      copyLabel: $('#dt-copy-btn span'),
      toast: $('#dt-toast')
    };

    populateLanguageSelect(els.sourceSelect, DS.SOURCE_LANGUAGES);
    populateLanguageSelect(els.targetSelect, DS.TARGET_LANGUAGES);
    bindUI();
    document.documentElement.appendChild(host);
  }

  function populateLanguageSelect(select, languages) {
    const fragment = document.createDocumentFragment();
    languages.forEach(function (language) {
      const option = document.createElement('option');
      option.value = language.value;
      option.textContent = DS.optionText(language);
      fragment.appendChild(option);
    });
    select.replaceChildren(fragment);
  }

  function bindUI() {
    const panelActionTypes = ['mousedown', 'mouseup', 'click', 'pointerdown', 'pointerup', 'keydown', 'keyup', 'input', 'change', 'contextmenu'];
    panelActionTypes.forEach(function (type) {
      host.addEventListener(type, function (event) { event.stopPropagation(); });
    });

    els.trigger.addEventListener('mousedown', function (event) {
      event.preventDefault();
      event.stopPropagation();
    });
    els.trigger.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      if (!pendingSelection) return;
      const selection = pendingSelection;
      hideTrigger();
      openPanel(selection.text, selection.panelAnchor);
    });

    els.panel.addEventListener('click', function (event) {
      const actionEl = event.target && event.target.closest ? event.target.closest('[data-panel-action]') : null;
      if (!actionEl) return;
      handlePanelAction(actionEl.getAttribute('data-panel-action'));
    });

    els.sourceSelect.addEventListener('change', onLanguageChanged);
    els.targetSelect.addEventListener('change', onLanguageChanged);

    els.panel.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') return;
      if (event.target && event.target.tagName === 'SELECT') return;
      event.preventDefault();
      event.stopPropagation();
      closePanel();
      hideTrigger();
    });

    els.head.addEventListener('pointerdown', startDragging);
    els.head.addEventListener('pointermove', moveDragging);
    els.head.addEventListener('pointerup', stopDragging);
    els.head.addEventListener('pointercancel', stopDragging);
    els.head.addEventListener('lostpointercapture', function () {
      dragState = null;
      if (els && els.panel) els.panel.classList.remove('dt-dragging');
    });
  }

  function handlePanelAction(action) {
    if (action === 'close') {
      closePanel();
    } else if (action === 'swap') {
      const next = DS.swapLanguagePair(els.sourceSelect.value, els.targetSelect.value, panelText);
      els.sourceSelect.value = next.sourceLang;
      els.targetSelect.value = next.targetLang;
      persistPrefs(next);
      startPanelTranslation();
    } else if (action === 'copy') {
      copyPanelResult();
    } else if (action === 'retry') {
      if (panelState !== 'loading' && panelState !== 'streaming') startPanelTranslation();
    } else if (action === 'config') {
      openOptionsPage();
    }
  }

  function onLanguageChanged() {
    const patch = {
      sourceLang: els.sourceSelect.value,
      targetLang: els.targetSelect.value
    };
    persistPrefs(patch);
    startPanelTranslation();
  }

  function metaText() {
    const style = DS.getStyle(prefs.style);
    const pieces = [prefs.polish ? 'AI 精翻' : '标准翻译', style.label];
    if (prefs.model === 'deepseek-reasoner') pieces.push('深度思考');
    return pieces.join(' · ');
  }

  function updatePanelMeta() {
    if (!els) return;
    const model = DS.getModel(prefs.model);
    els.modelPill.textContent = prefs.model;
    els.modelPill.title = model.label + ' · ' + model.hint;
    if (panelState !== 'error' && panelState !== 'idle') els.footMeta.textContent = metaText();
  }

  function applyPrefsToPanel() {
    els.sourceSelect.value = prefs.sourceLang;
    els.targetSelect.value = prefs.targetLang;
    updatePanelMeta();
  }

  function showTrigger(selection) {
    createUI();
    pendingSelection = selection;
    els.trigger.hidden = false;
    triggerVisible = true;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = els.trigger.offsetWidth || 148;
    const height = els.trigger.offsetHeight || 38;
    const anchor = selection.triggerAnchor;
    let left = anchor.right - width + 10;
    let top = anchor.bottom + 8;
    if (top + height > vh - 8) top = anchor.top - height - 8;
    left = clamp(left, 8, vw - width - 8);
    top = clamp(top, 8, vh - height - 8);
    els.trigger.style.left = Math.round(left) + 'px';
    els.trigger.style.top = Math.round(top) + 'px';
  }

  function hideTrigger() {
    triggerVisible = false;
    if (els && els.trigger) els.trigger.hidden = true;
  }

  function showToast(message) {
    createUI();
    els.toast.textContent = message;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      if (els && els.toast) els.toast.hidden = true;
    }, 2600);
  }

  function getPointerSnapshot(event) {
    let x = null;
    let y = null;
    const isPointerEvent = event && typeof event.clientX === 'number' && typeof event.clientY === 'number' &&
      ['mouseup', 'mousedown', 'click', 'contextmenu'].indexOf(event.type) !== -1;
    if (isPointerEvent && (event.clientX !== 0 || event.clientY !== 0)) {
      x = event.clientX;
      y = event.clientY;
    } else if (lastPointer.x || lastPointer.y) {
      x = lastPointer.x;
      y = lastPointer.y;
    }
    if (x === null || y === null) {
      let target = event && event.target;
      if (target && target.nodeType !== 1) target = target.parentElement;
      if (target && typeof target.getBoundingClientRect === 'function') {
        const rect = target.getBoundingClientRect();
        x = rect.left + Math.min(rect.width * 0.7, 180);
        y = rect.top + Math.min(rect.height * 0.5, 28);
      } else {
        x = window.innerWidth / 2;
        y = Math.min(window.innerHeight * 0.3, 220);
      }
    }
    return {
      x: clamp(x, 8, Math.max(8, window.innerWidth - 8)),
      y: clamp(y, 8, Math.max(8, window.innerHeight - 8))
    };
  }

  function pointerAnchor(point) {
    return { left: point.x, right: point.x, top: point.y, bottom: point.y };
  }

  function getInputSelectionInfo(event, point) {
    const target = event && event.target;
    if (!target || target.nodeType !== 1) return null;
    const tag = target.tagName;
    const type = String(target.getAttribute('type') || 'text').toLowerCase();
    const eligible = tag === 'TEXTAREA' || (tag === 'INPUT' && ['text', 'search', 'url', 'tel'].indexOf(type) !== -1);
    if (!eligible) return null;
    let start;
    let end;
    try {
      start = target.selectionStart;
      end = target.selectionEnd;
    } catch (_error) {
      return null;
    }
    if (start === null || end === null || start === end) return null;
    const text = target.value.slice(Math.min(start, end), Math.max(start, end)).trim();
    if (!text) return null;
    const anchor = pointerAnchor(point);
    return { text: text, triggerAnchor: anchor, panelAnchor: anchor };
  }

  function getWindowSelectionInfo(point) {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return null;
    const range = selection.getRangeAt(0);
    let text = '';
    try {
      text = selection.toString();
    } catch (_error) {
      return null;
    }
    const cleaned = text.trim();
    if (!cleaned) return null;

    const ancestor = range.commonAncestorContainer;
    const ancestorElement = ancestor && ancestor.nodeType === 1 ? ancestor : ancestor && ancestor.parentElement;
    if (ancestorElement && host && (ancestorElement === host || host.contains(ancestorElement))) return null;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const full = range.getBoundingClientRect();
    let rects = Array.from(range.getClientRects()).filter(function (rect) {
      return rect.width > 0 && rect.height > 0;
    });
    if (!rects.length && full.width > 0 && full.height > 0) rects = [full];

    const visible = rects.filter(function (rect) {
      return rect.bottom >= 0 && rect.top <= vh && rect.right >= 0 && rect.left <= vw;
    });
    let triggerAnchor = null;
    if (visible.length) {
      const last = visible[visible.length - 1];
      triggerAnchor = { left: last.left, right: last.right, top: last.top, bottom: last.bottom };
    }

    const anchorNearPointer = !visible.length || full.height > vh * 0.45 || full.width > vw * 0.92 || full.width === 0 || full.height === 0;
    const panelAnchor = anchorNearPointer
      ? pointerAnchor(point)
      : {
          left: clamp(full.left, 0, vw),
          right: clamp(full.right, 0, vw),
          top: clamp(full.top, 0, vh),
          bottom: clamp(full.bottom, 0, vh)
        };

    return { text: cleaned, triggerAnchor: triggerAnchor, panelAnchor: panelAnchor };
  }

  function readCurrentSelection(event) {
    const point = getPointerSnapshot(event);
    return getInputSelectionInfo(event, point) || getWindowSelectionInfo(point);
  }

  function processSelection(event) {
    if (!prefsLoaded || !event) return;
    const info = readCurrentSelection(event);
    if (!info) {
      if (!panelOpen) {
        pendingSelection = null;
        hideTrigger();
      }
      return;
    }

    pendingSelection = info;
    if (prefs.autoTranslate) {
      if (panelOpen && panelText === info.text) return;
      hideTrigger();
      openPanel(info.text, info.panelAnchor);
    } else if (prefs.showTrigger && info.triggerAnchor) {
      showTrigger(info);
    } else {
      hideTrigger();
    }
  }

  function scheduleSelection(event, delay) {
    clearTimeout(selectionTimer);
    const snapshot = {
      type: event.type,
      target: event.target,
      clientX: event.clientX,
      clientY: event.clientY
    };
    selectionTimer = setTimeout(function () { processSelection(snapshot); }, delay);
  }

  function onMouseDown(event) {
    if (isInsideHost(event)) return;
    if (typeof event.clientX === 'number' && (event.clientX !== 0 || event.clientY !== 0)) {
      lastPointer = { x: event.clientX, y: event.clientY };
    }
    clearTimeout(selectionTimer);
    if (panelOpen) closePanel();
    hideTrigger();
    pendingSelection = null;
  }

  function onMouseUp(event) {
    if (isInsideHost(event)) return;
    if (event.button !== 0) return;
    if (typeof event.clientX === 'number' && (event.clientX !== 0 || event.clientY !== 0)) {
      lastPointer = { x: event.clientX, y: event.clientY };
    }
    scheduleSelection(event, 24);
  }

  function onKeyUp(event) {
    if (isInsideHost(event)) return;
    const key = event.key;
    const navigationKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'];
    const shiftSelection = event.shiftKey && navigationKeys.indexOf(key) !== -1;
    const selectAll = (event.ctrlKey || event.metaKey) && !event.altKey && String(key).toLowerCase() === 'a';
    if (shiftSelection) scheduleSelection(event, 230);
    else if (selectAll) scheduleSelection(event, 40);
  }

  function onKeyDown(event) {
    const isAltA = event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey &&
      (event.code === 'KeyA' || String(event.key).toLowerCase() === 'a' || event.key === 'å');

    if (isAltA) {
      event.preventDefault();
      event.stopPropagation();
      if (typeof event.stopImmediatePropagation === 'function') event.stopImmediatePropagation();
      if (isInsideHost(event)) return;
      if (typeof event.clientX === 'number' && (event.clientX !== 0 || event.clientY !== 0)) {
        lastPointer = { x: event.clientX, y: event.clientY };
      }
      const info = readCurrentSelection({ type: 'keydown', target: event.target, clientX: event.clientX, clientY: event.clientY });
      if (!info) {
        showToast('先选中要翻译的文字，再按 Alt + A');
        return;
      }
      hideTrigger();
      pendingSelection = info;
      openPanel(info.text, info.panelAnchor);
      return;
    }

    if (event.key === 'Escape' && panelOpen && !isInsideHost(event)) {
      closePanel();
      hideTrigger();
    }
  }

  function onScroll(event) {
    if (host && event.target instanceof Node && (event.target === host || host.contains(event.target))) return;
    hideTrigger();
  }

  function onResize() {
    hideTrigger();
    if (panelOpen) positionPanel();
  }

  function positionPanel() {
    if (!panelOpen || !els || els.panel.hidden) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = els.panel.offsetWidth;
    const height = els.panel.offsetHeight;
    const margin = 12;
    const gap = 12;

    if (panelPinned) {
      const currentLeft = parseFloat(els.panel.style.left);
      const currentTop = parseFloat(els.panel.style.top);
      els.panel.style.left = Math.round(clamp(Number.isFinite(currentLeft) ? currentLeft : margin, margin, Math.max(margin, vw - width - margin))) + 'px';
      els.panel.style.top = Math.round(clamp(Number.isFinite(currentTop) ? currentTop : margin, margin, Math.max(margin, vh - height - margin))) + 'px';
      return;
    }

    const anchor = panelAnchor || pointerAnchor(lastPointer);
    let left = clamp(anchor.left, margin, Math.max(margin, vw - width - margin));
    let top = anchor.bottom + gap;

    if (top + height > vh - margin) top = anchor.top - height - gap;
    if (top < margin) {
      top = clamp(anchor.top, margin, Math.max(margin, vh - height - margin));
      let sideLeft = anchor.right + gap;
      if (sideLeft + width > vw - margin) sideLeft = anchor.left - width - gap;
      if (sideLeft < margin) sideLeft = Math.round((vw - width) / 2);
      left = clamp(sideLeft, margin, Math.max(margin, vw - width - margin));
    }

    els.panel.style.left = Math.round(left) + 'px';
    els.panel.style.top = Math.round(top) + 'px';
  }

  function openPanel(text, anchor) {
    createUI();
    const cleanText = String(text || '').trim();
    if (!cleanText) return;
    if (panelOpen) abortPanelRequest();
    else {
      dragState = null;
      els.panel.classList.remove('dt-dragging');
    }

    panelOpen = true;
    panelPinned = false;
    panelText = cleanText;
    panelAnchor = anchor || pointerAnchor(getPointerSnapshot(null));
    panelState = 'idle';
    panelResult = '';
    panelError = null;
    hideTrigger();
    applyPrefsToPanel();
    els.sourceText.textContent = panelText;
    els.sourceText.setAttribute('dir', 'auto');
    els.sourceText.scrollTop = 0;
    els.charCount.textContent = panelText.length + ' 字符';
    els.resultBody.setAttribute('dir', 'auto');
    els.copyLabel.textContent = '复制译文';
    els.panel.hidden = false;
    els.panel.style.left = '12px';
    els.panel.style.top = '12px';
    updatePanelMeta();

    try {
      els.panel.focus({ preventScroll: true });
    } catch (_error) {
      els.panel.focus();
    }

    startPanelTranslation();
  }

  function closePanel() {
    if (!panelOpen) return;
    abortPanelRequest();
    panelOpen = false;
    panelState = 'idle';
    panelPinned = false;
    panelError = null;
    dragState = null;
    if (els) {
      els.panel.hidden = true;
      els.panel.classList.remove('dt-dragging');
      if (shadow.activeElement) {
        try { shadow.activeElement.blur(); } catch (_error) {}
      }
    }
  }

  function abortPanelRequest() {
    panelSeq += 1;
    const port = panelPort;
    panelPort = null;
    if (port) {
      try { port.disconnect(); } catch (_error) {}
    }
  }

  function startPanelTranslation() {
    if (!panelOpen) return;
    abortPanelRequest();
    const seq = panelSeq;

    if (panelText.length > MAX_TEXT_LENGTH) {
      panelState = 'error';
      panelError = {
        code: 'too_long',
        message: '这段文字有 ' + panelText.length + ' 个字符，单次最多翻译 ' + MAX_TEXT_LENGTH + ' 个字符。请缩短选区后重试。'
      };
      renderPanelError(panelError);
      positionPanel();
      return;
    }

    let port;
    try {
      port = chrome.runtime.connect({ name: 'ds-translate' });
    } catch (_error) {
      panelState = 'error';
      panelError = { code: 'disconnected', message: '扩展已更新或重新加载，请刷新页面后再试。' };
      renderPanelError(panelError);
      positionPanel();
      return;
    }

    panelPort = port;
    panelState = 'loading';
    panelResult = '';
    panelError = null;
    renderPanelLoading(prefs.model === 'deepseek-reasoner' ? 'DeepSeek 正在深度思考…' : 'DeepSeek 正在翻译…');
    positionPanel();

    let translated = '';
    let gotDelta = false;

    port.onMessage.addListener(function (message) {
      if (seq !== panelSeq) return;
      if (!message || typeof message !== 'object') return;

      if (message.type === 'STATUS') {
        if (!gotDelta && panelState === 'loading') setLoadingLabel('DeepSeek 正在深度思考…');
        return;
      }

      if (message.type === 'DELTA' && typeof message.delta === 'string') {
        if (!gotDelta) {
          gotDelta = true;
          panelState = 'streaming';
        }
        translated += message.delta;
        panelResult = translated;
        renderPanelStreaming(translated);
        return;
      }

      if (message.type === 'DONE') {
        panelState = 'done';
        panelResult = translated;
        panelPort = null;
        renderPanelDone(translated, Boolean(message.truncated));
        positionPanel();
        try { port.disconnect(); } catch (_error) {}
        return;
      }

      if (message.type === 'ERROR') {
        panelState = 'error';
        panelPort = null;
        panelError = message.error && typeof message.error === 'object'
          ? message.error
          : { code: 'unknown', message: '翻译没有完成，请重试。' };
        panelResult = '';
        renderPanelError(panelError);
        positionPanel();
        try { port.disconnect(); } catch (_error) {}
      }
    });

    port.onDisconnect.addListener(function () {
      void chrome.runtime.lastError;
      if (seq !== panelSeq || panelState !== 'loading') return;
      panelState = 'error';
      panelPort = null;
      panelResult = '';
      panelError = { code: 'disconnected', message: '与扩展的连接中断，请重试。' };
      renderPanelError(panelError);
      positionPanel();
    });

    try {
      port.postMessage({
        type: 'START',
        text: panelText,
        prefs: {
          model: prefs.model,
          sourceLang: prefs.sourceLang,
          targetLang: prefs.targetLang,
          style: prefs.style,
          polish: prefs.polish
        }
      });
    } catch (_error) {
      if (seq !== panelSeq) return;
      panelState = 'error';
      panelPort = null;
      panelError = { code: 'disconnected', message: '扩展已更新或重新加载，请刷新页面后再试。' };
      renderPanelError(panelError);
      positionPanel();
    }
  }

  function renderPanelLoading(label) {
    els.result.dataset.state = 'loading';
    els.resultBody.className = 'dt-result-body';
    els.resultBody.setAttribute('aria-busy', 'true');
    els.resultBody.removeAttribute('dir');

    const skeleton = document.createElement('div');
    skeleton.className = 'dt-skeleton';
    skeleton.setAttribute('aria-hidden', 'true');
    ['92%', '74%', '54%'].forEach(function (width) {
      const line = document.createElement('span');
      line.style.width = width;
      skeleton.appendChild(line);
    });
    const loadingLabel = document.createElement('div');
    loadingLabel.className = 'dt-loading-label';
    loadingLabel.textContent = label;
    els.resultBody.replaceChildren(skeleton, loadingLabel);
    els.resultActions.replaceChildren();
    els.resultActions.hidden = true;
    els.copyBtn.disabled = true;
    els.retryBtn.disabled = true;
    els.copyLabel.textContent = '复制译文';
    els.footMeta.textContent = metaText();
  }

  function setLoadingLabel(label) {
    if (!els) return;
    const loadingLabel = els.resultBody.querySelector('.dt-loading-label');
    if (loadingLabel) loadingLabel.textContent = label;
  }

  function renderPanelStreaming(text) {
    els.result.dataset.state = 'streaming';
    els.resultBody.className = 'dt-result-body';
    els.resultBody.setAttribute('aria-busy', 'true');
    els.resultBody.setAttribute('dir', 'auto');
    els.resultBody.textContent = text;
    els.resultBody.scrollTop = els.resultBody.scrollHeight;
    els.copyBtn.disabled = true;
    els.retryBtn.disabled = true;
    els.footMeta.textContent = metaText();
  }

  function renderPanelDone(text, truncated) {
    els.result.dataset.state = 'done';
    els.resultBody.className = 'dt-result-body';
    els.resultBody.setAttribute('aria-busy', 'false');
    els.resultBody.setAttribute('dir', 'auto');
    els.resultBody.textContent = text;
    if (truncated) {
      const note = document.createElement('div');
      note.className = 'dt-truncated-note';
      note.textContent = '译文达到长度上限，可能未翻译完整，请分段翻译。';
      els.resultBody.appendChild(note);
    }
    els.resultBody.scrollTop = 0;
    els.resultActions.replaceChildren();
    els.resultActions.hidden = true;
    els.copyBtn.disabled = false;
    els.retryBtn.disabled = false;
    els.footMeta.textContent = metaText();
    els.copyLabel.textContent = '复制译文';
  }

  function renderPanelError(error) {
    const message = error && error.message ? error.message : '翻译没有完成，请重试。';
    const code = error && error.code ? error.code : 'unknown';
    els.result.dataset.state = 'error';
    els.resultBody.className = 'dt-result-body dt-error-body';
    els.resultBody.setAttribute('aria-busy', 'false');
    els.resultBody.removeAttribute('dir');

    const title = document.createElement('div');
    title.className = 'dt-error-title';
    title.textContent = '翻译没有完成';
    const description = document.createElement('p');
    description.className = 'dt-error-message';
    description.textContent = message;
    els.resultBody.replaceChildren(title, description);

    els.resultActions.replaceChildren();
    if (code === 'missing_key' || code === 'invalid_key' || code === 'forbidden') {
      const configButton = document.createElement('button');
      configButton.type = 'button';
      configButton.className = 'dt-config-btn';
      configButton.setAttribute('data-panel-action', 'config');
      configButton.textContent = '去配置 API Key';
      els.resultActions.appendChild(configButton);
      els.resultActions.hidden = false;
    } else {
      els.resultActions.hidden = true;
    }

    els.copyBtn.disabled = true;
    els.retryBtn.disabled = false;
    els.footMeta.textContent = '翻译未完成';
  }

  function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;';
    (document.body || document.documentElement).appendChild(textarea);
    textarea.focus();
    textarea.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_error) { ok = false; }
    textarea.remove();
    if (panelOpen && els) {
      try { els.panel.focus({ preventScroll: true }); } catch (_error) {}
    }
    return ok;
  }

  async function copyToClipboard(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_error) {
      // Fall through to execCommand for pages without Clipboard API permission.
    }
    return fallbackCopy(text);
  }

  async function copyPanelResult() {
    if (panelState !== 'done' || !panelResult) return;
    const ok = await copyToClipboard(panelResult);
    if (!ok) {
      showToast('复制失败，请手动选中译文后复制');
      return;
    }
    if (els) {
      els.copyLabel.textContent = COPY_SUCCESS_LABEL;
      clearTimeout(copyResetTimer);
      copyResetTimer = setTimeout(function () {
        if (els) els.copyLabel.textContent = '复制译文';
      }, 1600);
    }
  }

  function openOptionsPage() {
    try {
      chrome.runtime.sendMessage({ type: 'OPEN_OPTIONS' }, function () {
        void chrome.runtime.lastError;
      });
    } catch (_error) {
      showToast('无法打开设置页，请在扩展菜单中点击“选项”。');
    }
  }

  function startDragging(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (event.target && event.target.closest && event.target.closest('button, select, a, input, textarea')) return;
    const panelRect = els.panel.getBoundingClientRect();
    dragState = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      left: parseFloat(els.panel.style.left) || panelRect.left,
      top: parseFloat(els.panel.style.top) || panelRect.top,
      moved: false
    };
    try { els.head.setPointerCapture(event.pointerId); } catch (_error) {}
    event.preventDefault();
  }

  function moveDragging(event) {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    const dx = event.clientX - dragState.startX;
    const dy = event.clientY - dragState.startY;
    if (!dragState.moved && Math.abs(dx) + Math.abs(dy) < 2) return;
    dragState.moved = true;
    panelPinned = true;
    els.panel.classList.add('dt-dragging');
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = els.panel.offsetWidth;
    const height = els.panel.offsetHeight;
    const left = clamp(dragState.left + dx, 8, Math.max(8, vw - width - 8));
    const top = clamp(dragState.top + dy, 8, Math.max(8, vh - height - 8));
    els.panel.style.left = Math.round(left) + 'px';
    els.panel.style.top = Math.round(top) + 'px';
    event.preventDefault();
  }

  function stopDragging(event) {
    if (!dragState) return;
    if (event && (event.pointerId !== dragState.pointerId)) return;
    const pointerId = dragState.pointerId;
    dragState = null;
    els.panel.classList.remove('dt-dragging');
    try { els.head.releasePointerCapture(pointerId); } catch (_error) {}
  }

  function handleExternalSelection(text) {
    if (!prefsLoaded) return;
    const clean = String(text || '').trim();
    if (!clean) return;
    const point = getPointerSnapshot(null);
    const selection = getWindowSelectionInfo(point);
    const anchor = selection ? selection.panelAnchor : pointerAnchor(point);
    hideTrigger();
    pendingSelection = null;
    openPanel(clean, anchor);
  }

  chrome.storage.onChanged.addListener(function (changes, areaName) {
    if (areaName !== 'local') return;
    const relevant = DS.PREF_KEYS.concat('apiKey').some(function (key) {
      return Object.prototype.hasOwnProperty.call(changes, key);
    });
    if (relevant) refreshPrefs();
  });

  chrome.runtime.onMessage.addListener(function (message, _sender, sendResponse) {
    if (!message || message.type !== 'TRANSLATE_SELECTION') return;
    handleExternalSelection(message.text);
    sendResponse({ ok: true });
  });

  window.addEventListener('mousedown', onMouseDown, true);
  window.addEventListener('mouseup', onMouseUp, true);
  window.addEventListener('keyup', onKeyUp, true);
  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('scroll', onScroll, true);
  window.addEventListener('resize', onResize, { passive: true });

  refreshPrefs();
})();
