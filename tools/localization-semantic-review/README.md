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

## License

MIT for the code and sample in this directory. The model is distributed separately under its own terms.
