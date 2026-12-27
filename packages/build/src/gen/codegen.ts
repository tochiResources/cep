/**
 * AST-based type generation for the config system.
 *
 * Reads the config files (`cep.config.*` and the optional `cep.event.config.*` /
 * `cep.panel.config.*`), extracts the declared event names with their payload type
 * arguments (`defineCEPEvent<Payload>(...)`) and panel ids
 * (`defineCEPPanel({ id })`), and emits:
 *
 * - `cep.types.gen.ts` — the runtime `cepEvents` map + `CepPanelId` union.
 * - `cep.types.d.ts` — global ambient declarations (`CepCustomEvents`, `CepPanelId`).
 *
 * Panels/events may be declared inline in `cep.config.*` (the default) or in the
 * optional `cep.event.config.*` / `cep.panel.config.*` files. Uses the Babel
 * TypeScript parser (TypeScript 7's native distribution no longer ships the
 * classic compiler API); the payload type is copied verbatim, so no type
 * information is lost.
 */

import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { parse } from "@babel/parser";
import * as t from "@babel/types";

import { resolveCepProject } from "../project/define.js";
import { CONFIG_FILES, findConfigFile, readConfigSource } from "./config-files.js";

/** A declared custom event: its name and verbatim payload type source. */
export interface CepEventType {
  name: string;
  /** The payload type as written, e.g. `{ version: string }`. */
  payload: string;
  /** The `description` from the event config, if any (emitted as JSDoc). */
  description?: string;
}

/** A declared panel: its id and the verbatim object-literal source. */
export interface CepPanelType {
  id: string;
  /** The panel config object as written, e.g. `{ id: 'main', title: 'Main', … }`. */
  source: string;
}

export interface GenerateCepTypesOptions {
  /** Project directory to read the config files from (default `cwd`). */
  dir?: string;
  /** Output file for the runtime event map (default `<dir>/cep.types.gen.ts`). */
  outFile?: string;
  /** Output file for the ambient declarations (default `<dir>/cep.types.d.ts`). */
  envFile?: string;
}

export interface GenerateCepTypesResult {
  /** Absolute path of the written runtime types file. */
  outFile: string;
  /** Absolute path of the written ambient declaration file. */
  envFile: string;
  events: CepEventType[];
  panels: CepPanelType[];
}

function parseModule(source: string): t.File {
  return parse(source, {
    sourceType: "module",
    plugins: ["typescript"],
    errorRecovery: true,
  });
}

/** The expression of the default export (or the first exported variable init). */
function exportedExpression(file: t.File): t.Expression | undefined {
  for (const statement of file.program.body) {
    if (t.isExportDefaultDeclaration(statement) && t.isExpression(statement.declaration)) {
      return statement.declaration;
    }
    if (t.isExportNamedDeclaration(statement) && t.isVariableDeclaration(statement.declaration)) {
      const init = statement.declaration.declarations[0]?.init;
      if (init) return init;
    }
  }
  return undefined;
}

/** The first argument of a `callee(...)` call, when `node` is that call. */
function callArgument(node: t.Expression | undefined, callee: string): t.Expression | undefined {
  if (
    node &&
    t.isCallExpression(node) &&
    t.isIdentifier(node.callee) &&
    node.callee.name === callee
  ) {
    const argument = node.arguments[0];
    return argument && t.isExpression(argument) ? argument : undefined;
  }
  return undefined;
}

function propertyName(key: t.ObjectProperty["key"]): string | undefined {
  if (t.isIdentifier(key)) return key.name;
  if (t.isStringLiteral(key) || t.isNumericLiteral(key)) return String(key.value);
  return undefined;
}

function stringValue(node: t.Expression | undefined): string | undefined {
  if (!node) return undefined;
  if (t.isStringLiteral(node)) return node.value;
  if (t.isTemplateLiteral(node) && node.expressions.length === 0) {
    return node.quasis[0]?.value.cooked ?? node.quasis[0]?.value.raw;
  }
  return undefined;
}

/** The object literal argument of `defineCEP({...})`, if any. */
function defineCepObject(expression: t.Expression | undefined): t.ObjectExpression | undefined {
  const object = callArgument(expression, "defineCEP");
  return object && t.isObjectExpression(object) ? object : undefined;
}

/** The initializer of a named property on an object literal. */
function propertyInitializer(object: t.ObjectExpression, name: string): t.Expression | undefined {
  const property = object.properties.find(
    (entry): entry is t.ObjectProperty =>
      t.isObjectProperty(entry) && propertyName(entry.key) === name,
  );
  const value = property?.value;
  return value && t.isExpression(value) ? value : undefined;
}

/** Slice a node's source text verbatim. */
function slice(source: string, node: t.Node): string | undefined {
  if (node.start == null || node.end == null) return undefined;
  return source.slice(node.start, node.end);
}

/** The payload type source of a `defineCEPEvent<T>(...)` / `customEvent<T>()` call. */
function eventPayload(value: t.Expression, source: string): string | undefined {
  // A plain `{ description }` object (the only form a JSON config can use).
  if (t.isObjectExpression(value)) return "unknown";
  if (!t.isCallExpression(value)) return undefined;
  const callee = value.callee;
  if (
    !t.isIdentifier(callee) ||
    (callee.name !== "defineCEPEvent" && callee.name !== "customEvent")
  ) {
    return undefined;
  }
  const type = value.typeArguments?.params[0];
  if (type) return slice(source, type);
  return "unknown";
}

/** The `description` from a `defineCEPEvent({ description })` call or a `{ description }` object. */
function eventDescription(value: t.Expression): string | undefined {
  const arg = t.isCallExpression(value) ? value.arguments[0] : value;
  if (!arg || !t.isObjectExpression(arg)) return undefined;
  const property = arg.properties.find(
    (entry): entry is t.ObjectProperty =>
      t.isObjectProperty(entry) && propertyName(entry.key) === "description",
  );
  const description = property?.value;
  return description && t.isExpression(description) ? stringValue(description) : undefined;
}

/** Extract events from a `defineCEPEvents({...})` call or an object literal. */
function eventsFromExpression(
  expression: t.Expression | undefined,
  source: string,
): CepEventType[] {
  const object =
    callArgument(expression, "defineCEPEvents") ??
    (expression && t.isObjectExpression(expression) ? expression : undefined);
  if (!object || !t.isObjectExpression(object)) return [];

  const events: CepEventType[] = [];
  for (const property of object.properties) {
    if (!t.isObjectProperty(property) || !t.isExpression(property.value)) continue;
    const name = propertyName(property.key);
    const payload = eventPayload(property.value, source);
    if (name && payload !== undefined) {
      const description = eventDescription(property.value);
      events.push(description ? { name, payload, description } : { name, payload });
    }
  }
  return events;
}

/** Extract panels from a `defineCEPPanels([...])` call or an array literal. */
function panelsFromExpression(
  expression: t.Expression | undefined,
  source: string,
): CepPanelType[] {
  const array =
    callArgument(expression, "defineCEPPanels") ??
    (expression && t.isArrayExpression(expression) ? expression : undefined);
  if (!array || !t.isArrayExpression(array)) return [];

  const panels: CepPanelType[] = [];
  for (const element of array.elements) {
    if (!element || !t.isExpression(element)) continue;
    const object = t.isCallExpression(element)
      ? callArgument(element, "defineCEPPanel")
      : t.isObjectExpression(element)
        ? element
        : undefined;
    if (!object || !t.isObjectExpression(object)) continue;
    const id = stringValue(propertyInitializer(object, "id"));
    const panelSource = slice(source, object);
    if (id && panelSource !== undefined) {
      panels.push({ id, source: panelSource });
    }
  }
  return panels;
}

/** Extract the custom events declared in a config source (inline or dedicated). */
export function extractEvents(source: string): CepEventType[] {
  const file = parseModule(source);
  const expression = exportedExpression(file);
  const direct = eventsFromExpression(expression, source);
  if (direct.length > 0) return direct;
  const cep = defineCepObject(expression);
  return cep ? eventsFromExpression(propertyInitializer(cep, "events"), source) : [];
}

/** Extract the panel ids declared in a config source (inline or dedicated). */
export function extractPanels(source: string): CepPanelType[] {
  const file = parseModule(source);
  const expression = exportedExpression(file);
  const direct = panelsFromExpression(expression, source);
  if (direct.length > 0) return direct;
  const cep = defineCepObject(expression);
  return cep ? panelsFromExpression(propertyInitializer(cep, "panels"), source) : [];
}

/** The resolved bundle fields emitted into the generated types. */
export interface ResolvedCepTypeValues {
  bundleId?: string;
  bundleName?: string;
  bundleVersion?: string;
  tag?: string;
}

/** Extract the `bundleId` declared in a `cep.config.*` source. */
export function extractBundleId(source: string): string | undefined {
  const file = parseModule(source);
  const cep = defineCepObject(exportedExpression(file));
  return cep ? stringValue(propertyInitializer(cep, "bundleId")) : undefined;
}

/** Extract the bundle/`packageJson` options declared in a `cep.config.*` source. */
export function extractProjectOptions(source: string): {
  bundleId?: string;
  bundleName?: string;
  bundleVersion?: string;
  tag?: string;
  packageJson?: boolean | { enabled?: boolean; path?: string };
} {
  const file = parseModule(source);
  const cep = defineCepObject(exportedExpression(file));
  if (!cep) return {};

  const options: {
    bundleId?: string;
    bundleName?: string;
    bundleVersion?: string;
    tag?: string;
    packageJson?: boolean | { enabled?: boolean; path?: string };
  } = {};
  for (const key of ["bundleId", "bundleName", "bundleVersion", "tag"] as const) {
    const value = stringValue(propertyInitializer(cep, key));
    if (value !== undefined) options[key] = value;
  }

  const packageJson = propertyInitializer(cep, "packageJson");
  if (packageJson) {
    if (t.isBooleanLiteral(packageJson)) {
      options.packageJson = packageJson.value;
    } else if (t.isObjectExpression(packageJson)) {
      const path = stringValue(propertyInitializer(packageJson, "path"));
      const enabled = propertyInitializer(packageJson, "enabled");
      options.packageJson = {
        ...(path !== undefined ? { path } : {}),
        ...(enabled && t.isBooleanLiteral(enabled) && !enabled.value ? { enabled: false } : {}),
      };
    }
  }
  return options;
}

/** The bundle `type` declarations (indented; optionally `export`ed). */
function bundleTypeLines(values: ResolvedCepTypeValues, indent = "", exported = false): string[] {
  const lines: string[] = [];
  const kw = exported ? "export " : "";
  const push = (doc: string, name: string, value: string): void => {
    lines.push(`${indent}/** ${doc} */`);
    lines.push(`${indent}${kw}type ${name} = ${JSON.stringify(value)};`);
  };
  if (values.bundleId) push("The extension bundle id.", "CepBundleId", values.bundleId);
  if (values.bundleVersion) {
    push("The extension bundle version.", "CepBundleVersion", values.bundleVersion);
  }
  if (values.bundleName) push("The extension bundle name.", "CepBundleName", values.bundleName);
  if (values.tag) push("The release tag.", "CepTag", values.tag);
  return lines;
}

/** The `CepPanels`/`CepPanelId` declarations (indented; optionally `export`ed). */
function panelTypeLines(panels: CepPanelType[], indent = "", exported = false): string[] {
  const kw = exported ? "export " : "";
  if (panels.length === 0) {
    return [
      `${indent}${kw}type CepPanels = Record<string, never>;`,
      `${indent}${kw}type CepPanelId = never;`,
    ];
  }
  const lines = [`${indent}${kw}type CepPanels = {`];
  for (const panel of panels) {
    lines.push(`${indent}    ${JSON.stringify(panel.id)}: CepPanelConfig & ${panel.source};`);
  }
  lines.push(`${indent}};`, `${indent}${kw}type CepPanelId = keyof CepPanels;`);
  return lines;
}

/** Render the generated `cep.types.gen.ts` source. */
export function renderCepTypes(
  events: CepEventType[],
  panels: CepPanelType[],
  values: ResolvedCepTypeValues = {},
): string {
  const eventLines = events
    .map((event) => {
      const doc = event.description ? `    /** ${event.description} */\n` : "";
      return `${doc}    ${JSON.stringify(event.name)}: customEvent<${event.payload}>(),`;
    })
    .join("\n");
  const customEventImport =
    events.length > 0 ? "import { customEvent } from '@tochii/cep/panel';\n" : "";
  const panelLines = panelTypeLines(panels, "", true);
  const bundleLines = bundleTypeLines(values, "", true);
  const bundleBlock = bundleLines.length > 0 ? `\n${bundleLines.join("\n")}\n` : "";
  return `/* AUTO-GENERATED by \`cep-config types\` (@tochii/cep). Do not edit. */
${customEventImport}import type { CepPanelConfig, CepProjectConfig } from '@tochii/cep/config';

/** Custom host-to-panel events declared in the config. */
export const cepEvents = {
${eventLines}
} as const;

/** The custom-event payload map (pass to \`createPanelClient\`). */
export type CepCustomEvents = typeof cepEvents;

/** The panels declared in the config (extending \`CepPanelConfig\`). */
${panelLines.join("\n")}
${bundleBlock}
/** The extension config, narrowed to this project's values. */
export type CepConfig = Omit<CepProjectConfig, 'bundleId' | 'events'> & {
    bundleId: ${values.bundleId ? "CepBundleId" : "string"};
    events: CepCustomEvents;
};
`;
}

/** Render the ambient `cep.types.d.ts` (global registries) source. */
export function renderCepEnv(
  events: CepEventType[],
  panels: CepPanelType[],
  values: ResolvedCepTypeValues = {},
): string {
  const lines: string[] = [
    "/* AUTO-GENERATED by `cep-config types` (@tochii/cep). Do not edit.",
    ' * Include this file in your tsconfig (e.g. "include": ["src", "cep.types.d.ts"])',
    " * for global custom-event / panel types. */",
    "import type { CepPanelConfig, CepProjectConfig } from '@tochii/cep/config';",
    "",
    "export {};",
    "",
    "declare global {",
    "    /** Custom host-to-panel events declared in the config. */",
    "    interface CepCustomEvents {",
  ];
  for (const event of events) {
    if (event.description) lines.push(`        /** ${event.description} */`);
    lines.push(`        ${JSON.stringify(event.name)}: ${event.payload};`);
  }
  lines.push("    }", "");
  lines.push("    /** The panels declared in the config (extending `CepPanelConfig`). */");
  lines.push(...panelTypeLines(panels, "    "));
  lines.push("");
  lines.push(...bundleTypeLines(values, "    "));
  lines.push("    /** The extension config, narrowed to this project's values. */");
  lines.push("    type CepConfig = Omit<CepProjectConfig, 'bundleId' | 'events'> & {");
  lines.push(`        bundleId: ${values.bundleId ? "CepBundleId" : "string"};`);
  lines.push("        events: CepCustomEvents;");
  lines.push("    };");
  lines.push("}");
  return `${lines.join("\n")}\n`;
}

/**
 * Generate the runtime map + ambient declarations. Panels/events are read from
 * `cep.config.*` (inline, the default) and fall back to the optional
 * `cep.event.config.*` / `cep.panel.config.*` files. The bundle fields are
 * resolved from the config + `package.json`.
 */
export function generateCepTypes(options: GenerateCepTypesOptions = {}): GenerateCepTypesResult {
  const dir = resolve(options.dir ?? process.cwd());
  const projectFile = findConfigFile(dir, CONFIG_FILES.project);
  const eventsFile = findConfigFile(dir, CONFIG_FILES.event);
  const panelsFile = findConfigFile(dir, CONFIG_FILES.panel);

  const projectSource = projectFile ? readConfigSource(projectFile, "project") : undefined;
  const events = eventsFile
    ? extractEvents(readConfigSource(eventsFile, "event"))
    : projectSource
      ? extractEvents(projectSource)
      : [];
  const panels = panelsFile
    ? extractPanels(readConfigSource(panelsFile, "panel"))
    : projectSource
      ? extractPanels(projectSource)
      : [];

  const projectOptions = projectSource ? extractProjectOptions(projectSource) : {};
  const resolved = resolveCepProject(projectOptions, dir);
  const values: ResolvedCepTypeValues = {
    bundleId: resolved.bundleId,
    bundleName: resolved.bundleName,
    bundleVersion: resolved.bundleVersion,
    tag: resolved.tag,
  };

  const outFile = resolve(options.outFile ?? join(dir, "cep.types.gen.ts"));
  const envFile = resolve(options.envFile ?? join(dir, "cep.types.d.ts"));
  writeFileSync(outFile, renderCepTypes(events, panels, values), "utf8");
  writeFileSync(envFile, renderCepEnv(events, panels, values), "utf8");
  return { outFile, envFile, events, panels };
}
