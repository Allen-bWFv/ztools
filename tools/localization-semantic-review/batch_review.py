"""Review a UTF-8 translation CSV locally. Output contains row numbers, never text."""
import argparse
from collections import Counter
import csv
import io
import json
from pathlib import Path
import sys

from service import NUMBER, TOKEN, analyze

MAX_BYTES = 10 * 1024 * 1024
MAX_ROWS = 50_000
BATCH_SIZE = 8


def read_rows(path):
    with path.open('rb') as stream:
        raw = stream.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        raise ValueError('CSV exceeds the 10 MiB limit.')
    reader = csv.reader(io.StringIO(raw.decode('utf-8-sig'), newline=''), strict=True)
    headers = [h.strip().lower() for h in next(reader, [])]
    if len(set(headers)) != len(headers) or not {'source', 'target'} <= set(headers):
        raise ValueError('CSV requires unique source and target headers.')
    source, target = headers.index('source'), headers.index('target')
    rows = []
    for fields in reader:
        if not any(field.strip() for field in fields):
            continue
        if len(fields) != len(headers):
            raise ValueError('CSV row has a different number of fields than its header.')
        if len(rows) >= MAX_ROWS:
            raise ValueError('CSV exceeds the 50,000 data row limit.')
        rows.append({'source': fields[source].strip(), 'target': fields[target].strip()})
    if not rows:
        raise ValueError('CSV has no data rows.')
    return rows


def structural_reasons(pair):
    reasons = []
    for field in ('source', 'target'):
        text = pair[field]
        if not text:
            reasons.append('missing_' + field)
        elif len(text) > 300:
            reasons.append('overlong_' + field)
        elif any(ord(c) < 32 and c not in '\n\t' for c in text):
            reasons.append('invalid_control_' + field)
    if reasons:
        return reasons
    if Counter(TOKEN.findall(pair['source'])) != Counter(TOKEN.findall(pair['target'])):
        reasons.append('placeholder_difference')
    if Counter(NUMBER.findall(pair['source'])) != Counter(NUMBER.findall(pair['target'])):
        reasons.append('number_difference')
    return reasons


def review(pairs, structure_only=False):
    results = []
    eligible = []
    for number, pair in enumerate(pairs, 1):
        reasons = structural_reasons(pair)
        results.append({'row': number, 'reasons': reasons, 'possible_target_row': None})
        if not any(r.startswith(('missing_', 'overlong_', 'invalid_control_')) for r in reasons):
            eligible.append((number, pair))
    if not structure_only:
        for start in range(0, len(eligible), BATCH_SIZE):
            batch = eligible[start:start + BATCH_SIZE]
            response = analyze([pair for _, pair in batch])['results']
            if len(response) != len(batch):
                raise ValueError('Invalid model response.')
            for (number, _), item in zip(batch, response):
                peer = item['possible_target_row']
                if peer is not None and (not isinstance(peer, int) or not 0 <= peer < len(batch)):
                    raise ValueError('Invalid model response.')
                row = results[number - 1]
                row['reasons'] = list(item['reasons'])
                row['possible_target_row'] = None if peer is None else batch[peer][0]
    counts = Counter(reason for row in results for reason in row['reasons'])
    return {'method': 'structure-only' if structure_only else 'within-batch-embedding-and-structure-v1',
            'row_count': len(results), 'batch_size': None if structure_only else BATCH_SIZE,
            'reason_counts': dict(sorted(counts.items())), 'results': results}


def main():
    parser = argparse.ArgumentParser(description='Review a local translation CSV without printing its text.')
    parser.add_argument('csv_file', type=Path)
    parser.add_argument('--structure-only', action='store_true', help='Run structural checks without a model.')
    args = parser.parse_args()
    try:
        pairs = read_rows(args.csv_file)
    except (OSError, ValueError, UnicodeError, csv.Error):
        print('Could not read CSV. Check its encoding, headers, size and row widths.', file=sys.stderr)
        return 2
    try:
        result = review(pairs, args.structure_only)
    except Exception:
        print('Local model unavailable or returned an invalid response. No report was produced.', file=sys.stderr)
        return 1
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
