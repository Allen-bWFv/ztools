"""Build a portable, dependency-free offline edition of the browser merger."""
from pathlib import Path
from base64 import b64encode
from hashlib import sha256
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import re

root = Path(__file__).resolve().parent
source = root if (root/'index.html').is_file() else root.parent / 'csv-browser-folder-merge-2027-01-02'
out = root / 'dist'
out.mkdir(exist_ok=True)
read = lambda name: (source / name).read_text(encoding='utf8')
digest = lambda text: b64encode(sha256(text.encode('utf8')).digest()).decode()
html, css = read('index.html'), read('style.css')
scripts = [read('merge-core.js'), read('app.js')]
assert all(not re.search(r'</script', s, re.I) for s in scripts)
assert not re.search(r'</style', css, re.I)
html, count = re.subn(r'  <link rel="canonical"[^\n]*\n', '', html)
assert count == 1
html, count = re.subn(r'  <link rel="stylesheet"[^\n]*', '<style>'+css+'</style>', html)
assert count == 1
for name in ('merge-core.js', 'app.js'):
    html, count = re.subn(r'  <script defer src="\./'+re.escape(name)+r'"></script>\n', '', html)
    assert count == 1
policy = ("default-src 'none'; script-src " + ' '.join("'sha256-"+digest(s)+"'" for s in scripts)
          + "; style-src 'sha256-"+digest(css)+"'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'")
html, count = re.subn(r'(?<=Content-Security-Policy" content=")[^"]+', lambda _: policy, html)
assert count == 1
html = html.replace('</body>', ''.join('<script>'+s+'</script>\n' for s in scripts)+'</body>')
files = {
    'CSV-Excel-Folder-Merger.html': html.encode('utf8'),
    'README.txt': ('CSV & Excel Folder Merger — Offline Kit\n\n'
        'Extract the ZIP and open CSV-Excel-Folder-Merger.html in a current Chrome, Edge, Firefox or Safari browser. '
        'No installation or account is required. Choose the two files in samples, enter the mapping from mapping.json, '
        'then select Merge files. Download the XLSX and review the JSON report.\n\n'
        'The tool processes files locally. It reads only the top-level files of a selected folder. '
        'It supports UTF-8 and BOM-marked UTF-16 CSV/TSV and visible XLSX sheets. '
        'CSV delimiters may be commas, semicolons or tabs. Choose a delimiter in settings if detection is ambiguous. '
        'TSV files always use tabs. Formulas are preserved as text, '
        'styles are not copied, and Excel date serials remain text. Limits are 20 files, 20 MB, '
        '30,000 data rows, 128 columns, 300,000 cells and 20 million characters.\n\n'
        'The report contains filenames and row locations. Review it before sharing. '
        'For optional scoped configuration help, use the inquiry link in the tool.\n\n'
        '使用方法：解压后用浏览器打开 HTML，选择 samples 中的两个文件，'
        '将 mapping.json 内容填入映射框，点击合并并下载结果。文件在本机处理。\n').encode('utf8'),
    'mapping.json': b'{"OrderID":"Order ID"}\n',
    'samples/orders-a.csv': b'Order ID,Customer,Amount\n001,Mira,12.50\n002,Jon,8.00\n',
    'samples/orders-b.csv': b'OrderID,Customer,Amount,Region\n001,Mira,12.50,\n003,Lee,20.00,North\n',
}
files['SHA256SUMS.txt'] = ''.join(sha256(b).hexdigest()+'  '+name+'\n' for name,b in files.items()).encode()
for name, data in files.items():
    p = out / name
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(data)
with ZipFile(out / 'csv-excel-offline-kit.zip', 'w') as archive:
    for name, data in files.items():
        entry = ZipInfo(name, (2027, 1, 2, 0, 0, 0))
        entry.compress_type = ZIP_DEFLATED
        entry.external_attr = 0o100644 << 16
        archive.writestr(entry, data)
print('Built', len(files), 'files in', out)
