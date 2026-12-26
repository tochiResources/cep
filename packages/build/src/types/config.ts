/** Typed CEP build/packaging config. */

import type { JsxbinCompiler, JsxbinMode } from './jsxbin.js';
import type { ManifestExtension } from './manifest.js';
import type { PackageResult } from './package.js';
import type { ZxpExec, ZxpSigningOptions } from './zxp.js';

/** Version/tag/metadata information read from a `package.json`. */
export interface PackageInfo {
    /** The full `version` field, e.g. `0.1.0-beta`. */
    version: string;
    /** The numeric base version, e.g. `0.1.0`. */
    baseVersion: string;
    /** The prerelease/tag (from a `-` suffix or a `tag`/`releaseTag` field). */
    tag?: string;
    /** The `name` field. */
    name?: string;
    /** The `homepage` field. */
    homepage?: string;
    /** The `author` field (string form). */
    author?: string;
    /** The `license` field. */
    license?: string;
}

/** Manifest generation options. */
export interface CepManifestConfig {
    /** Generate `CSXS/manifest.xml` (default `true`). */
    generate?: boolean;
}

/** Where the build reads version/name/homepage/author/license from. */
export interface CepPackageJsonConfig {
    /** Read metadata from a `package.json` (default `true`). */
    enabled?: boolean;
    /** Path to the `package.json`, relative to the build root (default `package.json`). */
    path?: string;
}

/** The CEP host application ids (the `<Host Name>` values). */
export const CEP_HOST_APPS = [
    'AEFT',
    'PPRO',
    'PHXS',
    'IDSN',
    'AUDT',
    'FLPR',
    'ILST',
    'LTRM',
    'PRLD',
    'KBRG',
    'RUSH',
    'DRWV',
    'MUSE',
    'CINE',
    'FBRG',
    'SPRK',
    'ANIM',
    'EAST',
] as const;
export type CepHostApp = (typeof CEP_HOST_APPS)[number];

/** Host + CSXS runtime the manifest targets. */
export interface CepHostConfig {
    /** Host application id (default `AEFT`). */
    name: CepHostApp | (string & {});
    /** Host version floor (default `12.0` = CC 2014). */
    version: string;
    /** CSXS runtime version (default `5.0`). */
    csxsVersion: string;
}

/** Directories the build operates on. */
export interface CepPaths {
    /** Built extension directory (default `dist`). */
    dist: string;
    /** Output root for packages (default `<root>/extensions`). */
    outRoot?: string;
    /** Source `node_modules` for `modules` (default `<root>/node_modules`). */
    nodeModules?: string;
}

/**
 * A single typed config for a CEP extension: panels/hosts, JSXBIN and ZXP
 * settings, and the build paths. Consumed by `buildExtension`/`buildRelease`.
 */
export interface CepConfig {
    /** Extension bundle id. */
    bundleId: string;
    /** Human-readable bundle name (also the output folder). */
    bundleName: string;
    /** Bundle version. */
    bundleVersion: string;
    /** Optional prerelease tag, e.g. `beta`. */
    tag?: string;
    /**
     * Append `-<bundleVersion>[-<tag>]` to the release name (default `false`).
     * When `false`, the release is named after the bundle id alone.
     */
    suffixVersion?: boolean;
    /** Host + CSXS runtime. */
    host: CepHostConfig;
    /** Manifest extensions (panels). */
    panels: readonly ManifestExtension[];
    /** JSXBIN compilation mode (default `off`). */
    jsxbin: JsxbinMode;
    /** ZXP signing config. */
    zxp: ZxpSigningOptions;
    /** Build paths. */
    paths: CepPaths;
    /** Manifest generation (default: generated). */
    manifest?: CepManifestConfig;
    /**
     * Read `version`/`tag`/`name`/`homepage`/`author`/`license` from a
     * `package.json` (default `true` → the root `package.json`). Pass `false` to
     * disable, or an object with `enabled`/`path`.
     */
    packageJson?: boolean | CepPackageJsonConfig;
    /** Panel Node modules to install into `<dist>/node_modules`. */
    modules?: readonly string[];
    /** Extra files to bundle into the release zip. */
    releaseAssets?: readonly string[];
}

/** Options for {@link buildExtension}. */
export interface BuildExtensionOptions {
    /** Root relative paths resolve against (default `cwd`). */
    root?: string;
    /** Injectable JSXBIN compiler (tests). */
    jsxbinCompiler?: JsxbinCompiler;
    /** Injectable signing command runner (tests). */
    zxpExec?: ZxpExec;
    /** Write `CSXS/manifest.xml` before packaging (default true). */
    writeManifest?: boolean;
    /**
     * Copy the built extension into the local Adobe CEP `extensions` folder so
     * After Effects loads it without a `.zxp` install (default `true`).
     */
    cepInstall?: boolean;
    /** Override the CEP `extensions` folder (tests). */
    cepExtensionsDir?: string;
}

/** The result of {@link buildExtension}. */
export interface BuildExtensionResult {
    config: CepConfig;
    manifestPath: string;
    package: PackageResult;
    /** The `package.json` metadata used (when `packageJson` is enabled). */
    packageInfo?: PackageInfo;
}
