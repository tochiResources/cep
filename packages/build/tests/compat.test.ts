import { describe, expect, it } from 'vitest';

import { cepCompat, patchCepCompatCode } from '../src/compat/cep-compat.js';

describe('cepCompat', () => {
    it('rewrites a static node:module createRequire import and call', () => {
        const source = [
            'import { createRequire as cr } from "node:module";',
            'var __require = (() => cr(import.meta.url))();',
        ].join('\n');
        const patched = patchCepCompatCode(source, 'sdk.js');
        expect(patched).not.toMatch(/from\s*["']node:module["']/);
        expect(patched).not.toContain('import.meta.url');
        expect(patched).toContain('globalThis');
        expect(patched).toContain('cep_node');

        const fakeRequire = () => undefined;
        const host = new Function('globalThis', `${patched}\nreturn __require;`)({
            require: fakeRequire,
        });
        expect(host).toBe(fakeRequire);
    });

    it('rewrites a minified aliased static import', () => {
        const source =
            'import{createRequire as e}from"node:module";var t=e(import.meta.url);export{t as req};';
        const patched = patchCepCompatCode(source, 'chunk.js');
        expect(patched).not.toMatch(/from\s*["']node:module["']/);
        expect(patched).not.toContain('import.meta.url');
        expect(patched).toContain('const e =');
        expect(patched).toContain('cep_node');
    });

    it('rewrites a minified top-level await createRequire probe', () => {
        const source =
            'let r;const i=globalThis;if(typeof process<`u`&&process.versions?.node&&typeof process.getBuiltinModule!=`function`&&typeof i.cep_node?.require!=`function`)try{r=(await import(\n/* @vite-ignore */\n`node:module`)).createRequire}catch{}function c(e){if(r)return r;return undefined}';
        const patched = patchCepCompatCode(source, 'stateless.js');
        expect(patched).not.toContain('await import');
        expect(patched).toContain('createRequire:');
        expect(patched).toContain('cep_node');
        expect(patched).toContain('function c(e){if(r)return r;return undefined}');
    });

    it('rewrites an unminified top-level await createRequire assignment', () => {
        const source = [
            'let esmCreateRequire;',
            'esmCreateRequire = (await import(',
            '    /* @vite-ignore */',
            '    ["node", "module"].join(":")',
            ')).createRequire;',
        ].join('\n');
        const patched = patchCepCompatCode(source, 'chunk.js');
        expect(patched).not.toContain('await');
        expect(patched).toContain('createRequire:');

        const fakeRequire = () => undefined;
        const factory = new Function(
            'globalThis',
            `${patched}\nreturn esmCreateRequire;`
        )({ require: fakeRequire });
        expect(factory('file:///x')).toBe(fakeRequire);
    });

    it('rewrites a two-step variable createRequire assignment', () => {
        const source = [
            'const moduleApi = await import("node:module");',
            'const esmCreateRequire = moduleApi.createRequire;',
            'export { esmCreateRequire };',
        ].join('\n');
        const patched = patchCepCompatCode(source, 'chunk.js');
        expect(patched).not.toContain('await');
        expect(patched).not.toContain('import("node:module")');
        expect(patched).toContain('createRequire:');
    });

    it('splits minified super comma sequences in derived constructors', () => {
        const source =
            'class Base{};class Child extends Base{x;constructor(e){super(e),this.x=e}};';
        const patched = patchCepCompatCode(source, 'chunk.js');
        expect(patched).toContain('super(e); this.x=e;');
        expect(patched).not.toContain('super(e),this.x=e');
        expect(patchCepCompatCode(patched, 'chunk.js')).toBe(patched);
    });

    it('leaves modules without createRequire or super calls untouched', () => {
        const source = 'export function createClient() { return {}; }\n';
        expect(patchCepCompatCode(source, 'app.js')).toBe(source);
    });

    it('honours include and exclude filters', () => {
        const source = 'import { createRequire } from "node:module";\ncreateRequire(import.meta.url);';
        const included = cepCompat({ include: [/sdk/] });
        expect(included.transform(source, 'app.js')).toBeNull();
        expect(included.transform(source, 'sdk.js')).not.toBeNull();
        const excluded = cepCompat({ exclude: [/vendor/] });
        expect(excluded.transform(source, 'vendor/lib.js')).toBeNull();
        expect(excluded.transform(source, 'sdk.js')).not.toBeNull();
    });

    it('is idempotent and exposes the Vite hook shape', () => {
        const source = 'let r = (await import("node:module")).createRequire;';
        const plugin = cepCompat();
        expect(plugin.name).toBe('cep-compat');
        expect(plugin.enforce).toBe('pre');
        const first = plugin.transform(source, 'chunk.js');
        expect(first).not.toBeNull();
        expect(plugin.transform(first!.code, 'chunk.js')).toBeNull();
    });
});
