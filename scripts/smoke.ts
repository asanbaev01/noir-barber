/**
 * npm run smoke -- <base-url>
 * Post-deploy (or local Hosting emulator) smoke test: same-origin API health, Swagger, catalogue data,
 * SPA routes without 404 and cache headers. Read-only; writes nothing.
 */
const base = (process.argv[2] ?? 'http://127.0.0.1:5000').replace(/\/$/, '');
let failed = 0;

async function check(name: string, fn: () => Promise<string>) {
  try {
    console.warn(`  ✔ ${name} — ${await fn()}`);
  } catch (error) {
    failed++;
    console.error(`  ✘ ${name} — ${error instanceof Error ? error.message : String(error)}`);
  }
}
const ensure = (cond: unknown, msg: string) => {
  if (!cond) throw new Error(msg);
};

console.warn(`Smoke test: ${base}`);
await check('GET /api/health', async () => {
  const res = await fetch(`${base}/api/health`);
  const body = (await res.json()) as { status: string; firestore: string; projectId: string; version: string };
  ensure(res.ok && body.firestore === 'ok', `${res.status} ${JSON.stringify(body)}`);
  return `${body.projectId} ${body.version}`;
});
await check('Swagger /api/docs', async () => {
  const res = await fetch(`${base}/api/docs/`);
  ensure(res.ok && (await res.text()).includes('swagger'), `status ${res.status}`);
  return 'ok';
});
await check('Catalogue from Firestore', async () => {
  const [settings, services, barbers] = await Promise.all(
    ['/api/settings/public', '/api/services', '/api/barbers'].map((p) => fetch(base + p)),
  );
  ensure(settings!.ok, `settings ${settings!.status} (configure the business in the admin panel)`);
  const s = (await services!.json()) as { meta: { total: number } };
  const b = (await barbers!.json()) as { meta: { total: number } };
  return `${s.meta.total} services, ${b.meta.total} barbers`;
});
for (const route of ['/', '/services', '/barbers', '/book', '/login', '/admin']) {
  await check(`SPA ${route}`, async () => {
    const res = await fetch(base + route);
    ensure(res.status === 200 && (await res.text()).includes('id="root"'), `status ${res.status}`);
    ensure((res.headers.get('cache-control') ?? '').includes('no-cache'), 'index.html must be no-cache');
    return '200';
  });
}

if (failed) {
  console.error(`${failed} smoke check(s) failed`);
  process.exit(1);
}
console.warn('Smoke test passed');
export {};
