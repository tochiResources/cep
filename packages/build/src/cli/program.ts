/**
 * Shared plumbing for the `cep-*` CLIs, which are config-engine programs
 * (`cepCliEngine.cli.program.create()`).
 */

import { ConfigProgramError } from '@deltabox/toolchain/config';

import { CONFIG_FILES, findConfigFile } from '../gen/config-files.js';
import { resolveCepConfig } from '../project/load.js';
import type { CepProjectConfig } from '../project/types.js';

/**
 * The context every `cep-*` command runs with. `config` holds the loaded config
 * section per scope, which the engine layers env vars and flags over.
 */
export interface CepCliContext {
    /** The directory the CLI runs in. */
    cwd: string;
    /** The loaded config section per scope. */
    config?: Record<string, unknown>;
}

/** The part of a built `ConfigProgram` that {@link runProgram} drives. */
export interface CepProgram {
    invokeAsync(argv?: readonly string[], context?: CepCliContext): Promise<void>;
    formatError(error: unknown): string;
}

/** The scope's description, from its schema metadata. */
export function describe(schema: { description?: string | undefined }): string {
    return schema.description ?? '';
}

/**
 * Load `cep.config.*` (plus the panel/event configs) from `root` into the
 * context as the `scope`'s config section, so the engine layers env vars and
 * flags over it. Returns the resolved config, or `undefined` without a config
 * file.
 */
export async function loadProjectInto(
    context: { cwd: string },
    scope: string,
    root: string
): Promise<CepProjectConfig | undefined> {
    const project = findConfigFile(root, CONFIG_FILES.project)
        ? await resolveCepConfig(root)
        : undefined;
    const host = context as CepCliContext;
    host.config = { ...host.config, [scope]: project ?? {} };
    return project;
}

/** Split `name=value` pairs into a record (`--entry index=src/entry.ts`). */
export function parsePairs(flag: string, list: readonly string[] | undefined): Record<string, string> {
    const pairs: Record<string, string> = {};
    for (const value of list ?? []) {
        const equals = value.indexOf('=');
        if (equals === -1) throw new Error(`${flag} expects name=path, got "${value}"`);
        pairs[value.slice(0, equals)] = value.slice(equals + 1);
    }
    return pairs;
}

/** Split repeatable, comma-separated values (`-i a,b -i c`). */
export function splitList(list: readonly string[] | undefined): string[] {
    return (list ?? []).flatMap(value => value.split(',').filter(Boolean));
}

/**
 * Run a CLI program: parse `process.argv`, run the command and report errors
 * (invalid flags, config validation, command failures) with exit code 1.
 */
export async function runProgram(program: CepProgram): Promise<void> {
    try {
        await program.invokeAsync(process.argv.slice(2), { cwd: process.cwd() });
    } catch (error) {
        console.error(
            error instanceof ConfigProgramError
                ? program.formatError(error)
                : error instanceof Error
                  ? error.message
                  : String(error)
        );
        process.exitCode = 1;
    }
}
