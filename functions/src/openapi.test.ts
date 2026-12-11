import { describe, expect, it, vi } from 'vitest';

vi.mock('firebase-functions', () => ({ logger: { error: vi.fn() } }));
const { createApp } = await import('./app');
const { openApiDocument } = await import('./openapi');

interface Layer {
  route?: { path: string; methods: Record<string, boolean> };
  name: string;
  handle: { stack?: Layer[] };
  match: (path: string) => boolean;
}

const MOUNTS = ['/api', '/admin', '/barber', '/me', '/docs'];

/** Mount path of a router layer, found by probing (Express 5 keeps it only inside its matcher). */
function mountOf(layer: Layer): string {
  if (layer.match('/__probe__/x')) return '';
  const found = MOUNTS.find((m) => layer.match(`${m}/__probe__`));
  if (found === undefined) throw new Error('Unknown mount path; add it to MOUNTS');
  return found;
}

/** Collects METHOD /path for every route of the Express app. */
function routes(stack: Layer[], prefix: string, out: Set<string>) {
  for (const layer of stack) {
    if (layer.route) {
      for (const m of Object.keys(layer.route.methods)) out.add(`${m.toUpperCase()} ${prefix}${layer.route.path}`);
    } else if (layer.handle.stack) {
      routes(layer.handle.stack, prefix + mountOf(layer), out);
    }
  }
}

describe('OpenAPI document', () => {
  it('documents exactly the routes the app serves', () => {
    const app = createApp() as unknown as { router: { stack: Layer[] } };
    const found = new Set<string>();
    routes(app.router.stack, '', found);
    const served = [...found]
      .filter((r) => !r.includes('/docs') && !r.endsWith('/openapi.json'))
      .map((r) => r.replace(/:(\w+)/g, '{$1}'))
      .sort();

    const doc = openApiDocument('test');
    const documented = Object.entries(doc.paths)
      .flatMap(([path, ops]) => Object.keys(ops).map((m) => `${m.toUpperCase()} ${path}`))
      .sort();
    expect(served).toEqual(documented);
    expect(served.length).toBeGreaterThan(30);
  });
});
