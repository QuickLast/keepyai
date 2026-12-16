from playwright.sync_api import expect

def button(page, name):
 return page.get_by_role('button',name=name,exact=True)

def skip_intro(page):
 guest=button(page,'Продолжить без входа')
 # The auth gate can briefly render only a loading state on a new browser profile.
 guest.or_(page.get_by_role('navigation',name='Основная навигация')).first.wait_for()
 if guest.is_visible():
  guest.click()

def set_task_time(page,when):
 for label,number in zip(('Часы','Минуты'),map(int,when.split(':'))):
  column=page.get_by_role('spinbutton',name=label)
  column.focus();column.press('Home')
  for _ in range(number//5):column.press('PageUp')
  for _ in range(number%5):column.press('ArrowUp')
  expect(column).to_have_attribute('aria-valuenow',str(number))

def create_task(page,title,when=None,duration=None,step=None,notify=False,icon=None):
 page.get_by_role('navigation').get_by_role('button',name='Добавить задачу').click()
 page.get_by_label('Название задачи',exact=True).fill(title)
 if icon:
  button(page,'Значок задачи').click()
  button(page,icon).click()
 button(page,'Дальше').click()
 if duration:
  button(page,'Своя').click()
  page.get_by_role('spinbutton',name='Длительность',exact=True).fill(str(duration))
 if when:
  set_task_time(page,when)
 button(page,'Дальше').click()
 if when and not notify:
  page.get_by_label('Напомнить',exact=True).select_option('off')
 if step:
  button(page,'Добавить подзадачу').click()
  page.get_by_label('Новая подзадача').fill(step)
  button(page,'Добавить подзадачу').click()
 button(page,'Сохранить задачу').click()
 if not notify:
  toast=page.get_by_role('button',name='Закрыть сообщение')
  if toast.is_visible():toast.click()

def profile(page):
 page.get_by_role('navigation').get_by_role('button',name='Профиль',exact=True).click()
