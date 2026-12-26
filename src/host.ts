/**
 * `@tochii/cep/host`
 *
 * The ExtendScript host API, bundled to ES3: the bridge registry, the host
 * abstraction, notifications and the built-in host/headless events. Import this
 * from host entries — it deliberately excludes the Node-only build toolkit.
 *
 * The implementation lives in `@tochii/cep-shared` and is bundled into this entry.
 */
export * from '@tochii/cep-shared';
