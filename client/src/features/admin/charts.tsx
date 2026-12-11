import { useState } from 'react';
import { useI18n } from '@/i18n';

/**
 * Single-series charts for the admin analytics (dataviz method: one hue — brand gold, ≥3:1 on the dark
 * surface — thin marks with 4px rounded data ends on the baseline, 2px gaps, recessive grid, hover
 * tooltips, and a table view so nothing depends on the graphic alone).
 */
export function DailyBars({
  data,
  format,
  label,
}: {
  data: { date: string; value: number }[];
  format: (n: number) => string;
  label: string;
}) {
  const { formatDate } = useI18n();
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const H = 180;
  const W = Math.max(data.length * 14, 280);
  const bar = W / data.length;
  const ticks = [0, 0.5, 1].map((f) => f * max);
  const active = hover !== null ? data[hover] : null;
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-[0.85rem] text-ivory">{label}</figcaption>
      <div className="relative" onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H + 18}`} className="h-56 w-full" preserveAspectRatio="none" role="img" aria-label={label}>
          {ticks.map((v) => (
            <line
              key={v}
              x1={0}
              x2={W}
              y1={H - (v / max) * H + 0.5}
              y2={H - (v / max) * H + 0.5}
              stroke="var(--color-line-soft)"
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {data.map((d, i) => {
            const h = (d.value / max) * H;
            const w = Math.max(bar - 2, 1);
            return (
              <g key={d.date}>
                <rect x={i * bar} y={0} width={bar} height={H} fill="transparent" onMouseEnter={() => setHover(i)} />
                {h > 0 && (
                  <path
                    d={`M${i * bar + 1},${H} V${H - h + Math.min(4, h)} q0,-${Math.min(4, h)} ${Math.min(4, w / 2)},-${Math.min(4, h)} H${i * bar + 1 + w - Math.min(4, w / 2)} q${Math.min(4, w / 2)},0 ${Math.min(4, w / 2)},${Math.min(4, h)} V${H} Z`}
                    fill={hover === i ? 'var(--color-gold-light)' : 'var(--color-gold)'}
                    pointerEvents="none"
                  />
                )}
              </g>
            );
          })}
        </svg>
        {active && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-sm border border-line bg-noir-elevated px-3 py-2 text-[0.8rem] whitespace-nowrap shadow-lg"
            style={{ left: `${(((hover ?? 0) + 0.5) / data.length) * 100}%` }}
          >
            <span className="block text-muted">
              {formatDate(`${active.date}T12:00:00Z`, { day: 'numeric', month: 'short', timeZone: 'UTC' })}
            </span>
            <span className="text-ivory tabular">{format(active.value)}</span>
          </div>
        )}
        <div className="flex justify-between text-[0.7rem] text-muted tabular">
          <span>{data[0] && formatDate(`${data[0].date}T12:00:00Z`, { day: 'numeric', month: 'short', timeZone: 'UTC' })}</span>
          <span aria-hidden>↑ {format(max)}</span>
          <span>
            {data.at(-1) && formatDate(`${data.at(-1)!.date}T12:00:00Z`, { day: 'numeric', month: 'short', timeZone: 'UTC' })}
          </span>
        </div>
      </div>
    </figure>
  );
}

/** Ranked horizontal bars with the value written at the end of each bar. */
export function RankedBars({
  rows,
  format,
  label,
}: {
  rows: { key: string; name: string; value: number }[];
  format: (n: number) => string;
  label: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="text-[0.85rem] text-ivory">{label}</figcaption>
      <ul className="flex flex-col gap-2">
        {rows.map((r) => (
          <li
            key={r.key}
            className="grid grid-cols-[minmax(6rem,10rem)_1fr] items-center gap-3 text-[0.85rem]"
            title={`${r.name}: ${format(r.value)}`}
          >
            <span className="truncate text-muted">{r.name}</span>
            <span className="flex items-center gap-2">
              <span
                className="h-3 rounded-r-[4px] bg-gold"
                style={{ width: `${Math.max((r.value / max) * 100, r.value > 0 ? 1 : 0)}%` }}
              />
              <span className="shrink-0 text-ivory tabular">{format(r.value)}</span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
