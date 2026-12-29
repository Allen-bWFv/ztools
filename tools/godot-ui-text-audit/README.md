# Godot UI text audit

[中文说明](README.zh-CN.md) · [MIT license](LICENSE)

[Download version 1.0.0](https://github.com/Allen-bWFv/ztools/releases/tag/godot-ui-text-audit-v1.0.0)

Find likely hardcoded UI strings before migrating a Godot project to translation keys. This offline Python tool reads `.gd` and `.tscn` files and produces a review list with locations, original text, reasons and suggested keys. It never edits the project or uploads files.

## Run

Python 3.10 or later is required. From this directory, use a new report path.

~~~sh
python audit.py /path/to/godot-project --output review.json
python audit.py /path/to/godot-project --output review.csv --format csv
python -m unittest -v
~~~

On Windows, use `py -3` if needed. Reports contain project text and relative paths. Keep them private when the project is confidential. Existing output files are never overwritten.

## Review the results

Review each candidate with its surrounding code or scene. Some strings are user input, debug text or proper names and should remain unchanged. Suggested keys are starting points and may need distinct context for identical text. JSON preserves the extracted text. CSV prefixes potentially executable spreadsheet cells with an apostrophe, so use JSON when exact text is needed.

The scanner covers standalone literal member assignments such as `label.text = "Hello"` and selected properties on common scene nodes. It skips expressions, calls such as `tr()`, multiline strings, unknown escapes and custom scene node types for text fields. It does not prove that all player-facing text has been found. Review skipped files and use the Godot translation workflow to verify the final project.

After review, add stable keys and translations to your CSV, replace the approved literals with `tr("KEY")` where appropriate, and run the project in each target locale. See the adjacent [CSV import lab](../godot-csv-import-lab/README.md) and the [Godot CSV guide](https://easyfunny.fun/godot-csv-import-notes/).
