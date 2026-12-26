/**
 * Host → panel notification payloads (the CSEvent push channel).
 *
 * The notification names are namespace-prefixed (`cep.*` by default). The name
 * types are parameterised by that prefix so a consumer can adopt its own
 * namespace (`HostNotificationName<'aetoosb'>`, `HostNotificationMap<'aetoosb'>`)
 * while sharing the payload shapes. The panel receives JSON strings (the host
 * serializes with `JSON.stringify`); `PanelClient.notifications` parses them back.
 */

import type { HostNotificationSuffixes } from '../lib/notifications.js';

export interface HostReadyPayload {
    version: string;
}

export interface HostLogPayload {
    message: string;
    level?: 'info' | 'warn' | 'error';
}

export interface HostNotifyPayload {
    message: string;
    title?: string;
    level?: 'info' | 'warn' | 'error';
}

export interface HostProgressPayload {
    /** 0–100. */
    percent: number;
    message?: string;
    /** Optional session/operation id. */
    session?: string;
}

export interface HostErrorPayload {
    message: string;
    code?: string;
}

export interface HostExportBeginPayload {
    session: string;
    total: number;
    comps: string[];
}

export interface HostExportProgressPayload {
    session: string;
    /** 0–100. */
    percent: number;
    /** Number of compositions processed so far. */
    index: number;
    /** Total compositions in the session. */
    total: number;
    /** The composition just processed. */
    comp?: string;
}

export interface HostExportDonePayload {
    session: string;
    total: number;
    /** `comp/layer (kind)` entries the exporter skipped. */
    skipped: string[];
}

export interface HostSettingsChangedPayload {
    [key: string]: unknown;
}

export interface HostProjectUpdatedPayload {
    [key: string]: unknown;
}

/** Each host notification's payload, keyed by its camelCase name. */
export interface HostNotificationPayloads {
    ready: HostReadyPayload;
    log: HostLogPayload;
    notify: HostNotifyPayload;
    progress: HostProgressPayload;
    error: HostErrorPayload;
    settingsChanged: HostSettingsChangedPayload;
    projectUpdated: HostProjectUpdatedPayload;
    exportBegin: HostExportBeginPayload;
    exportProgress: HostExportProgressPayload;
    exportDone: HostExportDonePayload;
    exportError: HostErrorPayload;
}

/** Every host notification name for a namespace prefix (default `cep`). */
export type HostNotificationName<P extends string = 'cep'> =
    `${P}.${HostNotificationSuffixes[keyof HostNotificationSuffixes]}`;

/** Maps each host notification name to its payload type for a prefix. */
export type HostNotificationMap<P extends string = 'cep'> = {
    [
        K in keyof HostNotificationPayloads as `${P}.${HostNotificationSuffixes[K]}`
    ]: HostNotificationPayloads[K];
};

/** The host payload(s) whose name matches `N`, or `never`. */
type HostPayloadOfName<N extends string, P extends string> = {
    [K in keyof HostNotificationPayloads]: `${P}.${HostNotificationSuffixes[K]}` extends N
        ? HostNotificationPayloads[K]
        : never;
}[keyof HostNotificationPayloads];

/** Payload for a given built-in host notification name (falls back to `unknown`). */
export type HostNotificationPayload<N extends string, P extends string = 'cep'> = [
    HostPayloadOfName<N, P>,
] extends [never]
    ? unknown
    : HostPayloadOfName<N, P>;

/**
 * Project-declared custom host→panel events. Empty by default; the generated
 * `cep.env.d.ts` (from `cep-config types`) augments it so a project's custom
 * events are typed globally without passing `customEvents` everywhere.
 */
declare global {
    interface CepCustomEvents {}
}

/** A map of custom notification name → payload type (registered at client init). */
export type CustomNotificationMap = Record<string, unknown>;

/** Custom notification names registered with a client. */
export type CustomNotificationName<TCustom extends CustomNotificationMap = CustomNotificationMap> =
    keyof TCustom & string;

/** The custom payload(s) whose name matches `N`, or `never`. */
type PayloadOfName<N extends string, T> = {
    [K in keyof T]: K extends N ? T[K] : never;
}[keyof T];

/** Any known notification name (built-in, registered custom, or global). */
export type NotificationName<
    TCustom extends CustomNotificationMap = CustomNotificationMap,
    P extends string = 'cep',
> = HostNotificationName<P> | CustomNotificationName<TCustom> | (keyof CepCustomEvents & string);

/**
 * Resolve a notification name to its payload type: the built-in host map first,
 * then the registered custom map and the global `CepCustomEvents` registry,
 * otherwise `unknown` (for unregistered `string` names). Custom names are
 * registered at client init (see `PanelClientOptions.customEvents`) or globally
 * via the generated `cep.env.d.ts`.
 */
export type NotificationPayload<
    N extends string,
    TCustom extends CustomNotificationMap = CustomNotificationMap,
    P extends string = 'cep',
> = [
    HostPayloadOfName<N, P> | PayloadOfName<N, TCustom> | PayloadOfName<N, CepCustomEvents>,
] extends [never]
    ? unknown
    : HostPayloadOfName<N, P> | PayloadOfName<N, TCustom> | PayloadOfName<N, CepCustomEvents>;
