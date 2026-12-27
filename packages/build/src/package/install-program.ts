/**
 * `cep-install`: copy a built extension into the CEP `extensions` folder and
 * write its `.debug` file (remote-debug port).
 *
 * `cep-install -d dist -i com.example.cep [--extensions-dir <dir>] [-p 8092] [--no-debug]`
 */

import { describe, type CepCliContext } from '../cli/program.js';
import { writeDebugFile } from '../dev/debug.js';
import { cepCliEngine, installScope } from '../schema/index.js';
import { installCepExtension } from './package.js';

/** Build the `cep-install` program (run it with `runProgram`). */
export function createInstallProgram() {
const program = cepCliEngine.cli.program.create<CepCliContext>(
    cmd => [
        cmd('install')
            .name('cep-install')
            .description(describe(installScope))
            .run(({ config }) => {
                const cepPath = installCepExtension({
                    sourceDir: config.dist,
                    bundleId: config.id,
                    extensionsDir: config.extensionsDir,
                });
                console.log(`install: cep ${cepPath}`);
                if (config.debug) {
                    const result = writeDebugFile(cepPath, {
                        extensionIds: [`${config.id}.panel`],
                        port: config.port,
                    });
                    console.log(`install: debug ${result.debugPath} (port ${result.port})`);
                }
            }),
    ],
    { name: 'cep-install' }
);

    return program;
}

