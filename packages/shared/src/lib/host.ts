/**
 * Host access functions. The {@link Host} types live in `../types/host.js` and are
 * re-exported here for convenience.
 */

import type { Host, HostFile, HostFolder } from '../types/host.js';

/** Decode a `File`/`Folder` URI to a platform path with forward slashes. */
export function decodePath(uri: string): string {
    return String(uri).replace(/\\/g, '/');
}

function createDefaultHost(): Host {
    const g = globalScope() as {
        app: Application;
        $: $;
        File: FileConstructor;
        Folder: FolderConstructor;
        system: System;
        alert: (message: string, title?: string) => void;
    };

    return {
        app: g.app,
        os: g.$ ? g.$.os : '',
        userData: decodePath(g.Folder.decode(g.Folder.userData.fsName)),
        myDocuments: decodePath(g.Folder.decode(g.Folder.myDocuments.fsName)),
        temp: decodePath(g.Folder.decode(g.Folder.temp.fsName)),
        file(path: string) {
            return new g.File(path) as unknown as HostFile;
        },
        folder(path: string) {
            return new g.Folder(path) as unknown as HostFolder;
        },
        readFile(path: string) {
            const file = new g.File(path) as unknown as {
                encoding: string;
                exists: boolean;
                open(mode: string): boolean;
                read(): string;
                close(): void;
            };
            if (!file.exists) return null;
            file.encoding = 'UTF-8';
            file.open('r');
            const text = String(file.read());
            file.close();
            return text;
        },
        writeFile(path: string, data: string) {
            const file = new g.File(path) as unknown as {
                encoding: string;
                open(mode: string): boolean;
                write(data: string): void;
                close(): void;
            };
            file.encoding = 'UTF-8';
            file.open('w');
            file.write(data);
            file.close();
        },
        alert(message: string, title?: string) {
            g.alert(message, title);
        },
        callSystem(command: string) {
            return g.system.callSystem(command);
        },
        evalFile(path: string) {
            (g.$ as unknown as { evalFile(file: unknown): void }).evalFile(new g.File(path));
        },
        now() {
            return new Date();
        },
    };
}

let current: Host | null = null;

/** The active host (the real AE host by default). */
export function getHost(): Host {
    if (!current) current = createDefaultHost();
    return current;
}

/** Replace the active host (used by tests to inject a mock DOM). */
export function setHost(host: Host | null): void {
    current = host;
}

/**
 * The ExtendScript global object, or the host realm's global object elsewhere.
 * Used to publish the bridge and to read the AE constructor globals.
 *
 * Avoids the `globalThis` identifier (absent in ES3): `$.global` under
 * ExtendScript, otherwise the classic `Function('return this')()` trick.
 */
export function globalScope(): unknown {
    if (typeof $ !== 'undefined' && ($ as unknown as { global?: unknown }).global) {
        return ($ as unknown as { global: unknown }).global;
    }
    return Function('return this')();
}
