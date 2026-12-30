"""Build and verify the free, local-only CLI release archive."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from tempfile import TemporaryDirectory
import json, subprocess, sys

root = Path(__file__).resolve().parent
names = ['README.md','core.cjs','reconcile.cjs','core.test.cjs','reconcile.test.cjs',
         'example.json','sample-1.csv','sample-2.csv']
destination = Path(sys.argv[1]).resolve()
with ZipFile(destination,'x',ZIP_DEFLATED) as archive:
    for name in names:
        archive.write(root/name,'creator-csv-reconciler/'+name)
with TemporaryDirectory() as tmp:
    with ZipFile(destination) as archive:
        assert set(archive.namelist()) == {'creator-csv-reconciler/'+n for n in names}
        assert archive.testzip() is None
        archive.extractall(tmp)
    cwd = Path(tmp)/'creator-csv-reconciler'
    subprocess.run(['node','--test','core.test.cjs','reconcile.test.cjs'],cwd=cwd,check=True)
    first = subprocess.run(['node','reconcile.cjs','--config','example.json','--out','summary.csv',
                            '--review','review.json'],cwd=cwd,capture_output=True,text=True)
    assert first.returncode == 2, first.stderr
    review = json.loads((cwd/'review.json').read_text(encoding='utf8'))
    assert review['choices']
    review['choices'] = {key:'first' for key in review['choices']}
    (cwd/'decisions.json').write_text(json.dumps(review),encoding='utf8')
    subprocess.run(['node','reconcile.cjs','--config','example.json','--out','summary.csv',
                    '--decisions','decisions.json'],cwd=cwd,check=True)
    assert (cwd/'summary.csv').is_file()
