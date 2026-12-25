import { expect, test } from 'bun:test';
import i18n from './index';

test('an empty translation renders empty, not the fallback language', () => {
  // Japanese has no catalog of its own and falls back to English
  i18n.addResource('en', 'translation', 'test.empty', 'fallback');
  i18n.addResource('ja', 'translation', 'test.empty', '');
  expect(i18n.getFixedT('ja')('test.empty')).toBe('');
});
