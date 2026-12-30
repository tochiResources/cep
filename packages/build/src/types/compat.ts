/** CEP Vite compatibility plugin types. */


export interface CepCompatOptions {
    /** Module ids to transform (default: every module). */
    include?: readonly RegExp[];
    /** Module ids to skip (checked before `include`). */
    exclude?: readonly RegExp[];
}

/** The Vite plugin returned by `cepCompat()`. */
export interface CepCompatPlugin {
    name: string;
    enforce: 'pre';
    transform(code: string, id: string): { code: string; map: null } | null;
}
