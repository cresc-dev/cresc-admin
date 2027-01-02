import type {
  AppEventBreakdownResponse,
  AppFailureDevicesResponse,
  AppTrafficResponse,
  VersionFunnelResponse,
} from '@/pages/app-insights/types';
import type { RollbackDiagnosisResponse } from '@/pages/version-health-diagnosis.logic';
import { queryClient } from '@/utils/queryClient';
import request from './request';

type BindingRequest = {
  versionId: number;
  packageId: number;
  rollout?: number | null;
  config?: Record<string, any>;
};

type UpsertBindingsParams = { appId: number } & (
  | {
      versionId: number;
      packageIds: number[];
      rollout?: number | null;
      config?: Record<string, any>;
    }
  | {
      bindings: BindingRequest[];
    }
);

// Region breakdown: the server accumulates the completed update checks of each
// app per calendar day of the time zone the request names (the browser's);
// today's entry keeps growing live.
export interface AppGeoDay {
  date: string;
  requests: number;
  regions: Record<string, number>;
}

export interface AppGeoResponse {
  timezone: string;
  days: AppGeoDay[];
  retentionDays: number;
  regionResolver: boolean;
}

export type InternalMetricCounter = {
  labels: Record<string, string>;
  name: string;
  value: number;
};

export type InternalMetricDuration = {
  avgMs: number;
  buckets: Record<string, number>;
  count: number;
  labels: Record<string, string>;
  maxMs: number;
  minMs: number;
  name: string;
  p50Ms: number | null;
  p95Ms: number | null;
  p99Ms: number | null;
  totalMs: number;
};

export type InternalMetricsBucket = {
  counters: InternalMetricCounter[];
  durations: InternalMetricDuration[];
  end: string;
  start: string;
};

export type InternalMetricsResponse = {
  buckets?: InternalMetricsBucket[];
  config: {
    bucketCount: number;
    bucketMs: number;
    durationBucketsMs: number[];
  };
  counters: InternalMetricCounter[];
  durations: InternalMetricDuration[];
  generatedAt: string;
  process: {
    memory: {
      arrayBuffers: number;
      external: number;
      heapTotal: number;
      heapUsed: number;
      rss: number;
    };
    pid: number;
    uptimeSeconds: number;
  };
};

export type InternalApi5xxEvent = {
  durationMs: number;
  errorCode?: string;
  errorName?: string;
  hostname: string;
  id: number;
  message?: string;
  method: string;
  path: string;
  pid: number;
  requestId?: string;
  statusCode: number;
  time: string;
};

export type InternalApi5xxEventsResponse = {
  capacity: number;
  data: InternalApi5xxEvent[];
  generatedAt: string;
  hasMore: boolean;
  limit: number;
  log?: {
    ignored: number;
    parseErrors: number;
    paths: string[];
    readBytes: number;
  };
  offset: number;
  total: number;
};

export type ClientErrorIssueSummary = {
  id: number;
  versionId: number;
  hash: string;
  versionName: string;
  errorName: string;
  message: string;
  fatal: boolean;
  occurrenceCount: number;
  packageVersion?: string;
  os?: string;
  firstSeenAt: string;
  lastSeenAt: string;
  sourceMapAvailable: boolean;
};

export type ClientErrorIssueDetail = ClientErrorIssueSummary & {
  fingerprint: string;
  rawStack: string;
  componentStack?: string;
  rnu?: string;
  rn?: string;
  context?: Record<string, unknown>;
};

export type SymbolicatedSnippetLine = {
  number: number;
  text: string;
};

export type SymbolicatedSnippet = {
  source: string;
  line: number;
  column: number;
  lines: SymbolicatedSnippetLine[];
};

/** 服务端符号化结果：页面直接渲染，无需再下载 sourcemap。 */
export type SymbolicatedError = {
  stack: string;
  mappedFrames: number;
  totalFrames: number;
  firstSnippet?: SymbolicatedSnippet;
};

export const api = {
  login: (params: { email: string; pwd: string }) =>
    request<{ token?: string }>('post', '/user/login', params, {
      suppressErrorToast: true,
    }),
  logout: () =>
    request('post', '/user/logout', undefined, { suppressErrorToast: true }),
  getOAuthLoginUrl: (
    provider: 'google' | 'github',
    params: { loginFrom?: string; signupSource?: string },
  ) => {
    const query = new URLSearchParams();
    if (params.loginFrom) query.set('loginFrom', params.loginFrom);
    if (params.signupSource) query.set('signupSource', params.signupSource);
    return request<{ url: string }>(
      'get',
      `/user/oauth/${provider}/url${query.size ? `?${query}` : ''}`,
      undefined,
      {
        suppressErrorToast: true,
      },
    );
  },
  activate: (params: { token: string; pwd?: string }) =>
    request<{ userId: number; alreadyActive?: boolean }>(
      'post',
      '/user/activate',
      params,
      { suppressErrorToast: true },
    ),
  me: () => request<User>('get', '/user/me'),
  updateProfile: (params: { timezone: string }) =>
    request<{ timezone: string }>('post', '/user/profile', params),
  // Unauthenticated, and silent on failure: a missing version line in the
  // footer is not worth an error toast.
  serverStatus: () =>
    request<ServerStatus>('get', '/status', undefined, {
      suppressErrorToast: true,
    }),
  sendEmail: (params: { email: string; captchaToken?: string }) =>
    request('post', '/user/activate/sendmail', params),
  resetpwdSendMail: (params: { email: string; captchaToken?: string }) =>
    request('post', '/user/resetpwd/sendmail', params),
  register: (params: {
    email: string;
    emailCode: string;
    pwd: string;
    name: string;
    timezone: string;
    signupSource?: string;
  }) =>
    request<{ token: string }>('post', '/user/register', params, {
      suppressErrorToast: true,
    }),
  sendRegisterEmailCode: (params: { email: string; captchaToken?: string }) =>
    request('post', '/user/register/email-code', params),
  resetPwd: (params: { token: string; newPwd: string }) =>
    request('post', '/user/resetpwd/reset', params),
  requestEmailChange: (params: { newEmail: string; pwd: string }) =>
    request<{ message: string }>('post', '/user/email/change-request', params, {
      suppressErrorToast: true,
    }),
  confirmEmailChange: (params: { token: string }) =>
    request<{ token: string; userId: number }>(
      'post',
      '/user/email/confirm',
      params,
      { suppressErrorToast: true },
    ),
  revertEmailChange: (params: { token: string }) =>
    request<{ userId: number }>('post', '/user/email/revert', params, {
      suppressErrorToast: true,
    }),
  changePassword: (params: { currentPwd: string; newPwd: string }) =>
    request<{ token: string; userId: number }>(
      'post',
      '/user/password/change',
      params,
      { suppressErrorToast: true },
    ),
  // app
  appList: () => request<{ data: App[] }>('get', '/app/list'),
  getApp: (appId: number) => request<App>('get', `/app/${appId}`),
  deleteApp: (appId: number) => request('delete', `/app/${appId}`),
  createApp: (params: { name: string; platform: string }) =>
    request<{ id: number }>('post', '/app/create', params).then((response) => {
      if (!response) throw Error('Failed to create app');
      return response.id;
    }),
  updateApp: (
    appId: number,
    params: Omit<App, 'appKey' | 'checkCount' | 'id' | 'platform'>,
  ) => request('put', `/app/${appId}`, params),
  // package
  getPackages: (appId: number) =>
    request<{ data: Package[]; count: number }>(
      'get',
      `/app/${appId}/package/list?limit=1000`,
    ),
  // When only the count is needed, skip the 1000-row package list; the
  // account page asks this for every app.
  getPackageCount: (appId: number) =>
    request<{ data: Package[]; count: number }>(
      'get',
      `/app/${appId}/package/list?limit=1`,
    ).then((response) => response.count ?? response.data?.length ?? 0),
  updatePackage: ({
    appId,
    packageId,
    params,
  }: {
    appId: number;
    packageId: number;
    params: {
      note?: string;
      status?: Package['status'];
      versionId?: number | null;
    };
  }) => request('put', `/app/${appId}/package/${packageId}`, params),
  deletePackage: ({ appId, packageId }: { appId: number; packageId: number }) =>
    request('delete', `/app/${appId}/package/${packageId}`),
  deletePackages: ({
    appId,
    packageIds,
  }: {
    appId: number;
    packageIds: number[];
  }) => request('delete', `/app/${appId}/package`, { packageIds }),
  // version
  getVersions: ({
    appId,
    offset = 0,
    limit = 1000,
  }: {
    appId: number;
    offset?: number;
    limit?: number;
  }) =>
    request<{ data: Version[]; count: number }>(
      'get',
      `/app/${appId}/version/list?offset=${offset}&limit=${limit}`,
    ),
  updateVersion: ({
    versionId,
    appId,
    params,
  }: {
    versionId: number;
    appId: number;
    params: Partial<Omit<Version, 'id' | 'packages'>>;
  }) => request('put', `/app/${appId}/version/${versionId}`, params),
  deleteVersion: ({ appId, versionId }: { appId: number; versionId: number }) =>
    request('delete', `/app/${appId}/version/${versionId}`),
  deleteVersions: ({
    appId,
    versionIds,
  }: {
    appId: number;
    versionIds: number[];
  }) =>
    request<{ count: number }>('delete', `/app/${appId}/version`, {
      versionIds,
    }),
  // binding
  getBinding: (appId: number) =>
    request<{ data: Binding[] }>('get', `/app/${appId}/binding`),
  upsertBinding: ({
    appId,
    versionId,
    packageId,
    rollout,
    config,
  }: {
    appId: number;
    versionId: number;
    packageId: number;
    rollout?: number | null;
    config?: Record<string, any>;
  }) =>
    request('post', `/app/${appId}/binding/`, {
      versionId,
      rollout,
      config,
      packageId,
    }),
  upsertBindings: ({ appId, ...params }: UpsertBindingsParams) =>
    request('post', `/app/${appId}/binding/`, params),
  deleteBinding: ({ appId, bindingId }: { appId: number; bindingId: number }) =>
    request('delete', `/app/${appId}/binding/${bindingId}`),
  // Patch generation status; older servers without this endpoint degrade
  // silently (404 -> no tag)
  getDiffStatus: (appId: number) =>
    request<{ data: BindingDiffStatus[] }>(
      'get',
      `/app/${appId}/binding/diffStatus`,
      undefined,
      { suppressErrorToast: true },
    ),
  // audit logs
  getAuditLogs: ({
    offset = 0,
    limit = 20,
    startDate,
    endDate,
  }: {
    offset?: number;
    limit?: number;
    startDate?: string;
    endDate?: string;
  }) => {
    const params = new URLSearchParams({
      offset: String(offset),
      limit: String(limit),
    });
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
    // The total field is named differently across server generations (count / total); keep both
    return request<{ data: AuditLog[]; count?: number; total?: number }>(
      'get',
      `/audit/logs?${params.toString()}`,
    );
  },
  // order
  createOrder: (params: { tier?: string }) =>
    request<{ payUrl: string }>('post', '/orders', params),
  cancelSubscription: () =>
    request<{ message: string }>('post', '/orders/cancel').then((res) => {
      queryClient.setQueryData<User>(['userInfo'], (user) =>
        user ? { ...user, cancelAtPeriodEnd: true } : user,
      );
      return res;
    }),
  // Stripe Customer Portal: invoice history, billing details, payment method.
  openBillingPortal: () =>
    request<{ url: string }>('post', '/orders/portal', undefined, {
      suppressErrorToast: true,
    }),
  resumeSubscription: () =>
    request<{ message: string }>('post', '/orders/resume').then((res) => {
      queryClient.setQueryData<User>(['userInfo'], (user) =>
        user ? { ...user, cancelAtPeriodEnd: false } : user,
      );
      return res;
    }),
  // global metrics
  getGlobalMetrics: (params: {
    start: string;
    end: string;
    mode?: 'pv' | 'uv';
  }) =>
    request<{
      dict: string[];
      data: Array<{ time: string; data: Array<[number, number]> }>;
    }>(
      'get',
      `/metrics/global?start=${encodeURIComponent(params.start)}&end=${encodeURIComponent(params.end)}&mode=${params.mode || 'pv'}`,
    ),
  getAppMetrics: (params: { appKey: string; start: string; end: string }) =>
    request<{
      dict: string[];
      data: Array<{ time: string; data: Array<[number, number]> }>;
    }>(
      'get',
      `/metrics/app?appKey=${encodeURIComponent(params.appKey)}&start=${encodeURIComponent(params.start)}&end=${encodeURIComponent(params.end)}`,
    ),
  // Completed update checks per region per day (UTC+8 calendar day; today
  // is a live running total)
  getAppGeo: (params: { appKey: string; days: number }) =>
    request<AppGeoResponse>(
      'get',
      `/metrics/app/geo?appKey=${encodeURIComponent(params.appKey)}&days=${params.days}`,
    ),
  // The three per-app insight endpoints below share geo's authorization
  // boundary. When the analytics store is down the server answers 503 with
  // analyticsUnavailableMessage, which each panel shows in place rather than
  // as a global toast.
  getAppTraffic: (params: { appKey: string; days: number }) =>
    request<AppTrafficResponse>(
      'get',
      `/metrics/app/traffic?appKey=${encodeURIComponent(params.appKey)}&days=${params.days}`,
      undefined,
      { suppressErrorToast: true },
    ),
  getAppEventBreakdown: (params: { appKey: string; days: number }) =>
    request<AppEventBreakdownResponse>(
      'get',
      `/metrics/app/events/breakdown?appKey=${encodeURIComponent(params.appKey)}&days=${params.days}`,
      undefined,
      { suppressErrorToast: true },
    ),
  getAppFailureDevices: (params: {
    appKey: string;
    days: number;
    hash?: string;
  }) =>
    request<AppFailureDevicesResponse>(
      'get',
      `/metrics/app/events/devices?appKey=${encodeURIComponent(params.appKey)}&days=${params.days}${params.hash ? `&hash=${encodeURIComponent(params.hash)}` : ''}`,
      undefined,
      { suppressErrorToast: true },
    ),
  getAppVersionFunnel: (params: { appKey: string; days: number }) =>
    request<VersionFunnelResponse>(
      'get',
      `/metrics/app/versions?appKey=${encodeURIComponent(params.appKey)}&days=${params.days}`,
      undefined,
      { suppressErrorToast: true },
    ),
  // Possible causes of elevated rollback rates. Older servers answer 404, in
  // which case the page simply shows no causes.
  getRollbackDiagnosis: (params: { appKey: string; days: number }) =>
    request<RollbackDiagnosisResponse>(
      'get',
      `/metrics/app/rollback-diagnosis?appKey=${encodeURIComponent(params.appKey)}&days=${params.days}`,
      undefined,
      { suppressErrorToast: true },
    ),
  // Client hot-update lifecycle events (version health); dict entries look like `${type}${versionName}`
  getAppEventsMetrics: (params: {
    appKey: string;
    start: string;
    end: string;
  }) =>
    request<{
      dict: string[];
      data: Array<{ time: string; data: Array<[number, number]> }>;
    }>(
      'get',
      `/metrics/app/events?appKey=${encodeURIComponent(params.appKey)}&start=${encodeURIComponent(params.start)}&end=${encodeURIComponent(params.end)}`,
    ),
  getAppEventsDaily: (params: { appKey: string; start: string; end: string }) =>
    request<{
      rows: Array<{
        date: string;
        hash: string;
        name: string | null;
        packageVersion: string;
        type: string;
        count: number;
      }>;
    }>(
      'get',
      `/metrics/app/events/daily?appKey=${encodeURIComponent(params.appKey)}&start=${encodeURIComponent(params.start)}&end=${encodeURIComponent(params.end)}`,
    ),
  getClientErrors: (params: {
    appId: number;
    start: string;
    end: string;
    offset?: number;
    limit?: number;
    hash?: string;
    fatal?: boolean;
  }) => {
    const query = new URLSearchParams({
      start: params.start,
      end: params.end,
      offset: String(params.offset ?? 0),
      limit: String(params.limit ?? 20),
    });
    if (params.hash) query.set('hash', params.hash);
    if (params.fatal !== undefined) query.set('fatal', String(params.fatal));
    return request<{ data: ClientErrorIssueSummary[]; count: number }>(
      'get',
      `/app/${params.appId}/errors?${query.toString()}`,
    );
  },
  getClientError: (appId: number, issueId: number) =>
    request<ClientErrorIssueDetail>('get', `/app/${appId}/errors/${issueId}`),
  // 失败场景（无 sourcemap / 存储暂不可用 / 旧服务端没有该路由）由错误详情
  // 抽屉就地提示，不值得全局弹一次 toast。
  getSymbolicatedError: (appId: number, issueId: number) =>
    request<SymbolicatedError>(
      'get',
      `/app/${appId}/errors/${issueId}/symbolicated`,
      undefined,
      { suppressErrorToast: true },
    ),
  getInternalMetrics: (params?: {
    baseUrl?: string;
    suppressErrorToast?: boolean;
  }) =>
    request<InternalMetricsResponse>('get', '/metrics/internal', undefined, {
      baseUrl: params?.baseUrl,
      suppressErrorToast: params?.suppressErrorToast,
    }),
  getInternalApi5xxEvents: (params?: {
    baseUrl?: string;
    limit?: number;
    offset?: number;
    suppressErrorToast?: boolean;
  }) => {
    const query: Record<string, number> = {};
    if (params?.offset !== undefined) {
      query.offset = params.offset;
    }
    if (params?.limit !== undefined) {
      query.limit = params.limit;
    }
    return request<InternalApi5xxEventsResponse>(
      'get',
      '/metrics/internal/5xx-events',
      Object.keys(query).length > 0 ? query : undefined,
      {
        baseUrl: params?.baseUrl,
        suppressErrorToast: params?.suppressErrorToast,
      },
    );
  },
  // members / workspaces
  listMembers: () =>
    request<{ data: AccountMember[] }>('get', '/member/list', undefined, {
      suppressErrorToast: true,
    }),
  inviteMember: (params: {
    email: string;
    role: MemberRole;
    appIds?: number[] | null;
  }) => request<{ id: number }>('post', '/member/invite', params),
  updateMember: (
    id: number,
    params: { role?: MemberRole; appIds?: number[] | null },
  ) => request('put', `/member/${id}`, params),
  removeMember: (id: number) => request('delete', `/member/${id}`),
  listWorkspaces: () =>
    request<{ data: Workspace[] }>('get', '/member/workspaces', undefined, {
      suppressErrorToast: true,
    }),
  acceptInvite: (accountId: number) =>
    request('post', '/member/accept', { accountId }),
  leaveWorkspace: (accountId: number) =>
    request('post', '/member/leave', { accountId }),
  // app ownership transfers
  listAppTransfers: () =>
    request<{ data: AppTransfer[] }>('get', '/app-transfer/list', undefined, {
      suppressErrorToast: true,
    }),
  initiateAppTransfer: (params: { appId: number; email: string }) =>
    request<{ id: number; expiresAt: string }>(
      'post',
      '/app-transfer/initiate',
      params,
    ),
  acceptAppTransfer: (id: number) =>
    request<{ message: string; appId: number }>(
      'post',
      `/app-transfer/${id}/accept`,
    ),
  cancelAppTransfer: (id: number) =>
    request('post', `/app-transfer/${id}/cancel`),
  // API Token
  createApiToken: (params: {
    name: string;
    permissions?: { read?: boolean; write?: boolean; delete?: boolean };
    scopes?: string[];
    appIds?: number[];
    expiresAt?: string;
  }) => request<ApiToken>('post', '/api-token/create', params),
  listApiTokens: () => request<{ data: ApiToken[] }>('get', '/api-token/list'),
  revokeApiToken: (tokenId: number) =>
    request<{ message: string }>('delete', `/api-token/${tokenId}`),
  // MCP connections (external agents)
  createMcpToken: (params: {
    name: string;
    clientId: string;
    scopes?: string[];
    appIds?: number[];
    expiresAt?: string;
  }) => request<McpToken>('post', '/mcp-connection/create', params),
  listMcpTokens: () =>
    request<{ data: McpToken[] }>('get', '/mcp-connection/list'),
  revokeMcpToken: (tokenId: number) =>
    request<{ message: string }>('delete', `/mcp-connection/${tokenId}`),
};
