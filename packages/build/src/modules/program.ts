/**
 * `cep-modules`: install panel Node modules into an extension's `node_modules`.
 *
 * `cep-modules -s ./node_modules -t dist/node_modules -m ws [-m node-fetch] [--no-deps]`
 */

import { describe, type CepCliContext } from '../cli/program.js';
import { cepCliEngine, modulesScope } from '../schema/index.js';
import { installModules } from './install.js';

/** Build the `cep-modules` program (run it with `runProgram`). */
export function createModulesProgram() {
const program = cepCliEngine.cli.program.create<CepCliContext>(
    cmd => [
        cmd('modules')
            .name('cep-modules')
            .description(describe(modulesScope))
            .run(({ config }) => {
                const modules = config.module ?? [];
                if (modules.length === 0) {
                    throw new Error('cep-modules: pass at least one --module <name>');
                }
                const result = installModules({
                    source: config.source,
                    target: config.target,
                    modules,
                    dependencies: config.deps,
                });
                console.log(`modules: ${result.copied.length} installed into ${result.target}`);
                if (result.missing.length > 0) {
                    console.warn(`modules: missing ${result.missing.join(', ')}`);
                }
            }),
    ],
    { name: 'cep-modules' }
);

    return program;
}

