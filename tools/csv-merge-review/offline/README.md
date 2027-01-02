# Offline CSV and Excel folder merge

Merge a folder of CSV and XLSX exports into one workbook. The input files are never modified. A JSON report records column warnings, duplicate locations and the source of each retained row.

## Run

Use Python 3.10 or newer in a virtual environment and install `requirements.txt`.

```sh
python -m pip install -r requirements.txt
python make_example.py example-input
python merge.py example-input example-output --mapping example-mapping.json
python -m unittest -v
```

The example produces `example-output/merged.xlsx` and `example-output/report.json`. Both input and output example folders must be new. For your own files, use `python merge.py INPUT_FOLDER NEW_OUTPUT_FOLDER --mapping mapping.json`. The mapping is optional.

The [synthetic example report](example-report.json) shows one duplicate and an unmapped column.

## Mapping and duplicate rules

The mapping is a JSON object from an input column name to its canonical name. Matching ignores surrounding whitespace and letter case in headers. Canonical names are also recognized. Unmapped columns are retained and reported when a mapping is provided. Two columns in the same sheet cannot map to one name. Mapping chains are rejected.

Rows are considered exact duplicates after header mapping and conversion to text. Empty and missing fields are equivalent. Values are not trimmed or inferred. The first occurrence is kept in sorted file and sheet order, with duplicate locations in the report. Use `--keep-duplicates` to retain every row. Each output row includes `_source_file`, `_source_sheet` and `_source_row`. CSV row numbers count logical records, including the header.

## Boundaries

- Reads only top-level `.csv` and `.xlsx` files. CSV supports UTF-8 with or without BOM and UTF-16 with BOM, with comma delimiters. XLSX uses visible worksheets only. Hidden sheets are reported.
- Cells are exported as text. Dates use ISO formatting and formulas are retained as text without evaluation. Numeric formatting, styles and workbook formulas are not carried over. Leading zeros already lost in numeric Excel cells cannot be recovered.
- The default limit is 100,000 nonempty input rows and 256 combined data columns. Lower the row limit with `--max-rows`. Values beyond Excel's text limit and illegal control characters stop the merge.
- The output folder must not exist. An invalid header or data beyond its header stops the merge without producing a partial output folder. Review `report.json` before using the workbook.
- Files stay on the machine. The report contains filenames and row locations, so review it before sharing.

For a two-file, key-based browser workflow, see [CSV merge and duplicate review](../README.md).

## Optional setup help

EasyFunny can discuss a small fixed-scope setup using sanitized samples. The reference price is US$15 for one agreed mapping, up to five files and 5,000 rows, with one in-scope revision. Scope and payment are confirmed separately before work starts. The tool itself remains free.

[Email a setup inquiry](mailto:allen95bwfv@gmail.com?subject=CSV%20folder%20merge%20setup%20inquiry). Describe the file count, column names and expected output. Do not email private records, credentials or identifiers.
