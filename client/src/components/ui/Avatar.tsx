import { useState } from 'react';
import { Star } from 'lucide-react';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

const sizes = { sm: 'size-8 text-[0.65rem]', md: 'size-11 text-xs', lg: 'size-16 text-base', xl: 'size-24 text-xl' };

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter((w) => /^\p{L}/u.test(w))
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}

interface AvatarProps {
  name: string;
  src?: string;
  size?: keyof typeof sizes;
  ring?: boolean;
  className?: string;
}

export function Avatar({ name, src, size = 'md', ring, className }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      className={cn(
        'relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-noir-elevated font-semibold tracking-wider text-gold-light',
        ring && 'ring-1 ring-gold/50 ring-offset-2 ring-offset-noir-bg',
        sizes[size],
        className,
      )}
    >
      {src && !failed ? (
        <img src={src} alt={name} loading="lazy" onError={() => setFailed(true)} className="size-full object-cover" />
      ) : (
        <span aria-label={name} role="img">
          {initials(name)}
        </span>
      )}
    </span>
  );
}

export function Rating({ value, size = 'md', className }: { value: number; size?: 'sm' | 'md'; className?: string }) {
  const { t, formatNumber } = useI18n();
  const clamped = Math.max(0, Math.min(5, value));
  const star = size === 'sm' ? 'size-3' : 'size-4';
  return (
    <span
      role="img"
      aria-label={t('common.rating', { value: formatNumber(clamped, { maximumFractionDigits: 1 }) })}
      className={cn('relative inline-flex', className)}
    >
      <span className="flex gap-0.5 text-line-strong">
        {Array.from({ length: 5 }, (_, i) => (
          <Star key={i} aria-hidden className={cn(star, 'stroke-[1.25]')} />
        ))}
      </span>
      <span className="absolute inset-0 flex gap-0.5 overflow-hidden text-gold" style={{ width: `${(clamped / 5) * 100}%` }}>
        {Array.from({ length: 5 }, (_, i) => (
          <Star key={i} aria-hidden className={cn(star, 'shrink-0 fill-current stroke-[1.25]')} />
        ))}
      </span>
    </span>
  );
}
