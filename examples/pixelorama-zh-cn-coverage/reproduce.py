"""Reproduce the coverage portion of the Pixelorama PO case study."""
from collections import Counter
from hashlib import sha256
from io import BytesIO
import json
from urllib.request import Request, urlopen

from babel.messages.pofile import read_po

COMMIT = 'f6ea1d2ec4a82f9d6c6f0835140dba0f165cb7fa'
BASE = f'https://raw.githubusercontent.com/Orama-Interactive/Pixelorama/{COMMIT}/Translations/'
FILES = {
    'Translations.pot': '74b388a9a92593f85483e35ad55db76fa86cf845a264d02f1d9df197f0734dec',
    'zh_CN.po': '49e8494ca7c3be79164f349d6e354d2cafb4232ca2434b16e5e7dbf95dbef5eb',
}


def load(name):
    with urlopen(Request(BASE + name, headers={'User-Agent': 'EasyFunny-case-study'}), timeout=30) as response:
        data = response.read(3_000_001)
    if len(data) > 3_000_000 or sha256(data).hexdigest() != FILES[name]:
        raise ValueError('Source checksum or size mismatch')
    return read_po(BytesIO(data), abort_invalid=True)


def key(message):
    return (message.context, message.id[0] if isinstance(message.id, tuple) else message.id)


def coverage(source, target):
    src = {key(m): m for m in source if m.id}
    dst = {key(m): m for m in target if m.id}
    counts = Counter()
    for k, original in src.items():
        translated = dst.get(k)
        if original.fuzzy:
            state = 'source_requires_review'
        elif translated is None:
            state = 'missing_entry'
        elif translated.fuzzy:
            state = 'fuzzy_entry'
        elif isinstance(original.id, tuple) != isinstance(translated.id, tuple):
            state = 'plural_shape_mismatch'
        else:
            forms = translated.string if isinstance(translated.string, tuple) else (translated.string,)
            state = 'empty_translation' if any(not (v or '').strip() for v in forms) else 'compared'
        counts[state] += 1
    counts['target_only'] = len(dst.keys() - src.keys())
    return len(src), dict(counts)


if __name__ == '__main__':
    total, counts = coverage(load('Translations.pot'), load('zh_CN.po'))
    print(json.dumps({'commit': COMMIT, 'source_keys': total, 'coverage': counts}, indent=2))
