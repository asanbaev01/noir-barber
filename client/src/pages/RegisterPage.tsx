import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, Phone } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { registerSchema, type RegisterFormInput, type RegisterInput } from '@noir/shared/schemas';
import { paths } from '@/app/paths';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input, PasswordInput } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { describeAuthError, safeNext, useRegister } from '@/features/auth/api';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { FormAlert } from '@/features/auth/FormAlert';
import { homeOf } from '@/features/auth/session';
import { useI18n } from '@/i18n';

export default function RegisterPage() {
  const { t } = useI18n();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const requested = params.get('next');
  const next = safeNext(requested);
  const signUp = useRegister();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormInput, unknown, RegisterInput>({ resolver: zodResolver(registerSchema), mode: 'onTouched' });

  const failure = signUp.isError ? describeAuthError(signUp.error) : null;

  const onSubmit = handleSubmit(({ confirmPassword: _confirm, ...body }) =>
    signUp.mutate(body, {
      onSuccess: (user) => {
        toast.success(t('auth.register.success'));
        void navigate(requested ? next : homeOf(user.role), { replace: true });
      },
    }),
  );

  return (
    <AuthLayout
      eyebrow={t('auth.register.eyebrow')}
      title={t('pages.register.title')}
      description={t('pages.register.description')}
      footer={
        <>
          {t('auth.register.haveAccount')}{' '}
          <Link
            to={`${paths.login}${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`}
            className="text-gold-light link-underline"
          >
            {t('nav.login')}
          </Link>
        </>
      }
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
        {failure && failure.kind !== 'emailTaken' && <FormAlert kind={failure.kind} />}
        <Field label={t('form.name')} required error={errors.name?.message ?? failure?.fields.name}>
          {(p) => <Input {...p} {...register('name')} autoComplete="name" />}
        </Field>
        <Field label={t('form.email')} required error={errors.email?.message ?? failure?.fields.email}>
          {(p) => <Input {...p} {...register('email')} type="email" autoComplete="email" inputMode="email" leftIcon={<Mail />} />}
        </Field>
        <Field label={t('form.phone')} required error={errors.phone?.message ?? failure?.fields.phone} hint="+996 555 123 456">
          {(p) => <Input {...p} {...register('phone')} type="tel" autoComplete="tel" inputMode="tel" leftIcon={<Phone />} />}
        </Field>
        <Field
          label={t('form.password')}
          required
          error={errors.password?.message ?? failure?.fields.password}
          hint={t('auth.register.passwordHint')}
        >
          {(p) => <PasswordInput {...p} {...register('password')} autoComplete="new-password" />}
        </Field>
        <Field label={t('form.confirmPassword')} required error={errors.confirmPassword?.message}>
          {(p) => <PasswordInput {...p} {...register('confirmPassword')} autoComplete="new-password" />}
        </Field>
        <Button type="submit" size="lg" fullWidth loading={signUp.isPending}>
          {t('nav.register')}
        </Button>
        <p className="text-[0.8rem] text-muted">{t('auth.register.privacy')}</p>
      </form>
    </AuthLayout>
  );
}
