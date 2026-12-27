/**
 * `cep-release`: build a release (package, checksums and release zip).
 *
 * Reads `cep.config.*` from the root, or the file passed with `-c`; the flags
 * override it.
 *
 * `cep-release [-c cep.config.ts] [-r .] [-v 1.0.0] [-t beta] [-s|--suffix-version] \
 *   [-j|--jsxbin off|copy|replace] [-o extensions] [-J|--json]`
 */

import { resolve } from 'node:path';

import { describe, loadProjectInto, type CepCliContext } from '../cli/program.js';
import { loadCepConfig } from '../config.js';
import { cepCliEngine, releaseScope } from '../schema/index.js';
import type { CepConfig } from '../types/config.js';
import { buildRelease } from './release.js';

/** Build the `cep-release` program (run it with `runProgram`). */
export function createReleaseProgram() {
/** The loaded config (`--config` file or `cep.config.*`), when there is one. */
let base: Partial<CepConfig> | undefined;

const program = cepCliEngine.cli.program.create<CepCliContext>(
    cmd => [
        cmd('release')
            .name('cep-release')
            .description(describe(releaseScope))
            .options([
                { flags: '-c, --config <file>', description: 'Config file to use instead of `cep.config.*`.' },
                {
                    flags: '-r, --root <dir>',
                    description: 'Project root (default: current directory).',
                },
                { flags: '-J, --json', description: 'Print the result as JSON.' },
            ])
            .run(({ config, values, context }) => {
                const root = resolve(context.cwd, values.root ?? '.');
                const outRoot = config.paths?.outRoot;
                const result = buildRelease({
                    config:
                        base && outRoot ? { ...base, paths: { ...base.paths!, outRoot } } : base,
                    root,
                    version: config.bundleVersion,
                    tag: config.tag,
                    suffixVersion: config.suffixVersion,
                    jsxbin: config.jsxbin,
                });
                const pkg = result.package;

                if (values.json) {
                    console.log(
                        JSON.stringify(
                            {
                                releaseName: pkg.releaseName,
                                releaseDir: pkg.releaseDir,
                                zipPath: pkg.zipPath,
                                zxpPath: pkg.zxpPath,
                                signed: pkg.signed,
                                jsxbin: pkg.jsxbin,
                                checksumsPath: result.checksumsPath,
                                releaseZipPath: result.releaseZipPath,
                            },
                            null,
                            2
                        )
                    );
                    return;
                }
                console.log(`release: ${pkg.releaseName}`);
                console.log(`release: dir  ${pkg.releaseDir}`);
                console.log(`release: zip  ${pkg.zipPath}`);
                console.log(`release: zxp  ${pkg.zxpPath}${pkg.signed ? ' (signed)' : ' (unsigned)'}`);
                if (pkg.jsxbin.mode !== 'off') {
                    const state = pkg.jsxbin.skipped ? 'skipped (no compiler)' : 'compiled';
                    console.log(`release: jsxbin ${pkg.jsxbin.mode} — ${state}`);
                }
                console.log(`release: sums ${result.checksumsPath}`);
                if (result.releaseZipPath) console.log(`release: bundle ${result.releaseZipPath}`);
            }),
    ],
    { name: 'cep-release' }
);

// The `--config` file, or `cep.config.*` from `--root`, is the base the flags override.
program.hook('before', 'all', async ({ values, context }) => {
    const file = values.config as string | undefined;
    if (file) {
        base = await loadCepConfig(resolve(context.cwd, file));
        Object.assign(context, { config: { release: base } });
        return;
    }
    const root = resolve(context.cwd, (values.root as string | undefined) ?? '.');
    base = await loadProjectInto(context, 'release', root);
});

    return program;
}

