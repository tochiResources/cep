/**
 * `cep-dev`: link a built extension into the CEP `extensions` folder for
 * development, write its `.debug` file and point it at the Vite dev server.
 *
 * `cep-dev -d dist -i com.example.cep [-s local|global] [--extensions-dir <dir>] \
 *   [-p 8092] [--debug-id <extensionId>] [-u http://127.0.0.1:5173] \
 *   [--no-link] [--no-debug] [--unlink]`
 */

import { describe, type CepCliContext } from '../cli/program.js';
import { cepCliEngine, devScope } from '../schema/index.js';
import { removeDebugFile, writeDebugFile } from './debug.js';
import { writeDevRedirect } from './redirect.js';
import { linkExtension, unlinkExtension } from './symlink.js';

/** Build the `cep-dev` program (run it with `runProgram`). */
export function createDevProgram() {
const program = cepCliEngine.cli.program.create<CepCliContext>(
    cmd => [
        cmd('dev')
            .name('cep-dev')
            .description(describe(devScope))
            .run(({ config }) => {
                const { dist: distDir, id: bundleId, scope, extensionsDir } = config;

                if (config.unlink) {
                    const removed = unlinkExtension({ distDir, bundleId, scope, extensionsDir });
                    removeDebugFile(distDir);
                    console.log(`dev: ${removed ? 'unlinked' : 'no link'} ${bundleId}`);
                    return;
                }
                if (config.link) {
                    const result = linkExtension({ distDir, bundleId, scope, extensionsDir });
                    console.log(`dev: ${result.type} ${result.linkPath} -> ${result.target}`);
                }
                if (config.debug) {
                    const result = writeDebugFile(distDir, {
                        extensionIds: [config.debugId ?? `${bundleId}.panel`],
                        port: config.port,
                    });
                    console.log(`dev: debug ${result.debugPath} (port ${result.port})`);
                }
                if (config.devServer) {
                    const result = writeDevRedirect(distDir, { devServer: config.devServer });
                    console.log(`dev: redirect ${result.files.join(', ')} -> ${config.devServer}`);
                }
            }),
    ],
    { name: 'cep-dev' }
);

    return program;
}

