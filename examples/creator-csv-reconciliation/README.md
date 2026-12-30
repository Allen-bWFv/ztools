# Overlapping sales exports

These two synthetic CSVs demonstrate a repeated transaction across export windows. No real customer or payment data is included.

Open the [Creator CSV Reconciler](https://easyfunny.fun/creator-csv-reconciler/?utm_source=ztools_creator_csv), then choose the browser edition and select both files. Enter the same source name for both. Confirm the ID, gross, net, currency, type and date mappings, then reconcile.

The repeated A102 record is held for review. If it represents the same sale, choose **Keep first record**. The resulting summary contains USD 20.00 gross and USD 17.70 net, plus EUR 20.00 gross and EUR 18.00 net. Currency totals are separate.

The tool reports the values supplied in the files. It does not verify a bank payout or determine tax obligations. Avoid posting real exports in issues or messages.

For a local command-line walkthrough, see [the CLI](../../tools/creator-csv-reconciler/README.md).
