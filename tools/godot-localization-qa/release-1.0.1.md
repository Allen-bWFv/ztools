## EasyFunny Localization QA 1.0.1

This patch flags unrecognized Godot CSV column headers and suggests using an underscore prefix for translator notes. Existing locale columns and `?context` remain supported.

Download the ZIP, extract `addons/easyfunny_localization_qa` into the project, and enable **EasyFunny Localization QA** under **Project → Project Settings → Plugins**. The dock can compare a current CSV with a previous release. Files stay inside the project.

Tested with Godot 4.6.3. Warnings require human review. The addon does not assess translation quality or visual fit. MIT licensed. A SHA-256 file is attached.

## 中文说明

本次修复会提示无法识别的 CSV 表头。译者备注列请使用 `_notes` 等以下划线开头的名称。下载 ZIP 后将插件解压到项目根目录，在项目设置中启用插件。已使用 Godot 4.6.3 验证。
