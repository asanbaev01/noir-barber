import { useState, type FormEvent, type ReactNode } from 'react';
import { Eye, EyeOff, KeyRound, Pencil, Plus, Trash2 } from 'lucide-react';
import type { LocalizedText, MediaAsset } from '@noir/shared';
import {
  barberInputSchema,
  categoryInputSchema,
  galleryInputSchema,
  serviceInputSchema,
  type BarberInput,
  type CategoryInput,
  type GalleryInput,
  type MediaInput,
  type ServiceInput,
} from '@noir/shared/schemas';
import { QueryState } from '@/components/data/QueryState';
import { Picture } from '@/components/media/Picture';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog, Dialog } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { Input, Select } from '@/components/ui/Input';
import { ResponsiveTable } from '@/components/ui/ResponsiveTable';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { Checkbox, Switch } from '@/components/ui/Toggle';
import {
  useAdminDelete,
  useAdminList,
  useAdminSave,
  useCreateStaffAccount,
  type AdminRecord,
  type AdminResource,
} from '@/features/admin/api';
import { emptyText, LocalizedField, MediaField, toMediaInput } from '@/features/admin/fields';
import { PageStack } from '@/features/dashboard/ui';
import { useI18n } from '@/i18n';
import { ApiError } from '@/services/http';

/** Server error code → message key shared by every admin form. */
function useApiErrorMessage() {
  const { t } = useI18n();
  return (err: unknown) => {
    if (!(err instanceof ApiError)) return t('auth.errors.generic');
    switch (err.code) {
      case 'SLUG_TAKEN':
        return t('admin.errors.slugTaken');
      case 'IN_USE':
        return t('admin.errors.inUse');
      case 'MEDIA_NOT_FOUND':
        return t('admin.errors.mediaNotFound');
      case 'VALIDATION_ERROR':
        return t('admin.errors.validation');
      case 'NOT_FOUND':
        return t('admin.errors.reference');
      default:
        return t('auth.errors.generic');
    }
  };
}

function CrudPage<T extends AdminRecord>({
  resource,
  title,
  columns,
  form,
  newLabel,
}: {
  resource: AdminResource;
  title: string;
  newLabel: string;
  columns: Parameters<typeof ResponsiveTable<T>>[0]['columns'];
  form: (record: T | null, close: () => void) => ReactNode;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const message = useApiErrorMessage();
  const list = useAdminList(resource);
  const del = useAdminDelete(resource);
  const [editing, setEditing] = useState<T | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<T | null>(null);
  return (
    <PageStack>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-display-sm text-ivory">{title}</h1>
        <Button leftIcon={<Plus />} onClick={() => setEditing(null)}>
          {newLabel}
        </Button>
      </div>
      <QueryState
        query={list}
        skeleton={<Skeleton className="h-64 w-full rounded-md" />}
        isEmpty={(d) => d.data.length === 0}
        empty={<EmptyState title={t('admin.emptyTitle')} description={t('admin.emptyText')} />}
        children={(d) => (
          <ResponsiveTable
            caption={title}
            rows={d.data as T[]}
            getRowId={(r) => r.id}
            columns={columns}
            actions={(r) => (
              <div className="flex justify-end gap-1">
                <Button size="sm" variant="ghost" leftIcon={<Pencil />} onClick={() => setEditing(r)}>
                  {t('actions.edit')}
                </Button>
                <Button size="sm" variant="ghost" leftIcon={<Trash2 />} onClick={() => setDeleting(r)}>
                  {t('actions.delete')}
                </Button>
              </div>
            )}
          />
        )}
      />
      <Dialog
        open={editing !== undefined}
        onClose={() => setEditing(undefined)}
        title={editing ? t('actions.edit') : newLabel}
        size="lg"
      >
        {editing !== undefined && form(editing, () => setEditing(undefined))}
      </Dialog>
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        destructive
        loading={del.isPending}
        onConfirm={() =>
          deleting &&
          del.mutate(deleting.id, {
            onSuccess: () => {
              setDeleting(null);
              toast.success(t('admin.deleted'));
            },
            onError: (err) => {
              setDeleting(null);
              toast.error(message(err));
            },
          })
        }
      />
    </PageStack>
  );
}

/** Shared submit wrapper: validates with the same zod schema as the server, then saves. */
function useSubmit<S>(resource: AdminResource, id: string | undefined, close: () => void) {
  const { t } = useI18n();
  const toast = useToast();
  const message = useApiErrorMessage();
  const save = useAdminSave(resource);
  const [error, setError] = useState<string | null>(null);
  const submit =
    (
      schema: {
        safeParse: (v: unknown) => { success: boolean; data?: S; error?: { issues: { path: PropertyKey[]; message: string }[] } };
      },
      value: unknown,
    ) =>
    (e: FormEvent) => {
      e.preventDefault();
      const parsed = schema.safeParse(value);
      if (!parsed.success) {
        const issue = parsed.error?.issues[0];
        setError(`${t('admin.errors.validation')}${issue ? ` (${issue.path.join('.')}: ${issue.message})` : ''}`);
        return;
      }
      setError(null);
      save.mutate(
        { id, body: parsed.data },
        {
          onSuccess: () => {
            toast.success(t('admin.saved'));
            close();
          },
          onError: (err) => setError(message(err)),
        },
      );
    };
  return { submit, error, pending: save.isPending };
}

function FormFooter({ error, pending, close }: { error: string | null; pending: boolean; close: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-3 border-t border-line-soft pt-5">
      {error && (
        <p role="alert" className="text-[0.9rem] text-danger">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-3">
        <Button type="button" variant="ghost" onClick={close}>
          {t('actions.cancel')}
        </Button>
        <Button type="submit" loading={pending}>
          {t('actions.save')}
        </Button>
      </div>
    </div>
  );
}

const num = (v: string) => (v === '' ? 0 : Number(v));

/* ───────── Categories ───────── */

type CategoryRecord = AdminRecord & CategoryInput;

function CategoryForm({ record, close }: { record: CategoryRecord | null; close: () => void }) {
  const { t } = useI18n();
  const [v, setV] = useState<CategoryInput>({
    slug: record?.slug ?? '',
    name: record?.name ?? emptyText(),
    order: record?.order ?? 0,
    isActive: record?.isActive ?? true,
  });
  const { submit, error, pending } = useSubmit<CategoryInput>('categories', record?.id, close);
  return (
    <form noValidate onSubmit={submit(categoryInputSchema, v)} className="flex flex-col gap-5">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label={t('admin.fields.slug')} required hint={t('admin.fields.slugHint')}>
          {(p) => <Input {...p} value={v.slug} onChange={(e) => setV({ ...v, slug: e.target.value })} />}
        </Field>
        <Field label={t('admin.fields.order')}>
          {(p) => (
            <Input {...p} type="number" min={0} value={v.order} onChange={(e) => setV({ ...v, order: num(e.target.value) })} />
          )}
        </Field>
      </div>
      <LocalizedField label={t('admin.fields.name')} value={v.name} maxLength={80} onChange={(name) => setV({ ...v, name })} />
      <Switch checked={v.isActive} onCheckedChange={(isActive) => setV({ ...v, isActive })} label={t('admin.fields.active')} />
      <FormFooter error={error} pending={pending} close={close} />
    </form>
  );
}

const ActiveBadge = ({ on }: { on: boolean }) => {
  const { t } = useI18n();
  return on ? (
    <Badge tone="success" dot>
      {t('admin.fields.active')}
    </Badge>
  ) : (
    <Badge tone="neutral" dot>
      {t('admin.fields.hidden')}
    </Badge>
  );
};

export function AdminCategoriesPage() {
  const { t, l } = useI18n();
  return (
    <CrudPage<CategoryRecord>
      resource="categories"
      title={t('dashboard.nav.categories')}
      newLabel={t('admin.categories.new')}
      columns={[
        { key: 'name', header: t('admin.fields.name'), cell: (r) => l(r.name), primary: true },
        { key: 'slug', header: t('admin.fields.slug'), cell: (r) => <code className="text-muted">{r.slug}</code> },
        { key: 'order', header: t('admin.fields.order'), cell: (r) => r.order, align: 'right' },
        { key: 'active', header: t('admin.fields.status'), cell: (r) => <ActiveBadge on={r.isActive} /> },
      ]}
      form={(r, close) => <CategoryForm record={r} close={close} />}
    />
  );
}

/* ───────── Services ───────── */

type ServiceRecord = AdminRecord & Omit<ServiceInput, 'image'> & { image: MediaAsset | null };

function ServiceForm({ record, close }: { record: ServiceRecord | null; close: () => void }) {
  const { t, l } = useI18n();
  const categories = useAdminList('categories');
  const [v, setV] = useState<ServiceInput>({
    slug: record?.slug ?? '',
    name: record?.name ?? emptyText(),
    description: record?.description ?? emptyText(),
    price: record?.price ?? 0,
    durationMin: record?.durationMin ?? 30,
    categoryId: record?.categoryId ?? '',
    image: toMediaInput(record?.image),
    isFeatured: record?.isFeatured ?? false,
    isActive: record?.isActive ?? true,
    order: record?.order ?? 0,
  });
  const { submit, error, pending } = useSubmit<ServiceInput>('services', record?.id, close);
  return (
    <form noValidate onSubmit={submit(serviceInputSchema, v)} className="flex flex-col gap-5">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label={t('admin.fields.slug')} required hint={t('admin.fields.slugHint')}>
          {(p) => <Input {...p} value={v.slug} onChange={(e) => setV({ ...v, slug: e.target.value })} />}
        </Field>
        <Field label={t('admin.fields.category')} required>
          {(p) => (
            <Select {...p} value={v.categoryId} onChange={(e) => setV({ ...v, categoryId: e.target.value })}>
              <option value="">—</option>
              {(categories.data?.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {l(c.name as LocalizedText)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t('admin.fields.price')} required>
          {(p) => (
            <Input
              {...p}
              type="number"
              min={0}
              step={50}
              value={v.price}
              onChange={(e) => setV({ ...v, price: num(e.target.value) })}
            />
          )}
        </Field>
        <Field label={t('admin.fields.duration')} required hint={t('admin.fields.durationHint')}>
          {(p) => (
            <Input
              {...p}
              type="number"
              min={5}
              step={5}
              value={v.durationMin}
              onChange={(e) => setV({ ...v, durationMin: num(e.target.value) })}
            />
          )}
        </Field>
        <Field label={t('admin.fields.order')}>
          {(p) => (
            <Input {...p} type="number" min={0} value={v.order} onChange={(e) => setV({ ...v, order: num(e.target.value) })} />
          )}
        </Field>
      </div>
      <LocalizedField label={t('admin.fields.name')} value={v.name} maxLength={120} onChange={(name) => setV({ ...v, name })} />
      <LocalizedField
        label={t('admin.fields.description')}
        value={v.description}
        multiline
        maxLength={1000}
        onChange={(description) => setV({ ...v, description })}
      />
      <MediaField
        folder="services"
        value={v.image}
        currentUrl={record?.image?.provider === 'firebase' ? record.image.url : undefined}
        onChange={(image) => setV({ ...v, image })}
      />
      <div className="flex flex-wrap gap-6">
        <Switch checked={v.isActive} onCheckedChange={(isActive) => setV({ ...v, isActive })} label={t('admin.fields.active')} />
        <Switch
          checked={v.isFeatured}
          onCheckedChange={(isFeatured) => setV({ ...v, isFeatured })}
          label={t('admin.fields.featured')}
        />
      </div>
      <FormFooter error={error} pending={pending} close={close} />
    </form>
  );
}

export function AdminServicesPage() {
  const { t, l, formatPrice } = useI18n();
  return (
    <CrudPage<ServiceRecord>
      resource="services"
      title={t('dashboard.nav.services')}
      newLabel={t('admin.services.new')}
      columns={[
        { key: 'name', header: t('admin.fields.name'), cell: (r) => l(r.name), primary: true },
        { key: 'price', header: t('admin.fields.price'), cell: (r) => formatPrice(r.price), align: 'right' },
        {
          key: 'duration',
          header: t('admin.fields.duration'),
          cell: (r) => t('common.minutes', { count: r.durationMin }),
          align: 'right',
        },
        { key: 'active', header: t('admin.fields.status'), cell: (r) => <ActiveBadge on={r.isActive} /> },
      ]}
      form={(r, close) => <ServiceForm record={r} close={close} />}
    />
  );
}

/* ───────── Barbers ───────── */

type BarberRecord = AdminRecord & Omit<BarberInput, 'photo'> & { photo: MediaAsset | null; userId?: string | null };

function BarberForm({ record, close }: { record: BarberRecord | null; close: () => void }) {
  const { t, l } = useI18n();
  const services = useAdminList('services');
  const [v, setV] = useState<BarberInput>({
    slug: record?.slug ?? '',
    fullName: record?.fullName ?? '',
    title: record?.title ?? emptyText(),
    biography: record?.biography ?? emptyText(),
    photo: toMediaInput(record?.photo),
    experienceYears: record?.experienceYears ?? 0,
    specialties: record?.specialties ?? [],
    serviceIds: record?.serviceIds ?? [],
    isActive: record?.isActive ?? true,
    order: record?.order ?? 0,
  });
  const { submit, error, pending } = useSubmit<BarberInput>('barbers', record?.id, close);
  const toggleService = (id: string, on: boolean) =>
    setV({ ...v, serviceIds: on ? [...v.serviceIds, id] : v.serviceIds.filter((s) => s !== id) });
  return (
    <form noValidate onSubmit={submit(barberInputSchema, v)} className="flex flex-col gap-5">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label={t('form.name')} required>
          {(p) => <Input {...p} value={v.fullName} onChange={(e) => setV({ ...v, fullName: e.target.value })} />}
        </Field>
        <Field label={t('admin.fields.slug')} required hint={t('admin.fields.slugHint')}>
          {(p) => <Input {...p} value={v.slug} onChange={(e) => setV({ ...v, slug: e.target.value })} />}
        </Field>
        <Field label={t('admin.fields.experience')} required>
          {(p) => (
            <Input
              {...p}
              type="number"
              min={0}
              max={80}
              value={v.experienceYears}
              onChange={(e) => setV({ ...v, experienceYears: num(e.target.value) })}
            />
          )}
        </Field>
        <Field label={t('admin.fields.order')}>
          {(p) => (
            <Input {...p} type="number" min={0} value={v.order} onChange={(e) => setV({ ...v, order: num(e.target.value) })} />
          )}
        </Field>
      </div>
      <LocalizedField
        label={t('staff.profile.title')}
        value={v.title}
        maxLength={120}
        onChange={(title) => setV({ ...v, title })}
      />
      <LocalizedField
        label={t('admin.fields.biography')}
        value={v.biography}
        multiline
        maxLength={3000}
        onChange={(biography) => setV({ ...v, biography })}
      />
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-[0.85rem] text-ivory">{t('admin.fields.specialties')}</legend>
        {v.specialties.map((s, i) => (
          <div key={i} className="flex items-end gap-2">
            <div className="flex-1">
              <LocalizedField
                label={`#${i + 1}`}
                value={s}
                maxLength={80}
                onChange={(next) => setV({ ...v, specialties: v.specialties.map((x, j) => (j === i ? next : x)) })}
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setV({ ...v, specialties: v.specialties.filter((_, j) => j !== i) })}
            >
              {t('actions.delete')}
            </Button>
          </div>
        ))}
        {v.specialties.length < 12 && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            leftIcon={<Plus />}
            className="self-start"
            onClick={() => setV({ ...v, specialties: [...v.specialties, emptyText()] })}
          >
            {t('admin.fields.addSpecialty')}
          </Button>
        )}
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[0.85rem] text-ivory">{t('admin.fields.services')}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(services.data?.data ?? []).map((s) => (
            <Checkbox
              key={s.id}
              label={l(s.name as LocalizedText)}
              checked={v.serviceIds.includes(s.id)}
              onChange={(e) => toggleService(s.id, e.target.checked)}
            />
          ))}
        </div>
      </fieldset>
      <MediaField
        folder="barbers"
        value={v.photo}
        currentUrl={record?.photo?.provider === 'firebase' ? record.photo.url : undefined}
        onChange={(photo) => setV({ ...v, photo })}
      />
      <Switch checked={v.isActive} onCheckedChange={(isActive) => setV({ ...v, isActive })} label={t('admin.fields.active')} />
      <FormFooter error={error} pending={pending} close={close} />
    </form>
  );
}

/** Creates the barber's sign-in (role barber, linked to this chair) and shows the one-time setup link. */
function StaffAccountButton({ barber }: { barber: BarberRecord }) {
  const { t } = useI18n();
  const create = useCreateStaffAccount();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (barber.userId) return <Badge tone="gold">{t('admin.barbers.hasAccount')}</Badge>;
  return (
    <>
      <Button size="sm" variant="ghost" leftIcon={<KeyRound />} onClick={() => setOpen(true)}>
        {t('admin.barbers.createAccount')}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t('admin.barbers.createAccount')} description={barber.fullName}>
        {link !== null ? (
          <div className="flex flex-col gap-4">
            <p className="text-[0.9rem] text-ivory">{t('admin.barbers.created')}</p>
            {link ? (
              <Input readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label={t('admin.barbers.setupLink')} />
            ) : (
              <p className="text-[0.9rem] text-muted">{t('admin.barbers.noLink')}</p>
            )}
            <p className="text-[0.8rem] text-muted">{t('admin.barbers.linkOnce')}</p>
          </div>
        ) : (
          <form
            noValidate
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              setError(null);
              create.mutate(
                { barberId: barber.id, email: email.trim() },
                {
                  onSuccess: (res) => setLink(res.setupLink ?? ''),
                  onError: (err) =>
                    setError(
                      err instanceof ApiError && err.code === 'EMAIL_TAKEN'
                        ? t('auth.errors.emailTaken')
                        : err instanceof ApiError && err.code === 'VALIDATION_ERROR'
                          ? t('validation.email')
                          : t('auth.errors.generic'),
                    ),
                },
              );
            }}
          >
            <Field label={t('form.email')} required error={error ?? undefined}>
              {(p) => <Input {...p} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
            </Field>
            <Button type="submit" loading={create.isPending} className="self-end">
              {t('admin.barbers.createAccount')}
            </Button>
          </form>
        )}
      </Dialog>
    </>
  );
}

export function AdminBarbersPage() {
  const { t, l } = useI18n();
  return (
    <CrudPage<BarberRecord>
      resource="barbers"
      title={t('dashboard.nav.barbers')}
      newLabel={t('admin.barbers.new')}
      columns={[
        { key: 'name', header: t('form.name'), cell: (r) => r.fullName, primary: true },
        { key: 'title', header: t('staff.profile.title'), cell: (r) => l(r.title) },
        { key: 'active', header: t('admin.fields.status'), cell: (r) => <ActiveBadge on={r.isActive} /> },
        { key: 'account', header: t('admin.barbers.account'), cell: (r) => <StaffAccountButton barber={r} /> },
      ]}
      form={(r, close) => <BarberForm record={r} close={close} />}
    />
  );
}

/* ───────── Gallery ───────── */

type GalleryRecord = AdminRecord & Omit<GalleryInput, 'image'> & { image: MediaAsset };

function GalleryForm({ record, close }: { record: GalleryRecord | null; close: () => void }) {
  const { t } = useI18n();
  const barbers = useAdminList('barbers');
  const [v, setV] = useState<Omit<GalleryInput, 'image'> & { image: MediaInput | null }>({
    image: toMediaInput(record?.image),
    caption: record?.caption ?? null,
    barberId: record?.barberId ?? null,
    isPublished: record?.isPublished ?? true,
    order: record?.order ?? 0,
  });
  const { submit, error, pending } = useSubmit<GalleryInput>('gallery', record?.id, close);
  return (
    <form noValidate onSubmit={submit(galleryInputSchema, v)} className="flex flex-col gap-5">
      <MediaField
        folder="gallery"
        required
        value={v.image}
        currentUrl={record?.image.provider === 'firebase' ? record.image.url : undefined}
        onChange={(image) => setV({ ...v, image })}
      />
      <Switch
        checked={v.caption !== null}
        onCheckedChange={(on) => setV({ ...v, caption: on ? emptyText() : null })}
        label={t('admin.gallery.withCaption')}
      />
      {v.caption && (
        <LocalizedField
          label={t('admin.gallery.caption')}
          value={v.caption}
          maxLength={200}
          onChange={(caption) => setV({ ...v, caption })}
        />
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Field label={t('booking.steps.barber')} optional>
          {(p) => (
            <Select {...p} value={v.barberId ?? ''} onChange={(e) => setV({ ...v, barberId: e.target.value || null })}>
              <option value="">—</option>
              {(barbers.data?.data ?? []).map((b) => (
                <option key={b.id} value={b.id}>
                  {String(b.fullName)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t('admin.fields.order')}>
          {(p) => (
            <Input {...p} type="number" min={0} value={v.order} onChange={(e) => setV({ ...v, order: num(e.target.value) })} />
          )}
        </Field>
      </div>
      <Switch
        checked={v.isPublished}
        onCheckedChange={(isPublished) => setV({ ...v, isPublished })}
        label={t('admin.gallery.published')}
      />
      <FormFooter error={error} pending={pending} close={close} />
    </form>
  );
}

export function AdminGalleryPage() {
  const { t, l } = useI18n();
  return (
    <CrudPage<GalleryRecord>
      resource="gallery"
      title={t('dashboard.nav.gallery')}
      newLabel={t('admin.gallery.new')}
      columns={[
        {
          key: 'image',
          header: t('admin.media.image'),
          primary: true,
          cell: (r) => (
            <span className="flex items-center gap-3">
              <Picture asset={r.image} sizes="64px" className="size-14 shrink-0 overflow-hidden rounded-sm" />
              <span className="line-clamp-2 text-[0.85rem]">{l(r.image.alt)}</span>
            </span>
          ),
        },
        { key: 'credit', header: t('admin.media.author'), cell: (r) => r.image.credit.author },
        {
          key: 'published',
          header: t('admin.fields.status'),
          cell: (r) =>
            r.isPublished ? (
              <Badge tone="success" dot>
                <Eye aria-hidden className="size-3" /> {t('admin.gallery.published')}
              </Badge>
            ) : (
              <Badge dot>
                <EyeOff aria-hidden className="size-3" /> {t('admin.fields.hidden')}
              </Badge>
            ),
        },
      ]}
      form={(r, close) => <GalleryForm record={r} close={close} />}
    />
  );
}
