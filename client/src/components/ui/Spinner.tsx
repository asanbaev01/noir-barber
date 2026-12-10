import { cn } from '@/lib/cn';

const sizes = { sm: 'size-3.5 border', md: 'size-5 border', lg: 'size-8 border-[1.5px]' };

interface Props {
  size?: keyof typeof sizes;
  className?: string;
  /** Accessible label. Omit when a parent already announces the busy state. */
  label?: string;
}

export function Spinner({ size = 'md', className, label }: Props) {
  return (
    <span
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn(
        'inline-block shrink-0 animate-spin rounded-full border-current border-r-transparent opacity-80 motion-reduce:animate-[spin_2.5s_linear_infinite]',
        sizes[size],
        className,
      )}
    />
  );
}
