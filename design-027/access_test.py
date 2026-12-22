from pathlib import Path
exec(Path(__file__).with_name('ui.py').read_text())
w=int(sys.argv[2])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'))
 for role in ['guest','none','needs_mfa','pro']:
  start(w,'after',role if role!='pro' else 'none')
  if role=='pro':pro()
  profile()
  p.wait_for_timeout(220)
  label='Войти в аккаунт' if role=='guest' else 'Выйти из аккаунта'
  link=p.get_by_role('button',name=label,exact=True)
  link.scroll_into_view_if_needed()
  link.click(trial=True)
  if role=='guest':
   p.screenshot(path=f'after-{w}-profile-bottom.png',animations='disabled')
   choose('Резервное копирование')
   expect(p.get_by_text('Задачи хранятся только',exact=False).first).to_be_visible()
   back();choose('О приложении');expect(p.get_by_text('0.2.26',exact=False).first).to_be_visible()
   back()
  expect(p.get_by_role('button',name='Настройки аккаунта')).to_have_count(1)
  expect(p.get_by_role('button',name='Настройки уведомлений')).to_have_count(1)
  if role=='needs_mfa':
   choose('Рассылки');p.locator('.keepy-general-admin').wait_for()
   expect(p.locator('.keepy-general-admin textarea')).to_have_count(0)
   snap('mfa')
  else:expect(p.get_by_text('Рассылки',exact=True)).to_have_count(0)
  if role=='pro':
   choose('Образы и голоса')
   for i,name in enumerate(['sun','owl','pug','ugolyok','kremen','shoroh','tochka']):
    p.locator('.characters .character-card').nth(i).tap();click('Готово');choose('Тон')
    area=p.locator('.tone-now');frames=set()
    for j,t in enumerate(['Бережно','Прямо','Жёстко']):
     p.get_by_role('button',name=t).first.click();expect(area.locator('h2')).to_have_text(t)
     p.wait_for_timeout(100)
     frames.add(area.evaluate("e=>[...e.querySelectorAll('img')].map(i=>i.src).join(':')"))
     if w==375:area.screenshot(path=f'poses-{i}-{name}-{j}.png',animations='disabled')
    assert len(frames)==3,(name,len(frames))
    click('Готово');choose('Образы и голоса')
  print(w,role,'OK')
  p.close()
 assert not errors,errors
 print('PASS',w)
