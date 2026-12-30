# Game Localization Checker 1.0.0

Download the ZIP and its SHA-256 file for the offline browser and Node.js CLI. The bundle includes example CSV/JSON files, baseline checks, and English and Chinese instructions. No account or network is needed to run the checker.

Extract the ZIP, enter `game-localization-checker`, then run `node check.cjs check examples/renpy-repaired.json examples/renpy-baseline.json` with Node.js 18 or later. For the browser, serve the extracted directory locally with `python -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000/web/`.

The optional Ren’Py mode checks simple interpolation. Complex expressions and Ren’Py text tags require manual review. It does not evaluate Python or certify translation quality. The GitHub Action can compare new structural errors against a reviewed baseline.

## 中文说明

下载 ZIP 和 SHA-256 文件后解压。命令行需要 Node.js 18 或更新版本。浏览器版可通过本地 HTTP 服务打开。支持的格式、基线用法和限制见包内中文说明。
