import type { ReactNode } from 'react';
import { cn } from '@/utils/helper';

/** Raw content in detail views (JSON, stacks, user agents). Wraps by default; limit the height in className. */
export function CodeBlock({
  className,
  wrap = true,
  children,
}: {
  className?: string;
  /** Turn wrapping off for source snippets that must keep their indentation; they scroll sideways instead */
  wrap?: boolean;
  children: ReactNode;
}) {
  return (
    <pre
      className={cn(
        'm-0 overflow-auto rounded-lg border border-border-secondary bg-slate-50 p-3 font-mono text-xs',
        wrap ? 'whitespace-pre-wrap break-all' : undefined,
        className,
      )}
    >
      {children}
    </pre>
  );
}
