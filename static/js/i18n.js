// Shared interface translator. Bootstrap replaces the small offline fallback
// with the complete dictionary supplied by the backend for the selected locale.
(() => {
  const fallbacks = {
    ru: {
      "common.error": "Что-то пошло не так.",
      "common.request_failed": "Не получилось",
      "common.no_connection": "Нет связи с сервером. Проверь интернет.",
      "common.close": "Закрыть",
      "common.retry": "Повторить",
    },
    en: {
      "common.error": "Something went wrong.",
      "common.request_failed": "The request failed",
      "common.no_connection": "No connection to the server. Check your internet connection.",
      "common.close": "Close",
      "common.retry": "Try again",
    },
    ce: {
      "common.error": "Цхьаъ гIалат даккхар.",
      "common.request_failed": "Дехар кхочуш яц",
      "common.no_connection": "Серверца тIема йоцу. Интернет хьажа.",
      "common.close": "ДIачIагIа",
      "common.retry": "Юха а хьажа",
    },
  };
  const browserLanguage = (navigator.language || "ru").toLowerCase();
  const initialLanguage = browserLanguage.startsWith("ce") ? "ce"
    : browserLanguage.startsWith("en") ? "en" : "ru";
  let translations = { ...fallbacks[initialLanguage] };

  window.t = (key, params = {}) => {
    const template = translations[key] || key;
    return template.replace(/\{([a-z_]+)\}/g, (match, name) =>
      Object.hasOwn(params, name) ? String(params[name]) : match);
  };

  window.setTranslations = (language, values) => {
    translations = { ...fallbacks[language], ...values };
    document.documentElement.lang = language;
  };
})();
