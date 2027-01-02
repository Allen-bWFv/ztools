# ZTools — game development and creator tools

Free browser and offline tools for game localization, CSV review and creator revenue splits. The tools process data locally where noted in their individual documentation.

[Offline CSV and Excel folder merger](tools/csv-merge-review/offline/README.md) combines multiple exports with column mapping, exact duplicate reporting and row provenance.

[Open the browser CSV and Excel folder merger](https://easyfunny.fun/go/ztools-browser-folder) to merge files locally and export an XLSX or review report. The [GitHub Pages mirror](https://allen-bwfv.github.io/ztools/tools/csv-merge-review/browser-folder/) is also available.

## Creator sales and monthly splits · 创作者销售与月度分账

- [Creator Cost Recovery Planner](tools/creator-cost-recovery/README.md) models an upfront advance before splitting monthly net. [Open the planner](https://allen-bwfv.github.io/ztools/tools/creator-cost-recovery/).

- [Creator CSV Reconciler](https://easyfunny.fun/creator-csv-reconciler/) compares overlapping sales exports and flags conflicts.
- [Monthly Creator Split](tools/creator-monthly-split/README.md) applies dated agreements to signed sales and refunds. [Open the free offline browser tool](https://allen-bwfv.github.io/ztools/tools/creator-monthly-split/).
- [Creator Payout Batch Allocator](tools/creator-payout-batch/README.md) splits a pooled deposit across project-months and exports monthly split input.
- [Worked example](https://easyfunny.fun/creator-royalty-split/monthly.html#worked-example) shows how a changed agreement affects allocation. [Optional setup inquiry](https://easyfunny.fun/go/ztools-monthly-inquiry) lists the US$29 pilot scope and terms for discussion. No payment is collected by the tool.

## Game localization · 游戏本地化

Start with the [localization CSV / JSON checker](https://allen-bwfv.github.io/ztools/tools/game-localization-checker/web/), [PO / POT checker](https://allen-bwfv.github.io/ztools/tools/game-localization-checker/web/po/) or [font coverage checker](https://allen-bwfv.github.io/ztools/tools/game-font-coverage/). Godot plugins, examples and limitations are listed below.

Browse the [searchable ZTools directory](https://allen-bwfv.github.io/ztools/) for more tools.

# Game localization tools

[Pixelorama Chinese PO coverage case study](examples/pixelorama-zh-cn-coverage/README.md)

Free browser tools for game developers

- [CSV / JSON localization checker](https://allen-bwfv.github.io/ztools/tools/game-localization-checker/web/) checks keys, placeholders and translation differences locally.
- [Gettext PO / POT checker](https://allen-bwfv.github.io/ztools/tools/game-localization-checker/web/po/) compares a source template and translation locally, with CSV export. [Sample review and recheck](https://easyfunny.fun/game-localization-checker/review/sample-report.html#po-example) show the report format.
- [Sample localization QA report](https://easyfunny.fun/game-localization-checker/review/sample-report.html?utm_source=ztools_localization_sample) shows annotated findings. The [scoped review pilot](https://easyfunny.fun/game-localization-checker/review/?utm_source=ztools_localization_review) lists the indicative price and inquiry process.
- [Font glyph coverage](https://allen-bwfv.github.io/ztools/tools/game-font-coverage/) checks characters against font files in the browser.
- [Godot Web font fallback demo](examples/godot-web-font-fallback/README.md) ([guide](https://easyfunny.fun/game-font-coverage/?utm_source=ztools_font_fallback#web-font-title)) compares explicit font chains with a runnable scene and headless checks.
- [Godot localization QA plugin 1.0.1](https://github.com/Allen-bWFv/ztools/releases/tag/godot-localization-qa-v1.0.1) runs in the editor.
- [Godot UI text audit 1.0.0](https://github.com/Allen-bWFv/ztools/releases/tag/godot-ui-text-audit-v1.0.0) creates an offline review list from scenes and scripts.
- [Godot CSV import guide and examples](https://easyfunny.fun/godot-csv-import-notes/) explains the tested import cases.

The [tool directory](https://allen-bwfv.github.io/ztools/) also links to these resources. Review the individual tool documentation for limitations and usage.

## itch.io price planning

[Offline price planner](examples/itchio-price-planner/README.md) compares three prices and exports a local CSV. The [online version](https://easyfunny.fun/itchio-revenue-calculator/?utm_source=ztools_itchio_price) includes related guides.

# ZTools

日常地理、开发和数据处理工具导航。[打开在线导航](https://allen-bwfv.github.io/ztools/)。

在本地预览导航时，可在仓库根目录运行 `python -m http.server 8000`，然后打开 `http://localhost:8000/`。

## CSV merge and duplicate review

[Merge two CSV files locally](tools/csv-merge-review/README.md) ([browser tool](https://allen-bwfv.github.io/ztools/tools/csv-merge-review/web/)) using one or more shared key columns. Review conflicting rows before export. The [worked guide](https://easyfunny.fun/go/ztools-csv-merge-guide) explains the process and spreadsheet safety options.

## Creator royalty splitting

Allocate project proceeds by collaborator using the [local calculator](https://easyfunny.fun/creator-royalty-split/?utm_source=ztools_creator_royalty) and [synthetic CSV example](examples/creator-royalty-split/README.md).

[Monthly creator split](tools/creator-monthly-split/README.md) applies dated agreements to signed sales and refunds. The [offline browser tool](https://allen-bwfv.github.io/ztools/tools/creator-monthly-split/) exports a monthly allocation CSV.

[Download the monthly split ZIP 1.0.0](https://github.com/Allen-bWFv/ztools/releases/tag/creator-monthly-split-v1.0.0) for a self-contained HTML tool, synthetic CSV examples and a checksum. The [worked example](https://easyfunny.fun/creator-royalty-split/monthly.html#worked-example) shows how refunds and changed agreements affect the result.

[Offline creator settlement workbook](examples/creator-royalty-split/creator-settlement-template.xlsx) includes sales deductions, cost reimbursement and prior payments for one project and currency.

## Creator sales CSV reconciliation

[Local CLI and synthetic fixtures](tools/creator-csv-reconciler/README.md) support one or two exports with explicit overlap review.

Compare overlapping exports with [synthetic examples](examples/creator-csv-reconciliation/README.md). The [browser edition](https://easyfunny.fun/creator-csv-reconciler/?utm_source=ztools_creator_csv) processes up to two files locally. The separate offline edition is available by license inquiry.

[Download the free Creator CSV CLI 1.0.0](https://github.com/Allen-bWFv/ztools/releases/tag/creator-csv-reconciler-v1.0.0) with synthetic examples and a checksum.

## Gumroad CSV date ranges

[Calculate the UTC export window](https://easyfunny.fun/gumroad-csv-date-range/) for a local sales period, including daylight saving changes. The guide explains how to compare sales and payouts.

## Godot 任务表检查器

[离线任务表检查器](tools/godot-mission-catalog-check/README.md)检查 JSON 必填字段和重复 ID，附带示例及测试。独立工具采用 MIT 许可。

[Signal Harbor UI Kit](https://easyfunny.fun/signal-harbor-ui-kit/?utm_source=ztools_signal_harbor)另行提供界面源码包和授权咨询。

## 本地化语义复核

[本地模型复核工具](tools/localization-semantic-review/README.md) 可提示疑似译文串行、占位符和数字变化。[网页预览](https://easyfunny.fun/localization-semantic-review/)会将提交的文本发送至本站处理，请勿输入机密信息。

## 游戏本地化表检查

[Godot CSV 备注列实测与离线复现](tools/godot-csv-import-lab/README.md) · [双语图文指南](https://easyfunny.fun/godot-csv-import-notes/)

[Godot 界面文字离线扫描](tools/godot-ui-text-audit/README.md)列出需要人工复核的场景文字和脚本赋值，附带示例与测试。扫描不会修改项目。


[下载 Godot 插件 1.0.1 稳定版](https://github.com/Allen-bWFv/ztools/releases/tag/godot-localization-qa-v1.0.1) · [SHA-256 校验](https://github.com/Allen-bWFv/ztools/releases/download/godot-localization-qa-v1.0.1/easyfunny-localization-qa-1.0.1.zip.sha256)

Godot 用户可以下载 [EasyFunny Localization QA 插件](https://easyfunny.fun/game-localization-checker/godot-addon/#zh)，在编辑器内离线检查 CSV 和版本变化。[安装说明](addons/easyfunny_localization_qa/README.zh-CN.md)和源码均在插件目录，目录独立采用 MIT 许可证。已在 Godot 4.6.3 中测试。

[EasyFunny 游戏本地化检查器](https://easyfunny.fun/game-localization-checker/?utm_source=ztools_localization&lang=zh)可比较 CSV 或两个扁平 JSON 文件，定位缺失键、空翻译、常见占位符和富文本标签问题。文件内容在浏览器内处理。

也可直接打开 [ZTools GitHub Pages 浏览器版](https://allen-bwfv.github.io/ztools/tools/game-localization-checker/web/)。

可以先将以下示例粘贴到 CSV 输入区，读取表格并选择 `en` 为源语言、`zh_CN` 为目标语言。

```csv
keys,en,zh_CN
menu.play,Play,开始
hud.hp,HP: %d,生命：%s
quest.reward,Found {count} coins.,找到金币。
```

示例会报告两处占位符错误。将 `%s` 改为 `%d`，并在任务奖励译文中补回 `{count}` 后重新检查，即可核对修复结果。工具无法判断译文的语言质量或游戏内排版。

点击浏览器版的「版本对比」示例，再点击检查，可看到源文修改而译文未变的复核提示。Godot 的 `?context` 表也可按键与上下文区分条目。

详细步骤见 [Godot 与 Unity 中文指南](https://easyfunny.fun/game-localization-checker/guide/#zh)。需要带问题说明和离线复检配置的团队可查看[检查服务说明](https://easyfunny.fun/game-localization-checker/review/#zh)。

需要在项目构建时阻止新增错误，可以使用[离线命令行与 GitHub Action](tools/game-localization-checker/README.zh-CN.md)。示例包含已知问题基线、修复前后数据及测试。

字体覆盖检查器可按主字体和备用字体定位翻译中的缺字，并导出键和行号。[在线使用](https://easyfunny.fun/game-font-coverage/) · [源码与测试](tools/game-font-coverage/README.zh-CN.md)。
[Godot 网页字体回退示例](examples/godot-web-font-fallback/README.zh-CN.md)包含可运行场景、字体链与无头检查。

## 待完善

- 计算两点之间距离
- 多边形面积
- 线长度

## Godot Signal Harbor 示例

[Briefing Starter](examples/signal-harbor-briefing-starter/README.md) 是可运行的 MIT 示例，包含三份任务、JSON 数据、键盘操作和冒烟测试。
