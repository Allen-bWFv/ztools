# 游戏本地化回归检查

[下载离线版本](https://github.com/Allen-bWFv/ztools/releases/tag/game-localization-checker-v1.0.0)

这个工具在本地比较 CSV、TSV 或扁平 JSON 翻译表，检查缺失键、重复键、空值、常见占位符和支持的富文本标签。已有问题可以写入经人工审核的基线，之后新增错误会使检查失败。工具不修改翻译，也不上传文件。

可直接使用 [GitHub Pages 浏览器版](https://allen-bwfv.github.io/ztools/tools/game-localization-checker/web/)。文件在浏览器内处理。修改命令行检查引擎后，运行 `node sync-web.cjs` 并执行测试，保持两份引擎一致。

## 快速体验

命令行需要 Node.js 18 或更新版本。进入本目录后运行。

```sh
node check.cjs check examples/before.json examples/baseline.json
node check.cjs check examples/repaired.json examples/baseline.json
node --test action.test.cjs engine.test.cjs
```

示例基线包含 5 个已知错误。修复版消除了这 5 个错误，保留 2 个文本未变化的提示。新错误返回 1，输入或基线无效返回 2。详细结果仅由本地命令行输出。

复制 `examples/before.json`，修改翻译表路径及列名。独立字典可使用 `{"format":"json","sourceFile":"en.json","targets":{"zh-CN":"zh-CN.json"}}`。配置中的路径相对于配置文件。每个输入最大 3 MB，超过 5,000 条问题时需要拆分检查。

Godot 4.6 CSV 的 `?context` 表以首列为键，首列也可以作为源语言。检查器用键和上下文共同区分条目。可试用 `examples/godot-context.json`。含 `?plural` 的表暂不支持，会明确拒绝检查。格式说明见 [Godot 文档](https://docs.godotengine.org/en/stable/tutorials/i18n/localization_using_spreadsheets.html)。

CSV 项目可选填 `previousFile` 对比上一版。两版需使用相同且唯一的映射列名及稳定键。源文变化而非空译文未变时会提示人工复核。`check` 在 `sourceChanges` 中给出源文预览，警告不会导致工作流失败。若源文本身作为键，改动后无法匹配。可试用 `examples/release-project.json` 并按下方命令创建基线。浏览器也支持上一版 CSV。暂不支持 JSON 版本对比。

先核对现有问题，再运行 `node check.cjs snapshot project.json baseline.json`。已有错误需显式添加 `--accept-current-errors`，基线文件不会被覆盖。之后运行 `node check.cjs check project.json baseline.json`。

## GitHub Actions

先检出项目，再调用以下步骤。示例已固定到完整提交 SHA，升级前请审核变更。

```yaml
- uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
- uses: Allen-bWFv/ztools/tools/game-localization-checker@b14b39ed9901bc27cbc3e8469f05fba8f70fa818
  with:
    config: localization/project.json
    baseline: localization/baseline.json
```

工作流输出只包含数量，详细问题请在本地检查。该步骤拒绝工作区以外的路径。TextMesh Pro 图标和链接标识变化会提示复核。工具无法判断译文质量、复数语义或游戏内排版，相关问题仍需人工核对。

更多说明见 [英文文档](README.md)。需要定制报告与复检配置可查看 [EasyFunny 检查服务](https://easyfunny.fun/game-localization-checker/review/?utm_source=ztools_ci&lang=zh#zh)，服务需先商定范围和价格。

## Ren’Py 变量检查

浏览器中勾选 Ren’Py 模式，或在 CLI 项目的 options 中设置 `"renpy": true`。检查简单变量、属性、数字下标、转换标志和格式。复杂表达式与文本标签需手工复核，工具不会执行 Python。此模式不检查其他占位符格式。

## Gettext PO 和 POT 文件

在发布的 Pages 页面打开[本地 PO/POT 检查器](web/po/)，或在本地提供 `web/` 目录。选择源模板和译文文件后，浏览器会检查上下文、缺失和空条目、模糊标记、复数项、常见占位符与支持的富文本标签。文件保留在设备上，结果可导出为 CSV。

每个 UTF-8 文件最多 3 MB 和 10,000 个有效条目。工具将源 `msgid` 作为原文，拒绝重复标识与不支持的语法，不执行复数表达式。源单复数格式不同时需人工复核。工具无法判断翻译质量或游戏内排版。
