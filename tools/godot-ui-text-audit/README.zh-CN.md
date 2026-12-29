# Godot 界面文字离线扫描

[下载 1.0.0 发行包](https://github.com/Allen-bWFv/ztools/releases/tag/godot-ui-text-audit-v1.0.0) · [MIT 许可证](LICENSE)

迁移到翻译键之前，可先列出场景和脚本中可能写死的界面文字。工具仅在本机读取 .gd 和 .tscn，不上传文件，也不修改项目。

## 使用

需要 Python 3.10 或更新版本。在工具目录执行以下命令，替换项目路径。

~~~sh
python audit.py /path/to/project --output review.json
python audit.py /path/to/project --output review.csv --format csv
python -m unittest -v
~~~

Windows 可使用 py -3。输出文件必须是新文件。报告包含项目内文字和相对路径，机密项目应妥善保管。

## 如何复核

每条候选包含文件路径、行号、属性、原文、发现原因和建议键。先查看上下文，确认是否确实需要翻译，再决定正式键名。相同文字在不同界面可能需要不同的翻译。JSON 保留原文，CSV 会给可能被电子表格当成公式的内容加前缀，精确原文请看 JSON。

扫描覆盖常见场景节点的文字属性，以及形如 label.text = "开始" 的单行赋值。动态表达式、已使用 tr() 的调用、多行字符串和自定义节点文字可能被跳过。结果不能保证覆盖所有玩家可见文本。请检查跳过的文件，并在每种目标语言下运行游戏验证。

确认后可建立翻译表，把相应代码改为 tr("KEY")。参考 [CSV 导入实测](../godot-csv-import-lab/README.md)和[双语指南](https://easyfunny.fun/godot-csv-import-notes/)。
