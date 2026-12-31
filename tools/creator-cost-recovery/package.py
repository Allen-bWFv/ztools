from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import subprocess,sys

root=Path(__file__).resolve().parent
dest=Path(sys.argv[1]).resolve()
files=('index.html','README.md','package.py','style.css','monthly.css','monthly-core.js',
       'recoup-core.js','recoup-ui.js','recoup.test.cjs')
with ZipFile(dest,'x',compression=ZIP_DEFLATED) as archive:
    for name in files:
        info=ZipInfo('creator-cost-recovery/'+name,date_time=(1980,1,1,0,0,0))
        info.compress_type=ZIP_DEFLATED;info.external_attr=0o100644<<16
        archive.writestr(info,(root/name).read_bytes())
with TemporaryDirectory() as tmp:
    with ZipFile(dest) as archive:
        assert archive.testzip() is None
        assert set(archive.namelist())=={'creator-cost-recovery/'+name for name in files}
        archive.extractall(tmp)
    extracted=Path(tmp)/'creator-cost-recovery'
    subprocess.run(['node','--test','recoup.test.cjs'],cwd=extracted,check=True)
    html=(extracted/'index.html').read_text(encoding='utf8')
    for asset in ('style.css','monthly.css','monthly-core.js','recoup-core.js','recoup-ui.js'):
        assert asset in html and (extracted/asset).is_file()
print('Verified '+dest.name)
