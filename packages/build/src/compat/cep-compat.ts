import { parse } from '@babel/parser';

import type {
    CepCompatOptions,
    CepCompatPlugin,
} from '../types/compat.js';

/**
 * CEP compatibility plugin for Vite.
 *
 * Node-oriented ESM dependencies can acquire `createRequire` in ways that CEP's
 * Chromium/Node runtimes cannot evaluate:
 *
 * - a static `import { createRequire } from "node:module"` plus
 *   `createRequire(import.meta.url)` (which Vite externalizes to an empty shim
 *   in the panel and which cannot be bundled into CJS workers);
 * - a top-level `await import("node:module")` used to read `.createRequire`,
 *   which is unsupported by CEP's Chromium and by CommonJS worker output.
 *
 * It also splits minified derived-class constructors whose `super(...)` call
 * shares a comma expression with the following statements. Oxc's lowering for
 * old Chromium targets emits an invalid nested `super` call for
 * `constructor(){ super(...), this.x = ... }`, which breaks parsing in CEP 5's
 * Chromium 37 even though the original syntax is valid.
 *
 * Minifiers rename bindings, drop comments and collapse lines, so the transform
 * parses the module and rewrites these constructs by AST rather than matching
 * a particular generated spelling. Both probes become lookups of CEP's host
 * `require`.
 */

const SCOPE = `(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {})`;

const HOST_REQUIRE = `(() => {
  try {
    const scope = ${SCOPE};
    if (typeof scope.require === "function") return scope.require;
    if (scope.cep_node && typeof scope.cep_node.require === "function") return scope.cep_node.require;
    if (typeof module !== "undefined" && module && typeof module.require === "function") return module.require;
  } catch {}
  return undefined;
})()`;

const CREATE_REQUIRE_FACTORY = `((url) => {
  try {
    const scope = ${SCOPE};
    if (typeof scope.require === "function") return scope.require;
    if (scope.cep_node && typeof scope.cep_node.require === "function") return scope.cep_node.require;
    if (typeof module !== "undefined" && module && typeof module.require === "function") return module.require;
    const process = scope.process;
    const builtin = process && typeof process.getBuiltinModule === "function" ? process.getBuiltinModule("node:module") : undefined;
    if (builtin && typeof builtin.createRequire === "function") return builtin.createRequire(url);
  } catch {}
  return undefined;
})`;

const DYNAMIC_MODULE_OBJECT = `({ createRequire: ${CREATE_REQUIRE_FACTORY} })`;

interface Replacement {
    start: number;
    end: number;
    text: string;
}

type AstNode = {
    type?: string;
    start?: number | null;
    end?: number | null;
    [key: string]: unknown;
};

function walk(node: unknown, parent: AstNode | null, visit: (node: AstNode, parent: AstNode | null) => void): void {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
        for (const child of node) walk(child, parent, visit);
        return;
    }
    const value = node as AstNode;
    if (typeof value.type === 'string') visit(value, parent);
    for (const key of Object.keys(value)) {
        if (
            key === 'loc' ||
            key === 'leadingComments' ||
            key === 'trailingComments' ||
            key === 'innerComments' ||
            key === 'extra'
        ) {
            continue;
        }
        walk(value[key], value, visit);
    }
}

function propertyName(node: AstNode | null | undefined): string | undefined {
    if (!node || typeof node !== 'object') return undefined;
    const property = node.property as AstNode | undefined;
    if (!property) return undefined;
    if (node.computed) {
        return property.type === 'StringLiteral' ? String(property.value) : undefined;
    }
    if (property.type === 'Identifier') return String(property.name);
    if (property.type === 'StringLiteral') return String(property.value);
    return undefined;
}

function isNodeModuleSource(node: AstNode | null | undefined): boolean {
    if (!node) return false;
    if (node.type === 'StringLiteral') {
        return node.value === 'node:module' || node.value === 'module';
    }
    if (node.type === 'TemplateLiteral') {
        const expressions = node.expressions as unknown[] | undefined;
        const quasis = node.quasis as Array<{ value?: { cooked?: string; raw?: string } }> | undefined;
        if (expressions?.length || quasis?.length !== 1) return false;
        const value = quasis[0]?.value?.cooked ?? quasis[0]?.value?.raw;
        return value === 'node:module' || value === 'module';
    }
    return false;
}

function isDynamicImport(node: AstNode | null | undefined): boolean {
    if (!node) return false;
    if (node.type === 'ImportExpression') return true;
    return node.type === 'CallExpression' && (node.callee as AstNode | undefined)?.type === 'Import';
}

function isImportMetaUrl(node: AstNode | null | undefined): boolean {
    if (!node) return false;
    if (node.type !== 'MemberExpression' && node.type !== 'OptionalMemberExpression') return false;
    if (propertyName(node) !== 'url') return false;
    const object = node.object as AstNode | undefined;
    if (object?.type !== 'MetaProperty') return false;
    const meta = object.meta as AstNode | undefined;
    const property = object.property as AstNode | undefined;
    return meta?.name === 'import' && property?.name === 'meta';
}

function isTransparentWrapper(node: AstNode | null | undefined): boolean {
    return (
        node?.type === 'TSAsExpression' ||
        node?.type === 'TSTypeAssertion' ||
        node?.type === 'TSNonNullExpression' ||
        node?.type === 'ParenthesizedExpression'
    );
}

function nearestParent(
    node: AstNode,
    parents: Map<AstNode, AstNode | null>
): AstNode | null {
    let parent = parents.get(node) ?? null;
    while (isTransparentWrapper(parent)) {
        parent = parent ? (parents.get(parent) ?? null) : null;
    }
    return parent;
}

function collectReplacements(ast: AstNode, code: string): Replacement[] {
    const program = ast.program as AstNode | undefined;
    if (!program) return [];
    const parents = new Map<AstNode, AstNode | null>();
    const nodes: AstNode[] = [];
    walk(program, null, (node, parent) => {
        parents.set(node, parent);
        nodes.push(node);
    });

    const replacements: Replacement[] = [];
    const staticBindings = new Set<string>();
    const body = (program.body as AstNode[] | undefined) ?? [];

    for (const statement of body) {
        if (statement.type !== 'ImportDeclaration') continue;
        if (!isNodeModuleSource(statement.source as AstNode | undefined)) continue;
        const specifiers = (statement.specifiers as AstNode[] | undefined) ?? [];
        if (specifiers.length !== 1) continue;
        const specifier = specifiers[0];
        if (!specifier) continue;
        let local: string | undefined;
        if (specifier.type === 'ImportSpecifier') {
            const imported = specifier.imported as AstNode | undefined;
            const name = imported?.name ?? imported?.value;
            if (name !== 'createRequire') continue;
            local = String((specifier.local as AstNode | undefined)?.name ?? '');
        } else if (specifier.type === 'ImportDefaultSpecifier') {
            local = String((specifier.local as AstNode | undefined)?.name ?? '');
        }
        if (!local || statement.start == null || statement.end == null) continue;
        replacements.push({
            start: statement.start,
            end: statement.end,
            text: `const ${local} = ${CREATE_REQUIRE_FACTORY};`,
        });
        staticBindings.add(local);
    }

    const awaitImports = new Map<AstNode, AstNode>();
    const variableAwaitImports = new Map<string, AstNode>();
    const memberExpressions: AstNode[] = [];

    for (const node of nodes) {
        if (node.type === 'ExpressionStatement') {
            const expression = node.expression as AstNode | undefined;
            const expressions =
                expression?.type === 'SequenceExpression'
                    ? ((expression.expressions as AstNode[] | undefined) ?? [])
                    : [];
            const hasSuperCall = expressions.some(item => {
                if (item.type !== 'CallExpression') return false;
                return (item.callee as AstNode | undefined)?.type === 'Super';
            });
            if (hasSuperCall && expressions.length > 1 && node.start != null && node.end != null) {
                replacements.push({
                    start: node.start,
                    end: node.end,
                    text: `${expressions
                        .map(item => code.slice(item.start ?? 0, item.end ?? 0))
                        .join('; ')};`,
                });
            }
        }

        if (staticBindings.size > 0 && node.type === 'CallExpression') {
            const callee = node.callee as AstNode | undefined;
            if (callee?.type === 'Identifier' && staticBindings.has(String(callee.name))) {
                const args = (node.arguments as AstNode[] | undefined) ?? [];
                if (args.length === 1 && isImportMetaUrl(args[0]) && node.start != null && node.end != null) {
                    replacements.push({
                        start: node.start,
                        end: node.end,
                        text: `(${HOST_REQUIRE})`,
                    });
                }
            }
        }

        if (node.type === 'AwaitExpression' && isDynamicImport(node.argument as AstNode | undefined)) {
            const parent = nearestParent(node, parents);
            if (
                parent &&
                (parent.type === 'MemberExpression' || parent.type === 'OptionalMemberExpression') &&
                parent.object === node &&
                propertyName(parent) === 'createRequire'
            ) {
                awaitImports.set(node, node);
            } else if (parent?.type === 'VariableDeclarator' && parent.init === node) {
                const id = parent.id as AstNode | undefined;
                if (id?.type === 'Identifier') {
                    variableAwaitImports.set(String(id.name), node);
                } else if (id?.type === 'ObjectPattern') {
                    const properties = (id.properties as AstNode[] | undefined) ?? [];
                    const hasCreateRequire = properties.some(property => {
                        const key = property.key as AstNode | undefined;
                        return (key?.name ?? key?.value) === 'createRequire';
                    });
                    if (hasCreateRequire) awaitImports.set(node, node);
                }
            }
        }

        if (
            (node.type === 'MemberExpression' || node.type === 'OptionalMemberExpression') &&
            propertyName(node) === 'createRequire'
        ) {
            memberExpressions.push(node);
        }
    }

    for (const member of memberExpressions) {
        const object = member.object as AstNode | undefined;
        if (object?.type !== 'Identifier') continue;
        const awaited = variableAwaitImports.get(String(object.name));
        if (awaited) awaitImports.set(awaited, awaited);
    }

    for (const awaitNode of awaitImports.keys()) {
        if (awaitNode.start == null || awaitNode.end == null) continue;
        replacements.push({
            start: awaitNode.start,
            end: awaitNode.end,
            text: DYNAMIC_MODULE_OBJECT,
        });
    }

    // Keep only non-overlapping replacements; the AST ranges should already be
    // disjoint, but a sort descending makes applying them safe either way.
    const unique = new Map<string, Replacement>();
    for (const replacement of replacements) {
        unique.set(`${replacement.start}:${replacement.end}`, replacement);
    }
    const applied: Replacement[] = [];
    for (const replacement of [...unique.values()].sort((a, b) => b.start - a.start)) {
        if (
            applied.some(
                other =>
                    replacement.start < other.end &&
                    replacement.end > other.start
            )
        ) {
            continue;
        }
        applied.push(replacement);
    }
    return applied;
}

function parseModule(code: string, id: string): AstNode | undefined {
    const cleanId = id.split('?')[0] ?? id;
    const plugins: Array<'typescript' | 'jsx'> = [];
    if (/\.(?:ts|tsx|mts|cts)$/i.test(cleanId)) plugins.push('typescript');
    if (/\.(?:jsx|tsx)$/i.test(cleanId)) plugins.push('jsx');
    try {
        return parse(code, {
            sourceType: 'module',
            plugins: plugins as never,
        }) as unknown as AstNode;
    } catch {
        return undefined;
    }
}

function matchesAny(id: string, patterns: readonly RegExp[] | undefined): boolean {
    if (!patterns) return false;
    return patterns.some(pattern => {
        pattern.lastIndex = 0;
        const matched = pattern.test(id);
        pattern.lastIndex = 0;
        return matched;
    });
}

/** Transform a module's Node `createRequire` probes for CEP. */
export function patchCepCompatCode(code: string, id = 'module.js'): string {
    if (!code.includes('createRequire') && !code.includes('super(')) return code;
    const ast = parseModule(code, id);
    if (!ast) return code;
    const replacements = collectReplacements(ast, code);
    if (replacements.length === 0) return code;
    let patched = code;
    for (const replacement of replacements) {
        patched =
            patched.slice(0, replacement.start) +
            replacement.text +
            patched.slice(replacement.end);
    }
    return patched;
}

/** Vite plugin that patches minified `createRequire` probes for CEP. */
export function cepCompat(options: CepCompatOptions = {}): CepCompatPlugin {
    return {
        name: 'cep-compat',
        enforce: 'pre',
        transform(code, id) {
            const cleanId = id.split('?')[0] ?? id;
            if (!cleanId || cleanId.startsWith('\0')) return null;
            if (matchesAny(id, options.exclude)) return null;
            if (options.include && !matchesAny(id, options.include)) return null;
            const patched = patchCepCompatCode(code, id);
            return patched === code ? null : { code: patched, map: null };
        },
    };
}
