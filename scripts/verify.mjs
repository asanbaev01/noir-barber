#!/usr/bin/env node
// npm run verify — the full local gate. Stops at the first failing stage.
//  1 typecheck  2 ESLint  3 Prettier  4 unit tests
//  5 Emulator Suite (demo-noir): site built in emulator mode, then emulators:exec runs
//    check-emulators + API tests + Security Rules tests
//  6 production build + bundle checks
import { spawnSync } from 'node:child_process';

const stages = [
  ['typecheck', 'npm run typecheck'],
  ['ESLint', 'npm run lint'],
  ['Prettier', 'npm run format:check'],
  ['unit tests', 'npm run test'],
  ['emulator build', 'npm run build:emulator -w @noir/client && npm run build -w @noir/functions'],
  [
    'Emulator Suite',
    'node scripts/firebase.mjs emulators:exec --project demo-noir --only auth,firestore,functions,storage,hosting "npm run test:emulators"',
  ],
  ['production build', 'npm run build'],
  ['bundle checks', 'npm run check:bundle'],
];

const only = process.argv.slice(2);
const results = [];
for (const [name, cmd] of stages) {
  if (only.length && !only.some((o) => name.toLowerCase().includes(o.toLowerCase()))) continue;
  console.warn(`\n▶ ${name}: ${cmd}`);
  const started = Date.now();
  const { status } = spawnSync(cmd, { stdio: 'inherit', shell: true });
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  results.push(`${status === 0 ? '✔' : '✘'} ${name} (${seconds}s)`);
  if (status !== 0) {
    console.error(`\n${results.join('\n')}\nverify failed at: ${name}`);
    process.exit(status ?? 1);
  }
}
console.warn(`\n${results.join('\n')}\nverify passed`);
