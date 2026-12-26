/** CEP CSS pipeline types. */

export interface CepCssOptions {
    /** Chromium floor (default `CEP_CHROME_FLOOR`). */
    chromeFloor?: number;
    /** Custom property values available for inlining (e.g. from a theme file). */
    customProperties?: Record<string, string>;
}
