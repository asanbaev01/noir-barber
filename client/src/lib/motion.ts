import type { Transition, Variants } from 'framer-motion';

export const EASE_LUXE = [0.22, 1, 0.36, 1] as const;

export const transitions = {
  base: { duration: 0.6, ease: EASE_LUXE } satisfies Transition,
  slow: { duration: 1.1, ease: EASE_LUXE } satisfies Transition,
  quick: { duration: 0.28, ease: EASE_LUXE } satisfies Transition,
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: transitions.base },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: transitions.base },
};

export const stagger = (staggerChildren = 0.08, delayChildren = 0): Variants => ({
  hidden: {},
  visible: { transition: { staggerChildren, delayChildren } },
});

export const pageTransition: Variants = {
  initial: { opacity: 0, y: 12 },
  enter: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_LUXE } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.25, ease: EASE_LUXE } },
};
