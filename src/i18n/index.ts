import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    // Catalogs are added by ./catalogs as they are downloaded
    resources: {},
    // Both catalogs have the same keys (locales.test.ts), so Chinese never
    // needs English as a fallback; every other language is served in English.
    fallbackLng: { 'zh-CN': [], default: ['en'] },
    // An empty translation is intentional (e.g. a unit English has no word for);
    // i18next 27 would otherwise render the fallback language instead.
    returnEmptyString: true,
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;
