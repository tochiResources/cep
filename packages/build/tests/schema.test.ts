import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { generateCepTypes } from '../src/gen/codegen.js';
import { defineCEP } from '../src/project/define.js';
import { resolveCepConfig } from '../src/project/load.js';
import { cepCliEngine, cepCliScopes } from '../src/schema/index.js';

const validInput = {
    bundleId: 'com.acme.ext',
    bundleVersion: '1.0.0',
    paths: { dist: 'dist', outRoot: 'release' },
    panels: [
        {
            id: 'panel',
            title: 'Ext',
            type: 'Modeless',
            main: './index.html',
            size: { width: 300.0014, height: 396.215 },
        },
        { id: 'host', title: 'Ext Host', type: 'Custom', main: './host.html' },
    ],
    events: { 'panel.ready': undefined },
} as const;

describe('cep.config validation', () => {
    it('accepts a valid config and returns it resolved, unchanged', () => {
        const config = defineCEP(validInput);
        expect(config.bundleId).toBe('com.acme.ext');
        expect(config.panels.map(panel => panel.id)).toEqual([
            'com.acme.ext.panel',
            'com.acme.ext.host',
        ]);
        expect(config.panelConfigs[0]?.size?.width).toBe(300.0014);
    });

    it('lists every problem of an invalid config', () => {
        const input = {
            ...validInput,
            jsxbin: 'compile',
            panels: [
                { id: 'a', title: 'A', type: 'Floating', main: './a.html' },
                { id: 'b', title: 'B', type: 'Panel', main: './b.html' },
            ],
        };
        expect(() => defineCEP(input as never)).toThrow(/cep\.config: invalid config/);
        try {
            defineCEP(input as never);
        } catch (error) {
            const message = (error as Error).message;
            expect(message).toContain('jsxbin');
            expect(message).toContain('panels[0].type');
            expect(message).toContain('`size` is required unless `type` is `Custom`');
        }
    });
});

describe('cep.config.json', () => {
    let dir: string | undefined;
    afterEach(() => {
        if (dir) rmSync(dir, { recursive: true, force: true });
    });

    it('resolves its panels like a module config', async () => {
        dir = mkdtempSync(join(tmpdir(), 'cep-json-'));
        writeFileSync(join(dir, 'cep.config.json'), JSON.stringify(validInput));
        const config = await resolveCepConfig(dir);
        expect(config.panels.map(panel => panel.mainPath)).toEqual(['./index.html', './host.html']);
    });

    it('generates types from it (`cep-config types`)', () => {
        dir = mkdtempSync(join(tmpdir(), 'cep-json-'));
        writeFileSync(
            join(dir, 'cep.config.json'),
            JSON.stringify({ ...validInput, events: { 'file.saved': { description: 'Saved.' } } })
        );
        const result = generateCepTypes({ dir });
        expect(result.panels.map(panel => panel.id)).toEqual(['panel', 'host']);
        expect(result.events).toEqual([
            { name: 'file.saved', payload: 'unknown', description: 'Saved.' },
        ]);
    });

    it('rejects an invalid one', async () => {
        dir = mkdtempSync(join(tmpdir(), 'cep-json-'));
        writeFileSync(join(dir, 'cep.config.json'), JSON.stringify({ jsxbin: 'nope' }));
        await expect(resolveCepConfig(dir)).rejects.toThrow(/jsxbin/);
    });
});

/** The flags of the CLI built from `scope`, as `-s, --long <value>` strings. */
function flagsOf(scope: keyof typeof cepCliScopes): string[] {
    const program = cepCliEngine.cli.program.create(cmd => [cmd(scope).run(() => {})]);
    const [command] = program.commands as unknown as [{ options: { flags: string }[] }];
    return command.options.map(option => option.flags.replace(/ <[^>]+>$/, ''));
}

describe('CLI flags derived from the schemas', () => {
    // The flags every `cep-*` CLI has always accepted keep their names.
    it.each([
        ['assets', ['-f, --from', '-t, --to', '-i, --include', '-x, --exclude', '-z, --zip', '-a, --asset', '-b, --base']],
        ['dev', ['-d, --dist', '-i, --id', '-s, --scope', '--extensions-dir', '-p, --port', '--debug-id', '-u, --dev-server', '--no-link', '--no-debug', '--unlink']],
        ['install', ['-d, --dist', '-i, --id', '--extensions-dir', '-p, --port', '--no-debug']],
        ['jsx', ['-e, --entry', '-o, --outdir', '--alias', '-w, --watch']],
        ['lintEs3', ['-p, --path', '-x, --exclude']],
        ['manifest', ['-i, --id', '-n, --name', '-v, --version', '--no-manifest']],
        ['matrix', ['-d, --dist', '-u, --base-url', '-t, --targets', '-P, --puppeteer', '-E, --executable']],
        ['modules', ['-s, --source', '-t, --target', '-m, --module', '--no-deps']],
        ['package', ['-i, --id', '-n, --name', '-v, --version', '-t, --tag', '-s, --suffix-version', '-j, --jsxbin', '--zxp-sign-cmd', '--zxp-cert', '--zxp-password', '--zxp-tsa', '--allow-skip-tsa', '--generate-cert', '-d, --dist', '-o, --out']],
        ['release', ['-v, --version', '-t, --tag', '-s, --suffix-version', '-j, --jsxbin', '-o, --out']],
    ] as const)('%s', (scope, flags) => {
        expect(flagsOf(scope)).toEqual(expect.arrayContaining([...flags]));
    });
});

describe('CLI env vars', () => {
    async function resolve(scope: keyof typeof cepCliScopes, env: Record<string, string>) {
        const saved = { ...process.env };
        Object.assign(process.env, env);
        try {
            let resolved: unknown;
            const program = cepCliEngine.cli.program.create(cmd => [
                cmd(scope).run(({ config }) => {
                    resolved = config;
                }),
            ]);
            await program.invokeAsync([], { cwd: process.cwd() });
            return resolved as Record<string, any>;
        } finally {
            for (const key of Object.keys(env)) delete process.env[key];
            Object.assign(process.env, saved);
        }
    }

    it('ignores path-derived `CEP_*` names', async () => {
        const dev = await resolve('dev', { CEP_PORT: '9', CEP_ID: 'env.id', CEP_DIST: 'x' });
        expect(dev).toMatchObject({ port: 8092, dist: 'dist' });
        expect(dev.id).not.toBe('env.id');
        const pkg = await resolve('package', { CEP_BUNDLEID: 'b', CEP_TAG: 't', CEP_ZXP_TSA: 'apple' });
        expect(pkg.bundleId).toBeUndefined();
        expect(pkg.tag).toBeUndefined();
        expect(pkg.zxp?.tsa).toBeUndefined();
    });

    it('reads the explicit `ZXP_*` names', async () => {
        const pkg = await resolve('package', {
            ZXPSIGNCMD: 'sign',
            ZXP_CERT: 'cert.p12',
            ZXP_PASSWORD: 'pw',
        });
        expect(pkg.zxp).toMatchObject({ signCmd: 'sign', cert: 'cert.p12', password: 'pw' });
    });
});
