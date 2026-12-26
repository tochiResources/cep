import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { resolveIncludes } from '../src/jsx/include.js';

function fakeFs(entries: Record<string, string>) {
    const files = new Map<string, string>();
    for (const key of Object.keys(entries)) files.set(resolve(key), entries[key]);
    return {
        readFile: (path: string) => {
            const value = files.get(resolve(path));
            if (value === undefined) throw new Error(`missing ${path}`);
            return value;
        },
        fileExists: (path: string) => files.has(resolve(path)),
    };
}

const root = resolve(process.cwd(), 'fixture');

describe('jsx @include directive', () => {
    it('inlines relative includes and drops the directive', () => {
        const fs = fakeFs({
            [resolve(root, 'main.ts')]:
                'const before = 1;\n// @include "./part.ts"\nconst after = 3;',
            [resolve(root, 'part.ts')]: 'const middle = 2;',
        });
        const out = resolveIncludes(
            fs.readFile(resolve(root, 'main.ts')),
            resolve(root, 'main.ts'),
            fs
        );
        expect(out).toContain('const before = 1;');
        expect(out).toContain('const middle = 2;');
        expect(out).toContain('const after = 3;');
        expect(out).not.toContain('@include');
    });

    it('supports #include and block-comment forms', () => {
        const fs = fakeFs({
            [resolve(root, 'main.ts')]: '#include "a.ts"\n/* @include "b.ts" */',
            [resolve(root, 'a.ts')]: 'const a = 1;',
            [resolve(root, 'b.ts')]: 'const b = 2;',
        });
        const out = resolveIncludes(
            fs.readFile(resolve(root, 'main.ts')),
            resolve(root, 'main.ts'),
            fs
        );
        expect(out).toContain('const a = 1;');
        expect(out).toContain('const b = 2;');
    });

    it('resolves recursively and de-duplicates a shared include', () => {
        const fs = fakeFs({
            [resolve(root, 'main.ts')]: '// @include "a.ts"\n// @include "b.ts"',
            [resolve(root, 'a.ts')]: '// @include "shared.ts"\nconst a = 1;',
            [resolve(root, 'b.ts')]: '// @include "shared.ts"\nconst b = 2;',
            [resolve(root, 'shared.ts')]: 'const shared = 0;',
        });
        const out = resolveIncludes(
            fs.readFile(resolve(root, 'main.ts')),
            resolve(root, 'main.ts'),
            fs
        );
        expect(out.match(/const shared = 0;/g)).toHaveLength(1);
        expect(out).toContain('const a = 1;');
        expect(out).toContain('const b = 2;');
    });

    it('throws when an include target is missing', () => {
        const fs = fakeFs({ [resolve(root, 'main.ts')]: '// @include "nope.ts"' });
        expect(() =>
            resolveIncludes(fs.readFile(resolve(root, 'main.ts')), resolve(root, 'main.ts'), fs)
        ).toThrow(/target not found/);
    });
});
