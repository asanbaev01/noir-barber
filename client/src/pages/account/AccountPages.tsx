import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarClock, CalendarPlus, Heart, History, MessageSquareQuote, Phone, Star, UserRound } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useParams } from 'react-router';
import { profileUpdateSchema, reviewInputSchema, type ProfileUpdateInput, type ReviewInput } from '@noir/shared/schemas';
import type { AppointmentDTO } from '@noir/shared';
import { paths } from '@/app/paths';
import { QueryState } from '@/components/data/QueryState';
import { Badge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { StatTile } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { Input, Textarea } from '@/components/ui/Input';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import {
  useCancelAppointment,
  useFavorites,
  useMyAppointment,
  useMyAppointments,
  useMyReviews,
  useSubmitReview,
  useToggleFavorite,
  useUpdateProfile,
} from '@/features/account/api';
import { AppointmentCard } from '@/features/appointments/AppointmentCard';
import { appointmentIcs, downloadIcs } from '@/features/appointments/ics';
import { useSession } from '@/features/auth/session';
import { useSettings } from '@/features/catalog/api';
import { BarberCard } from '@/features/catalog/components/BarberCard';
import { PageStack, Panel } from '@/features/dashboard/ui';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { ApiError } from '@/services/http';

const listSkeleton = (
  <div className="flex flex-col gap-4">
    <Skeleton className="h-40 w-full rounded-md" />
    <Skeleton className="h-40 w-full rounded-md" />
  </div>
);

/** Whether the customer may still cancel online (the server re-checks the same rule). */
function canCancel(a: AppointmentDTO, windowHours: number | undefined) {
  if (a.status !== 'pending' && a.status !== 'confirmed') return false;
  return new Date(a.start).getTime() - Date.now() >= (windowHours ?? 0) * 3_600_000;
}

export function AccountOverviewPage() {
  const { t } = useI18n();
  const { user } = useSession();
  const upcoming = useMyAppointments('upcoming', 1, 3);
  const history = useMyAppointments('history', 1, 1);
  const favorites = useFavorites();
  const next = upcoming.data?.data[0];
  return (
    <PageStack>
      <header className="flex flex-col gap-2">
        <span className="eyebrow">{t('dashboard.roles.customer')}</span>
        <h1 className="font-display text-display-sm text-ivory">
          {t('account.greeting', { name: user?.name.split(' ')[0] ?? '' })}
        </h1>
      </header>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile label={t('dashboard.nav.upcoming')} value={upcoming.data ? String(upcoming.data.meta.total) : '—'} />
        <StatTile label={t('dashboard.nav.history')} value={history.data ? String(history.data.meta.total) : '—'} />
        <StatTile label={t('dashboard.nav.favorites')} value={favorites.data ? String(favorites.data.length) : '—'} />
      </div>
      <Panel
        title={t('account.next')}
        action={
          <ButtonLink to={paths.book} size="sm" leftIcon={<CalendarPlus />}>
            {t('nav.book')}
          </ButtonLink>
        }
      >
        <QueryState
          query={upcoming}
          skeleton={listSkeleton}
          isEmpty={(d) => d.data.length === 0}
          empty={
            <EmptyState
              compact
              icon={<CalendarClock />}
              title={t('account.noUpcomingTitle')}
              description={t('account.noUpcomingText')}
            />
          }
          children={() => (next ? <AppointmentCard appointment={next} to={paths.appointment(next.id)} /> : null)}
        />
      </Panel>
    </PageStack>
  );
}

export function AccountAppointmentsPage({ scope }: { scope: 'upcoming' | 'history' }) {
  const { t } = useI18n();
  const [page, setPage] = useState(1);
  const query = useMyAppointments(scope, page);
  return (
    <PageStack>
      <h1 className="font-display text-display-sm text-ivory">
        {t(scope === 'upcoming' ? 'dashboard.nav.upcoming' : 'dashboard.nav.history')}
      </h1>
      <QueryState
        query={query}
        skeleton={listSkeleton}
        isEmpty={(d) => d.data.length === 0}
        empty={
          <EmptyState
            icon={scope === 'upcoming' ? <CalendarClock /> : <History />}
            title={t(scope === 'upcoming' ? 'account.noUpcomingTitle' : 'account.noHistoryTitle')}
            description={t(scope === 'upcoming' ? 'account.noUpcomingText' : 'account.noHistoryText')}
            action={<ButtonLink to={paths.book}>{t('nav.book')}</ButtonLink>}
          />
        }
        children={(d) => (
          <>
            <ul className="flex flex-col gap-4">
              {d.data.map((a) => (
                <li key={a.id}>
                  <AppointmentCard
                    appointment={a}
                    to={paths.appointment(a.id)}
                    actions={
                      a.status === 'completed' && !a.reviewed ? (
                        <ButtonLink to={paths.appointment(a.id)} size="sm" variant="secondary" leftIcon={<Star />}>
                          {t('account.review.leave')}
                        </ButtonLink>
                      ) : undefined
                    }
                  />
                </li>
              ))}
            </ul>
            <Pagination page={d.meta.page} pages={d.meta.pages} onChange={setPage} />
          </>
        )}
      />
    </PageStack>
  );
}

export function AppointmentDetailsPage() {
  const { id = '' } = useParams();
  const { t, l, locale } = useI18n();
  const toast = useToast();
  const settings = useSettings();
  const query = useMyAppointment(id);
  const cancel = useCancelAppointment();
  const [confirming, setConfirming] = useState(false);

  return (
    <PageStack>
      <Link to={paths.accountSection('upcoming')} className="eyebrow self-start text-muted hover:text-ivory">
        ← {t('dashboard.nav.upcoming')}
      </Link>
      <QueryState
        query={query}
        skeleton={<Skeleton className="h-64 w-full rounded-md" />}
        children={(a) => {
          const cancellable = canCancel(a, settings.data?.booking.cancellationWindowHours);
          const active = a.status === 'pending' || a.status === 'confirmed';
          return (
            <>
              <AppointmentCard
                appointment={a}
                actions={
                  <>
                    {active && (
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<CalendarPlus />}
                        onClick={() =>
                          downloadIcs(
                            `noir-${a.localDate}.ics`,
                            appointmentIcs(
                              a,
                              locale,
                              settings.data
                                ? { businessName: settings.data.businessName, address: l(settings.data.address) }
                                : null,
                            ),
                          )
                        }
                      >
                        {t('booking.success.calendar')}
                      </Button>
                    )}
                    {cancellable && (
                      <Button variant="danger" size="sm" onClick={() => setConfirming(true)}>
                        {t('account.cancel.action')}
                      </Button>
                    )}
                  </>
                }
              />
              {active && !cancellable && settings.data && (
                <p className="flex items-center gap-2 text-[0.9rem] text-muted">
                  <Phone aria-hidden className="size-4 text-gold" />
                  {t('account.cancel.tooLate', {
                    hours: settings.data.booking.cancellationWindowHours,
                    phone: settings.data.phone,
                  })}
                </p>
              )}
              {a.status === 'completed' && !a.reviewed && <ReviewForm appointmentId={a.id} />}
              {a.status === 'completed' && a.reviewed && (
                <p className="text-[0.9rem] text-muted">
                  {t('account.review.done')}{' '}
                  <Link to={paths.accountSection('reviews')} className="text-gold-light link-underline">
                    {t('dashboard.nav.myReviews')}
                  </Link>
                </p>
              )}
              <ConfirmDialog
                open={confirming}
                onClose={() => setConfirming(false)}
                destructive
                title={t('account.cancel.title')}
                description={t('account.cancel.text')}
                confirmLabel={t('account.cancel.action')}
                loading={cancel.isPending}
                onConfirm={() =>
                  cancel.mutate(a.id, {
                    onSuccess: () => {
                      setConfirming(false);
                      toast.success(t('account.cancel.done'));
                    },
                    onError: (err) => {
                      setConfirming(false);
                      toast.error(
                        err instanceof ApiError && err.code === 'CANCELLATION_WINDOW'
                          ? t('account.cancel.tooLate', {
                              hours: settings.data?.booking.cancellationWindowHours ?? 0,
                              phone: settings.data?.phone ?? '',
                            })
                          : t('auth.errors.generic'),
                      );
                    },
                  })
                }
              />
            </>
          );
        }}
      />
    </PageStack>
  );
}

function ReviewForm({ appointmentId }: { appointmentId: string }) {
  const { t } = useI18n();
  const toast = useToast();
  const submit = useSubmitReview();
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<ReviewInput>({ resolver: zodResolver(reviewInputSchema), defaultValues: { rating: 5, comment: '' } });
  const rating = useWatch({ control, name: 'rating' });
  return (
    <Panel title={t('account.review.title')}>
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={handleSubmit((body) =>
          submit.mutate(
            { id: appointmentId, body },
            {
              onSuccess: () => toast.success(t('account.review.sent')),
              onError: () => toast.error(t('auth.errors.generic')),
            },
          ),
        )}
      >
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-[0.85rem] text-ivory">{t('account.review.rating')}</legend>
          <div className="flex gap-1" role="radiogroup" aria-label={t('account.review.rating')}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={t('common.rating', { value: n })}
                onClick={() => setValue('rating', n, { shouldValidate: true })}
                className="grid size-11 place-items-center rounded-full text-gold transition-colors hover:bg-white/5"
              >
                <Star aria-hidden className={cn('size-6 stroke-[1.4]', n <= rating && 'fill-gold')} />
              </button>
            ))}
          </div>
        </fieldset>
        <Field label={t('account.review.comment')} required error={errors.comment?.message}>
          {(p) => <Textarea {...p} {...register('comment')} rows={4} maxLength={1000} />}
        </Field>
        <p className="text-[0.8rem] text-muted">{t('account.review.moderation')}</p>
        <Button type="submit" loading={submit.isPending} className="self-start">
          {t('actions.submit')}
        </Button>
      </form>
    </Panel>
  );
}

export function FavoritesPage() {
  const { t } = useI18n();
  const query = useFavorites();
  const toggle = useToggleFavorite();
  return (
    <PageStack>
      <h1 className="font-display text-display-sm text-ivory">{t('dashboard.nav.favorites')}</h1>
      <QueryState
        query={query}
        skeleton={listSkeleton}
        isEmpty={(d) => d.length === 0}
        empty={
          <EmptyState
            icon={<Heart />}
            title={t('account.favorites.emptyTitle')}
            description={t('account.favorites.emptyText')}
            action={<ButtonLink to={paths.barbers}>{t('nav.barbers')}</ButtonLink>}
          />
        }
        children={(barbers) => (
          <ul className="grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
            {barbers.map((b) => (
              <li key={b.id} className="flex flex-col gap-3">
                <BarberCard barber={b} />
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={<Heart className="fill-gold text-gold" />}
                  loading={toggle.isPending && toggle.variables?.barberId === b.id}
                  onClick={() => toggle.mutate({ barberId: b.id, favorite: false })}
                >
                  {t('account.favorites.remove')}
                </Button>
              </li>
            ))}
          </ul>
        )}
      />
    </PageStack>
  );
}

const reviewTone = { pending: 'warning', approved: 'success', rejected: 'danger' } as const;

export function MyReviewsPage() {
  const { t, l, formatDate } = useI18n();
  const query = useMyReviews();
  return (
    <PageStack>
      <h1 className="font-display text-display-sm text-ivory">{t('dashboard.nav.myReviews')}</h1>
      <QueryState
        query={query}
        skeleton={listSkeleton}
        isEmpty={(d) => d.length === 0}
        empty={
          <EmptyState
            icon={<MessageSquareQuote />}
            title={t('account.reviews.emptyTitle')}
            description={t('account.reviews.emptyText')}
          />
        }
        children={(reviews) => (
          <ul className="flex flex-col gap-4">
            {reviews.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 rounded-md border border-line-soft bg-noir-surface p-5 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-ivory">
                    {r.serviceName ? l(r.serviceName) : '—'} · {r.barber.fullName}
                  </span>
                  <Badge tone={reviewTone[r.status]} dot>
                    {t(`account.reviews.status.${r.status}`)}
                  </Badge>
                </div>
                <span className="flex gap-0.5 text-gold" aria-label={t('common.rating', { value: r.rating })}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} aria-hidden className={cn('size-4 stroke-[1.4]', n <= r.rating && 'fill-gold')} />
                  ))}
                </span>
                <p className="text-[0.95rem] leading-relaxed text-ivory/90">{r.comment}</p>
                <time className="text-[0.75rem] text-faint" dateTime={r.createdAt}>
                  {formatDate(r.createdAt, { day: 'numeric', month: 'long', year: 'numeric' })}
                </time>
              </li>
            ))}
          </ul>
        )}
      />
    </PageStack>
  );
}

export function ProfilePage() {
  const { t } = useI18n();
  const toast = useToast();
  const { user, sendPasswordReset } = useSession();
  const update = useUpdateProfile();
  const [resetSent, setResetSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
  } = useForm<ProfileUpdateInput>({
    resolver: zodResolver(profileUpdateSchema),
    values: { name: user?.name ?? '', phone: user?.phone ?? '' },
  });
  if (!user) return null;
  return (
    <PageStack>
      <h1 className="font-display text-display-sm text-ivory">{t('dashboard.nav.profile')}</h1>
      <Panel title={t('account.profile.details')}>
        <form
          noValidate
          className="flex max-w-xl flex-col gap-5"
          onSubmit={handleSubmit((body) =>
            update.mutate(body, {
              onSuccess: () => {
                toast.success(t('account.profile.saved'));
                reset(body);
              },
              onError: () => toast.error(t('auth.errors.generic')),
            }),
          )}
        >
          <Field label={t('form.name')} required error={errors.name?.message}>
            {(p) => <Input {...p} {...register('name')} autoComplete="name" leftIcon={<UserRound />} />}
          </Field>
          <Field label={t('form.phone')} required error={errors.phone?.message} hint={t('account.profile.phoneHint')}>
            {(p) => <Input {...p} {...register('phone')} type="tel" autoComplete="tel" inputMode="tel" leftIcon={<Phone />} />}
          </Field>
          <Field label={t('form.email')}>{(p) => <Input {...p} value={user.email} readOnly disabled />}</Field>
          <Button type="submit" loading={update.isPending} disabled={!isDirty} className="self-start">
            {t('actions.save')}
          </Button>
        </form>
      </Panel>
      <Panel title={t('account.profile.security')}>
        <p className="max-w-xl text-[0.9rem] text-muted">{t('account.profile.passwordText')}</p>
        {resetSent ? (
          <p role="status" className="text-[0.9rem] text-ivory">
            {t('auth.reset.sent')}
          </p>
        ) : (
          <Button
            variant="secondary"
            className="self-start"
            onClick={() =>
              void sendPasswordReset(user.email).then(
                () => setResetSent(true),
                () => toast.error(t('auth.errors.generic')),
              )
            }
          >
            {t('account.profile.passwordAction')}
          </Button>
        )}
      </Panel>
    </PageStack>
  );
}

export const UpcomingPage = () => <AccountAppointmentsPage scope="upcoming" />;
export const HistoryPage = () => <AccountAppointmentsPage scope="history" />;
