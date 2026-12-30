# Monthly creator revenue split

Open [the browser tool](https://allen-bwfv.github.io/ztools/tools/creator-monthly-split/) or download `index.html` and open it offline. Sales and agreement data stay in the browser.

Load a CSV with date, project, currency and signed net amount columns. Choose the matching columns explicitly. Enter a complete set of collaborators for each project and effective month in the agreement CSV. Each set must sum to 100%. The latest applicable agreement is used for each month.

Refunds are counted in the month recorded and may need manual review if the contract requires the original sale's rate. Dates use the written ISO month without timezone conversion. Duplicate transactions are not removed. Separate currencies are never converted. No payment is sent.

The example uses synthetic records. Run `node src/monthly-core.test.cjs` for calculation tests. Run `python build.py` to regenerate the self-contained HTML from `src/`.

[Optional paid setup inquiry](https://easyfunny.fun/creator-royalty-split/monthly.html#monthly-inquiry) is a US$29 pilot reference for one project and one CSV format. Scope and payment require separate confirmation. No files are uploaded by this tool.

## Offline release

Extract the release ZIP and open `index.html`. Use `examples/sales.csv` and paste `examples/agreements.csv` into the agreement editor. `examples/expected.md` lists the expected allocations. Developers can verify the example with `node examples/check.cjs` and run the calculation tests with `node src/monthly-core.test.cjs`.

[Download Monthly Creator Split 1.0.0](https://github.com/Allen-bWFv/ztools/releases/tag/creator-monthly-split-v1.0.0) includes a self-contained HTML file, synthetic examples and a SHA-256 checksum.

## Quarterly summary

After calculating, expand Quarterly summary to export calendar-quarter totals by project, currency and collaborator. Only included months count. Refunds follow the recorded month. This is an allocation summary and does not track payments. The 1.0.0 ZIP predates this feature; the current browser page and source include it. Run `node src/quarterly.test.cjs` for the additional tests.
