# Localization Semantic Review

Review a small translation sample for possible swapped target rows, changed placeholders and changed numbers. A local Qwen3 embedding model compares each source against the target rows. Findings are review hints, never a quality grade or proof of a correct translation.

[Try the hosted preview](https://easyfunny.fun/localization-semantic-review/) with non-confidential sample text. The hosted preview sends submitted source and target text to EasyFunny's server for local processing. The CLI below keeps text on the machine running Ollama.

## Run locally

1. Use Python 3.10 or newer and a running local Ollama instance.
2. Make qwen3-embedding:0.6b available in Ollama. If needed, follow the [Ollama model instructions](https://ollama.com/library/qwen3-embedding:0.6b).
3. From this directory, run python cli.py sample.csv.

CSV must be UTF-8 with source and target headers. An optional key column is ignored by the CLI. Use one to eight rows, at most 300 characters per cell. The CLI writes row numbers and reason codes, without source or target text, to standard output. It connects only to Ollama at 127.0.0.1:11434.

The sample deliberately swaps two translations. possible_row_mixup means another target in the same sample exceeded the paired target by a fixed similarity margin. It can miss negation or meaning errors and can flag legitimate translations. With one row, cross-row checks cannot detect swaps. Number formatting and placeholders also require human review.

## Verify

Run python -m unittest -v from this directory. Tests use synthetic vectors and do not require a model. The real-model check is python cli.py sample.csv.


## Limited benchmark

The reproducible experiment uses Meta's FLORES-200 devtest English and Simplified Chinese reference pairs, licensed CC BY-SA 4.0. The script downloads the [official archive](https://dl.fbaipublicfiles.com/nllb/flores200_dataset.tar.gz) and verifies its SHA-256. See the [FLORES repository](https://github.com/facebookresearch/flores) for attribution and dataset details.

Run python benchmark.py with local Ollama available. It downloads about 26 MB and evaluates six groups of eight rows. Three groups use nearby rows and three use a fixed random sample. Each group is tested with reference-aligned targets and with adjacent targets swapped. No dataset sentences are printed.

In the recorded run, 0 of 48 aligned rows received a cross-row hint. Of 48 deliberately swapped rows, 47 received a hint and the correct peer row. This is a small, constructed English–Chinese test. It does not measure general translation quality, real-world error prevalence, negation handling or performance on other languages. Results may vary with model versions.

## License

MIT for the code and sample in this directory. The model is distributed separately under its own terms.

## Local batch release

Download the [1.0.0 ZIP](https://github.com/Allen-bWFv/ztools/releases/tag/localization-semantic-review-v1.0.0).
The package includes a batch CLI, tests, a synthetic sample and setup instructions.
Run `python batch_review.py sample.csv --structure-only` for offline structural
checks. With local Ollama and the model available, omit the flag for semantic
hints within groups of up to eight rows. Cross-group swaps are not checked.
Input files remain unchanged. See PACKAGE-README.md for limits and privacy.
