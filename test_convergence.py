from pathlib import Path
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for url in ['http://127.0.0.1:3000/definition-atlas/index.html',Path('dashboard/public/definition-atlas/Definition-Atlas.html').resolve().as_uri()]:
  page=b.new_page()
  page.set_default_timeout(4000)
  page.on('pageerror',lambda e:print(e))
  page.goto(url)
  page.locator('.category').filter(has_text='Convergence').click()
  page.locator('#open-con').click()
  page.locator('#con-new').click()
  for name,val in dict(id='CON-001',label='Test',converging_domains='A | first\na | second',what_converges='Shared.',independence_evidence='Different methods',witnesses='Text A\nText B',source='Test data',linked_isomorphisms='ISO-1 | https://example.org/iso-1').items():
   page.locator('[name='+name+']').fill(val)
  save=page.get_by_text('Save record',exact=True)
  save.click()
  assert 'distinct' in page.locator('#con-status').inner_text()
  page.locator('[name=converging_domains]').fill('A | first\nB | second\nC | third')
  save.click()
  page.reload()
  page.locator('[data-view=convergence]').click()
  page.get_by_text('CON · 3 domains',exact=True).click()
  assert page.locator('#con-list .con-columns>div').count()==3
  assert page.locator('#con-list a').get_attribute('href')=='https://example.org/iso-1'
  with page.expect_download() as dl:page.locator('#con-export').click()
  assert len(json.loads(dl.value.path().read_text())[0])==10
  page.locator('[data-view=catalog]').click()
  assert not page.locator('#convergence').is_visible()
  print('PASS',url)
  page.close()
 b.close()
