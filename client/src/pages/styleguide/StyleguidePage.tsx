import { useMemo, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, CalendarCheck, Mail, Phone, Scissors, Search, Sparkles, Trash2 } from 'lucide-react';
import { z } from 'zod';
import { APPOINTMENT_STATUSES, type AppointmentStatus } from '@noir/shared';
import { emailField, nameField, phoneField } from '@noir/shared/schemas';
import { paths } from '@/app/paths';
import { Logo, Monogram } from '@/components/brand/Logo';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { ImageCredit, Picture } from '@/components/media/Picture';
import { Reveal } from '@/components/motion/Reveal';
import { Avatar, Rating } from '@/components/ui/Avatar';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ChipGroup } from '@/components/ui/ChipGroup';
import { ConfirmDialog, Dialog } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { IconButton } from '@/components/ui/IconButton';
import { Input, PasswordInput, Select, Textarea } from '@/components/ui/Input';
import { ResponsiveTable, type Column } from '@/components/ui/ResponsiveTable';
import { Skeleton, SkeletonCardGrid, SkeletonText } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { Spinner } from '@/components/ui/Spinner';
import { Tabs } from '@/components/ui/Tabs';
import { useToast } from '@/components/ui/Toast';
import { Checkbox, Switch } from '@/components/ui/Toggle';
import { Eyebrow, Ornament, SectionHeading } from '@/components/ui/Typography';
import { media } from '@/content/media';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

/**
 * Internal design-system reference (dev only, or VITE_ENABLE_STYLEGUIDE=true).
 * Section labels are English for the team; every component inside renders in the active language.
 */
export default function StyleguidePage() {
  return (
    <div className="pt-32 pb-24">
      <div className="container-noir flex flex-col gap-24">
        <header className="flex flex-col gap-8 border-b border-line-soft pb-14 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            as="h1"
            size="xl"
            eyebrow="Design system · v0.2"
            title="NOIR"
            accent="Styleguide"
            description="Tokens, typography and every reusable component. Switch the language to check all three locales."
          />
          <div className="flex flex-col gap-3">
            <span className="eyebrow text-muted">Locale</span>
            <LanguageSwitcher variant="full" className="w-80 max-w-full" />
          </div>
        </header>

        <Colors />
        <TypeScale />
        <Buttons />
        <FormDemo />
        <Selection />
        <Feedback />
        <DataDisplay />
        <MediaDemo />
        <LayoutsDemo />
      </div>
    </div>
  );
}

function Section({ id, title, note, children }: { id: string; title: string; note?: string; children: ReactNode }) {
  return (
    <Reveal as="section">
      <div id={id} className="grid gap-10 lg:grid-cols-[14rem_1fr]">
        <div className="flex flex-col gap-2 lg:sticky lg:top-28 lg:self-start">
          <Eyebrow>{id}</Eyebrow>
          <h2 className="font-display text-display-sm text-ivory">{title}</h2>
          {note && <p className="text-[0.85rem] text-muted">{note}</p>}
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </Reveal>
  );
}

const swatches = [
  ['noir-bg', '#090909', 'Background'],
  ['noir-surface', '#151515', 'Surface'],
  ['noir-elevated', '#1D1D1D', 'Elevated'],
  ['gold', '#C6A56B', 'Gold'],
  ['gold-light', '#E4C994', 'Light gold'],
  ['ivory', '#F5F2EC', 'Primary text'],
  ['muted', '#9B9B9B', 'Secondary text'],
  ['line', 'rgba(198,165,107,.2)', 'Border'],
] as const;

function Colors() {
  return (
    <Section id="01 Colour" title="Palette" note="Brand tokens, defined once in styles/index.css (@theme).">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {swatches.map(([token, hex, name]) => (
          <div key={token} className="overflow-hidden rounded-md border border-line-soft">
            <div className="h-24" style={{ background: `var(--color-${token})` }} />
            <div className="flex flex-col gap-0.5 bg-noir-surface p-3.5">
              <span className="text-[0.85rem] text-ivory">{name}</span>
              <code className="text-[0.72rem] text-muted">{hex}</code>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        {(['success', 'warning', 'danger', 'info'] as const).map((tone) => (
          <Badge key={tone} tone={tone} dot>
            {tone}
          </Badge>
        ))}
      </div>
    </Section>
  );
}

const displayClass = {
  'display-xl': 'text-display-xl',
  'display-lg': 'text-display-lg',
  'display-md': 'text-display-md',
  'display-sm': 'text-display-sm',
} as const;

function TypeScale() {
  const { t } = useI18n();
  return (
    <Section
      id="02 Type"
      title="Typography"
      note="Cormorant Garamond (display) + Manrope (UI). Both ship the Kyrgyz letters Ң Ө Ү."
    >
      <div className="flex flex-col gap-10">
        <div className="flex flex-col gap-2">
          <span className="eyebrow text-muted">display-2xl</span>
          <p className="font-display text-display-2xl">
            {t('home.title')} <span className="font-display-italic text-gold-light">{t('home.titleAccent')}</span>
          </p>
        </div>
        <div className="grid gap-8 md:grid-cols-2">
          {(['display-xl', 'display-lg', 'display-md', 'display-sm'] as const).map((size) => (
            <div key={size} className="flex flex-col gap-2">
              <span className="eyebrow text-muted">{size}</span>
              <p className={cn('font-display', displayClass[size])}>Үмүт · Өнөр · Таңдоо</p>
            </div>
          ))}
        </div>
        <Ornament />
        <div className="grid gap-8 md:grid-cols-3">
          <div className="flex flex-col gap-3">
            <span className="eyebrow">Eyebrow</span>
            <Eyebrow>{t('home.eyebrow')}</Eyebrow>
          </div>
          <div className="flex flex-col gap-3">
            <span className="eyebrow text-muted">Body</span>
            <p className="text-ivory/85">{t('home.subtitle')}</p>
          </div>
          <div className="flex flex-col gap-3">
            <span className="eyebrow text-muted">Secondary</span>
            <p className="text-[0.85rem] text-muted">{t('pages.services.description')}</p>
          </div>
        </div>
      </div>
    </Section>
  );
}

function Buttons() {
  const { t } = useI18n();
  const [loading, setLoading] = useState(false);
  return (
    <Section id="03 Actions" title="Buttons">
      <Card padding="lg" className="flex flex-col gap-10">
        <div className="flex flex-wrap items-center gap-4">
          <Button rightIcon={<ArrowRight className="size-3.5" />}>{t('actions.bookNow')}</Button>
          <Button variant="secondary">{t('actions.learnMore')}</Button>
          <Button variant="subtle">{t('actions.edit')}</Button>
          <Button variant="ghost">{t('actions.cancel')}</Button>
          <Button variant="danger" leftIcon={<Trash2 className="size-3.5" />}>
            {t('actions.delete')}
          </Button>
          <Button variant="link">{t('actions.viewAll')}</Button>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Button size="sm">{t('actions.save')}</Button>
          <Button size="md">{t('actions.save')}</Button>
          <Button size="lg">{t('actions.save')}</Button>
          <Button
            loading={loading}
            onClick={() => {
              setLoading(true);
              window.setTimeout(() => setLoading(false), 1800);
            }}
          >
            {t('actions.confirm')}
          </Button>
          <Button disabled>{t('actions.continue')}</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <IconButton label={t('a11y.notifications')} icon={<Sparkles />} />
          <IconButton label={t('a11y.notifications')} icon={<Scissors />} variant="outline" />
          <IconButton label={t('a11y.notifications')} icon={<CalendarCheck />} variant="solid" badge />
          <Spinner label={t('a11y.loading')} className="ml-4 text-gold" />
        </div>
      </Card>
    </Section>
  );
}

const demoSchema = z.object({
  name: nameField,
  phone: phoneField,
  email: emailField,
  service: z.string().min(1, 'validation.required'),
  notes: z.string().max(300, 'validation.maxLength').optional(),
});
type DemoInput = z.input<typeof demoSchema>;
type DemoOutput = z.output<typeof demoSchema>;

function FormDemo() {
  const { t } = useI18n();
  const toast = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<DemoInput, unknown, DemoOutput>({ resolver: zodResolver(demoSchema), mode: 'onTouched' });

  async function onSubmit(values: DemoOutput) {
    await new Promise((r) => setTimeout(r, 700));
    toast.success(`${values.name} · ${values.phone}`);
    reset();
  }

  return (
    <Section
      id="04 Forms"
      title="Form controls"
      note="React Hook Form + Zod schemas from @noir/shared. Errors are translation keys rendered in the active language. Submitting only shows a toast; nothing is sent."
    >
      <Card padding="lg">
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-6 md:grid-cols-2">
          <Field label={t('form.name')} required error={errors.name?.message}>
            {(p) => <Input {...p} {...register('name')} autoComplete="name" placeholder="Азамат Токтогулов" />}
          </Field>
          <Field label={t('form.phone')} required error={errors.phone?.message} hint="+996 555 123 456">
            {(p) => (
              <Input
                {...p}
                {...register('phone')}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                leftIcon={<Phone />}
                placeholder="+996"
              />
            )}
          </Field>
          <Field label={t('form.email')} required error={errors.email?.message}>
            {(p) => <Input {...p} {...register('email')} type="email" autoComplete="email" leftIcon={<Mail />} />}
          </Field>
          <Field label={t('form.service')} required error={errors.service?.message}>
            {(p) => (
              <Select {...p} {...register('service')} defaultValue="">
                <option value="" disabled>
                  —
                </option>
                <option value="cut">{t('nav.services')} 1</option>
                <option value="beard">{t('nav.services')} 2</option>
              </Select>
            )}
          </Field>
          <Field label={t('form.notes')} optional error={errors.notes?.message} className="md:col-span-2">
            {(p) => <Textarea {...p} {...register('notes')} />}
          </Field>
          <Field label={t('form.password')} optional hint={t('validation.passwordWeak')}>
            {(p) => <PasswordInput {...p} autoComplete="new-password" />}
          </Field>
          <Field label={t('form.search')} srOnlyLabel>
            {(p) => <Input {...p} leftIcon={<Search />} placeholder="…" inputSize="lg" className="self-end" />}
          </Field>
          <div className="flex justify-end gap-3 md:col-span-2">
            <Button variant="ghost" onClick={() => reset()}>
              {t('actions.cancel')}
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {t('actions.submit')}
            </Button>
          </div>
        </form>
      </Card>
    </Section>
  );
}

function Selection() {
  const { t, formatDate } = useI18n();
  const days = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() + i);
        return d;
      }),
    [],
  );
  const [day, setDay] = useState<string | null>(days[0]!.toDateString());
  const [time, setTime] = useState<string | null>(null);
  const [checked, setChecked] = useState(true);
  const [on, setOn] = useState(false);
  const times = ['10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '14:00', '14:30', '15:00', '16:00', '17:30', '19:00'];
  const taken = new Set(['11:00', '12:30', '15:00']);

  return (
    <Section
      id="05 Choice"
      title="Selection"
      note="Chips use radio-group semantics with arrow-key navigation. Taken slots stay visible but disabled. Sample values only."
    >
      <Card padding="lg" className="flex flex-col gap-10">
        <ChipGroup
          label={t('pages.booking.title')}
          size="lg"
          value={day}
          onChange={setDay}
          options={days.map((d) => ({
            value: d.toDateString(),
            label: formatDate(d, { day: 'numeric' }),
            caption: formatDate(d, { weekday: 'short' }),
            ariaLabel: formatDate(d, { weekday: 'long', day: 'numeric', month: 'long' }),
          }))}
        />
        <ChipGroup
          label={t('pages.booking.title')}
          layout="grid"
          value={time}
          onChange={setTime}
          options={times.map((v) => ({ value: v, label: v, disabled: taken.has(v) }))}
        />
        <div className="grid gap-6 md:grid-cols-2">
          <Checkbox
            label={t('nav.register')}
            description={t('pages.register.description')}
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
          />
          <Switch
            label={t('a11y.notifications')}
            description={t('pages.contact.description')}
            checked={on}
            onCheckedChange={setOn}
          />
        </div>
      </Card>
    </Section>
  );
}

function Feedback() {
  const { t } = useI18n();
  const toast = useToast();
  const [dialog, setDialog] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <Section id="06 Feedback" title="Feedback & states" note="Every page uses these for loading, empty, error and success.">
      <div className="flex flex-col gap-6">
        <Card padding="lg" className="flex flex-wrap gap-3">
          <Button variant="subtle" onClick={() => toast.success(t('pages.booking.description'))}>
            Toast · success
          </Button>
          <Button variant="subtle" onClick={() => toast.error(t('states.errorDescription'))}>
            Toast · error
          </Button>
          <Button variant="subtle" onClick={() => toast.info(t('construction.description'))}>
            Toast · info
          </Button>
          <Button variant="secondary" onClick={() => setDialog(true)}>
            Dialog
          </Button>
          <Button variant="danger" onClick={() => setConfirm(true)}>
            {t('actions.delete')}
          </Button>
        </Card>
        <div className="flex flex-wrap gap-3">
          {APPOINTMENT_STATUSES.map((s) => (
            <StatusBadge key={s} status={s} />
          ))}
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <Card padding="none">
            <EmptyState compact icon={<CalendarCheck />} />
          </Card>
          <Card padding="none">
            <ErrorState onRetry={() => toast.info(t('states.loading'))} />
          </Card>
        </div>
        <Card className="flex flex-col gap-5">
          <div className="flex items-center gap-4">
            <Skeleton className="size-12 rounded-full" />
            <div className="flex-1">
              <SkeletonText lines={2} />
            </div>
          </div>
          <SkeletonCardGrid count={3} />
        </Card>
      </div>

      <Dialog
        open={dialog}
        onClose={() => setDialog(false)}
        title={t('pages.booking.title')}
        description={t('pages.booking.description')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialog(false)}>
              {t('actions.close')}
            </Button>
            <Button onClick={() => setDialog(false)}>{t('actions.continue')}</Button>
          </>
        }
      >
        <p className="text-muted">{t('home.subtitle')}</p>
      </Dialog>
      <ConfirmDialog
        open={confirm}
        destructive
        loading={busy}
        onClose={() => setConfirm(false)}
        confirmLabel={t('actions.delete')}
        onConfirm={() => {
          setBusy(true);
          window.setTimeout(() => {
            setBusy(false);
            setConfirm(false);
            toast.success(t('toast.success'));
          }, 900);
        }}
      />
    </Section>
  );
}

interface SampleRow {
  id: string;
  client: string;
  service: string;
  time: string;
  price: number;
  status: AppointmentStatus;
}

const sampleRows: SampleRow[] = [
  { id: 'a', client: 'Азамат Т.', service: 'Classic cut', time: '10:00', price: 1500, status: 'confirmed' },
  { id: 'b', client: 'Нурбек С.', service: 'Beard ritual', time: '11:30', price: 1200, status: 'pending' },
  { id: 'c', client: 'Daniel K.', service: 'Cut + beard', time: '13:00', price: 2400, status: 'completed' },
  { id: 'd', client: 'Эрлан М.', service: 'Hot towel shave', time: '15:00', price: 1300, status: 'no_show' },
];

function DataDisplay() {
  const { t, formatPrice } = useI18n();
  const columns: Column<SampleRow>[] = [
    {
      key: 'client',
      header: t('dashboard.nav.customers'),
      primary: true,
      cell: (r) => (
        <span className="flex items-center gap-3 whitespace-nowrap">
          <Avatar name={r.client} size="sm" />
          {r.client}
        </span>
      ),
    },
    { key: 'service', header: t('dashboard.nav.services'), cell: (r) => r.service },
    { key: 'time', header: t('common.today'), cell: (r) => <span className="tabular">{r.time}</span> },
    { key: 'price', header: t('common.currency.KGS'), align: 'right', cell: (r) => formatPrice(r.price) },
    { key: 'status', header: t('dashboard.nav.appointments'), cell: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <Section
      id="07 Data"
      title="Data display"
      note="Table on desktop, cards on phones. Rows here are illustrative sample data for the styleguide only."
    >
      <div className="flex flex-col gap-10">
        <ResponsiveTable
          caption={t('dashboard.nav.appointments')}
          columns={columns}
          rows={sampleRows}
          getRowId={(r) => r.id}
          actions={() => (
            <Button size="sm" variant="ghost">
              {t('actions.edit')}
            </Button>
          )}
        />
        <Tabs
          label={t('dashboard.nav.appointments')}
          items={[
            { id: 'up', label: t('dashboard.nav.upcoming'), content: <EmptyState compact icon={<CalendarCheck />} /> },
            { id: 'hist', label: t('dashboard.nav.history'), content: <SkeletonText lines={4} /> },
            {
              id: 'fav',
              label: t('dashboard.nav.favorites'),
              content: <p className="text-muted">{t('pages.barbers.description')}</p>,
            },
          ]}
        />
        <div className="flex flex-wrap items-center gap-8">
          <div className="flex items-center gap-3">
            <Avatar name="Азамат Токтогулов" size="lg" ring />
            <Avatar name="Daniel K" size="md" />
            <Avatar name="Нурбек" size="sm" />
          </div>
          <div className="flex items-center gap-3">
            <Rating value={4.6} />
            <span className="text-[0.85rem] text-muted">{t('common.reviewsCount', { count: 21 })}</span>
          </div>
          <span className="text-[0.85rem] text-muted">{t('common.minutes', { count: 45 })}</span>
        </div>
      </div>
    </Section>
  );
}

function MediaDemo() {
  return (
    <Section
      id="08 Media"
      title="Photography"
      note="Picture: responsive srcset, localized alt, skeleton, fade-in. Every third-party image carries its credit."
    >
      <div className="grid gap-6 md:grid-cols-[1.4fr_1fr]">
        <figure className="flex flex-col gap-3">
          <Picture
            asset={media.chairDetail}
            sizes="(min-width: 768px) 55vw, 100vw"
            className="aspect-[4/5] rounded-md md:aspect-[4/3]"
          />
          <ImageCredit asset={media.chairDetail} />
        </figure>
        <figure className="flex flex-col gap-3">
          <Picture
            asset={media.beardScissors}
            sizes="(min-width: 768px) 40vw, 100vw"
            className="aspect-[4/5] rounded-md"
            imgClassName="grayscale"
          />
          <ImageCredit asset={media.beardScissors} />
        </figure>
      </div>
    </Section>
  );
}

function LayoutsDemo() {
  return (
    <Section
      id="09 Layout"
      title="Layouts"
      note="Public layout wraps this page. Dashboard shells are previewed below with the real navigation for each role. Their content arrives in Phases 7–9."
    >
      <div className="grid gap-4 sm:grid-cols-3">
        {(['customer', 'barber', 'admin'] as const).map((role) => (
          <Card key={role} interactive className="flex flex-col gap-5">
            <Monogram className="size-10" />
            <RoleLabel role={role} />
            <ButtonLink
              to={paths.dashboardPreview(role)}
              variant="secondary"
              size="sm"
              rightIcon={<ArrowRight className="size-3.5" />}
            >
              Preview
            </ButtonLink>
          </Card>
        ))}
      </div>
      <div className="mt-8 flex items-center gap-8">
        <Logo size="lg" />
        <Logo size="md" withTagline={false} />
      </div>
    </Section>
  );
}

function RoleLabel({ role }: { role: 'customer' | 'barber' | 'admin' }) {
  const { t } = useI18n();
  return <h3 className="font-display text-2xl">{t(`dashboard.roles.${role}`)}</h3>;
}
