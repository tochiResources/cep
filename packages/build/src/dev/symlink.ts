import { existsSync, lstatSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { resolve } from 'node:path';

import type { LinkExtensionOptions, LinkResult } from '../types/dev.js';
import { resolveWritableExtensionsDir } from './paths.js';

function lstatOrNull(path: string): ReturnType<typeof lstatSync> | null {
    try {
        return lstatSync(path);
    } catch {
        return null;
    }
}

function pathExists(path: string): boolean {
    return existsSync(path) || lstatOrNull(path) !== null;
}

/**
 * Link a built extension into the CEP `extensions` folder.
 *
 * Uses a Windows junction (no admin needed) or a directory symlink elsewhere, so
 * After Effects loads the live `dist` tree while you edit.
 */
export function linkExtension(options: LinkExtensionOptions): LinkResult {
    const target = resolve(options.distDir);
    if (!existsSync(target)) {
        throw new Error(`link: dist directory not found: ${target}`);
    }

    const extensionsDir = resolve(options.extensionsDir ?? resolveWritableExtensionsDir(options));
    mkdirSync(extensionsDir, { recursive: true });
    const linkPath = resolve(extensionsDir, options.bundleId);
    const force = options.force ?? true;
    const existed = pathExists(linkPath);

    if (existed) {
        if (!force) {
            throw new Error(`link: ${linkPath} already exists (pass force to replace)`);
        }
        // Remove only the link itself when it is a symlink/junction; never
        // recurse through it, or the target (`dist`) would be wiped.
        const existing = lstatOrNull(linkPath);
        if (existing?.isSymbolicLink()) {
            rmSync(linkPath, { force: true });
        } else {
            rmSync(linkPath, { recursive: true, force: true });
        }
    }

    // `junction` on Windows is a real directory reparse point that loads without
    // admin/Developer Mode (a plain `dir` symlink needs elevation). Other
    // platforms use a normal directory symlink.
    const type = (options.platform ?? process.platform) === 'win32' ? 'junction' : 'dir';
    symlinkSync(target, linkPath, type);
    return { linkPath, target, created: !existed, type };
}

/** Remove a previously created extension link. Returns whether anything was removed. */
export function unlinkExtension(options: LinkExtensionOptions): boolean {
    const extensionsDir = resolve(options.extensionsDir ?? resolveWritableExtensionsDir(options));
    const linkPath = resolve(extensionsDir, options.bundleId);
    const existing = lstatOrNull(linkPath);
    if (!existing) return false;
    if (existing.isSymbolicLink()) {
        rmSync(linkPath, { force: true });
    } else {
        rmSync(linkPath, { recursive: true, force: true });
    }
    return true;
}
