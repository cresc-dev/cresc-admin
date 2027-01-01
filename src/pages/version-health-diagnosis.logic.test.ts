import { describe, expect, test } from 'bun:test';
import dayjs from 'dayjs';
import {
  diagnosesFor,
  diagnosisDays,
  isRollbackElevated,
  type RawFinding,
  readFindings,
  type RollbackDiagnosisVersion,
} from './version-health-diagnosis.logic';
import type { VersionHealthRow } from './version-health.logic';

const finding = (
  code: string,
  certainty: string,
  severity = 'info',
  params: Record<string, unknown> = {},
): RawFinding => ({ code, certainty, severity, params });

const row = (
  rollback: number,
  markSuccess: number,
  overrides: Partial<VersionHealthRow> = {},
): VersionHealthRow => ({
  version: 'V1',
  packageVersion: '1.0',
  counts: {
    download_success: 0,
    download_fail: 0,
    patch_fail: 0,
    rollback,
    mark_success: markSuccess,
  },
  blocked: 0,
  rollbackRate:
    rollback + markSuccess > 0 ? rollback / (rollback + markSuccess) : null,
  downloadFailRate: null,
  total: rollback + markSuccess,
  ...overrides,
});

const diagnosis = (
  overrides: Partial<RollbackDiagnosisVersion> = {},
): RollbackDiagnosisVersion => ({
  hash: 'hash-1',
  name: 'V1',
  packageVersion: '1.0',
  rollbacks: 5,
  activations: 5,
  rollbackRate: 0.5,
  sampled: 5,
  findings: [],
  ...overrides,
});

const sdk = { sdkVersion: '10.50.0', fixedIn: '10.62.3' };
const bundle = {
  bundleBytecode: 96,
  packageBytecode: 99,
  bundleRN: null,
  packageRN: null,
};

describe('readFindings', () => {
  test('likely comes before possible, then the more severe', () => {
    const codes = readFindings([
      finding('NO_JS_ERROR_RECEIVED', 'possible', 'error'),
      finding('SDK_FALSE_ROLLBACK', 'likely', 'warning', sdk),
      finding('BUNDLE_FOR_OTHER_PACKAGE', 'likely', 'error', bundle),
    ]).map((item) => item.code);
    expect(codes).toEqual([
      'BUNDLE_FOR_OTHER_PACKAGE',
      'SDK_FALSE_ROLLBACK',
      'NO_JS_ERROR_RECEIVED',
    ]);
  });

  test('drops unknown codes, including inherited object keys', () => {
    expect(
      readFindings([
        finding('FUTURE_CODE', 'likely'),
        finding('toString', 'likely'),
      ]),
    ).toEqual([]);
    expect(readFindings(undefined)).toEqual([]);
  });

  test('drops findings without the evidence they need', () => {
    expect(
      readFindings([
        finding('SDK_FALSE_ROLLBACK', 'likely'),
        finding('BUNDLE_FOR_OTHER_PACKAGE', 'likely', 'error', {
          ...bundle,
          packageBytecode: null,
        }),
        finding('CONCENTRATED', 'likely', 'info', {
          dimension: 'carrier',
          value: 'x',
          count: 1,
          total: 1,
          share: 1,
          basis: 'events',
        }),
        finding('NATIVE_DEPS_CHANGED', 'likely', 'info', { changes: [] }),
        finding('JS_FATAL_ERRORS', 'likely', 'info', { issues: null }),
      ]),
    ).toEqual([]);
  });

  test('unknown severity and certainty fall back to the weakest', () => {
    expect(
      readFindings([finding('NO_JS_ERROR_RECEIVED', 'certain', 'fatal')]),
    ).toMatchObject([{ severity: 'info', certainty: 'possible' }]);
  });
});

test('a rollback rate is elevated from 10 reports and 1% on', () => {
  expect(isRollbackElevated(row(5, 4))).toBe(false);
  expect(isRollbackElevated(row(1, 9))).toBe(true);
  expect(isRollbackElevated(row(1, 99))).toBe(true);
  expect(isRollbackElevated(row(1, 199))).toBe(false);
  expect(isRollbackElevated(row(0, 0, { blocked: 900 }))).toBe(false);
});

describe('diagnosesFor', () => {
  test('matches name or hash within the same native package', () => {
    const named = diagnosis();
    const sameName = diagnosis({ hash: 'hash-2' });
    const unnamed = diagnosis({ hash: 'hash-3', name: null });
    const response = {
      versions: [
        named,
        sameName,
        unnamed,
        diagnosis({ packageVersion: '2.0' }),
      ],
    };
    expect(diagnosesFor(response, row(5, 5))).toEqual([named, sameName]);
    expect(diagnosesFor(response, row(5, 5, { version: 'hash-3' }))).toEqual([
      unnamed,
    ]);
  });

  test('offers nothing for a normal row or a missing response', () => {
    expect(diagnosesFor({ versions: [diagnosis()] }, row(0, 50))).toEqual([]);
    expect(diagnosesFor(undefined, row(5, 5))).toEqual([]);
    expect(diagnosesFor({} as any, row(5, 5))).toEqual([]);
  });
});

test('diagnosisDays covers the start of the range within the 1..30 limit', () => {
  const now = dayjs('2026-03-20T10:00:00');
  expect(diagnosisDays('2026-03-20T01:00:00', now)).toBe(1);
  expect(diagnosisDays('2026-03-13T10:00:00', now)).toBe(8);
  expect(diagnosisDays('2026-03-21T10:00:00', now)).toBe(1);
  expect(diagnosisDays('2025-12-01T10:00:00', now)).toBe(30);
});
