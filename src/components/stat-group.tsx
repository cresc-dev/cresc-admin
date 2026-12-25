import type { ReactNode } from 'react';
import { cn } from '@/utils/helper';

/**
 * Stats side by side in one frame, separated by hairlines.
 * Set the columns in className; they must divide the tile count, or the last
 * row shows the background. Pass plain inside a panel: no frame, no hairlines.
 */
export function StatGroup({
  className,
  plain = false,
  children,
}: {
  className?: string;
  plain?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        plain
          ? 'grid gap-5 [&>div]:p-0'
          : 'grid gap-px overflow-hidden rounded-xl border border-border-secondary bg-border-secondary',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** One stat: label, big number, a one-line hint. Goes inside StatGroup. */
export function Stat({
  label,
  value,
  hint,
}: {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <div className="min-w-0 bg-container px-4 py-3.5">
      <div className="flex items-center gap-2 text-text-secondary text-xs">
        {label}
      </div>
      <div className="mt-1.5 truncate font-semibold text-2xl text-text tabular-nums leading-tight">
        {value}
      </div>
      {hint !== undefined && (
        <div className="mt-1 truncate text-text-tertiary text-xs">{hint}</div>
      )}
    </div>
  );
}
