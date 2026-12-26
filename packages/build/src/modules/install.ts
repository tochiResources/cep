import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';

import type { InstallModulesOptions, InstallModulesResult } from '../types/modules.js';

/**
 * Install panel Node modules.
 *
 * The CEP panel Node layer can `require()` modules at runtime, but they must be
 * present in the extension's `node_modules` (the panel is not bundled with a
 * resolver). This copies a curated set of modules — plus their transitive
 * `dependencies` — from the workspace `node_modules` into `<dist>/node_modules`,
 * skipping nested `node_modules` (packages are flattened/deduped).
 */

/** The on-disk directory of a (possibly scoped) package name. */
export function moduleDir(root: string, name: string): string {
    return join(root, ...name.split('/'));
}

function readDependencies(source: string, name: string): string[] {
    const pkgPath = join(moduleDir(source, name), 'package.json');
    if (!existsSync(pkgPath)) return [];
    try {
        const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as {
            dependencies?: Record<string, string>;
        };
        return Object.keys(pkg.dependencies ?? {});
    } catch {
        return [];
    }
}

/** Resolve the module closure (roots + transitive deps) in dependency order. */
export function resolveModuleClosure(
    source: string,
    modules: readonly string[],
    followDependencies = true
): string[] {
    const seen = new Set<string>();
    const order: string[] = [];

    const visit = (name: string): void => {
        if (seen.has(name)) return;
        seen.add(name);
        if (followDependencies) {
            for (const dependency of readDependencies(source, name)) visit(dependency);
        }
        order.push(name);
    };

    for (const name of modules) visit(name);
    return order;
}

/** Copy a package into the target, skipping any nested `node_modules`. */
function copyPackage(source: string, target: string, name: string): void {
    const from = moduleDir(source, name);
    const to = moduleDir(target, name);
    rmSync(to, { recursive: true, force: true });
    mkdirSync(dirname(to), { recursive: true });
    cpSync(from, to, {
        recursive: true,
        filter: src => {
            const rel = relative(from, src);
            return rel === '' || !rel.split(sep).includes('node_modules');
        },
    });
}

/** Install the requested modules (+ transitive deps) into `target`. */
export function installModules(options: InstallModulesOptions): InstallModulesResult {
    const followDependencies = options.dependencies !== false;
    const order = resolveModuleClosure(options.source, options.modules, followDependencies);

    const copied: string[] = [];
    const missing: string[] = [];
    for (const name of order) {
        if (!existsSync(moduleDir(options.source, name))) {
            missing.push(name);
            continue;
        }
        copyPackage(options.source, options.target, name);
        copied.push(name);
    }

    const installed = options.modules.filter(name => copied.includes(name));
    return { target: options.target, installed, copied, missing };
}
