# CSV & Excel Folder Merger

Merge CSV, TSV and XLSX files locally in a browser. Map equivalent headers, retain unmapped columns and source locations, remove exact duplicate rows, and download a workbook and JSON report. No file contents are sent to a server.

Open the [hosted tool](https://easyfunny.fun/csv-merge-review/folder-merge/) and select **Load sample** to try synthetic data. For local use, serve this directory with `python -m http.server 8000` and open `http://localhost:8000/`. There are no JavaScript dependencies or build steps.

The mapping is a JSON object from source headers to canonical headers, for example `{"OrderID":"Order ID"}`. Matching ignores header case and surrounding whitespace. Data values are compared exactly after mapping, with empty and missing cells treated alike. Source fields do not affect duplicate detection.

The tool supports UTF-8 or BOM-marked UTF-16 CSV/TSV and visible XLSX worksheets. CSV delimiter detection supports comma, semicolon and tab. If the header is ambiguous, choose the delimiter in settings. TSV files always use tabs. Formulas are preserved as text and never evaluated. Excel formatting is not copied, and numeric date serials remain numbers as text. Unsupported shared formulas, encrypted archives and ZIP64 are rejected. Limits are 20 files, 20 MB total, 30,000 data rows, 128 columns, 300,000 cells and 20 million text characters.

Run the core tests with `node --test test_core.cjs test_delimiters.cjs`. The report includes filenames and row locations, so review it before sharing.

## Portable offline kit

[Download the offline kit](https://easyfunny.fun/csv-merge-review/folder-merge/csv-excel-offline-kit.zip) and open the extracted HTML file in a current browser. The kit includes two synthetic CSV files, a mapping example, instructions and checksums. It makes no network requests while processing files.

To rebuild from source, run `python build_offline.py`. The generated files are in `dist/`. To run the browser checks, install the Python test dependencies `playwright` and `openpyxl` and the Chromium and WebKit Playwright browsers, then run `python test_offline.py`.
