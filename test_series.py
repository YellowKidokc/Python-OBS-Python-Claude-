from pathlib import Path
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for url in ['http://127.0.0.1:3000/definition-atlas/index.html',Path('dashboard/public/definition-atlas/Definition-Atlas.html').resolve().as_uri()]:
  page=b.new_page()
  page.set_default_timeout(3500)
  page.on('pageerror',lambda e:print(e))
  page.goto(url+'#series/GOD-IS')
  home=page.locator('#series')
  assert home.is_visible()
  assert home.locator('.con-columns>div').count()==6
  assert 'F04' in home.inner_text()
  assert home.locator('article a').count()==2
  for name in ['ISO','MDA']:
   home.get_by_text(name,exact=True).click()
   assert 'No independent witnesses' in home.inner_text()
  home.get_by_text('God IS',exact=True).first.click()
  home.get_by_text('Try conviction example').click()
  dlg=page.locator('#series-editor')
  dlg.locator('[name=id]').fill('test-conviction')
  dlg.get_by_text('Save',exact=True).click()
  home.get_by_text('Add CON card').click()
  for name,value in dict(id='test-con',label='semantic',what_converges='Shared.',converging_domains='One\nTwo',witnesses='A\nB',source='fixture',independence_evidence='fixture').items():
   dlg.locator('[name='+name+']').fill(value)
  dlg.get_by_text('Save',exact=True).click()
  page.reload()
  assert home.locator('.con-pill').count()==2
  with page.expect_download() as dl:home.get_by_text('Export series').click()
  data=json.loads(dl.value.path().read_text())
  assert data[0]['definitions'][0]['consilience']['id']=='test-con'
  assert data[0]['papers'].count('GOD.')==20
  page.locator('[data-view=catalog]').click()
  page.locator('.category').filter(has_text='Series').click()
  page.locator('#open-series').click()
  assert home.is_visible()
  print('PASS',url)
  page.close()
 b.close()
