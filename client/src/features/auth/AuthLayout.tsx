import type { ReactNode } from 'react';
import { ImageCredit, Picture } from '@/components/media/Picture';
import { Reveal } from '@/components/motion/Reveal';
import { SectionHeading } from '@/components/ui/Typography';
import { media } from '@/content/media';

/** Split layout for sign-in and registration: form on the left, photograph on large screens. */
export function AuthLayout({
  eyebrow,
  title,
  accent,
  description,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  const photo = media.auth;
  return (
    <section className="relative min-h-[100svh] lg:grid lg:grid-cols-2">
      <div className="container-noir flex flex-col justify-center pt-32 pb-20 lg:max-w-none lg:px-16 lg:pt-36 xl:px-24">
        <Reveal className="mx-auto flex w-full max-w-md flex-col gap-10">
          <SectionHeading as="h1" size="lg" eyebrow={eyebrow} title={title} accent={accent} description={description} />
          {children}
          <div className="border-t border-line-soft pt-6 text-[0.9rem] text-muted">{footer}</div>
        </Reveal>
      </div>
      <div className="relative hidden lg:block">
        <div className="sticky top-0 h-[100svh]">
          <Picture asset={photo} sizes="50vw" className="size-full" decorative />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-noir-bg via-noir-bg/20 to-noir-bg/10" />
          <ImageCredit asset={photo} className="absolute right-6 bottom-6" />
        </div>
      </div>
    </section>
  );
}
