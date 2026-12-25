import { Skeleton } from 'antd';
import { cn } from '@/utils/helper';

export interface SkeletonProps {
  height?: number | string;
  className?: string;
}

/** Placeholder while a chart loads. Charts sit in panels, so it has no frame of its own. */
export function ChartSkeleton({ height = 300, className }: SkeletonProps) {
  return (
    <div className={cn('flex items-center', className)} style={{ height }}>
      <Skeleton active paragraph={{ rows: 4 }} title={{ width: '30%' }} />
    </div>
  );
}
