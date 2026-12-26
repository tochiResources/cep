<div align="center">

# @tochii/cep

**After Effects CEP extensions, in modern TypeScript.**

</div>

[![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![CI](https://github.com/tochiResources/cep/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/tochiResources/cep/actions/workflows/ci.yml)
[![docs](https://img.shields.io/badge/docs-cep.tochi.moe-blue)](https://cep.tochi.moe)
[![npm](https://img.shields.io/npm/v/@tochii/cep?label=npm)](https://www.npmjs.com/package/@tochii/cep)
[![node](https://img.shields.io/badge/node-%5E22.18%20%7C%7C%20%3E%3D24.11-brightgreen)](./package.json)
[![latest release](https://img.shields.io/github/v/release/tochiResources/cep)](https://github.com/tochiResources/cep/releases/latest)

`@tochii/cep` is a small framework for building Adobe After Effects CEP panels.
It gives you a typed bridge to the ExtendScript host, bundles host code down to
ES3, emits the manifest, packages `.zip`/`.zxp` releases and scaffolds new
projects. You don't have to hand-roll the `CSInterface` boilerplate, the ES3
pipeline or the packaging.

**Read the full documentation, guides and API reference at
[cep.tochi.moe](https://cep.tochi.moe).**

---

<details>
<summary><strong>Table of contents</strong></summary>

- [@tochii/cep](#tochiicep)
    - [Features](#features)
    - [Packages](#packages)
    - [Quick start](#quick-start)
    - [Documentation](#documentation)
    - [Development](#development)
    - [Credits](#credits)
    - [License](#license)

---

</details>

<details>
<summary><strong>Features</strong></summary>

- **Write modern ES2022.** Use modern EcmaScript features; the
  build lowers ExtendScript to ES3 automatically.
- **Typed host bridge.** Call After Effects with `client.call(event, payload)`
  and receive typed JSON. Host push notifications arrive as CSEvents.
- **One build toolkit.** Vite for the panel, a Babel/esbuild pipeline for
  ExtendScript, manifest emission, JSXBIN and `.zip`/`.zxp` packaging.
- **Panel runtime helpers.** A typed `CSInterface` wrapper, feature flags,
  polyfills, lifecycle hooks, Node access in the panel and a local WebSocket
  sync hub.
- **Transport crypto.** Optional encrypted envelopes between panel and host.
- **Scaffold in seconds.** `npm create @tochii/cep` creates a ready-to-build
  extension from a template.

See the [documentation](https://cep.tochi.moe) for the complete feature set and
guides.

---

</details>

## Packages

| Package                                | Description                                                                                                                                                                                                                   | Version                                                                                                            |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| [`@tochii/cep`](./)                    | Host API, typed panel client, runtime helpers, the host SDK (`@tochii/cep/sdk`) and the build toolkit (`@tochii/cep/build/*` plus the `cep-*` CLIs). Each subpath is its own entry, so bundlers only include what you import. | [![npm](https://img.shields.io/npm/v/@tochii/cep?label=)](https://www.npmjs.com/package/@tochii/cep)               |
| [`@tochii/create-cep`](./packages/cli) | `create-cep`, the project scaffolder behind `npm create @tochii/cep`.                                                                                                                                                         | [![npm](https://img.shields.io/npm/v/@tochii/create-cep?label=)](https://www.npmjs.com/package/@tochii/create-cep) |

The `@tochii/cep-shared`, `@tochii/cep-build` and `@tochii/cep-sdk` workspaces are
internal: they are bundled into `@tochii/cep` and not published on their own.

## Quick start

```sh
npm create @tochii/cep@latest my-extension
cd my-extension
yarn
yarn build
```

Or add it to an existing project:

```sh
yarn add @tochii/cep
```

```ts
// src/sdk/entry.ts (ExtendScript host, bundled to ES3)
import { install, register } from '@tochii/cep/host';

register<{ name?: string }>('hello.greet', payload => ({
    message: `Hello, ${payload?.name ?? 'world'}!`,
}));

install();
```

```ts
// src/main.ts (CEP panel)
import { evalScriptPromise } from '@tochii/cep/csinterface';
import { createPanelClient } from '@tochii/cep/panel';

const client = createPanelClient({ evalScript: evalScriptPromise });
const { message } = await client.call<{ message: string }>('hello.greet', {
    name: 'After Effects',
});
```

## Documentation

Everything beyond the quick start lives on the website:

- **Guides:** [Getting started](https://cep.tochi.moe/guide/getting-started) ·
  [Scaffolding a project](https://cep.tochi.moe/guide/scaffolding) ·
  [Project structure](https://cep.tochi.moe/guide/project-structure)
- **Core concepts:** [The bridge](https://cep.tochi.moe/guide/bridge) ·
  [Extension config](https://cep.tochi.moe/guide/config) ·
  [Build & package](https://cep.tochi.moe/guide/build) ·
  [Runtime helpers](https://cep.tochi.moe/guide/runtime)
- **Reference:** [Package exports](https://cep.tochi.moe/reference/package) ·
  [Build config](https://cep.tochi.moe/reference/build-config)
- **Showcase:** [Built with @tochii/cep](https://cep.tochi.moe/built-with)

## Development

Requires Node.js 22.18+ (or 24.11+) and Yarn 4. The monorepo is managed with
[`@deltabox/toolchain`](https://toolchain.dbx.studio) (`dbx`) on top of Vite+.

```sh
corepack enable
yarn install
yarn build
yarn typecheck
yarn test
```

Use `yarn fmt` / `yarn lint` for formatting and linting, and `yarn dbx:sync` to
regenerate the managed files (workflows, tsconfigs, commitlint). Commits follow
[Conventional Commits](https://www.conventionalcommits.org).

| Path                                   | Workspace                       |
| -------------------------------------- | ------------------------------- |
| [`src/`](./src)                        | `@tochii/cep`                   |
| [`packages/shared`](./packages/shared) | `@tochii/cep-shared` (internal) |
| [`packages/build`](./packages/build)   | `@tochii/cep-build` (internal)  |
| [`packages/sdk`](./packages/sdk)       | `@tochii/cep-sdk` (internal)    |
| [`packages/cli`](./packages/cli)       | `@tochii/create-cep`            |
| [`docs/`](./docs)                      | Documentation site (VitePress)  |
| [`templates/`](./templates)            | Scaffolder templates            |

## Credits

- [**Bolt CEP**](https://github.com/hyperbrew/bolt-cep) by
  [Hyperbrew](https://hyperbrew.co): the pioneering modern toolkit for Adobe CEP
  extensions, and a big inspiration for this project's approach to typed
  ExtendScript, ES3 bundling and packaging. Thank you!
- [types-for-adobe](https://github.com/docsforadobe/types-for-adobe) by
  docsforadobe for the After Effects ambient types.

## License

MIT. See [LICENSE](./LICENSE).
