# CSV & Excel Folder Merger

Merge CSV and XLSX files locally in a browser. Map equivalent headers, retain unmapped columns and source locations, remove exact duplicate rows, and download a workbook and JSON report. No file contents are sent to a server.

Open the [hosted tool](https://easyfunny.fun/csv-merge-review/folder-merge/) and select **Load sample** to try synthetic data. For local use, serve this directory with `python -m http.server 8000` and open `http://localhost:8000/`. There are no JavaScript dependencies or build steps.

The mapping is a JSON object from source headers to canonical headers, for example `{"OrderID":"Order ID"}`. Matching ignores header case and surrounding whitespace. Data values are compared exactly after mapping, with empty and missing cells treated alike. Source fields do not affect duplicate detection.

The tool supports UTF-8 or BOM-marked UTF-16 CSV and visible XLSX worksheets. Formulas are preserved as text and never evaluated. Excel formatting is not copied, and numeric date serials remain numbers as text. Unsupported shared formulas, encrypted archives and ZIP64 are rejected. Limits are 20 files, 20 MB total, 30,000 data rows, 128 columns, 300,000 cells and 20 million text characters.

Run the core tests with `node --test test_core.cjs`. The report includes filenames and row locations, so review it before sharing.
