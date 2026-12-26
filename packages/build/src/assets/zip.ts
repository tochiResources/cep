import { existsSync, mkdirSync } from 'node:fs';
import { basename, dirname, relative, resolve } from 'node:path';

import AdmZip from 'adm-zip';

import type { CopyZipAssetsOptions, CopyZipAssetsResult, ZipAssetEntry } from '../types/assets.js';

/**
 * Bundle sidecar files into a delivery zip next to the `.zxp`.
 *
 * The zip is created if missing and updated in place otherwise, so a release can
 * ship the signed `.zxp` alongside e.g. a licence, readme and install notes.
 */
export function copyZipAssets(options: CopyZipAssetsOptions): CopyZipAssetsResult {
    const zipPath = resolve(options.zipPath);
    const zip = existsSync(zipPath) ? new AdmZip(zipPath) : new AdmZip();
    const baseDir = options.baseDir ? resolve(options.baseDir) : undefined;
    const added: string[] = [];

    for (const asset of options.assets) {
        const entry: ZipAssetEntry = typeof asset === 'string' ? { source: asset } : asset;
        const source = resolve(entry.source);
        if (!existsSync(source)) {
            throw new Error(`copyZipAssets: asset not found: ${source}`);
        }
        const target =
            entry.target ??
            (baseDir ? relative(baseDir, source).replace(/\\/g, '/') : basename(source));
        const folder = dirname(target);
        zip.addLocalFile(source, folder === '.' ? '' : folder, basename(target));
        added.push(target);
    }

    mkdirSync(dirname(zipPath), { recursive: true });
    zip.writeZip(zipPath);
    return { zipPath, added };
}
