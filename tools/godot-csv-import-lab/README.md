# Godot CSV import lab

Five small, fictional projects reproduce the difference between a plain `notes` column and an underscore-prefixed `_notes` column. The included [results](results.json) were collected with Godot 4.6.3 stable on Linux.

| Input | English value | Generated resources |
| --- | --- | --- |
| No notes column | `Start` | English and German |
| `notes` with an empty cell | Empty | English and German |
| `notes` with a filled cell | `Start` | English, German and notes |
| `_notes` with an empty cell | `Start` | English and German |
| `_notes` with a filled cell | `Start` | English and German |

All five import processes returned zero in this test. The blank `notes` case logged an import error and the generated English message was empty. The script reads the generated resources to check the actual value. Results can vary with engine version and project settings.

## Reproduce

With Python 3 and Godot installed, run from this directory

```sh
python3 reproduce.py --godot godot --output csv-lab-run
```

The output directory must be new. On Windows, use `py -3` and the full path to the Godot executable if needed. Each project contains its CSV, a resource-checking script and captured import output. The script itself makes no network requests.

To check the pinned 4.6.3 results, run

```sh
python3 verify_results.py csv-lab-run/results.json
```

The [Godot CSV documentation](https://docs.godotengine.org/en/stable/tutorials/i18n/localization_using_spreadsheets.html) describes underscore-prefixed comment columns. The related [upstream report](https://github.com/godotengine/godot/issues/119548) is closed. A [bilingual walkthrough](https://easyfunny.fun/godot-csv-import-notes/) explains the test and links to the offline QA addon.

## 中文

此目录用五个独立项目比较普通 `notes` 列与 `_notes` 注释列。Godot 4.6.3 的实测中，普通空备注列使英文消息为空，导入退出码仍为 0。以下划线开头的备注列没有产生额外翻译资源。其他版本和项目的表现可能不同。

安装 Python 3 和 Godot 后运行上方命令。输出目录必须不存在。Windows 可使用 `py -3` 并传入 Godot 可执行文件的完整路径。检查生成的 `results.json` 和各项目的导入输出。

[双语图文指南](https://easyfunny.fun/godot-csv-import-notes/#zh)提供修复步骤及离线插件入口。

## Plural forms and contexts

The [plural lab](plural/README.md) compares separate keys with ?plural,
explicit rules and ?context. The pinned Godot 4.6.3 results cover English
and Polish counts 0, 1, 2, 5, 12 and 22. The lab loads generated resources
and checks runtime values.

固定键的复数和上下文实测见 [plural 目录](plural/README.md)。
[双语步骤](https://easyfunny.fun/godot-csv-import-notes/#plural-forms)包含结果表。
