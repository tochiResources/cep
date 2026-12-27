/** Panel-side (CEP) bridge + runtime client types. */

import type { HostTheme } from '../lib/csinterface/environment.js';
import type { CSInterface } from '../lib/csinterface/interface.js';
import type { BridgeResponse } from './bridge.js';
import type { CryptoConfig } from './crypto.js';
import type { ContextMenu, HostCapabilities, HostEnvironment } from './csinterface.js';
import type { HeadlessStatus, SyncHostStatus } from './headless.js';
import type { HostAppInfo, HostProjectInfo } from './host-info.js';
import type {
    CustomNotificationMap,
    NotificationName,
    NotificationPayload,
} from './notifications.js';

/** Evaluate an ExtendScript snippet in the host; resolves with its string result. */
export type PanelEvalScript = (script: string) => Promise<string>;

export interface PanelClientOptions<TCustom extends CustomNotificationMap = CustomNotificationMap> {
    /** Host evaluator (e.g. a CSInterface `evalScript` promise wrapper). */
    evalScript: PanelEvalScript;
    /**
     * Register custom host→panel events at init: a map of name → payload type, or
     * a callback returning one. The client's event methods then infer the custom
     * names + payloads. Build the map with `customEvent<T>()`.
     */
    customEvents?: TCustom | (() => TCustom);
    /** Pre-shared key for decrypting sealed host→panel events. */
    crypto?: CryptoConfig;
    /**
     * The host dispatch global to call (default `cep_dispatch`). Match the
     * `dispatchName` passed to the host's `installBridge`.
     */
    dispatchName?: string;
    /**
     * Build the error thrown when a bridge call fails (default: a `BridgeError`
     * with code `bridge_failed`). Use it to throw your project's own error type.
     */
    createError?: (message: string, details: PanelBridgeErrorDetails) => Error;
    /**
     * The host script to check, and reload once, when a call gets an empty reply:
     * a path relative to the extension folder (or absolute). Default: this
     * extension's `ScriptPath` in `CSXS/manifest.xml`.
     */
    hostScript?: string;
    /**
     * Diagnose an empty reply (default `true`): check that the dispatch global
     * exists and, when it does not, report why the host script failed to load.
     */
    diagnose?: boolean;
}

/** What went wrong in a failed bridge call, passed to `createError`. */
export interface PanelBridgeErrorDetails {
    /** The event that was called. */
    event: string;
    /**
     * `no_response`, `invalid_response`, `host_script_failed` (the host script
     * threw while loading, so the dispatch global was never defined), or the
     * host's error code for `ok: false`.
     */
    reason: string;
    /** The first 200 characters of an invalid response. */
    response?: string;
    /** `host_script_failed`: the host error's line. */
    line?: number;
    /** `host_script_failed`: the host error's message. */
    message?: string;
    /** `host_script_failed`: the file the host error came from, as the host reports it. */
    fileName?: string;
    /** `host_script_failed`: the host script that was checked. */
    script?: string;
}

/**
 * The panel client: the single surface the frontend uses for host interaction.
 * It bundles the CEP runtime (CSInterface/CSEvent/fs/menus/theme) with typed event
 * wrappers over the host dispatch function.
 */
export interface PanelClient<
    TCustom extends CustomNotificationMap = CustomNotificationMap,
    P extends string = 'cep',
> {
    /** The raw evaluator (for ad-hoc ExtendScript). */
    evalScript: PanelEvalScript;

    /** Custom event names registered at init (introspection). */
    readonly customEvents: readonly string[];

    /** Invoke a bridge event, returning the raw response envelope. */
    dispatch<T = unknown>(event: string, payload?: unknown): Promise<BridgeResponse<T>>;
    /**
     * Forget the cached host check, so the next empty reply checks (and reloads)
     * the host script again. Call it from a "Retry" action.
     */
    resetHostCheck(): void;
    /** Invoke an event and unwrap `data`, throwing on `ok: false`. */
    call<T = unknown>(event: string, payload?: unknown): Promise<T>;
    /** Evaluate a JSON-producing script and parse the result. */
    evalJson<T = unknown>(script: string): Promise<T | undefined>;

    /** Panel-side events (progress, notifications, …). */
    on(event: string, handler: (payload: unknown) => void): () => void;
    emit(event: string, payload?: unknown): void;

    /**
     * Host → panel push channel. The host raises `CSXSEvent`s; this parses their
     * JSON payloads and dispatches to the typed handler. Custom names are
     * registered at client init (`PanelClientOptions.customEvents`) and their
     * payloads are inferred; any other string is accepted with an `unknown`
     * payload.
     */
    notifications: {
        on<N extends NotificationName<TCustom, P> | (string & {})>(
            type: N,
            handler: (payload: NotificationPayload<N, TCustom, P>) => void
        ): () => void;
        once<N extends NotificationName<TCustom, P> | (string & {})>(
            type: N,
            handler: (payload: NotificationPayload<N, TCustom, P>) => void
        ): () => void;
    };

    /** Typed host calls: app/project introspection + native alert. */
    host: {
        info(): Promise<HostAppInfo>;
        /** Active project file info (name + absolute `.aep` path/folder). */
        project(): Promise<HostProjectInfo>;
        version(): Promise<string>;
        events(): Promise<string[]>;
        alert(message: string, title?: string): Promise<{ shown: boolean }>;
    };

    /** The invisible host panel. */
    headless: {
        /** Ping the headless host script (confirms the bridge is alive). */
        ping(): Promise<HeadlessStatus>;
    };

    /** WS/webhook sync control. */
    sync: {
        start<T = unknown>(payload?: unknown): Promise<T>;
        stop<T = unknown>(payload?: unknown): Promise<T>;
        status<T = unknown>(payload?: unknown): Promise<T>;
        notify<T = unknown>(payload: unknown): Promise<T>;
        /** Report the panel's sync server state to the host. */
        report<T = unknown>(payload: SyncHostStatus): Promise<T>;
    };

    /** The CEP runtime facade. */
    csInterface: CSInterface;
    events: {
        listen<T = unknown>(type: string, callback: (data: T) => void): () => void;
        dispatch<T = unknown>(type: string, data: T): void;
    };
    system: {
        getSystemPath(pathType: string): string;
        getExtensionPath(): string;
        openURLInDefaultBrowser(url: string): number;
        requestOpenExtension(extensionId: string, startupParams?: string): void;
        closeExtension(): void;
        setWindowTitle(title: string): void;
        resizeContent(width: number, height: number): void;
        registerKeyEventsInterest(
            keys: Array<{
                keyCode: number;
                ctrlKey: boolean;
                altKey: boolean;
                shiftKey: boolean;
                metaKey: boolean;
            }>
        ): void;
    };
    fs: {
        readFile(path: string, encoding?: string): unknown;
        writeFile(path: string, data: string, encoding?: string): unknown;
        makedir(path: string): unknown;
        readdir(path: string): unknown;
        stat(
            path: string
        ):
            | { err: number; data?: { size: number; isDirectory(): boolean; isFile(): boolean } }
            | undefined;
        rename(oldPath: string, newPath: string): unknown;
        deleteFile(path: string): unknown;
        showOpenDialog(options?: {
            allowMultiple?: boolean;
            chooseDirectory?: boolean;
            title?: string;
            initialPath?: string;
            fileTypes?: string[];
        }): string[];
        showSaveDialog(
            title?: string,
            initialPath?: string,
            fileTypes?: string[]
        ): string | undefined;
    };
    menus: {
        setPanelFlyoutMenu(menuXml: string): void;
        updatePanelMenuItem(label: string, enabled: boolean, checked: boolean): boolean;
        setContextMenu(menu: ContextMenu, callback: (clickedId: string) => void): void;
        onFlyoutMenuClicked(
            callback: (item: { menuId?: string; menuName?: string }) => void
        ): () => void;
    };
    environment: {
        host(): HostEnvironment | undefined;
        capabilities(): HostCapabilities | undefined;
        theme(): HostTheme | undefined;
        subscribeTheme(callback: (theme: HostTheme) => void): () => void;
    };
}
