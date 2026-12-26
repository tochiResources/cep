/**
 * `@tochii/cep`
 *
 * The After Effects (ExtendScript) host API plus a typed CEP panel client. The
 * package owns everything that talks to After Effects (the bridge and host
 * introspection); the panel is UI-only and consumes this package.
 */
export * from './build.js';
export * from '@tochii/cep-shared';
export * from '@tochii/cep-shared/csinterface';
export * from './panel/index.js';
