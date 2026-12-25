import type { ReactNode } from 'react';
import { cn } from '@/utils/helper';

interface PageContainerProps {
  /** Page heading. */
  title?: ReactNode;
  /** Supporting text under the heading. */
  description?: ReactNode;
  /** Actions on the right of the heading row; filters go in the TablePanel toolbar. */
  extra?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Page container: shared max width, centring and heading; the heading sits directly on the page background. */
export function PageContainer({
  title,
  description,
  extra,
  className,
  children,
}: PageContainerProps) {
  return (
    <div className={cn('page-section', className)}>
      <PageHeader title={title} description={description} extra={extra} />
      {children}
    </div>
  );
}

/** Heading row on its own, for pages without PageContainer (such as those with the app drawer). */
export function PageHeader({
  title,
  description,
  extra,
}: Pick<PageContainerProps, 'title' | 'description' | 'extra'>) {
  if (!title && !description && !extra) {
    return null;
  }
  return (
    <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {title && (
          <h1 className="m-0 font-semibold text-text text-xl">{title}</h1>
        )}
        {description && (
          <div className="mt-1 max-w-3xl text-sm text-text-secondary">
            {description}
          </div>
        )}
      </div>
      {extra && (
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          {extra}
        </div>
      )}
    </div>
  );
}
