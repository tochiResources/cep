import type { MatrixBrowser, MatrixCheck, MatrixLauncher, MatrixTarget } from '../types/matrix.js';
import { checkDistArtifacts } from './artifacts.js';

/**
 * A browserless {@link MatrixLauncher}. It validates the built `dist`
 * artifacts for `dist` targets; `source` targets are reported as skipped because
 * they need a real browser.
 */
export function createStaticLauncher(distDir: string): MatrixLauncher {
    return {
        async launch(): Promise<MatrixBrowser> {
            return {
                async run(target: MatrixTarget): Promise<MatrixCheck[]> {
                    if (target.mode === 'source') {
                        return [
                            {
                                name: 'source-skip',
                                ok: true,
                                detail: 'no browser launcher; source target not exercised',
                            },
                        ];
                    }
                    return checkDistArtifacts(distDir);
                },
                async close(): Promise<void> {},
            };
        },
    };
}
