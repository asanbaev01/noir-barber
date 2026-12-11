import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { useSession } from '@/features/auth/session';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { useFavorites, useToggleFavorite } from './api';

/** Shown to signed-in customers only; stored server-side on the user's profile. */
export function FavoriteButton({ barberId }: { barberId: string }) {
  const { t } = useI18n();
  const toast = useToast();
  const { user } = useSession();
  const favorites = useFavorites();
  const toggle = useToggleFavorite();
  if (user?.role !== 'customer' || !favorites.data) return null;
  const on = favorites.data.some((b) => b.id === barberId);
  return (
    <Button
      variant="secondary"
      size="lg"
      aria-pressed={on}
      leftIcon={<Heart className={cn(on && 'fill-gold text-gold')} />}
      loading={toggle.isPending}
      onClick={() =>
        toggle.mutate(
          { barberId, favorite: !on },
          {
            onSuccess: () => toast.success(on ? t('account.favorites.removed') : t('account.favorites.added')),
            onError: () => toast.error(t('auth.errors.generic')),
          },
        )
      }
    >
      {on ? t('account.favorites.remove') : t('account.favorites.add')}
    </Button>
  );
}
