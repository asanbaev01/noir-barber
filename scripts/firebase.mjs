#!/usr/bin/env node
// Runs the project-local firebase-tools with the emulator downloads kept on D: (not the user profile on C:).
// If D:/noir-barber-data/jdk-21 exists (portable JDK, installed only with the owner's permission),
// it is used for the Java-based emulators (Firestore, Storage) via JAVA_HOME for this process only.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const DATA = process.env.NOIR_DATA_DIR ?? 'D:/noir-barber-data';
const env = { ...process.env };
env.FIREBASE_EMULATORS_PATH ??= path.join(DATA, 'firebase-emulators');
env.FIREBASE_CLI_DISABLE_UPDATE_CHECK ??= 'true';
env.FIREBASE_CLI_EXPERIMENTS ??= '';

const jdk = path.join(DATA, 'jdk-21');
if (!env.JAVA_HOME && existsSync(path.join(jdk, 'bin'))) {
  env.JAVA_HOME = jdk;
  env.PATH = `${path.join(jdk, 'bin')}${path.delimiter}${env.PATH ?? env.Path ?? ''}`;
}

const require = createRequire(import.meta.url);
const cli = require.resolve('firebase-tools/lib/bin/firebase.js');
const child = spawn(process.execPath, [cli, ...process.argv.slice(2)], { stdio: 'inherit', env });
child.on('exit', (code, signal) => process.exit(signal ? 1 : (code ?? 1)));
