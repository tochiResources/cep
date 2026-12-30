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

### Package changes

#### Removed
- `@tochii/cep-template-default`
  - `@tochii/cep` `^0.1.0`
  - `@types/node` `^22.20.8`
  - `tsx` `^4.23.16`
  - `typescript` `^7.0.2`
  - `vite` `^8.4.6`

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

<details>
<summary>Chores</summary>

#### Templates
<ul>
<li>
<details>
<summary>Enable cepCompat in the default Vite config (<a href="https://github.com/tochiResources/cep/commit/d9e51638ff36c2a81b09b3c645b9c7cea8f55706">#d9e5163</a> by <a href="https://github.com/T0chi">T0chi</a>)</summary>

- Add the compatibility plugin to the tracked scaffold template so new extensions get Node `createRequire` probing patched out of the box.

</details>
</li>
</ul>

</details>

### Package changes

#### Removed
- `@tochii/cep-template-default`
  - `@tochii/cep` `^0.1.0`
  - `@types/node` `^22.20.8`
  - `tsx` `^4.23.16`
  - `typescript` `^7.0.2`
  - `vite` `^8.4.6`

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

### Package changes

#### Added
- `@tochii/cep`
  - `zod` `^4.3.0`
- `@tochii/cep-build`
  - `zod` `^4.3.0`

#### Updated
- `@tochii/cep`
  - `@deltabox/toolchain` `^3.4.10` → `^3.4.12`

#### Removed
- `@tochii/cep-template-default`
  - `@tochii/cep` `^0.1.0`
  - `@types/node` `^22.20.8`
  - `tsx` `^4.23.16`
  - `typescript` `^7.0.2`
  - `vite` `^8.4.6`

## 0.2.6 (December 2026)

<details>
<summary>Documentation</summary>

- Use code groups and file titles in examples and add a version menu ([#b595ead](https://github.com/tochiResources/cep/commit/b595ead) by [T0chi](https://github.com/T0chi))

</details>

<details>
<summary>CI</summary>

#### Release
- Bump `@deltabox/toolchain` to `^3.4.10` and publish every public workspace ([#88dd169](https://github.com/tochiResources/cep/commit/88dd169) by [T0chi](https://github.com/T0chi))

</details>

### Package changes

#### Added
- `@tochii/cep-docs`
  - `vitepress-plugin-group-icons` `^1.8.2`

#### Updated
- `@tochii/cep`
  - `@deltabox/toolchain` `^3.4.5` → `^3.4.10`

#### Removed
- `@tochii/cep-template-default`
  - `@tochii/cep` `^0.1.0`
  - `@types/node` `^22.20.8`
  - `tsx` `^4.23.16`
  - `typescript` `^7.0.2`
  - `vite` `^8.4.6`

## 0.2.5 (December 2026)

<details>
<summary>Chores</summary>

- Rename `com.tochiresources.*` ids to `moe.tochi.*` ([#8928c32](https://github.com/tochiResources/cep/commit/8928c32) by [T0chi](https://github.com/T0chi))

</details>

### Package changes

#### Removed
- `@tochii/cep-template-default`
  - `@tochii/cep` `^0.1.0`
  - `@types/node` `^22.20.8`
  - `tsx` `^4.23.16`
  - `typescript` `^7.0.2`
  - `vite` `^8.4.6`

## 0.2.4 (December 2026)

<details>
<summary>CI</summary>

#### Release
- Pack with `yarn pack` and publish with `npm publish` so npm gets the README ([#0a27f6c](https://github.com/tochiResources/cep/commit/0a27f6c) by [T0chi](https://github.com/T0chi))

</details>

### Package changes

#### Removed
- `@tochii/cep-template-default`
  - `@tochii/cep` `^0.1.0`
  - `@types/node` `^22.20.8`
  - `tsx` `^4.23.16`
  - `typescript` `^7.0.2`
  - `vite` `^8.4.6`

## 0.2.3 (December 2026)

<details>
<summary>Chores</summary>

- Update `README.md` ([#e8c538b](https://github.com/tochiResources/cep/commit/e8c538b) by [T0chi](https://github.com/T0chi))

</details>

### Package changes

#### Removed
- `@tochii/cep-template-default`
  - `@tochii/cep` `^0.1.0`
  - `@types/node` `^22.20.8`
  - `tsx` `^4.23.16`
  - `typescript` `^7.0.2`
  - `vite` `^8.4.6`

## 0.2.2 (December 2026)

<details>
<summary>Documentation</summary>

- Add favicon ([#115dd28](https://github.com/tochiResources/cep/commit/115dd28) by [T0chi](https://github.com/T0chi))

</details>

### Package changes

#### Removed
- `@tochii/cep-template-default`
  - `@tochii/cep` `^0.1.0`
  - `@types/node` `^22.20.8`
  - `tsx` `^4.23.16`
  - `typescript` `^7.0.2`
  - `vite` `^8.4.6`

## 0.2.1 (December 2026)

<details>
<summary>Chores</summary>

- Add `docs/.vitepress/cache` to gitignore ([#8e34260](https://github.com/tochiResources/cep/commit/8e34260) by [T0chi](https://github.com/T0chi))

</details>

### Package changes

#### Removed
- `@tochii/cep-template-default`
  - `@tochii/cep` `^0.1.0`
  - `@types/node` `^22.20.8`
  - `tsx` `^4.23.16`
  - `typescript` `^7.0.2`
  - `vite` `^8.4.6`

## 0.2.0 (December 2026)

<details>
<summary>New features</summary>

#### Build
- Ship the `cep-install` bin ([#5927594](https://github.com/tochiResources/cep/commit/5927594) by [T0chi](https://github.com/T0chi))

#### Runtime
- Export `runtime/sync/ws` with an optional `ws` peer dependency ([#53ca4ab](https://github.com/tochiResources/cep/commit/53ca4ab) by [T0chi](https://github.com/T0chi))

#### Panel
- Add `dispatchName` and `createError` options and export `BridgeError` ([#b9fec77](https://github.com/tochiResources/cep/commit/b9fec77) by [T0chi](https://github.com/T0chi))

</details>

<details>
<summary>Bug fixes</summary>

#### Build
- Default `cep-dev --scope` to `local` and reject unknown scopes ([#1643e0b](https://github.com/tochiResources/cep/commit/1643e0b) by [T0chi](https://github.com/T0chi))

</details>

<details>
<summary>Documentation</summary>

- Rewrite the guide and reference for the current API ([#8a17546](https://github.com/tochiResources/cep/commit/8a17546) by [T0chi](https://github.com/T0chi))

</details>

<details>
<summary>Chores</summary>

- Remove a stale release comment from `vite.config.ts` ([#55326fd](https://github.com/tochiResources/cep/commit/55326fd) by [T0chi](https://github.com/T0chi))

</details>

### Package changes

#### Updated
- `@tochii/cep`
  - `ws` `^8.23.4` → `^8.0.0`

#### Removed
- `@tochii/cep-template-default`
  - `@tochii/cep` `^0.1.0`
  - `@types/node` `^22.20.8`
  - `tsx` `^4.23.16`
  - `typescript` `^7.0.2`
  - `vite` `^8.4.6`

## 0.1.9 (December 2026)

<details>
<summary>Bug fixes</summary>

#### Templates
- Add `vite/client` types so CSS imports typecheck ([#18ff711](https://github.com/tochiResources/cep/commit/18ff711) by [T0chi](https://github.com/T0chi))

#### Cli
- Ship template `.gitignore` files and skip `template.json` when scaffolding ([#aceabc7](https://github.com/tochiResources/cep/commit/aceabc7) by [T0chi](https://github.com/T0chi))

</details>

<details>
<summary>Documentation</summary>

#### Cli
- Add a `README.md` pointing to `@tochii/cep` ([#268f489](https://github.com/tochiResources/cep/commit/268f489) by [T0chi](https://github.com/T0chi))

</details>

<details>
<summary>CI</summary>

#### Release
- Publish all public workspaces with `yarn workspaces foreach` ([#3874cdd](https://github.com/tochiResources/cep/commit/3874cdd) by [T0chi](https://github.com/T0chi))

</details>

<details>
<summary>Chores</summary>

- Add `keywords` to the root `package.json` ([#a21e546](https://github.com/tochiResources/cep/commit/a21e546) by [T0chi](https://github.com/T0chi))

</details>

### Package changes

#### Removed
- `@tochii/cep-template-default`
  - `@tochii/cep` `^0.1.0`
  - `@types/node` `^22.20.8`
  - `tsx` `^4.23.16`
  - `typescript` `^7.0.2`
  - `vite` `^8.4.6`

## 0.1.8 (December 2026)

<details>
<summary>Documentation</summary>

- Remove the Packages section from `README.md` ([#8371143](https://github.com/tochiResources/cep/commit/8371143) by [T0chi](https://github.com/T0chi))

</details>

<details>
<summary>CI</summary>

#### Release
- Return to the managed release flow from `dbx` 3.4.5 ([#a1f3410](https://github.com/tochiResources/cep/commit/a1f3410) by [T0chi](https://github.com/T0chi))

</details>

<details>
<summary>Chores</summary>

#### Deps
- Update `@deltabox/toolchain` to `^3.4.5` ([#6b161f4](https://github.com/tochiResources/cep/commit/6b161f4) by [T0chi](https://github.com/T0chi))

</details>

### Package changes

#### Updated
- `@tochii/cep`
  - `@deltabox/toolchain` `^3.4.3` → `^3.4.5`

#### Removed
- `@tochii/cep-template-default`
  - `@tochii/cep` `^0.1.0`
  - `@types/node` `^22.20.8`
  - `tsx` `^4.23.16`
  - `typescript` `^7.0.2`
  - `vite` `^8.4.6`

## 0.1.7 (December 2026)

<details>
<summary>CI</summary>

- Pin `voidzero-dev/setup-vp` to `v1.23.2` ([#8e3eb2d](https://github.com/tochiResources/cep/commit/8e3eb2d) by [T0chi](https://github.com/T0chi))

</details>

<details>
<summary>Chores</summary>

#### Deps
- Update `node-gyp` to 13.2.0 so `tar` resolves to 8.x ([#c026269](https://github.com/tochiResources/cep/commit/c026269) by [T0chi](https://github.com/T0chi))

</details>

### Package changes

#### Removed
- `@tochii/cep-template-default`
  - `@tochii/cep` `^0.1.0`
  - `@types/node` `^22.20.8`
  - `tsx` `^4.23.16`
  - `typescript` `^7.0.2`
  - `vite` `^8.4.6`

## 0.1.6 (December 2026)

<details>
<summary>Chores</summary>

#### Deps
<ul>
<li>
<details>
<summary>Bump the security-updates group across 1 directory with 5 updates ([#6](https://github.com/tochiResources/cep/issues/6)) (<a href="https://github.com/tochiResources/cep/commit/43ab66e72cd6414dec313e3f4d1f80657710e3ad">#43ab66e</a> by <a href="https://github.com/apps/dependabot">dependabot[bot]</a>)</summary>

- Bumps the security-updates group with 5 updates in the / directory:

| Package | From | To |
| --- | --- | --- |
| [es-toolkit](https://github.com/toss/es-toolkit) | `1.52.0` | `1.54.0` |
| [fast-uri](https://github.com/fastify/fast-uri) | `3.1.8` | `3.1.9` |
| [semver](https://github.com/npm/node-semver) | `7.8.5` | `7.8.6` |
| [tar](https://github.com/isaacs/node-tar) | `7.5.22` | `7.5.24` |
| [undici](https://github.com/nodejs/undici) | `8.11.2` | `8.14.1` |

- Updates `es-toolkit` from 1.52.0 to 1.54.0
- [Release notes](https://github.com/toss/es-toolkit/releases)
- [Changelog](https://github.com/toss/es-toolkit/blob/main/CHANGELOG.md)
- [Commits](https://github.com/toss/es-toolkit/compare/v1.52.0...v1.54.0)
- Updates `fast-uri` from 3.1.8 to 3.1.9
- [Release notes](https://github.com/fastify/fast-uri/releases)
- [Commits](https://github.com/fastify/fast-uri/compare/v3.1.8...v3.1.9)
- Updates `semver` from 7.8.5 to 7.8.6
- [Release notes](https://github.com/npm/node-semver/releases)
- [Changelog](https://github.com/npm/node-semver/blob/main/CHANGELOG.md)
- [Commits](https://github.com/npm/node-semver/compare/v7.8.5...v7.8.6)
- Updates `tar` from 7.5.22 to 7.5.24
- [Release notes](https://github.com/isaacs/node-tar/releases)
- [Changelog](https://github.com/isaacs/node-tar/blob/main/CHANGELOG.md)
- [Commits](https://github.com/isaacs/node-tar/compare/v7.5.22...v7.5.24)
- Updates `undici` from 8.11.2 to 8.14.1
- [Release notes](https://github.com/nodejs/undici/releases)
- [Commits](https://github.com/nodejs/undici/compare/v8.11.2...v8.14.1)
- --- updated-dependencies:
- dependency-name: es-toolkit dependency-version: 1.54.0 dependency-type: indirect dependency-group: security-updates
- dependency-name: fast-uri dependency-version: 3.1.9 dependency-type: indirect dependency-group: security-updates
- dependency-name: semver dependency-version: 7.8.6 dependency-type: indirect dependency-group: security-updates
- dependency-name: tar dependency-version: 7.5.24 dependency-type: indirect dependency-group: security-updates
- dependency-name: undici dependency-version: 8.14.1 dependency-type: indirect dependency-group: security-updates ...
- **Signed-off-by:** dependabot[bot] <support@github.com>
- **Co-authored-by:** dependabot[bot] <49699333+dependabot[bot]@users.noreply.github.com>

</details>
</li>
</ul>

</details>

### New contributors
- [dependabot[bot]](https://github.com/apps/dependabot)
  - Bump the security-updates group across 1 directory with 5 updates ([#6](https://github.com/tochiResources/cep/issues/6)) ([#43ab66e](https://github.com/tochiResources/cep/commit/43ab66e))

### Package changes

#### Removed
- `@tochii/cep-template-default`
  - `@tochii/cep` `^0.1.0`
  - `@types/node` `^22.20.8`
  - `tsx` `^4.23.16`
  - `typescript` `^7.0.2`
  - `vite` `^8.4.6`

## 0.1.5 (December 2026)

<details>
<summary>Documentation</summary>

- Align the build and sdk rows in the package exports table ([#08a48a4](https://github.com/tochiResources/cep/commit/08a48a4) by [T0chi](https://github.com/T0chi))

</details>

<details>
<summary>Chores</summary>

- Declare oxc `fmt`/`lint` at the top level with `viteFmt`/`viteLint` ([#df76747](https://github.com/tochiResources/cep/commit/df76747) by [T0chi](https://github.com/T0chi))
- Update description ([#3028458](https://github.com/tochiResources/cep/commit/3028458) by [T0chi](https://github.com/T0chi))
- Update `README.md` ([#393f2a3](https://github.com/tochiResources/cep/commit/393f2a3) by [T0chi](https://github.com/T0chi))

#### Deps
- Update `@deltabox/toolchain` to `^3.4.3` and `vite-plus` to `^1.12.0` ([#55ec265](https://github.com/tochiResources/cep/commit/55ec265) by [T0chi](https://github.com/T0chi))

</details>

### Package changes

#### Updated
- `@tochii/cep`
  - `@deltabox/toolchain` `^3.4.1` → `^3.4.3`
  - `resolutions:vite` `npm:@voidzero-dev/vite-plus-core@8.4.2000` → `npm:@voidzero-dev/vite-plus-core@8.4.5000`
  - `vite-plus` `~1.10.0` → `^1.12.0`

#### Removed
- `@tochii/cep-template-default`
  - `@tochii/cep` `^0.1.0`
  - `@types/node` `^22.20.8`
  - `tsx` `^4.23.16`
  - `typescript` `^7.0.2`
  - `vite` `^8.4.6`

## 0.1.4 (December 2026)

<details>
<summary>CI</summary>

#### Release
- Publish on pushes to `main` with a staged `npm` fallback ([#1585bb9](https://github.com/tochiResources/cep/commit/1585bb9) by [T0chi](https://github.com/T0chi))

</details>

### Package changes

#### Removed
- `@tochii/cep-template-default`
  - `@tochii/cep` `^0.1.0`
  - `@types/node` `^22.20.8`
  - `tsx` `^4.23.16`
  - `typescript` `^7.0.2`
  - `vite` `^8.4.6`

## 0.1.3 (December 2026)

<details>
<summary>Chores</summary>

#### Ci
- Replace the commitlint scopes with this repo's areas ([#5ef1deb](https://github.com/tochiResources/cep/commit/5ef1deb) by [T0chi](https://github.com/T0chi))

</details>

### Package changes

#### Removed
- `@tochii/cep-template-default`
  - `@tochii/cep` `^0.1.0`
  - `@types/node` `^22.20.8`
  - `tsx` `^4.23.16`
  - `typescript` `^7.0.2`
  - `vite` `^8.4.6`

## 0.1.2 (December 2026)

<details>
<summary>CI</summary>

- Enable the managed `release` workflow and Dependabot ([#16790dc](https://github.com/tochiResources/cep/commit/16790dc) by [T0chi](https://github.com/T0chi))

</details>

### Package changes

#### Removed
- `@tochii/cep-template-default`
  - `@tochii/cep` `^0.1.0`
  - `@types/node` `^22.20.8`
  - `tsx` `^4.23.16`
  - `typescript` `^7.0.2`
  - `vite` `^8.4.6`

## 0.1.1 (December 2026)

<details>
<summary>Chores</summary>

- Initial commit of the `@tochii/cep` monorepo ([#aa09282](https://github.com/tochiResources/cep/commit/aa09282) by [T0chi](https://github.com/T0chi))

</details>
