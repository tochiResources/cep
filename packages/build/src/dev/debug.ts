import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import type { DebugFileOptions, DebugFileResult } from '../types/dev.js';

/** Default remote-debug port (matches the CEP cookbook samples). */
export const DEFAULT_DEBUG_PORT = 8092;

const DEFAULT_BUNDLE_ID = 'com.example.cep';

/** Build the `.debug` XML that enables remote debugging under `PlayerDebugMode`. */
export function buildDebugXml(options: DebugFileOptions = {}): string {
    const extensionIds = options.extensionIds ?? [`${DEFAULT_BUNDLE_ID}.panel`];
    const hostName = options.hostName ?? 'AEFT';
    const port = options.port ?? DEFAULT_DEBUG_PORT;

    const lines: string[] = ['<?xml version="1.0" encoding="UTF-8"?>', '<ExtensionList>'];
    for (const id of extensionIds) {
        lines.push(`\t<Extension Id="${id}">`);
        lines.push('\t\t<HostList>');
        lines.push(`\t\t\t<Host Name="${hostName}" Port="${port}" />`);
        lines.push('\t\t</HostList>');
        lines.push('\t</Extension>');
    }
    lines.push('</ExtensionList>');
    lines.push('');
    return lines.join('\n');
}

/** Write `<extensionDir>/.debug`. */
export function writeDebugFile(
    extensionDir: string,
    options: DebugFileOptions = {}
): DebugFileResult {
    const dir = resolve(extensionDir);
    mkdirSync(dir, { recursive: true });
    const debugPath = join(dir, '.debug');
    writeFileSync(debugPath, buildDebugXml(options), 'utf8');
    return { debugPath, port: options.port ?? DEFAULT_DEBUG_PORT };
}

/** Remove `<extensionDir>/.debug`. Returns whether it existed. */
export function removeDebugFile(extensionDir: string): boolean {
    const debugPath = join(resolve(extensionDir), '.debug');
    if (!existsSync(debugPath)) return false;
    rmSync(debugPath, { force: true });
    return true;
}
