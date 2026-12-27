/**
 * The config engines (`@deltabox/toolchain/config`) bound to the cep schemas.
 *
 * - {@link cepConfigEngine}: the `cep.config.*` file. Generates its JSON Schema
 *   and its reference docs.
 * - {@link cepCliEngine}: one scope per `cep-*` CLI. Builds the CLI programs and
 *   generates the CLI reference.
 */

import { createConfigEngine } from '@deltabox/toolchain/config';
import { z } from 'zod';

import { cepCliScopes } from './cli.js';
import { cepProjectSchema } from './project.js';

/** The engines' env-var prefix (path-derived names are turned off, see {@link explicitEnvOnly}). */
export const CEP_ENV_PREFIX = 'CEP_';

type Meta = Record<string, unknown>;

function metaOf(schema: z.ZodType): Meta | undefined {
    return z.globalRegistry.get(schema) as Meta | undefined;
}

function withMeta<T extends z.ZodType>(schema: T, meta: Meta | undefined): T {
    return meta ? (schema.meta(meta) as T) : schema;
}

/**
 * Read only the explicit `envName`s from the environment. The engine otherwise
 * falls back to a name derived from each field's path (`CEP_PORT`,
 * `CEP_BUNDLEID`, …), which differs between commands for the same setting and
 * is undocumented; every field without an `envName` gets `envExpose: false`.
 */
export function explicitEnvOnly<T extends z.ZodType>(schema: T): T {
    const meta = metaOf(schema);
    // Wrappers are walked only around objects; a wrapped leaf (`z.string()
    // .optional().meta({ envName })`) carries its meta on the wrapper.
    if (schema instanceof z.ZodOptional) {
        const inner = schema.unwrap() as z.ZodType;
        if (!(inner instanceof z.ZodObject)) return markLeaf(schema, meta);
        return withMeta(explicitEnvOnly(inner).optional(), meta) as never;
    }
    if (schema instanceof z.ZodDefault) {
        const inner = schema.unwrap() as z.ZodType;
        if (!(inner instanceof z.ZodObject)) return markLeaf(schema, meta);
        const value = schema._zod.def.defaultValue;
        return withMeta(explicitEnvOnly(inner).default(value as never), meta) as never;
    }
    if (schema instanceof z.ZodObject) {
        const shape: Record<string, z.ZodType> = {};
        for (const [key, child] of Object.entries(schema.shape as Record<string, z.ZodType>)) {
            shape[key] = explicitEnvOnly(child);
        }
        return withMeta(schema.extend(shape), meta) as never;
    }
    return markLeaf(schema, meta);
}

function markLeaf<T extends z.ZodType>(schema: T, meta: Meta | undefined): T {
    if (meta?.envName !== undefined || meta?.envExpose !== undefined) return schema;
    return schema.meta({ ...meta, envExpose: false }) as T;
}

const cliScopes = Object.fromEntries(
    Object.entries(cepCliScopes).map(([name, scope]) => [name, explicitEnvOnly(scope)])
) as typeof cepCliScopes;

/** The `cep.config.*` engine. */
export const cepConfigEngine = createConfigEngine({
    schema: cepProjectSchema,
    envPrefix: CEP_ENV_PREFIX,
});

/** The `cep-*` CLI engine. */
export const cepCliEngine = createConfigEngine({
    schema: cliScopes,
    envPrefix: CEP_ENV_PREFIX,
});
