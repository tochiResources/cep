/**
 * Panel runtime feature probes.
 *
 * The CEP panel runs on Chromium as old as 37. This module detects the Chromium
 * version, probes each capability in a caller-supplied dataset against the live
 * browser, and reports which required features are missing so the boot path can
 * fall back to a minimal non-React render. The dataset lives with the consumer
 * (e.g. `@tochii/aetoosb-core`).
 */

import type { FeatureFlags, FeatureScope } from '@tochii/cep-shared/types/features';

export type { FeatureFlags, FeatureScope } from '@tochii/cep-shared/types/features';

/** The minimum a capability needs to be probed at runtime (CSS or JS). */
export interface FeatureProbe {
    /** Stable id, e.g. `css.display-grid`. */
    id: string;
    /** `css`, `js` (or any consumer-defined kind). */
    kind: string;
    /** CSS detection details. */
    css?: { feature: string; prop?: string; value?: string };
    /** JS runtime probe details. */
    js?: { path: string };
}

export interface FeatureFlagOptions {
    /** The capability dataset to probe. */
    capabilities: readonly FeatureProbe[];
    /** The CEP Chromium floor (below it the panel is unsupported). */
    chromeFloor: number;
    /** JS capability ids the panel cannot run without (fatal when missing). */
    required?: readonly string[];
}

/** Extract the Chromium version from a user-agent string, or `0` when unknown. */
export function detectChromeVersion(userAgent: string): number {
    const match = /(?:Chrome|CriOS|Chromium)\/(\d+)/.exec(userAgent);
    if (match) return Number(match[1]);
    return 0;
}

/** Walk a dot-path (`navigator.sendBeacon`) against a scope and report presence. */
export function probePath(scope: unknown, path: string): boolean {
    const parts = path.split('.');
    let current: unknown = scope;
    for (const part of parts) {
        if (current === null || current === undefined) return false;
        current = (current as Record<string, unknown>)[part];
    }
    return current !== undefined && current !== null;
}

/** Probe a JS capability (`CSS.supports`-style path lookup). */
export function probeJsCapability(scope: FeatureScope, capability: FeatureProbe): boolean {
    if (!capability.js) return false;
    return probePath(scope, capability.js.path);
}

/**
 * Probe a CSS capability. Prefers `CSS.supports`; otherwise applies the
 * declaration to a detached element and reads it back.
 */
export function probeCssCapability(scope: FeatureScope, capability: FeatureProbe): boolean {
    const css = capability.css;
    if (!css) return false;

    if (scope.CSS && typeof scope.CSS.supports === 'function') {
        try {
            return Boolean(scope.CSS.supports(css.feature));
        } catch {
            // fall through to the element probe
        }
    }

    const doc = scope.document;
    if (!doc || typeof doc.createElement !== 'function') return false;
    const prop = css.prop;
    const value = css.value;
    if (!prop || !value) return false;
    const element = doc.createElement('div');
    element.style.setProperty(prop, value);
    return element.style.getPropertyValue(prop) !== '';
}

/** Resolve the feature flags for a scope (defaults to `globalThis`). */
export function resolveFeatureFlags(
    scope: FeatureScope = globalThis,
    options: FeatureFlagOptions
): FeatureFlags {
    const userAgent = scope.navigator?.userAgent ?? '';
    const chrome = detectChromeVersion(userAgent);
    const chromeKnown = chrome > 0;
    const atFloor = !chromeKnown || chrome >= options.chromeFloor;

    const css: Record<string, boolean> = {};
    const js: Record<string, boolean> = {};

    for (const capability of options.capabilities) {
        if (capability.kind === 'css') {
            css[capability.id] = probeCssCapability(scope, capability);
        } else if (capability.kind === 'js' && capability.js) {
            js[capability.id] = probeJsCapability(scope, capability);
        }
    }

    const required = options.required ?? [];
    const missing = required.filter(id => js[id] === false);

    return { chrome, chromeKnown, atFloor, supported: missing.length === 0, missing, css, js };
}
