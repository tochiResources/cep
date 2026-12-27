/**
 * The `cep-*` CLI scopes. Each scope is one CLI: its fields become the CLI's
 * flags (with their defaults, choices and descriptions), and the config-backed
 * ones (`package`, `release`, `manifest`) are picked from the `cep.config.*`
 * schema, so `cep.config.*` supplies their defaults and a flag overrides it.
 */

import { z } from 'zod';

import { cepProjectSchema, pathsSchema } from './project.js';

const DEFAULT_DEBUG_PORT = 8092;

const distField = z
    .string()
    .default('dist')
    .meta({ description: 'Built extension directory.', cli: { short: 'd' } });

const bundleIdField = z
    .string()
    .default('com.example.cep')
    .meta({ description: 'Extension bundle id.', cli: { short: 'i' } });

const extensionsDirField = z.string().optional().meta({
    description: 'CEP `extensions` folder. Defaults to the per-user (or all-users) folder.',
});

const portField = z
    .number()
    .int()
    .positive()
    .default(DEFAULT_DEBUG_PORT)
    .meta({ description: 'Remote-debug port.', cli: { short: 'p' } });

/** `cep-assets`: copy static assets, or zip sidecar files. */
export const assetsScope = z
    .object({
        from: z.string().optional().meta({
            description: 'Copy: the source directory.',
            cli: { short: 'f' },
        }),
        to: z.string().optional().meta({
            description: 'Copy: the target directory.',
            cli: { short: 't' },
        }),
        include: z
            .array(z.string())
            .optional()
            .meta({
                description: 'Copy: globs to include (repeatable or comma-separated).',
                cli: { short: 'i' },
            }),
        exclude: z
            .array(z.string())
            .optional()
            .meta({
                description: 'Copy: globs to exclude (repeatable or comma-separated).',
                cli: { short: 'x' },
            }),
        zip: z.string().optional().meta({
            description: 'Zip: the archive to write.',
            cli: { short: 'z' },
        }),
        asset: z
            .array(z.string())
            .optional()
            .meta({
                description: 'Zip: a file to add, as `path` or `path:name-in-zip` (repeatable).',
                cli: { short: 'a' },
            }),
        base: z.string().optional().meta({
            description: 'Zip: the directory asset names are relative to.',
            cli: { short: 'b' },
        }),
    })
    .meta({ description: 'Copy static assets into the build, or zip sidecar files.' });

/** `cep-config`: work with the `cep.*.config` files. */
export const configScope = z
    .object({
        dir: z.string().optional().meta({
            description: 'Project directory. Defaults to the current directory.',
            cli: { short: 'd' },
        }),
    })
    .meta({ description: 'Generate types from, check and locate the `cep.*.config` files.' });

/** `cep-dev`: link a built extension for development. */
export const devScope = z
    .object({
        dist: distField,
        id: bundleIdField,
        scope: z
            .enum(['local', 'global'])
            .default('local')
            .meta({
                description: 'Link into the per-user (`local`) or all-users (`global`) folder.',
                cli: { short: 's' },
            }),
        extensionsDir: extensionsDirField,
        port: portField,
        debugId: z.string().optional().meta({
            description: 'Extension id to debug. Defaults to `<id>.panel`.',
        }),
        devServer: z
            .string()
            .optional()
            .meta({
                description: 'Vite dev-server origin to redirect the panel HTML to.',
                cli: { short: 'u' },
            }),
        link: z
            .boolean()
            .default(true)
            .meta({
                description: 'Link the extension.',
                cli: { flag: '--no-link', type: 'boolean', description: 'Skip the link.' },
            }),
        debug: z
            .boolean()
            .default(true)
            .meta({
                description: 'Write the `.debug` file.',
                cli: { flag: '--no-debug', type: 'boolean', description: 'Skip the `.debug` file.' },
            }),
        unlink: z.boolean().default(false).meta({
            description: 'Remove the link and the `.debug` file instead.',
        }),
    })
    .meta({ description: 'Link a built extension into the CEP `extensions` folder for development.' });

/** `cep-install`: copy a built extension into the CEP `extensions` folder. */
export const installScope = z
    .object({
        dist: distField,
        id: bundleIdField,
        extensionsDir: extensionsDirField,
        port: portField,
        debug: z
            .boolean()
            .default(true)
            .meta({
                description: 'Write the `.debug` file.',
                cli: { flag: '--no-debug', type: 'boolean', description: 'Skip the `.debug` file.' },
            }),
    })
    .meta({ description: 'Copy a built extension into the CEP `extensions` folder.' });

/** `cep-jsx`: bundle the ExtendScript host scripts. */
export const jsxScope = z
    .object({
        entry: z
            .array(z.string())
            .optional()
            .meta({
                description:
                    'An entry as `name=path` (repeatable). Defaults to `index=src/entry.ts`.',
                cli: { short: 'e' },
            }),
        outdir: z
            .string()
            .default('dist/bin')
            .meta({ description: 'Output directory.', cli: { short: 'o' } }),
        alias: z.array(z.string()).optional().meta({
            description: 'An import alias as `name=path` (repeatable).',
        }),
        watch: z
            .boolean()
            .default(false)
            .meta({ description: 'Rebuild on changes.', cli: { short: 'w' } }),
    })
    .meta({ description: 'Bundle the ExtendScript host scripts into ES3 `.jsx` files.' });

/** `cep-lint-es3`: check ExtendScript sources for ES3 compatibility. */
export const lintEs3Scope = z
    .object({
        path: z
            .array(z.string())
            .optional()
            .meta({
                description:
                    'A file or directory to lint (repeatable). Defaults to `src/jsx` when no `--entry` is given.',
                cli: { short: 'p' },
            }),
        entry: z
            .array(z.string())
            .optional()
            .meta({
                description:
                    'An entry script, as `path` or `name=path` (repeatable): lints every local file it imports, transitively (not `node_modules`).',
                cli: { short: 'e' },
            }),
        alias: z.array(z.string()).optional().meta({
            description: 'An import alias as `name=path` for `--entry` (repeatable).',
        }),
        exclude: z
            .array(z.string())
            .optional()
            .meta({
                description: 'Skip files whose path contains this substring (repeatable).',
                cli: { short: 'x' },
            }),
    })
    .meta({ description: 'Check ExtendScript-bound sources for ES3 compatibility.' });

/** `cep-matrix`: run the browser test matrix. */
export const matrixScope = z
    .object({
        dist: distField,
        baseUrl: z
            .string()
            .optional()
            .meta({
                description: 'Dev-server URL for the source targets.',
                cli: { short: 'u' },
            }),
        targets: z
            .string()
            .optional()
            .meta({
                description:
                    'Comma-separated targets, e.g. `120s,57s,49`. A trailing `s` runs the source.',
                cli: { short: 't' },
            }),
        puppeteer: z
            .boolean()
            .default(false)
            .meta({
                description: 'Run the targets in a real browser (needs `--base-url`).',
                cli: { short: 'P' },
            }),
        executable: z
            .string()
            .optional()
            .meta({ description: 'Chrome executable for Puppeteer.', cli: { short: 'E' } }),
    })
    .meta({ description: 'Check the build against the Chromium versions CEP ships.' });

/** `cep-modules`: install panel Node modules into the build. */
export const modulesScope = z
    .object({
        source: z
            .string()
            .default('node_modules')
            .meta({ description: 'Source `node_modules`.', cli: { short: 's' } }),
        target: z
            .string()
            .default('dist/node_modules')
            .meta({ description: 'Target `node_modules`.', cli: { short: 't' } }),
        module: z
            .array(z.string())
            .optional()
            .meta({ description: 'A module to install (repeatable).', cli: { short: 'm' } }),
        deps: z
            .boolean()
            .default(true)
            .meta({
                description: 'Also install the modules’ dependencies.',
                cli: {
                    flag: '--no-deps',
                    type: 'boolean',
                    description: 'Skip the modules’ dependencies.',
                },
            }),
    })
    .meta({ description: 'Install panel Node modules into the built extension.' });

/** `cep-package`: package a built extension. */
export const packageScope = cepProjectSchema
    .pick({
        bundleId: true,
        bundleName: true,
        bundleVersion: true,
        tag: true,
        suffixVersion: true,
        jsxbin: true,
        zxp: true,
        paths: true,
    })
    .extend({ paths: pathsSchema.pick({ dist: true, outRoot: true }).optional() })
    .meta({ description: 'Package a built extension as a folder, a `.zip` and a `.zxp`.' });

/** `cep-release`: build a release. */
export const releaseScope = cepProjectSchema
    .pick({ bundleVersion: true, tag: true, suffixVersion: true, jsxbin: true })
    .extend({ paths: pathsSchema.pick({ outRoot: true }).optional() })
    .meta({ description: 'Build a release: the package plus checksums and a release zip.' });

/** `cep-manifest`: write `CSXS/manifest.xml`. */
export const manifestScope = cepProjectSchema
    .pick({ bundleId: true, bundleName: true, bundleVersion: true, manifest: true })
    .meta({ description: 'Write `CSXS/manifest.xml` from `cep.config.*`.' });

/** Every CLI scope, keyed by scope name. */
export const cepCliScopes = {
    assets: assetsScope,
    config: configScope,
    dev: devScope,
    install: installScope,
    jsx: jsxScope,
    lintEs3: lintEs3Scope,
    manifest: manifestScope,
    matrix: matrixScope,
    modules: modulesScope,
    package: packageScope,
    release: releaseScope,
} as const;
