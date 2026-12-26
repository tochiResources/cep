/** Browser test-matrix types. */

/** How a matrix target is exercised. */
export type MatrixMode = 'source' | 'dist';

/** One Chromium version in the test matrix. */
export interface MatrixTarget {
    /** Chromium major version this target simulates. */
    chrome: number;
    /** `source` runs the Vite dev server; `dist` smokes the built bundle. */
    mode: MatrixMode;
    /** URL to load (source mode). */
    url?: string;
}

/** A single assertion made against a target. */
export interface MatrixCheck {
    name: string;
    ok: boolean;
    detail?: string;
}

/** The checks for one target. */
export interface MatrixResult {
    target: MatrixTarget;
    ok: boolean;
    checks: MatrixCheck[];
}

/** The full matrix report. */
export interface MatrixReport {
    ok: boolean;
    results: MatrixResult[];
}

/** A loaded page (or headless stand-in) that can run a target's checks. */
export interface MatrixBrowser {
    run(target: MatrixTarget): Promise<MatrixCheck[]>;
    close(): Promise<void>;
}

/** Launches a {@link MatrixBrowser}. */
export interface MatrixLauncher {
    launch(): Promise<MatrixBrowser>;
}

export interface MatrixOptions {
    /** Built extension dir to smoke-test (`dist`). */
    dist: string;
    /** Source dev-server URL (used by source-mode targets). */
    baseUrl?: string;
    /** Targets to run (defaults to the standard matrix). */
    targets?: MatrixTarget[];
    /** Browser launcher; defaults to the static `dist` artifact checker. */
    launcher?: MatrixLauncher;
}
