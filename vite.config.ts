import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { DEFAULT_FMT_IGNORE_PATTERNS } from '@deltabox/toolchain';
import { dbx } from '@deltabox/toolchain/vite';
import { defineConfig } from 'vite-plus';

const buildSrc = fileURLToPath(new URL('./packages/build/src', import.meta.url));
const sharedSrc = fileURLToPath(new URL('./packages/shared/src', import.meta.url));
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
    version: string;
};

/**
 * `@deltabox/toolchain` configuration for `@tochii/cep`.
 *
 * `dbx sync` manages `commitlint.config.mjs`, the GitHub workflows, the VS Code
 * settings and the workspace `tsconfig.json` files. Formatting/linting are Ox
 * (Oxfmt/Oxlint) via `vp fmt` / `vp lint`.
 */
export default defineConfig({
    plugins: [
        dbx({
            toolchain: {
                project: {
                    type: 'monorepo-root',
                    name: 'cep',
                    scope: '@tochii',
                    author: 'T0chi',
                    license: 'MIT',
                    homepage: 'https://cep.tochi.moe',
                    repo: 'https://github.com/tochiResources/cep.git',
                    description:
                        'After Effects CEP extension framework: ExtendScript host API, typed panel client and build toolkit.',
                    nodeVersion: '22',
                    packageManager: 'yarn',
                    packageManagerVersion: '4.17.1',
                },
                changelog: {
                    commitlint: {
                        scopes: [
                            'core',
                            'extension',
                            'errors',
                            'aebrew',
                            'scripts',
                            'ci',
                            'release',
                            'deps',
                        ],
                    },
                },
                ci: {
                    ci: {
                        // Run CI on pull requests targeting these branches.
                        pullRequestBranches: [
                            'main',
                            'dev',
                            'release/**',
                            'feat/**',
                            'feature/**',
                            'fix/**',
                            'chore/**',
                            'dependabot/**',
                        ],
                    },
                    changelog: true,
                },
                tsconfig: {
                    indent: 4,
                },
                fmt: {
                    oxc: {
                        tabWidth: 4,
                        sortImports: {
                            groups: [
                                'builtin',
                                'external',
                                ['custom0', 'internal'],
                                ['parent', 'sibling', 'index'],
                            ],
                            internalPattern: ['~/', '@/'],
                            newlinesBetween: true,
                            customGroups: [
                                { groupName: 'custom0', elementNamePattern: ['@tochii/**'] },
                            ],
                        },
                        sortPackageJson: false,
                        ignorePatterns: [
                            ...DEFAULT_FMT_IGNORE_PATTERNS,
                            '**/release/**',
                            '**/.generated/**',
                            '**/generated/**',
                            '**/conformance/golden/**',
                            '**/extensions/**',
                            '**/cep.types.gen.ts',
                            '**/cep.types.d.ts',
                            '**/.vitepress/cache/**',
                            '**/.vitepress/dist/**',
                            '*.json',
                            'docs/*/*.json',
                            'templates/*/*.json',
                            '**/tsconfig*.json',
                            '**/CHANGELOG.md',
                        ],
                    },
                },
                lint: {
                    oxc: {
                        ignorePatterns: [
                            '**/node_modules/**',
                            '**/dist/**',
                            '**/release/**',
                            '**/.generated/**',
                            '**/generated/**',
                            '**/conformance/golden/**',
                            '**/extensions/**',
                            '**/cep.types.gen.ts',
                            '**/cep.types.d.ts',
                            '**/.vitepress/cache/**',
                            '**/.vitepress/dist/**',
                            'packages/ae-plugin-common/build/**',
                        ],
                        rules: {
                            'jsx-a11y/alt-text': 'off',
                            'react/button-has-type': 'off',
                            'jsx-a11y/click-events-have-key-events': 'off',
                            'jsx-a11y/prefer-tag-over-role': 'warn',
                            'jsx-a11y/label-has-associated-control': 'off',
                            'typescript/no-empty-object-type': 'off',
                            'no-useless-escape': 'off',
                            'typescript/no-useless-empty-export': 'off',
                            'unicorn/no-static-only-class': 'off',
                            'no-constant-condition': 'off',
                            'no-inner-declarations': 'off',
                            'no-unused-vars': 'warn',
                            'no-case-declarations': 'off',
                            'react/exhaustive-deps': 'off',
                            'oxc/no-accumulating-spread': 'off',
                            'prefer-exponentiation-operator': 'off',
                            'typescript/no-non-null-assertion': 'off',
                            'unicorn/prefer-node-protocol': 'off',
                            'prefer-template': 'off',
                            'no-return-assign': 'off',
                            eqeqeq: 'warn',
                            'typescript/no-explicit-any': 'off',
                        },
                    },
                },
            },
        }),
    ],
    resolve: {
        tsconfigPaths: true,
        // Resolve the inlined `@tochii/cep-*` workspaces to source (tests/dev).
        alias: [
            { find: /^@tochii\/cep-build$/, replacement: `${buildSrc}/index.ts` },
            { find: /^@tochii\/cep-build\/(.+)$/, replacement: `${buildSrc}/$1` },
            { find: /^@tochii\/cep-shared$/, replacement: `${sharedSrc}/index.ts` },
            {
                find: /^@tochii\/cep-shared\/(crypto|csinterface)$/,
                replacement: `${sharedSrc}/lib/$1/index.ts`,
            },
            {
                find: /^@tochii\/cep-shared\/types$/,
                replacement: `${sharedSrc}/types/index.ts`,
            },
            {
                find: /^@tochii\/cep-shared\/crypto\/node$/,
                replacement: `${sharedSrc}/lib/crypto/node.ts`,
            },
            {
                find: /^@tochii\/cep-shared\/csinterface\/(.+)$/,
                replacement: `${sharedSrc}/lib/csinterface/$1.ts`,
            },
            {
                find: /^@tochii\/cep-shared\/(global-names|notifications)$/,
                replacement: `${sharedSrc}/lib/$1.ts`,
            },
            {
                find: /^@tochii\/cep-shared\/sync-events$/,
                replacement: `${sharedSrc}/sync/events.ts`,
            },
            {
                find: /^@tochii\/cep-shared\/types\/(.+)$/,
                replacement: `${sharedSrc}/types/$1.ts`,
            },
        ],
    },
    // Also applies to Vitest, which reads the top-level Vite `define`.
    define: { __PACKAGE_VERSION__: JSON.stringify(pkg.version) },
    pack: {
        entry: {
            index: 'src/index.ts',
            host: 'src/host.ts',
            'panel/index': 'src/panel/index.ts',
            csinterface: 'src/csinterface.ts',
            crypto: 'src/crypto.ts',
            'crypto-node': 'src/crypto-node.ts',
            build: 'src/build.ts',
            config: 'src/config.ts',
            'runtime/index': 'src/runtime/index.ts',
            'runtime/features': 'src/runtime/features.ts',
            'runtime/node': 'src/runtime/node.ts',
            'runtime/polyfills': 'src/runtime/polyfills.ts',
            'runtime/lifecycle': 'src/runtime/lifecycle.ts',
            'runtime/patches': 'src/runtime/patches.ts',
            'runtime/log': 'src/runtime/log.ts',
            'runtime/sync/index': 'src/runtime/sync/index.ts',
            'runtime/sync/ws': 'src/runtime/sync/ws.ts',
            'delegate/index': 'src/delegate/index.ts',
            'delegate/worker': 'src/delegate/worker.ts',
            'build/assets': 'src/build/assets.ts',
            'build/config': 'src/build/config.ts',
            'build/css': 'src/build/css.ts',
            'build/dev': 'src/build/dev.ts',
            'build/gen': 'src/build/gen.ts',
            'build/jsx': 'src/build/jsx.ts',
            'build/jsxbin': 'src/build/jsxbin.ts',
            'build/manifest': 'src/build/manifest.ts',
            'build/matrix': 'src/build/matrix.ts',
            'build/modules': 'src/build/modules.ts',
            'build/package': 'src/build/package.ts',
            'build/project': 'src/build/project.ts',
            'build/release': 'src/build/release.ts',
            'build/types': 'src/build/types.ts',
            sdk: 'src/sdk.ts',
            'bin/cep-assets': 'src/bin/cep-assets.ts',
            'bin/cep-config': 'src/bin/cep-config.ts',
            'bin/cep-dev': 'src/bin/cep-dev.ts',
            'bin/cep-jsx': 'src/bin/cep-jsx.ts',
            'bin/cep-lint-es3': 'src/bin/cep-lint-es3.ts',
            'bin/cep-manifest': 'src/bin/cep-manifest.ts',
            'bin/cep-matrix': 'src/bin/cep-matrix.ts',
            'bin/cep-modules': 'src/bin/cep-modules.ts',
            'bin/cep-package': 'src/bin/cep-package.ts',
            'bin/cep-release': 'src/bin/cep-release.ts',
        },
        format: ['esm'],
        platform: 'node',
        fixedExtension: false,
        // Every `@tochii/cep-*` workspace is inlined (code and types), so
        // `@tochii/cep` installs without them. Third-party deps stay external.
        deps: {
            neverBundle: [/^node:/, /^ws$/],
            alwaysBundle: [/^@tochii\/cep-/],
            dts: { alwaysBundle: [/^@tochii\/cep-/] },
        },
        // The inlined `@tochii/cep-build` resolves `ZXPSignCmd` next to the bundle.
        copy: [{ from: 'packages/build/src/package/bin/*', to: 'dist/bin' }],
        define: { __PACKAGE_VERSION__: JSON.stringify(pkg.version) },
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
});
