import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { Wrapper } from '@/test/render';
import { paths, primaryNav } from './paths';
import { routes } from './router';

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <Wrapper locale="en">
      <RouterProvider router={router} />
    </Wrapper>,
  );
}

describe('routing', () => {
  it('renders the home hero', async () => {
    renderAt('/');
    expect(await screen.findByRole('heading', { level: 1, name: /mastery/i })).toBeInTheDocument();
  });

  it.each([...primaryNav.map((n) => n.to), paths.book, paths.login, paths.register, '/barbers/someone'])(
    '%s resolves to a page with an h1 (no dead links)',
    async (path) => {
      renderAt(path);
      expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
      expect(screen.queryByText('Page not found')).not.toBeInTheDocument();
    },
  );

  it('unknown URLs show the 404 page', async () => {
    renderAt('/definitely-not-here');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });

  it('every header link points to a defined route', async () => {
    renderAt('/');
    await screen.findByRole('heading', { level: 1 });
    const nav = screen.getAllByRole('navigation', { name: 'Main navigation' })[0]!;
    const hrefs = [...nav.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(primaryNav.map((n) => n.to));
  });
});
