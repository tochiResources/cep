import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';

import { afterEach, describe, expect, it } from 'vitest';

import { buildJsx, jsxSourceFiles, LOAD_ERROR_GLOBAL } from '../src/jsx/build.js';
import { lintEs3Files } from '../src/jsx/lint.js';

/** What ExtendScript lacks (and the prelude must cover, or the bundle must avoid). */
const MISSING = [
    'Object.defineProperty',
    'Object.defineProperties',
    'Object.getPrototypeOf',
    'Object.setPrototypeOf',
    'Object.getOwnPropertyNames',
    'Object.getOwnPropertyDescriptor',
    'Object.create',
    'Object.keys',
    'Object.freeze',
    'Reflect',
    'Symbol',
    'Map',
    'Set',
    'WeakMap',
];

let dir: string;

afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
});

/** Build `files` (entry `src/entry.ts`) and return the bundle's code. */
async function bundle(files: Record<string, string>): Promise<string> {
    dir = mkdtempSync(join(tmpdir(), 'cep-jsx-load-'));
    for (const [name, source] of Object.entries(files)) {
        mkdirSync(join(dir, name, '..'), { recursive: true });
        writeFileSync(join(dir, name), source);
    }
    const outdir = join(dir, 'dist/bin');
    await buildJsx({ entryPoints: { index: join(dir, 'src/entry.ts') }, outdir });
    return readFileSync(join(outdir, 'index.jsx'), 'utf8');
}

/** A realm shaped like ExtendScript: `$.global`, and no ES5+ statics. */
function extendScriptRealm(): vm.Context {
    const context = vm.createContext({});
    vm.runInContext(
        `var $ = { global: this, fileName: 'index.jsx' };\n` +
            MISSING.map(name => `delete ${name};`).join('\n'),
        context
    );
    expect(vm.runInContext('typeof Object.defineProperty', context)).toBe('undefined');
    return context;
}

const HOST_ERROR = `
export class HostError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'HostError';
    }
}
export class Model {
    static create() { return new Model(); }
    get kind() { return 'model'; }
}
`;

const ENTRY = `
import { HostError, Model } from './errors';
declare const $: { global: Record<string, unknown> };
$.global.cep_dispatch = function (event: string) {
    return JSON.stringify({ ok: true, data: [event, Model.create() instanceof Model, new HostError('x').name] });
};
`;

describe('cep-jsx · load in an ES3 realm', () => {
    it('defines the dispatch global even with class helpers in the bundle', async () => {
        const code = await bundle({ 'src/errors.ts': HOST_ERROR, 'src/entry.ts': ENTRY });
        const realm = extendScriptRealm();
        vm.runInContext(code, realm);
        expect(vm.runInContext('typeof cep_dispatch', realm)).toBe('function');
        expect(vm.runInContext(`typeof ${LOAD_ERROR_GLOBAL}`, realm)).toBe('undefined');
        expect(JSON.parse(vm.runInContext('cep_dispatch("ping")', realm))).toEqual({
            ok: true,
            data: ['ping', true, 'HostError'],
        });
    });

    it('records a load error on the host global, then rethrows it', async () => {
        const code = await bundle({
            'src/entry.ts': `throw new Error('boom at load');\n${ENTRY.replace(/^import.*$/m, '')}`,
        });
        const realm = extendScriptRealm();
        expect(() => vm.runInContext(code, realm)).toThrow('boom at load');
        expect(vm.runInContext('typeof cep_dispatch', realm)).toBe('undefined');
        expect(vm.runInContext(`${LOAD_ERROR_GLOBAL}.message`, realm)).toBe('boom at load');
        expect(vm.runInContext(`${LOAD_ERROR_GLOBAL}.fileName`, realm)).toBe('index.jsx');
    });

    it('keeps line numbers: the wrapper adds no line before the bundle', async () => {
        const code = await bundle({ 'src/entry.ts': ENTRY.replace(/^import.*$/m, '') });
        const [first, second] = code.split('\n');
        expect(first).toMatch(/^try \{ .*\.__cep_load_error = undefined; \S/);
        expect(second).not.toMatch(/^try|catch/);
    });
});

describe('cep-lint-es3 --entry', () => {
    it('lints files reached only through a re-export', async () => {
        dir = mkdtempSync(join(tmpdir(), 'cep-lint-entry-'));
        mkdirSync(join(dir, 'src/lib'), { recursive: true });
        writeFileSync(join(dir, 'src/entry.ts'), "import { HostError } from './lib';\nexport const e = HostError;\n");
        writeFileSync(join(dir, 'src/lib/index.ts'), "export * from './errors';\n");
        writeFileSync(join(dir, 'src/lib/errors.ts'), HOST_ERROR);
        writeFileSync(join(dir, 'src/unused.ts'), 'new Map();\n');

        const files = await jsxSourceFiles({ entryPoints: { index: join(dir, 'src/entry.ts') } });
        expect(files.map(file => file.slice(dir.length + 1).replace(/\\/g, '/')).sort()).toEqual([
            'src/entry.ts',
            'src/lib/errors.ts',
            'src/lib/index.ts',
        ]);
        const messages = lintEs3Files(files).map(d => d.message);
        expect(messages).toContain('class extending another type cannot be downleveled safely to ES3');
    });
});
