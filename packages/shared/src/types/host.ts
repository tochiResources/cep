/**
 * Host abstraction over the ExtendScript + After Effects DOM.
 *
 * The pure library modules take plain objects and are unit-tested directly. The
 * feature modules need the filesystem, undo groups and the AE application object;
 * they reach them through a {@link Host} so the same code can run against the real
 * ExtendScript globals in After Effects and against a mock DOM in vitest.
 */

export interface HostFile {
    readonly name: string;
    readonly fsName: string;
    readonly fullName: string;
    readonly path: string;
    readonly length: number;
    readonly exists: boolean;
    read(): string;
    write(data: string): void;
    remove(): boolean;
    copy(target: string): boolean;
}

export interface HostFolder {
    readonly name: string;
    readonly fsName: string;
    readonly fullName: string;
    readonly exists: boolean;
    create(): boolean;
    getFiles(mask?: string): HostFile[];
}

export interface Host {
    /** The After Effects application object (types-for-adobe `Application`). */
    readonly app: Application;
    /** `$.os` — e.g. `Windows 10/...`. */
    readonly os: string;
    /** Decoded user-data folder path (no trailing slash). */
    readonly userData: string;
    /** Decoded documents folder path (no trailing slash). */
    readonly myDocuments: string;
    /** Decoded temp folder path (no trailing slash). */
    readonly temp: string;
    file(path: string): HostFile;
    folder(path: string): HostFolder;
    /**
     * Read a UTF-8 text file, or `null` when it does not exist. Opens and closes
     * the file: ExtendScript's `File.read()` returns empty unless the file was
     * opened first.
     */
    readFile(path: string): string | null;
    /** Write UTF-8 text to a file, creating or truncating it (opens/closes it). */
    writeFile(path: string, data: string): void;
    alert(message: string, title?: string): void;
    callSystem(command: string): string;
    evalFile(path: string): void;
    now(): Date;
}
