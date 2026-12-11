/** Single source of truth for public URLs, so every link and CTA points at a real route. */
export const paths = {
  home: '/',
  services: '/services',
  barbers: '/barbers',
  barber: (slug: string) => `/barbers/${slug}`,
  gallery: '/gallery',
  about: '/about',
  reviews: '/reviews',
  contact: '/contact',
  book: '/book',
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
  account: '/account',
  accountSection: (section: string) => `/account/${section}`,
  appointment: (id: string) => `/account/appointments/${id}`,
  barberArea: '/barber',
  admin: '/admin',
  styleguide: '/styleguide',
  dashboardPreview: (role: 'customer' | 'barber' | 'admin', section = '') =>
    `/styleguide/dashboard/${role}${section ? `/${section}` : ''}`,
} as const;

export const primaryNav = [
  { to: paths.services, key: 'nav.services' },
  { to: paths.barbers, key: 'nav.barbers' },
  { to: paths.gallery, key: 'nav.gallery' },
  { to: paths.about, key: 'nav.about' },
  { to: paths.reviews, key: 'nav.reviews' },
  { to: paths.contact, key: 'nav.contact' },
] as const;
