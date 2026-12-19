(function () {
  'use strict';

  const DS = globalThis.DSTranslate;
  const $ = function (id) { return document.getElementById(id); };

  const ui = {
    saveState: $('saveState'),
    apiStatusPill: $('apiStatusPill'),
    apiStatusText: $('apiStatusText'),
    apiKeyInput: $('apiKeyInput'),
    toggleKeyVisibility: $('toggleKeyVisibility'),
    saveKeyBtn: $('saveKeyBtn'),
    testBtn: $('testBtn'),
    testLabel: $('testLabel'),
    clearKeyBtn: $('clearKeyBtn'),
    apiFeedback: $('apiFeedback'),
    keyMeta: $('keyMeta'),
    defaultSource: $('defaultSource'),
    defaultTarget: $('defaultTarget'),
    styleHint: $('styleHint'),
    polishToggle: $('polishToggle'),
    triggerToggle: $('triggerToggle'),
    autoToggle: $('autoToggle'),
    resetPrefsBtn: $('resetPrefsBtn'),
    versionText: $('versionText')
  };

  let prefs = DS.sanitizePrefs({});
  let storedKey = '';
  let saveStateTimer = null;
  let testSeq = 0;
  let testing = false;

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

  fillSelect(ui.defaultSource, DS.SOURCE_LANGUAGES.map(function (language) {
    return { value: language.value, label: DS.optionText(language) };
  }));
  fillSelect(ui.defaultTarget, DS.TARGET_LANGUAGES.map(function (language) {
    return { value: language.value, label: DS.optionText(language) };
  }));

  function setSaveState(text, state) {
    ui.saveState.textContent = text;
    ui.saveState.dataset.state = state;
  }

  function flashSaved(text) {
    clearTimeout(saveStateTimer);
    setSaveState(text || '已保存', 'saved');
    saveStateTimer = setTimeout(function () {
      setSaveState('设置会自动保存', 'idle');
    }, 2200);
  }

  function applyPrefs() {
    document.querySelectorAll('input[name="model"]').forEach(function (input) {
      input.checked = input.value === prefs.model;
    });
    document.querySelectorAll('input[name="style"]').forEach(function (input) {
      input.checked = input.value === prefs.style;
    });
    ui.defaultSource.value = prefs.sourceLang;
    ui.defaultTarget.value = prefs.targetLang;
    ui.polishToggle.setAttribute('aria-checked', String(prefs.polish));
    ui.triggerToggle.setAttribute('aria-checked', String(prefs.showTrigger));
    ui.autoToggle.setAttribute('aria-checked', String(prefs.autoTranslate));
    ui.styleHint.textContent = DS.getStyle(prefs.style).hint;
  }

  function updatePrefs(patch) {
    prefs = DS.sanitizePrefs(Object.assign({}, prefs, patch));
    applyPrefs();
    const cleanPatch = {};
    Object.keys(patch).forEach(function (key) {
      if (DS.PREF_KEYS.includes(key)) cleanPatch[key] = prefs[key];
    });
    try {
      chrome.storage.local.set(cleanPatch).then(function () {
        flashSaved('已保存');
      }).catch(function () {
        setSaveState('保存失败，请重试', 'error');
      });
    } catch (_error) {
      setSaveState('保存失败，请重试', 'error');
    }
  }

  function maskKey(key) {
    return key.length <= 4 ? '••••' : '••••••••' + key.slice(-4);
  }

  function refreshKeyUi() {
    const hasKey = Boolean(storedKey);
    ui.apiStatusPill.dataset.state = hasKey ? 'ready' : 'missing';
    ui.apiStatusText.textContent = hasKey ? 'API Key 已配置' : 'API Key 未配置';
    ui.keyMeta.textContent = hasKey ? '已保存 Key：' + maskKey(storedKey) : '尚未保存 Key';
    ui.keyMeta.dataset.state = hasKey ? 'saved' : 'empty';
    ui.clearKeyBtn.hidden = !hasKey;
    ui.apiKeyInput.placeholder = hasKey
      ? '已保存 Key。输入新 Key 可替换，留空不会修改。'
      : 'sk-...（粘贴你的 DeepSeek API Key）';
    ui.saveKeyBtn.disabled = testing || !ui.apiKeyInput.value.trim();
    ui.testBtn.disabled = testing || (!hasKey && !ui.apiKeyInput.value.trim());
  }

  function setFeedback(message, state) {
    ui.apiFeedback.hidden = !message;
    ui.apiFeedback.dataset.state = state || 'info';
    ui.apiFeedback.textContent = message || '';
  }

  function setTesting(loading) {
    testing = loading;
    ui.testBtn.classList.toggle('is-loading', loading);
    ui.testBtn.setAttribute('aria-busy', String(loading));
    ui.testLabel.textContent = loading ? '测试中…' : '测试连接';
    refreshKeyUi();
  }

  function invalidateTest() {
    testSeq += 1;
    if (testing) setTesting(false);
  }

  function validateNewKey(raw) {
    if (raw.length > DS.LIMITS.maxApiKeyLength) {
      return 'API Key 太长，请检查是否粘贴了多余内容。';
    }
    if (/^bearer\s+/i.test(raw)) {
      return '请只粘贴 API Key 本身，不要包含 “Bearer ” 前缀。';
    }
    if (/[\s"']/.test(raw)) {
      return 'API Key 中不应包含空格、换行或引号，请重新复制后再试。';
    }
    return '';
  }

  async function saveKey() {
    const raw = ui.apiKeyInput.value.trim();
    if (!raw) return;
    const validation = validateNewKey(raw);
    if (validation) {
      setFeedback(validation, 'error');
      return;
    }

    invalidateTest();
    setFeedback('', 'info');
    ui.saveKeyBtn.disabled = true;
    try {
      await chrome.storage.local.set({ apiKey: raw });
      storedKey = raw;
      ui.apiKeyInput.value = '';
      ui.apiKeyInput.type = 'password';
      ui.toggleKeyVisibility.setAttribute('aria-pressed', 'false');
      ui.toggleKeyVisibility.setAttribute('aria-label', '显示 API Key');
      refreshKeyUi();
      setFeedback('Key 已保存到本机。点击“测试连接”确认它是否可以正常调用 DeepSeek。', 'info');
      flashSaved('API Key 已保存');
    } catch (_error) {
      refreshKeyUi();
      setFeedback('保存失败，请稍后重试。', 'error');
      setSaveState('保存失败，请重试', 'error');
    }
  }

  async function clearKey() {
    if (!storedKey) return;
    const confirmed = window.confirm('确定要清除保存在本机的 DeepSeek API Key 吗？清除后将无法翻译，直到重新配置。');
    if (!confirmed) return;

    invalidateTest();
    try {
      await chrome.storage.local.set({ apiKey: '' });
      storedKey = '';
      ui.apiKeyInput.value = '';
      refreshKeyUi();
      setFeedback('已清除本机保存的 API Key。', 'info');
      flashSaved('API Key 已清除');
    } catch (_error) {
      setFeedback('清除失败，请稍后重试。', 'error');
      setSaveState('保存失败，请重试', 'error');
    }
  }

  async function testConnection() {
    const candidate = ui.apiKeyInput.value.trim() || storedKey;
    if (!candidate) {
      setFeedback('请先填写并保存 DeepSeek API Key。', 'error');
      return;
    }
    const validation = validateNewKey(candidate);
    if (validation) {
      setFeedback(validation, 'error');
      return;
    }

    const mySeq = ++testSeq;
    setTesting(true);
    setFeedback('正在连接 DeepSeek，请稍候…', 'loading');

    let result = null;
    try {
      result = await chrome.runtime.sendMessage({ type: 'TEST_CONNECTION', apiKey: candidate });
    } catch (_error) {
      result = { ok: false, error: { message: '无法连接扩展后台，请重新加载扩展后再试。' } };
    }
    if (mySeq !== testSeq) return;
    setTesting(false);

    if (result && result.ok) {
      setFeedback('连接成功，这个 API Key 可以正常调用 DeepSeek。', 'success');
    } else {
      const message = result && result.error && result.error.message
        ? result.error.message
        : '测试失败，请稍后重试。';
      setFeedback(message, 'error');
    }
  }

  function confirmResetPrefs() {
    const confirmed = window.confirm('确定要将翻译偏好恢复为默认值吗？已保存的 API Key 不会受影响。');
    if (!confirmed) return;
    updatePrefs(DS.DEFAULT_PREFS);
  }

  ui.apiKeyInput.addEventListener('input', function () {
    invalidateTest();
    setFeedback('', 'info');
    refreshKeyUi();
  });
  ui.apiKeyInput.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (!ui.saveKeyBtn.disabled) saveKey();
    }
  });
  ui.toggleKeyVisibility.addEventListener('click', function () {
    const visible = ui.apiKeyInput.type === 'text';
    ui.apiKeyInput.type = visible ? 'password' : 'text';
    ui.toggleKeyVisibility.setAttribute('aria-pressed', String(!visible));
    ui.toggleKeyVisibility.setAttribute('aria-label', visible ? '显示 API Key' : '隐藏 API Key');
    ui.apiKeyInput.focus({ preventScroll: true });
  });
  ui.saveKeyBtn.addEventListener('click', function () { saveKey(); });
  ui.clearKeyBtn.addEventListener('click', function () { clearKey(); });
  ui.testBtn.addEventListener('click', function () { testConnection(); });
  ui.resetPrefsBtn.addEventListener('click', confirmResetPrefs);

  document.querySelectorAll('input[name="model"]').forEach(function (input) {
    input.addEventListener('change', function () {
      if (input.checked) updatePrefs({ model: input.value });
    });
  });
  document.querySelectorAll('input[name="style"]').forEach(function (input) {
    input.addEventListener('change', function () {
      if (input.checked) updatePrefs({ style: input.value });
    });
  });
  ui.defaultSource.addEventListener('change', function () {
    updatePrefs({ sourceLang: ui.defaultSource.value });
  });
  ui.defaultTarget.addEventListener('change', function () {
    updatePrefs({ targetLang: ui.defaultTarget.value });
  });
  ui.polishToggle.addEventListener('click', function () {
    updatePrefs({ polish: !prefs.polish });
  });
  ui.triggerToggle.addEventListener('click', function () {
    updatePrefs({ showTrigger: !prefs.showTrigger });
  });
  ui.autoToggle.addEventListener('click', function () {
    updatePrefs({ autoTranslate: !prefs.autoTranslate });
  });

  try {
    ui.versionText.textContent = chrome.runtime.getManifest().version;
  } catch (_error) {}

  applyPrefs();
  refreshKeyUi();

  (async function init() {
    try {
      const settings = await DS.loadAllSettings();
      prefs = settings.prefs;
      storedKey = settings.apiKey;
      applyPrefs();
      refreshKeyUi();
    } catch (_error) {
      setFeedback('读取设置失败，请刷新页面后重试。', 'error');
      setSaveState('读取设置失败', 'error');
    }
  })();
})();
