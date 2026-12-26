/** `window.cep.fs` helpers (filesystem + native file dialogs). */

import type { CepDialogResult, CepFsResult } from '../../types/csinterface.js';
import { cep } from './runtime.js';

export function readFile(path: string, encoding = 'utf8'): CepFsResult | undefined {
    return cep()?.fs.readFile(path, encoding);
}

export function writeFile(
    path: string,
    data: string,
    encoding = 'utf8'
): CepFsResult<never> | undefined {
    return cep()?.fs.writeFile(path, data, encoding);
}

export function makedir(path: string): CepFsResult<never> | undefined {
    return cep()?.fs.makedir(path);
}

export function readdir(path: string): CepFsResult<string[]> | undefined {
    return cep()?.fs.readdir(path);
}

export function stat(
    path: string
): CepFsResult<{ size: number; isDirectory(): boolean; isFile(): boolean }> | undefined {
    return cep()?.fs.stat(path);
}

export function rename(oldPath: string, newPath: string): CepFsResult<never> | undefined {
    return cep()?.fs.rename(oldPath, newPath);
}

export function deleteFile(path: string): CepFsResult<never> | undefined {
    return cep()?.fs.deleteFile(path);
}

export interface OpenDialogOptions {
    allowMultiple?: boolean;
    chooseDirectory?: boolean;
    title?: string;
    initialPath?: string;
    fileTypes?: string[];
}

function dialogPaths(result: CepDialogResult | undefined): string[] {
    const data: unknown = result?.data;
    if (Array.isArray(data)) {
        return data.filter(
            (entry): entry is string => typeof entry === 'string' && entry.length > 0
        );
    }
    if (typeof data === 'string' && data.length > 0) return [data];
    return [];
}

/** Show the native open dialog; resolves to the selected paths (empty on cancel). */
export function showOpenDialog(options: OpenDialogOptions = {}): string[] {
    const runtime = cep();
    if (!runtime) return [];
    const show = runtime.fs.showOpenDialogEx ?? runtime.fs.showOpenDialog;
    const result = show(
        options.allowMultiple ?? false,
        options.chooseDirectory ?? false,
        options.title ?? '',
        options.initialPath ?? '',
        options.fileTypes ?? []
    ) as CepDialogResult;
    return dialogPaths(result);
}

/** Show the native save dialog; returns the chosen path or undefined. */
export function showSaveDialog(
    title = '',
    initialPath = '',
    fileTypes: string[] = []
): string | undefined {
    const result = cep()?.fs.showSaveDialogEx(title, initialPath, fileTypes) as
        | CepDialogResult
        | undefined;
    return dialogPaths(result)[0];
}
