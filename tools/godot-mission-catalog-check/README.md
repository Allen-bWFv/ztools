# Godot mission catalog checker

Free, offline Python 3 checker for the JSON mission catalog format used by Signal Harbor UI Kit. It checks required fields, empty values and duplicate IDs without editing or uploading the file. It can also be used independently of Godot.

From this directory:

    python3 check.py missions.sample.json
    python3 -m unittest -v

The sample should print OK: 3 mission entries. Pass your own JSON path to check another catalog. The exit code is 0 for a valid catalog, 1 for schema issues and 2 for a file or JSON error. UTF-8 with or without a BOM is supported, up to 8 MiB. Additional fields are allowed.

Each entry needs nonempty strings for id, code, zone, title, description, duration and risk. IDs are compared exactly. The checker does not validate game logic or localize text.

The checker and sample are provided under the included MIT license. The separate [Signal Harbor UI Kit](https://easyfunny.fun/signal-harbor-ui-kit/?utm_source=ztools_signal_harbor) contains the editable Godot UI scenes and integration guide and is offered separately.

## 中文

这是一个离线任务表检查器，检查 JSON 数组中每项的必填字符串和重复 ID。运行上面的命令即可检查自己的文件。工具不会修改或上传文件。界面源码包需要单独咨询授权。
