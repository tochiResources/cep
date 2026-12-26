import type { MatrixOptions, MatrixReport, MatrixResult } from '../types/matrix.js';
import { createStaticLauncher } from './static.js';
import { DEFAULT_MATRIX_TARGETS } from './targets.js';

/**
 * Run the browser test matrix. Each target is loaded through the launcher
 * (static by default, puppeteer for the source targets when available) and its
 * checks are collected into a report. The launcher is closed even on failure.
 */
export async function runMatrix(options: MatrixOptions): Promise<MatrixReport> {
    const targets = options.targets ?? DEFAULT_MATRIX_TARGETS;
    const launcher = options.launcher ?? createStaticLauncher(options.dist);
    const browser = await launcher.launch();

    const results: MatrixResult[] = [];
    try {
        for (const target of targets) {
            const checks = await browser.run(target);
            results.push({ target, ok: checks.every(check => check.ok), checks });
        }
    } finally {
        await browser.close();
    }

    return { ok: results.every(result => result.ok), results };
}
