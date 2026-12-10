import { paths } from '@/app/paths';
import { Monogram } from '@/components/brand/Logo';
import { Reveal } from '@/components/motion/Reveal';
import { ButtonLink } from '@/components/ui/Button';
import { useI18n } from '@/i18n';

export default function NotFoundPage() {
  const { t } = useI18n();
  return (
    <section className="grain relative flex min-h-[80svh] items-center overflow-hidden pt-32 pb-20">
      <div className="container-noir relative z-10 flex flex-col items-center text-center">
        <Reveal className="flex flex-col items-center gap-8">
          <div className="relative">
            <span className="font-display text-[clamp(7rem,22vw,15rem)] leading-none font-normal text-transparent [-webkit-text-stroke:1px_rgb(198_165_107/0.55)]">
              404
            </span>
            <Monogram className="absolute top-1/2 left-1/2 size-20 -translate-x-1/2 -translate-y-1/2" />
          </div>
          <h1 className="font-display text-display-md text-ivory">{t('states.notFoundTitle')}</h1>
          <p className="max-w-md text-muted">{t('states.notFoundDescription')}</p>
          <ButtonLink to={paths.home} variant="secondary">
            {t('states.goHome')}
          </ButtonLink>
        </Reveal>
      </div>
    </section>
  );
}
