import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { parse } from '@babel/parser';

import type { Es3Diagnostic } from '../types/jsx.js';

/**
 * ES3 compatibility linter.
 *
 * Babel downlevels *syntax*, and the ES3 prelude polyfills a known set of
 * standard-library methods. Anything outside those two sets is a runtime landmine
 * on the ES3 ExtendScript engine, so this guardrail flags it at build time.
 */

/** Globals the ES3 prelude does NOT provide and that ExtendScript lacks. */
const FORBIDDEN_GLOBALS = new Set([
    'Symbol',
    'Reflect',
    'Proxy',
    'Map',
    'Set',
    'WeakMap',
    'WeakSet',
    'Promise',
    'BigInt',
    'Intl',
    'globalThis',
    'queueMicrotask',
    'setTimeout',
    'setInterval',
    'setImmediate',
    'fetch',
    'URL',
    'TextEncoder',
    'TextDecoder',
    'AbortController',
    'structuredClone',
    'console',
]);

/** Member APIs the ES3 prelude does NOT provide. */
const FORBIDDEN_MEMBERS = new Set([
    'Object.getOwnPropertyDescriptor',
    'Object.getOwnPropertyDescriptors',
    'Object.getOwnPropertyNames',
    'Object.getOwnPropertySymbols',
    'Object.freeze',
    'Object.seal',
    'Object.isFrozen',
    'Object.isSealed',
    'Object.preventExtensions',
    'Array.of',
    'Array.prototype.at',
    'Array.prototype.fill',
    'Array.prototype.copyWithin',
    'Array.prototype.flatMap',
    'Array.prototype.keys',
    'Array.prototype.values',
    'Array.prototype.entries',
    'Array.prototype.findLast',
    'Array.prototype.findLastIndex',
    'String.prototype.at',
    'String.prototype.codePointAt',
    'String.prototype.normalize',
    'String.prototype.matchAll',
    'String.prototype.replaceAll',
]);

/**
 * Members the ES3 prelude only approximates: calls load fine, but accessors and
 * the writable/enumerable/configurable flags are not honoured.
 */
const PARTIAL_MEMBERS = new Set([
    'Object.defineProperty',
    'Object.defineProperties',
    'Object.getPrototypeOf',
    'Object.setPrototypeOf',
]);

/**
 * Words ExtendScript reserves (the ECMAScript future-reserved set plus the
 * Java-style keywords). They are valid identifiers to Babel, but the ES3 engine
 * rejects them with "Illegal use of reserved word".
 */
const EXTENDSCRIPT_RESERVED = new Set([
    'abstract',
    'boolean',
    'byte',
    'char',
    'class',
    'const',
    'debugger',
    'double',
    'enum',
    'export',
    'extends',
    'final',
    'float',
    'goto',
    'implements',
    'import',
    'int',
    'interface',
    'let',
    'long',
    'native',
    'package',
    'private',
    'protected',
    'public',
    'short',
    'static',
    'super',
    'synchronized',
    'throws',
    'transient',
    'volatile',
    'yield',
]);

/** True when `node` is an identifier in a binding position (var/param/name). */
function isBindingIdentifier(node: any, parent: any): boolean {
    if (!parent) return false;
    if (parent.type === 'VariableDeclarator' && parent.id === node) return true;
    if (
        (parent.type === 'FunctionDeclaration' ||
            parent.type === 'FunctionExpression' ||
            parent.type === 'ArrowFunctionExpression') &&
        Array.isArray(parent.params) &&
        parent.params.indexOf(node) !== -1
    ) {
        return true;
    }
    if (parent.type === 'FunctionDeclaration' && parent.id === node) return true;
    if (parent.type === 'ClassDeclaration' && parent.id === node) return true;
    if (parent.type === 'CatchClause' && parent.param === node) return true;
    return false;
}

/** True when a regex pattern has an unescaped `/` inside a character class. */
function regexSlashInClass(pattern: string): boolean {
    let inClass = false;
    for (let i = 0; i < pattern.length; i++) {
        const ch = pattern[i];
        if (ch === '\\') {
            i++;
            continue;
        }
        if (ch === '[') inClass = true;
        else if (ch === ']') inClass = false;
        else if (ch === '/' && inClass) return true;
    }
    return false;
}

function memberPath(node: any): string {
    if (!node) return '';
    if (node.type === 'Identifier') return node.name;
    if (node.type === 'ThisExpression') return 'this';
    if (node.type === 'MemberExpression' && !node.computed) {
        const object = memberPath(node.object);
        const property = node.property?.name ?? '';
        return object ? `${object}.${property}` : property;
    }
    return '';
}

function lineOf(node: any): number {
    return node?.loc?.start?.line ?? 0;
}

function walk(node: any, parent: any, visit: (node: any, parent: any) => void): void {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
        for (const child of node) walk(child, parent, visit);
        return;
    }
    if (typeof node.type === 'string') visit(node, parent);
    for (const key of Object.keys(node)) {
        if (key === 'loc' || key === 'leadingComments' || key === 'trailingComments') continue;
        walk(node[key], node, visit);
    }
}

/** Lint a single source string, returning the ES3 diagnostics it contains. */
export function lintEs3Source(code: string, file: string): Es3Diagnostic[] {
    const diagnostics: Es3Diagnostic[] = [];
    const ast = parse(code, { sourceType: 'module', plugins: ['typescript'] }) as any;

    const report = (node: any, message: string) => {
        diagnostics.push({ file, line: lineOf(node), message });
    };

    walk(ast, null, (node, parent) => {
        switch (node.type) {
            case 'AwaitExpression':
                report(node, 'await requires a Promise/regenerator runtime (not available in ES3)');
                break;
            case 'YieldExpression':
                report(node, 'generators require a runtime (not available in ES3)');
                break;
            case 'ClassDeclaration':
            case 'ClassExpression':
                if (node.superClass) {
                    report(
                        node,
                        'class extending another type cannot be downleveled safely to ES3'
                    );
                }
                break;
            case 'NewExpression': {
                const callee = memberPath(node.callee);
                if (callee && FORBIDDEN_GLOBALS.has(callee)) {
                    report(node, `new ${callee}() is not available in ES3`);
                }
                break;
            }
            case 'MemberExpression': {
                const path = memberPath(node);
                if (path && FORBIDDEN_MEMBERS.has(path)) {
                    report(node, `${path} is not polyfilled for ES3`);
                } else if (path && PARTIAL_MEMBERS.has(path)) {
                    report(
                        node,
                        `${path} is only approximated for ES3 (values only; property flags are ignored)`
                    );
                }
                break;
            }
            case 'RegExpLiteral': {
                if (typeof node.pattern === 'string' && regexSlashInClass(node.pattern)) {
                    report(
                        node,
                        'unescaped "/" inside a regex character class breaks ExtendScript — escape it as "\\/"'
                    );
                }
                break;
            }
            case 'Identifier': {
                if (EXTENDSCRIPT_RESERVED.has(node.name) && isBindingIdentifier(node, parent)) {
                    report(node, `"${node.name}" is a reserved word in ExtendScript — rename it`);
                    break;
                }
                if (!FORBIDDEN_GLOBALS.has(node.name)) break;
                const isProperty =
                    parent?.type === 'MemberExpression' &&
                    parent.property === node &&
                    !parent.computed;
                const isKey =
                    (parent?.type === 'ObjectProperty' || parent?.type === 'Property') &&
                    parent.key === node &&
                    !parent.computed;
                const isLabel =
                    parent?.type === 'LabeledStatement' ||
                    parent?.type === 'BreakStatement' ||
                    parent?.type === 'ContinueStatement';
                if (!isProperty && !isKey && !isLabel) {
                    report(node, `${node.name} is not available in ES3`);
                }
                break;
            }
            default:
                break;
        }
    });

    return diagnostics;
}

/** Lint the given files, and every `.ts`/`.tsx` file under the given directories. */
export function lintEs3Files(paths: string[], excludes: string[] = []): Es3Diagnostic[] {
    const files: string[] = [];
    for (const path of paths) {
        const stat = statSync(path);
        if (stat.isDirectory()) collectTsFiles(path, files);
        else files.push(path);
    }
    const included = files.filter(file => !excludes.some(exclude => file.includes(exclude)));
    const diagnostics: Es3Diagnostic[] = [];
    for (const file of included) {
        diagnostics.push(...lintEs3Source(readFileSync(file, 'utf8'), file));
    }
    return diagnostics;
}

function collectTsFiles(dir: string, out: string[] = []): string[] {
    for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        const stat = statSync(full);
        if (stat.isDirectory()) collectTsFiles(full, out);
        else if (full.endsWith('.ts') || full.endsWith('.tsx')) out.push(full);
    }
    return out;
}
