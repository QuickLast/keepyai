from pathlib import Path
import os,json
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'))
 p=b.new_page(viewport={'width':375,'height':844},has_touch=True)
 p.goto(Path('Keepy-speed.html').resolve().as_uri())
 p.screenshot(path='png/speed.png',full_page=True)
 p.locator('#batch').click()
 p.wait_for_function('results.length===12',timeout=45000)
 r=p.evaluate('results')
 Path('times.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
 assert all(x['maxShift']==0 and not x['reason'] for x in r)
 print([(x['full'],x['next']) for x in r])
 p.screenshot(path='png/measure.png',full_page=True)
 p.locator('#play').click();p.locator('#bubble').tap()
 p.wait_for_function("results.at(-1).reason==='Тап'")
 p.emulate_media(reduced_motion='reduce');p.locator('#play').press('Enter')
 p.wait_for_function("results.at(-1).reason==='Сразу'")
 assert p.evaluate("results.at(-1).frames===1 && document.getElementById('spoken').textContent===texts[2]")
 for w in [320,375,390,900]:
  p.set_viewport_size(dict(width=w,height=844))
  assert p.evaluate('document.documentElement.scrollWidth===innerWidth')
 print('PASS reduced, live region, skip, widths')
