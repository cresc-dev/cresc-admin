import { cn } from '@/utils/helper';

const COLUMNS = 22;
const ROWS = 15;
/** Stops mid-rollout: about 60% of the devices have the update. */
const REACHED = 0.62;

/** Each dot is a device; lower values update earlier. Spreads from the bottom left, with random sampling on top. */
const DEVICES = Array.from({ length: COLUMNS * ROWS }, (_, index) => {
  const x = (index % COLUMNS) / (COLUMNS - 1);
  const y = Math.floor(index / COLUMNS) / (ROWS - 1);
  const distance = Math.hypot(x, 1 - y) / Math.SQRT2;
  const noise = Math.abs(Math.sin(index * 12.9898) * 43758.5453) % 1;
  return { id: index, order: distance * 0.7 + noise * 0.3 };
});

/** Decoration for the sign-in and sign-up pages: an update rolling out across devices. */
export function RolloutField({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('rollout-field', className)}>
      <div
        className="grid"
        style={{ gridTemplateColumns: `repeat(${COLUMNS}, minmax(0, 1fr))` }}
      >
        {DEVICES.map(({ id, order }) => (
          <span
            className="flex aspect-square items-center justify-center"
            key={id}
          >
            <span
              className="size-1.5 rounded-full bg-border"
              data-updated={order < REACHED || undefined}
              style={{ animationDelay: `${Math.round(order * 2600)}ms` }}
            />
          </span>
        ))}
      </div>
    </div>
  );
}
