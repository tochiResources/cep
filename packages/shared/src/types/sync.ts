/**
 * Panel sync/webhook types.
 *
 * The panel broadcasts change/export events to external apps over a local
 * WebSocket server (owned by the panel Node layer) and to configured webhook
 * URLs. The hub is transport-agnostic: a {@link SyncTransport} carries the
 * broadcast and a {@link WebhookEmitter} fans out HTTP notifications.
 */

import type { SYNC_EVENTS } from '../sync/events.js';
import type { CryptoConfig } from './crypto.js';

export type SyncEventName = (typeof SYNC_EVENTS)[keyof typeof SYNC_EVENTS];

export interface ExportStartedPayload {
    session: string;
    total: number;
    comps: string[];
}

export interface ExportProgressPayload {
    session: string;
    /** 0–100. */
    percent: number;
    index: number;
    total: number;
    comp?: string;
}

export interface ExportDonePayload {
    session: string;
    total: number;
    rows: number;
    skipped: string[];
}

export interface ExportErrorPayload {
    session?: string;
    message: string;
    code?: string;
}

export interface StoryboardReadyPayload {
    osbPath: string;
    objectCount: number;
    copied: number;
}

/** A project handshake delivered to a sync provider (editor). */
export interface SyncHandshake {
    /** Provider-specific message type, e.g. `provider.handshake`. */
    type: string;
    projectFolder: string;
    mapsetPath: string;
    osbPath: string;
    osuPath: string;
    assetsFolder: string;
    backgroundPath: string;
}

export interface SyncHandshakeInput {
    projectFolder: string;
    mapsetPath: string;
    osbPath: string;
    osuPath?: string;
    assetsFolder?: string;
    backgroundPath?: string;
}

/** An external app the panel syncs with over a local socket. */
export interface SyncProvider {
    /** Stable id, e.g. `my-app`. */
    id: string;
    /** Human-readable name. */
    name: string;
    /** Default local WebSocket port this provider listens on. */
    port: number;
    /** Build the project handshake this provider expects. */
    buildHandshake(input: SyncHandshakeInput): SyncHandshake;
}

/** A registry of sync providers (register/list/get). */
export interface SyncProviderRegistry {
    register(provider: SyncProvider): () => void;
    get(id: string): SyncProvider | undefined;
    list(): SyncProvider[];
}

export interface ProjectUpdatedPayload {
    projectId?: string;
    projectName?: string;
    path?: string;
    /** Id of the provider this handshake targets. */
    provider?: string;
    handshake?: SyncHandshake;
    [key: string]: unknown;
}

export interface SettingsChangedPayload {
    [key: string]: unknown;
}

export interface SyncEventMap {
    'export.started': ExportStartedPayload;
    'export.progress': ExportProgressPayload;
    'export.done': ExportDonePayload;
    'export.error': ExportErrorPayload;
    'storyboard.ready': StoryboardReadyPayload;
    'project.updated': ProjectUpdatedPayload;
    'settings.changed': SettingsChangedPayload;
}

/** A published sync event, serialized for the wire. */
export interface SyncEnvelope<T = unknown> {
    event: SyncEventName;
    at: string;
    payload: T;
}

export interface WebhookTarget {
    url: string;
    /** Only deliver these events (default: all). */
    events?: SyncEventName[];
}

export interface WebhookDelivery {
    url: string;
    ok: boolean;
    status?: number;
    error?: string;
}

export type WebhookFetch = (
    url: string,
    init: { method: string; headers: Record<string, string>; body: string }
) => Promise<{ ok: boolean; status: number }>;

export interface WebhookEmitterOptions {
    targets: WebhookTarget[];
    /** Fetch implementation (defaults to the global `fetch`). */
    fetch?: WebhookFetch;
    /** Extra headers merged into every request. */
    headers?: Record<string, string>;
    now?(): Date;
    /** Seal the request body end-to-end with this pre-shared key. */
    crypto?: CryptoConfig;
}

export interface WebhookEmitter {
    emit<N extends SyncEventName>(event: N, payload: SyncEventMap[N]): Promise<WebhookDelivery[]>;
}

export type SyncStatus = 'stopped' | 'running';

/** A broadcast channel to connected external apps (e.g. the panel WS server). */
export interface SyncTransport {
    broadcast(text: string): void;
    close?(): void;
}

export interface SyncHubOptions {
    webhooks?: WebhookEmitter;
    transport?: SyncTransport;
    now?(): Date;
}

export interface SyncHub {
    status(): SyncStatus;
    start(): void;
    stop(): void;
    /** Subscribe to locally-published envelopes (returns an unsubscribe). */
    subscribe(handler: (envelope: SyncEnvelope) => void): () => void;
    /** Broadcast + emit webhooks; returns the webhook deliveries. */
    publish<N extends SyncEventName>(
        event: N,
        payload: SyncEventMap[N]
    ): Promise<WebhookDelivery[]>;
}

/** A message exchanged over the encrypted sync WebSocket. */
export interface SyncSocketMessage {
    type: string;
    [key: string]: unknown;
}

export interface SyncServerOptions {
    port: number;
    host?: string;
    /** Seal frames end-to-end; omit for plaintext (crypto is opt-in). */
    crypto?: CryptoConfig;
    onConnect?(clientId: number): void;
    onMessage?(message: SyncSocketMessage, clientId: number): void;
}

export interface SyncServer {
    readonly port: number;
    readonly clientCount: number;
    /** Seal + send a message to every connected client. */
    broadcast(message: unknown): void;
    close(): Promise<void>;
    /** Synchronously drop every client + the listener (panel teardown). */
    forceClose(): void;
}

export interface SyncClientOptions {
    url: string;
    /** Seal frames end-to-end; omit for plaintext (crypto is opt-in). */
    crypto?: CryptoConfig;
    onMessage?(message: SyncSocketMessage): void;
    onOpen?(): void;
    onClose?(): void;
}

export interface SyncClient {
    send(message: unknown): void;
    close(): void;
    /** Synchronously destroy the socket (panel teardown). */
    forceClose(): void;
}

/** Which side of the sync socket a panel took. */
export type SyncPanelRole = 'host' | 'client';

export interface SyncCoordinatorStatus {
    role?: SyncPanelRole;
    port: number;
    running: boolean;
}

export interface SyncCoordinatorOptions {
    /** The configured sync port. */
    port: number;
    /**
     * Ping the headless host. `sync` present means the host already bound the
     * sync server, so this panel connects instead of binding a second one.
     */
    ping(): Promise<{ ready: boolean; sync?: unknown }>;
    /** Start the local server (host role). Returns the bound port. */
    startServer(): Promise<{ port: number }>;
    /** Connect to the already-running server (client role). */
    connect?(port: number): Promise<void>;
    /** Tear down the local server (host role). */
    stopServer?(): Promise<void>;
    /** Disconnect the client (client role). */
    disconnect?(): Promise<void>;
    onServer?(server: { port: number }): void;
}

/** Decides whether this panel hosts or connects to the sync server. */
export interface SyncCoordinator {
    start(): Promise<SyncCoordinatorStatus>;
    stop(): Promise<void>;
    status(): SyncCoordinatorStatus;
}
