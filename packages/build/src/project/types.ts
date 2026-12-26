/**
 * Project (extension) config types.
 *
 * The config system describes a CEP extension with a single `cep.config.*` file
 * (panels/events inline by default) plus optional `cep.panel.config.*` /
 * `cep.event.config.*`. `defineCEP` composes them into a {@link CepProjectConfig}
 * that is also a valid build {@link CepConfig}.
 */

import type {
    CepConfig,
    CepPackageJsonConfig,
    ManifestExtension,
    ManifestExtensionType,
    ManifestLifecycle,
} from '../types/index.js';

/**
 * A panel definition, resolved to a manifest extension by `defineCEP`.
 *
 * `id`, `title`, `type`, `main` are required; `size` is required except for
 * `Custom` (headless) panels.
 */
interface CepPanelConfigBase {
    /** Short id, unique within the extension (becomes `<bundleId>.<id>`). */
    id: string;
    /** Panel menu/title label. */
    title: string;
    /** `MainPath` (panel HTML). */
    main: string;
    /** Menu label (default: `title` for `Panel` panels, omitted otherwise). */
    menu?: string;
    /** `ScriptPath` (ExtendScript entry); default `./bin/index.jsx`. */
    script?: string;
    /** Lifecycle overrides (auto-visibility + start events). */
    lifecycle?: ManifestLifecycle;
}

/** A panel definition. `size` is optional for `Custom` panels, required otherwise. */
export type CepPanelConfig =
    | (CepPanelConfigBase & { type: 'Custom'; size?: { width: number; height: number } })
    | (CepPanelConfigBase & {
          type: Exclude<ManifestExtensionType, 'Custom'>;
          size: { width: number; height: number };
      });

/** The declared panels of an extension. */
export type CepPanels = readonly CepPanelConfig[];

/**
 * A custom host→panel event. The payload type rides on the phantom `payload`
 * field so it can be inferred where the descriptor is used, and extracted from
 * source by `cep-config types`.
 */
export interface CepEventConfig<TPayload = unknown> {
    /** Human-readable description (emitted as JSDoc by `cep-config types`). */
    description?: string;
    /** Phantom payload type — never present at runtime. */
    readonly payload?: TPayload;
}

/** A map of custom event name → payload type. */
export type CepEventMap = Record<string, unknown>;

/**
 * The input accepted by `defineCEP`. `bundleId` and `bundleVersion` are required
 * unless `packageJson` is enabled, in which case they are resolved from the
 * `package.json` (`name` → `bundleId`, `version` → `bundleVersion`/`tag`); an
 * explicitly provided value always overrides the `package.json`.
 */
export type CepProjectInput = CepProjectCommon &
    (
        | { bundleId: string; bundleVersion: string; bundleName?: string; packageJson?: false }
        | { packageJson: true | CepPackageJsonConfig }
    );

type CepProjectCommon = Partial<
    Omit<CepConfig, 'panels' | 'bundleId' | 'bundleName' | 'bundleVersion' | 'packageJson'>
> & {
    /** Extension bundle id (required unless `packageJson` is enabled). */
    bundleId?: string;
    /** Bundle name (defaults to `bundleId`). */
    bundleName?: string;
    /** Bundle version (required unless `packageJson` is enabled). */
    bundleVersion?: string;
    /** Panel definitions (mapped to manifest extensions). */
    panels?: CepPanels;
    /** Custom host→panel events. */
    events?: CepEventMap;
    /** Read `name`/`version`/… from a `package.json` (default: root). */
    packageJson?: boolean | CepPackageJsonConfig;
};

/** A resolved extension config (also a valid build `CepConfig`). */
export interface CepProjectConfig
    extends Omit<CepConfig, 'panels' | 'bundleId' | 'bundleName' | 'bundleVersion'> {
    /** Resolved bundle id (from `package.json` `name` when omitted). */
    bundleId?: string;
    /** Resolved bundle name (defaults to `bundleId`). */
    bundleName?: string;
    /** Resolved bundle version (from `package.json` when `packageJson` is enabled). */
    bundleVersion?: string;
    /** The high-level panel definitions. */
    panelConfigs: CepPanels;
    /** The manifest extensions derived from `panelConfigs`. */
    panels: readonly ManifestExtension[];
    /** The declared custom events. */
    events: CepEventMap;
}

/** Re-exported for convenience. */
export type { CepPackageJsonConfig };
