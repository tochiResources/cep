/**
 * `cep-lint-es3`: check the ExtendScript-bound sources for ES3 compatibility.
 *
 * `cep-lint-es3 -p <file|dir> [-p <file|dir> ...] [-x <substring> ...]`
 */

import { resolve } from 'node:path';

import { describe, parsePairs, type CepCliContext } from '../cli/program.js';
import { cepCliEngine, lintEs3Scope } from '../schema/index.js';
import type { JsxEntryPoints } from '../types/jsx.js';
import { jsxSourceFiles } from './build.js';
import { lintEs3Files } from './lint.js';

/** Build the `cep-lint-es3` program (run it with `runProgram`). */
export function createLintEs3Program() {
const program = cepCliEngine.cli.program.create<CepCliContext>(
    cmd => [
        cmd('lintEs3')
            .name('cep-lint-es3')
            .description(describe(lintEs3Scope))
            .option({
                flags: '-d, --dir <dir>',
                description: 'Same as `--path` (repeatable).',
                multiple: true,
                hidden: true,
            })
            .run(async ({ config, values }) => {
                const dirs = (values.dir as string[] | undefined) ?? [];
                const paths = [...(config.path ?? []), ...dirs].map(path => resolve(path));
                const entries = config.entry ?? [];
                if (entries.length > 0) {
                    const entryPoints: JsxEntryPoints = {};
                    entries.forEach((entry, index) => {
                        const pair = entry.includes('=') ? entry : `entry${index}=${entry}`;
                        Object.assign(entryPoints, parsePairs('--entry', [pair]));
                    });
                    const alias = parsePairs('--alias', config.alias);
                    for (const file of await jsxSourceFiles({ entryPoints, alias })) {
                        if (!paths.includes(file)) paths.push(file);
                    }
                }
                if (paths.length === 0) paths.push(resolve(process.cwd(), 'src/jsx'));

                const diagnostics = lintEs3Files(paths, config.exclude ?? []);
                if (diagnostics.length === 0) {
                    console.log(`lint:es3 — ${paths.length} path(s), no ES3 issues`);
                    return;
                }
                for (const diagnostic of diagnostics) {
                    console.error(`${diagnostic.file}:${diagnostic.line}  ${diagnostic.message}`);
                }
                console.error(`\nlint:es3 — ${diagnostics.length} ES3 issue(s) found`);
                process.exitCode = 1;
            }),
    ],
    { name: 'cep-lint-es3' }
);

    return program;
}

