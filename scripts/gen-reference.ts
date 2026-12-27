/**
 * Write the files generated from the cep config engines (the `cep.config.*`
 * JSON Schema and the reference docs partials). Run with `yarn gen:reference`.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { generateReference } from '../packages/build/src/cli/reference.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

for (const [path, content] of Object.entries(await generateReference())) {
    const file = resolve(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
    console.log(`gen:reference: wrote ${path}`);
}
