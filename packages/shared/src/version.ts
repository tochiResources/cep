/**
 * SDK version, injected at build time from `package.json` so the version has a
 * single source of truth. Both bundlers define `__PACKAGE_VERSION__`:
 * `tsdown` (library) and `cep-jsx` (the ExtendScript host bundle). Outside a
 * build (e.g. an un-bundled unit test) it falls back to `0.0.0`.
 *
 * `JSX_VERSION` is the version the ExtendScript host publishes as `Cep.version`.
 */

declare const __PACKAGE_VERSION__: string | undefined;

export const SDK_VERSION = typeof __PACKAGE_VERSION__ === 'string' ? __PACKAGE_VERSION__ : '0.0.0';

/** The ExtendScript host script version (mirrors the SDK package version). */
export const JSX_VERSION = SDK_VERSION;
