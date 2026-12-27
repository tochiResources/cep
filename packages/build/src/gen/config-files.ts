/**
 * Shared discovery of the `cep.*.config` files.
 *
 * The config system reads three files from a project directory:
 * `cep.config.*` (the extension), `cep.panel.config.*` (panels) and
 * `cep.event.config.*` (custom events). Any of `.ts/.mts/.cts/.js/.mjs/.cjs/.json`
 * is accepted; the first that exists wins.
 */

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** The base file names (without extension) of each config file. */
export const CONFIG_FILES = {
    /** Extension config (`defineCEP`). */
    project: 'cep.config',
    /** Panel config (`defineCEPPanel`/`defineCEPPanels`). */
    panel: 'cep.panel.config',
    /** Custom event config (`defineCEPEvent`/`defineCEPEvents`). */
    event: 'cep.event.config',
} as const;

/** Accepted config file extensions, in resolution order. */
export const CONFIG_EXTENSIONS = ['ts', 'mts', 'cts', 'js', 'mjs', 'cjs', 'json'] as const;

/** Find the first existing `<dir>/<baseName>.<ext>` config file, or `undefined`. */
export function findConfigFile(dir: string, baseName: string): string | undefined {
    for (const ext of CONFIG_EXTENSIONS) {
        const candidate = join(dir, `${baseName}.${ext}`);
        if (existsSync(candidate)) return candidate;
    }
    return undefined;
}

/**
 * Read a config file as module source for the extractors. A `.json` config is
 * wrapped as the module it stands for: the project config as
 * `export default defineCEP(<json>)`, a panel/event config as `export default <json>`.
 */
export function readConfigSource(file: string, kind: keyof typeof CONFIG_FILES): string {
    const text = readFileSync(file, 'utf8');
    if (!file.endsWith('.json')) return text;
    return kind === 'project' ? `export default defineCEP(${text});` : `export default ${text};`;
}
