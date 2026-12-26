# Build config

`@tochii/cep/build/config` exports `defineCepConfig`, which merges a partial
config over the defaults.

```ts
import { defineCepConfig } from '@tochii/cep/build/config';

export default defineCepConfig({
    bundleId: 'com.example.myext',
    bundleName: 'MyExtension',
    bundleVersion: '0.1.0', // defaults to package.json's version
    host: { name: 'AEFT', version: '12.0', csxsVersion: '5.0' },
    paths: { dist: 'dist', outRoot: 'release', nodeModules: 'node_modules' },
    jsxbin: 'off', // 'off' | 'copy' | 'replace'
    zxp: { tsa: 'digicert', allowSkipTsa: true },
    modules: [], // panel Node modules copied into dist/node_modules
});
```

| Field                        | Default               | Notes                             |
| ---------------------------- | --------------------- | --------------------------------- |
| `bundleId`                   | `com.example.cep`     | Extension bundle id.              |
| `bundleName`                 | `CepExtension`        | Human name + output folder.       |
| `bundleVersion`              | `package.json`        | Base version.                     |
| `host.name` / `host.version` | `AEFT` / `12.0`       | Host + floor (CC 2014).           |
| `host.csxsVersion`           | `5.0`                 | CSXS runtime.                     |
| `panels`                     | `defaultExtensions()` | Launcher + panel + headless host. |
| `paths.dist`                 | `dist`                | Built extension directory.        |
| `paths.outRoot`              | `extensions`          | Package output root.              |
| `jsxbin`                     | `off`                 | ExtendScript obfuscation.         |
| `modules`                    | —                     | Node modules for the panel.       |

## Bins

| Bin            | Purpose                                                    |
| -------------- | ---------------------------------------------------------- |
| `cep-jsx`      | Bundle ExtendScript entries to ES3.                        |
| `cep-lint-es3` | Lint host files for ES3 safety.                            |
| `cep-manifest` | Write `CSXS/manifest.xml`.                                 |
| `cep-package`  | Package the extension (dir + zip + zxp; `--cep` installs). |
| `cep-modules`  | Copy panel Node modules into `dist/node_modules`.          |
| `cep-release`  | Full release pipeline (checksums, assets).                 |
| `cep-matrix`   | Build the compatibility matrix.                            |
| `cep-dev`      | Local dev link/debug helper.                               |
