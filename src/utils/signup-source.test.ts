import { describe, expect, test } from 'bun:test';
import { readSignupSource } from './signup-source';

describe('readSignupSource', () => {
  test('returns the decoded value among other cookies', () => {
    const value = '{"source":"reddit","landing":"/pricing"}';
    expect(
      readSignupSource(
        `a=1; cresc_signup_source=${encodeURIComponent(value)}; b=2`,
      ),
    ).toBe(value);
  });

  test('ignores a missing, empty, malformed or oversized value', () => {
    for (const cookies of [
      '',
      'x_cresc_signup_source=1',
      'cresc_signup_source=',
      'cresc_signup_source=%zz',
      `cresc_signup_source=${'a'.repeat(2049)}`,
    ]) {
      expect(readSignupSource(cookies)).toBeUndefined();
    }
  });
});
