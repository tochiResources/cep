import { dbx } from '@deltabox/toolchain/vite';
import { defineConfig } from 'vite-plus';

export default defineConfig({
    plugins: [
        dbx({
            toolchain: {
                project: {
                    type: 'monorepo-workspace',
                    name: 'cep-build',
                    scope: '@tochii',
                    nodeVersion: '22',
                    packageManager: 'yarn',
                    packageManagerVersion: '4.17.1',
                },
            },
        }),
    ],
    resolve: { tsconfigPaths: true },
    pack: {
        entry: {
            index: 'src/index.ts',
            'assets/index': 'src/assets/index.ts',
            'assets/cli': 'src/assets/cli.ts',
            'compat/index': 'src/compat/index.ts',
            'jsx/index': 'src/jsx/index.ts',
            'jsx/cli': 'src/jsx/cli.ts',
            'jsx/cli-lint': 'src/jsx/cli-lint.ts',
            'manifest/index': 'src/manifest/index.ts',
            'manifest/cli': 'src/manifest/cli.ts',
            'matrix/index': 'src/matrix/index.ts',
            'matrix/cli': 'src/matrix/cli.ts',
            'modules/index': 'src/modules/index.ts',
            'modules/cli': 'src/modules/cli.ts',
            'jsxbin/index': 'src/jsxbin/index.ts',
            config: 'src/config.ts',
            'gen/index': 'src/gen/index.ts',
            'gen/cli': 'src/gen/cli.ts',
            'release/index': 'src/release/index.ts',
            'release/cli': 'src/release/cli.ts',
            'css/index': 'src/css/index.ts',
            'dev/index': 'src/dev/index.ts',
            'dev/cli': 'src/dev/cli.ts',
            'package/index': 'src/package/index.ts',
            'package/cli': 'src/package/cli.ts',
            'project/index': 'src/project/index.ts',
            'schema/index': 'src/schema/index.ts',
            'types/index': 'src/types/index.ts',
        },
        format: ['esm'],
        platform: 'node',
        fixedExtension: false,
        copy: [{ from: 'src/package/bin/*', to: 'dist/bin' }],
        deps: { neverBundle: [/^node:/, /^@tochii\//] },
        dts: { tsconfig: 'tsconfig.dts.json', sourcemap: false },
        clean: true,
        sourcemap: false,
        target: 'es2022',
        tsconfig: 'tsconfig.build.json',
    },
    test: {
        environment: 'node',
        include: ['tests/**/*.test.{ts,tsx}'],
        testTimeout: 30_000,
        hookTimeout: 30_000,
    },
    run: {
        tasks: {
            build: {
                command: 'vp pack',
                cache: { input: [{ auto: true }, '!dist/**'], output: ['dist/**'] },
            },
            test: {
                command: 'vp test run',
                cache: { input: [{ auto: true }], output: [] },
            },
            typecheck: {
                command: 'tsc -p tsconfig.build.json --noEmit',
                cache: { input: [{ auto: true }], output: [] },
            },
        },
    },
});
