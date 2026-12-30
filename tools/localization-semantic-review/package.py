"""Build a deterministic local-review ZIP without model files or datasets."""
import argparse
from pathlib import Path
import zipfile

FILES = ('batch_review.py', 'cli.py', 'service.py', 'sample.csv', 'LICENSE',
         'test_batch_review.py', 'test_cli.py', 'test_service.py')
ROOT = 'localization-semantic-review-1.0.0'


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    here = Path(__file__).resolve().parent
    with zipfile.ZipFile(args.output, 'x', compression=zipfile.ZIP_DEFLATED) as archive:
        for name, source in [('README.md', 'PACKAGE-README.md')] + [(n, n) for n in FILES]:
            info = zipfile.ZipInfo(ROOT + '/' + name, (2026, 12, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            archive.writestr(info, (here / source).read_bytes())


if __name__ == '__main__':
    main()
