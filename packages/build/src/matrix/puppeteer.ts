import type { MatrixBrowser, MatrixCheck, MatrixLauncher, MatrixTarget } from '../types/matrix.js';

/**
 * Puppeteer-backed launcher for the source-mode half of the matrix
 * (Chromium ≥57). `puppeteer` is an optional dependency: it is imported lazily so
 * the build package does not depend on it, and a clear error is thrown when it is
 * missing. Pass `executablePath` to point at a specific Chromium binary.
 */

interface PuppeteerPageLike {
    goto(url: string, options?: unknown): Promise<unknown>;
    evaluate<T = unknown>(script: string): Promise<T>;
}

interface PuppeteerBrowserLike {
    newPage(): Promise<PuppeteerPageLike>;
    close(): Promise<void>;
}

interface PuppeteerLike {
    launch(options?: { executablePath?: string }): Promise<PuppeteerBrowserLike>;
}

export interface PuppeteerLauncherOptions {
    /** Dev-server URL the panel is served from. */
    baseUrl: string;
    /** Path to a Chrome/Chromium binary (e.g. a legacy build). */
    executablePath?: string;
}

const SOURCE_PROBE = `(function () {
    var root = document.getElementById('root');
    return [
        { name: 'root', ok: !!root },
        { name: 'dom', ok: document.body.innerHTML.length > 0 },
        { name: 'raf', ok: typeof requestAnimationFrame === 'function' },
        { name: 'promise', ok: typeof Promise === 'function' }
    ];
})()`;

/** Create a puppeteer launcher, or throw when puppeteer is not installed. */
export async function createPuppeteerLauncher(
    options: PuppeteerLauncherOptions
): Promise<MatrixLauncher> {
    const moduleName = 'puppeteer';
    let puppeteer: PuppeteerLike;
    try {
        puppeteer = (await import(moduleName)) as unknown as PuppeteerLike;
    } catch {
        throw new Error(
            'matrix: puppeteer is not installed; add it as a dev dependency or use the static launcher'
        );
    }

    return {
        async launch(): Promise<MatrixBrowser> {
            const browser = await puppeteer.launch(
                options.executablePath ? { executablePath: options.executablePath } : undefined
            );
            const page = await browser.newPage();
            return {
                async run(target: MatrixTarget): Promise<MatrixCheck[]> {
                    await page.goto(target.url ?? options.baseUrl);
                    return page.evaluate<MatrixCheck[]>(SOURCE_PROBE);
                },
                async close(): Promise<void> {
                    await browser.close();
                },
            };
        },
    };
}
