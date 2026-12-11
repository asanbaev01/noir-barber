import { useRef, useState } from 'react';
import { ImageUp } from 'lucide-react';
import { LOCALES, type LocalizedText, type MediaAsset } from '@noir/shared';
import type { MediaInput } from '@noir/shared/schemas';
import { Picture } from '@/components/media/Picture';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input, Textarea } from '@/components/ui/Input';
import { useI18n } from '@/i18n';
import { loadFirebase } from '@/services/firebase';

export const emptyText = (): LocalizedText => ({ ky: '', ru: '', en: '' });

/** One input per site language; every language is required by the API. */
export function LocalizedField({
  label,
  value,
  onChange,
  multiline,
  maxLength,
}: {
  label: string;
  value: LocalizedText;
  onChange: (v: LocalizedText) => void;
  multiline?: boolean;
  maxLength?: number;
}) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 text-[0.85rem] text-ivory">{label}</legend>
      <div className="grid gap-3 md:grid-cols-3">
        {LOCALES.map((loc) => (
          <Field key={loc} label={loc.toUpperCase()} required>
            {(p) =>
              multiline ? (
                <Textarea
                  {...p}
                  rows={4}
                  maxLength={maxLength}
                  value={value[loc]}
                  onChange={(e) => onChange({ ...value, [loc]: e.target.value })}
                />
              ) : (
                <Input
                  {...p}
                  maxLength={maxLength}
                  value={value[loc]}
                  onChange={(e) => onChange({ ...value, [loc]: e.target.value })}
                />
              )
            }
          </Field>
        ))}
      </div>
    </fieldset>
  );
}

/** Stored asset (with server-built URL) → the input shape the API accepts. */
export function toMediaInput(asset: MediaAsset | null | undefined): MediaInput | null {
  if (!asset) return null;
  const base = {
    id: asset.id,
    alt: asset.alt,
    width: asset.width,
    height: asset.height,
    credit: asset.credit,
    ...(asset.focus ? { focus: asset.focus } : {}),
  };
  if (asset.provider === 'unsplash') return { provider: 'unsplash', photoPath: asset.photoPath, ...base };
  if (asset.provider === 'firebase') return { provider: 'firebase', path: asset.path, ...base };
  return null;
}

const ACCEPT = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 10 * 1024 * 1024;

function measure(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('unreadable'));
    };
    img.src = url;
  });
}

/**
 * Image picker for admin forms: uploads to Firebase Storage (public/<folder>/…, admin-only by storage.rules)
 * and returns a media input. The server verifies the file exists before saving the record.
 */
export function MediaField({
  folder,
  value,
  onChange,
  required,
  currentUrl,
}: {
  currentUrl?: string;
  folder: 'gallery' | 'barbers' | 'services';
  value: MediaInput | null;
  onChange: (v: MediaInput | null) => void;
  required?: boolean;
}) {
  const { t } = useI18n();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(currentUrl ?? null);

  const upload = async (file: File) => {
    setError(null);
    if (!ACCEPT.includes(file.type)) return setError(t('admin.media.type'));
    if (file.size >= MAX_BYTES) return setError(t('admin.media.size'));
    setBusy(true);
    try {
      const { width, height } = await measure(file);
      const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
      const id = crypto.randomUUID();
      const path = `public/${folder}/${id}.${ext}`;
      const { storage, storageRef, uploadBytes } = await loadFirebase();
      await uploadBytes(storageRef(storage, path), file, {
        contentType: file.type,
        cacheControl: 'public, max-age=31536000, immutable',
      });
      setPreview(URL.createObjectURL(file));
      onChange({
        provider: 'firebase',
        path,
        id,
        width,
        height,
        alt: value?.alt ?? emptyText(),
        credit: value?.credit ?? { author: 'NOIR', authorUrl: '', source: 'NOIR', sourceUrl: '' },
      });
    } catch {
      setError(t('admin.media.failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <fieldset className="flex flex-col gap-4 rounded-md border border-line-soft p-4">
      <legend className="px-1 text-[0.85rem] text-ivory">
        {t('admin.media.image')}
        {!required && <span className="ml-2 text-muted">({t('form.optional')})</span>}
      </legend>
      <div className="flex flex-wrap items-center gap-4">
        <div className="grid size-24 place-items-center overflow-hidden rounded-sm border border-line-soft bg-noir-elevated">
          {preview ? (
            <img src={preview} alt="" className="size-full object-cover" />
          ) : value && value.provider === 'unsplash' ? (
            <Picture asset={{ ...value, provider: 'unsplash' }} sizes="96px" className="size-full" />
          ) : (
            <ImageUp aria-hidden className="size-6 text-faint" />
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept={ACCEPT.join(',')}
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void upload(file);
            e.target.value = '';
          }}
        />
        <Button type="button" variant="secondary" size="sm" loading={busy} onClick={() => fileRef.current?.click()}>
          {value ? t('admin.media.replace') : t('admin.media.upload')}
        </Button>
        {value && !required && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
            {t('admin.media.remove')}
          </Button>
        )}
      </div>
      <p className="text-[0.8rem] text-muted">{t('admin.media.rules')}</p>
      {error && (
        <p role="alert" className="text-[0.85rem] text-danger">
          {error}
        </p>
      )}
      {value && (
        <>
          <LocalizedField
            label={t('admin.media.alt')}
            value={value.alt}
            maxLength={300}
            onChange={(alt) => onChange({ ...value, alt })}
          />
          {value.provider === 'firebase' && (
            <div className="grid gap-3 md:grid-cols-2">
              <Field label={t('admin.media.author')} required>
                {(p) => (
                  <Input
                    {...p}
                    value={value.credit.author}
                    onChange={(e) => onChange({ ...value, credit: { ...value.credit, author: e.target.value } })}
                  />
                )}
              </Field>
              <Field label={t('admin.media.authorUrl')} required hint="https://…">
                {(p) => (
                  <Input
                    {...p}
                    type="url"
                    value={value.credit.authorUrl}
                    onChange={(e) =>
                      onChange({ ...value, credit: { ...value.credit, authorUrl: e.target.value, sourceUrl: e.target.value } })
                    }
                  />
                )}
              </Field>
            </div>
          )}
          {value.provider === 'unsplash' && (
            <p className="text-[0.8rem] text-muted">{t('admin.media.credit', { author: value.credit.author })}</p>
          )}
        </>
      )}
    </fieldset>
  );
}
