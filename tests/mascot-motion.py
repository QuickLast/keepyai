"""Looped artwork, stable layout and animation phase, reduced motion and offline lids."""
import os,sys
from playwright.sync_api import sync_playwright,expect
from ui_helpers import skip_intro,profile,button,create_task
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('KEEPI_CHROME'),args=['--no-sandbox'])
 c=b.new_context(viewport={'width':393,'height':852},has_touch=True,is_mobile=True)
 p=c.new_page();p.goto(sys.argv[1]);skip_intro(p)
 p.wait_for_function('navigator.serviceWorker.controller !== null')
 profile(p);p.get_by_role('button',name='Образы и голоса',exact=False).click()
 for char,kind in [('Сова','owl'),('Мопс','pug'),('Солнце','sun')]:
  p.get_by_role('button',name=char,exact=False).first.click()
  portrait=p.locator('.character-showcase .mascot')
  expect(portrait).to_have_attribute('data-idle',kind)
  assert portrait.evaluate("""(el)=>{
    const layer=el.querySelector('.mascot-motion-layer'), a=layer.getAnimations()[0];
    const d=a.effect.getTiming().duration, bounds=()=>JSON.stringify(el.getBoundingClientRect());
    a.pause(); a.currentTime=0;
    const start=getComputedStyle(layer).transform, box=bounds();
    a.currentTime=d/2;
    const middle=getComputedStyle(layer).transform;
    a.currentTime=d*2;
    const restart=getComputedStyle(layer).transform, stable=bounds()===box;
    a.currentTime=d*2.5;
    const third=getComputedStyle(layer).transform;
    return a.effect.getTiming().iterations===Infinity && start!==middle && start===restart && third===middle && stable;
  }""")
  assert p.locator('.character-card .mascot').first.get_attribute('data-idle') is None
  assert portrait.bounding_box()['width']==108
 p.get_by_role('button',name='Сова',exact=False).first.click();button(p,'Готово').click()
 p.get_by_role('button',name='Тон',exact=False).first.click()
 p.get_by_role('button',name='Прямо',exact=False).first.click();box=p.locator('.tone-now .mascot')
 lid=box.locator('.owl-blink');expect(lid).to_have_attribute('src','./art/owl-blink-direct.svg')
 assert lid.evaluate("""(el)=>{
   const a=el.getAnimations()[0], d=a.effect.getTiming().duration;
   a.pause(); a.currentTime=0; const open=getComputedStyle(el).opacity;
   a.currentTime=d*.566; const blink=getComputedStyle(el).opacity;
   a.currentTime=d*1.566;
   return open==='0' && blink==='1' && getComputedStyle(el).opacity==='1';
 }""")
 p.emulate_media(reduced_motion='reduce')
 assert lid.evaluate("(el)=>getComputedStyle(el).display")=='none'
 assert box.locator('.mascot-motion-layer').evaluate("(el)=>getComputedStyle(el).animationName")=='none'
 p.emulate_media(reduced_motion='no-preference')
 c.set_offline(True)
 for tone in ['direct','strict']:
  assert p.evaluate("async (t)=>(await fetch('./art/owl-blink-'+t+'.svg')).ok",tone)
 c.set_offline(False)
 button(p,'Готово').click();p.get_by_role('navigation').get_by_role('button',name='Сегодня').click()
 create_task(p,'Тест фокуса')
 button(p,'Начать').click();face=p.locator('.focus-ring .mascot[data-idle=owl] .mascot-motion-layer')
 expect(face).to_be_visible()
 p.evaluate("window.startAnimation=document.querySelector('.focus-ring .mascot-motion-layer').getAnimations()[0]")
 p.wait_for_timeout(1400)
 assert p.evaluate("window.startAnimation===document.querySelector('.focus-ring .mascot-motion-layer').getAnimations()[0] && window.startAnimation.currentTime>1000")
 button(p,'Закончить').click()
 expect(p.locator('.done-center .mascot')).to_have_attribute('data-idle','owl')
 print('PASS 3 distinct loops repeat, blink repeats, layout anchored, timer does not reset animation, offline, reduced motion')
