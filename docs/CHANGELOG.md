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

</details>

<details>
<summary>Documentation</summary>

- Generate the config and CLI reference from the schemas and publish `cep.config.schema.json` ([#77372c8](https://github.com/tochiResources/cep/commit/77372c8) by [T0chi](https://github.com/T0chi))

</details>

## 0.2.6 (December 2026)

<details>
<summary>Documentation</summary>

- Use code groups and file titles in examples and add a version menu ([#b595ead](https://github.com/tochiResources/cep/commit/b595ead) by [T0chi](https://github.com/T0chi))

</details>

## 0.2.5 (December 2026)

<details>
<summary>Chores</summary>

- Rename `com.tochiresources.*` ids to `moe.tochi.*` ([#8928c32](https://github.com/tochiResources/cep/commit/8928c32) by [T0chi](https://github.com/T0chi))

</details>

## 0.2.2 (December 2026)

<details>
<summary>Documentation</summary>

- Add favicon ([#115dd28](https://github.com/tochiResources/cep/commit/115dd28) by [T0chi](https://github.com/T0chi))

</details>

## 0.2.0 (December 2026)

<details>
<summary>Documentation</summary>

- Rewrite the guide and reference for the current API ([#8a17546](https://github.com/tochiResources/cep/commit/8a17546) by [T0chi](https://github.com/T0chi))

</details>

## 0.1.5 (December 2026)

<details>
<summary>Documentation</summary>

- Align the build and sdk rows in the package exports table ([#08a48a4](https://github.com/tochiResources/cep/commit/08a48a4) by [T0chi](https://github.com/T0chi))

</details>

## 0.1.1 (December 2026)

<details>
<summary>Chores</summary>

- Initial commit of the `@tochii/cep` monorepo ([#aa09282](https://github.com/tochiResources/cep/commit/aa09282) by [T0chi](https://github.com/T0chi))

</details>
