---
layout: home

hero:
    name: '@tochii/cep'
    text: Framework for After Effects CEP Extensions
    tagline: A typed host bridge, ES3 bundling, manifest generation and ZXP packaging in one package.
    actions:
        - theme: brand
          text: Get started
          link: /guide/getting-started
        - theme: alt
          text: Scaffold a project
          link: /guide/scaffolding
        - theme: alt
          text: API reference
          link: /reference/package

features:
    - icon: 🧩
      title: Modern TypeScript
      details: Write both the panel and the host in TypeScript. The host is bundled down to ES3 for ExtendScript.
      link: /guide/build
    - icon: 🔌
      title: Typed bridge
      details: Call host events from the panel and get typed results and notifications back.
      link: /guide/bridge
    - icon: ⚙️
      title: One config
      details: A single config file drives the manifest, types, packaging and signing.
      link: /guide/config
    - icon: 🛠️
      title: Panel runtime
      details: Polyfills, feature flags, logging, Node workers and live sync for CEP panels.
      link: /guide/runtime
---

## What is it?

`@tochii/cep` covers everything you need to build an After Effects CEP
extension without hand-rolling the `CSInterface` boilerplate, the ExtendScript
ES3 pipeline or the packaging.

It has no project-specific assumptions: names, bundle ids and events are yours.
Each part ships as its own subpath export, so the host bundle only contains
ES3-safe code and the panel bundle never pulls in the Node-only build toolkit.

::: code-group

```sh [npm]
npm create @tochii/cep@latest my-extension
```

```sh [yarn]
yarn create @tochii/cep my-extension
```

```sh [pnpm]
pnpm create @tochii/cep my-extension
```

```sh [bun]
bun create @tochii/cep my-extension
```

:::
