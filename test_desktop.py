import json
import subprocess, sys, tempfile
from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

with tempfile.TemporaryDirectory() as t, sync_playwright() as p:
    folder = Path(t) / 'sample'
    folder.mkdir()
    note = folder / 'test.md'
    original = 'entropy entropy [[Grace]] %%tag::Claim::123::"Example"%%'
    note.write_text(original)
    (folder / '.private.md').write_text('hidden')
    ZipFile('FIS-Files.zip').extractall(t)
    server = subprocess.Popen([sys.executable,'-B','desktop.py','--test'],cwd=t,stdout=subprocess.PIPE,text=True)
    try:
        url=server.stdout.readline().strip()
        browser=p.chromium.launch(channel='msedge',headless=True)
        for target in [url,*sys.argv[1:]]:
            page=browser.new_page()
            page.set_default_timeout(13000)
            page.on('pageerror',lambda e: print(str(e)[:200]))
            page.goto(target,wait_until='domcontentloaded')
            page.locator('input[webkitdirectory]').first.set_input_files(folder)
            page.locator('.lfrow').first.click()
            assert page.locator('.lfrow').count()==1
            page.locator('.lfchip').filter(has_text='entropy × 2').first.wait_for()
            assert 'Claim — Example' in page.locator('.lfgrid').inner_text()
            page.get_by_label('Search paths').fill('absent')
            assert page.locator('.lfrow').count()==0
            assert note.read_text()==original
            sample=Path(t)/'inventory'
            sample.mkdir(exist_ok=True)
            sub=sample/'archive'
            sub.mkdir(exist_ok=True)
            content=b'a'*(4*1024*1024)+b'z'
            for name in ['first.bin','second.bin','archive/third.bin','unreadable.bin']:
                (sample/name).write_bytes(content)
            (sample/'changed.bin').write_bytes(content[:-1]+b'x')
            (sample/'.hidden').write_bytes(content)
            page.locator('input[webkitdirectory]').first.set_input_files(sample)
            page.get_by_label('Exclude folder names').fill('archive')
            (sample/'unreadable.bin').unlink()
            page.get_by_text('Find exact copies',exact=True).click()
            page.get_by_text('1 matching groups · 3 compared · 1 unreadable',exact=True).wait_for()
            with page.expect_download() as event:
                page.get_by_text('Export inventory',exact=True).click()
            report=json.loads(event.value.path().read_text())
            assert len(report['inventory'])==5 and report['dotNamesSkipped']==1
            assert report['comparison']['groups']==[['inventory/first.bin','inventory/second.bin']]
            assert report['comparison']['unreadable']==['inventory/unreadable.bin']
            assert (sample/'first.bin').read_bytes()==content
            page.get_by_label('Exclude folder names').fill('')
            page.get_by_text('Find exact copies',exact=True).click()
            page.get_by_text('1 matching groups · 4 compared · 1 unreadable',exact=True).wait_for()
            page.locator('input[webkitdirectory]').first.set_input_files(folder)
            assert page.locator('.lfInventory details').count()==0
            print('PASS',target)
            page.close()
        browser.close()
    finally:
        server.terminate()
        server.wait()
