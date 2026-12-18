from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import json
with TemporaryDirectory() as tmp,sync_playwright() as p:
 folder=Path(tmp)/'vault'
 folder.mkdir()
 (folder/'Term.md').write_text('---\ntype: Term/Definition\nlabel: Conviction\naliases: [convicted]\n---\n')
 (folder/'Paper.md').write_text('I felt convicted about this event.')
 b=p.chromium.launch(channel='msedge')
 for url in ['http://127.0.0.1:3000/definition-atlas/index.html',Path('dashboard/public/definition-atlas/Definition-Atlas.html').resolve().as_uri()]:
  page=b.new_page()
  page.set_default_timeout(8000)
  page.on('pageerror',lambda e:print(e))
  paid=[]
  def route(r):
   data=r.request.post_data_json
   if data.get('mode')=='draft':
    paid.append(data)
    r.fulfill(json={'answer':'Mock response [Paper · L1]'})
   else:r.continue_()
  page.route('**/__vault',route)
  page.goto(url+'#obsidian')
  page.fill('#obs-label','Conviction')
  page.fill('#obs-id','MIM.01.TEST')
  with page.expect_download() as dl:page.click('#obs-draft button')
  assert 'def-type: atomic' in dl.value.path().read_text()
  page.set_input_files('#obs-files',folder)
  page.fill('#obs-term','Conviction')
  page.click('#obs-read')
  page.wait_for_function("document.querySelector('#obs-output').textContent.includes('Paper · L1')")
  if url.startswith('http'):
   page.fill('#obs-public','Thermodynamics')
   page.click('#obs-web')
   page.wait_for_function("!document.querySelector('#obs-web').disabled")
   print(page.locator('#obs-status').inner_text())
   page.fill('#obs-question','What evidence?')
   page.check('#obs-use')
   page.click('#obs-prepare')
   assert not paid and 'felt convicted' in page.input_value('#obs-prompt')
   page.click('#obs-send')
   page.wait_for_selector('#obs-save')
   assert len(paid)==1 and paid[0]['approved']
  print('PASS',url)
  page.close()
 b.close()
