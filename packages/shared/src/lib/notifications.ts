/**
 * Host ↔ panel CSEvent names (the push channel).
 *
 * ExtendScript raises these with `CSXSEvent` and the panel subscribes through
 * `PanelClient.notifications`. The strings cross the CEP boundary, so keep them
 * stable — they are part of the wire contract.
 *
 * The names are namespace-prefixed (`cep.*` by default). A consumer can adopt a
 * different namespace (e.g. `aetoosb.*`) by calling {@link configureNotifications}
 * with {@link createHostNotifications} — the {@link notify} helpers then raise the
 * configured names.
 */

/** The dotted suffix for each host notification, keyed by its camelCase name. */
export const HOST_NOTIFICATION_SUFFIXES = {
    ready: 'ready',
    log: 'log',
    notify: 'notify',
    progress: 'progress',
    error: 'error',
    settingsChanged: 'settings.changed',
    projectUpdated: 'project.updated',
    exportBegin: 'export.begin',
    exportProgress: 'export.progress',
    exportDone: 'export.done',
    exportError: 'export.error',
} as const;

export type HostNotificationSuffixes = typeof HOST_NOTIFICATION_SUFFIXES;

/** The fully-qualified host notification names for a namespace prefix. */
export interface HostNotificationNames {
    /** The host script finished installing and the bridge is live. */
    ready: string;
    /** A generic log line (level-tagged). */
    log: string;
    /** A user-facing notification (toast/alert). */
    notify: string;
    /** Coarse progress for any long operation (0–100). */
    progress: string;
    /** A recoverable error surfaced to the panel. */
    error: string;
    /** Settings were written by the host. */
    settingsChanged: string;
    /** The project database/manifest changed. */
    projectUpdated: string;
    /** An export session started. */
    exportBegin: string;
    /** An export session advanced (one comp per tick). */
    exportProgress: string;
    /** An export session finished. */
    exportDone: string;
    /** An export session failed. */
    exportError: string;
}

/** Build the host notification names for a namespace prefix (e.g. `cep`). */
export function createHostNotifications(prefix: string): HostNotificationNames {
    return {
        ready: prefix + '.ready',
        log: prefix + '.log',
        notify: prefix + '.notify',
        progress: prefix + '.progress',
        error: prefix + '.error',
        settingsChanged: prefix + '.settings.changed',
        projectUpdated: prefix + '.project.updated',
        exportBegin: prefix + '.export.begin',
        exportProgress: prefix + '.export.progress',
        exportDone: prefix + '.export.done',
        exportError: prefix + '.export.error',
    };
}

/** The default host notification names (`cep.*`). */
export const HOST_NOTIFICATIONS = createHostNotifications('cep');

let activeNotifications: HostNotificationNames = HOST_NOTIFICATIONS;

/**
 * Override the host notification names raised by the {@link notify} helpers (and
 * the `ready` event published by {@link installBridge}). Call once during host
 * setup, before installing the bridge.
 */
export function configureNotifications(names: HostNotificationNames): void {
    activeNotifications = names;
}

/** The active host notification names. */
export function notifications(): HostNotificationNames {
    return activeNotifications;
}

/** Restore the default names (tests). */
export function resetNotifications(): void {
    activeNotifications = HOST_NOTIFICATIONS;
}
