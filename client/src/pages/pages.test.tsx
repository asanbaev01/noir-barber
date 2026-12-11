import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import type { BarberDTO, CategoryDTO, Paginated, ServiceDTO } from '@noir/shared';
import { routes } from '@/app/router';
import { apiDown, apiRoutes, Wrapper } from '@/test/render';

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <Wrapper locale="en">
      <RouterProvider router={router} />
    </Wrapper>,
  );
  return router;
}

const page = <T,>(data: T[]): Paginated<T> => ({ data, meta: { page: 1, limit: 100, total: data.length, pages: 1 } });
const text = (en: string) => ({ ky: en, ru: en, en });

// Test fixtures only: they exercise rendering of API responses and never ship to the site.
const category: CategoryDTO = { id: 'c1', slug: 'hair', name: text('Hair'), order: 1 };
const service: ServiceDTO = {
  id: 's1',
  slug: 'test-cut',
  name: text('Test cut'),
  description: text('Fixture service'),
  price: 1500,
  currency: 'KGS',
  durationMin: 45,
  category: { id: 'c1', slug: 'hair', name: text('Hair') },
  image: null,
  isFeatured: true,
};
const barber = (id: string, fullName: string, serviceIds: string[]): BarberDTO => ({
  id,
  slug: fullName.toLowerCase().replace(' ', '-'),
  fullName,
  title: text('Barber'),
  biography: text('Fixture biography'),
  photo: null,
  experienceYears: 3,
  specialties: [],
  rating: null,
  ratingCount: 0,
  serviceIds,
});

afterEach(() => vi.unstubAllGlobals());

describe('without a backend (current phase)', () => {
  beforeEach(() => vi.stubGlobal('fetch', vi.fn(apiDown())));

  it('services page says the data is unavailable and offers a retry — no invented services', async () => {
    renderAt('/services');
    expect(await screen.findByRole('heading', { level: 1, name: /services/i })).toBeInTheDocument();
    expect(await screen.findAllByText('Data temporarily unavailable')).not.toHaveLength(0);
    expect(screen.getAllByRole('button', { name: 'Try again' }).length).toBeGreaterThan(0);
    expect(screen.queryByText(/som/i)).not.toBeInTheDocument();
  });

  it('home page renders all sections with honest unavailable states', async () => {
    renderAt('/');
    await screen.findByRole('heading', { level: 1 });
    for (const name of [/signature/i, /meet our/i, /why noir|built around/i, /what clients/i, /when we/i]) {
      expect(await screen.findByRole('heading', { name })).toBeInTheDocument();
    }
    expect((await screen.findAllByText('Data temporarily unavailable')).length).toBeGreaterThan(0);
  });

  it('login form reports that sign-in is not available when the build has no Firebase config', async () => {
    const user = userEvent.setup();
    renderAt('/login');
    await user.type(await screen.findByLabelText(/email/i), 'client@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/not available yet/i);
    // Sign-in goes through Firebase Auth (Phase 4), never a password endpoint of our API.
    expect(vi.mocked(fetch).mock.calls.some(([u]) => String(u).includes('/auth/login'))).toBe(false);
  });

  it('register form validates on the client before sending', async () => {
    const user = userEvent.setup();
    renderAt('/register');
    await user.click(await screen.findByRole('button', { name: 'Create account' }));
    expect((await screen.findAllByText('Please fill in this field')).length).toBeGreaterThan(0);
    expect(vi.mocked(fetch).mock.calls.some(([u]) => String(u).includes('/auth/register'))).toBe(false);
  });
});

describe('with API responses', () => {
  beforeEach(() =>
    vi.stubGlobal(
      'fetch',
      vi.fn(
        apiRoutes({
          '/services': page([service]),
          '/categories': [category],
          '/barbers': page([
            barber('b1', 'Alpha Test', ['s1']),
            barber('b2', 'Beta Test', ['s1']),
            barber('b3', 'Gamma Test', ['other']),
          ]),
        }),
      ),
    ),
  );

  it('services page shows the API services with price and duration', async () => {
    renderAt('/services');
    expect(await screen.findByText('Test cut')).toBeInTheDocument();
    expect(screen.getAllByText(/1[\s,.\u00a0\u202f]?500/u).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/45 min/).length).toBeGreaterThan(0);
  });

  it('booking: picking a service moves to the barber step and only lists barbers who perform it', async () => {
    const user = userEvent.setup();
    const router = renderAt('/book');
    await user.click(await screen.findByRole('button', { name: /test cut/i }));
    expect(router.state.location.search).toBe('?service=test-cut');
    expect(await screen.findByRole('button', { name: /any available barber/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /alpha test/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /beta test/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /gamma test/i })).not.toBeInTheDocument();
    const summary = screen.getByRole('heading', { name: 'Your visit' }).parentElement!;
    expect(within(summary).getByText('Test cut')).toBeInTheDocument();
  });
});
