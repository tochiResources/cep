/**
 * Copy the repo's `templates/` into `packages/cli/templates` so the published
 * `@tochii/create-cep` package ships them (`create-cep` reads `../templates`
 * relative to its `dist/`). Build output and generated files are skipped, the
 * same names the scaffolder itself ignores.
 */

import { cpSync, existsSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'templates');
const target = join(root, 'packages', 'cli', 'templates');

const IGNORED = new Set([
    'node_modules',
    'dist',
    'release',
    '.git',
    '.DS_Store',
    'cep.types.gen.ts',
    'cep.types.d.ts',
]);

if (!existsSync(source)) {
    console.error(`copy-templates: ${source} not found`);
    process.exit(1);
}

rmSync(target, { recursive: true, force: true });
cpSync(source, target, {
    recursive: true,
    filter: file => !IGNORED.has(basename(file)),
});
// npm and Yarn never pack `.gitignore` files: ship them as `_gitignore`
// (`create-cep` renames them back when it scaffolds).
for (const entry of readdirSync(target, { recursive: true })) {
    if (basename(entry) === '.gitignore') {
        renameSync(join(target, entry), join(target, dirname(entry), '_gitignore'));
    }
}
console.log(`copy-templates: ${source} -> ${target}`);
