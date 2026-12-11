import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteObject, getBytes, ref, uploadBytes } from 'firebase/storage';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let env: RulesTestEnvironment;
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-noir-rules',
    storage: { rules: readFileSync('storage.rules', 'utf8'), host: '127.0.0.1', port: 9199 },
  });
});
afterAll(async () => env.cleanup());
beforeEach(async () => {
  await env.clearStorage();
  await env.withSecurityRulesDisabled(async (ctx) => {
    await uploadBytes(ref(ctx.storage(), 'public/gallery/a.png'), PNG, { contentType: 'image/png' });
    await uploadBytes(ref(ctx.storage(), 'private/x.png'), PNG, { contentType: 'image/png' });
  });
});

const as = (claims?: Record<string, unknown>) =>
  (claims ? env.authenticatedContext('u', claims) : env.unauthenticatedContext()).storage();

describe('storage rules', () => {
  it('anyone reads public images, nobody reads elsewhere', async () => {
    await assertSucceeds(getBytes(ref(as(), 'public/gallery/a.png')));
    await assertFails(getBytes(ref(as(), 'private/x.png')));
    await assertFails(getBytes(ref(as({ role: 'admin' }), 'private/x.png')));
  });

  it('only admins upload, only images, only into known folders', async () => {
    const meta = { contentType: 'image/png' };
    await assertFails(uploadBytes(ref(as(), 'public/gallery/b.png'), PNG, meta));
    await assertFails(uploadBytes(ref(as({ role: 'customer' }), 'public/gallery/b.png'), PNG, meta));
    await assertFails(uploadBytes(ref(as({ role: 'barber', barberId: 'b1' }), 'public/barbers/b.png'), PNG, meta));
    await assertSucceeds(uploadBytes(ref(as({ role: 'admin' }), 'public/gallery/b.png'), PNG, meta));
    await assertSucceeds(uploadBytes(ref(as({ role: 'admin' }), 'public/barbers/b.webp'), PNG, { contentType: 'image/webp' }));
    await assertFails(uploadBytes(ref(as({ role: 'admin' }), 'public/gallery/c.svg'), PNG, { contentType: 'image/svg+xml' }));
    await assertFails(uploadBytes(ref(as({ role: 'admin' }), 'public/other/b.png'), PNG, meta));
    await assertFails(uploadBytes(ref(as({ role: 'admin' }), 'private/b.png'), PNG, meta));
  });

  it('rejects files of 10 MB or more', async () => {
    const big = new Uint8Array(10 * 1024 * 1024);
    await assertFails(uploadBytes(ref(as({ role: 'admin' }), 'public/gallery/big.png'), big, { contentType: 'image/png' }));
  });

  it('only admins delete', async () => {
    await assertFails(deleteObject(ref(as({ role: 'customer' }), 'public/gallery/a.png')));
    await assertSucceeds(deleteObject(ref(as({ role: 'admin' }), 'public/gallery/a.png')));
  });
});
