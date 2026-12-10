import type { ComponentType } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router';
import PublicLayout from '@/layouts/public/PublicLayout';
import RouteErrorPage from '@/pages/RouteErrorPage';
import type { PageKey } from '@/pages/UnderConstructionPage';
import { paths } from './paths';

type PageModule = { default: ComponentType };
const page = (load: () => Promise<PageModule>) => async () => ({ Component: (await load()).default });

const construction = (key: PageKey) => async () => {
  const m = await import('@/pages/UnderConstructionPage');
  return { Component: m.makeUnderConstructionPage(key) };
};

const styleguideEnabled = import.meta.env.DEV || import.meta.env.VITE_ENABLE_STYLEGUIDE === 'true';

export const routes: RouteObject[] = [
  {
    element: <PublicLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, lazy: page(() => import('@/pages/HomePage')) },
      // Phase 3 builds these pages. Until then each one says so honestly.
      { path: paths.services, lazy: construction('services') },
      { path: paths.barbers, lazy: construction('barbers') },
      { path: '/barbers/:slug', lazy: construction('barberDetails') },
      { path: paths.gallery, lazy: construction('gallery') },
      { path: paths.about, lazy: construction('about') },
      { path: paths.reviews, lazy: construction('reviews') },
      { path: paths.contact, lazy: construction('contact') },
      { path: paths.book, lazy: construction('booking') },
      { path: paths.login, lazy: construction('login') },
      { path: paths.register, lazy: construction('register') },
      ...(styleguideEnabled ? [{ path: paths.styleguide, lazy: page(() => import('@/pages/styleguide/StyleguidePage')) }] : []),
      { path: '*', lazy: page(() => import('@/pages/NotFoundPage')) },
    ],
  },
  ...(styleguideEnabled
    ? [
        {
          path: '/styleguide/dashboard/:role/*',
          errorElement: <RouteErrorPage />,
          lazy: page(() => import('@/pages/styleguide/DashboardPreviewPage')),
        },
      ]
    : []),
];

export const createRouter = () => createBrowserRouter(routes);
