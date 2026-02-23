// languageEngine.js — i18next-based multilingual engine (patched for VoiceEngine)
window.LanguageEngine = (function() {
  let currentLang = AppState.language || 'en';

  const LANG_NAMES = {
    en:'English', es:'Español', fr:'Français', de:'Deutsch', pt:'Português',
    hi:'हिंदी', ta:'தமிழ்', te:'తెలుగు', bn:'বাংলা', ar:'العربية',
    zh:'中文', ja:'日本語', ko:'한국어', ru:'Русский', it:'Italiano', tr:'Türkçe'
  };

  function t(key) {
    const bundle = WS_TRANSLATIONS[currentLang] || WS_TRANSLATIONS['en'];
    return bundle[key] || WS_TRANSLATIONS['en'][key] || key;
  }

  function applyTranslations() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      el.textContent = t(key);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      el.placeholder = t(key);
    });
    // RTL for Arabic
    document.documentElement.setAttribute('dir', currentLang === 'ar' ? 'rtl' : 'ltr');
    document.documentElement.setAttribute('lang', currentLang);
    // Tamil-specific font class for correct script rendering
    document.body.classList.toggle('lang-tamil', currentLang === 'ta');
  }

  function setLanguage(lang) {
    if (!WS_TRANSLATIONS[lang]) {
      showToast('Language not supported', 'error'); return;
    }
    currentLang = lang;
    AppState.language = lang;
    localStorage.setItem('ws_lang', lang);
    applyTranslations();
    // Update select
    const sel = document.getElementById('language-select');
    if (sel) sel.value = lang;
    AppState.emit('languageChanged', lang);
    const name = LANG_NAMES[lang] || lang.toUpperCase();
    showToast(' Language: ' + name);
    // Notify VoiceEngine so recognition lang updates
    if (window.VoiceEngine && VoiceEngine.onLanguageChange) VoiceEngine.onLanguageChange(lang);
  }

  function init() {
    applyTranslations();
    const sel = document.getElementById('language-select');
    if (sel) {
      sel.value = currentLang;
      sel.addEventListener('change', e => setLanguage(e.target.value));
    }
  }

  return { init, setLanguage, t, applyTranslations };
})();
console.log('[WeatherSphere] LanguageEngine loaded');
