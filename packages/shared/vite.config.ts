import { readFileSync } from 'node:fs';

import { dbx } from '@deltabox/toolchain/vite';
import { defineConfig } from 'vite-plus';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
    version: string;
};
const define = { __PACKAGE_VERSION__: JSON.stringify(pkg.version) };

/**
 * `@tochii/cep-shared`: the code shared by `@tochii/cep` and `@tochii/cep-sdk`
 * (host API, bridge, CSInterface wrapper, crypto and the public types). It
 * depends on no other `@tochii/*` workspace, which keeps the graph acyclic.
 */
export default defineConfig({
    plugins: [
        dbx({
            toolchain: {
                project: {
                    type: 'monorepo-workspace',
                    name: 'cep-shared',
                    scope: '@tochii',
                    nodeVersion: '22',
                    packageManager: 'yarn',
                    packageManagerVersion: '4.17.1',
                },
            },
        }),
    ],
    resolve: { tsconfigPaths: true },
    // Also applies to Vitest, which reads the top-level Vite `define`.
    define,
    pack: {
        entry: {
            index: 'src/index.ts',
            'crypto/index': 'src/lib/crypto/index.ts',
            'crypto/node': 'src/lib/crypto/node.ts',
            'csinterface/index': 'src/lib/csinterface/index.ts',
            'csinterface/constants': 'src/lib/csinterface/constants.ts',
            'csinterface/csevent': 'src/lib/csinterface/csevent.ts',
            'csinterface/environment': 'src/lib/csinterface/environment.ts',
            'csinterface/eval': 'src/lib/csinterface/eval.ts',
            'csinterface/events': 'src/lib/csinterface/events.ts',
            'csinterface/fs': 'src/lib/csinterface/fs.ts',
            'csinterface/interface': 'src/lib/csinterface/interface.ts',
            'csinterface/menus': 'src/lib/csinterface/menus.ts',
            'csinterface/runtime': 'src/lib/csinterface/runtime.ts',
            'csinterface/system': 'src/lib/csinterface/system.ts',
            'global-names': 'src/lib/global-names.ts',
            notifications: 'src/lib/notifications.ts',
            'sync-events': 'src/sync/events.ts',
            'types/index': 'src/types/index.ts',
            'types/bridge': 'src/types/bridge.ts',
            'types/crypto': 'src/types/crypto.ts',
            'types/csinterface': 'src/types/csinterface.ts',
            'types/features': 'src/types/features.ts',
            'types/headless': 'src/types/headless.ts',
            'types/host': 'src/types/host.ts',
            'types/host-info': 'src/types/host-info.ts',
            'types/node': 'src/types/node.ts',
            'types/notifications': 'src/types/notifications.ts',
            'types/panel': 'src/types/panel.ts',
            'types/polyfills': 'src/types/polyfills.ts',
            'types/sync': 'src/types/sync.ts',
            'types/ws': 'src/types/ws.ts',
        },
        format: ['esm'],
        platform: 'node',
        fixedExtension: false,
        deps: { neverBundle: [/^node:/] },
        define,
        dts: { tsconfig: 'tsconfig.dts.json', sourcemap: false },
        clean: true,
        sourcemap: false,
        target: 'es2022',
        tsconfig: 'tsconfig.build.json',
    },
    test: {
        environment: 'node',
        include: ['tests/**/*.test.{ts,tsx}'],
    },
    run: {
        tasks: {
            build: {
                command: 'vp pack && node ../../scripts/post-dts.mjs packages/shared',
                cache: { input: [{ auto: true }, '!dist/**'], output: ['dist/**'] },
            },
            test: {
                command: 'vp test run --passWithNoTests',
                cache: { input: [{ auto: true }], output: [] },
            },
            typecheck: {
                command: 'tsc -p tsconfig.default.json --noEmit',
                cache: { input: [{ auto: true }], output: [] },
            },
        },
    },
});
