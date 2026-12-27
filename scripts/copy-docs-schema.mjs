#!/usr/bin/env node
/**
 * Publish the generated `cep.config.*` JSON Schema at the root of the docs site,
 * https://cep.tochi.moe/cep.config.schema.json.
 *
 *   node scripts/copy-docs-schema.mjs [dir]
 *
 * The bundled `schemas/cep.config.schema.json` points a config's `$schema` at the
 * installed package's path; the published copy gets the remote URL instead (as
 * its `$id` and the suggested `$schema` value).
 *
 * `dir` is relative to `docs/` (default `dist`, the build output). The docs
 * `build` script writes into `dist` after `vitepress build`; `dev` writes into
 * `public` first, since the dev server serves that folder.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCHEMA_URL = 'https://cep.tochi.moe/cep.config.schema.json';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'schemas/cep.config.schema.json');
const target = join(resolve(root, 'docs', process.argv[2] ?? 'dist'), 'cep.config.schema.json');

if (!existsSync(source)) {
    console.error(`copy-docs-schema: ${source} is missing; run \`yarn gen:reference\` first`);
    process.exit(1);
}

const { $schema, ...schema } = JSON.parse(readFileSync(source, 'utf8'));
const property = schema.properties?.$schema;
if (property) property.default = SCHEMA_URL;
const remote = { $schema, $id: SCHEMA_URL, ...schema };

mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, `${JSON.stringify(remote, null, 4)}\n`);
console.log(`copy-docs-schema: ${target} (served at ${SCHEMA_URL})`);
