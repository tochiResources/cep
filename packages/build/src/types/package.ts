/** Extension packaging types. */

import type { JsxbinCompiler, JsxbinMode, JsxbinResult } from './jsxbin.js';
import type { ZxpExec, ZxpSigningOptions, ZxpSignResult } from './zxp.js';

/** JSXBIN configuration for a package run. */
export interface PackageJsxbinOptions {
    /** Compilation mode (default `off`). */
    mode?: JsxbinMode;
    /** Path to the `jsxbin` CLI (falls back to `JSXBIN_BIN`). */
    binary?: string;
    /** Injectable compiler (tests). */
    compiler?: JsxbinCompiler;
}

export interface PackageExtensionOptions {
    /** Directory holding the built extension files (manifest + panel + JSX). */
    distDir: string;
    /** Output root; the release lands in `<outRoot>/<bundleName>/<releaseName>/`. */
    outRoot?: string;
    /** Human-readable bundle name (default `CepExtension`). */
    bundleName?: string;
    /** Bundle id (default `com.example.cep`). */
    bundleId?: string;
    /** Version (default `0.0.0`). */
    version?: string;
    /** Optional prerelease tag, e.g. `beta` → `com.example.cep-0.1.0-beta`. */
    tag?: string;
    /**
     * Append `-<version>[-<tag>]` to the release name (default `false`). When
     * `false`, the release is named after the bundle id alone
     * (`com.example.cep`).
     */
    suffixVersion?: boolean;
    /** JSXBIN compilation applied to `distDir` before zipping. */
    jsxbin?: PackageJsxbinOptions;
    /** ZXP signing; falls back to an unsigned zip copy when unavailable. */
    zxp?: ZxpSigningOptions;
    /** Injectable signing command runner (tests). */
    zxpExec?: ZxpExec;
    /** Path to `ZXPSignCmd` (legacy shorthand for `zxp.signCmd`). */
    zxpSignCmd?: string;
    /** Certificate path (legacy shorthand for `zxp.cert`). */
    zxpCert?: string;
    /** Certificate password (legacy shorthand for `zxp.password`). */
    zxpPassword?: string;
    /**
     * Copy the built extension into the local Adobe CEP `extensions` folder so
     * After Effects loads it without a `.zxp` install (default `true`).
     */
    cepInstall?: boolean;
    /** Override the CEP `extensions` folder (defaults to the per-user folder). */
    cepExtensionsDir?: string;
}

export interface PackageResult {
    /** The release name, e.g. `com.example.cep` (or `…-0.1.0-beta` when suffixing). */
    releaseName: string;
    /** Unpacked extension directory. */
    releaseDir: string;
    /** `.zip` archive of the release directory. */
    zipPath: string;
    /** `.zxp` (signed when a signer was supplied, else a zip copy). */
    zxpPath: string;
    /** Whether the `.zxp` was actually signed. */
    signed: boolean;
    /** Signing outcome details. */
    signing: ZxpSignResult;
    /** JSXBIN outcome. */
    jsxbin: JsxbinResult;
    /** CEP `extensions/<bundleId>` install path, when installed. */
    cepPath?: string;
}
