# Creator Payout Batch Allocator · 合并到账分摊

Allocate a single pooled deposit across project-month balances using the actual difference between eligible net proceeds and the received amount. This offline Node.js tool writes an audit CSV and a CSV for the [monthly collaborator splitter](../creator-monthly-split/README.md). No network requests or payments are made.

## Run the example

Requires Node.js 18 or later and this repository's `tools/creator-monthly-split/src/monthly-core.js`.

```sh
node tools/creator-payout-batch/payout.cjs --input tools/creator-payout-batch/example.csv --currency USD --received 194.01 --out-dir payout-example-output
```

The output directory must not exist. The example starts with USD 200.00 and ends with USD 194.01. The audit records fee shares of 2.99, 1.80 and 1.20. `monthly-input.csv` contains the date, project, currency and amount columns for the monthly splitter. Use the project names and agreement months from the input when defining collaborator rules.

## Input and limits

Use UTF-8 CSV with `month,project,currency,eligible_net` headers. Each row is a positive balance for a unique project and agreement month. All rows must use the selected currency. The received amount must be between zero and the total eligible net. Amounts use at most two decimal places. Input is limited to 1 MB and 2,000 rows.

The difference is allocated proportionally using whole cents and largest remainders, with input order breaking ties. Confirm that your agreement permits proportional allocation. Reconcile refunds and batch membership first. The tool does not infer taxes, exchange rates, other adjustments or already deducted fees. It rejects negative balances and spreadsheet formula prefixes in project names.

The [browser edition](https://easyfunny.fun/creator-royalty-split/payout-batch.html) also runs locally in the tab. Optional [monthly setup inquiry](https://easyfunny.fun/creator-royalty-split/monthly.html#monthly-inquiry) is a separate service with scope and payment confirmed separately.

Run tests from the repository root with `node --test tools/creator-payout-batch/*.test.cjs`.

## 中文说明

按项目和约定月份的合格净额，将一笔同币种实际到账差额按比例分摊。输出核对表和月度分账输入 CSV。先核对退款、批次归属和合同允许的分摊方式。工具不推断税费或汇率，不上传数据，也不转账。输出目录必须不存在。运行上方示例即可查看虚构数据的结果。
