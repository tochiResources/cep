/**
 * Host → panel push channel.
 *
 * ExtendScript cannot open a socket and the panel cannot be reached directly, so
 * the host raises CEP notifications with the `CSXSEvent` class Adobe exposes
 * through the `PlugPlugExternalObject` external object. {@link notify} is a
 * best-effort no-op when that external object is unavailable (vitest, non-CEP
 * hosts), so callers never need to guard — they just fire and forget.
 *
 * ES3-safe: class-free, index-loop only, no `for…of`/`let`/`const`.
 */

import type { CryptoConfig, CryptoProvider } from '../types/crypto.js';
import type {
    HostErrorPayload,
    HostExportBeginPayload,
    HostExportDonePayload,
    HostExportProgressPayload,
    HostLogPayload,
    HostNotifyPayload,
    HostProgressPayload,
    HostProjectUpdatedPayload,
    HostSettingsChangedPayload,
} from '../types/notifications.js';
import { createJsCryptoProvider, seal } from './crypto/index.js';
import { globalScope } from './host.js';
import { notifications } from './notifications.js';

interface CSXSEventInstance {
    type: string;
    data: unknown;
    dispatch(): void;
}

interface NotifierScope {
    ExternalObject?: new (lib: string) => unknown;
    CSXSEvent?: new () => CSXSEventInstance;
}

let eventCtor: (new () => CSXSEventInstance) | null = null;
let installed = false;
let notifyCrypto: { key: string; provider: CryptoProvider } | null = null;

/**
 * Configure transport encryption for host→panel events (pre-shared 32-byte key).
 * When set, every {@link notify} payload is sealed; pass `null` to disable.
 */
export function configureNotifyCrypto(config?: CryptoConfig | null): void {
    notifyCrypto = config
        ? { key: config.key, provider: config.provider ?? createJsCryptoProvider() }
        : null;
}

/**
 * Load `PlugPlugExternalObject` and cache the `CSXSEvent` constructor.
 *
 * Pass a `scope` to inject a mock (tests) and an optional `crypto` config to
 * enable transport encryption. Returns whether the push channel is available.
 */
export function installNotifier(scope?: NotifierScope, crypto?: CryptoConfig): boolean {
    if (crypto) configureNotifyCrypto(crypto);
    if (installed && eventCtor) return true;
    const g = (scope ?? (globalScope() as NotifierScope)) as NotifierScope;
    if (g.CSXSEvent) {
        eventCtor = g.CSXSEvent;
        installed = true;
        return true;
    }
    if (g.ExternalObject) {
        try {
            new g.ExternalObject('lib:PlugPlugExternalObject');
        } catch (error) {
            /* external object unavailable on this host */
        }
        if (g.CSXSEvent) {
            eventCtor = g.CSXSEvent;
            installed = true;
            return true;
        }
    }
    return false;
}

/**
 * Dispatch a host event. Objects are JSON-serialized (CSXSEvent data is a
 * string) and sealed when a crypto config is set; returns `false` when the push
 * channel is unavailable.
 */
export function notify(type: string, data?: unknown): boolean {
    if (!eventCtor && !installNotifier()) return false;
    const ctor = eventCtor;
    if (!ctor) return false;
    try {
        const event = new ctor();
        event.type = type;
        const payload =
            typeof data === 'string' ? data : JSON.stringify(data === undefined ? null : data);
        event.data = notifyCrypto
            ? JSON.stringify(seal(notifyCrypto.provider, notifyCrypto.key, payload))
            : payload;
        event.dispatch();
        return true;
    } catch (error) {
        return false;
    }
}

/** Raise a coarse progress event. */
export function notifyProgress(percent: number, message?: string): boolean {
    const payload: HostProgressPayload = { percent: percent };
    if (message !== undefined) payload.message = message;
    return notify(notifications().progress, payload);
}

/** Raise a log line. */
export function notifyLog(message: string, level?: HostLogPayload['level']): boolean {
    const payload: HostLogPayload = { message: message };
    if (level !== undefined) payload.level = level;
    return notify(notifications().log, payload);
}

/** Raise a recoverable error. */
export function notifyError(message: string, code?: string): boolean {
    const payload: HostErrorPayload = { message: message };
    if (code !== undefined) payload.code = code;
    return notify(notifications().error, payload);
}

/** Raise a user-facing notification. */
export function notifyMessage(payload: HostNotifyPayload): boolean {
    return notify(notifications().notify, payload);
}

/** Raise the start of an export session. */
export function notifyExportBegin(payload: HostExportBeginPayload): boolean {
    return notify(notifications().exportBegin, payload);
}

/** Raise an export progress tick. */
export function notifyExportProgress(payload: HostExportProgressPayload): boolean {
    return notify(notifications().exportProgress, payload);
}

/** Raise the end of an export session. */
export function notifyExportDone(payload: HostExportDonePayload): boolean {
    return notify(notifications().exportDone, payload);
}

/** Raise a failed export session. */
export function notifyExportError(payload: HostErrorPayload): boolean {
    return notify(notifications().exportError, payload);
}

/** Raise a settings-changed event. */
export function notifySettingsChanged(payload: HostSettingsChangedPayload): boolean {
    return notify(notifications().settingsChanged, payload);
}

/** Raise a project-updated event. */
export function notifyProjectUpdated(payload: HostProjectUpdatedPayload): boolean {
    return notify(notifications().projectUpdated, payload);
}

/** Reset the cached constructor (tests). */
export function resetNotifier(): void {
    eventCtor = null;
    installed = false;
    notifyCrypto = null;
}
