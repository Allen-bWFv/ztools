# CSV merge and duplicate review

[Open the local CSV and Excel folder merger](https://easyfunny.fun/csv-merge-review/folder-merge/). It maps headers, retains source locations and exports an XLSX workbook and audit report without uploading files. See the [source and limits](browser-folder/README.md).

For multiple CSV and Excel files, the [offline folder merger](offline/README.md) maps headers, retains source locations and reports exact duplicates. It runs locally with Python and does not upload files.

[Open the browser tool](https://allen-bwfv.github.io/ztools/tools/csv-merge-review/web/). Select two UTF-8 CSV files and one or more shared key columns. Review repeated keys and keep the first, last, all or a specific row before exporting. Files stay in the browser.

[Join CSV columns by key](https://allen-bwfv.github.io/ztools/tools/csv-merge-review/web/join.html) to combine fields from matching records. The join retains unmatched records and requires unique keys within each file. Conflicting shared fields require a choice.

Choose **Load synthetic example**, then **Review merged rows** to try it without your own data. A repeated key can represent a legitimate separate event. Review the underlying records before choosing a rule.

Each file is limited to 5 MB, 50,000 data rows and 200 columns. The merged output is limited to 2 million cells. Empty keys block export. Spreadsheet formula protection is on by default and may change negative numbers. The tool matches exact text and does not infer dates, amounts or identity.

For a worked example and export guidance, see the [CSV merge guide](https://easyfunny.fun/go/ztools-csv-merge-guide). 中文说明：选择两份 UTF-8 CSV，按共同字段复核重复记录后导出。文件在浏览器内处理。

The `web` directory can also be opened locally. Run `node --test core.test.cjs` from this directory to verify the core logic.
