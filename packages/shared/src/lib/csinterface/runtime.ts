/** Accessors for the CEP runtime globals (`__adobe_cep__`, `cep`, `cep_node`). */

import type { AdobeCepGlobal, CepGlobal, CepNode } from '../../types/csinterface.js';

export interface CepWindow {
    __adobe_cep__?: AdobeCepGlobal;
    cep?: CepGlobal;
    cep_node?: CepNode;
}

/** The panel `window` when running inside CEP (undefined under SSR/tests). */
export function cepWindow(): CepWindow | undefined {
    return typeof window === 'undefined' ? undefined : (window as unknown as CepWindow);
}

/** `window.__adobe_cep__` — the low-level CEP bridge. */
export function adobeCep(): AdobeCepGlobal | undefined {
    return cepWindow()?.__adobe_cep__;
}

/** `window.cep` — the CEP host API (fs/process/util). */
export function cep(): CepGlobal | undefined {
    return cepWindow()?.cep;
}

/** `window.cep_node` — Node bindings exposed to the panel. */
export function cepNode(): CepNode | undefined {
    return cepWindow()?.cep_node;
}

/** True when running inside a CEP host. */
export function isCepAvailable(): boolean {
    return Boolean(adobeCep());
}
