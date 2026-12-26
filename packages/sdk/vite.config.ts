import { dbx } from '@deltabox/toolchain/vite';
import { defineConfig } from 'vite-plus';

export default defineConfig({
    plugins: [
        dbx({
            toolchain: {
                project: {
                    type: 'monorepo-workspace',
                    name: 'cep-sdk',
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
        entry: { index: 'src/index.ts' },
        format: ['esm'],
        platform: 'node',
        fixedExtension: false,
        deps: { neverBundle: [/^node:/, /^@tochii\//] },
        dts: { tsconfig: 'tsconfig.dts.json', sourcemap: false },
        clean: true,
        sourcemap: false,
        target: 'es2022',
        tsconfig: 'tsconfig.build.json',
    },
    test: { environment: 'node', include: ['tests/**/*.test.{ts,tsx}'] },
    run: {
        tasks: {
            build: {
                command: 'vp pack',
                cache: { input: [{ auto: true }, '!dist/**'], output: ['dist/**'] },
            },
            test: {
                command: 'vp test run --passWithNoTests',
                cache: { input: [{ auto: true }], output: [] },
            },
            typecheck: {
                command: 'tsc -p tsconfig.build.json --noEmit',
                cache: { input: [{ auto: true }], output: [] },
            },
        },
    },
});
