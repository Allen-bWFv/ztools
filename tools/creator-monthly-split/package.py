"""Package the self-contained offline tool with synthetic examples and source."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import subprocess
import sys

root = Path(__file__).resolve().parent
destination = Path(sys.argv[1]).resolve()
files = ['index.html', 'README.md', 'build.py', 'package.py',
         'src/monthly.html', 'src/style.css', 'src/monthly.css',
         'src/monthly-core.js', 'src/monthly-ui.js', 'src/monthly-core.test.cjs', 'src/quarterly.test.cjs', 'src/import.test.cjs', 'src/linked-refunds.test.cjs',
         'examples/sales.csv', 'examples/agreements.csv', 'examples/expected.md', 'examples/check.cjs']
with ZipFile(destination, 'x', compression=ZIP_DEFLATED) as archive:
    for name in files:
        info = ZipInfo('creator-monthly-split/' + name, date_time=(1980, 1, 1, 0, 0, 0))
        info.compress_type = ZIP_DEFLATED
        info.external_attr = 0o100644 << 16
        archive.writestr(info, (root / name).read_bytes())
with TemporaryDirectory() as tmp:
    with ZipFile(destination) as archive:
        assert archive.testzip() is None
        assert set(archive.namelist()) == {'creator-monthly-split/' + name for name in files}
        archive.extractall(tmp)
    extracted = Path(tmp) / 'creator-monthly-split'
    subprocess.run(['node', 'src/monthly-core.test.cjs'], cwd=extracted, check=True)
    subprocess.run(['node', 'src/quarterly.test.cjs'], cwd=extracted, check=True)
    subprocess.run(['node', 'src/import.test.cjs'], cwd=extracted, check=True)
    subprocess.run(['node', '--test', 'src/linked-refunds.test.cjs'], cwd=extracted, check=True)
    subprocess.run(['node', 'examples/check.cjs'], cwd=extracted, check=True)
    original = (extracted / 'index.html').read_text(encoding='utf8')
    subprocess.run([sys.executable, 'build.py'], cwd=extracted, check=True)
    assert (extracted / 'index.html').read_text(encoding='utf8') == original
print(f'Verified {destination.name}')
