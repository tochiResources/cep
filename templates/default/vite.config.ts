import { resolve } from 'node:path';

import { defineConfig } from 'vite';

import { cepCompat } from '@tochii/cep/build/compat';
import { cepCss, loadThemeTokens } from '@tochii/cep/build/css';

/**
 * Panel build. `root` is `src/`, so the entry HTML lands at the extension root
 * (`dist/index.html`, `dist/host.html`) exactly as the CEP manifest expects. The
 * build targets `chrome37` (the CEP 5 / AE CC 2014 floor) and uses `base: './'`
 * because CEP loads the extension over `file://`.
 */
const appRoot = import.meta.dirname;
const srcRoot = resolve(appRoot, 'src');
const tokensPath = resolve(srcRoot, 'theme.css');

export default defineConfig({
    base: './',
    root: srcRoot,
    plugins: [cepCompat()],
    css: { postcss: { plugins: [cepCss({ customProperties: loadThemeTokens(tokensPath) })] } },
    server: { host: '127.0.0.1', port: 5173, strictPort: true },
    build: {
        outDir: resolve(appRoot, 'dist'),
        emptyOutDir: true,
        target: 'chrome37',
        sourcemap: true,
        rollupOptions: {
            input: { main: resolve(srcRoot, 'index.html'), host: resolve(srcRoot, 'host.html') },
        },
    },
});
