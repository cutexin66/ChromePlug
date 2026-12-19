(function (root) {
  'use strict';

  const DEFAULT_PREFS = Object.freeze({
    model: 'deepseek-chat',
    sourceLang: 'auto',
    targetLang: 'zh-CN',
    style: 'general',
    polish: false,
    showTrigger: true,
    autoTranslate: false
  });

  const PREF_KEYS = Object.freeze(Object.keys(DEFAULT_PREFS));

  const MODELS = Object.freeze([
    {
      value: 'deepseek-chat',
      label: 'DeepSeek Chat',
      hint: '推荐 · 快速响应'
    },
    {
      value: 'deepseek-reasoner',
      label: 'DeepSeek Reasoner',
      hint: '深度思考 · 稍慢'
    }
  ]);

  const LANGUAGES = Object.freeze([
    { value: 'zh-CN', label: '简体中文', native: '', prompt: 'Simplified Chinese (简体中文)' },
    { value: 'zh-TW', label: '繁体中文', native: '', prompt: 'Traditional Chinese (繁體中文)' },
    { value: 'en', label: '英语', native: 'English', prompt: 'English' },
    { value: 'ja', label: '日语', native: '日本語', prompt: 'Japanese (日本語)' },
    { value: 'ko', label: '韩语', native: '한국어', prompt: 'Korean (한국어)' },
    { value: 'fr', label: '法语', native: 'Français', prompt: 'French (Français)' },
    { value: 'de', label: '德语', native: 'Deutsch', prompt: 'German (Deutsch)' },
    { value: 'es', label: '西班牙语', native: 'Español', prompt: 'Spanish (Español)' },
    { value: 'ru', label: '俄语', native: 'Русский', prompt: 'Russian (Русский)' }
  ]);

  const AUTO_LANGUAGE = Object.freeze({ value: 'auto', label: '自动检测', native: '', prompt: 'auto-detect' });
  const SOURCE_LANGUAGES = Object.freeze([AUTO_LANGUAGE].concat(LANGUAGES));
  const TARGET_LANGUAGES = LANGUAGES;

  const STYLES = Object.freeze([
    { value: 'general', label: '通用', hint: '自然、准确、流畅，适合日常阅读。' },
    { value: 'academic', label: '学术', hint: '严谨、正式，使用准确的学术术语与客观语气。' },
    { value: 'business', label: '商务', hint: '专业、得体、简洁，符合商务沟通习惯。' },
    { value: 'technical', label: '技术', hint: '准确、清晰，保留技术术语、代码和标识符。' },
    { value: 'casual', label: '口语', hint: '轻松、自然、地道，贴近日常口语表达。' }
  ]);

  const LIMITS = Object.freeze({
    maxTextLength: 5000,
    maxApiKeyLength: 512
  });

  const OFFICIAL_API_BASE = 'https://api.deepseek.com';
  const LOOPBACK_API_BASE = /^http:\/\/(127\.0\.0\.1|localhost)(:\d{1,5})?$/;

  function hasValue(list, value) {
    return list.some(function (item) { return item.value === value; });
  }

  function asBoolean(value, fallback) {
    return typeof value === 'boolean' ? value : fallback;
  }

  function sanitizePrefs(raw) {
    const input = raw && typeof raw === 'object' ? raw : {};
    return {
      model: hasValue(MODELS, input.model) ? input.model : DEFAULT_PREFS.model,
      sourceLang: hasValue(SOURCE_LANGUAGES, input.sourceLang) ? input.sourceLang : DEFAULT_PREFS.sourceLang,
      targetLang: hasValue(TARGET_LANGUAGES, input.targetLang) ? input.targetLang : DEFAULT_PREFS.targetLang,
      style: hasValue(STYLES, input.style) ? input.style : DEFAULT_PREFS.style,
      polish: asBoolean(input.polish, DEFAULT_PREFS.polish),
      showTrigger: asBoolean(input.showTrigger, DEFAULT_PREFS.showTrigger),
      autoTranslate: asBoolean(input.autoTranslate, DEFAULT_PREFS.autoTranslate)
    };
  }

  function sanitizeApiKey(value) {
    return typeof value === 'string' ? value.trim() : '';
  }

  function resolveApiBase(value) {
    const candidate = typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';
    return LOOPBACK_API_BASE.test(candidate) ? candidate : OFFICIAL_API_BASE;
  }

  async function loadPrefs() {
    const keys = PREF_KEYS.concat('apiKey');
    const raw = await chrome.storage.local.get(keys);
    return {
      prefs: sanitizePrefs(raw),
      hasApiKey: Boolean(sanitizeApiKey(raw.apiKey))
    };
  }

  async function loadAllSettings() {
    const keys = PREF_KEYS.concat(['apiKey', 'apiEndpoint']);
    const raw = await chrome.storage.local.get(keys);
    return {
      apiKey: sanitizeApiKey(raw.apiKey),
      apiBase: resolveApiBase(raw.apiEndpoint),
      prefs: sanitizePrefs(raw)
    };
  }

  function optionText(language) {
    if (!language || !language.native) return language ? language.label : '';
    return language.label + ' (' + language.native + ')';
  }

  function getLanguage(code) {
    return LANGUAGES.find(function (item) { return item.value === code; }) || LANGUAGES[0];
  }

  function getStyle(code) {
    return STYLES.find(function (item) { return item.value === code; }) || STYLES[0];
  }

  function getModel(code) {
    return MODELS.find(function (item) { return item.value === code; }) || MODELS[0];
  }

  function guessSourceLanguage(text) {
    const value = String(text || '');
    if (/[\u3040-\u30ff]/.test(value)) return 'ja';
    if (/[\uac00-\ud7af]/.test(value)) return 'ko';
    if (/[\u4e00-\u9fff]/.test(value)) return 'zh-CN';
    if (/[\u0400-\u04ff]/.test(value)) return 'ru';
    return 'en';
  }

  function swapLanguagePair(sourceLang, targetLang, text) {
    if (sourceLang === 'auto') {
      const detected = guessSourceLanguage(text);
      return {
        sourceLang: targetLang,
        targetLang: detected !== targetLang ? detected : (targetLang === 'zh-CN' ? 'en' : 'zh-CN')
      };
    }
    return { sourceLang: targetLang, targetLang: sourceLang };
  }

  root.DSTranslate = Object.freeze({
    DEFAULT_PREFS: DEFAULT_PREFS,
    PREF_KEYS: PREF_KEYS,
    MODELS: MODELS,
    LANGUAGES: LANGUAGES,
    SOURCE_LANGUAGES: SOURCE_LANGUAGES,
    TARGET_LANGUAGES: TARGET_LANGUAGES,
    STYLES: STYLES,
    LIMITS: LIMITS,
    OFFICIAL_API_BASE: OFFICIAL_API_BASE,
    sanitizePrefs: sanitizePrefs,
    sanitizeApiKey: sanitizeApiKey,
    resolveApiBase: resolveApiBase,
    loadPrefs: loadPrefs,
    loadAllSettings: loadAllSettings,
    optionText: optionText,
    getLanguage: getLanguage,
    getStyle: getStyle,
    getModel: getModel,
    guessSourceLanguage: guessSourceLanguage,
    swapLanguagePair: swapLanguagePair
  });
})(globalThis);
