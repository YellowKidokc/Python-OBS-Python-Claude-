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
            print('PASS',target)
            page.close()
        browser.close()
    finally:
        server.terminate()
        server.wait()
