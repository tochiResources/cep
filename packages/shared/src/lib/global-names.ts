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

/**
 * Where a built host script records the error it threw while loading
 * (`{ line, message, fileName }`; see `cep-jsx`). The panel client reads it to
 * explain an empty bridge reply.
 */
export const LOAD_ERROR_NAME = '__cep_load_error';

/** Notification dispatch function published on the host global. */
export const DEFAULT_NOTIFY_NAME = 'cep_notify';
