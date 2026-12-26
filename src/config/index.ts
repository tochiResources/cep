/**
 * `@tochii/cep/config`
 *
 * The extension config system: `defineCEP`, `defineCEPPanel(s)` and
 * `defineCEPEvent(s)` for the `cep.config.*` / `cep.panel.config.*` /
 * `cep.event.config.*` files, plus loaders that resolve them.
 *
 * The implementation lives in `@tochii/cep-build` so the build/dev CLIs can
 * resolve the config too; this is the public surface.
 */

export * from '@tochii/cep-build/project';
