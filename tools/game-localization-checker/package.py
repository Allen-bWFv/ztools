"""Build a deterministic offline ZIP from the reviewed file manifest."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import argparse
import hashlib

ROOT = Path(__file__).resolve().parent

def build(destination: Path) -> str:
    names = (ROOT / 'package-files.txt').read_text(encoding='utf-8').splitlines()
    if not names or len(names) != len(set(names)):
        raise ValueError('Invalid manifest')
    with ZipFile(destination, 'x', compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for name in sorted(names):
            rel = Path(name)
            path = ROOT / rel
            if rel.is_absolute() or '..' in rel.parts or not path.is_file() or path.is_symlink():
                raise ValueError('Invalid package file: ' + name)
            data = path.read_text(encoding='utf-8').encode('utf-8')
            if name == 'web/index.html':
                data = data.replace(b'href="../../../"', b'href="https://allen-bwfv.github.io/ztools/"')
            info = ZipInfo('game-localization-checker/' + name, (2026, 12, 30, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data, compresslevel=9)
    return hashlib.sha256(destination.read_bytes()).hexdigest()

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('destination', type=Path)
    print(build(parser.parse_args().destination))
