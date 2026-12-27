import { existsSync, readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

import { transformSync } from "@babel/core";
import transformMemberExpressionLiterals from "@babel/plugin-transform-member-expression-literals";
import transformPropertyLiterals from "@babel/plugin-transform-property-literals";
import transformReservedWords from "@babel/plugin-transform-reserved-words";
import presetEnv from "@babel/preset-env";
import presetTypeScript from "@babel/preset-typescript";
import { type BuildOptions, build, context, type Plugin } from "esbuild";

import type { BuildJsxOptions, JsxWatch } from "../types/jsx.js";
import { es3Plugin, parenthesizeNestedConditionals } from "./babel-plugin-es3.js";
import { ES3_PRELUDE } from "./es3-prelude.js";
import { resolveIncludes } from "./include.js";

/** Babel compiler assumptions equivalent to the Babel 7 preset-env `loose` mode. */
const ES3_ASSUMPTIONS = {
  constantSuper: true,
  ignoreFunctionLength: true,
  ignoreToPrimitiveHint: true,
  iterableIsArray: true,
  mutableTemplateObject: true,
  noClassCalls: true,
  noDocumentAll: true,
  objectRestNoSymbols: true,
  pureGetters: true,
  setClassMethods: true,
  setComputedProperties: true,
  setPublicClassFields: true,
  setSpreadProperties: true,
  skipForOfIteratorClosing: true,
  superIsCallableConstructor: true,
};

/**
 * Walk up from a file to the nearest `package.json` and return its `version`.
 * Used to inject `__PACKAGE_VERSION__` into the bundle (single source of truth).
 */
function nearestPackageVersion(file: string): string | undefined {
  let dir = dirname(resolve(file));
  for (let i = 0; i < 32; i++) {
    const candidate = resolve(dir, "package.json");
    if (existsSync(candidate)) {
      try {
        const parsed = JSON.parse(readFileSync(candidate, "utf8")) as { version?: unknown };
        return typeof parsed.version === "string" ? parsed.version : undefined;
      } catch {
        return undefined;
      }
    }
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return undefined;
}

function babelPlugin(): Plugin {
  return {
    name: "cep-babel",
    setup(pluginBuild) {
      pluginBuild.onLoad({ filter: /\.(tsx?|js)$/ }, async (args) => {
        const inNodeModules = args.path.includes("node_modules");
        const isFramework = /node_modules[\\/]@tochii[\\/]/.test(args.path);
        if (inNodeModules && !isFramework) return undefined;
        const raw = await readFile(args.path, "utf8");
        const source = resolveIncludes(raw, args.path);
        const result = transformSync(source, {
          filename: args.path,
          presets: [
            [presetEnv, { targets: { ie: "9" }, modules: false }],
            [presetTypeScript, { onlyRemoveTypeImports: true }],
          ],
          // Babel 8 dropped preset-env's `loose`; these assumptions are
          // its equivalent. `iterableIsArray` and `skipForOfIteratorClosing`
          // matter most: ExtendScript has no `Symbol.iterator`.
          assumptions: ES3_ASSUMPTIONS,
          plugins: [es3Plugin],
          sourceType: "module",
          comments: false,
          compact: false,
          configFile: false,
          babelrc: false,
        });
        return { contents: result?.code ?? source, loader: "js" };
      });
    },
  };
}

/**
 * Quote ES3-reserved property keys/members in the final bundle.
 *
 * The per-file Babel pass can't do this: esbuild re-prints the bundle with an
 * ES5 target and strips the quotes again, so these plugins run on esbuild's
 * output — the last step — to keep them. ES3 rejects `{ default: '' }` and
 * `obj.default`.
 */
function finalizeEs3(code: string): string {
  const result = transformSync(code, {
    plugins: [
      transformPropertyLiterals,
      transformMemberExpressionLiterals,
      // Renames reserved words used as identifiers (`var byte` → `_byte`).
      transformReservedWords,
      // ExtendScript parses `?:` left-associatively; force the intended
      // grouping of nested conditionals with explicit parentheses.
      parenthesizeNestedConditionals,
    ],
    sourceType: "script",
    comments: false,
    compact: false,
    configFile: false,
    babelrc: false,
  });
  return result?.code ?? code;
}

/** The host global a failed bundle load is recorded on (see {@link recordLoadErrors}). */
export const LOAD_ERROR_GLOBAL = "__cep_load_error";

/** ES3 expression for the ExtendScript global (`$.global`, or the engine global). */
const HOST_GLOBAL = "(typeof $ !== 'undefined' && $.global ? $.global : Function('return this')())";

/**
 * Wrap a finished bundle so a throw while it loads is recorded on the host
 * global as `__cep_load_error = { line, message, fileName }` (then rethrown),
 * instead of failing silently: an IIFE that stops before `installBridge()`
 * otherwise leaves every `evalScript` returning `""`. A successful load clears
 * a previous record. The `try {` shares the first line, so line numbers in
 * errors still match the file. ES3-safe.
 */
export function recordLoadErrors(code: string): string {
  const e = "__cep_load_e";
  return [
    `try { ${HOST_GLOBAL}.${LOAD_ERROR_GLOBAL} = undefined; ${code}`,
    `} catch (${e}) {`,
    `    ${HOST_GLOBAL}.${LOAD_ERROR_GLOBAL} = {`,
    `        line: ${e} && ${e}.line !== undefined ? ${e}.line : ${e} && ${e}.lineNumber,`,
    `        message: String(${e} && ${e}.message !== undefined ? ${e}.message : ${e}),`,
    `        fileName: (${e} && ${e}.fileName) || (typeof $ !== 'undefined' ? String($.fileName) : undefined)`,
    `    };`,
    `    throw ${e};`,
    `}`,
    ``,
  ].join("\n");
}

/** Write esbuild's output files after the ES3 finalize pass. */
function finalizePlugin(onRebuild?: () => void): Plugin {
  return {
    name: "cep-finalize",
    setup(pluginBuild) {
      pluginBuild.onEnd(async (result) => {
        if (result.errors.length > 0) return;
        for (const file of result.outputFiles ?? []) {
          await mkdir(dirname(file.path), { recursive: true });
          await writeFile(file.path, recordLoadErrors(finalizeEs3(file.text)));
        }
        onRebuild?.();
      });
    },
  };
}

function esbuildOptions(options: BuildJsxOptions, write: boolean): BuildOptions {
  const outdir = options.outdir ?? "dist/bin";
  const firstEntry = Object.values(options.entryPoints)[0];
  const packageVersion = (firstEntry && nearestPackageVersion(firstEntry)) ?? "0.0.0";

  return {
    entryPoints: options.entryPoints,
    outdir,
    outExtension: { ".js": ".jsx" },
    bundle: true,
    write,
    format: "iife",
    target: "es5",
    platform: "neutral",
    banner: { js: options.banner ?? ES3_PRELUDE },
    legalComments: "none",
    logLevel: "silent",
    define: { __PACKAGE_VERSION__: JSON.stringify(packageVersion), ...(options.define ?? {}) },
    alias: { ...(options.alias ?? {}) },
  };
}

/**
 * Every local source file the entry points pull in, transitively (resolved like
 * the real build, aliases included; `node_modules` is left out). Used by
 * `cep-lint-es3 --entry`, so a file that is only reached through a re-export
 * is still linted.
 */
export async function jsxSourceFiles(
  options: Pick<BuildJsxOptions, "entryPoints" | "alias">,
): Promise<string[]> {
  const result = await build({
    ...esbuildOptions({ ...options, outdir: "jsx-sources" }, false),
    banner: {},
    // Only the import graph is needed: no ES5 lowering (that is Babel's job).
    target: "esnext",
    metafile: true,
  });
  const cwd = process.cwd();
  return Object.keys(result.metafile.inputs)
    // Skip `node_modules` and virtual inputs (`ns:path`; a drive letter is not one).
    .filter((input) => !/(^|[\\/])node_modules[\\/]/.test(input) && input.lastIndexOf(":") <= 1)
    .map((input) => resolve(cwd, input));
}

/**
 * Bundle ExtendScript host scripts.
 *
 * esbuild bundles the entry points into one IIFE per entry; a Babel `onLoad`
 * plugin downlevels syntax to ES5 and {@link ES3_PRELUDE} shims the missing
 * standard-library methods. Polyfilling is done by the controlled prelude rather
 * than `core-js` (esbuild's CommonJS interop needs `Object.getOwnPropertyNames` at
 * load, which ES3 lacks).
 */
export async function buildJsx(options: BuildJsxOptions): Promise<{ files: string[] }> {
  const result = await build({
    ...esbuildOptions(options, false),
    plugins: [babelPlugin(), finalizePlugin()],
  });
  return { files: (result.outputFiles ?? []).map((file) => file.path) };
}

/**
 * Bundle ExtendScript in watch mode. Rebuilds on change; `onRebuild` fires
 * after each successful rebuild. Call `close()` to stop watching.
 */
export async function watchJsx(
  options: BuildJsxOptions,
  onRebuild?: () => void,
): Promise<JsxWatch> {
  const ctx = await context({
    ...esbuildOptions(options, false),
    plugins: [babelPlugin(), finalizePlugin(onRebuild)],
    logLevel: "info",
  });
  await ctx.watch();
  return { close: () => ctx.dispose() };
}
