/**
 * `cep-jsx`: bundle the ExtendScript host scripts.
 *
 * `cep-jsx -e index=src/entry.ts -e scripts/launcherUtils=src/launcher-entry.ts \
 *   [-o dist/bin] [--alias name=path] [-w|--watch]`
 */

import { describe, parsePairs, type CepCliContext } from '../cli/program.js';
import { cepCliEngine, jsxScope } from '../schema/index.js';
import type { JsxEntryPoints } from '../types/jsx.js';
import { buildJsx, watchJsx } from './build.js';

/** Build the `cep-jsx` program (run it with `runProgram`). */
export function createJsxProgram() {
const program = cepCliEngine.cli.program.create<CepCliContext>(
    cmd => [
        cmd('jsx')
            .name('cep-jsx')
            .description(describe(jsxScope))
            .run(async ({ config }) => {
                const entryPoints: JsxEntryPoints = parsePairs('--entry', config.entry);
                if (Object.keys(entryPoints).length === 0) entryPoints.index = 'src/entry.ts';
                const alias = parsePairs('--alias', config.alias);
                const { outdir } = config;

                if (config.watch) {
                    await watchJsx({ entryPoints, outdir, alias }, () =>
                        console.log('jsx: rebuilt')
                    );
                    console.log('jsx: watching for changes (Ctrl+C to stop)…');
                    return;
                }
                const { files } = await buildJsx({ entryPoints, outdir, alias });
                for (const file of files) console.log(`jsx: wrote ${file}`);
            }),
    ],
    { name: 'cep-jsx' }
);

    return program;
}

