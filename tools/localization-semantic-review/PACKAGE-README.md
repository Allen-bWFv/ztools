# Localization Semantic Review · Local batch

Review a translation CSV on your own machine. The report contains row numbers and
reason codes, without source or target text. The input file is never modified.
The source is MIT-licensed. Python 3.10+ is required. No Python packages are needed.

## Start without a model

Run from the extracted folder:

    python batch_review.py sample.csv --structure-only

This checks missing text, placeholders and numbers. It makes no network calls.
For your own CSV, provide unique `source` and `target` headers. Other columns are
ignored. Use UTF-8, optionally with a BOM. A report row is the one-based data-row
number, excluding the header and blank lines. Quoted multiline fields count as
one data row.

## Add local semantic hints

Start Ollama on 127.0.0.1:11434 with the separately distributed
`qwen3-embedding:0.6b` model available. Then run:

    python batch_review.py sample.csv
    python batch_review.py translations.csv > review.json

The model receives the text through the loopback connection. The client bypasses
HTTP proxies and rejects redirects. No model is included or downloaded by the
tool. Check the model's own license before using it.

Rows are processed sequentially in groups of at most eight valid pairs.
Possible swaps are compared only within each group. A single-row group cannot
detect a swap. The tool can miss meaning changes and flag valid translations.
Review suggestions manually. The tool does not grade translation quality.

## Limits and errors

The input is limited to 10 MiB and 50,000 data rows. Cells longer than 300
characters are flagged and excluded from model review. Missing or invalid cells
are also flagged. Malformed CSV or a model failure produces no report. Large
model runs may take time. Standard output contains the JSON report. Errors go to
standard error with exit code 1 for model failures or 2 for invalid input.

## Verify

    python -m unittest discover -p "test_*.py" -v

Tests use synthetic data and mocked model responses. For an end-to-end check,
run the sample with a local model. `cli.py` remains available for a single group
of up to eight pairs.
