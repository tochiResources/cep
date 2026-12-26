import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { applyJsxbin } from './jsxbin/index.js';
import { buildManifest, defaultExtensions } from './manifest/manifest.js';
import { installModules } from './modules/install.js';
import { packageExtension } from './package/package.js';
import { resolveCepProject, toManifestExtensions } from './project/define.js';
import type { CepPanels } from './project/types.js';
import type {
    BuildExtensionOptions,
    BuildExtensionResult,
    CepConfig,
    PackageInfo,
} from './types/config.js';
import type { JsxbinCompiler } from './types/jsxbin.js';

export type { BuildExtensionOptions, BuildExtensionResult } from './types/config.js';

/** Split a semver-ish version into its numeric base and prerelease tag. */
export function splitVersion(version: string): { baseVersion: string; tag?: string } {
    const dash = version.indexOf('-');
    if (dash === -1) return { baseVersion: version };
    return { baseVersion: version.slice(0, dash), tag: version.slice(dash + 1) };
}

/**
 * Read `version`/`tag` from a `package.json`. The tag comes from a `tag` (or
 * `releaseTag`) field when present, otherwise from a `-` prerelease suffix.
 * Returns `undefined` when the file is missing or has no `version`.
 */
export function readPackageInfo(packageJson: string | URL): PackageInfo | undefined {
    const path = packageJson instanceof URL ? fileURLToPath(packageJson) : resolve(packageJson);
    if (!existsSync(path)) return undefined;
    const pkg = JSON.parse(readFileSync(path, 'utf8')) as {
        version?: unknown;
        tag?: unknown;
        releaseTag?: unknown;
        name?: unknown;
        homepage?: unknown;
        author?: unknown;
        license?: unknown;
    };
    if (typeof pkg.version !== 'string') return undefined;
    const { baseVersion, tag } = splitVersion(pkg.version);
    const explicit =
        typeof pkg.tag === 'string'
            ? pkg.tag
            : typeof pkg.releaseTag === 'string'
              ? pkg.releaseTag
              : undefined;
    const author =
        typeof pkg.author === 'string'
            ? pkg.author
            : pkg.author &&
                typeof pkg.author === 'object' &&
                typeof (pkg.author as { name?: unknown }).name === 'string'
              ? (pkg.author as { name: string }).name
              : undefined;
    return {
        version: pkg.version,
        baseVersion,
        tag: explicit ?? tag,
        name: typeof pkg.name === 'string' ? pkg.name : undefined,
        homepage: typeof pkg.homepage === 'string' ? pkg.homepage : undefined,
        author,
        license: typeof pkg.license === 'string' ? pkg.license : undefined,
    };
}

/**
 * Typed CEP config.
 *
 * A single object describing the extension (panels/hosts, JSXBIN, ZXP, paths) so
 * a project can be built and packaged without hand-threading flags. `buildExtension`
 * writes the manifest, packages, and applies JSXBIN — all injectable for tests.
 */

/** The default config for a CEP extension. */
export const DEFAULT_CEP_CONFIG: CepConfig = {
    bundleId: 'com.example.cep',
    bundleName: 'CepExtension',
    bundleVersion: '0.0.0',
    suffixVersion: false,
    host: { name: 'AEFT', version: '12.0', csxsVersion: '5.0' },
    panels: defaultExtensions(),
    jsxbin: 'off',
    zxp: { allowSkipTsa: true },
    paths: { dist: 'dist' },
    manifest: { generate: true },
    packageJson: true,
};

/** Merge a partial config over the defaults (deep for the nested objects). */
export function defineCepConfig(config: Partial<CepConfig> = {}): CepConfig {
    return {
        ...DEFAULT_CEP_CONFIG,
        ...config,
        host: { ...DEFAULT_CEP_CONFIG.host, ...config.host },
        paths: { ...DEFAULT_CEP_CONFIG.paths, ...config.paths },
        zxp: { ...DEFAULT_CEP_CONFIG.zxp, ...config.zxp },
        panels: config.panels ?? DEFAULT_CEP_CONFIG.panels,
    };
}

/** Load a config from a `.json` file or a JS/TS module (default export). */
export async function loadCepConfig(path: string): Promise<CepConfig> {
    const abs = resolve(path);
    if (!existsSync(abs)) {
        throw new Error(`config: file not found: ${abs}`);
    }
    if (abs.endsWith('.json')) {
        return defineCepConfig(JSON.parse(readFileSync(abs, 'utf8')) as Partial<CepConfig>);
    }
    const moduleName = pathToFileURL(abs).href;
    const mod = (await import(moduleName)) as {
        default?: Partial<CepConfig>;
        config?: Partial<CepConfig>;
    };
    return defineCepConfig(mod.default ?? mod.config ?? {});
}

/**
 * Build a packaged extension from a typed config: emit the manifest, then package
 * (which applies JSXBIN to the release copy and signs the ZXP when possible).
 */
export function buildExtension(
    config: Partial<CepConfig> & { panelConfigs?: CepPanels } = {},
    options: BuildExtensionOptions = {}
): BuildExtensionResult {
    const resolvedConfig = defineCepConfig(config);
    const root = options.root ?? process.cwd();
    const distDir = resolve(root, resolvedConfig.paths.dist);
    const outRoot = resolvedConfig.paths.outRoot
        ? resolve(root, resolvedConfig.paths.outRoot)
        : resolve(root, 'extensions');

    // Resolve bundle fields from the config, falling back to the `package.json`.
    const resolved = resolveCepProject(
        {
            bundleId: config.bundleId,
            bundleName: config.bundleName,
            bundleVersion: config.bundleVersion,
            tag: config.tag,
            packageJson: config.packageJson ?? resolvedConfig.packageJson,
        },
        root
    );
    const bundleId = resolved.bundleId;
    const bundleVersion = resolved.bundleVersion;
    const bundleName = resolved.bundleName;
    const tag = resolved.tag;
    if (!bundleId) {
        throw new Error(
            'cep-build: bundleId is required (set it in the config or provide a package.json with a "name")'
        );
    }
    if (!bundleVersion) {
        throw new Error(
            'cep-build: bundleVersion is required (set it in the config or provide a package.json with a "version")'
        );
    }
    if (!bundleName) throw new Error('cep-build: bundleName is required');

    const panels =
        config.panelConfigs && config.panelConfigs.length > 0
            ? toManifestExtensions(bundleId, config.panelConfigs)
            : (resolvedConfig.panels ?? defaultExtensions());

    const effectiveConfig: CepConfig = {
        ...resolvedConfig,
        bundleId,
        bundleName,
        bundleVersion,
        tag,
        panels,
    };

    const manifestPath = join(distDir, 'CSXS', 'manifest.xml');
    const generateManifest = effectiveConfig.manifest?.generate ?? true;
    if (generateManifest && options.writeManifest !== false) {
        const manifest = buildManifest({
            bundleId,
            bundleVersion,
            bundleName,
            csxsVersion: effectiveConfig.host.csxsVersion,
            hostName: effectiveConfig.host.name,
            hostVersion: effectiveConfig.host.version,
            extensions: panels,
        });
        mkdirSync(dirname(manifestPath), { recursive: true });
        writeFileSync(manifestPath, manifest);
    }

    // Install panel Node modules into the dist before packaging.
    if (effectiveConfig.modules && effectiveConfig.modules.length > 0) {
        installModules({
            source: resolve(root, effectiveConfig.paths.nodeModules ?? 'node_modules'),
            target: join(distDir, 'node_modules'),
            modules: effectiveConfig.modules,
        });
    }

    const result = packageExtension({
        distDir,
        outRoot,
        bundleName,
        bundleId,
        version: bundleVersion,
        tag,
        suffixVersion: effectiveConfig.suffixVersion,
        jsxbin: { mode: effectiveConfig.jsxbin, compiler: options.jsxbinCompiler },
        zxp: effectiveConfig.zxp,
        zxpExec: options.zxpExec,
        cepInstall: options.cepInstall,
        cepExtensionsDir: options.cepExtensionsDir,
    });

    return {
        config: effectiveConfig,
        manifestPath,
        package: result,
        packageInfo: resolved.packageInfo,
    };
}

/** Apply JSXBIN to an already-built `dist` directory (standalone helper). */
export function compileDistJsxbin(
    distDir: string,
    mode: CepConfig['jsxbin'],
    compiler?: JsxbinCompiler
): ReturnType<typeof applyJsxbin> {
    return applyJsxbin({ mode, dir: resolve(distDir), compiler });
}
