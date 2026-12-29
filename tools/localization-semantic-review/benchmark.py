"""Reproduce the limited English–Chinese cross-row swap experiment locally."""
import argparse
import hashlib
import io
import json
import random
import tarfile
import urllib.request
from unittest.mock import patch

import service

URL = 'https://dl.fbaipublicfiles.com/nllb/flores200_dataset.tar.gz'
SHA256 = 'b8b0b76783024b85797e5cc75064eb83fc5288b41e9654dabc7be6ae944011f6'


def select_groups():
    with urllib.request.urlopen(URL, timeout=60) as r:
        archive = r.read(80000001)
    if len(archive) > 80000000 or hashlib.sha256(archive).hexdigest() != SHA256:
        raise ValueError('Dataset archive does not match the pinned checksum.')
    with tarfile.open(fileobj=io.BytesIO(archive), mode='r:gz') as tar:
        def lines(name):
            return tar.extractfile('./flores200_dataset/devtest/' + name + '.devtest').read().decode().splitlines()
        en, zh = lines('eng_Latn'), lines('zho_Hans')
    if len(en) != len(zh):
        raise ValueError('Dataset alignment differs.')
    valid = [{'source': a, 'target': b} for a, b in zip(en, zh)
             if a and b and len(a) <= 300 and len(b) <= 300]
    if len(valid) < 100:
        raise ValueError('Insufficient rows.')
    groups, used = [], set()
    for fraction in (.2, .5, .8):
        start = int(len(valid) * fraction)
        indices = list(range(start, start + 8))
        used.update(indices)
        groups.append({'kind': 'nearby', 'pairs': [valid[i] for i in indices]})
    pool = [i for i in range(len(valid)) if i not in used]
    random.Random(20261230).shuffle(pool)
    for start in (0, 8, 16):
        groups.append({'kind': 'random', 'pairs': [valid[i] for i in pool[start:start+8]]})
    return groups


def evaluate(group):
    pairs = group['pairs']
    texts = [p['source'] for p in pairs] + [p['target'] for p in pairs]
    body = json.dumps({'model': service.MODEL, 'input': texts, 'keep_alive': 0,
                       'truncate': False, 'options': {'num_thread': 1, 'num_ctx': 2048}}).encode()
    req = urllib.request.Request('http://127.0.0.1:11434/api/embed', data=body,
                                 headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=110) as r:
        vectors = json.load(r)['embeddings']
    if len(vectors) != 16:
        raise ValueError('Unexpected embedding count.')

    def run(p, v):
        response = io.BytesIO(json.dumps({'embeddings': v}).encode())
        with patch.object(service.urllib.request, 'urlopen', return_value=response):
            return service.analyze(p)['results']

    aligned = run(pairs, vectors)
    swapped = [{'source': p['source'], 'target': pairs[i ^ 1]['target']} for i, p in enumerate(pairs)]
    swapped_vectors = vectors[:8] + [vectors[8 + (i ^ 1)] for i in range(8)]
    results = run(swapped, swapped_vectors)
    return {'kind': group['kind'], 'aligned_rows': 8, 'swapped_rows': 8,
            'aligned_mixup_flags': sum('possible_row_mixup' in r['reasons'] for r in aligned),
            'swapped_mixup_flags': sum('possible_row_mixup' in r['reasons'] for r in results),
            'correct_peer_hints': sum(r['possible_target_row'] == (i ^ 1) for i, r in enumerate(results))}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--groups', type=int, choices=range(1, 7), default=6,
                        help='Number of groups to evaluate, default 6')
    args = parser.parse_args()
    groups = select_groups()
    results = [evaluate(g) for g in groups[:args.groups]]
    totals = {k: sum(r[k] for r in results) for k in results[0] if k != 'kind'}
    print(json.dumps({'dataset': URL, 'sha256': SHA256, 'groups': results, 'totals': totals}, indent=2))


if __name__ == '__main__':
    main()
