import { createHashRouter, redirect } from 'react-router-dom';
import { AdminRoute } from './components/admin-route';
import { ErrorBoundary } from './components/error-boundary';
import MainLayout from './components/main-layout';
import { hasSession } from './services/session';
import { FEATURES } from './utils/features';
import {
  getUnauthenticatedRedirect,
  resolveLoginRedirect,
} from './utils/safe-redirect';

export const rootRouterPath = {
  home: '/',
  apps: '/apps',
  user: '/user',
  versions: (id: string) => `/apps/${id}`,
  resetPassword: (step: string) => `/reset-password/${step}`,
  activate: '/activate',
  changeEmail: '/change-email',
  revertEmail: '/revert-email',
  inactivated: '/inactivated',
  login: '/login',
  oauthCallback: '/oauth-callback',
  register: '/register',
  auditLogs: '/audit-logs',
  realtimeMetrics: '/realtime-metrics',
  versionHealth: '/version-health',
  adminConfig: '/admin-config',
  adminUsers: '/admin-users',
  adminEmailDomains: '/admin-email-domains',
  adminDeletionRecords: '/admin-deletion-records',
  adminSignupSources: '/admin-signup-sources',
  adminApps: '/admin-apps',
  adminMetrics: '/admin-metrics',
  adminServiceStatus: '/admin-service-status',
  adminErrorLogs: '/admin-error-logs',
  adminCustomOrders: '/admin-custom-orders',
  apiTokens: '/api-tokens',
  mcpConnections: '/mcp-connections',
  members: '/members',
};

// The metrics and health pages both locate the app via ?appKey; build that
// link here so no page has to encode it on its own.
export const appViewPath = (path: string, appKey?: string | null) =>
  appKey ? `${path}?${new URLSearchParams({ appKey })}` : path;

const needAuthLoader = ({ request }: { request: Request }) => {
  if (!hasSession()) {
    const { pathname, search } = new URL(request.url);
    const target = getUnauthenticatedRedirect(pathname, search);
    return target ? redirect(target) : null;
  }
  return null;
};

const publicOnlyLoader = ({ request }: { request: Request }) => {
  if (!hasSession()) {
    return null;
  }

  const { search } = new URL(request.url);
  const loginFrom = new URLSearchParams(search).get('loginFrom');
  return redirect(resolveLoginRedirect(loginFrom));
};

export const router = createHashRouter([
  {
    path: '/',
    element: <MainLayout />,
    errorElement: <ErrorBoundary />,
    children: [
      {
        index: true,
        loader: needAuthLoader,
        lazy: () => import('./pages/home'),
      },
      {
        path: 'apps',
        loader: needAuthLoader,
        lazy: () => import('./pages/apps'),
      },
      {
        // Consoles opened before sign-up needed a code still land here after registering
        path: 'welcome',
        loader: () => redirect(rootRouterPath.inactivated),
      },
      {
        path: 'reset-password/:step',
        lazy: () => import('./pages/reset-password'),
      },
      {
        path: 'activate',
        lazy: () => import('./pages/activate'),
      },
      {
        path: 'change-email',
        lazy: () => import('./pages/email-change'),
      },
      {
        path: 'revert-email',
        lazy: () => import('./pages/email-change'),
      },
      {
        path: 'inactivated',
        lazy: () => import('./pages/inactivated'),
      },
      {
        path: 'register',
        lazy: () => import('./pages/register'),
      },
      {
        path: 'login',
        loader: publicOnlyLoader,
        lazy: () => import('./pages/login'),
      },
      {
        path: 'oauth-callback',
        lazy: () => import('./pages/oauth-callback'),
      },
      {
        path: 'apps/:id',
        loader: needAuthLoader,
        lazy: () => import('./pages/manage'),
      },
      {
        path: 'user',
        loader: needAuthLoader,
        lazy: () => import('./pages/user'),
      },
      {
        path: 'audit-logs',
        loader: needAuthLoader,
        lazy: () => import('./pages/audit-logs'),
      },
      {
        path: 'members',
        loader: needAuthLoader,
        lazy: () => import('./pages/members'),
      },
      {
        path: 'realtime-metrics',
        loader: needAuthLoader,
        lazy: () => import('./pages/realtime-metrics'),
      },
      {
        path: 'version-health',
        // Unreachable while the feature flag is off
        loader: (args) => {
          if (!FEATURES.versionHealth) {
            return redirect(rootRouterPath.apps);
          }
          if (FEATURES.versionHealthMock) {
            return null;
          }
          return needAuthLoader(args);
        },
        lazy: () => import('./pages/version-health'),
      },
      {
        path: 'admin-config',
        loader: needAuthLoader,
        element: <AdminRoute />,
        children: [{ index: true, lazy: () => import('./pages/admin-config') }],
      },
      {
        path: 'admin-users',
        loader: needAuthLoader,
        element: <AdminRoute />,
        children: [{ index: true, lazy: () => import('./pages/admin-users') }],
      },
      {
        path: 'admin-deletion-records',
        loader: needAuthLoader,
        element: <AdminRoute />,
        children: [
          { index: true, lazy: () => import('./pages/admin-deletion-records') },
        ],
      },
      {
        path: 'admin-signup-sources',
        loader: needAuthLoader,
        element: <AdminRoute />,
        children: [
          { index: true, lazy: () => import('./pages/admin-signup-sources') },
        ],
      },
      {
        path: 'admin-email-domains',
        loader: needAuthLoader,
        element: <AdminRoute />,
        children: [
          { index: true, lazy: () => import('./pages/admin-email-domains') },
        ],
      },
      {
        path: 'admin-apps',
        loader: needAuthLoader,
        element: <AdminRoute />,
        children: [{ index: true, lazy: () => import('./pages/admin-apps') }],
      },
      {
        path: 'admin-metrics',
        loader: needAuthLoader,
        element: <AdminRoute />,
        children: [
          { index: true, lazy: () => import('./pages/admin-metrics') },
        ],
      },
      {
        path: 'admin-service-status',
        loader: needAuthLoader,
        element: <AdminRoute />,
        children: [
          { index: true, lazy: () => import('./pages/admin-service-status') },
        ],
      },
      {
        path: 'admin-error-logs',
        loader: needAuthLoader,
        element: <AdminRoute />,
        children: [
          { index: true, lazy: () => import('./pages/admin-error-logs') },
        ],
      },
      {
        path: 'admin-custom-orders',
        loader: needAuthLoader,
        element: <AdminRoute />,
        children: [
          { index: true, lazy: () => import('./pages/admin-custom-orders') },
        ],
      },
      {
        // Deploy panel merged into the service-status page; keep old bookmarks working
        path: 'admin-deploy',
        loader: () => redirect(rootRouterPath.adminServiceStatus),
      },
      {
        path: 'api-tokens',
        loader: needAuthLoader,
        lazy: () => import('./pages/api-tokens'),
      },
      {
        path: 'mcp-connections',
        loader: needAuthLoader,
        lazy: () => import('./pages/mcp-connections'),
      },
    ],
  },
]);
