from pathlib import Path
exec(Path(__file__).with_name('ui.py').read_text())
w=int(sys.argv[2])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'))
 for tag in (['before','after'] if len(sys.argv)<4 else ['after']):
  after=tag=='after'
  start(w,tag,'guest');profile();snap("profile")
  assert not p.get_by_text('Рассылки',exact=True).count()
  assert p.get_by_role('button',name="Настройки аккаунта").count()==1
  click('Настройки аккаунта');snap('data');back()
  choose('Поведение Кипи') if not after else p.get_by_role('button',name='Настройки уведомлений').first.click()
  snap("notifications")
  if after:
   expect(p.locator('.screen-lockPush')).to_be_visible()
   expect(p.get_by_text('Системные пуши',exact=True)).to_be_visible()
   toggle=p.get_by_role('switch',name='Тихие часы',exact=True)
   toggle.focus();p.keyboard.press('Space');expect(p.get_by_label('Тихие часы с')).to_be_visible()
   snap('quiet');back();choose('Журнал напоминаний');choose('Настройки уведомлений')
   expect(toggle).to_have_attribute('aria-checked','true');back();p.locator('.screen-notices').wait_for()
  p.close()
  start(w,tag,'ready');profile()
  if not after:p.locator('.keepy-general-admin summary').click()
  else:
   choose('Рассылки');p.locator('.screen-mailings').wait_for()
  p.locator('.keepy-general-admin textarea').first.wait_for()
  snap('mailings')
  if after:back();expect(p.locator('.screen-profile')).to_be_visible()
  p.close()
  print(w,tag,'profile notification admin OK')
  start(w,tag,'none')
  click('Задачи');snap('folders');pro();snap('menu')
  profile();choose('Keepy Pro');snap('solar')
  center=p.locator('.kp-solar').evaluate("""e=>{let r=e.getBoundingClientRect(),p=e.querySelector('.kp-solar-mascot').getBoundingClientRect(),a=e.querySelector('.kp-solar-mascot>*').getBoundingClientRect(),m=getComputedStyle(e).getPropertyValue('--portrait');return [parseFloat(m)/2+16-(r.right-a.x-a.width/2),a.y+a.height/2-r.y-r.height/2]}""")
  print(w,tag,'solar',center)
  if after:assert max(map(abs,center))<=1
  p.reload();profile();choose('Образы и голоса')
  for i,who in enumerate(['sun','owl','pug','ugolyok','kremen','shoroh','tochka']):
   if not after and i!=3:continue
   p.locator('.characters .character-card').nth(i).tap();p.wait_for_timeout(180)
   m=p.locator('.character-showcase');m.scroll_into_view_if_needed()
   expect(m).to_have_attribute('data-character',who)
   assert m.evaluate("e=>[...e.querySelectorAll('img')].every(i=>i.complete&&i.naturalWidth>0)")
   m.screenshot(path=f'{tag}-{w}-{who}.png',animations='disabled')
   if after:
    a=m.locator('.ky-playmate');a.focus();poses=[]
    for k in ('Enter','Space','Enter'):
     p.keyboard.press(k)
     poses.append(a.evaluate("e=>e.kyGesture?.effect.getKeyframes()[1].transform"))
     assert poses[-1] and (len(poses)<2 or poses[-2]!=poses[-1]),poses
    p.emulate_media(reduced_motion='reduce');a.tap()
    assert a.evaluate('e=>!e.getAnimations({subtree:true}).length')
    p.emulate_media(reduced_motion='no-preference')
  click('Готово');choose('Тон');snap('tone')
  for label in ('Бережно','Прямо','Жёстко'):
   p.get_by_role('button',name=label).first.click();p.wait_for_timeout(150)
   if after:
    expect(p.locator('.tone-now h2')).to_have_text(label)
    p.locator('.tone-now').screenshot(path=f'{tag}-{w}-tone-{label}.png',animations='disabled')
  click("Готово");p.reload();profile()
  expect(p.locator('.profile-tiles')).to_contain_text('Жёстко')
  p.close()
 assert not errors,errors
 print('PASS',w)

