// UI-only vocabulary. Separate from the notification bank and from all task data.
const kmLines={
 sun:['Привет!','Я здесь.','Лови лучик!','Тебе немного солнца?','Вот мы и встретились.','Согреть ладошку?'],
 owl:['Угук!','Да, совёнок?','Слушаю тебя.','Я вся внимание.','Рассказать, что я заметила?','У меня минутка есть.'],
 pug:['Агав-гав!','Чего тебе?','Ну?','Уши торчком!','Кто тут звал?','Я на посту.'],
 ugolyok:['Йоу, бро!','Ещё! Ещё!','О! Привет-привет!','Искорку хочешь?','А я уже тут!','Дай пять! Обе!'],
 kremen:['На связи.','Я рядом.','Обсудим следующий шаг?','Стою крепко.','Есть минутка.','Давай по порядку.'],
 shoroh:['Ш-ш… привет.','Я тихонько.','Слышишь шорох?','Только между нами…','Пс-с! Это я.','Тут у тебя уютно.'],
 tochka:['Ой…','Ты меня заметил?','Я тут…','Привет. Тихонько.','Можно рядом?','Ой, щекотно.']
};
const kmExtra={
 sun:['Поймал веснушку!','Я теперь в крапинку!'],
 owl:['Совёнок, дай пальчику отдохнуть.','Может, разомнём крылышки?'],
 pug:['Фр-р-р!','Пф-ф! Нос щекочешь.'],
 ugolyok:['Ура-а! Ещё круг!','Ого! Я теперь бенгальский огонь!'],
 kremen:['Так и отполируешь.','Искру высекаем?'],
 shoroh:['Тс-с… разбудишь эхо!','Это я шуршу или ты?'],
 tochka:['Ой… Я уже многоточие.','Нас теперь трое…']
};
const kmOrder=['tap','firstDone','focusEnded','opened','returned','empty'];
function kmWinner(events,c){
 if(!c.enabled||!c.visible||c.busy)return null;
 return kmOrder.find(x=>events.includes(x)&&(x==='tap'||(!c.cooldown&&!c.seen.includes(x))))||null
}
function kmGreeting(date,name=''){
 const h=date.getHours(),g=h<5?'Ещё не спишь':h<12?'Доброе утро':h<18?'Добрый день':h<23?'Добрый вечер':'Ещё не спишь';
 return g+(name?', '+name:'')+(h<5||h>=23?'?':'!')
}
function kmShortName(v){
 if(typeof v!=='string')return '';
 const first=v.trim().split(/\s/)[0];
 return /^[\p{L}\p{M}’'-]{1,22}$/u.test(first)?first:''
}
const kmPicker=()=>{
 const last=new Map();let times=[],recent='',eggAt=-Infinity;
 return (who,held=false,now=performance.now())=>{
  if(recent!==who)times=[];
  times=times.filter(t=>now-t<=1500);times.push(now);recent=who;
  const egg=(held||times.length>=4)&&now-eggAt>=4500;
  if(egg){eggAt=now;times=[]}
  const key=who+(egg?'!':''),all=(egg?kmExtra:kmLines)[who],history=last.get(key)||[];
  const pool=all.filter(x=>!history.includes(x));
  const line=pool[Math.floor(Math.random()*pool.length)];last.set(key,[...history,line].slice(1-all.length));
  return {line,egg}
 }
};
const kmReduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const kmPrevPose=new Map();
function kmMove(el,who){
 el.kyGesture?.cancel();el.kyBlink?.cancel();
 if(kmReduced()||!el.animate)return;
 const candidates=[0,1,2,3].filter(x=>x!==kmPrevPose.get(who));
 const pose=candidates[Math.floor(Math.random()*3)];kmPrevPose.set(who,pose);
 const energy=({owl:.82,pug:1.09,sun:1,ugolyok:1.22,shoroh:.86,kremen:.72,tochka:.76})[who]||1;
 const angle=[-4,4,-1.5,1.5][pose]*energy*(el.dataset.tone==='strict'?.78:1);
 const a=[.028,.028,-.045,.055][pose]*energy;
 const turn=(f)=>'rotate('+(f*angle)+'deg) scale('+(1+f*a)+','+(1-f*a)+')';
 const anim=el.kyGesture=el.animate([{transform:'none'},{transform:turn(1),offset:.34},{transform:turn(-.37),offset:.64},{transform:turn(.09),offset:.85},{transform:'none'}],{duration:el.dataset.tone==='gentle'?365:310,easing:'ease-out'});
 // Blink only a separate face layer. Never squash a whole illustration to simulate eyes.
 const face=el.querySelector('.face,.owl-blink');
 if(face&&pose===2)el.kyBlink=face.animate(face.matches('.owl-blink')?[{opacity:0},{opacity:1},{opacity:0}]:[{scale:'1 1'},{scale:'1 .48'},{scale:'1 1'}],{duration:126,delay:48});
 const pref=matchMedia('(prefers-reduced-motion: reduce)');
 const stop=()=>{if(pref.matches){anim.cancel();el.kyBlink?.cancel()}};
 pref.addEventListener?.('change',stop);
 anim.onfinish=anim.oncancel=()=>pref.removeEventListener?.('change',stop)
}
function kmPress(el,e){
 if(e.isPrimary===false||e.button>0||e.repeat)return;
 el.kmHold={at:performance.now(),x:e.clientX,y:e.clientY};
}
function kmReleased(el,e){
 const h=el.kmHold;if(!h)return;
 if(Math.hypot(e.clientX-h.x,e.clientY-h.y)>12){el.kmHold=null;return}
 h.long=performance.now()-h.at>=650;
}
function kmHeld(el){const h=el.kmHold;el.kmHold=null;return !!h?.long}

