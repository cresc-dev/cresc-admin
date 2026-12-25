import { Card, Space, Statistic, type StatisticProps, Typography } from 'antd';
import type { ReactNode } from 'react';

const { Text } = Typography;

/**
 * Shell of the ops panels at the bottom of the service status page: titled
 * with an icon, extra info at the top right, loading state. Hidden entirely on
 * error (older servers lack the endpoint); with `empty`, also hidden when
 * loading finishes without data. A panel that passes no `loading` is treated
 * as empty while loading, i.e. it appears once the data arrives.
 */
export function StatusSection({
  children,
  empty = false,
  error,
  extra,
  icon,
  loading,
  title,
  titleExtra,
}: {
  children: ReactNode;
  empty?: boolean;
  error: boolean;
  extra?: ReactNode;
  icon: ReactNode;
  loading?: boolean;
  title: ReactNode;
  /** Content appended after the title (e.g. version or role tags) */
  titleExtra?: ReactNode;
}) {
  if (error || (!loading && empty)) {
    return null;
  }
  return (
    <Card
      size="small"
      className="mt-4"
      extra={extra}
      loading={loading}
      title={
        <Space wrap>
          <span className="text-text-tertiary">{icon}</span>
          {title}
          {titleExtra}
        </Space>
      }
    >
      {children}
    </Card>
  );
}

/** One metric: a Statistic plus one detail line; anything else (progress bars, tags) goes in children. Grouped by whitespace, no card. */
export function StatCard({
  children,
  detail,
  detailType = 'secondary',
  suffix,
  title,
  value,
}: {
  children?: ReactNode;
  /** Detail line below the Statistic */
  detail?: ReactNode;
  detailType?: 'secondary' | 'warning' | 'danger';
  suffix?: ReactNode;
  title: ReactNode;
  value: StatisticProps['value'];
}) {
  return (
    <div className="min-w-0">
      <Statistic suffix={suffix} title={title} value={value} />
      {detail != null && detail !== false && (
        <Text className="text-xs" type={detailType}>
          {detail}
        </Text>
      )}
      {children}
    </div>
  );
}
