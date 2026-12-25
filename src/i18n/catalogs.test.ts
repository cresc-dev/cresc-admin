import { afterAll, expect, test } from 'bun:test';
import { catalogFor, switchLanguage } from './catalogs';
import i18n from './index';
import en from './locales/en.json';
import zhCN from './locales/zh-CN.json';

afterAll(() => switchLanguage('en'));

test('zh-CN uses the Chinese catalog, everything else the English one', () => {
  expect(['zh-CN', 'zh-cn'].map(catalogFor)).toEqual(['zh-CN', 'zh-CN']);
  expect(
    ['en', 'en-US', 'zh', 'zh-TW', 'fr', undefined].map(catalogFor),
  ).toEqual(Array(6).fill('en'));
});

test('switching loads the JSON catalogs without overrides', async () => {
  await switchLanguage('zh-CN');
  expect(i18n.resolvedLanguage).toBe('zh-CN');
  expect(i18n.t('nav.applications')).toBe(zhCN.nav.applications);
  expect(i18n.getResourceBundle('zh-CN', 'translation')).toMatchObject(zhCN);

  for (const language of ['fr', 'zh-TW', 'en-US']) {
    await switchLanguage(language);
    expect(i18n.resolvedLanguage).toBe('en');
    expect(i18n.t('nav.applications')).toBe(en.nav.applications);
  }
  expect(i18n.getResourceBundle('en', 'translation')).toMatchObject(en);
});

test('the last of several quick switches wins', async () => {
  await Promise.all([switchLanguage('zh-CN'), switchLanguage('en')]);
  expect(i18n.language).toBe('en');
});
