/**
 * `cep-manifest`: write `CSXS/manifest.xml`.
 *
 * Reads `cep.config.*` from the root (bundle id/name/version, host and panels,
 * plus the `package.json` when enabled); the flags override it. `--no-manifest`
 * or `manifest.generate: false` skips generation.
 *
 * `cep-manifest [outPath] [-r|--root .] [-i id] [-n name] [-v version] [--no-manifest]`
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

import { describe, loadProjectInto, type CepCliContext } from '../cli/program.js';
import { DEFAULT_CEP_CONFIG } from '../config.js';
import type { CepProjectConfig } from '../project/types.js';
import { cepCliEngine, manifestScope } from '../schema/index.js';
import { buildManifest } from './manifest.js';

/** Build the `cep-manifest` program (run it with `runProgram`). */
export function createManifestProgram() {
/** The resolved `cep.config.*`, for the fields the scope does not carry. */
let project: CepProjectConfig | undefined;

const program = cepCliEngine.cli.program.create<CepCliContext>(
    cmd => [
        cmd('manifest', {
            name: 'cep-manifest',
            description: describe(manifestScope),
            args: [
                {
                    name: 'outPath',
                    description: 'Where to write the manifest (default `<root>/CSXS/manifest.xml`).',
                    required: false,
                },
            ],
            options: [
                {
                    flags: '-r, --root <dir>',
                    description: 'Project root with `cep.config.*` (default: current directory).',
                },
            ] as const,
            run: async ({ config, values }) => {
                if (config.manifest?.generate === false) {
                    console.log('manifest: generation disabled');
                    return;
                }
                const root = resolve(values.root ?? process.cwd());
                const outPath = values.outPath as string | undefined;
                const out = resolve(outPath ?? join(root, 'CSXS', 'manifest.xml'));
                const manifest = buildManifest({
                    bundleId: config.bundleId ?? DEFAULT_CEP_CONFIG.bundleId,
                    bundleName: config.bundleName ?? DEFAULT_CEP_CONFIG.bundleName,
                    bundleVersion: config.bundleVersion ?? DEFAULT_CEP_CONFIG.bundleVersion,
                    csxsVersion: project?.host.csxsVersion,
                    hostName: project?.host.name,
                    hostVersion: project?.host.version,
                    extensions: project?.panels,
                });
                await mkdir(dirname(out), { recursive: true });
                await writeFile(out, manifest, 'utf8');
                console.log(`manifest: wrote ${out}`);
            },
        }),
    ],
    { name: 'cep-manifest' }
);

// `cep.config.*` from `--root` is the base the flags override.
program.hook('before', 'all', async ({ values, context }) => {
    const root = resolve(context.cwd, (values.root as string | undefined) ?? '.');
    project = await loadProjectInto(context, 'manifest', root);
});

    return program;
}

