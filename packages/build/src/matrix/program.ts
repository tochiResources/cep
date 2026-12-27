/**
 * `cep-matrix`: run the browser test matrix.
 *
 * `cep-matrix -d dist [-u http://127.0.0.1:5173] [-t 120s,57s,49,41,37] \
 *   [-P|--puppeteer] [-E <chrome>] [-j|--json]`
 *
 * Defaults to the browserless static launcher (validates the built `dist`
 * artifacts); `--puppeteer` runs the source targets in a real browser.
 */

import { describe, type CepCliContext } from '../cli/program.js';
import { cepCliEngine, matrixScope } from '../schema/index.js';
import type { MatrixLauncher, MatrixTarget } from '../types/matrix.js';
import { createPuppeteerLauncher } from './puppeteer.js';
import { runMatrix } from './runner.js';
import { DEFAULT_MATRIX_TARGETS, parseMatrixTargets } from './targets.js';

/** Build the `cep-matrix` program (run it with `runProgram`). */
export function createMatrixProgram() {
const program = cepCliEngine.cli.program.create<CepCliContext>(
    cmd => [
        cmd('matrix')
            .name('cep-matrix')
            .description(describe(matrixScope))
            .option({ flags: '-j, --json', description: 'Print the report as JSON.' })
            .run(async ({ config, values }) => {
                const { dist, baseUrl } = config;
                const targets: MatrixTarget[] = config.targets
                    ? parseMatrixTargets(config.targets)
                    : [...DEFAULT_MATRIX_TARGETS];

                let launcher: MatrixLauncher | undefined;
                if (config.puppeteer) {
                    if (!baseUrl) throw new Error('matrix: --puppeteer requires --base-url');
                    launcher = await createPuppeteerLauncher({
                        baseUrl,
                        executablePath: config.executable,
                    });
                }

                const report = await runMatrix({ dist, baseUrl, targets, launcher });
                if (values.json) {
                    console.log(JSON.stringify(report, null, 2));
                } else {
                    for (const result of report.results) {
                        const status = result.ok ? 'ok' : 'FAIL';
                        console.log(
                            `matrix: [${status}] chromium ${result.target.chrome} (${result.target.mode})`
                        );
                        for (const check of result.checks) {
                            console.log(
                                `  ${check.ok ? '✓' : '✗'} ${check.name}${check.detail ? ` — ${check.detail}` : ''}`
                            );
                        }
                    }
                    console.log(`matrix: ${report.ok ? 'PASS' : 'FAIL'}`);
                }
                if (!report.ok) process.exitCode = 1;
            }),
    ],
    { name: 'cep-matrix' }
);

    return program;
}

