#!/usr/bin/env node
// Checks a production build in client/dist before it may be deployed:
//  - no Emulator Suite code (connect*Emulator, 127.0.0.1 emulator ports) in any chunk;
//  - no demo- project id; nothing that looks like a private key or service-account credential;
//  - with --project <id>: the bundle's Firebase projectId equals the deploy target.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const dist = path.resolve('client/dist');
const args = process.argv.slice(2);
const target = args.includes('--project') ? args[args.indexOf('--project') + 1] : null;

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.(js|html|css|json|txt|webmanifest)$/.test(name)) files.push(full);
  }
})(dist);

const forbidden = [
  [/connect(Auth|Firestore|Storage|Functions)Emulator/, 'emulator connection code'],
  [/127\.0\.0\.1:(9099|8080|9199|5001|4400)/, 'emulator address'],
  [/demo-noir/, 'demo project id'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'private key'],
  [/"type"\s*:\s*"service_account"/, 'service-account JSON'],
  [/"private_key_id"/, 'service-account key id'],
];

const problems = [];
const projectIds = new Set();
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  for (const [re, label] of forbidden) if (re.test(text)) problems.push(`${path.relative(dist, file)}: ${label}`);
  for (const m of text.matchAll(/projectId:"([a-z0-9-]+)"/g)) projectIds.add(m[1]);
}
if (target) {
  if (!projectIds.has(target))
    problems.push(`bundle projectId ${[...projectIds].join(', ') || '(none)'} does not match deploy target ${target}`);
  if (projectIds.size > 1) problems.push(`several project ids in bundle: ${[...projectIds].join(', ')}`);
}

if (problems.length) {
  console.error('Bundle check failed:\n  ' + problems.join('\n  '));
  process.exit(1);
}
console.warn(`Bundle check passed: ${files.length} files${target ? `, projectId ${target}` : ''}`);
