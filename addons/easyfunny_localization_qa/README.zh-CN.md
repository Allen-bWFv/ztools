# EasyFunny 本地化检查插件

在 Godot 编辑器内离线检查翻译 CSV。已使用 Godot 4.6.3 测试。插件读取项目内文件，不发起网络请求。

## 使用

将本目录复制到项目的 `addons/` 下，在「项目 → 项目设置 → 插件」中启用 **EasyFunny Localization QA**。在编辑器的 **Localization QA** 面板选择当前 CSV，可选上一版 CSV，选择源文列并运行检查。**Try example** 会载入两版示例。报告可以导出到项目内的 CSV 文件。

## 格式与范围

第一列为稳定的翻译键。语言列使用 `en`、`fr`、`zh_CN` 等代码。可选的 `?context` 列用于区分相同键的不同上下文。源文也可以使用键列。译者备注列用以下划线开头的名称，如 `_notes`，供 Godot 在导入时跳过。检查器会提示无法识别的列名。[Godot CSV 格式说明](https://docs.godotengine.org/en/stable/tutorials/i18n/localization_using_spreadsheets.html)

插件检查空键、重复键、空译文及常见花括号和 printf 占位符差异。提供上一版时，源文变化而译文保持不变会提示人工复核。

单个文件最多 3 MB、30,000 行、60 列，最多检查 16 个目标语言。报告最多保留 5,000 条，优先保留错误。暂不支持 Godot 的 `?plural` 行。富文本、语言质量、界面排版和运行时表现需要另行检查。

JSON、富文本检查及 CI 回归工具位于仓库的 `tools/game-localization-checker/`。如需项目复核，可查看 https://easyfunny.fun/game-localization-checker/review/ 。

本目录采用 MIT 许可证，详见 `LICENSE`。
