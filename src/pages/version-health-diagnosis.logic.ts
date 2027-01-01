/** Pure logic for the "possible causes" of a rollback rate: validate, order and match the server's findings */
import dayjs from 'dayjs';
import {
  MIN_EVENT_SAMPLES,
  WARNING_ROLLBACK,
} from '@/constants/metric-thresholds';
import type { ObservationWindow } from '@/pages/app-insights/types';
import type { VersionHealthRow } from './version-health.logic';

export type FindingSeverity = 'info' | 'warning' | 'error';
export type FindingCertainty = 'likely' | 'possible';

/** As sent by the server; newer servers may add codes this console does not know */
export interface RawFinding {
  code: string;
  severity: string;
  certainty: string;
  params?: Record<string, unknown> | null;
}

export interface RollbackDiagnosisVersion {
  hash: string;
  name: string | null;
  packageVersion: string;
  rollbacks: number;
  activations: number;
  rollbackRate: number;
  sampled: number;
  findings: RawFinding[];
}

export interface RollbackDiagnosisResponse {
  window?: ObservationWindow | null;
  versions: RollbackDiagnosisVersion[];
  truncated?: boolean;
}

const CONCENTRATION_DIMENSIONS = ['package', 'os', 'rn', 'sdk'] as const;
export type ConcentrationDimension = (typeof CONCENTRATION_DIMENSIONS)[number];

export interface DependencyChange {
  name: string;
  packageVersion: string | null;
  bundleVersion: string | null;
}

export interface FatalIssue {
  id: number;
  errorName: string;
  message: string;
  count: number;
}

interface FindingParams {
  SDK_FALSE_ROLLBACK: { sdkVersion: string; fixedIn: string };
  BUNDLE_FOR_OTHER_PACKAGE: {
    bundleBytecode: number | null;
    packageBytecode: number | null;
    bundleRN: string | null;
    packageRN: string | null;
  };
  CONCENTRATED: {
    dimension: ConcentrationDimension;
    value: string;
    count: number;
    total: number;
    share: number;
    basis: 'events' | 'samples';
  };
  NATIVE_DEPS_CHANGED: { changes: DependencyChange[]; total: number };
  JS_FATAL_ERRORS: { issues: FatalIssue[]; total: number };
  NO_JS_ERROR_RECEIVED: Record<string, never>;
}

export type FindingCode = keyof FindingParams;
export type Finding = {
  [Code in FindingCode]: {
    code: Code;
    severity: FindingSeverity;
    certainty: FindingCertainty;
    params: FindingParams[Code];
  };
}[FindingCode];

type Params = Record<string, unknown>;
const text = (value: unknown) =>
  typeof value === 'string' && value !== '' ? value : null;
const number = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;
const list = (value: unknown): Params[] =>
  Array.isArray(value)
    ? value.filter((item) => typeof item === 'object' && item !== null)
    : [];

// Each reader returns null when the evidence its sentence needs is missing: a
// finding without evidence is not worth showing.
const PARAM_READERS: {
  [Code in FindingCode]: (params: Params) => FindingParams[Code] | null;
} = {
  SDK_FALSE_ROLLBACK: (params) => {
    const sdkVersion = text(params.sdkVersion);
    const fixedIn = text(params.fixedIn);
    return sdkVersion && fixedIn ? { sdkVersion, fixedIn } : null;
  },
  BUNDLE_FOR_OTHER_PACKAGE: (params) => {
    const result = {
      bundleBytecode: number(params.bundleBytecode),
      packageBytecode: number(params.packageBytecode),
      bundleRN: text(params.bundleRN),
      packageRN: text(params.packageRN),
    };
    const comparable =
      (result.bundleBytecode !== null && result.packageBytecode !== null) ||
      (result.bundleRN !== null && result.packageRN !== null);
    return comparable ? result : null;
  },
  CONCENTRATED: (params) => {
    const dimension = CONCENTRATION_DIMENSIONS.find(
      (item) => item === params.dimension,
    );
    const value = text(params.value);
    const count = number(params.count);
    const total = number(params.total);
    const share = number(params.share);
    const basis =
      params.basis === 'events' || params.basis === 'samples'
        ? params.basis
        : null;
    return dimension &&
      value &&
      basis &&
      count !== null &&
      total !== null &&
      share !== null
      ? { dimension, value, count, total, share, basis }
      : null;
  },
  NATIVE_DEPS_CHANGED: (params) => {
    const changes = list(params.changes).flatMap((item) => {
      const name = text(item.name);
      return name
        ? [
            {
              name,
              packageVersion: text(item.packageVersion),
              bundleVersion: text(item.bundleVersion),
            },
          ]
        : [];
    });
    return changes.length > 0
      ? { changes, total: number(params.total) ?? changes.length }
      : null;
  },
  JS_FATAL_ERRORS: (params) => {
    const issues = list(params.issues).flatMap((item) => {
      const id = number(item.id);
      return id === null
        ? []
        : [
            {
              id,
              errorName: text(item.errorName) ?? 'Error',
              message: text(item.message) ?? '',
              count: number(item.count) ?? 0,
            },
          ];
    });
    return issues.length > 0
      ? { issues, total: number(params.total) ?? issues.length }
      : null;
  },
  NO_JS_ERROR_RECEIVED: () => ({}),
};

const SEVERITY_RANK: Record<FindingSeverity, number> = {
  error: 0,
  warning: 1,
  info: 2,
};

/**
 * The findings this console can explain: unknown codes and findings without
 * their evidence are dropped. Likely before possible, then by severity; equal
 * findings keep the server's order.
 */
export function readFindings(raw: readonly RawFinding[] | undefined) {
  const findings = (Array.isArray(raw) ? raw : []).flatMap((item) => {
    if (!item || !Object.hasOwn(PARAM_READERS, item.code)) {
      return [];
    }
    const params = PARAM_READERS[item.code as FindingCode](item.params ?? {});
    if (!params) {
      return [];
    }
    return [
      {
        code: item.code,
        params,
        severity: Object.hasOwn(SEVERITY_RANK, item.severity)
          ? item.severity
          : 'info',
        // Anything but an explicit "likely" is the weaker claim
        certainty: item.certainty === 'likely' ? 'likely' : 'possible',
      } as Finding,
    ];
  });
  return findings.sort(
    (a, b) =>
      Number(a.certainty !== 'likely') - Number(b.certainty !== 'likely') ||
      SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity],
  );
}

/** Enough launch reports, and a rollback rate the console already flags */
export const isRollbackElevated = (row: VersionHealthRow) =>
  row.counts.rollback + row.counts.mark_success >= MIN_EVENT_SAMPLES &&
  (row.rollbackRate ?? 0) >= WARNING_ROLLBACK;

/**
 * The diagnoses behind one table row. The table merges hashes that share a
 * version name and falls back to the hash for unnamed ones, so a row can have
 * several diagnoses.
 */
export const diagnosesFor = (
  response: RollbackDiagnosisResponse | undefined,
  row: VersionHealthRow,
): RollbackDiagnosisVersion[] => {
  if (!Array.isArray(response?.versions) || !isRollbackElevated(row)) {
    return [];
  }
  return response.versions.filter(
    (item) =>
      item.packageVersion === row.packageVersion &&
      (item.name || item.hash) === row.version,
  );
};

const MAX_DIAGNOSIS_DAYS = 30;

/**
 * The endpoint counts calendar days up to and including today; take enough of
 * them to cover the start of the range on screen.
 */
export const diagnosisDays = (start: string, now = dayjs()) => {
  const days =
    now.startOf('day').diff(dayjs(start).startOf('day'), 'day', true) + 1;
  return Math.min(MAX_DIAGNOSIS_DAYS, Math.max(1, Math.round(days)));
};
