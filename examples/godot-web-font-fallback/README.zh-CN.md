# Godot 网页字体回退示例

用同一段文字比较显式字体回退关闭与开启的效果。示例关闭系统字体回退，便于发现桌面环境可能掩盖的缺字。

在 Godot 4.6 中打开 project.godot 并运行。示例字体为原创合成测试文件，字形仅用于验证覆盖范围。正式项目请替换为有分发许可的字体，并检查实际网页导出。

导入项目后可执行

    godot --headless --editor --path . --import
    godot --headless --path . --script res://check.gd

检查脚本验证字体链是否能提供指定字符。它不能证明浏览器渲染、排版或导出打包正确。

[双语排查说明](https://easyfunny.fun/game-font-coverage/?utm_source=ztools_font_fallback#web-font-title) · [Godot 官方字体文档](https://docs.godotengine.org/en/stable/tutorials/ui/gui_using_fonts.html)
