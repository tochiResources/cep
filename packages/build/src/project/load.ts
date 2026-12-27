/**
 * Loaders for the `cep.*.config` files.
 *
 * Each loader resolves the first existing `cep.<name>.config.<ext>` in a
 * directory and imports its default export (JSON files are parsed). The
 * `.ts/.js` files are imported through the runtime's module loader, so a project
 * that runs these under `tsx`/Vite gets full type-stripping.
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { DEFAULT_CEP_CONFIG } from '../config.js';
import { CONFIG_FILES, findConfigFile } from '../gen/config-files.js';
import { defineCEP, resolveCepProject, toManifestExtensions } from './define.js';
import type { CepEventMap, CepPanels, CepProjectConfig, CepProjectInput } from './types.js';

async function importConfig<T>(path: string): Promise<T | undefined> {
    if (path.endsWith('.json')) {
        return JSON.parse(readFileSync(path, 'utf8')) as T;
    }
    const mod = (await import(pathToFileURL(path).href)) as { default?: T };
    return mod.default;
}

/** Load the panel config (`cep.panel.config.*`) from `dir`. */
export async function loadCepPanelConfig(
    dir: string = process.cwd()
): Promise<CepPanels | undefined> {
    const file = findConfigFile(resolve(dir), CONFIG_FILES.panel);
    return file ? importConfig<CepPanels>(file) : undefined;
}

/** Load the event config (`cep.event.config.*`) from `dir`. */
export async function loadCepEventConfig(
    dir: string = process.cwd()
): Promise<CepEventMap | undefined> {
    const file = findConfigFile(resolve(dir), CONFIG_FILES.event);
    return file ? importConfig<CepEventMap>(file) : undefined;
}

/** Load the extension config (`cep.config.*`) from `dir`. */
export async function loadCepConfig(
    dir: string = process.cwd()
): Promise<CepProjectConfig | undefined> {
    const file = findConfigFile(resolve(dir), CONFIG_FILES.project);
    if (!file) return undefined;
    // A JSON config is the raw `defineCEP` input (a module's default export is
    // already its result), so it goes through `defineCEP` to be validated and resolved.
    if (file.endsWith('.json')) {
        return defineCEP(JSON.parse(readFileSync(file, 'utf8')) as CepProjectInput);
    }
    return importConfig<CepProjectConfig>(file);
}

/**
 * Load and merge the extension, panel and event configs from `dir`. Panel/event
 * configs are only used when the extension config does not already inline them.
 */
export async function resolveCepConfig(dir: string = process.cwd()): Promise<CepProjectConfig> {
    const [project, panels, events] = await Promise.all([
        loadCepConfig(dir),
        loadCepPanelConfig(dir),
        loadCepEventConfig(dir),
    ]);

    if (!project) {
        return defineCEP({
            bundleId: DEFAULT_CEP_CONFIG.bundleId,
            bundleName: DEFAULT_CEP_CONFIG.bundleName,
            bundleVersion: DEFAULT_CEP_CONFIG.bundleVersion,
            panels,
            events: events ?? {},
        });
    }

    const panelConfigs = project.panelConfigs?.length ? project.panelConfigs : (panels ?? []);
    const resolved = resolveCepProject(project, dir);
    const bundleId = resolved.bundleId;
    return {
        ...project,
        bundleId,
        bundleName: resolved.bundleName,
        bundleVersion: resolved.bundleVersion,
        tag: resolved.tag,
        panelConfigs,
        panels: bundleId ? toManifestExtensions(bundleId, panelConfigs) : [],
        events: { ...events, ...project.events },
    };
}
