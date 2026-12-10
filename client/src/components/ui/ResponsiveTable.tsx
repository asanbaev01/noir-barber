import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
  align?: 'left' | 'right';
  /** Shown as the card title on mobile instead of a label/value row. */
  primary?: boolean;
}

interface Props<T> {
  caption: string;
  columns: Column<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  /** Optional custom mobile card. Default: primary column as title + label/value list. */
  renderCard?: (row: T) => ReactNode;
  actions?: (row: T) => ReactNode;
  empty?: ReactNode;
  className?: string;
}

/**
 * A real <table> from md upward; a stack of cards on phones.
 * Every dashboard list uses this so mobile never gets a horizontally scrolling table.
 */
export function ResponsiveTable<T>({ caption, columns, rows, getRowId, renderCard, actions, empty, className }: Props<T>) {
  if (rows.length === 0 && empty) return <>{empty}</>;
  const primary = columns.find((c) => c.primary) ?? columns[0];
  const rest = columns.filter((c) => c !== primary);

  return (
    <div className={className}>
      <div className="hidden overflow-x-auto rounded-md border border-line-soft md:block">
        <table className="w-full border-collapse text-left text-[0.9rem]">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-noir-surface">
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  className={cn(
                    'px-3 py-3.5 text-[0.65rem] lg:px-5 font-semibold tracking-[0.18em] text-muted uppercase',
                    c.align === 'right' && 'text-right',
                    c.className,
                  )}
                >
                  {c.header}
                </th>
              ))}
              {actions && (
                <th scope="col" className="w-px px-3 lg:px-5">
                  <span className="sr-only">—</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={getRowId(row)} className="border-t border-line-soft transition-colors hover:bg-white/[0.02]">
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={cn(
                      'px-3 py-4 align-middle lg:px-5',
                      c.align === 'right' && 'text-right whitespace-nowrap tabular',
                      c.className,
                    )}
                  >
                    {c.cell(row)}
                  </td>
                ))}
                {actions && <td className="px-3 py-4 text-right whitespace-nowrap lg:px-5">{actions(row)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul aria-label={caption} className="flex flex-col gap-3 md:hidden">
        {rows.map((row) => (
          <li key={getRowId(row)} className="rounded-md border border-line-soft bg-noir-surface p-4">
            {renderCard ? (
              renderCard(row)
            ) : (
              <>
                {primary && <div className="mb-3 text-ivory">{primary.cell(row)}</div>}
                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-[0.85rem]">
                  {rest.map((c) => (
                    <div key={c.key} className="contents">
                      <dt className="text-[0.65rem] font-semibold tracking-[0.16em] text-muted uppercase">{c.header}</dt>
                      <dd className="text-right text-ivory/90">{c.cell(row)}</dd>
                    </div>
                  ))}
                </dl>
                {actions && <div className="mt-4 flex justify-end gap-2 border-t border-line-soft pt-3">{actions(row)}</div>}
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
