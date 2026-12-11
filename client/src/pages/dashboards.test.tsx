import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import type { AppointmentDTO, AuthUserDTO, BarberDTO, Paginated, PublicSettingsDTO, ServiceDTO } from '@noir/shared';
import { routes } from '@/app/router';
import { fakeSession, Wrapper } from '@/test/render';

// Test fixtures only: they exercise the UI against API-shaped responses and never ship to the site.
const text = (en: string) => ({ ky: en, ru: en, en });
const page = <T,>(data: T[]): Paginated<T> => ({ data, meta: { page: 1, limit: 10, total: data.length, pages: 1 } });
const user = (role: AuthUserDTO['role'], phone: string | null = '+996555000111'): AuthUserDTO => ({
  id: 'u1',
  name: 'Test Client',
  email: 'client@example.test',
  phone,
  role,
  barberId: role === 'barber' ? 'b1' : null,
});
const service: ServiceDTO = {
  id: 's1',
  slug: 'test-cut',
  name: text('Test cut'),
  description: text('Fixture'),
  price: 1500,
  currency: 'KGS',
  durationMin: 45,
  category: { id: 'c1', slug: 'hair', name: text('Hair') },
  image: null,
  isFeatured: false,
};
const barber: BarberDTO = {
  id: 'b1',
  slug: 'test-barber',
  fullName: 'Test Barber',
  title: text('Barber'),
  biography: text('Fixture'),
  photo: null,
  experienceYears: 3,
  specialties: [],
  rating: null,
  ratingCount: 0,
  serviceIds: ['s1'],
};
const settings: PublicSettingsDTO = {
  businessName: 'NOIR',
  address: text('Fixture street 1'),
  phone: '+996555000000',
  email: 'hello@example.test',
  currency: 'KGS',
  timezone: 'Asia/Bishkek',
  mapUrl: null,
  socials: {},
  workingHours: [0, 1, 2, 3, 4, 5, 6].map((d) => ({ dayOfWeek: d, isOpen: true, open: '10:00', close: '20:00' })),
  booking: { slotIntervalMin: 30, minLeadTimeMin: 0, maxAdvanceDays: 30, cancellationWindowHours: 2 },
} as PublicSettingsDTO;
const appointment: AppointmentDTO = {
  id: 'a1',
  status: 'pending',
  start: '2030-01-10T06:00:00.000Z',
  end: '2030-01-10T06:45:00.000Z',
  localDate: '2030-01-10',
  service: { id: 's1', name: text('Test cut'), price: 1500, currency: 'KGS', durationMin: 45 },
  barber: { id: 'b1', slug: 'test-barber', fullName: 'Test Barber' },
  notes: null,
  reviewed: false,
  cancelledBy: null,
  statusHistory: [],
  createdAt: '2029-12-01T00:00:00.000Z',
};

type Handler = (init: RequestInit | undefined, url: URL) => Response;
function mockApi(table: Record<string, unknown | Handler>) {
  const calls: { method: string; path: string; body: unknown }[] = [];
  vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    const method = init?.method ?? 'GET';
    calls.push({ method, path, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    const entry = table[`${method} ${path}`] ?? table[path];
    if (entry === undefined)
      return Promise.resolve(Response.json({ error: { code: 'NOT_FOUND', message: 'Not found' } }, { status: 404 }));
    return Promise.resolve(typeof entry === 'function' ? (entry as Handler)(init, url) : Response.json(entry));
  });
  return calls;
}

function renderAt(path: string, session: ReturnType<typeof fakeSession>) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <Wrapper locale="en" session={session}>
      <RouterProvider router={router} />
    </Wrapper>,
  );
  return router;
}

afterEach(() => vi.unstubAllGlobals());

describe('protected areas', () => {
  it('sends guests to sign-in and keeps the address to return to', async () => {
    mockApi({});
    const router = renderAt('/account/history', fakeSession(null));
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(router.state.location.search).toBe(`?next=${encodeURIComponent('/account/history')}`);
  });

  it('shows a clear no-access screen for the wrong role', async () => {
    mockApi({ '/me/notifications': [] });
    renderAt('/admin', fakeSession(user('customer')));
    expect(await screen.findByRole('heading', { name: 'No access to this section' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to my dashboard' })).toHaveAttribute('href', '/account');
  });

  it('renders the customer dashboard with real API data', async () => {
    mockApi({
      '/me/notifications': [],
      '/me/appointments': page([appointment]),
      '/me/favorites': [barber],
      '/settings/public': settings,
    });
    renderAt('/account', fakeSession(user('customer')));
    expect(await screen.findByRole('heading', { name: 'Welcome, Test' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Test cut' })).toHaveAttribute('href', '/account/appointments/a1');
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
  });

  it('lets a customer cancel inside the window after confirming', async () => {
    const calls = mockApi({
      '/me/notifications': [],
      '/settings/public': settings,
      '/me/appointments/a1': appointment,
      'POST /me/appointments/a1/cancel': { ...appointment, status: 'cancelled', cancelledBy: 'customer' },
    });
    renderAt('/account/appointments/a1', fakeSession(user('customer')));
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel booking' }));
    const dialog = await screen.findByRole('alertdialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel booking' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'POST' && c.path === '/me/appointments/a1/cancel')).toBe(true));
  });
});

describe('booking confirmation', () => {
  const confirmUrl = `/book?service=test-cut&barber=test-barber&date=2030-01-10&time=${encodeURIComponent('2030-01-10T06:00:00.000Z')}`;
  const catalog = { '/services': page([service]), '/barbers': page([barber]), '/settings/public': settings };

  it('sends only identifiers and shows the server’s booking', async () => {
    const calls = mockApi({ ...catalog, 'POST /appointments': () => Response.json({ appointment }, { status: 201 }) });
    renderAt(confirmUrl, fakeSession(user('customer')));
    await userEvent.click(await screen.findByRole('button', { name: 'Confirm booking' }));
    expect(await screen.findByRole('heading', { name: 'You’re booked' })).toBeInTheDocument();
    const post = calls.find((c) => c.method === 'POST');
    expect(post?.body).toEqual({ serviceId: 's1', barberId: 'b1', start: '2030-01-10T06:00:00.000Z' });
    expect(screen.getByRole('button', { name: 'Add to calendar' })).toBeInTheDocument();
  });

  it('returns to the time step when the slot was just taken', async () => {
    mockApi({
      ...catalog,
      '/appointments/available-slots': { date: '2030-01-10', reason: null, slots: [] },
      'POST /appointments': () => Response.json({ error: { code: 'SLOT_TAKEN', message: 'taken' } }, { status: 409 }),
    });
    const router = renderAt(confirmUrl, fakeSession(user('customer')));
    await userEvent.click(await screen.findByRole('button', { name: 'Confirm booking' }));
    await waitFor(() => expect(new URLSearchParams(router.state.location.search).get('time')).toBeNull());
    expect(await screen.findByText(/Someone has just taken this time/)).toBeInTheDocument();
  });

  it('asks for a phone number before booking', async () => {
    mockApi(catalog);
    renderAt(confirmUrl, fakeSession(user('customer', null)));
    expect(await screen.findByText(/Add your phone number/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm booking' })).toBeDisabled();
  });
});
