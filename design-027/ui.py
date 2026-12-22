from pathlib import Path
exec(Path(__file__).with_name("fixture.py").read_text())
base=root
def start(w,which,role):
 global p,mode,variant
 variant=which;mode=role
 p=b.new_page(viewport=dict(width=w,height=844 if w<900 else 900),locale="ru-RU",timezone_id="Europe/Moscow",service_workers="block",has_touch=True,is_mobile=w<900,device_scale_factor=1)
 def serve(r):
  if r.request.url==url and which=="after":return r.fulfill(path=base/"design-027.html")
  return route(r)
 p.route("**/*",serve);p.on("pageerror",lambda e:errors.append(str(e)));p.set_default_timeout(5500)
 p.clock.set_fixed_time('2026-12-21T10:03:00Z')
 p.goto(url)
 if role=="guest":click('Продолжить без входа');click('Пропустить знакомство')
 else:login()
 p.locator('.screen-today').wait_for()
def snap(name):
 p.wait_for_timeout(250)
 assert not errors,errors
 width=p.evaluate("document.documentElement.scrollWidth")
 assert width==w,(width,w,name)
 p.screenshot(path=f'{variant}-{w}-{name}.png',animations='disabled',full_page=True)
def choose(label):p.get_by_text(label,exact=True).first.click()
def back():p.locator('.inner-header button').first.click()
def profile():
 click('Профиль');p.locator('.screen-profile').wait_for()
def pro():
 profile();choose("Keepy Pro");choose("Попробовать демо Pro");choose("Включить без оплаты");choose("Начать с Keepy Pro");choose("Не сейчас")

