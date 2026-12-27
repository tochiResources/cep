/**
 * `defineCEP` and friends: typed constructors for the config files, plus the
 * `package.json` resolution used by the build.
 *
 * These are pure, side-effect-free helpers so the config files stay declarative
 * and the compiler (and the `cep-config types` codegen) can see the shapes.
 */

import { resolve } from 'node:path';

import { z } from 'zod';

import { DEFAULT_CEP_CONFIG, readPackageInfo } from '../config.js';
import { defaultExtensions } from '../manifest/manifest.js';
import { cepProjectSchema } from '../schema/project.js';
import type { PackageInfo } from '../types/config.js';
import type { ManifestExtension } from '../types/index.js';
import type {
    CepEventConfig,
    CepEventMap,
    CepPackageJsonConfig,
    CepPanelConfig,
    CepPanels,
    CepProjectConfig,
    CepProjectInput,
} from './types.js';

/** Declare a single panel (optional — panels can be plain objects). */
export function defineCEPPanel(config: CepPanelConfig): CepPanelConfig {
    return config;
}

/** Declare the panels of an extension. */
export function defineCEPPanels(panels: CepPanels): CepPanels {
    return panels;
}

/**
 * Declare a custom host→panel event. Returns the phantom payload type so the
 * event map is directly usable as `PanelClientOptions.customEvents`.
 */
export function defineCEPEvent<TPayload = unknown>(
    config: CepEventConfig<TPayload> = {}
): TPayload {
    return undefined as unknown as TPayload;
}

/** Declare the custom events of an extension. */
export function defineCEPEvents<TEvents extends CepEventMap>(events: TEvents): TEvents {
    return events;
}

/** Map high-level panel definitions to manifest extensions. */
export function toManifestExtensions(bundleId: string, panels: CepPanels): ManifestExtension[] {
    return panels.map(panel => ({
        id: `${bundleId}.${panel.id}`,
        mainPath: panel.main,
        scriptPath: panel.script ?? './bin/index.jsx',
        type: panel.type,
        menu: panel.menu ?? (panel.type === 'Panel' ? panel.title : undefined),
        // `Custom` panels still emit hidden geometry in the manifest (explicit
        // size, or the manifest emitter's default).
        size: panel.size,
        lifecycle: panel.lifecycle,
    }));
}

/** Slugify a `package.json` name into a bundle id (strips the npm scope prefix). */
export function slugifyBundleId(name: string): string {
    const unscoped =
        name.startsWith('@') && name.includes('/') ? name.slice(name.indexOf('/') + 1) : name;
    return (
        unscoped
            .toLowerCase()
            .replace(/[^a-z0-9.-]+/g, '-')
            .replace(/^-+|-+$/g, '') || 'com.example.cep'
    );
}

/** The resolved extension fields (explicit config always wins over `package.json`). */
export interface ResolvedCepProject {
    bundleId?: string;
    bundleName?: string;
    bundleVersion?: string;
    tag?: string;
    packageInfo?: PackageInfo;
    packageJsonEnabled: boolean;
}

/**
 * Resolve `bundleId`/`bundleName`/`bundleVersion`/`tag` from the config, falling
 * back to the `package.json` when `packageJson` is enabled. Explicit config
 * values override the `package.json`.
 */
export function resolveCepProject(
    config: {
        bundleId?: string;
        bundleName?: string;
        bundleVersion?: string;
        tag?: string;
        packageJson?: boolean | CepPackageJsonConfig;
    },
    root: string
): ResolvedCepProject {
    const packageJson = config.packageJson;
    const packageJsonEnabled =
        packageJson === true || (typeof packageJson === 'object' && packageJson.enabled !== false);
    const packageJsonPath =
        typeof packageJson === 'object' && packageJson.path ? packageJson.path : 'package.json';
    const info = packageJsonEnabled ? readPackageInfo(resolve(root, packageJsonPath)) : undefined;

    const bundleId = config.bundleId ?? (info?.name ? slugifyBundleId(info.name) : undefined);
    const bundleVersion = config.bundleVersion ?? info?.baseVersion;
    const bundleName = config.bundleName ?? bundleId;
    const tag = config.tag ?? info?.tag;
    return { bundleId, bundleName, bundleVersion, tag, packageInfo: info, packageJsonEnabled };
}

/**
 * Validate a `cep.config.*` input against the config schema, so a typo (an
 * unknown panel `type`, a missing `size`, a wrong `jsxbin` mode) fails at load
 * with every problem listed, instead of producing a broken manifest. The input
 * itself is used as is: validation never fills in or strips values.
 */
export function assertCepProjectInput(input: unknown): void {
    const result = cepProjectSchema.safeParse(input);
    if (!result.success) {
        throw new Error(`cep.config: invalid config\n${z.prettifyError(result.error)}`);
    }
}

/**
 * Define a CEP extension. Composes the extension settings, panels and events
 * into a config usable by `buildExtension`/`buildRelease` and the panel client.
 *
 * `bundleId`/`bundleVersion` are left unset when omitted (and `packageJson` is
 * enabled); the build resolves them from the `package.json`.
 */
export function defineCEP(input: CepProjectInput): CepProjectConfig {
    assertCepProjectInput(input);
    const { panels: panelConfigs, events, bundleId, bundleName, bundleVersion, ...rest } = input;
    const panels = panelConfigs
        ? bundleId
            ? toManifestExtensions(bundleId, panelConfigs)
            : []
        : defaultExtensions();

    return {
        ...DEFAULT_CEP_CONFIG,
        ...rest,
        bundleId,
        bundleName,
        bundleVersion,
        host: { ...DEFAULT_CEP_CONFIG.host, ...rest.host },
        paths: { ...DEFAULT_CEP_CONFIG.paths, ...rest.paths },
        zxp: { ...DEFAULT_CEP_CONFIG.zxp, ...rest.zxp },
        panelConfigs: panelConfigs ?? [],
        panels,
        events: events ?? {},
    };
}
