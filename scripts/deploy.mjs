#!/usr/bin/env node
// npm run deploy:dev | deploy:prod — PREPARED, NOT RUN IN PHASE 4–12 WITHOUT THE OWNER'S PERMISSION.
// Order: verify → production build with the target's public web config → bundle check (projectId must match
// the target, no emulator code, no keys) → typed confirmation → firebase deploy.
// Requires: a real Firebase project on the Blaze plan, `firebase login`, and the target's VITE_FIREBASE_* values
// (docs/DEPLOYMENT.md). Never uses a service-account key file.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';

const target = process.argv[2];
if (target !== 'dev' && target !== 'prod') {
  console.error('Usage: node scripts/deploy.mjs <dev|prod>');
  process.exit(2);
}
const projectId = JSON.parse(readFileSync('.firebaserc', 'utf8')).projects[target];
if (!projectId || projectId.startsWith('demo-')) {
  console.error(`Alias "${target}" in .firebaserc does not name a real project`);
  process.exit(2);
}
const mode = target === 'prod' ? 'production' : 'dev';

const run = (cmd) => {
  console.warn(`\n▶ ${cmd}`);
  const { status } = spawnSync(cmd, { stdio: 'inherit', shell: true });
  if (status !== 0) process.exit(status ?? 1);
};

run('npm run verify');
run(`npm run build -w @noir/functions && npx -w @noir/client vite build --mode ${mode}`);
run(`node scripts/check-bundle.mjs --project ${projectId}`);

const rl = createInterface({ input: process.stdin, output: process.stdout });
const answer = await rl.question(`Deploy NOIR to ${target} (${projectId})? Type the project id to confirm: `);
rl.close();
if (answer.trim() !== projectId) {
  console.error('Not confirmed. Nothing was deployed.');
  process.exit(1);
}
const release = new Date().toISOString().replace(/[:.]/g, '-');
run(
  `node scripts/firebase.mjs deploy --project ${target} --only functions,firestore,storage,hosting --message "NOIR ${release}"`,
);
run(`npx tsx scripts/smoke.ts https://${projectId}.web.app`);
