import type { ComponentType } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router';
import PublicLayout from '@/layouts/public/PublicLayout';
import RouteErrorPage from '@/pages/RouteErrorPage';
import { paths } from './paths';

type PageModule = { default: ComponentType };
const page = (load: () => Promise<PageModule>) => async () => ({ Component: (await load()).default });

const styleguideEnabled = import.meta.env.DEV || import.meta.env.VITE_ENABLE_STYLEGUIDE === 'true';

export const routes: RouteObject[] = [
  {
    element: <PublicLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, lazy: page(() => import('@/pages/HomePage')) },
      { path: paths.services, lazy: page(() => import('@/pages/ServicesPage')) },
      { path: paths.barbers, lazy: page(() => import('@/pages/BarbersPage')) },
      { path: '/barbers/:slug', lazy: page(() => import('@/pages/BarberDetailsPage')) },
      { path: paths.gallery, lazy: page(() => import('@/pages/GalleryPage')) },
      { path: paths.about, lazy: page(() => import('@/pages/AboutPage')) },
      { path: paths.reviews, lazy: page(() => import('@/pages/ReviewsPage')) },
      { path: paths.contact, lazy: page(() => import('@/pages/ContactPage')) },
      { path: paths.book, lazy: page(() => import('@/pages/BookingPage')) },
      { path: paths.login, lazy: page(() => import('@/pages/LoginPage')) },
      { path: paths.register, lazy: page(() => import('@/pages/RegisterPage')) },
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
