#!/usr/bin/env node
import { parseArgs } from 'node:util';

import type { MatrixLauncher, MatrixTarget } from '../types/matrix.js';
import { createPuppeteerLauncher } from './puppeteer.js';
import { runMatrix } from './runner.js';
import { createStaticLauncher } from './static.js';
import { DEFAULT_MATRIX_TARGETS, parseMatrixTargets } from './targets.js';

/**
 * CLI: run the browser test matrix.
 *
 * `cep-matrix -d dist [-u http://127.0.0.1:5173] \
 *   [-t 120s,57s,49,41,37] [-P|--puppeteer] [-E <chrome>] [-j|--json]`
 *
 * Defaults to the browserless static launcher (validates the built `dist`
 * artifacts); `--puppeteer` runs the source targets in a real browser.
 */
async function main(): Promise<void> {
    const { values } = parseArgs({
        args: process.argv.slice(2),
        options: {
            dist: { type: 'string', short: 'd', default: 'dist' },
            'base-url': { type: 'string', short: 'u' },
            targets: { type: 'string', short: 't' },
            puppeteer: { type: 'boolean', short: 'P', default: false },
            executable: { type: 'string', short: 'E' },
            json: { type: 'boolean', short: 'j', default: false },
        },
        allowPositionals: false,
    });

    const dist = values.dist;
    const baseUrl = values['base-url'];
    const targets: MatrixTarget[] = values.targets
        ? parseMatrixTargets(values.targets)
        : [...DEFAULT_MATRIX_TARGETS];

    let launcher: MatrixLauncher | undefined;
    if (values.puppeteer) {
        if (!baseUrl) {
            console.error('matrix: --puppeteer requires --base-url');
            process.exitCode = 1;
            return;
        }
        launcher = await createPuppeteerLauncher({ baseUrl, executablePath: values.executable });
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
}

main().catch(error => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
});
