import postcss, { type Declaration, type Plugin, type Rule } from 'postcss';

import type { CepCssOptions } from '../types/css.js';

/**
 * CEP CSS pipeline.
 *
 * For a Chromium ≈37 floor:
 * - inlines CSS custom properties (`var()`) with concrete values/fallbacks, since
 *   custom properties are not supported until Chromium 49;
 * - wraps declarations using features above the floor in `@supports` guards, and
 *   emits a fallback declaration first.
 *
 * The feature set is a local dataset so the toolkit has no dependency on a
 * host-specific core package.
 */

/** The oldest CEP host (AE CC 2014) ships Chromium ≈37. */
export const CEP_CHROME_FLOOR = 37;

/** How a CSS capability is detected and guarded. */
interface CssCapability {
    /** `@supports` condition, e.g. `display: grid`. */
    feature: string;
    /** Property to detect on a declaration. */
    prop?: string;
    /** Exact value to detect (case-insensitive). */
    value?: string;
    /** Substring to detect in the value (e.g. `clamp(`). */
    valueIncludes?: string;
    /** Fallback declaration to emit before the guard, e.g. `display: flex`. */
    fallback?: string;
    /** Emit an `@supports` guard (default true). `false` for inlined features (var()). */
    guard?: boolean;
}

/** A CSS feature above the floor, with the Chromium version that first supports it. */
interface CssGuard {
    chrome: number;
    css: CssCapability;
}

const CSS_CAPABILITIES: readonly CssGuard[] = [
    { chrome: 49, css: { feature: 'color: var(--x)', valueIncludes: 'var(', guard: false } },
    { chrome: 56, css: { feature: 'position: sticky', prop: 'position', value: 'sticky' } },
    {
        chrome: 57,
        css: {
            feature: 'display: grid',
            prop: 'display',
            value: 'grid',
            fallback: 'display: flex',
        },
    },
    { chrome: 65, css: { feature: 'display: contents', prop: 'display', value: 'contents' } },
    { chrome: 76, css: { feature: 'backdrop-filter: blur(1px)', prop: 'backdrop-filter' } },
    { chrome: 79, css: { feature: 'width: clamp(1px, 2px, 3px)', valueIncludes: 'clamp(' } },
    { chrome: 84, css: { feature: 'gap: 1px', prop: 'gap' } },
    { chrome: 88, css: { feature: 'aspect-ratio: 1 / 1', prop: 'aspect-ratio' } },
    { chrome: 88, css: { feature: 'selector(:is(a))', valueIncludes: ':is(' } },
    {
        chrome: 111,
        css: { feature: 'color: color-mix(in srgb, red, blue)', valueIncludes: 'color-mix(' },
    },
];

/** CSS capabilities that must be guarded at `chrome` (defaults to the CEP floor). */
function cssGuards(chrome: number = CEP_CHROME_FLOOR): CssGuard[] {
    return CSS_CAPABILITIES.filter(guard => guard.css.guard !== false && guard.chrome > chrome);
}

const VAR_PATTERN = /var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*?))?\s*\)/g;

function resolveCustomProperties(value: string, vars: Map<string, string>): string {
    return value.replace(VAR_PATTERN, (_match, name: string, fallback?: string) => {
        const resolved = vars.get(name);
        if (resolved !== undefined) return resolved;
        if (fallback !== undefined) return fallback.trim();
        return `var(${name})`;
    });
}

function matchesCapability(declaration: Declaration, css: CssCapability): boolean {
    const prop = declaration.prop.toLowerCase();
    const value = declaration.value.toLowerCase();
    if (css.prop !== undefined && prop !== css.prop.toLowerCase()) return false;
    if (css.value !== undefined && value.trim() !== css.value.toLowerCase()) return false;
    if (css.valueIncludes !== undefined && !value.includes(css.valueIncludes.toLowerCase())) {
        return false;
    }
    return Boolean(css.prop ?? css.value ?? css.valueIncludes);
}

function collectCustomProperties(root: postcss.Root): Map<string, string> {
    const vars = new Map<string, string>();
    root.walkRules(rule => {
        rule.walkDecls(declaration => {
            if (declaration.prop.startsWith('--')) {
                vars.set(declaration.prop, declaration.value.trim());
            }
        });
    });
    return vars;
}

function guardRule(rule: Rule, guards: readonly CssGuard[]): void {
    const declarations: Declaration[] = [];
    rule.each(node => {
        if (node.type === 'decl') declarations.push(node as Declaration);
    });

    const grouped = new Map<CssGuard, Declaration[]>();
    for (const declaration of declarations) {
        for (const capability of guards) {
            if (matchesCapability(declaration, capability.css)) {
                const list = grouped.get(capability) ?? [];
                list.push(declaration);
                grouped.set(capability, list);
                break;
            }
        }
    }

    for (const [capability, groupedDeclarations] of grouped) {
        const css = capability.css;
        const first = groupedDeclarations[0]!;

        if (css.fallback) {
            const separator = css.fallback.indexOf(':');
            const prop = css.fallback.slice(0, separator).trim();
            const value = css.fallback.slice(separator + 1).trim();
            const fallback = postcss.decl({ prop, value });
            // Carry the source so Vite's URL rewriter can resolve `url()` and does
            // not warn about a missing `from` option.
            fallback.source = first.source;
            rule.insertBefore(first, fallback);
        }

        const clone = rule.clone();
        clone.removeAll();
        for (const declaration of groupedDeclarations) {
            clone.append(declaration.clone());
        }
        const supports = postcss.atRule({ name: 'supports', params: `(${css.feature})` });
        supports.source = rule.source;
        supports.append(clone);
        rule.after(supports);

        for (const declaration of groupedDeclarations) {
            declaration.remove();
        }
    }

    // Drop a rule that only held guarded declarations.
    if (rule.nodes !== undefined && rule.nodes.length === 0) {
        rule.remove();
    }
}

export function cepCss(options: CepCssOptions = {}): Plugin {
    const floor = options.chromeFloor ?? CEP_CHROME_FLOOR;
    const guards = cssGuards(floor);

    return {
        postcssPlugin: 'postcss-cep',
        Once(root) {
            // 1. Inline custom properties (var() is unsupported at the floor).
            const vars = collectCustomProperties(root);
            for (const [name, value] of Object.entries(options.customProperties ?? {})) {
                vars.set(name, value);
            }
            root.walkDecls(declaration => {
                if (declaration.value.includes('var(')) {
                    declaration.value = resolveCustomProperties(declaration.value, vars);
                }
            });

            // 2. Guard declarations using features above the floor.
            const rules: Rule[] = [];
            root.walkRules(rule => {
                if (rule.parent?.type === 'atrule' && rule.parent.name === 'supports') return;
                rules.push(rule);
            });
            for (const rule of rules) {
                guardRule(rule, guards);
            }
        },
    };
}
