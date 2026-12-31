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

After calculating, expand Quarterly summary to export calendar-quarter totals by project, currency and collaborator. Only included months count. Refunds follow the recorded month. This is an allocation summary and does not track payments. The 1.1.0 ZIP includes this feature. The 1.0.0 ZIP predates it. Run `node src/quarterly.test.cjs` for the additional tests.

## itch.io-style CSV import

The mapper recognizes `created_at`, `object_name`, `currency` and `amount_delivered`. It prefers the delivered amount over the gross `amount`. When an itch-style file lacks an explicit net column, choose a verified net column or prepare one before calculating. Check separately charged fees and avoid subtracting fees twice. Use the synthetic itch-style example to try the mapping.

Run `node src/import.test.cjs` and `node src/quarterly.test.cjs` for the additional checks.

[Download Monthly Creator Split 1.1.0](https://github.com/Allen-bWFv/ztools/releases/tag/creator-monthly-split-v1.1.0) includes quarterly summaries and the updated import.

## Original-sale refund matching

Enable **Match refunds to original sales** when the agreement requires the original sale's rate. Map unique transaction IDs and original sale IDs. Include original sales outside the selected months. Negative rows must reference a positive sale in the same project and currency; cumulative refunds may not exceed its net amount. Use full ISO dates.

Refunds are booked in the refund month using the original effective agreement. Different effective agreements appear on separate rows. Rounding is by month and effective rule. IDs stay in the browser and are excluded from exports. The default remains recorded-month allocation. Check the agreement and source amounts before using the results.

Run `node --test src/linked-refunds.test.cjs` for the linked-refund tests.
