#!/usr/bin/env node
// npm run emulators — starts the full Emulator Suite for demo-noir with data kept on D: between runs.
// Hosting serves client/dist, so build the site in emulator mode first (npm run build:emulator -w @noir/client).
import { existsSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';

const DATA = process.env.NOIR_DATA_DIR ?? 'D:/noir-barber-data';
const dir = path.join(DATA, 'emulator');
mkdirSync(dir, { recursive: true });

const build = spawn('npm', ['run', 'build', '-w', '@noir/functions'], { stdio: 'inherit', shell: true });
build.on('exit', (code) => {
  if (code) process.exit(code);
  const child = spawn(
    process.execPath,
    [
      'scripts/firebase.mjs',
      'emulators:start',
      '--project',
      'demo-noir',
      // Import only once an export exists (the first run starts empty).
      ...(existsSync(path.join(dir, 'firebase-export-metadata.json')) ? ['--import', dir] : []),
      '--export-on-exit',
      dir,
      ...process.argv.slice(2),
    ],
    { stdio: 'inherit' },
  );
  child.on('exit', (c) => process.exit(c ?? 1));
});
