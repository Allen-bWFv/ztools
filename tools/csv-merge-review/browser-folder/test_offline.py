from io import BytesIO
from pathlib import Path
from zipfile import ZipFile
import hashlib
import json
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
dist = root / 'dist'
with ZipFile(dist/'csv-excel-offline-kit.zip') as archive:
    assert archive.testzip() is None
    for line in archive.read('SHA256SUMS.txt').decode().splitlines():
        digest, name = line.split('  ', 1)
        assert hashlib.sha256(archive.read(name)).hexdigest() == digest
results = []
with sync_playwright() as pw:
    for engine in ('chromium', 'webkit'):
        browser = getattr(pw, engine).launch()
        for width in (390, 1280):
            page = browser.new_page(viewport={'width': width, 'height': 844}, accept_downloads=True)
            errors, network = [], []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('request', lambda r: network.append(r.url) if r.url.startswith(('http:', 'https:')) else None)
            page.goto((dist/'CSV-Excel-Folder-Merger.html').as_uri())
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            page.locator('#sample').click()
            page.locator('#merge').click()
            page.locator('#results').wait_for()
            page.locator('#files').set_input_files([str(dist/'samples/orders-a.csv'), str(dist/'samples/orders-b.csv')])
            page.locator('#mapping').fill((dist/'mapping.json').read_text())
            page.locator('#merge').click()
            page.locator('#results').wait_for()
            assert page.locator('#input-count').inner_text() == '4'
            assert page.locator('#output-count').inner_text() == '3'
            assert page.locator('#dup-count').inner_text() == '1'
            assert 'Region' in page.locator('#warnings').inner_text()
            with page.expect_download() as event:
                page.locator('#xlsx').click()
            book = load_workbook(BytesIO(Path(event.value.path()).read_bytes()))
            assert list(book.active.values)[1][0] == '001'
            fixture = Workbook()
            fixture.active.append(['Order ID', 'Customer', 'Amount'])
            fixture.active.append(['009', 'Test', '=SUM(1,2)'])
            buf = BytesIO(); fixture.save(buf)
            page.locator('#files').set_input_files([{'name':'test.xlsx', 'mimeType':'application/octet-stream', 'buffer':buf.getvalue()}])
            page.locator('#merge').click(); page.locator('#results').wait_for()
            assert '=SUM(1,2)' in page.locator('#preview').inner_text()
            page.locator('#files').set_input_files([
                {'name':'a.csv','mimeType':'text/csv','buffer':b'id;name\n001;Mira'},
                {'name':'b.tsv','mimeType':'text/tab-separated-values','buffer':b'id\tname\n002\tJon'}])
            page.locator('#merge').click();page.locator('#results').wait_for()
            assert page.locator('#output-count').inner_text()=='2'
            assert '001' in page.locator('#preview').inner_text()
            assert not errors and not network, (errors, network)
            results.append({'engine':engine, 'width':width, 'passed':True})
            page.close()
        browser.close()
(root/'test-results.json').write_text(json.dumps(results, indent=2)+'\n', encoding='utf8')
print(json.dumps(results))
