/**
 * `cep-package`: package a built extension (unpacked folder, `.zip`, `.zxp`).
 *
 * Reads `cep.config.*` from the current directory; every flag overrides it.
 *
 * `cep-package [-d dist] [-o extensions] [-n Name] [-i com.example.cep] [-v 1.0.0] \
 *   [-t beta] [-s] [-j off|copy|replace] [--zxp-sign-cmd <path>] [--zxp-cert <p12>] \
 *   [--zxp-password <pw>] [--zxp-tsa digicert|apple|<url>|false] [--allow-skip-tsa] \
 *   [--generate-cert] [--cep] [--cep-dir <dir>]`
 */

import { describe, loadProjectInto, type CepCliContext } from '../cli/program.js';
import { cepCliEngine, packageScope } from '../schema/index.js';
import type { ZxpTsa } from '../types/zxp.js';
import { packageExtension } from './package.js';

/** Build the `cep-package` program (run it with `runProgram`). */
export function createPackageProgram() {
const program = cepCliEngine.cli.program.create<CepCliContext>(
    cmd => [
        cmd('package')
            .name('cep-package')
            .description(describe(packageScope))
            .options([
                {
                    flags: '--cep',
                    description: 'Also copy the extension into the CEP `extensions` folder.',
                },
                { flags: '--cep-dir <dir>', description: 'CEP `extensions` folder for `--cep`.' },
            ])
            .run(({ config, values }) => {
                const zxp = { ...config.zxp };
                if (zxp.tsa === 'false') zxp.tsa = false;
                const result = packageExtension({
                    distDir: config.paths?.dist ?? 'dist',
                    outRoot: config.paths?.outRoot,
                    bundleName: config.bundleName ?? config.bundleId ?? 'CepExtension',
                    bundleId: config.bundleId ?? 'com.example.cep',
                    version: config.bundleVersion ?? '0.0.0',
                    tag: config.tag,
                    suffixVersion: config.suffixVersion,
                    jsxbin: { mode: config.jsxbin },
                    zxp: { ...zxp, tsa: zxp.tsa as ZxpTsa | undefined },
                    cepInstall: values.cep === true,
                    cepExtensionsDir: values.cepDir,
                });

                console.log(`package: ${result.releaseName}`);
                console.log(`package: dir  ${result.releaseDir}`);
                console.log(`package: zip  ${result.zipPath}`);
                const zxpState = result.signed
                    ? 'signed'
                    : `unsigned — ${result.signing.reason ?? 'unknown'}`;
                console.log(`package: zxp  ${result.zxpPath} (${zxpState})`);
                if (!result.signed && result.signing.reason === 'no-cert') {
                    console.log(
                        'package:      set `zxp.cert` (or ZXP_CERT) to sign, or `zxp.generateCert: true` for a self-signed cert'
                    );
                }
                if (!result.signed && result.signing.reason === 'error' && result.signing.error) {
                    console.log(`package:      signing error: ${result.signing.error.split('\n')[0]}`);
                }
                if (result.cepPath) console.log(`package: cep  ${result.cepPath}`);
                if (result.jsxbin.mode !== 'off') {
                    const state = result.jsxbin.skipped ? 'skipped (no compiler)' : 'compiled';
                    console.log(`package: jsxbin ${result.jsxbin.mode} — ${state}`);
                }
            }),
    ],
    { name: 'cep-package' }
);

// `cep.config.*` from the current directory is the base the flags override.
program.hook('before', 'all', async ({ context }) => {
    await loadProjectInto(context, 'package', context.cwd);
});

    return program;
}

