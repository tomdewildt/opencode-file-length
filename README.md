# OpenCode File Length

[![Version](https://img.shields.io/npm/v/@tomdewildt/opencode-file-length)](https://www.npmjs.com/package/@tomdewildt/opencode-file-length)
[![Build](https://img.shields.io/github/actions/workflow/status/tomdewildt/opencode-file-length/ci.yml?branch=master&label=build)](https://github.com/tomdewildt/opencode-file-length/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/actions/workflow/status/tomdewildt/opencode-file-length/cd.yml?label=release)](https://github.com/tomdewildt/opencode-file-length/actions/workflows/cd.yml)
[![License](https://img.shields.io/github/license/tomdewildt/opencode-file-length)](https://github.com/tomdewildt/opencode-file-length/blob/master/LICENSE)

Plugin for [OpenCode](https://opencode.ai/) v2 that warns the model when a file it edited is longer than a line limit, so it splits the file instead of letting it grow. The warning is given once per file per session, so it doesn't flood the context while the model keeps working in a long file.

# How To Run

Prerequisites:

- mise version `2025.1.0` or later
- bun version `1.4.0` or later
- opencode version `2.0.0` or later

### Development

1. Run `mise run init` to initialize the environment.
2. Run `mise run test` to run the tests.
3. Run `mise run build` to bundle the plugin into `dist/`.

# How To Use

List the plugin after any formatter and LSP plugins, so it counts the formatted file:

```json
{
  "plugins": [
    "@tomdewildt/opencode-formatter",
    "@tomdewildt/opencode-lsp",
    { "package": "@tomdewildt/opencode-file-length", "options": { "limit": 400 } }
  ]
}
```

### Configuration

| Option  | Default | Description                                                 |
| ------- | ------- | ----------------------------------------------------------- |
| enabled | `true`  | Set to `false` to turn the warning off.                     |
| limit   | `500`   | Highest line count that does not trigger a warning.         |
| hooks   | `{}`    | Per-hook overrides, e.g. `{ "edit": { "disabled": true } }` |

### Hooks

| Hook | Tools                    | Description                                                                                       |
| ---- | ------------------------ | ------------------------------------------------------------------------------------------------- |
| edit | `edit`, `write`, `patch` | Counts the lines of every changed file (like `wc -l`, binaries skipped) and warns above the limit |

The model sees one block per long file, appended to the tool result:

```
<file-length hook="tomdewildt.file-length" file="src/app.ts" lines="612" limit="500">
This file is too long: split it into smaller modules.
</file-length>
```

# References

[Bun Docs](https://bun.sh/docs)

[OpenCode Docs](https://opencode.ai/docs/)

[OpenCode Plugins Docs](https://opencode.ai/docs/plugins/)
