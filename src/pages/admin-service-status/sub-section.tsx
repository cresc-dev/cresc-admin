import type { ReactNode } from 'react';
import { cn } from '@/utils/helper';

/** A section inside a panel: title plus content, instead of a card within a card. Use divider when something sits above it. */
export function SubSection({
  title,
  divider = false,
  className,
  children,
}: {
  title: ReactNode;
  divider?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        'min-w-0',
        divider ? 'border-border-secondary border-t pt-3' : undefined,
        className,
      )}
    >
      <h3 className="mt-0 mb-3 font-medium text-sm">{title}</h3>
      {children}
    </section>
  );
}
