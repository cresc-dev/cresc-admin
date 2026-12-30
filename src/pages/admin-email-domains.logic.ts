/** Pure logic of the email domains page */

export const SORTABLE_COLUMNS = new Set([
  'domain',
  'users',
  'lastSignupAt',
  'blockedAt',
]);

export const FILTER_KEYS = ['blocked'] as const;

export const BLOCKED_VALUES = ['true', 'false'] as const;

const DOMAIN_PATTERN =
  /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/;

/** Normalizes like the server does; a leading @ is fine, null when not a domain */
export const normalizeDomain = (value: string): string | null => {
  const domain = value.trim().replace(/^@/, '').trim().toLowerCase();
  return DOMAIN_PATTERN.test(domain) ? domain : null;
};

/** Users at the domain that are not suspended yet */
export const activeUsers = (
  row: Pick<AdminEmailDomain, 'users' | 'suspended'>,
) => row.users - row.suspended;

/** Stands in for a domain with no users and no block, which the API omits */
export const emptyDomain = (domain: string): AdminEmailDomain => ({
  domain,
  users: 0,
  normal: 0,
  unverified: 0,
  dormant: 0,
  suspended: 0,
  paid: 0,
  lastSignupAt: null,
  blocked: false,
  blockedAt: null,
  protected: false,
});

/** Domains that can be purged: blocked, with suspended users */
export const purgeable = (
  row: Pick<AdminEmailDomain, 'blocked' | 'protected' | 'suspended'>,
) => row.blocked && !row.protected && row.suspended > 0;

/**
 * The server deletes one small batch per call. Repeat until none remain, or
 * stop when a batch deletes nothing
 */
export const purgeAll = async (
  purgeBatch: () => Promise<{ deleted: number; remaining: number }>,
  onProgress?: (deleted: number) => void,
) => {
  let deleted = 0;
  for (;;) {
    const result = await purgeBatch();
    deleted += result.deleted;
    onProgress?.(deleted);
    if (result.remaining <= 0 || result.deleted === 0) {
      return { deleted, remaining: result.remaining };
    }
  }
};

export const blockReasonLabel = (
  reason: string | undefined,
  t: (key: string) => string,
) => {
  switch (reason) {
    case 'manual':
      return t('admin_email_domains.reason_manual');
    case 'domain-threshold':
      return t('admin_email_domains.reason_auto');
    default:
      return reason || t('admin_email_domains.reason_legacy');
  }
};
