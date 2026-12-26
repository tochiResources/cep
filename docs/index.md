---
layout: home

hero:
    name: '@tochii/cep'
    text: After Effects CEP extensions, in modern TypeScript
    tagline: A tiny framework for building CEP panels — typed host bridge, ExtendScript bundling to ES3, packaging and a scaffold CLI.
    actions:
        - theme: brand
          text: Get started
          link: /guide/getting-started
        - theme: alt
          text: Scaffold a project
          link: /guide/scaffolding

features:
    - title: Write modern ES2022
      details: Author the panel in ES2022/TypeScript and the host in TypeScript. The build lowers ExtendScript to ES3 automatically.
    - title: Typed host bridge
      details: Call the After Effects host with `client.call(event, payload)` and receive typed JSON. Push notifications arrive as CSEvents.
    - title: One build toolkit
      details: Vite for the panel, a Babel/esbuild pipeline for ExtendScript, manifest emission, JSXBIN and `.zip`/`.zxp` packaging.
    - title: Scaffold in seconds
      details: '`npm create @tochii/cep` scaffolds a ready-to-build extension from a template.'
---

## What is it?

`@tochii/cep` is the reusable core extracted from [AeToOsb](https://aetoosb.tochi.moe):
everything you need to build an After Effects CEP extension without hand-rolling
the `CSInterface` boilerplate, the ExtendScript ES3 pipeline or the packaging.

It is isomorphic-friendly — the panel runtime works in the CEP Chromium renderer
and the host runtime is bundled to ES3 for After Effects — and has no
project-specific assumptions: names, bundle ids and events are yours.
