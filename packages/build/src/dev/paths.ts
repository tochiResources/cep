import { mkdirSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

import type { ExtensionsDirOptions } from '../types/dev.js';

/**
 * Resolve the Adobe CEP `extensions` folder for a platform + scope.
 *
 * `local` is the per-user folder (where unsigned dev extensions load with
 * `PlayerDebugMode`); `global` is the all-users folder.
 */
export function resolveExtensionsDir(options: ExtensionsDirOptions = {}): string {
    const platform = options.platform ?? process.platform;
    const scope = options.scope ?? 'local';
    const env = options.env ?? process.env;
    const home = options.home ?? homedir();

    if (platform === 'win32') {
        if (scope === 'global') {
            const programFiles =
                env['ProgramFiles(x86)'] ?? env.ProgramFiles ?? 'C:/Program Files (x86)';
            return join(programFiles, 'Common Files', 'Adobe', 'CEP', 'extensions');
        }
        const appData = env.APPDATA ?? join(home, 'AppData', 'Roaming');
        return join(appData, 'Adobe', 'CEP', 'extensions');
    }

    if (scope === 'global') {
        return '/Library/Application Support/Adobe/CEP/extensions';
    }
    if (platform === 'darwin') {
        return join(home, 'Library', 'Application Support', 'Adobe', 'CEP', 'extensions');
    }
    return join(home, '.adobe', 'CEP', 'extensions');
}

/** True when `dir` exists and a file/dir can actually be created inside it. */
export function isDirWritable(dir: string): boolean {
    const probe = join(dir, `.cep-write-${process.pid}`);
    try {
        mkdirSync(probe);
        rmSync(probe, { recursive: true, force: true });
        return true;
    } catch {
        return false;
    }
}

/**
 * The CEP `extensions` folder to install into: the all-users (global) folder when
 * it is writable (e.g. an elevated shell), otherwise the per-user (local) folder.
 * On Windows the global folder lives under `Program Files (x86)` and is normally
 * read-only, so this almost always resolves to the per-user folder.
 */
export function resolveWritableExtensionsDir(options: ExtensionsDirOptions = {}): string {
    const global = resolveExtensionsDir({ ...options, scope: 'global' });
    if (isDirWritable(global)) return global;
    return resolveExtensionsDir({ ...options, scope: 'local' });
}
