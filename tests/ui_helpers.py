from playwright.sync_api import expect

def button(page, name):
 return page.get_by_role('button',name=name,exact=True)

def skip_intro(page):
 if button(page,'Продолжить без входа').is_visible():
  button(page,'Продолжить без входа').click()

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
  button(page,'Ввести время').click()
  page.locator('input[type=time]').fill(when)
 button(page,'Дальше').click()
 if when and not notify:
  page.get_by_label('Напомнить',exact=True).select_option('off')
 if step:
  button(page,'Добавить подзадачу').click()
  page.get_by_label('Новая подзадача').fill(step)
  button(page,'Добавить подзадачу').click()
 button(page,'Создать задачу').click()
 if not notify:
  toast=page.get_by_role('button',name='Закрыть сообщение')
  if toast.is_visible():toast.click()

def profile(page):
 page.get_by_role('navigation').get_by_role('button',name='Профиль',exact=True).click()
