import { LineChartOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Collapse,
  Descriptions,
  Drawer,
  Space,
  Spin,
  Table,
  Typography,
} from 'antd';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { statusMeta } from '@/pages/admin-users.logic';
import { rootRouterPath } from '@/router';
import { adminApi } from '@/services/admin-api';
import { formatDateTime } from '@/utils/format';

// Collapse panels mount their children on first expansion, so package data is fetched lazily.
const AppPackagesTable = ({ appId }: { appId: number }) => {
  const { t } = useTranslation();
  const { data, isLoading } = useQuery({
    queryKey: ['adminAppPackages', appId],
    queryFn: () => adminApi.getAppPackages(appId),
  });

  const translate = (key: string, fallback: string) => {
    const value = t(key);
    return value && value !== key ? value : fallback;
  };

  return (
    <Table
      dataSource={data?.data ?? []}
      rowKey="id"
      loading={isLoading}
      pagination={{ pageSize: 5, size: 'small' }}
      size="small"
      columns={[
        {
          title: 'ID',
          dataIndex: 'id',
          key: 'id',
          width: 60,
        },
        {
          title: translate('admin_users.pkg_name', 'Package/Version'),
          dataIndex: 'name',
          key: 'name',
        },
        {
          title: 'Hash',
          dataIndex: 'hash',
          key: 'hash',
          width: 100,
          render: (hash: string) => (
            <code className="text-xs">{hash.slice(0, 8)}</code>
          ),
        },
        {
          title: 'Build',
          key: 'build',
          render: (_, record) => record.buildTime || '-',
        },
        {
          title: translate('admin_users.col_status', 'Status'),
          dataIndex: 'status',
          key: 'status',
          width: 80,
        },
        {
          title: translate('admin_users.col_note', 'Note'),
          dataIndex: 'note',
          key: 'note',
        },
      ]}
    />
  );
};

export const UserDetailDrawer = ({
  userId,
  open,
  onClose,
  isMobile,
  t,
  zIndex,
}: {
  userId: number | null;
  open: boolean;
  onClose: () => void;
  isMobile: boolean;
  t?: (key: string) => string;
  zIndex?: number;
}) => {
  const { data, isLoading } = useQuery({
    queryKey: ['adminUserDetail', userId],
    queryFn: () => (userId ? adminApi.getUserDetail(userId) : null),
    enabled: !!userId && open,
  });

  const translate = (key: string, fallback: string) => {
    if (t) {
      const value = t(key);
      if (value && value !== key) return value;
    }
    return fallback;
  };
  const renderChecks = (value: number | null | undefined) =>
    value == null ? '-' : `${value} pv`;

  const detail = data;

  return (
    <Drawer
      title={translate('admin_users.detail_title', 'User Detail')}
      width={isMobile ? '100%' : 720}
      zIndex={zIndex}
      onClose={onClose}
      open={open}
      destroyOnHidden
    >
      <Spin spinning={isLoading}>
        {detail && (
          <Space direction="vertical" size="large" className="w-full">
            <Descriptions
              title={translate('admin_users.basic_info', 'Basic Info')}
              bordered
              column={isMobile ? 1 : 2}
            >
              <Descriptions.Item label="ID">{detail.user.id}</Descriptions.Item>
              <Descriptions.Item
                label={translate('admin_users.col_name', 'Username')}
              >
                {detail.user.name}
              </Descriptions.Item>
              <Descriptions.Item
                label={translate('admin_users.col_email', 'Email')}
                span={2}
              >
                {detail.user.email}
              </Descriptions.Item>
              <Descriptions.Item
                label={translate('admin_users.col_status', 'Status')}
              >
                <Badge
                  status={
                    statusMeta(
                      detail.user.status,
                      (key) => translate(key, key),
                      detail.user.suspended,
                    ).badge
                  }
                  text={[
                    statusMeta(
                      detail.user.status,
                      (key) => translate(key, key),
                      detail.user.suspended,
                    ).label,
                    detail.user.updatesStopped &&
                      translate(
                        'admin_users.updates_stopped_label',
                        'Updates stopped',
                      ),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                />
              </Descriptions.Item>
              <Descriptions.Item
                label={translate('admin_users.col_tier', 'Tier')}
              >
                {detail.user.tier}
              </Descriptions.Item>
              <Descriptions.Item
                label={translate('admin_users.col_tier_expires', 'Expiry')}
                span={2}
              >
                {formatDateTime(detail.user.tierExpiresAt)}
              </Descriptions.Item>
              <Descriptions.Item
                label={translate('admin_users.col_created', 'Registered At')}
              >
                {formatDateTime(detail.user.createdAt)}
              </Descriptions.Item>
              <Descriptions.Item
                label={translate(
                  'admin_users.last_operation',
                  'Last Operation',
                )}
              >
                {formatDateTime(detail.activity?.lastOperationAt)}
              </Descriptions.Item>
              <Descriptions.Item
                label={translate(
                  'admin_users.dormant_marked_at',
                  'Dormant Marked At',
                )}
                span={2}
              >
                {formatDateTime(detail.activity?.dormantMarkedAt)}
              </Descriptions.Item>
            </Descriptions>

            <Descriptions
              title={translate('admin_users.quota_usage', 'Quota & PV Usage')}
              bordered
              column={isMobile ? 1 : 2}
            >
              <Descriptions.Item
                label={translate('admin_users.pv_limit', 'Daily Limit')}
              >
                {renderChecks(detail.quotaDetail.limit.pv)}
              </Descriptions.Item>
              <Descriptions.Item
                label={translate('admin_users.today_used', 'Today Used')}
              >
                {renderChecks(detail.quotaDetail.todayUsed)}
              </Descriptions.Item>
              <Descriptions.Item
                label={translate('admin_users.today_remaining', 'Remaining')}
              >
                {renderChecks(detail.quotaDetail.todayRemaining)}
              </Descriptions.Item>
              <Descriptions.Item
                label={translate('admin_users.avg_7_days', '7d Avg')}
              >
                {renderChecks(detail.quotaDetail.last7Days?.avg)}
              </Descriptions.Item>
              <Descriptions.Item
                label={translate(
                  'admin_users.last_7_days_details',
                  'Last 7 Days Details',
                )}
                span={2}
              >
                {detail.quotaDetail.last7Days
                  ? detail.quotaDetail.last7Days.counts
                      .slice()
                      .reverse()
                      .map((count, index) => (
                        // eslint-disable-next-line react/no-array-index-key -- list order is static
                        <span key={index} className="mr-3 inline-block">
                          Day {index + 1}: <strong>{count}</strong>
                        </span>
                      ))
                  : '-'}
              </Descriptions.Item>
              <Descriptions.Item
                label={translate('admin_users.app_limit', 'App Limit')}
              >
                {detail.apps.length} / {detail.quotaDetail.limit.app}
              </Descriptions.Item>
              <Descriptions.Item
                label={translate('admin_users.package_limit', 'Package Limit')}
              >
                {detail.quotaDetail.limit.package} pkg
              </Descriptions.Item>
            </Descriptions>

            {detail.user.expiredPlan && (
              <Descriptions
                title={translate(
                  'admin_users.expired_plan',
                  'Custom Plan Before Expiry',
                )}
                bordered
                column={isMobile ? 1 : 2}
              >
                <Descriptions.Item
                  label={translate('admin_users.col_tier', 'Tier')}
                >
                  {detail.user.expiredPlan.tier}
                </Descriptions.Item>
                <Descriptions.Item
                  label={translate('admin_users.col_tier_expires', 'Expiry')}
                >
                  {formatDateTime(detail.user.expiredPlan.tierExpiresAt)}
                </Descriptions.Item>
                <Descriptions.Item
                  label={translate(
                    'admin_users.col_custom_quota',
                    'Custom Quota',
                  )}
                  span={2}
                >
                  <Typography.Paragraph
                    copyable
                    className="mb-0! whitespace-pre-wrap font-mono text-xs"
                  >
                    {JSON.stringify(detail.user.expiredPlan.quota, null, 2)}
                  </Typography.Paragraph>
                </Descriptions.Item>
              </Descriptions>
            )}

            <div>
              <div
                className="ant-descriptions-title"
                style={{ marginBottom: 12 }}
              >
                {translate(
                  'admin_users.apps_and_packages',
                  'Apps & Native Packages',
                )}
              </div>
              <Collapse>
                {detail.apps.map((app) => (
                  <Collapse.Panel
                    key={app.id}
                    header={
                      <div className="flex w-full justify-between pr-4 items-center">
                        <span>
                          <strong>{app.name}</strong> ({app.platform})
                        </span>
                        <Space size="middle">
                          <span>
                            PV: <strong>{app.checkCount ?? '-'}</strong>
                          </span>
                          <span>
                            {translate(
                              'admin_users.packages_count',
                              'Packages',
                            )}
                            : <strong>{app.packagesCount}</strong>
                          </span>
                          <Link
                            to={`${rootRouterPath.realtimeMetrics}?${new URLSearchParams(
                              { appKey: app.appKey },
                            ).toString()}`}
                            onClick={(event) => event.stopPropagation()}
                          >
                            <Button
                              type="link"
                              size="small"
                              icon={<LineChartOutlined />}
                              className="p-0!"
                            >
                              {translate('admin_apps.metrics', 'Metrics')}
                            </Button>
                          </Link>
                        </Space>
                      </div>
                    }
                  >
                    <Space direction="vertical" className="w-full">
                      <div className="text-xs text-gray-500 mb-2">
                        App Key: <code>{app.appKey}</code>
                      </div>
                      <AppPackagesTable appId={app.id} />
                    </Space>
                  </Collapse.Panel>
                ))}
              </Collapse>
            </div>
          </Space>
        )}
      </Spin>
    </Drawer>
  );
};
