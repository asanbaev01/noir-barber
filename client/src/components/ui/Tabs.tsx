import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { m } from 'framer-motion';
import { cn } from '@/lib/cn';
import { transitions } from '@/lib/motion';

export interface TabItem {
  id: string;
  label: ReactNode;
  content: ReactNode;
}

interface Props {
  items: TabItem[];
  label: string;
  defaultTab?: string;
  className?: string;
}

/** WAI-ARIA tabs with roving focus (arrow keys, Home, End) and an animated gold indicator. */
export function Tabs({ items, label, defaultTab, className }: Props) {
  const baseId = useId();
  const [active, setActive] = useState(defaultTab ?? items[0]?.id);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: KeyboardEvent, index: number) {
    let next: number | null = null;
    if (e.key === 'ArrowRight') next = (index + 1) % items.length;
    if (e.key === 'ArrowLeft') next = (index - 1 + items.length) % items.length;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = items.length - 1;
    if (next === null) return;
    e.preventDefault();
    refs.current[next]?.focus();
    setActive(items[next]!.id);
  }

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-label={label}
        className="flex gap-8 overflow-x-auto border-b border-line-soft [scrollbar-width:none]"
      >
        {items.map((item, i) => {
          const selected = item.id === active;
          return (
            <button
              key={item.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              role="tab"
              type="button"
              id={`${baseId}-tab-${item.id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(item.id)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={cn(
                'relative shrink-0 pb-4 text-[0.72rem] font-semibold tracking-[0.18em] uppercase transition-colors duration-300',
                selected ? 'text-gold-light' : 'text-muted hover:text-ivory',
              )}
            >
              {item.label}
              {selected && (
                <m.span
                  layoutId={`${baseId}-indicator`}
                  transition={transitions.base}
                  className="absolute inset-x-0 -bottom-px h-px bg-gold"
                />
              )}
            </button>
          );
        })}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          role="tabpanel"
          id={`${baseId}-panel-${item.id}`}
          aria-labelledby={`${baseId}-tab-${item.id}`}
          hidden={item.id !== active}
          tabIndex={0}
          className="pt-8 focus-visible:outline-offset-8"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
