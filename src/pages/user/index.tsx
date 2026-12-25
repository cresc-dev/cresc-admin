import { LogoutOutlined } from '@ant-design/icons';
import { useQueries } from '@tanstack/react-query';
import { Button, message, Spin } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { PageContainer } from '@/components/page-container';
import { api } from '@/services/api';
import { logout } from '@/services/auth';
import { useAppList, useUserInfo } from '@/utils/hooks';
import { PRICING_LINK } from '../../constants/links';
import { quotas } from '../../constants/quotas';
import { EmailChangeButton, PasswordChangeButton } from './account-security';
import { subscriptionControlState } from './billing';
import {
  BillingPortalButton,
  CancelResumeButton,
  UpgradeDropdown,
} from './purchase-controls';
import { QuotaDetailsPanel } from './quota-details';
import { buildQuotaUsageRows, getMaxCount } from './quota-usage';
import { TimezoneSetting } from './timezone-setting';

function UserPanel() {
  const { t } = useTranslation();
  const { user, displayExpireDay, displayRemainingDays } = useUserInfo();
  const { apps } = useAppList();
  const appList = apps ?? [];
  const versionCountQueries = useQueries({
    queries: appList.map((app) => ({
      queryKey: ['accountQuotaVersions', app.id],
      queryFn: () => api.getVersions({ appId: app.id, limit: 1 }),
      staleTime: 60_000,
    })),
  });
  const packageCountQueries = useQueries({
    queries: appList.map((app) => ({
      queryKey: ['accountQuotaPackages', app.id],
      queryFn: () => api.getPackageCount(app.id),
      staleTime: 60_000,
    })),
  });

  if (!user) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }
  const { name, email, tier, quota } = user;
  const defaultQuota = quotas[tier as keyof typeof quotas];
  const currentQuota = quota || defaultQuota;
  const appCount = appList.length;
  const versionCounts = versionCountQueries.map((query) => query.data?.count);
  const isVersionCountLoading = versionCountQueries.some(
    (query) => query.isLoading,
  );
  const packageCounts = packageCountQueries.map((query) => query.data);
  const isPackageCountLoading = packageCountQueries.some(
    (query) => query.isLoading,
  );
  const maxVersionCount = getMaxCount(versionCounts);
  const maxPackageCount = getMaxCount(packageCounts);
  const remainingChecks = user.checkQuota;
  const quotaUsageRows = buildQuotaUsageRows({
    t,
    quota: currentQuota,
    appCount,
    maxVersionCount,
    maxPackageCount,
    isVersionCountLoading,
    isPackageCountLoading,
  });
  const quotaSizeLimits = [
    {
      label: t('user.ota_bundle_size'),
      value: currentQuota.bundleSize,
    },
    {
      label: t('user.daily_checks_limit'),
      value: `${currentQuota.pv.toLocaleString()} / day`,
    },
  ];
  const handleLogout = () => {
    message.info(t('user.logged_out'));
    logout();
  };
  const { canManage: canManageSubscription, pendingCancellation } =
    subscriptionControlState(user);

  return (
    <PageContainer
      className="max-w-[960px]"
      title={t('user.account_info')}
      extra={
        <div className="flex flex-wrap gap-2">
          <Button href={PRICING_LINK} target="_blank" rel="noopener noreferrer">
            {t('user.view_pricing')}
          </Button>
          <Button icon={<LogoutOutlined />} onClick={handleLogout}>
            {t('user.logout')}
          </Button>
        </div>
      }
    >
      <SettingList>
        <SettingRow label={t('user.username')}>{name}</SettingRow>
        <SettingRow label={t('user.email')}>
          <span className="break-all">{email}</span>
        </SettingRow>
        <SettingRow label={t('user.timezone')}>
          <TimezoneSetting current={user.timezone} />
        </SettingRow>
        <SettingRow label={t('user.security_settings')}>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <EmailChangeButton currentEmail={email} />
            <PasswordChangeButton />
          </div>
        </SettingRow>
      </SettingList>

      <SettingList>
        <SettingRow
          label={t('user.subscription')}
          action={
            !quota &&
            defaultQuota && (
              <UpgradeDropdown
                currentQuota={defaultQuota}
                currentTier={tier}
                tierExpiresAt={user.tierExpiresAt}
              />
            )
          }
        >
          <span className="font-medium">{currentQuota.title}</span>
          {pendingCancellation && (
            <span className="ml-2 text-warning text-xs">
              {t('user.cancelling')}
            </span>
          )}
          {tier !== 'free' && canManageSubscription && (
            <div className="mt-0.5 text-sm text-text-tertiary">
              {t('user.upgrade_note')}
            </div>
          )}
        </SettingRow>
        <SettingRow
          label={
            pendingCancellation
              ? t('user.expiration_date')
              : t('user.next_billing')
          }
          action={
            tier !== 'free' &&
            canManageSubscription && (
              <CancelResumeButton cancelAtPeriodEnd={pendingCancellation} />
            )
          }
        >
          {displayExpireDay || t('user.not_available')}
          {displayExpireDay && pendingCancellation && displayRemainingDays && (
            <div className="mt-0.5 text-sm text-text-tertiary">
              {displayRemainingDays}
            </div>
          )}
        </SettingRow>
        <SettingRow label={t('user.billing_portal')}>
          <BillingPortalButton />
        </SettingRow>
      </SettingList>

      <QuotaDetailsPanel
        dailyQuota={currentQuota.pv}
        last7dAvg={user.last7dAvg}
        last7dCounts={user.last7dCounts}
        remainingChecks={remainingChecks}
        rows={quotaUsageRows}
        sizeLimits={quotaSizeLimits}
      />
    </PageContainer>
  );
}

function SettingList({ children }: { children: ReactNode }) {
  return (
    <div className="mb-4 divide-y divide-border-secondary rounded-xl border border-border-secondary bg-container">
      {children}
    </div>
  );
}

/** One setting: name on the left, value in the middle, action on the right; stacked on phones. */
function SettingRow({
  label,
  action,
  children,
}: {
  label: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-x-6 gap-y-1.5 px-4 py-3.5 md:min-h-[62px] md:flex-row md:items-center md:px-5">
      <div className="w-36 shrink-0 text-sm text-text-secondary">{label}</div>
      <div className="min-w-0 flex-1">{children}</div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export const Component = UserPanel;
