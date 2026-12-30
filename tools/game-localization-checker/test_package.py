from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import subprocess
from package import build

with TemporaryDirectory() as tmp:
    root = Path(tmp)
    first, second = root / 'one.zip', root / 'two.zip'
    assert build(first) == build(second)
    with ZipFile(first) as z:
        assert z.testzip() is None
        assert all(n.startswith('game-localization-checker/') and '..' not in Path(n).parts for n in z.namelist())
        z.extractall(root / 'unpacked')
    tool = root / 'unpacked' / 'game-localization-checker'
    for config, expected in [('renpy-project.json', 1), ('renpy-repaired.json', 0)]:
        result = subprocess.run(['node', 'check.cjs', 'check', 'examples/' + config,
                                 'examples/renpy-baseline.json'], cwd=tool, capture_output=True)
        assert result.returncode == expected, result.stderr
    assert (tool / 'web/index.html').is_file()
    print('Deterministic archive and extracted CLI verified')
