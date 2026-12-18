# Game localization regression check

Run a local structural check on game translation exports. The optional GitHub Action compares current errors with a reviewed baseline so existing issues do not block every build. It supports CSV/TSV tables and separate flat JSON dictionaries. It makes no network requests and does not modify translations.

Try the [browser version on GitHub Pages](https://allen-bwfv.github.io/ztools/tools/game-localization-checker/web/). Files are processed locally in the browser. Run `node sync-web.cjs` after changing the CLI engine, then run the tests to verify both copies match.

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
- uses: Allen-bWFv/ztools/tools/game-localization-checker@c03bda149c7ade61603fca7309647d0797433831
  id: localization
  with:
    config: localization/project.json
    baseline: localization/baseline.json
```

Outputs are `errors`, `warnings`, `new-errors` and `resolved-errors`. New errors fail the step. The action rejects paths outside the workspace, including symlink escapes. Use normal `pull_request` workflows for untrusted contributions and avoid exposing secrets to them.

The checker covers missing and duplicate keys, empty values, common placeholders, and supported rich-text tags. Changes to TextMesh Pro sprite and link identifiers are reported for review. It does not assess translation quality, plural semantics or in-game layout. Review warnings and custom formats manually.

中文说明见 [README.zh-CN.md](README.zh-CN.md)。需要定制问题报告和复检配置的团队可查看 [EasyFunny 检查服务](https://easyfunny.fun/game-localization-checker/review/?utm_source=ztools_ci&lang=zh#zh)。服务需先商定范围和价格。
