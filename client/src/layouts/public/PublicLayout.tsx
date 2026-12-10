import { useState } from 'react';
import { ScrollRestoration, useLocation, useOutlet } from 'react-router';
import { AnimatePresence, m } from 'framer-motion';
import { useI18n } from '@/i18n';
import { pageTransition } from '@/lib/motion';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

/** Keeps the outgoing page rendered while it animates out. */
function FrozenOutlet() {
  const outlet = useOutlet();
  const [frozen] = useState(outlet);
  return frozen;
}

export default function PublicLayout() {
  const { t } = useI18n();
  const location = useLocation();

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-[200] rounded-xs bg-gold px-4 py-2 text-[0.75rem] font-semibold text-noir-bg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t('nav.skipToContent')}
      </a>
      <SiteHeader />
      <AnimatePresence mode="wait" initial={false}>
        <m.main
          key={location.pathname}
          id="main"
          tabIndex={-1}
          variants={pageTransition}
          initial="initial"
          animate="enter"
          exit="exit"
          className="flex flex-1 flex-col outline-none"
        >
          <FrozenOutlet />
        </m.main>
      </AnimatePresence>
      <SiteFooter />
      <ScrollRestoration />
    </div>
  );
}
