/* ==========================================================================
   Lightweight EN / RU i18n switcher (default: EN, persisted in localStorage)
   ========================================================================== */

(function () {
  const STORAGE_KEY = 'zlomorda_lang';
  const SUPPORTED = ['en', 'ru'];

  const dictionaries = { en: {}, ru: {} };
  let currentLang = 'en';

  function detectInitialLang() {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlLang = (params.get('lang') || '').toLowerCase();
      if (SUPPORTED.includes(urlLang)) {
        localStorage.setItem(STORAGE_KEY, urlLang);
        return urlLang;
      }
      const saved = (localStorage.getItem(STORAGE_KEY) || '').toLowerCase();
      if (SUPPORTED.includes(saved)) return saved;
    } catch (_) {
      // Ignore storage errors in restricted contexts
    }
    return 'en';
  }

  function register(dict) {
    if (dict && dict.en) Object.assign(dictionaries.en, dict.en);
    if (dict && dict.ru) Object.assign(dictionaries.ru, dict.ru);
  }

  function t(key) {
    return (
      (dictionaries[currentLang] && dictionaries[currentLang][key]) ||
      dictionaries.en[key] ||
      key
    );
  }

  function applyTranslations() {
    document.documentElement.lang = currentLang;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const val = t(key);
      if (val !== key) el.textContent = val;
    });

    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html');
      const val = t(key);
      if (val !== key) el.innerHTML = val;
    });

    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const key = el.getAttribute('data-i18n-title');
      const val = t(key);
      if (val !== key) el.setAttribute('title', val);
    });

    document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
      const btnLang = btn.getAttribute('data-lang-btn');
      btn.setAttribute('aria-pressed', btnLang === currentLang ? 'true' : 'false');
    });

    const pageTitleKey = document.documentElement.getAttribute('data-title-key');
    if (pageTitleKey) {
      const translatedTitle = t(pageTitleKey);
      if (translatedTitle !== pageTitleKey) {
        document.title = translatedTitle;
      }
    }

    document.dispatchEvent(new CustomEvent('langchange', { detail: { lang: currentLang } }));
  }

  function setLang(lang) {
    if (!SUPPORTED.includes(lang)) return;
    currentLang = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (_) {}
    applyTranslations();
  }

  function init() {
    currentLang = detectInitialLang();

    document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setLang(btn.getAttribute('data-lang-btn'));
      });
    });

    applyTranslations();
  }

  window.I18N = {
    register,
    init,
    setLang,
    t,
    getLang: () => currentLang,
  };
})();
