/**
 * SDK → build-toolkit bridge.
 *
 * Re-exports the `@tochii/cep-build` API (ExtendScript bundling, CEP
 * manifest emission, CSS pipeline, JSXBIN, packaging/signing, release) so
 * consumers can drive builds through the SDK.
 */

export { copyAssets, copyZipAssets } from '@tochii/cep-build/assets';
export { cepCompat, patchCepCompatCode } from '@tochii/cep-build/compat';
export {
    buildExtension,
    compileDistJsxbin,
    DEFAULT_CEP_CONFIG,
    defineCepConfig,
    loadCepConfig,
    readPackageInfo,
    splitVersion,
} from '@tochii/cep-build/config';
export { cepCss, loadThemeTokens, parseCustomProperties } from '@tochii/cep-build/css';
export {
    buildDebugXml,
    DEFAULT_DEBUG_PORT,
    linkExtension,
    removeDebugFile,
    resolveExtensionsDir,
    unlinkExtension,
    writeDebugFile,
    writeDevRedirect,
} from '@tochii/cep-build/dev';
export {
    buildJsx,
    lintEs3Files,
    lintEs3Source,
    resolveIncludes,
    watchJsx,
} from '@tochii/cep-build/jsx';
export {
    applyJsxbin,
    createBinaryCompiler,
    defaultJsxbinBinary,
    resolveJsxbinCompiler,
    rewriteManifestScriptPaths,
} from '@tochii/cep-build/jsxbin';
export { buildManifest, defaultExtensions, headlessExtension } from '@tochii/cep-build/manifest';
export { installModules, moduleDir, resolveModuleClosure } from '@tochii/cep-build/modules';
export { packageExtension } from '@tochii/cep-build/package';
export { buildRelease, sha256File } from '@tochii/cep-build/release';
export type {
    BuildExtensionOptions,
    BuildExtensionResult,
    BuildJsxOptions,
    CepCompatOptions,
    CepCompatPlugin,
    CepConfig,
    CepCssOptions,
    CepHostConfig,
    CepPaths,
    CopyAssetsOptions,
    CopyAssetsResult,
    CopyZipAssetsOptions,
    CopyZipAssetsResult,
    DebugFileOptions,
    DebugFileResult,
    DevRedirectOptions,
    DevRedirectResult,
    DevScope,
    Es3Diagnostic,
    ExtensionsDirOptions,
    InstallModulesOptions,
    InstallModulesResult,
    JsxbinCompiler,
    JsxbinMode,
    JsxbinOptions,
    JsxbinResult,
    JsxEntryPoints,
    JsxWatch,
    LinkExtensionOptions,
    LinkResult,
    ManifestExtension,
    ManifestOptions,
    PackageExtensionOptions,
    PackageInfo,
    PackageJsxbinOptions,
    PackageResult,
    ReleaseChecksum,
    ReleaseOptions,
    ReleaseResult,
    ResolveIncludesOptions,
    ZipAssetEntry,
    ZxpCertDetails,
    ZxpExec,
    ZxpSigningOptions,
    ZxpSignResult,
    ZxpTsa,
} from '@tochii/cep-build/types';
