/**
 * Panel file logging.
 *
 * Writes everything the panel logs to an organized `logs/` folder under the
 * user-data folder:
 *
 * - `logs/errors.log` — every error-level entry (toasts, caught errors, console.error).
 * - `logs/cep.log`    — the full chronological log (all levels + console output).
 *
 * The folder defaults to `<userData>/tochiResources/cep/logs`
 * (`%APPDATA%/tochiResources/cep/logs` on Windows, the equivalent on macOS) and
 * can be overridden by the host. The filesystem is injected so the formatter and
 * sink are unit-testable; when CEP Node is unavailable the logger is a no-op.
 */

import { HOST_NOTIFICATIONS } from '@tochii/cep-shared/notifications';

import { isNodeAvailable, requireModule } from './node.js';

export type LogLevel = 'debug' | 'info' | 'success' | 'warn' | 'error';
export type LogStream = 'errors' | 'cep';

/** The subset of Node `fs` the file logger uses. */
export interface LogFs {
    existsSync(path: string): boolean;
    mkdirSync(path: string, options?: { recursive?: boolean }): unknown;
    statSync(path: string): { size: number };
    appendFileSync(path: string, data: string): void;
    renameSync(from: string, to: string): void;
}

export interface FileLogger {
    /** Append one entry to a named log file. */
    write(stream: LogStream, level: LogLevel, message: string, detail?: string): void;
}

export const LOG_FILES: Record<LogStream, string> = { errors: 'errors.log', cep: 'cep.log' };

const DEFAULT_MAX_BYTES = 1_000_000;

/** Format a single log line (`[ISO] [LEVEL] message`). */
export function formatLogLine(level: LogLevel, message: string, at: Date = new Date()): string {
    return `[${at.toISOString()}] [${level.toUpperCase()}] ${message}`;
}

function indentBlock(text: string): string {
    return text
        .split(/\r?\n/)
        .map(line => `    ${line}`)
        .join('\n');
}

/** Build a file logger over an injected `fs` + folder. Never throws. */
export function createFileLogger(
    fs: LogFs,
    dir: string,
    maxBytes: number = DEFAULT_MAX_BYTES
): FileLogger {
    return {
        write(stream, level, message, detail) {
            try {
                const path = `${dir}/${LOG_FILES[stream]}`;
                fs.mkdirSync(dir, { recursive: true });
                if (fs.existsSync(path) && fs.statSync(path).size > maxBytes) {
                    try {
                        fs.renameSync(path, `${path}.1`);
                    } catch {
                        /* rotation is best-effort */
                    }
                }
                const block = detail ? `\n${indentBlock(detail)}` : '';
                fs.appendFileSync(path, `${formatLogLine(level, message)}${block}\n`);
            } catch {
                /* logging must never break the panel */
            }
        },
    };
}

/** The default logs folder (`<userData>/tochiResources/cep/logs`). */
export function defaultLogsDir(env: { APPDATA?: string } | undefined, homeDir?: string): string {
    const base = env?.APPDATA ?? (homeDir ? `${homeDir}/Library/Application Support` : '');
    return base ? `${base.replace(/\\/g, '/')}/tochiResources/cep/logs` : '';
}

let active: FileLogger | null = null;
let installed = false;

/** Replace the active logger (tests / explicit host path). */
export function configureLogging(logger: FileLogger | null): void {
    active = logger;
}

/** Whether {@link installLogging} has run. */
export function isLoggingInstalled(): boolean {
    return installed;
}

/** Append to `cep.log` (the full log). */
export function writeCep(level: LogLevel, message: string, detail?: string): void {
    active?.write('cep', level, message, detail);
}

/** Append to `errors.log` and mirror it to `cep.log`. */
export function writeError(level: LogLevel, message: string, detail?: string): void {
    active?.write('errors', level, message, detail);
    active?.write('cep', level, message, detail);
}

interface ConsoleLike {
    log?(...args: unknown[]): void;
    info?(...args: unknown[]): void;
    warn?(...args: unknown[]): void;
    error?(...args: unknown[]): void;
    debug?(...args: unknown[]): void;
}

function safeStringify(value: unknown): string {
    if (typeof value === 'string') return value;
    try {
        return JSON.stringify(value) ?? String(value);
    } catch {
        return String(value);
    }
}

function toMessage(args: readonly unknown[]): string {
    return args.map(safeStringify).join(' ');
}

function patchConsole(target: ConsoleLike): void {
    const methods: Array<[keyof ConsoleLike, LogLevel]> = [
        ['debug', 'debug'],
        ['log', 'info'],
        ['info', 'info'],
        ['warn', 'warn'],
        ['error', 'error'],
    ];
    for (const [method, level] of methods) {
        const original = target[method];
        if (typeof original !== 'function') continue;
        target[method] = ((...args: unknown[]) => {
            (original as (...a: unknown[]) => void).apply(target, args);
            const line = toMessage(args);
            if (level === 'error') writeError('error', line);
            else writeCep(level, line);
        }) as never;
    }
}

export interface InstallLoggingOptions {
    /** Explicit logs folder (e.g. from the host's settings paths). */
    dir?: string;
    /** Injected filesystem (tests). */
    fs?: LogFs;
    /** Environment override for the default folder (tests). */
    env?: { APPDATA?: string };
    /** Home directory override for the default folder (macOS). */
    homeDir?: string;
    /** Console to mirror into `cep.log`. */
    console?: ConsoleLike;
    maxBytes?: number;
}

/**
 * Resolve the logs folder, create the file logger and mirror `console` into
 * `cep.log`. Returns whether file logging is active. Idempotent.
 */
export function installLogging(options: InstallLoggingOptions = {}): boolean {
    if (installed) return active !== null;
    installed = true;

    let fs = options.fs;
    let env = options.env;
    let homeDir = options.homeDir;
    if (!fs && isNodeAvailable()) {
        try {
            fs = requireModule<LogFs>('fs');
            if (!env) env = requireModule<{ env: { APPDATA?: string } }>('process')?.env;
            if (!homeDir) homeDir = requireModule<{ homedir(): string }>('os')?.homedir();
        } catch {
            fs = undefined;
        }
    }

    const dir = options.dir ?? defaultLogsDir(env, homeDir);
    if (fs && dir) {
        active = createFileLogger(fs, dir, options.maxBytes);
        const target = options.console ?? (typeof console !== 'undefined' ? console : undefined);
        if (target) patchConsole(target);
    }
    return active !== null;
}

/** Host→panel bridge shape the log bridge needs (avoids a hard client import). */
export interface LogNotificationSource {
    notifications: { on(type: string, handler: (payload: unknown) => void): () => void };
}

/** Mirror host log/error notifications into the log files. Returns an unsubscribe. */
export function installHostLogBridge(source: LogNotificationSource): () => void {
    const offLog = source.notifications.on(HOST_NOTIFICATIONS.log, payload => {
        const data = payload as { message?: string; level?: LogLevel } | undefined;
        if (data?.message) writeCep(data.level ?? 'info', data.message);
    });
    const offError = source.notifications.on(HOST_NOTIFICATIONS.error, payload => {
        const data = payload as { message?: string; code?: string } | undefined;
        if (data?.message) {
            writeError('error', data.code ? `${data.message} (${data.code})` : data.message);
        }
    });
    return () => {
        offLog();
        offError();
    };
}
