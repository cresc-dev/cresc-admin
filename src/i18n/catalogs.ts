import i18n from 'i18next';

// One on-demand chunk per language; first paint downloads the active one only
const catalogLoaders = {
  en: () => import('./locales/en.json'),
  'zh-CN': () => import('./locales/zh-CN.json'),
};

/** Mirrors fallbackLng: zh-CN has its own catalog, any other language uses English. */
export const catalogFor = (language?: string): keyof typeof catalogLoaders =>
  language?.toLowerCase() === 'zh-cn' ? 'zh-CN' : 'en';

const loaded = new Set<string>();

async function loadCatalog(language?: string) {
  const name = catalogFor(language);
  if (loaded.has(name)) {
    return;
  }
  const load = catalogLoaders[name];
  // Retry once to ride out a network blip
  const { default: catalog } = await load().catch(load);
  i18n.addResourceBundle(name, 'translation', catalog);
  loaded.add(name);
}

let latestSwitch = 0;

/**
 * Downloads the catalog before switching, so untranslated keys never flash. A
 * failed download rejects and keeps the current language. Always switch through
 * here, never with i18n.changeLanguage directly.
 */
export async function switchLanguage(language: string) {
  latestSwitch += 1;
  const current = latestSwitch;
  await loadCatalog(language);
  // Another language was picked while waiting: the last one wins
  if (current === latestSwitch) {
    await i18n.changeLanguage(language);
  }
}
