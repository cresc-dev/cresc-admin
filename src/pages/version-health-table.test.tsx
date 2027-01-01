import { afterEach, beforeEach, expect, mock, test } from 'bun:test';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { message } from 'antd';
import '@/i18n';
import { switchLanguage } from '@/i18n/catalogs';
import en from '@/i18n/locales/en.json';
import zhCN from '@/i18n/locales/zh-CN.json';
import { api } from '@/services/api';
import { RequestError } from '@/services/response';
import { getVersionHealthDevMock } from '@/services/version-health-dev-mock';
import { VersionHealthTable } from './version-health-table';
import {
  type AppEventsMetrics,
  buildVersionHealth,
  type EventType,
} from './version-health.logic';

const copy = en.version_health;
const labels: Record<EventType, string> = {
  download_success: 'downloaded',
  download_fail: 'download failed',
  patch_fail: 'patch failed',
  rollback: 'rolled back',
  mark_success: 'started',
};
const mockOf = (path: string) => getVersionHealthDevMock('get', path) as any;

const originalApi = { ...api };
const clients: QueryClient[] = [];
beforeEach(async () => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as any;
  global.ShadowRoot = class {} as any;
  await switchLanguage('en');
});
afterEach(() => {
  cleanup();
  for (const client of clients.splice(0)) client.clear();
  for (const key of Object.keys(api)) delete (api as any)[key];
  Object.assign(api, originalApi);
});

const show = (getRollbackDiagnosis: () => Promise<any>, appId = 201) => {
  const diagnosis = mock(getRollbackDiagnosis);
  api.getRollbackDiagnosis = diagnosis;
  api.getClientError = mock(async (app: number, id: number) =>
    mockOf(`/app/${app}/errors/${id}`),
  );
  const client = new QueryClient();
  clients.push(client);
  const { rows } = buildVersionHealth(
    mockOf('/metrics/app/events?') as AppEventsMetrics,
    labels,
  );
  render(
    <QueryClientProvider client={client}>
      <VersionHealthTable
        appKey="mock-app"
        appId={appId}
        start={new Date().toISOString()}
        rows={rows}
        eventTypeLabels={labels}
      />
    </QueryClientProvider>,
  );
  return diagnosis;
};
const fromMock = async () => mockOf('/metrics/app/rollback-diagnosis?days=7');
const causeTexts = () =>
  screen.getAllByTestId('rollback-cause').map((item) => item.textContent ?? '');

test('an elevated row opens to its causes, likely ones first', async () => {
  show(fromMock);
  // 3.9.0, 3.8.0 on two packages; 3.7.2 has no rollbacks
  const links = await screen.findAllByText(copy.causes);
  expect(links).toHaveLength(3);
  expect(screen.queryByTestId('rollback-cause')).toBeNull();

  fireEvent.click(links[0]!);
  const causes = causeTexts();
  expect(causes).toHaveLength(4);
  expect(causes[0]).toContain(copy.cause_js_title);
  expect(causes[0]).toContain('2 more not listed');
  expect(causes[1]).toContain(copy.cause_bundle_title);
  expect(causes[1]).toContain('update 96, native package 99');
  expect(causes[2]).toContain(copy.cause_deps_title);
  expect(causes[3]).toContain('49 of 60 rollbacks (81.7%)');
});

test('a fatal error opens the error details', async () => {
  show(fromMock);
  fireEvent.click((await screen.findAllByText(copy.causes))[0]!);
  fireEvent.click(
    screen.getByText("TypeError: Cannot read property 'locale' of undefined"),
  );
  expect(await screen.findByText('mock-fingerprint-9001')).not.toBeNull();
  expect(api.getClientError).toHaveBeenCalledWith(201, 9001);
});

test('samples are named as such and a missing JS error is not called native', async () => {
  show(fromMock);
  fireEvent.click((await screen.findAllByText(copy.causes))[1]!);
  const causes = causeTexts();
  expect(causes[0]).toContain('10.58.1; fixed in 10.62.3');
  expect(causes[1]).toContain('11 of 12 sampled rollbacks');
  expect(causes[1]).toContain('not a full count');
  expect(causes[2]).toContain('does not mean the crash is native');
});

test('a row with only unknown findings says that no clue was found', async () => {
  show(fromMock);
  fireEvent.click((await screen.findAllByText(copy.causes))[2]!);
  expect(screen.queryByTestId('rollback-cause')).toBeNull();
  expect(screen.getByText(copy.cause_none)).not.toBeNull();
});

test('an older server leaves the table as it is, without a toast or a retry', async () => {
  const originalToast = message.error;
  const toast = mock(() => undefined);
  message.error = toast as any;
  const diagnosis = show(async () => {
    throw new RequestError('Not Found', 404);
  });
  await waitFor(() =>
    expect(clients[0]!.getQueryCache().getAll()[0]?.state.status).toBe('error'),
  );
  expect(diagnosis).toHaveBeenCalledTimes(1);
  expect(toast).not.toHaveBeenCalled();
  expect(screen.queryByText(copy.causes)).toBeNull();
  expect(screen.getByText('3.9.0')).not.toBeNull();
  message.error = originalToast;
});

test('blocked updates have their own column outside the failure colour', async () => {
  show(fromMock);
  await screen.findAllByText(copy.causes);
  expect(screen.getAllByText(copy.blocked).length).toBeGreaterThan(0);
  // (14 + 1) in each of 12 hours
  const cell = screen.getByText('180');
  expect(cell.closest('.text-red-500')).toBeNull();
  expect(screen.getByText('60').className).toContain('text-red-500');
  expect(screen.getByText('62.5%')).not.toBeNull();
});

test('Chinese copy uses full-width punctuation', () => {
  const halfWidth = /[\u4e00-\u9fff][,;:!?()]|[,;:!?()][\u4e00-\u9fff]/;
  const copyKeys = Object.entries(zhCN.version_health).filter(([key]) =>
    /^(cause|blocked|rollback_hint)/.test(key),
  );
  expect(copyKeys.length).toBeGreaterThan(30);
  for (const [key, value] of copyKeys) {
    expect({ key, value, halfWidth: halfWidth.test(value) }).toEqual({
      key,
      value,
      halfWidth: false,
    });
  }
});
