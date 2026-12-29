import argparse
import csv
import json
from pathlib import Path
import sys

from service import analyze, validate


def read_pairs(path):
    if path.stat().st_size > 32768:
        raise ValueError('CSV must be at most 32 KB.')
    with path.open(encoding='utf-8-sig', newline='') as f:
        reader = csv.reader(f, strict=True)
        header = [s.strip().lower() for s in next(reader, [])]
        if len(header) != len(set(header)) or 'source' not in header or 'target' not in header:
            raise ValueError('Expected unique source and target columns.')
        pairs = []
        for row in reader:
            if not any(s.strip() for s in row):
                continue
            if len(row) != len(header) or len(pairs) == 8:
                raise ValueError('Use 1–8 rows with the same number of columns as the header.')
            pairs.append({'source': row[header.index('source')].strip(),
                          'target': row[header.index('target')].strip()})
    return validate({'pairs': pairs})


def main():
    parser = argparse.ArgumentParser(description='Review up to eight translation pairs with local Ollama.')
    parser.add_argument('csv_file', type=Path)
    args = parser.parse_args()
    try:
        pairs = read_pairs(args.csv_file)
    except (OSError, ValueError, csv.Error, UnicodeError) as e:
        print('Could not read CSV: ' + str(e), file=sys.stderr)
        return 2
    try:
        result = analyze(pairs)
    except Exception:
        print('Local model unavailable or returned an invalid response.', file=sys.stderr)
        return 1
    rows = [{'row': i + 1, 'reasons': r['reasons'],
             'possible_target_row': None if r['possible_target_row'] is None else r['possible_target_row'] + 1}
            for i, r in enumerate(result['results'])]
    print(json.dumps({'method': result['method'], 'results': rows}, indent=2))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
