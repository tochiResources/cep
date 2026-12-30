# Changelog

## 0.4.1 (December 2026)

<!-- release:start -->

<details>
<summary>Bug fixes</summary>

#### Build
<ul>
<li>
<details>
<summary>Split minified super sequences for legacy targets (<a href="https://github.com/tochiResources/cep/commit/23b75296a7e0f364c1564e20e8d3ecd2766ebd7f">#23b7529</a> by <a href="https://github.com/T0chi">T0chi</a>)</summary>

- Normalize comma-separated derived-class constructor statements before Vite's Oxc lowering for old Chromium targets emits invalid nested super calls in CEP 5 chrom37 builds.

</details>
</li>
</ul>

</details>

<!-- release:end -->


## 0.4.0 (December 2026)

<details>
<summary>New features</summary>

#### Build
<ul>
<li>
<details>
<summary>Add cepCompat Vite plugin for Node require probes (<a href="https://github.com/tochiResources/cep/commit/29d2ea36036bace83885627675d7792c7fd7e5d0">#29d2ea3</a> by <a href="https://github.com/T0chi">T0chi</a>)</summary>

- Add a `@tochii/cep/build/compat` Vite plugin that rewrites Node-oriented `createRequire(import.meta.url)` and top-level `await import("node:module")` probes to CEP's host `require`. The AST-based transform handles minified and aliased bindings, both static and dynamic imports, and is wired into the default template plus the build docs. Re-export it from `@tochii/cep/build`.

</details>
</li>
</ul>

</details>

## 0.3.0 (December 2026)

<details>
<summary>New features</summary>

#### Panel
- Report why the host script failed to load instead of an empty bridge reply ([#778eb25](https://github.com/tochiResources/cep/commit/778eb25) by [T0chi](https://github.com/T0chi))

#### Build
- Validate `cep.config.*` with Zod schemas and accept `cep.config.json` ([#3f607af](https://github.com/tochiResources/cep/commit/3f607af) by [T0chi](https://github.com/T0chi))

</details>

<details>
<summary>Refactors</summary>

#### Build
- Rebuild the `cep-*` CLIs as config engine programs ([#d63b411](https://github.com/tochiResources/cep/commit/d63b411) by [T0chi](https://github.com/T0chi))

</details>

<details>
<summary>Documentation</summary>

- Generate the config and CLI reference from the schemas and publish `cep.config.schema.json` ([#77372c8](https://github.com/tochiResources/cep/commit/77372c8) by [T0chi](https://github.com/T0chi))

</details>

<details>
<summary>Chores</summary>

#### Deps-dev
- Bump `@deltabox/toolchain` to `^3.4.12` ([#2f09eec](https://github.com/tochiResources/cep/commit/2f09eec) by [T0chi](https://github.com/T0chi))

</details>

## 0.2.0 (December 2026)

<details>
<summary>Bug fixes</summary>

#### Build
- Default `cep-dev --scope` to `local` and reject unknown scopes ([#1643e0b](https://github.com/tochiResources/cep/commit/1643e0b) by [T0chi](https://github.com/T0chi))

</details>

## 0.1.8 (December 2026)

<details>
<summary>Chores</summary>

#### Deps
- Update `@deltabox/toolchain` to `^3.4.5` ([#6b161f4](https://github.com/tochiResources/cep/commit/6b161f4) by [T0chi](https://github.com/T0chi))

</details>

## 0.1.5 (December 2026)

<details>
<summary>Chores</summary>

#### Deps
- Update `@deltabox/toolchain` to `^3.4.3` and `vite-plus` to `^1.12.0` ([#55ec265](https://github.com/tochiResources/cep/commit/55ec265) by [T0chi](https://github.com/T0chi))

</details>

## 0.1.1 (December 2026)

<details>
<summary>Chores</summary>

- Initial commit of the `@tochii/cep` monorepo ([#aa09282](https://github.com/tochiResources/cep/commit/aa09282) by [T0chi](https://github.com/T0chi))

</details>
