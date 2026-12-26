import { writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

import { copyZipAssets } from '../assets/zip.js';
import { buildExtension } from '../config.js';
import type { CepConfig } from '../types/config.js';
import type { ReleaseChecksum, ReleaseOptions, ReleaseResult } from '../types/release.js';
import { sha256File } from './checksum.js';

/**
 * Release orchestration.
 *
 * Packages the extension, writes a `checksums.txt` for the `.zip`/`.zxp`, and
 * builds a combined delivery zip (artifacts + checksums + sidecar assets) that a
 * tagged CI release can upload.
 */
export function buildRelease(options: ReleaseOptions = {}): ReleaseResult {
    const root = options.root ?? process.cwd();
    const config: Partial<CepConfig> = {
        ...options.config,
        bundleVersion: options.version ?? options.config?.bundleVersion,
        tag: options.tag ?? options.config?.tag,
        suffixVersion: options.suffixVersion ?? options.config?.suffixVersion,
        jsxbin: options.jsxbin ?? options.config?.jsxbin,
        zxp: { ...options.config?.zxp, ...options.zxp },
    };

    const built = buildExtension(config, {
        root,
        jsxbinCompiler: options.jsxbinCompiler,
        zxpExec: options.zxpExec,
        cepInstall: options.cepInstall,
        cepExtensionsDir: options.cepExtensionsDir,
    });
    const pkg = built.package;

    const checksums: ReleaseChecksum[] = [
        { file: pkg.zipPath, sha256: sha256File(pkg.zipPath) },
        { file: pkg.zxpPath, sha256: sha256File(pkg.zxpPath) },
    ];

    const outDir = dirname(pkg.zipPath);
    const checksumsPath = join(outDir, 'checksums.txt');
    writeFileSync(
        checksumsPath,
        `${checksums
            .map(entry => `${entry.sha256}  ${relative(outDir, entry.file).replace(/\\/g, '/')}`)
            .join('\n')}\n`
    );

    const releaseAssets = [...(options.releaseAssets ?? built.config.releaseAssets ?? [])];
    let releaseZipPath: string | undefined;
    if (options.createReleaseZip !== false) {
        releaseZipPath = join(outDir, `${pkg.releaseName}-release.zip`);
        copyZipAssets({
            zipPath: releaseZipPath,
            assets: [pkg.zxpPath, pkg.zipPath, checksumsPath, ...releaseAssets],
        });
    }

    return {
        config: built.config,
        package: pkg,
        checksums,
        checksumsPath,
        releaseZipPath,
        releaseAssets,
    };
}
