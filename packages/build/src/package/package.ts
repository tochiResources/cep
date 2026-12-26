import { copyFileSync, cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

import AdmZip from 'adm-zip';

import { resolveWritableExtensionsDir } from '../dev/paths.js';
import { applyJsxbin } from '../jsxbin/index.js';
import type { PackageExtensionOptions, PackageResult } from '../types/package.js';
import { signZxpFile } from './zxp.js';

/**
 * Copy a built extension tree into the local Adobe CEP `extensions` folder so
 * After Effects loads it without a `.zxp` install. Used by {@link packageExtension}
 * (the release copy) and by the dev loop (the live `dist`).
 */
export function installCepExtension(options: {
    /** Source tree to install (a built `dist` or a release directory). */
    sourceDir: string;
    /** Bundle id (the folder name under `extensions/`). */
    bundleId?: string;
    /** Override the CEP `extensions` folder (defaults to the per-user folder). */
    extensionsDir?: string;
}): string {
    const source = resolve(options.sourceDir);
    if (!existsSync(source)) {
        throw new Error(`package: source directory not found: ${source}`);
    }
    const bundleId = options.bundleId ?? 'com.example.cep';
    const extensionsDir = resolve(options.extensionsDir ?? resolveWritableExtensionsDir());
    const target = join(extensionsDir, bundleId);
    mkdirSync(extensionsDir, { recursive: true });
    rmSync(target, { recursive: true, force: true });
    cpSync(source, target, { recursive: true });
    return target;
}

/**
 * Package a built CEP extension.
 *
 * Produces, under `<outRoot>/<bundleName>/`:
 * - `<releaseName>/` — the unpacked extension (copied from `distDir`);
 * - `<releaseName>.zip` — the same tree zipped;
 * - `<releaseName>.zxp` — signed via `ZXPSignCmd` when available (optionally with
 *   a generated self-signed cert and TSA, with `allowSkipTsa` fallback), else a
 *   copy of the zip (CEP requires a signature to install outside debug mode).
 *
 * JSXBIN compilation runs on the **release copy**, so `dist` keeps the readable
 * `.jsx` for development while the shipped manifest points at `.jsxbin`.
 */
export function packageExtension(options: PackageExtensionOptions): PackageResult {
    const distDir = resolve(options.distDir);
    if (!existsSync(distDir)) {
        throw new Error(`package: dist directory not found: ${distDir}`);
    }

    const bundleName = options.bundleName ?? 'CepExtension';
    const bundleId = options.bundleId ?? 'com.example.cep';
    const version = options.version ?? '0.0.0';
    const releaseName = options.suffixVersion
        ? `${bundleId}-${version}${options.tag ? `-${options.tag}` : ''}`
        : bundleId;
    const outRoot = resolve(options.outRoot ?? join(process.cwd(), 'extensions'));
    const outDir = join(outRoot, bundleName);
    const releaseDir = join(outDir, releaseName);

    // 1. Unpacked release directory.
    rmSync(releaseDir, { recursive: true, force: true });
    mkdirSync(releaseDir, { recursive: true });
    cpSync(distDir, releaseDir, { recursive: true });
    // Never ship a dev-only remote-debug file.
    rmSync(join(releaseDir, '.debug'), { force: true });

    // 2. Optional JSXBIN compilation of the release copy.
    const jsxbin = applyJsxbin({
        mode: options.jsxbin?.mode ?? 'off',
        dir: releaseDir,
        binary: options.jsxbin?.binary,
        compiler: options.jsxbin?.compiler,
    });

    // 3. Zip.
    const zipPath = join(outDir, `${releaseName}.zip`);
    rmSync(zipPath, { force: true });
    const zip = new AdmZip();
    zip.addLocalFolder(releaseDir);
    zip.writeZip(zipPath);

    // 4. ZXP (signed when a signer is available, else a zip copy).
    const zxpPath = join(outDir, `${releaseName}.zxp`);
    rmSync(zxpPath, { force: true });
    const signing = signZxpFile({
        source: releaseDir,
        target: zxpPath,
        exec: options.zxpExec,
        signCmd: options.zxp?.signCmd ?? options.zxpSignCmd,
        cert: options.zxp?.cert ?? options.zxpCert,
        password: options.zxp?.password ?? options.zxpPassword,
        tsa: options.zxp?.tsa,
        allowSkipTsa: options.zxp?.allowSkipTsa,
        generateCert: options.zxp?.generateCert,
        certDetails: options.zxp?.certDetails,
        bundled: options.zxp?.bundled,
    });
    if (!signing.signed) {
        rmSync(zxpPath, { force: true });
        copyFileSync(zipPath, zxpPath);
    }

    // 5. Install into the local Adobe CEP `extensions` folder (opt-in) so After
    //    Effects picks it up without a `.zxp` install.
    let cepPath: string | undefined;
    if (options.cepInstall ?? false) {
        cepPath = installCepExtension({
            sourceDir: releaseDir,
            bundleId,
            extensionsDir: options.cepExtensionsDir,
        });
    }

    return {
        releaseName,
        releaseDir,
        zipPath,
        zxpPath,
        signed: signing.signed,
        signing,
        jsxbin,
        cepPath,
    };
}
