# Getting started

`@tochii/cep` has two halves that ship in one package:

- **Panel runtime** — runs in the CEP Chromium renderer (`@tochii/cep/panel`,
  `@tochii/cep/csinterface`, `@tochii/cep/runtime`).
- **Host runtime** — the ExtendScript API, bundled to ES3 (`@tochii/cep` root).
- **Build toolkit** — `@tochii/cep/build/*` and the `cep-*` bins (Vite CSS pipeline, ExtendScript
  bundler, manifest, packaging).

## Install

```sh
# in a project created with `npm create @tochii/cep`
yarn add @tochii/cep
```

## Minimal extension

The fastest path is the scaffolder:

```sh
npm create @tochii/cep@latest my-extension
cd my-extension
yarn
yarn build
```

See [Scaffolding a project](/guide/scaffolding) for the interactive options and
[Project structure](/guide/project-structure) for what a template contains.

## Manual setup

1. Add `cep.config.ts` describing your extension:

    ```ts
    import { defineCEP } from '@tochii/cep/config';

    export default defineCEP({
        bundleId: 'com.example.myextension',
        bundleName: 'MyExtension',
        paths: { dist: 'dist', outRoot: 'release' },
    });
    ```

2. Add a host entry (`src/sdk/entry.ts`):

    ```ts
    import { install, register } from '@tochii/cep/host';

    register<{ name?: string }>('hello.greet', payload => ({
        message: `Hello, ${payload?.name ?? 'world'}!`,
    }));

    install();
    ```

3. Add a panel entry (`src/main.ts`):

    ```ts
    import { evalScriptPromise, isCepAvailable } from '@tochii/cep/csinterface';
    import { createPanelClient } from '@tochii/cep/panel';

    const client = createPanelClient({ evalScript: evalScriptPromise });

    if (isCepAvailable()) {
        const { message } = await client.call<{ message: string }>('hello.greet', {
            name: 'After Effects',
        });
        console.log(message);
    }
    ```

4. Build:

    ```sh
    vite build
    cep-jsx --outdir dist/bin --entry index=src/sdk/entry.ts
    cep-manifest dist/CSXS/manifest.xml
    cep-package --dist dist --out release --id com.example.myextension
    ```
