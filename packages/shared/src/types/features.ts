/** Panel feature-detection types. */

/**
 * The environment the feature probes run against. In the panel this is
 * `globalThis`; tests inject a partial object to simulate an old Chromium.
 */
export interface FeatureScope {
    navigator?: { userAgent?: string };
    document?: Document;
    CSS?: { supports?(condition: string, value?: string): boolean };
    requestAnimationFrame?: (callback: (time: number) => void) => number;
    cancelAnimationFrame?: (handle: number) => void;
    fetch?: unknown;
    matchMedia?: (query: string) => MediaQueryList;
    [key: string]: unknown;
}

/** The resolved feature flags for the running panel. */
export interface FeatureFlags {
    /** Detected Chromium version, or `0` when unknown. */
    chrome: number;
    /** Whether the Chromium version could be detected. */
    chromeKnown: boolean;
    /** Whether the browser meets the CEP Chromium floor. */
    atFloor: boolean;
    /** Whether the panel can run (all required features present). */
    supported: boolean;
    /** Required capabilities that are missing (fatal). */
    missing: string[];
    /** Per-CSS-capability support. */
    css: Record<string, boolean>;
    /** Per-JS-capability support. */
    js: Record<string, boolean>;
}
