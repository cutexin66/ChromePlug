(function () {
  'use strict';

  const DS = globalThis.DSTranslate;
  const $ = function (id) { return document.getElementById(id); };
  const EXAMPLE_TEXT = 'Small steps every day add up to big changes. Start where you are, use what you have, and keep moving forward.';
  const MAX_LENGTH = DS.LIMITS.maxTextLength;

  const ui = {
    openOptions: $('openOptions'),
    keyBanner: $('keyBanner'),
    keyBannerBtn: $('keyBannerBtn'),
    sourceLang: $('sourceLang'),
    targetLang: $('targetLang'),
    swapBtn: $('swapBtn'),
    modelHint: $('modelHint'),
    styleSelect: $('styleSelect'),
    polishToggle: $('polishToggle'),
    textInput: $('textInput'),
    charCount: $('charCount'),
    translateBtn: $('translateBtn'),
    translateLabel: $('translateLabel'),
    resultCard: $('resultCard'),
    resultModel: $('resultModel'),
    resultBody: $('resultBody'),
    resultActions: $('resultActions'),
    resultConfigBtn: $('resultConfigBtn'),
    copyResult: $('copyResult'),
    copyLabel: $('copyLabel'),
    textTile: $('textTile'),
    exampleTile: $('exampleTile'),
    autoTile: $('autoTile'),
    autoState: $('autoState'),
    moreTile: $('moreTile'),
    toast: $('popupToast')
  };

  let prefs = DS.sanitizePrefs({});
  let hasApiKey = false;
  let loaded = false;
  let port = null;
  let seq = 0;
  let state = 'idle';
  let resultText = '';
  let toastTimer = null;
  let copyLabelTimer = null;
  let copyTimer = null;

  function fillSelect(select, options) {
    const fragment = document.createDocumentFragment();
    options.forEach(function (option) {
      const node = document.createElement('option');
      node.value = option.value;
      node.textContent = option.label;
      fragment.appendChild(node);
    });
    select.replaceChildren(fragment);
  }

  fillSelect(ui.sourceLang, DS.SOURCE_LANGUAGES.map(function (language) {
    return { value: language.value, label: DS.optionText(language) };
  }));
  fillSelect(ui.targetLang, DS.TARGET_LANGUAGES.map(function (language) {
    return { value: language.value, label: DS.optionText(language) };
  }));
  fillSelect(ui.styleSelect, DS.STYLES.map(function (style) {
    return { value: style.value, label: style.label };
  }));

  function applyPrefs() {
    ui.sourceLang.value = prefs.sourceLang;
    ui.targetLang.value = prefs.targetLang;
    ui.styleSelect.value = prefs.style;
    ui.polishToggle.setAttribute('aria-checked', String(prefs.polish));
    ui.modelHint.textContent = prefs.model;
    ui.modelHint.title = DS.getModel(prefs.model).label + ' · ' + DS.getModel(prefs.model).hint;
    ui.autoTile.setAttribute('aria-pressed', String(prefs.autoTranslate));
    ui.autoState.textContent = prefs.autoTranslate ? '开' : '关';
    ui.keyBanner.hidden = hasApiKey;
  }

  function updateKeyState(hasKey) {
    hasApiKey = Boolean(hasKey);
    ui.keyBanner.hidden = hasApiKey;
  }

  function savePrefs(patch) {
    prefs = DS.sanitizePrefs(Object.assign({}, prefs, patch));
    try {
      chrome.storage.local.set(patch).catch(function () {});
    } catch (_error) {
      // The popup still uses the in-memory value.
    }
    applyPrefs();
  }

  function showToast(message) {
    ui.toast.textContent = message;
    ui.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { ui.toast.hidden = true; }, 2400);
  }

  function updateCounter() {
    const count = ui.textInput.value.length;
    ui.charCount.textContent = count + ' / ' + MAX_LENGTH;
    ui.charCount.classList.toggle('near-limit', count > MAX_LENGTH * 0.9);
  }

  function setButtonLoading(loading, label) {
    ui.translateBtn.classList.toggle('is-loading', loading);
    ui.translateBtn.setAttribute('aria-busy', String(loading));
    ui.translateLabel.textContent = label;
    ui.translateBtn.title = loading ? '点击停止生成' : '翻译输入的文字（Alt+A）';
  }

  function resetCopyLabel() {
    clearTimeout(copyLabelTimer);
    ui.copyLabel.textContent = '复制';
  }

  function hideResult() {
    state = 'idle';
    resultText = '';
    ui.resultCard.hidden = true;
    ui.resultActions.hidden = true;
    ui.copyResult.disabled = true;
    ui.resultModel.textContent = '';
    ui.resultModel.dataset.state = '';
    ui.resultBody.className = 'result-body';
    ui.resultBody.replaceChildren();
    resetCopyLabel();
    setButtonLoading(false, '翻译');
  }

  function abortCurrent() {
    seq += 1;
    const oldPort = port;
    port = null;
    if (oldPort) {
      try { oldPort.disconnect(); } catch (_error) {}
    }
  }

  function clearStaleResult() {
    if (state !== 'idle' || !ui.resultCard.hidden) {
      abortCurrent();
      hideResult();
    }
  }

  function renderLoading(label) {
    state = 'loading';
    resultText = '';
    ui.resultCard.hidden = false;
    ui.resultModel.textContent = prefs.model;
    ui.resultModel.dataset.state = 'loading';
    ui.resultActions.hidden = true;
    ui.copyResult.disabled = true;
    resetCopyLabel();
    ui.resultBody.className = 'result-body';
    ui.resultBody.setAttribute('aria-busy', 'true');
    ui.resultBody.setAttribute('dir', 'auto');

    const skeleton = document.createElement('div');
    skeleton.className = 'skeleton';
    skeleton.setAttribute('aria-hidden', 'true');
    ['94%', '78%', '56%'].forEach(function (width) {
      const line = document.createElement('span');
      line.style.width = width;
      skeleton.appendChild(line);
    });
    const loadingLabel = document.createElement('div');
    loadingLabel.className = 'loading-label';
    loadingLabel.textContent = label;
    ui.resultBody.replaceChildren(skeleton, loadingLabel);
  }

  function renderStreaming() {
    state = 'streaming';
    ui.resultModel.textContent = prefs.model;
    ui.resultModel.dataset.state = 'streaming';
    ui.resultBody.className = 'result-body';
    ui.resultBody.setAttribute('aria-busy', 'true');
    ui.resultBody.setAttribute('dir', 'auto');
    ui.resultBody.textContent = resultText;
    ui.resultBody.scrollTop = ui.resultBody.scrollHeight;
  }

  function renderDone(truncated) {
    state = 'done';
    ui.resultModel.textContent = prefs.model;
    ui.resultModel.dataset.state = 'done';
    ui.resultBody.className = 'result-body';
    ui.resultBody.setAttribute('aria-busy', 'false');
    ui.resultBody.setAttribute('dir', 'auto');
    ui.resultBody.textContent = resultText;
    ui.resultBody.scrollTop = 0;
    if (truncated) {
      const note = document.createElement('div');
      note.className = 'truncated-note';
      note.textContent = '译文达到长度上限，可能未翻译完整，请分段翻译。';
      ui.resultBody.appendChild(note);
    }
    ui.copyResult.disabled = false;
    resetCopyLabel();
  }

  function renderError(error) {
    state = 'error';
    resultText = '';
    const message = error && error.message ? error.message : '翻译没有完成，请重试。';
    const code = error && error.code ? error.code : 'unknown';
    ui.resultCard.hidden = false;
    ui.resultModel.textContent = '翻译未完成';
    ui.resultModel.dataset.state = 'error';
    ui.resultBody.className = 'result-body result-error-body';
    ui.resultBody.setAttribute('aria-busy', 'false');
    ui.resultBody.removeAttribute('dir');

    const title = document.createElement('div');
    title.className = 'result-error-title';
    title.textContent = '翻译没有完成';
    const description = document.createElement('p');
    description.className = 'result-error-message';
    description.textContent = message;
    ui.resultBody.replaceChildren(title, description);

    const showConfig = code === 'missing_key' || code === 'invalid_key' || code === 'forbidden';
    ui.resultActions.hidden = !showConfig;
    ui.copyResult.disabled = true;
    resetCopyLabel();
    if (code === 'missing_key' || code === 'invalid_key') updateKeyState(false);
  }

  function handleMessage(mySeq, message) {
    if (mySeq !== seq) return;
    if (!message || typeof message !== 'object') return;

    if (message.type === 'STATUS') {
      if (state === 'loading') {
        const label = ui.resultBody.querySelector('.loading-label');
        if (label) label.textContent = 'DeepSeek 正在深度思考…';
      }
      return;
    }

    if (message.type === 'DELTA' && typeof message.delta === 'string') {
      if (state === 'loading') state = 'streaming';
      resultText += message.delta;
      renderStreaming();
      return;
    }

    if (message.type === 'DONE') {
      const activePort = port;
      port = null;
      if (!resultText) {
        renderError({ code: 'empty_response', message: 'DeepSeek 没有返回译文，请重试。' });
      } else {
        renderDone(Boolean(message.truncated));
      }
      setButtonLoading(false, '翻译');
      if (activePort) {
        try { activePort.disconnect(); } catch (_error) {}
      }
      return;
    }

    if (message.type === 'ERROR') {
      const activePort = port;
      port = null;
      renderError(message.error);
      setButtonLoading(false, '翻译');
      if (activePort) {
        try { activePort.disconnect(); } catch (_error) {}
      }
    }
  }

  function startTranslate() {
    if (!loaded) return;
    const text = ui.textInput.value.trim();
    if (!text) {
      showToast('先输入或粘贴要翻译的文字');
      ui.textInput.focus();
      return;
    }
    if (text.length > MAX_LENGTH) {
      showToast('单次最多翻译 ' + MAX_LENGTH + ' 个字符');
      return;
    }

    abortCurrent();
    const mySeq = seq;
    state = 'loading';
    resultText = '';
    renderLoading(prefs.model === 'deepseek-reasoner' ? 'DeepSeek 正在深度思考…' : 'DeepSeek 正在翻译…');
    setButtonLoading(true, '停止翻译');

    let activePort;
    try {
      activePort = chrome.runtime.connect({ name: 'ds-translate' });
    } catch (_error) {
      renderError({ code: 'disconnected', message: '扩展已更新或重新加载，请重新打开弹窗后再试。' });
      setButtonLoading(false, '翻译');
      return;
    }
    port = activePort;

    activePort.onMessage.addListener(function (message) {
      handleMessage(mySeq, message);
    });
    activePort.onDisconnect.addListener(function () {
      void chrome.runtime.lastError;
      if (mySeq !== seq || port !== activePort) return;
      if (state === 'loading' || state === 'streaming') {
        port = null;
        renderError({ code: 'disconnected', message: '与扩展的连接中断，请重试。' });
        setButtonLoading(false, '翻译');
      }
    });

    try {
      activePort.postMessage({
        type: 'START',
        text: text,
        prefs: {
          model: prefs.model,
          sourceLang: prefs.sourceLang,
          targetLang: prefs.targetLang,
          style: prefs.style,
          polish: prefs.polish
        }
      });
    } catch (_error) {
      if (mySeq !== seq) return;
      port = null;
      renderError({ code: 'disconnected', message: '扩展已更新或重新加载，请重新打开弹窗后再试。' });
      setButtonLoading(false, '翻译');
      return;
    }

    window.requestAnimationFrame(function () {
      if (mySeq === seq) ui.resultCard.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    });
  }

  function stopActiveTranslation() {
    abortCurrent();
    if (resultText) {
      state = 'done';
      setButtonLoading(false, '翻译');
      ui.resultModel.textContent = prefs.model + ' · 已停止';
      ui.resultModel.dataset.state = 'stopped';
      ui.copyResult.disabled = false;
      resetCopyLabel();
      ui.resultBody.setAttribute('aria-busy', 'false');
      showToast('已停止生成，可以复制当前译文');
    } else {
      hideResult();
      showToast('已停止翻译');
    }
  }

  function finishCopyLabel() {
    clearTimeout(copyLabelTimer);
    ui.copyLabel.textContent = '已复制';
    copyLabelTimer = setTimeout(resetCopyLabel, 1600);
  }

  function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_error) { ok = false; }
    textarea.remove();
    return ok;
  }

  async function copyResult() {
    if (!resultText || ui.copyResult.disabled) return;
    let ok = false;
    try {
      await navigator.clipboard.writeText(resultText);
      ok = true;
    } catch (_error) {
      ok = fallbackCopy(resultText);
    }
    if (ok) finishCopyLabel();
    else showToast('复制失败，请手动选中译文后复制');
  }

  function openOptions() {
    try {
      chrome.runtime.openOptionsPage();
    } catch (_error) {
      showToast('无法打开设置页');
    }
  }

  function changeTranslatePref(patch) {
    clearStaleResult();
    savePrefs(patch);
  }

  ui.openOptions.addEventListener('click', openOptions);
  ui.keyBannerBtn.addEventListener('click', openOptions);
  ui.moreTile.addEventListener('click', openOptions);
  ui.resultConfigBtn.addEventListener('click', openOptions);

  ui.sourceLang.addEventListener('change', function () {
    changeTranslatePref({ sourceLang: ui.sourceLang.value });
  });
  ui.targetLang.addEventListener('change', function () {
    changeTranslatePref({ targetLang: ui.targetLang.value });
  });
  ui.styleSelect.addEventListener('change', function () {
    changeTranslatePref({ style: ui.styleSelect.value });
  });
  ui.polishToggle.addEventListener('click', function () {
    changeTranslatePref({ polish: !prefs.polish });
  });
  ui.swapBtn.addEventListener('click', function () {
    const next = DS.swapLanguagePair(prefs.sourceLang, prefs.targetLang, ui.textInput.value);
    changeTranslatePref(next);
  });

  ui.textInput.addEventListener('input', function () {
    updateCounter();
    if (state !== 'idle') {
      abortCurrent();
      hideResult();
    }
  });
  ui.textInput.addEventListener('keydown', function (event) {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key === 'Enter') {
      event.preventDefault();
      startTranslate();
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey &&
      (event.code === 'KeyA' || event.key === 'a' || event.key === 'å')) {
      event.preventDefault();
      startTranslate();
    }
  });

  ui.translateBtn.addEventListener('click', function () {
    if (state === 'loading' || state === 'streaming') {
      stopActiveTranslation();
    } else {
      startTranslate();
    }
  });

  ui.copyResult.addEventListener('click', function () {
    copyResult().catch(function () { showToast('复制失败，请手动选中译文后复制'); });
  });

  ui.textTile.addEventListener('click', function () {
    ui.textInput.focus();
    ui.textInput.select();
  });

  ui.exampleTile.addEventListener('click', function () {
    abortCurrent();
    hideResult();
    ui.textInput.value = EXAMPLE_TEXT;
    updateCounter();
    startTranslate();
  });

  ui.autoTile.addEventListener('click', function () {
    const next = !prefs.autoTranslate;
    savePrefs({ autoTranslate: next });
    showToast(next
      ? '已开启自动划词：在网页选中文字后将直接翻译'
      : '已关闭自动划词：选中后点击悬浮按钮或按 Alt+A');
  });

  updateCounter();
  resetCopyLabel();

  (async function init() {
    try {
      const data = await DS.loadPrefs();
      prefs = data.prefs;
      hasApiKey = data.hasApiKey;
    } catch (_error) {
      hasApiKey = false;
    }
    loaded = true;
    applyPrefs();
    ui.translateBtn.disabled = false;
    setButtonLoading(false, '翻译');
  })();
})();
