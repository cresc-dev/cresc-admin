import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { PageContainer } from '@/components/page-container';
import { api } from '@/services/api';
import { serviceStatusKeys } from '@/utils/query-keys';
import { CloudRunPanel } from './cloudrun-panel';
import { QuotaAlertsPanel } from './quota-alerts-panel';
import { RedisStatusPanel } from './redis-status-panel';
import { ServiceStatusPanel } from './status-panel';
import { StorageUsagePanel } from './storage-usage-panel';
import { UserAnalyticsPanel } from './user-analytics-panel';
import { VersionHealthOverviewPanel } from './version-health-overview-panel';
import { WorkerStatsPanel } from './worker-stats-panel';

export const Component = () => {
  const { t } = useTranslation();
  const metricsQuery = useQuery({
    queryFn: () => api.getInternalMetrics({ suppressErrorToast: true }),
    queryKey: serviceStatusKeys.metrics(),
    refetchInterval: 30_000,
  });

  return (
    <PageContainer
      title={t('admin_service_status.title')}
      description={t('admin_service_status.description')}
    >
      <ServiceStatusPanel
        error={metricsQuery.error}
        isFetching={metricsQuery.isFetching}
        snapshot={metricsQuery.data}
      >
        <UserAnalyticsPanel />
        <VersionHealthOverviewPanel />
        <QuotaAlertsPanel />
        <CloudRunPanel />
        <WorkerStatsPanel />
        <RedisStatusPanel />
        <StorageUsagePanel />
      </ServiceStatusPanel>
    </PageContainer>
  );
};
