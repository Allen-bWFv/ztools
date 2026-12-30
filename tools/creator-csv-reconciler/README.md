# Creator CSV Reconciler · local CLI

Compare one or two overlapping sales exports without uploading them. Requires Node.js 18 or later. No packages, account, network calls, or installation are needed.

[Download the free 1.0.0 ZIP](https://github.com/Allen-bWFv/ztools/releases/tag/creator-csv-reconciler-v1.0.0) and verify its SHA-256 file, or use the source here. Extract the ZIP and open a terminal in the extracted folder.

## Try the synthetic example

```sh
node reconcile.cjs --config example.json --out summary.csv --review review.json
```

The command exits with status 2 while overlaps or invalid rows need review. Open `review.json` locally. For each key in `choices`, enter `first`, `all`, or `none` after checking the records. Then run

```sh
node reconcile.cjs --config example.json --out summary.csv --decisions review.json
```

Keeping the first record for the synthetic overlap produces USD 20.00 gross / 17.70 net and EUR 20.00 gross / 18.00 net. An overlap is not proof of a duplicate sale. Check the source records before deciding.

## Use your own files

Copy `example.json`, change each `path` relative to that config file, and set the column names in `map`. Use the same `source` for exports from the same store. Different stores and event types are separate. `kind` and `date` are optional mappings. Amounts must be plain decimal numbers with at most two fractional digits. CSVs must be UTF-8 with headers. The limit is two files, 10 MB combined and 50,000 data rows.

The review contains transaction identifiers and amounts. Keep it private. The fingerprint binds decisions to the exact config and input bytes; changes require a new review. Existing output files are never overwritten. Invalid rows block summary export. Currency totals stay separate. This tool does not verify payouts, exchange currencies, calculate taxes, or send payments.

For Gumroad exports, use the [UTC date-range guide](https://easyfunny.fun/gumroad-csv-date-range/) before comparing local sales dates. Verify column meanings and refunds separately; the CLI does not import payout reports.

Run tests with `node --test reconcile.test.cjs`.

The [browser edition](https://easyfunny.fun/creator-csv-reconciler/?utm_source=ztools_creator_csv) also works locally. A separate offline edition for up to 20 files is available through a license inquiry.

## 中文说明

本地比较一至两份 UTF-8 销售 CSV，无需联网。先按上面的示例生成复核文件，检查重复记录后将 `choices` 中的值改为 `first`（保留首条）、`all`（保留全部）或 `none`（排除），再生成汇总。输入或配置变化后需要重新复核。复核文件含交易标识和金额，请妥善保管。工具不验证实际到账。
