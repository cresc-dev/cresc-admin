import { useQuery } from '@tanstack/react-query';
import { Alert, Segmented, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { PageContainer } from '@/components/page-container';
import { TablePanel } from '@/components/table-panel';
import { adminApi } from '@/services/admin-api';
import { patchSearchParams } from '@/utils/helper';
import { adminKeys } from '@/utils/query-keys';
import { pickAllowed } from '@/utils/table-state';

const { Text } = Typography;

const GROUPS = ['channel', 'campaign', 'landing'] as const;
const DAYS = ['7', '30', '90', '365'] as const;

export const Component = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const groupBy = pickAllowed(searchParams.get('groupBy'), GROUPS) ?? 'channel';
  const days = pickAllowed(searchParams.get('days'), DAYS) ?? '90';
  const { data, isError, isFetching } = useQuery({
    queryKey: adminKeys.signupSources(groupBy, days),
    queryFn: () => adminApi.listSignupSources({ groupBy, days }),
  });

  // Each step shows its share of the signups in the same row
  const step = (
    key: 'withApp' | 'published' | 'paid',
  ): ColumnsType<AdminSignupSource>[number] => ({
    title: t(`admin_signup_sources.col_${key}`),
    dataIndex: key,
    width: 160,
    sorter: (a, b) => a[key] - b[key],
    render: (value: number, row) => (
      <>
        {value}{' '}
        <Text type="secondary">
          {((value / row.signups) * 100).toFixed(1)}%
        </Text>
      </>
    ),
  });

  const columns: ColumnsType<AdminSignupSource> = [
    {
      title: t(`admin_signup_sources.group_${groupBy}`),
      dataIndex: 'name',
      render: (value: string | null) =>
        value === null ? (
          <Text type="secondary">{t('admin_signup_sources.unknown')}</Text>
        ) : (
          <span className="break-all">{value}</span>
        ),
    },
    {
      title: t('admin_signup_sources.col_signups'),
      dataIndex: 'signups',
      width: 120,
      sorter: (a, b) => a.signups - b.signups,
    },
    step('withApp'),
    step('published'),
    step('paid'),
  ];

  return (
    <PageContainer
      title={t('admin_signup_sources.title')}
      description={t('admin_signup_sources.description')}
    >
      <div className="mb-4 flex flex-wrap gap-3">
        <Segmented
          value={groupBy}
          options={GROUPS.map((value) => ({
            value,
            label: t(`admin_signup_sources.group_${value}`),
          }))}
          onChange={(value) =>
            patchSearchParams(setSearchParams, { groupBy: value })
          }
        />
        <Segmented
          value={days}
          options={DAYS.map((value) => ({
            value,
            label: t('admin_signup_sources.days', { days: value }),
          }))}
          onChange={(value) =>
            patchSearchParams(setSearchParams, { days: value })
          }
        />
      </div>
      {isError && (
        <Alert
          className="mb-4"
          type="error"
          showIcon
          title={t('admin_signup_sources.load_failed')}
        />
      )}
      <TablePanel>
        <Table
          dataSource={data?.data ?? []}
          columns={columns}
          rowKey={(row) => JSON.stringify(row.name)}
          size="small"
          loading={isFetching}
          pagination={{ hideOnSinglePage: true, showSizeChanger: false }}
          scroll={{ x: 800 }}
        />
      </TablePanel>
    </PageContainer>
  );
};
