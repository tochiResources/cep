/** Evaluate ExtendScript in the host. */

import { adobeCep } from './runtime.js';

/** Evaluate a script; the callback receives the result string (or an error). */
export function evalScript(script: string, callback: (result: string) => void): void {
    const runtime = adobeCep();
    if (!runtime) {
        callback('EvalScript error: CEP runtime not available');
        return;
    }
    runtime.evalScript(script, callback);
}

/** Promise wrapper over {@link evalScript}. */
export function evalScriptPromise(script: string): Promise<string> {
    return new Promise<string>((resolve, reject) => {
        const runtime = adobeCep();
        if (!runtime) {
            reject(new Error('CEP runtime not available'));
            return;
        }
        runtime.evalScript(script, result => resolve(result));
    });
}

/** Evaluate a JSON-producing script and parse the result. */
export async function evalJson<T>(script: string): Promise<T | undefined> {
    const raw = await evalScriptPromise(script);
    return raw ? (JSON.parse(raw) as T) : undefined;
}
