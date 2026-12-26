/**
 * Post-build: make a package's declarations self-contained for the After
 * Effects ambient types.
 *
 * The generated `.d.ts` bundle drops triple-slash references, so we copy the
 * `types-for-adobe` declarations (and the local `ae-extensions` augmentations
 * from `@tochii/cep-shared`) into `<pkg>/dist/ae-types/` and prepend a reference
 * to every emitted declaration file. A consumer importing the package then gets
 * the AE globals (`app`, `CompItem`, `AVLayer`, …) without installing
 * `types-for-adobe` themselves.
 *
 * Usage: `node scripts/post-dts.mjs [package-dir]` (relative to the repo root;
 * defaults to the root package).
 */

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkgDir = join(root, process.argv[2] ?? '.');
const dist = join(pkgDir, 'dist');
const vendor = join(dist, 'ae-types');
const typesForAdobe = join(root, 'node_modules', 'types-for-adobe');
const aeExtensions = join(root, 'packages', 'shared', 'src', 'types', 'ae-extensions.d.ts');

if (!existsSync(join(dist, 'index.d.ts')) || !existsSync(typesForAdobe)) {
    process.exit(0);
}

mkdirSync(join(vendor, 'AfterEffects'), { recursive: true });
cpSync(join(typesForAdobe, 'AfterEffects', '26.0'), join(vendor, 'AfterEffects', '26.0'), {
    recursive: true,
});
cpSync(join(typesForAdobe, 'shared'), join(vendor, 'shared'), { recursive: true });
cpSync(aeExtensions, join(vendor, 'ae-extensions.d.ts'));

/** Every emitted declaration file, excluding the vendored AE types. */
function declarations(dir) {
    return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
        const file = join(dir, entry.name);
        if (entry.isDirectory()) return file === vendor ? [] : declarations(file);
        return entry.name.endsWith('.d.ts') ? [file] : [];
    });
}

for (const file of declarations(dist)) {
    const depth = relative(dist, file).split(sep).length - 1;
    const prefix = depth > 0 ? '../'.repeat(depth) : './';
    const banner =
        `/// <reference path="${prefix}ae-types/AfterEffects/26.0/index.d.ts" />\n` +
        `/// <reference path="${prefix}ae-types/ae-extensions.d.ts" />\n`;
    const body = readFileSync(file, 'utf8');
    if (!body.startsWith('/// <reference path=')) {
        writeFileSync(file, banner + body);
    }
}
