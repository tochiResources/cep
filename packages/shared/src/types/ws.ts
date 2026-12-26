/** Minimal structural types for the `ws` package (injected at runtime). */

export interface WsSocketLike {
    readyState: number;
    send(data: string): void;
    close(): void;
    terminate?(): void;
    on(event: string, listener: (...args: unknown[]) => void): void;
}

export interface WsServerLike {
    readonly clients: Set<WsSocketLike>;
    address(): unknown;
    on(event: string, listener: (...args: unknown[]) => void): void;
    close(callback?: () => void): void;
}

/**
 * The injected `ws` surface. The panel loads the real module through the CEP
 * Node shim (`requireModule('ws')`); Node/tests pass the statically-imported one.
 */
export interface WsModule {
    WebSocket: { new (url: string): WsSocketLike; OPEN: number };
    WebSocketServer: { new (options: { port: number; host?: string }): WsServerLike };
}
