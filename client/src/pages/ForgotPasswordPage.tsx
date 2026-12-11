import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { MailCheck, Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';
import { emailField } from '@noir/shared/schemas';
import { paths } from '@/app/paths';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { describeAuthError } from '@/features/auth/api';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { FormAlert } from '@/features/auth/FormAlert';
import { useSession } from '@/features/auth/session';
import { useI18n } from '@/i18n';

const schema = z.object({ email: emailField });

/**
 * Password reset through Firebase Auth (sendPasswordResetEmail). The answer is the same whether or not
 * the address has an account, so the form cannot be used to find out who is registered.
 */
export default function ForgotPasswordPage() {
  const { t } = useI18n();
  const session = useSession();
  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState<ReturnType<typeof describeAuthError> | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), mode: 'onTouched' });

  const onSubmit = handleSubmit(async ({ email }) => {
    setFailure(null);
    try {
      await session.sendPasswordReset(email);
      setSent(true);
    } catch (error) {
      const described = describeAuthError(error);
      // Unknown address: report success anyway (no account enumeration).
      if (described.kind === 'invalidCredentials') setSent(true);
      else setFailure(described);
    }
  });

  return (
    <AuthLayout
      eyebrow={t('auth.reset.eyebrow')}
      title={t('auth.reset.title')}
      description={t('auth.reset.description')}
      footer={
        <Link to={paths.login} className="text-gold-light link-underline">
          {t('auth.reset.back')}
        </Link>
      }
    >
      {sent ? (
        <div role="status" className="flex gap-4 rounded-md border border-line bg-noir-surface p-6">
          <MailCheck aria-hidden className="size-6 shrink-0 text-gold" />
          <p className="text-[0.95rem] leading-relaxed text-ivory/90">{t('auth.reset.sent')}</p>
        </div>
      ) : (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
          {failure && <FormAlert kind={failure.kind} />}
          <Field label={t('form.email')} required error={errors.email?.message}>
            {(p) => (
              <Input {...p} {...register('email')} type="email" autoComplete="email" inputMode="email" leftIcon={<Mail />} />
            )}
          </Field>
          <Button type="submit" size="lg" fullWidth loading={isSubmitting} disabled={!session.available}>
            {t('auth.reset.submit')}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
