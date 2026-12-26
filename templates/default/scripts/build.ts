import { buildExtension } from '@tochii/cep/build/config';
import { buildJsx } from '@tochii/cep/build/jsx';

import config from '../cep.config.js';

/**
 * Build the extension: bundle the ExtendScript host entries to ES3, then emit the
 * CEP manifest and package the extension (unpacked dir + `.zip`/`.zxp`).
 *
 * `vite build` (run before this) produces the panel HTML/JS in `dist/`.
 * Pass `--cep` to also install into the local Adobe CEP `extensions` folder.
 */
const cepInstall = process.argv.includes('--cep');

await buildJsx({
    entryPoints: { index: 'src/sdk/entry.ts', headless: 'src/sdk/headless.ts' },
    outdir: 'dist/bin',
});

const result = buildExtension(config, { cepInstall });
console.log(`built ${result.package.releaseName} -> ${result.package.releaseDir}`);
