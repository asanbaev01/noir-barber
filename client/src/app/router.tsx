import type { ComponentType } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router';
import { RoleArea } from '@/features/dashboard/RoleArea';
import PublicLayout from '@/layouts/public/PublicLayout';
import RouteErrorPage from '@/pages/RouteErrorPage';
import { paths } from './paths';

type PageModule = { default: ComponentType };
const page = (load: () => Promise<PageModule>) => async () => ({ Component: (await load()).default });

/** Lazy route for a named export (dashboard pages live several to a file). */
const named =
  <M extends Record<string, unknown>>(load: () => Promise<M>, name: keyof M) =>
  async () => ({ Component: (await load())[name] as ComponentType });
const account = () => import('@/pages/account/AccountPages');
const barber = () => import('@/pages/barber/BarberPages');
const adminCatalog = () => import('@/pages/admin/AdminCatalogPages');
const adminOps = () => import('@/pages/admin/AdminOpsPages');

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
      { path: paths.forgotPassword, lazy: page(() => import('@/pages/ForgotPasswordPage')) },
      ...(styleguideEnabled ? [{ path: paths.styleguide, lazy: page(() => import('@/pages/styleguide/StyleguidePage')) }] : []),
      { path: '*', lazy: page(() => import('@/pages/NotFoundPage')) },
    ],
  },
  {
    path: paths.account,
    element: <RoleArea role="customer" />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, lazy: named(account, 'AccountOverviewPage') },
      { path: 'upcoming', lazy: named(account, 'UpcomingPage') },
      { path: 'history', lazy: named(account, 'HistoryPage') },
      { path: 'appointments/:id', lazy: named(account, 'AppointmentDetailsPage') },
      { path: 'favorites', lazy: named(account, 'FavoritesPage') },
      { path: 'reviews', lazy: named(account, 'MyReviewsPage') },
      { path: 'profile', lazy: named(account, 'ProfilePage') },
      { path: '*', lazy: page(() => import('@/pages/NotFoundPage')) },
    ],
  },
  {
    path: paths.barberArea,
    element: <RoleArea role="barber" />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, lazy: named(barber, 'BarberTodayPage') },
      { path: 'appointments', lazy: named(barber, 'BarberUpcomingPage') },
      { path: 'calendar', lazy: named(barber, 'BarberCalendarPage') },
      { path: 'schedule', lazy: named(barber, 'BarberSchedulePage') },
      { path: 'blocked', lazy: named(barber, 'BarberBlockedPage') },
      { path: 'customers', lazy: named(barber, 'BarberCustomersPage') },
      { path: 'stats', lazy: named(barber, 'BarberStatsPage') },
      { path: 'profile', lazy: named(barber, 'BarberProfilePage') },
      { path: '*', lazy: page(() => import('@/pages/NotFoundPage')) },
    ],
  },
  {
    path: paths.admin,
    element: <RoleArea role="admin" />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, lazy: named(adminOps, 'AdminOverviewPage') },
      { path: 'analytics', lazy: named(adminOps, 'AdminAnalyticsPage') },
      { path: 'appointments', lazy: named(adminOps, 'AdminAppointmentsPage') },
      { path: 'barbers', lazy: named(adminCatalog, 'AdminBarbersPage') },
      { path: 'customers', lazy: named(adminOps, 'AdminCustomersPage') },
      { path: 'services', lazy: named(adminCatalog, 'AdminServicesPage') },
      { path: 'categories', lazy: named(adminCatalog, 'AdminCategoriesPage') },
      { path: 'schedules', lazy: named(adminOps, 'AdminSchedulesPage') },
      { path: 'blocked', lazy: named(adminOps, 'AdminBlockedPage') },
      { path: 'reviews', lazy: named(adminOps, 'AdminReviewsPage') },
      { path: 'gallery', lazy: named(adminCatalog, 'AdminGalleryPage') },
      { path: 'notifications', lazy: named(adminOps, 'AdminNotificationsPage') },
      { path: 'settings', lazy: named(adminOps, 'AdminSettingsPage') },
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
