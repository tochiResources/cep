/** Release orchestration types. */

import type { CepConfig } from './config.js';
import type { JsxbinCompiler } from './jsxbin.js';
import type { PackageResult } from './package.js';
import type { ZxpExec, ZxpSigningOptions } from './zxp.js';

/** A `sha256` checksum for a released file. */
export interface ReleaseChecksum {
    file: string;
    sha256: string;
}

export interface ReleaseOptions {
    /** Base config (merged over the defaults). */
    config?: Partial<CepConfig>;
    /** Root all relative paths resolve against (default `cwd`). */
    root?: string;
    /** Override the bundle version. */
    version?: string;
    /** Override the prerelease tag. */
    tag?: string;
    /** Append the version/tag to the release name (default `false`). */
    suffixVersion?: boolean;
    /** Override the JSXBIN mode. */
    jsxbin?: CepConfig['jsxbin'];
    /** Override the ZXP signing config. */
    zxp?: ZxpSigningOptions;
    /** Extra files to bundle into the release zip. */
    releaseAssets?: readonly string[];
    /** Injectable JSXBIN compiler (tests). */
    jsxbinCompiler?: JsxbinCompiler;
    /** Injectable signing command runner (tests). */
    zxpExec?: ZxpExec;
    /** Whether to build the combined release zip (default true). */
    createReleaseZip?: boolean;
    /** Copy the built extension into the CEP extensions folder (default true). */
    cepInstall?: boolean;
    /** Override the CEP extensions folder (tests). */
    cepExtensionsDir?: string;
    /** Clock (tests). */
    now?(): Date;
}

export interface ReleaseResult {
    config: CepConfig;
    package: PackageResult;
    /** Checksums for the `.zip`/`.zxp` (and the release zip). */
    checksums: ReleaseChecksum[];
    /** Path to the written `checksums.txt`. */
    checksumsPath: string;
    /** The combined delivery zip, when created. */
    releaseZipPath?: string;
    /** Sidecar assets bundled into the release zip. */
    releaseAssets: string[];
}
