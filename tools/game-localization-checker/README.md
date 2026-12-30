# Game localization regression check

[Download offline bundle](https://github.com/Allen-bWFv/ztools/releases/tag/game-localization-checker-v1.0.0)

Run a local structural check on game translation exports. The optional GitHub Action compares current errors with a reviewed baseline so existing issues do not block every build. It supports CSV/TSV tables and separate flat JSON dictionaries. It makes no network requests and does not modify translations.

Try the [browser version on GitHub Pages](https://allen-bwfv.github.io/ztools/tools/game-localization-checker/web/). Files are processed locally in the browser. Run `node sync-web.cjs` after changing the CLI engine, then run the tests to verify both copies match.

## Ren’Py interpolation

For simple Ren’Py variables, enable the browser option or set `"options": {"renpy": true}` in the CLI project. The checker compares names, attributes, numeric indexes, conversion flags and format specs. It never evaluates Python. Complex expressions and Ren’Py text tags require manual review. Other placeholder formats are not checked in this mode.

Run `node check.cjs check examples/renpy-project.json examples/renpy-baseline.json` to see two new errors, then use `examples/renpy-repaired.json` to verify the fixes. The sample baseline is from the repaired file.

## Try the examples

Node.js 18 or newer is required for the CLI. The GitHub Action uses Node.js 24. From this directory:

```sh
node check.cjs check examples/before.json examples/baseline.json
node check.cjs check examples/repaired.json examples/baseline.json
node --test action.test.cjs engine.test.cjs
```

The first example has five known errors in its baseline. The repaired example resolves all five and retains two unchanged-text warnings. Both pass. A new structural error exits with status 1. Invalid input or an incompatible baseline exits with status 2.

## Set up your project

Copy `examples/before.json` and edit the file path and column names. For separate dictionaries use `{"format":"json","sourceFile":"en.json","targets":{"zh-CN":"zh-CN.json"}}`. Paths in the configuration are relative to that configuration file. Each input is limited to 3 MB, and reports with over 5,000 findings must be split.

For Godot 4.6 CSV files with `?context`, the first column is the key and may also be the source language. The checker identifies entries by both key and context. Try `examples/godot-context.json`. Godot `?plural` tables are rejected until plural-aware checking is available. Context and plural formats are described in the [Godot documentation](https://docs.godotengine.org/en/stable/tutorials/i18n/localization_using_spreadsheets.html).

For release comparison, optionally set `previousFile` in a CSV project. Both files must use the same unique mapped headers and stable keys. The checker warns when source text changes and a nonempty translation remains unchanged. `check` includes these warnings in `sourceChanges` with source previews. They are review items and do not fail the action. Text used as the key cannot be matched after it changes. Try `examples/release-project.json` and create a baseline with the snapshot command below. The browser also accepts a previous CSV. Previous-release comparison is unavailable for JSON.

Review the current findings before creating a baseline. The snapshot command refuses to overwrite a file. Only add `--accept-current-errors` after reviewing the existing errors. Commit the reviewed baseline with the project, and review any later baseline changes.

```sh
node check.cjs snapshot project.json baseline.json
node check.cjs check project.json baseline.json
```

The CLI prints individual findings locally. Baselines contain hashes of error identifiers. The action publishes only numeric counts in its output and job summary. Paths and translation text are never printed by the action. Keep project files and workflow logs private as appropriate.

## GitHub Actions

Check out the repository before this step. The example pins a reviewed commit. Set paths relative to the checked-out workspace and review any version upgrade.

```yaml
- uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
- uses: Allen-bWFv/ztools/tools/game-localization-checker@b14b39ed9901bc27cbc3e8469f05fba8f70fa818
  id: localization
  with:
    config: localization/project.json
    baseline: localization/baseline.json
```

Outputs are `errors`, `warnings`, `new-errors` and `resolved-errors`. New errors fail the step. The action rejects paths outside the workspace, including symlink escapes. Use normal `pull_request` workflows for untrusted contributions and avoid exposing secrets to them.

The checker covers missing and duplicate keys, empty values, common placeholders, and supported rich-text tags. Changes to TextMesh Pro sprite and link identifiers are reported for review. It does not assess translation quality, plural semantics or in-game layout. Review warnings and custom formats manually.

If you need a pre-release review, [send a private inquiry to EasyFunny](https://easyfunny.fun/game-localization-checker/review/?utm_source=ztools_ci#inquiry). Include the export format, approximate number of source keys, and target languages. We agree on scope and price before work begins.

中文说明见 [README.zh-CN.md](README.zh-CN.md)。

## Gettext PO and POT files

Open the [local PO/POT checker](web/po/) on the published Pages site or serve `web/` locally. Select a source template and a translated PO file. The browser compares contexts, missing and empty entries, fuzzy flags, plural slots, common placeholders and supported rich-text tags. Files stay on the device. CSV findings can be exported locally.

Each UTF-8 file is limited to 3 MB and 10,000 active entries. The source `msgid` is treated as source text. Duplicate identifiers and unsupported syntax are rejected. Plural expressions are never executed. Different singular and plural source formats need manual review. The tool cannot assess translation quality or in-game layout.
