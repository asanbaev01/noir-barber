import { zodResolver } from '@hookform/resolvers/zod';
import { Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { loginSchema, type LoginInput } from '@noir/shared/schemas';
import { paths } from '@/app/paths';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input, PasswordInput } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { describeAuthError, safeNext, useLogin } from '@/features/auth/api';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { FormAlert } from '@/features/auth/FormAlert';
import { homeOf, useSession } from '@/features/auth/session';
import { useI18n } from '@/i18n';

export default function LoginPage() {
  const { t } = useI18n();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const requested = params.get('next');
  const next = safeNext(requested);
  const session = useSession();
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema), mode: 'onTouched' });

  const failure = login.isError ? describeAuthError(login.error) : null;

  const onSubmit = handleSubmit((values) =>
    login.mutate(values, {
      onSuccess: (user) => {
        toast.success(t('auth.login.success'));
        void navigate(requested ? next : homeOf(user.role), { replace: true });
      },
    }),
  );

  if (session.status === 'authenticated' && session.user && !login.isPending) {
    return <Navigate to={requested ? next : homeOf(session.user.role)} replace />;
  }

  return (
    <AuthLayout
      eyebrow={t('auth.login.eyebrow')}
      title={t('pages.login.title')}
      description={t('pages.login.description')}
      footer={
        <>
          {t('auth.login.noAccount')}{' '}
          <Link
            to={`${paths.register}${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`}
            className="text-gold-light link-underline"
          >
            {t('nav.register')}
          </Link>
        </>
      }
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
        {failure && <FormAlert kind={failure.kind} />}
        <Field label={t('form.email')} required error={errors.email?.message ?? failure?.fields.email}>
          {(p) => <Input {...p} {...register('email')} type="email" autoComplete="email" inputMode="email" leftIcon={<Mail />} />}
        </Field>
        <Field label={t('form.password')} required error={errors.password?.message ?? failure?.fields.password}>
          {(p) => <PasswordInput {...p} {...register('password')} autoComplete="current-password" />}
        </Field>
        <p className="-mt-2 text-right text-[0.85rem]">
          <Link to={paths.forgotPassword} className="text-muted link-underline hover:text-ivory">
            {t('auth.reset.link')}
          </Link>
        </p>
        <Button type="submit" size="lg" fullWidth loading={login.isPending}>
          {t('actions.signIn')}
        </Button>
        <p className="text-[0.8rem] text-muted">{t('auth.login.staffNote')}</p>
      </form>
    </AuthLayout>
  );
}
