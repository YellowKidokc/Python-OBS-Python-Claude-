from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 page=b.new_page()
 page.set_default_timeout(115000)
 page.on("pageerror",lambda e:print(e))
 page.goto("http://127.0.0.1:3000/series/index.html")
 page.wait_for_function("document.querySelector('#rows tr')||document.querySelector('#message').textContent.includes('check the River')")
 print(page.inner_text('#counts'),page.inner_text('#message'),flush=True)
 assert page.locator('#rows tr').count()==51
 page.select_option('#series','GOD')
 assert page.locator('#rows tr').count()==20
 page.click('#grade')
 page.wait_for_selector('#report details')
 assert page.locator('#report details').count()==20
 print(page.inner_text('#report')[:160],flush=True)
 page.select_option('#scope','MIM')
 page.fill('#q','What is a hypothetical ought?')
 page.click('#find')
 page.wait_for_selector('#sources summary')
 print(page.inner_text('#sources')[:160])
 b.close()
