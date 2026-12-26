import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import type { DevRedirectOptions, DevRedirectResult } from '../types/dev.js';

/** The tiny HTML that bounces a CEP panel to the running Vite dev server (HMR). */
export function buildDevRedirectHtml(devServer: string, page = 'index.html'): string {
    const url = `${devServer.replace(/\/$/, '')}/${page}`;
    return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>CepExtension (dev)</title>
<script>location.replace(${JSON.stringify(url)});</script>
</head>
<body>Loading dev server... <a href="${url}">${url}</a></body>
</html>
`;
}

/**
 * Overwrite panel HTML with a redirect to the Vite dev server so the CEP panel
 * gets HMR. Dev-only: the next `build:panel` restores the real HTML.
 */
export function writeDevRedirect(
    extensionDir: string,
    options: DevRedirectOptions
): DevRedirectResult {
    const dir = resolve(extensionDir);
    mkdirSync(dir, { recursive: true });
    const files = options.files ?? ['index.html', 'launcher.html'];
    const written: string[] = [];
    for (const file of files) {
        const path = join(dir, file);
        writeFileSync(path, buildDevRedirectHtml(options.devServer, file), 'utf8');
        written.push(path);
    }
    return { files: written };
}
