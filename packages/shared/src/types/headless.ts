/** Headless host panel types. */

/** The sync role a panel took (the headless host owns the port; the UI defers). */
export type SyncRole = 'host' | 'client';

/** The headless host's reported sync state, surfaced via `headless.ping`. */
export interface SyncHostStatus {
    /** `host` when this panel bound the sync port, `client` when it connected. */
    role: SyncRole;
    /** The bound/connected port. */
    port: number;
    /** Running services, e.g. `['ws', 'webhooks']`. */
    services?: string[];
    /** ISO timestamp of the report. */
    at?: string;
}

/** Status reported by the invisible host panel's `headless.ping`. */
export interface HeadlessStatus {
    /** Always `true` when the host script answered. */
    ready: boolean;
    /** Discriminates the headless host from the UI panel. */
    mode: 'headless';
    /** The host OS (`$.os`). */
    os: string;
    /** The reported sync state, when the headless host has started its services. */
    sync?: SyncHostStatus;
}
