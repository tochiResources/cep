/**
 * Typed host calls.
 *
 * Thin, typed events for host/app introspection and native alerts, so the panel
 * never hand-writes ExtendScript for common host operations. The heavier
 * extraction lives in the feature modules; this is the "who/what is running"
 * surface plus the host namespace accessors.
 */

import { decodePath, getHost, globalScope } from '../../lib/host.js';
import type { HostAppInfo, HostProjectInfo } from '../../types/host-info.js';
import { hostNamespace, listEvents, register } from '../bridge/index.js';

interface HostScope {
    [name: string]: unknown;
}

function scope(): HostScope {
    return globalScope() as HostScope;
}

/**
 * Version of the installed host script (the host namespace's `version`). Reads
 * the namespace the bridge was last installed under, so it works whether the
 * host publishes `Cep` or a project-specific name (e.g. `AeToOsb`).
 */
export function hostVersion(): string {
    const g = scope();
    const namespace = g[hostNamespace()] as { version?: string } | undefined;
    return namespace && namespace.version ? namespace.version : '';
}

/** App/project/os info for the panel header + diagnostics. */
export function hostInfo(): HostAppInfo {
    const host = getHost();
    const app = host.app as unknown as {
        version?: string;
        project?: { name?: string; file?: { name?: string } | null };
    };
    const project = app.project;
    let projectName = '';
    if (project) {
        if (project.name) projectName = project.name;
        else if (project.file && project.file.name) projectName = project.file.name;
    }
    return {
        appVersion: app.version ?? '',
        os: host.os,
        projectName: projectName,
        jsxVersion: hostVersion(),
    };
}

/** Show a native host alert (the only host-native UI the extension keeps). */
export function alertHost(payload: { message?: string; title?: string }): { shown: boolean } {
    getHost().alert(payload && payload.message ? payload.message : '', payload && payload.title);
    return { shown: true };
}

/**
 * Active project file info (name, absolute `.aep` path + folder). The panel uses
 * the folder as the default `.aeosb`/`.db` output location. The slug is derived
 * on the panel side (ExtendScript lacks `String.normalize`).
 */
export function hostProject(): HostProjectInfo {
    const host = getHost();
    const app = host.app as unknown as {
        project?: { name?: string; file?: { name?: string; fsName?: string } | null };
    };
    const project = app.project;
    let name = '';
    let filePath = '';
    if (project) {
        if (project.file && project.file.fsName) filePath = decodePath(String(project.file.fsName));
        if (project.name) name = String(project.name);
        else if (project.file && project.file.name) name = String(project.file.name);
    }

    let root = '';
    const slash = filePath.lastIndexOf('/');
    if (slash > 0) root = filePath.slice(0, slash);
    else if (slash === 0) root = '/';

    return {
        name: name,
        slug: '',
        filePath: filePath,
        root: filePath ? root : '',
        hasFile: filePath !== '',
    };
}

/** Register the host events on the bridge. */
export function registerHostEvents(): void {
    register('host.info', () => hostInfo());
    register('host.project', () => hostProject());
    register('host.version', () => hostVersion());
    register('host.events', () => listEvents());
    register('host.alert', (payload: { message?: string; title?: string }) =>
        alertHost(payload || { message: '' })
    );
}
