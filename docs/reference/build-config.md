# Build config

Every build option `defineCEP` (`@tochii/cep/config`) accepts. They're the
fields of the build `CepConfig` from `@tochii/cep/build/types`. Unset fields
fall back to `DEFAULT_CEP_CONFIG`.

```ts [cep.config.ts]
import { defineCEP } from '@tochii/cep/config';

export default defineCEP({
    bundleId: 'com.example.myext',
    bundleName: 'MyExtension',
    packageJson: true,
    host: { name: 'AEFT', version: '12.0', csxsVersion: '5.0' },
    paths: { dist: 'dist', outRoot: 'release', nodeModules: 'node_modules' },
    jsxbin: 'off',
    zxp: { tsa: 'digicert', generateCert: true },
    modules: [],
    releaseAssets: [],
    panels: [/* … */],
    events: {/* … */},
});
```

For the build helpers alone, without panels and events, `defineCepConfig` from
`@tochii/cep/build/config` merges a partial `CepConfig` over the same defaults.

## Bundle

| Field           | Default           | Description                                                                     |
| --------------- | ----------------- | ------------------------------------------------------------------------------- |
| `bundleId`      | `com.example.cep` | Extension bundle id. Comes from `package.json` `name` when `packageJson` is on. |
| `bundleName`    | `CepExtension`    | Human name and release folder name. Defaults to `bundleId` with `defineCEP`.    |
| `bundleVersion` | `0.0.0`           | Numeric version. Comes from `package.json` `version` when `packageJson` is on.  |
| `tag`           |                   | Prerelease tag (`beta`), from the version's prerelease part.                    |
| `suffixVersion` | `false`           | Append the version and tag to the release name.                                 |
| `packageJson`   | `true`            | `true`, `false` or `{ enabled, path }`. Read metadata from a `package.json`.    |

## Host

| Field              | Default | Description                    |
| ------------------ | ------- | ------------------------------ |
| `host.name`        | `AEFT`  | Host application id.           |
| `host.version`     | `12.0`  | Lowest host version (CC 2014). |
| `host.csxsVersion` | `5.0`   | CSXS runtime version.          |

## Panels & events

| Field               | Default               | Description                                                                                             |
| ------------------- | --------------------- | ------------------------------------------------------------------------------------------------------- |
| `panels`            | `defaultExtensions()` | With `defineCEP`: [panel definitions](/guide/config#panels). In a raw `CepConfig`: manifest extensions. |
| `events`            | `{}`                  | Custom host → panel events ([`defineCEPEvent`](/guide/config#events)).                                  |
| `manifest.generate` | `true`                | Set `false` to keep a hand-written `CSXS/manifest.xml`.                                                 |

## Paths

| Field               | Default               | Description                                   |
| ------------------- | --------------------- | --------------------------------------------- |
| `paths.dist`        | `dist`                | The built (unpacked) extension.               |
| `paths.outRoot`     | `<root>/extensions`   | Where packages go: `<outRoot>/<bundleName>/`. |
| `paths.nodeModules` | `<root>/node_modules` | Source for `modules`.                         |

## Output

| Field           | Default | Description                                                                                               |
| --------------- | ------- | --------------------------------------------------------------------------------------------------------- |
| `jsxbin`        | `off`   | `off`, `copy` (ship `.jsxbin` next to `.jsx`) or `replace` (only `.jsxbin`, with the manifest rewritten). |
| `modules`       |         | Panel Node modules installed into `<dist>/node_modules` (transitive dependencies included).               |
| `releaseAssets` |         | Extra files bundled into the release zip by `cep-release`.                                                |

## ZXP signing (`zxp`)

| Field              | Default                    | Description                                                                    |
| ------------------ | -------------------------- | ------------------------------------------------------------------------------ |
| `zxp.cert`         | `ZXP_CERT`                 | `.p12` certificate path.                                                       |
| `zxp.password`     | `ZXP_PASSWORD`             | Certificate password.                                                          |
| `zxp.generateCert` | `false`                    | Generate a self-signed certificate at `cert` when missing, and reuse it later. |
| `zxp.certDetails`  |                            | `{ country, province, organization, name }` for a generated certificate.       |
| `zxp.tsa`          | `digicert`                 | Timestamp authority: `digicert`, `apple` or a URL.                             |
| `zxp.allowSkipTsa` | `true`                     | Retry without a timestamp when the authority can't be reached.                 |
| `zxp.signCmd`      | `ZXPSIGNCMD`, then bundled | Path to `ZXPSignCmd`.                                                          |

Without a certificate (and without `generateCert`), the `.zxp` is an unsigned
copy of the `.zip`. See [ZXP signing](/guide/build#zxp-signing).

## Environment variables

| Variable                   | Used for                                                  |
| -------------------------- | --------------------------------------------------------- |
| `ZXP_CERT`, `ZXP_PASSWORD` | Signing certificate and password.                         |
| `ZXPSIGNCMD`               | A specific `ZXPSignCmd` binary.                           |
| `JSXBIN_BIN`               | The `jsxbin` compiler, for `jsxbin: 'copy' \| 'replace'`. |
