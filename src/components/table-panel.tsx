import type { ReactNode } from 'react';
import { cn } from '@/utils/helper';

/**
 * Table panel: the table sits flush, with title, filters and pagination in one hairline frame.
 * Use an antd Card for content that needs padding.
 */
export function TablePanel({
  title,
  extra,
  toolbar,
  className,
  children,
}: {
  title?: ReactNode;
  /** Actions on the right of the title row. */
  extra?: ReactNode;
  /** Filters; stacked on phones. */
  toolbar?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        'table-panel overflow-hidden rounded-xl border border-border-secondary bg-container',
        className,
      )}
    >
      {(title || extra) && (
        <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-border-secondary border-b px-4 py-2.5">
          <h2 className="m-0 font-medium text-[15px]">{title}</h2>
          {extra}
        </div>
      )}
      {toolbar && (
        <div className="flex flex-col gap-2 border-border-secondary border-b p-3 md:flex-row md:flex-wrap md:items-center">
          {toolbar}
        </div>
      )}
      {children}
    </section>
  );
}
