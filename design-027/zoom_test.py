from pathlib import Path
exec(Path(__file__).with_name('ui.py').read_text())
w=int(sys.argv[2])
def zoom():
 p.evaluate("document.documentElement.style.setProperty('font-size','200%','important')")
def check(name):
 p.wait_for_timeout(140)
 d=p.evaluate("""()=>[document.documentElement.scrollWidth,...[...document.querySelectorAll('main *, .screen *')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflowX=='visible').map(e=>[e.className?.baseVal||e.className||e.tagName,e.scrollWidth-e.clientWidth]).slice(0,6)]""")
 print(w,name,d)
 assert d[0]<=w
 if w==375:p.screenshot(path='zoom-'+name+'.png',full_page=True,animations='disabled')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'))
 for role in ['guest','ready','none','pro']:
  start(w,'after','none' if role=='pro' else role)
  if role=='pro':pro()
  zoom();profile();check(role)
  if role=='ready':choose('Рассылки');check('mailings')
  if role=='pro':
   choose('Keepy Pro');check('solar')
   delta=p.locator('.kp-solar').evaluate("""e=>{let r=e.getBoundingClientRect(),a=e.querySelector('.kp-solar-mascot>*').getBoundingClientRect();return [parseFloat(getComputedStyle(e).getPropertyValue('--portrait'))/2+16-(r.right-a.x-a.width/2),a.y+a.height/2-r.y-r.height/2]}""")
   assert max(map(abs,delta))<=1,delta
  if role=='guest':
   p.get_by_role('button',name='Настройки уведомлений').first.click();check('notifications');back();choose('Тон');check('tone')
   back();click('Сегодня');p.locator('.fab').click();p.get_by_label("Название задачи",exact=True).fill('Встреча');click('Дальше')
   check('when');click('На весь день');click('Дальше');check('review');click('Показать в плане');check('plan')
  p.close()
 assert not errors,errors
 print('PASS',w)
