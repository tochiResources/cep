/**
 * Generic ExtendScript global names published by the bridge.
 *
 * The bridge is host-agnostic: it publishes a dispatch function and a namespace
 * object onto the ExtendScript global scope. These are the default names; a
 * consumer may publish under different names by calling the bridge directly.
 */

/** Namespace object published on the host global (e.g. `Cep.version`). */
export const DEFAULT_HOST_NAMESPACE = 'Cep';

/** Dispatch function the CEP panel calls through `evalScript`. */
export const DEFAULT_DISPATCH_NAME = 'cep_dispatch';

/** Notification dispatch function published on the host global. */
export const DEFAULT_NOTIFY_NAME = 'cep_notify';
