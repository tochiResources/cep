/**
 * Host/application info returned by the `host.info` bridge event.
 *
 * Kept in its own module (separate from `host.ts`) so panel-only consumers can
 * import it without pulling in the ambient After Effects DOM types that the
 * {@link import('./host.js').Host} interface depends on.
 */

export interface HostAppInfo {
    /** `app.version` — e.g. `24.0.0`. */
    appVersion: string;
    /** `$.os` — e.g. `Windows 10/...`. */
    os: string;
    /** Active project name (empty when unsaved). */
    projectName: string;
    /** Version of the installed host script (`Cep.version`). */
    jsxVersion: string;
}

/**
 * Active After Effects project file info returned by the `host.project` bridge
 * event, used by the panel to resolve where the `.aeosb`/`.db` are saved.
 */
export interface HostProjectInfo {
    /** `app.project.name`, or the file's base name when unsaved. */
    name: string;
    /** Slug derived from the name (safe for an archive/db file name). */
    slug: string;
    /** Absolute `.aep` path (`app.project.file.fsName`), empty when unsaved. */
    filePath: string;
    /** Absolute folder containing the `.aep`, empty when unsaved. */
    root: string;
    /** True when the project has been saved to disk. */
    hasFile: boolean;
}
