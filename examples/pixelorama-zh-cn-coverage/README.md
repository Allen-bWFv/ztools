# Pixelorama Chinese localization coverage case study

An independent, reproducible review of the English source identifiers and Simplified Chinese PO catalog in Pixelorama. This is a structural check of one pinned revision, with no affiliation with the Pixelorama project.

[Read the web case study and review guide](https://easyfunny.fun/pixelorama-localization-case/).

## Result

At [commit f6ea1d2](https://github.com/Orama-Interactive/Pixelorama/tree/f6ea1d2ec4a82f9d6c6f0835140dba0f165cb7fa/Translations), the template contains 1,178 active identifiers. The comparison found 1,176 nonempty matching entries, one empty translation, and one missing entry. There were no target-only identifiers in this comparison.

| Review item | Where to check | Suggested next step |
| --- | --- | --- |
| Empty translation | [Chinese catalog, line 1173](https://github.com/Orama-Interactive/Pixelorama/blob/f6ea1d2ec4a82f9d6c6f0835140dba0f165cb7fa/Translations/zh_CN.po#L1173) | Confirm whether the empty value is intentional; otherwise translate and re-export. |
| Missing entry | [Template, line 3417](https://github.com/Orama-Interactive/Pixelorama/blob/f6ea1d2ec4a82f9d6c6f0835140dba0f165cb7fa/Translations/Translations.pot#L3417) | Check the translation export against the current template and refresh it if needed. |

These are catalog observations. They do not establish a visible in-game defect, translation accuracy, or the current state of the project. The check does not run Godot or inspect UI layouts.

## Reproduce

Use Python 3.10+ and Babel 2.x. From this directory run

```sh
python -m pip install 'Babel>=2,<3'
python reproduce.py
```

The script downloads the two pinned public catalogs, verifies their SHA-256 hashes, and prints aggregate coverage. It reads identifiers and context, checks missing and empty translations, and separates fuzzy and plural-shape cases. It does not edit catalogs or send their contents to a review service. Babel may merge duplicate identifiers, so this script does not audit duplicates. Use the upstream project and a full PO validator for release decisions.

The original catalogs belong to Orama Interactive and contributors under the [project MIT license](https://github.com/Orama-Interactive/Pixelorama/blob/f6ea1d2ec4a82f9d6c6f0835140dba0f165cb7fa/LICENSE). The catalogs are downloaded from the upstream repository and are not bundled here.

## 中文说明

这是对 Pixelorama 指定提交的简体中文 PO 文件进行的独立结构检查。1,178 个有效标识中，1,176 个有非空对应译文，1 个译文为空，1 个条目缺失。请按上表核对是否属于有意留空或导出尚未同步。结果不能证明游戏内显示异常，也不能评判翻译质量。

运行 `python reproduce.py` 可复现统计。脚本只读取公开文件，校验哈希后输出汇总，不修改文件。重复标识需使用其他完整校验工具检查。

The [sample report and simulated recheck](https://easyfunny.fun/game-localization-checker/review/sample-report.html#po-example) show how the two findings are documented. The example edits are illustrative and have not been approved by the project.
